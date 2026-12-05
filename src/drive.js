/* Ulist - Google Drive two-way sync (background) */
(function (g) {
  const api = g.UAPI, St = g.UStore;
  const KEY = 'ulist-sync';
  const FILE = 'ulist-data.json';
  const SCOPE = 'https://www.googleapis.com/auth/drive.file'; /* non-sensitive: only files Ulist creates */
  let running = null;

  const cfg = async () => Object.assign(
    { account: '', refreshToken: '', auto: true, lastSync: 0, error: '', state: 'idle', connected: false },
    (await api.storage.local.get(KEY))[KEY]);
  const save = async (p) => { const c = await cfg(); await api.storage.local.set({ [KEY]: Object.assign(c, p) }); };

  /* Sign-in works like Floccus: one OAuth "Web application" client registered by the developer (src/config.js),
     authorization-code flow + PKCE through chrome.identity.launchWebAuthFlow, offline access -> a refresh token is
     stored and the short-lived access token is renewed silently, so sync keeps working without asking again. */
  const CFG = () => g.ULIST_CONFIG || {};
  const cid = () => CFG().googleClientId || '';
  const b64u = (buf) => btoa(String.fromCharCode.apply(null, new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const rnd = (n) => b64u(crypto.getRandomValues(new Uint8Array(n)));

  async function tokenReq(params) {
    const body = new URLSearchParams(Object.assign({ client_id: cid() }, params));
    if (CFG().googleClientSecret) body.set('client_secret', CFG().googleClientSecret);
    const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error_description || j.error || 'token ' + r.status); e.code = j.error; throw e; }
    return j;
  }

  /* interactive: opens the normal Google sign-in window */
  async function authorize() {
    if (!cid()) throw new Error('no_client');
    const verifier = rnd(48), state = rnd(16);
    const challenge = b64u(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
    const redirect = api.identity.getRedirectURL();
    const url = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
      client_id: cid(), response_type: 'code', redirect_uri: redirect, scope: SCOPE, access_type: 'offline',
      prompt: 'consent select_account', code_challenge: challenge, code_challenge_method: 'S256', state,
    });
    const res = await api.identity.launchWebAuthFlow({ url, interactive: true });
    const q = new URL(res).searchParams;
    if (q.get('error')) throw new Error(q.get('error'));
    if (q.get('state') !== state || !q.get('code')) throw new Error('sign-in response did not match');
    const j = await tokenReq({ grant_type: 'authorization_code', code: q.get('code'), code_verifier: verifier, redirect_uri: redirect });
    if (!j.refresh_token) throw new Error('Google did not return a refresh token. Remove Ulist at myaccount.google.com/permissions and connect again.');
    await save({ refreshToken: j.refresh_token, token: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000, connected: true, error: '' });
  }

  async function token() {
    const c = await cfg();
    if (c.token && c.exp > Date.now() + 60000) return c.token;
    if (!c.refreshToken) throw new Error('login_required');
    try {
      const j = await tokenReq({ grant_type: 'refresh_token', refresh_token: c.refreshToken });
      await save({ token: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 });
      return j.access_token;
    } catch (e) {
      if (e.code === 'invalid_grant') { await save({ refreshToken: '', token: '', exp: 0 }); throw new Error('login_required'); }
      throw e;
    }
  }

  async function gf(url, opts, retry) {
    const tk = await token();
    const r = await fetch(url, Object.assign({}, opts, { headers: Object.assign({ Authorization: 'Bearer ' + tk }, opts && opts.headers) }));
    if (r.status === 401 && !retry) { await save({ token: '', exp: 0 }); return gf(url, opts, true); }
    if (!r.ok) { const e = new Error('Drive ' + r.status + ': ' + (await r.text()).slice(0, 160)); e.status = r.status; throw e; }
    return r;
  }

  const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");

  /* like Floccus: one file found by name, no folder to choose. With the drive.file scope Ulist only ever sees the file it created. */
  async function findFile() {
    const qs = new URLSearchParams({ corpora: 'user', q: `name='${FILE}' and trashed=false`, orderBy: 'modifiedTime desc', fields: 'files(id)', pageSize: '1' });
    const f = (await (await gf('https://www.googleapis.com/drive/v3/files?' + qs)).json()).files || [];
    return f[0] ? f[0].id : null;
  }
  async function upload(id, text) {
    if (id) {
      await gf(`https://www.googleapis.com/upload/drive/v3/files/${id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: text });
      return;
    }
    const b = 'ulist' + Date.now();
    const body = `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: FILE })}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${text}\r\n--${b}--`;
    await gf('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body });
  }

  async function syncNow() {
    if (running) return running;
    running = (async () => {
      const c = await cfg();
      if (!c.connected) return;
      await save({ state: 'syncing', error: '' });
      try {
        const id = await findFile();
        const local = await St.read();
        let merged = local, remoteStable = null;
        if (id) {
          const txt = await (await gf(`https://www.googleapis.com/drive/v3/files/${id}?alt=media`)).text();
          try {
            const remote = JSON.parse(txt);
            remoteStable = St.stable(St.norm(remote));
            merged = St.merge(await St.read(), remote);
          } catch (e) { /* corrupt remote: overwrite it */ }
        }
        const now = await St.read();
        if (St.stable(merged) !== St.stable(now)) await St.write(merged);
        const out = St.stable(merged);
        if (!id || remoteStable !== out) await upload(id, out);
        await save({ state: 'idle', lastSync: Date.now(), error: '' });
      } catch (e) {
        await save({ state: 'idle', error: String((e && e.message) || e) });
      }
    })().finally(() => { running = null; });
    return running;
  }

  g.UDrive = {
    syncNow,
    async status() {
      const c = await cfg();
      return { hasDefault: !!cid(), account: c.account || '', connected: c.connected, auto: c.auto, lastSync: c.lastSync, error: c.error, state: running ? 'syncing' : 'idle' };
    },
    async connect() {
      await authorize();
      try {
        const u = (await (await gf('https://www.googleapis.com/drive/v3/about?fields=user(displayName,emailAddress)')).json()).user || {};
        await save({ account: u.emailAddress || u.displayName || '' });
      } catch (e) { /* the name is cosmetic */ }
      syncNow();
      return {};
    },
    async disconnect() {
      const c = await cfg();
      if (c.refreshToken) { try { await fetch('https://oauth2.googleapis.com/revoke?token=' + encodeURIComponent(c.refreshToken), { method: 'POST' }); } catch (e) { /* best effort */ } }
      await save({ connected: false, refreshToken: '', token: '', exp: 0, account: '', error: '' });
      return {};
    },
    async auto(v) { await save({ auto: !!v }); return {}; },
    async autoEnabled() { const c = await cfg(); return c.connected && c.auto; },
  };
})(typeof globalThis !== 'undefined' ? globalThis : self);
