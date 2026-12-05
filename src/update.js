/* Ulist - update page: downloads the latest zip from GitHub and writes it over the extension folder.
   Chrome cannot self-update an unpacked extension, so the user picks that folder once (File System Access API). */
(function (g) {
  const api = g.UAPI, U = g.U, t = (k) => U.t(k);
  const $ = (s) => document.querySelector(s);
  const dark = matchMedia('(prefers-color-scheme: dark)').matches;
  document.body.setAttribute('data-theme', dark ? 'dark' : 'light');
  const style = document.createElement('style');
  style.textContent = g.ULIST_CSS + 'body.u{background:var(--bg);color:var(--ink)}.up h1{margin:0 0 4px;font:800 28px/1 Roboto,sans-serif;letter-spacing:-.04em;color:var(--red)}.up dl{display:grid;grid-template-columns:auto 1fr;gap:6px 18px;margin:22px 0;font-variant-numeric:tabular-nums}.up dt{color:var(--mute)}.up dd{margin:0;font-weight:500}.up p{color:var(--mute);margin:0 0 14px}.up .msg{min-height:20px;margin-top:14px}.up .bad{color:var(--red)}';
  document.head.appendChild(style);

  /* ---------- minimal zip reader (central directory + raw deflate) ---------- */
  async function readZip(buf) {
    const dv = new DataView(buf), u8 = new Uint8Array(buf);
    let e = -1;
    for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 70000); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error('not a zip file');
    const n = dv.getUint16(e + 10, true);
    let p = dv.getUint32(e + 16, true);
    const out = [];
    for (let i = 0; i < n; i++) {
      if (dv.getUint32(p, true) !== 0x02014b50) throw new Error('bad zip');
      const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), usize = dv.getUint32(p + 24, true);
      const nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl));
      p += 46 + nl + el + cl;
      if (name.endsWith('/')) continue;
      const ds = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true);
      let data = u8.subarray(ds, ds + csize);
      if (method === 8) data = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
      else if (method !== 0) throw new Error('unsupported zip method');
      if (data.length !== usize) throw new Error('size mismatch: ' + name);
      out.push({ name, data });
    }
    return out;
  }
  g.__ulistReadZip = readZip;

  /* ---------- folder handle kept in IndexedDB ---------- */
  const idb = (mode, fn) => new Promise((res, rej) => {
    const o = indexedDB.open('ulist', 1);
    o.onupgradeneeded = () => o.result.createObjectStore('h');
    o.onerror = () => rej(o.error);
    o.onsuccess = () => { const tx = o.result.transaction('h', mode); const r = fn(tx.objectStore('h')); tx.oncomplete = () => res(r && r.result); tx.onerror = () => rej(tx.error); };
  });
  const getHandle = () => idb('readonly', (s) => s.get('dir')).catch(() => null);
  const putHandle = (h) => idb('readwrite', (s) => s.put(h, 'dir'));

  async function readJson(dir, name) {
    const f = await (await dir.getFileHandle(name)).getFile();
    return JSON.parse(await f.text());
  }
  async function writeFile(dir, path, data) {
    const segs = path.split('/');
    if (segs.some((s) => !s || s === '.' || s === '..')) throw new Error('unsafe path: ' + path);
    let d = dir;
    for (const s of segs.slice(0, -1)) d = await d.getDirectoryHandle(s, { create: true });
    const w = await (await d.getFileHandle(segs[segs.length - 1], { create: true })).createWritable();
    await w.write(data); await w.close();
  }

  /* ---------- ui ---------- */
  let st = null;
  const msg = (m, bad) => { const e = $('.msg'); if (e) { e.textContent = m || ''; e.className = 'msg' + (bad ? ' bad' : ''); } };
  const busy = (b) => document.querySelectorAll('.up button').forEach((x) => { x.disabled = b; });

  function render() {
    const d = (k) => t(k);
    $('#app').innerHTML = `<div class="up">
      <h1>Ulist</h1>
      <p>${d('upd_intro')}</p>
      <dl><dt>${d('upd_current')}</dt><dd>${st.current}</dd>
          <dt>${d('upd_latest')}</dt><dd>${st.latest || '-'}${st.available ? ' <span style="color:var(--red)">(' + d('upd_new') + ')</span>' : ''}</dd></dl>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn" data-a="check">${d('upd_check')}</button>
        <button class="btn pri" data-a="install"${st.available ? '' : ' disabled'}>${d('upd_install')}</button>
      </div>
      <div class="msg"></div>
      <p style="margin-top:22px;font-size:12px">${d('upd_folder_hint')}</p></div>`;
    if (st.error) msg(st.error, true);
  }
  async function load(check) {
    st = await U.send({ u: 'update', op: check ? 'check' : 'status' });
    render();
  }

  /* browsers without the File System Access API (Brave turns it off): hand over the zip, the user unzips over the folder */
  async function manual() {
    msg(t('upd_download'));
    const r = await fetch(st.raw + st.zip + '?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) throw new Error('GitHub ' + r.status);
    const url = URL.createObjectURL(new Blob([await r.arrayBuffer()], { type: 'application/zip' }));
    const name = st.zip.split('/').pop();
    msg('');
    busy(false);
    $('.up').insertAdjacentHTML('beforeend', `<div class="man" style="margin-top:18px;padding:16px;border:1px solid var(--line)">
      <b>${t('upd_manual_title')}</b>
      <p style="margin:8px 0">${t('upd_manual_why')}${navigator.brave ? ' ' + t('upd_brave') : ''}</p>
      <ol style="margin:0 0 14px;padding-left:20px;color:var(--mute)"><li>${t('upd_m1')}</li><li>${t('upd_m2')}</li><li>${t('upd_m3')}</li></ol>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn pri" href="${url}" download="${name}" style="text-decoration:none;color:#fff">${t('upd_dl')} (${name})</a>
      <button class="btn" data-a="reload">${t('upd_reload')}</button></div></div>`);
    const b = document.querySelector('[data-a=install]'); if (b) b.remove();
  }

  async function install() {
    busy(true);
    try {
      if (!g.showDirectoryPicker) { await manual(); return; }
      let dir = await getHandle();
      if (dir && (await dir.queryPermission({ mode: 'readwrite' })) !== 'granted' && (await dir.requestPermission({ mode: 'readwrite' })) !== 'granted') dir = null;
      if (!dir) { msg(t('upd_pick')); dir = await g.showDirectoryPicker({ mode: 'readwrite', id: 'ulist-ext' }); }
      let local;
      try { local = await readJson(dir, 'manifest.json'); } catch (e) { throw new Error(t('upd_wrong')); }
      if (local.name !== 'Ulist') throw new Error(t('upd_wrong'));

      msg(t('upd_download'));
      const r = await fetch(st.raw + st.zip + '?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) throw new Error('GitHub ' + r.status);
      const files = await readZip(await r.arrayBuffer());
      const mf = files.find((f) => f.name === 'manifest.json');
      const nm = mf && JSON.parse(new TextDecoder().decode(mf.data));
      if (!nm || nm.name !== 'Ulist' || nm.version !== st.latest) throw new Error('package does not match ' + st.latest);

      msg(t('upd_write'));
      for (const f of files) if (f.name !== 'manifest.json') await writeFile(dir, f.name, f.data);
      await writeFile(dir, 'manifest.json', mf.data); /* last: a failed write never leaves a new manifest with old files */
      await putHandle(dir);
      msg(t('upd_done'));
      setTimeout(() => api.runtime.reload(), 900);
    } catch (e) {
      busy(false);
      msg(cancelled(e) ? t('upd_cancel') : String((e && e.message) || e), true);
    }
  }
  const cancelled = (e) => e && e.name === 'AbortError';

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    if (b.dataset.a === 'check') { msg(t('upd_checking')); load(true); }
    if (b.dataset.a === 'install') install();
    if (b.dataset.a === 'reload') api.runtime.reload();
  });
  (async () => {
    try { const r = await api.storage.local.get('ulist-settings'); U.lang = (r['ulist-settings'] || {}).lang === 'en' ? 'en' : 'vi'; } catch (e) { /* noop */ }
    document.documentElement.lang = U.lang;
    await load(false);
    if (!st.checkedAt || Date.now() - st.checkedAt > 600000) load(true);
  })();
})(globalThis);
