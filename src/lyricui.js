/* Ulist - lyric dock (in page) + float window (Document PiP, popup fallback) */
(function (g) {
  const U = g.U, esc = U.esc, t = (k) => U.t(k);
  const L = (U.L = { data: null, meta: null, dock: null, view: null, pip: null, popup: false, size: 20, from: null });
  const theme = () => (document.documentElement.hasAttribute('dark') ? 'dark' : 'light');

  const seek = (s) => { const v = U.videoEl(); if (v) v.currentTime = s; };
  const subtitle = () => (L.data ? (L.data.synced ? '' : '') + t('lyric_src') + ': ' + L.data.source : '');
  const title = () => (L.meta ? L.meta.title || '' : '');

  function ensureDock() {
    if (L.dock) return;
    const d = document.createElement('section');
    d.className = 'dock';
    d.hidden = true;
    d.innerHTML = `
      <div class="dk-h"><div class="dk-t"><b></b><small></small></div>
        <button class="ib" data-a="sm" aria-label="A-"><b>A-</b></button>
        <button class="ib" data-a="lg" aria-label="A+"><b>A+</b></button>
        <button class="ib" data-a="float" title="${t('hint_float')}" aria-label="${t('float')}">${U.ic('float', 17)}</button>
        <button class="ib" data-a="x" aria-label="${t('close')}">${U.ic('close', 16)}</button></div>`;
    U.rootEl.appendChild(d);
    L.dock = d;
    L.view = g.ULyricView(document, { onSeek: seek, size: L.size });
    d.appendChild(L.view.el);
    if (L.data) L.view.set(L.data);
    d.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]');
      if (!b) return;
      const a = b.dataset.a;
      if (a === 'x') U.closeDock();
      else if (a === 'sm' || a === 'lg') setSize(L.size + (a === 'lg' ? 2 : -2));
      else if (a === 'float') openFloat();
    });
    d.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); U.closeDock(); } });
    /* drag by header */
    const h = d.querySelector('.dk-h');
    h.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      const r = d.getBoundingClientRect();
      const ox = e.clientX - r.left, oy = e.clientY - r.top;
      d.style.left = r.left + 'px'; d.style.top = r.top + 'px'; d.style.right = 'auto'; d.style.bottom = 'auto';
      h.setPointerCapture(e.pointerId);
      const mv = (ev) => {
        d.style.left = Math.max(0, Math.min(innerWidth - 80, ev.clientX - ox)) + 'px';
        d.style.top = Math.max(0, Math.min(innerHeight - 44, ev.clientY - oy)) + 'px';
      };
      const up = () => { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); };
      h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up);
    });
  }
  function setSize(n) {
    L.size = Math.max(12, Math.min(40, n));
    if (L.view) L.view.size(L.size);
    if (L.pip) L.pip.view.size(L.size);
    broadcast('state');
  }
  function paintDock() {
    if (!L.dock) return;
    L.dock.querySelector('.dk-t b').textContent = title();
    L.dock.querySelector('.dk-t small').textContent = subtitle();
  }

  U.openDock = (from) => {
    ensureDock();
    L.from = from;
    paintDock();
    L.dock.hidden = true;
    U.morphIn(L.dock, from, 460);
    if (U.onDock) U.onDock(true);
  };
  U.closeDock = () => {
    if (!L.dock || L.dock.hidden) return;
    if (U.onDock) U.onDock(false);
    U.morphOut(L.dock, L.from, 320);
  };
  U.toggleDock = (from) => (L.dock && !L.dock.hidden ? U.closeDock() : U.openDock(from));
  U.dockOpen = () => !!(L.dock && !L.dock.hidden);

  /* called by main.js when lyrics for the current video are known (or cleared) */
  U.setLyrics = (data, meta) => {
    L.data = data; L.meta = meta || L.meta;
    if (L.view) L.view.set(data);
    if (L.pip) L.pip.set(data);
    paintDock();
    if (!data) { U.closeDock(); }
    if (U.onLyrics) U.onLyrics(!!data);
    broadcast('state');
  };
  U.setLyricMeta = (meta) => { L.meta = meta; paintDock(); if (L.pip) L.pip.paint(); };

  /* ---------- float ---------- */
  function broadcast(kind) {
    if (!L.popup) return;
    U.send({ ulyr: kind, data: L.data, title: title(), sub: subtitle(), theme: theme(), size: L.size, t: (U.videoEl() || {}).currentTime || 0 });
  }

  async function openFloat() {
    if (L.pip) { try { L.pip.win.focus(); } catch (e) { /* noop */ } return; }
    if (g.documentPictureInPicture) {
      try { await openPip(); U.closeDock(); return; } catch (e) { /* fall through to popup */ }
    }
    L.popup = true;
    await U.send({ u: 'float' });
    setTimeout(() => broadcast('state'), 700);
    U.closeDock();
  }
  U.openFloat = openFloat;

  async function openPip() {
    const w = await g.documentPictureInPicture.requestWindow({ width: 400, height: 560 });
    const doc = w.document;
    doc.title = 'Ulist';
    const st = doc.createElement('style');
    st.textContent = g.ULIST_CSS + 'html,body{margin:0;height:100%;overflow:hidden}';
    doc.head.appendChild(st);
    doc.body.className = 'u';
    doc.body.setAttribute('data-theme', theme());
    doc.body.innerHTML = `<div class="fw"><div class="dk-h"><div class="dk-t"><b></b><small></small></div>
      <button class="ib" data-a="sm"><b>A-</b></button><button class="ib" data-a="lg"><b>A+</b></button></div></div>`;
    const wrap = doc.body.firstChild;
    const view = g.ULyricView(doc, { onSeek: seek, size: L.size });
    wrap.appendChild(view.el);
    view.set(L.data);
    const paint = () => {
      wrap.querySelector('.dk-t b').textContent = title();
      wrap.querySelector('.dk-t small').textContent = subtitle();
    };
    paint();
    wrap.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]');
      if (b) setSize(L.size + (b.dataset.a === 'lg' ? 2 : -2));
    });
    L.pip = { win: w, view, set: (d) => view.set(d), paint };
    w.addEventListener('pagehide', () => { L.pip = null; });
  }

  /* ---------- tick ---------- */
  let n = 0;
  setInterval(() => {
    const v = U.videoEl();
    if (!v) return;
    const tm = v.currentTime;
    if (L.view && U.dockOpen()) L.view.tick(tm);
    if (L.pip) L.pip.view.tick(tm);
    if (L.popup) { broadcast('tick'); if (++n % 12 === 0) broadcast('state'); }
  }, 250);

  /* seek requests coming from the popup float window */
  try {
    g.UAPI.runtime.onMessage.addListener((m) => { if (m && m.ulyr === 'seek') seek(m.t); });
  } catch (e) { /* noop */ }
})(globalThis);
