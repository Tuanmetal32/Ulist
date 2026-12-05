/* Ulist - Google Drive two-way sync (background) */
(function (g) {
  const api = g.UAPI, St = g.UStore;
  const KEY = 'ulist-sync';
  const FILE = 'ulist-data.json';
  const SCOPE = 'https://www.googleapis.com/auth/drive.file'; /* non-sensitive: only files Ulist creates */
  const DEFAULT_ID = () => (g.ULIST_CONFIG && g.ULIST_CONFIG.clientId) || '';
  const effId = (c) => c.clientId || DEFAULT_ID();
  let running = null;

  const cfg = async () => Object.assign(
    { clientId: '', token: '', exp: 0, folderId: 'root', folderName: '', auto: true, lastSync: 0, error: '', state: 'idle', connected: false },
    (await api.storage.local.get(KEY))[KEY]);
  const save = async (p) => { const c = await cfg(); await api.storage.local.set({ [KEY]: Object.assign(c, p) }); };

  /* Chrome: the browser's own Google account (identity.getAuthToken, needs manifest oauth2). */
  const canChrome = () => {
    try { const m = api.runtime.getManifest(); return !!(api.identity.getAuthToken && m.oauth2 && m.oauth2.client_id); } catch (e) { return false; }
  };
  async function chromeToken(interactive) {
    const r = await api.identity.getAuthToken({ interactive: !!interactive, scopes: [SCOPE] });
    const tk = typeof r === 'string' ? r : r && r.token;
    if (!tk) throw new Error('no token');
    return tk;
  }
  const cancelled = (e) => /did not approve|cancel|closed|denied/i.test(String((e && e.message) || e));

  async function token(interactive) {
    const c = await cfg();
    if (c.mode === 'chrome' || (interactive && canChrome())) {
      try {
        const tk = await chromeToken(interactive);
        if (c.mode !== 'chrome') await save({ mode: 'chrome', connected: true, error: '' });
        return tk;
      } catch (e) {
        if (c.mode === 'chrome' || cancelled(e)) throw e;
        /* browser has no usable Google account (Edge, Chromium...): use the web sign-in window below */
      }
    }
    if (c.token && c.exp > Date.now() + 60000) return c.token;
    if (!effId(c)) throw new Error('no_client');
    const url = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
      client_id: effId(c), response_type: 'token', redirect_uri: api.identity.getRedirectURL(),
      scope: SCOPE, prompt: interactive ? 'select_account' : 'none', include_granted_scopes: 'true',
    });
    const res = await api.identity.launchWebAuthFlow({ url, interactive: !!interactive });
    const h = new URLSearchParams(String(res).split('#')[1] || '');
    if (!h.get('access_token')) throw new Error(h.get('error') || 'OAuth failed');
    await save({ token: h.get('access_token'), exp: Date.now() + (+h.get('expires_in') || 3600) * 1000, connected: true, mode: 'web', error: '' });
    return h.get('access_token');
  }

  async function gf(url, opts, retry) {
    const tk = await token(false);
    const r = await fetch(url, Object.assign({}, opts, { headers: Object.assign({ Authorization: 'Bearer ' + tk }, opts && opts.headers) }));
    if (r.status === 401 && !retry) {
      const c = await cfg();
      if (c.mode === 'chrome') { try { await api.identity.removeCachedAuthToken({ token: tk }); } catch (e) { /* noop */ } }
      else await save({ token: '', exp: 0 });
      return gf(url, opts, true);
    }
    if (!r.ok) throw new Error('Drive ' + r.status + ': ' + (await r.text()).slice(0, 160));
    return r;
  }

  const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");

  async function folders(parent) {
    const qs = new URLSearchParams({
      q: `'${esc(parent)}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`,
      fields: 'files(id,name)', pageSize: '200', orderBy: 'name',
    });
    return (await (await gf('https://www.googleapis.com/drive/v3/files?' + qs)).json()).files || [];
  }
  async function mkdir(parent, name) {
    const r = await gf('https://www.googleapis.com/drive/v3/files?fields=id,name', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, mimeType: 'application/vnd.google-apps.folder', parents: [parent] }),
    });
    return r.json();
  }
  async function findFile(folder) {
    const qs = new URLSearchParams({ q: `name='${FILE}' and '${esc(folder)}' in parents and trashed=false`, fields: 'files(id)', pageSize: '1' });
    const f = (await (await gf('https://www.googleapis.com/drive/v3/files?' + qs)).json()).files || [];
    return f[0] ? f[0].id : null;
  }
  async function upload(folder, id, text) {
    if (id) {
      await gf(`https://www.googleapis.com/upload/drive/v3/files/${id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: text });
      return;
    }
    const b = 'ulist' + Date.now();
    const body = `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: FILE, parents: [folder] })}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${text}\r\n--${b}--`;
    await gf('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body });
  }

  async function syncNow() {
    if (running) return running;
    running = (async () => {
      const c = await cfg();
      if (!c.connected) return;
      await save({ state: 'syncing', error: '' });
      try {
        const folder = c.folderId || 'root';
        const id = await findFile(folder);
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
        if (!id || remoteStable !== out) await upload(folder, id, out);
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
      return { clientId: c.clientId, hasDefault: !!DEFAULT_ID() || canChrome(), mode: c.mode || '', connected: c.connected, folderId: c.folderId, folderName: c.folderName, auto: c.auto, lastSync: c.lastSync, error: c.error, state: running ? 'syncing' : 'idle', redirect: api.identity.getRedirectURL() };
    },
    async client(clientId) { const c = await cfg(); await save({ clientId, token: c.clientId === clientId ? c.token : '', exp: c.clientId === clientId ? c.exp : 0, connected: c.clientId === clientId ? c.connected : false }); return {}; },
    async connect() {
      await token(true);
      await save({ connected: true });
      const c = await cfg();
      if (!c.folderName) { /* first connection: keep everything in a folder called Ulist */
        const f = await mkdir('root', 'Ulist');
        await save({ folderId: f.id, folderName: f.name });
      }
      syncNow();
      return {};
    },
    async disconnect() {
      const c = await cfg();
      if (c.mode === 'chrome') { try { const tk = await chromeToken(false); await api.identity.removeCachedAuthToken({ token: tk }); } catch (e) { /* noop */ } }
      await save({ token: '', exp: 0, connected: false, mode: '', error: '' });
      return {};
    },
    async auto(v) { await save({ auto: !!v }); return {}; },
    async folders(parent) { return { folders: await folders(parent || 'root') }; },
    async mkdir(parent, name) { return mkdir(parent || 'root', name); },
    async folder(id, name) { await save({ folderId: id || 'root', folderName: name || '' }); syncNow(); return {}; },
    async autoEnabled() { const c = await cfg(); return c.connected && c.auto; },
  };
})(typeof globalThis !== 'undefined' ? globalThis : self);
