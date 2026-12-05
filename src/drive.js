/* Ulist - Google Drive two-way sync (background) */
(function (g) {
  const api = g.UAPI, St = g.UStore;
  const KEY = 'ulist-sync';
  const FILE = 'ulist-data.json';
  const SCOPE = 'https://www.googleapis.com/auth/drive.file'; /* non-sensitive: only files Ulist creates */
  let running = null;

  const cfg = async () => Object.assign(
    { folderId: 'root', folderName: '', auto: true, lastSync: 0, error: '', state: 'idle', connected: false },
    (await api.storage.local.get(KEY))[KEY]);
  const save = async (p) => { const c = await cfg(); await api.storage.local.set({ [KEY]: Object.assign(c, p) }); };

  /* Chrome's own Google account (identity.getAuthToken, needs manifest oauth2) */
  const configured = () => {
    try { const m = api.runtime.getManifest(); return !!(m.oauth2 && m.oauth2.client_id); } catch (e) { return false; }
  };
  async function token(interactive) {
    if (!configured()) throw new Error('no_client');
    const r = await api.identity.getAuthToken({ interactive: !!interactive, scopes: [SCOPE] });
    const tk = typeof r === 'string' ? r : r && r.token;
    if (!tk) throw new Error('no token');
    return tk;
  }

  async function gf(url, opts, retry) {
    const tk = await token(false);
    const r = await fetch(url, Object.assign({}, opts, { headers: Object.assign({ Authorization: 'Bearer ' + tk }, opts && opts.headers) }));
    if (r.status === 401 && !retry) {
      try { await api.identity.removeCachedAuthToken({ token: tk }); } catch (e) { /* noop */ }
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
      return { hasDefault: configured(), connected: c.connected, folderId: c.folderId, folderName: c.folderName, auto: c.auto, lastSync: c.lastSync, error: c.error, state: running ? 'syncing' : 'idle' };
    },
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
      try { await api.identity.removeCachedAuthToken({ token: await token(false) }); } catch (e) { /* noop */ }
      await save({ connected: false, error: '' });
      return {};
    },
    async auto(v) { await save({ auto: !!v }); return {}; },
    async folders(parent) { return { folders: await folders(parent || 'root') }; },
    async mkdir(parent, name) { return mkdir(parent || 'root', name); },
    async folder(id, name) { await save({ folderId: id || 'root', folderName: name || '' }); syncNow(); return {}; },
    async autoEnabled() { const c = await cfg(); return c.connected && c.auto; },
  };
})(typeof globalThis !== 'undefined' ? globalThis : self);
