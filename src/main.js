/* Ulist - content entry: masthead button, +Ulist button, playback queue, lyrics wiring */
(async function (g) {
  if (g.top !== g || g.__ulist) return;
  g.__ulist = 1;
  const U = g.U, St = g.UStore, t = (k) => U.t(k);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  await St.init();
  U.init();
  U.ytBoot();

  /* page bridge */
  try {
    const s = document.createElement('script');
    s.src = g.UAPI.runtime.getURL('page.js');
    s.onload = () => s.remove();
    (document.head || document.documentElement).appendChild(s);
  } catch (e) { /* noop */ }

  /* ---------- masthead button ---------- */
  let mb = null;
  U.btnRect = () => (mb ? mb.btn.getBoundingClientRect() : null);
  U.onPanel = (o) => { if (mb) mb.btn.classList.toggle('on', o); };

  const paintUpd = async () => {
    if (!mb) return;
    const r = await U.send({ u: 'update', op: 'status' });
    mb.btn.classList.toggle('upd', !!(r && r.available));
  };
  function ensureMasthead() {
    const logo = document.querySelector('ytd-masthead #start #logo') || document.querySelector('ytd-masthead #logo');
    if (!logo) return;
    if (!mb) {
      mb = U.shadowHost();
      mb.host.id = 'ulist-mb';
      mb.host.style.cssText = 'all:initial;display:inline-flex;align-items:center;flex:none';
      mb.wrap.innerHTML = '<button class="mb" aria-label="Ulist">Ulist</button>';
      mb.btn = mb.wrap.querySelector('.mb');
      mb.btn.addEventListener('click', () => U.togglePanel(U.btnRect()));
    }
    if (mb.host.previousElementSibling !== logo) { logo.after(mb.host); paintUpd(); }
  }

  /* ---------- watch page buttons ---------- */
  let ab = null, meta = null, metaFor = '';

  function actionsHtml() {
    return `<button class="ab" data-r="add"><span class="p">+</span>Ulist</button>
      <button class="ab" data-r="lyr" hidden>${U.ic('lyric', 16)}${t('lyric')}</button>`;
  }
  function paintActions() {
    if (!ab) return;
    const lyrHidden = ab.lyr.hidden;
    ab.wrap.innerHTML = actionsHtml();
    ab.add = ab.wrap.querySelector('[data-r=add]');
    ab.lyr = ab.wrap.querySelector('[data-r=lyr]');
    ab.lyr.hidden = lyrHidden;
    refreshActions();
  }
  function refreshActions() {
    if (!ab) return;
    const v = U.vid();
    ab.add.classList.toggle('on', !!v && St.playlistsOf(St.data, v).length > 0);
    ab.lyr.classList.toggle('on', U.dockOpen());
  }
  function ensureActions() {
    const v = U.vid();
    if (!v) { if (ab && ab.host.isConnected) ab.host.remove(); return; }
    const box = document.querySelector('ytd-watch-metadata #top-level-buttons-computed') || document.querySelector('#actions #top-level-buttons-computed');
    if (!box) return;
    if (!ab) {
      ab = U.shadowHost();
      ab.host.id = 'ulist-actions';
      ab.host.style.cssText = 'all:initial;display:inline-flex;flex:none;align-items:center';
      ab.wrap.innerHTML = actionsHtml();
      ab.add = ab.wrap.querySelector('[data-r=add]');
      ab.lyr = ab.wrap.querySelector('[data-r=lyr]');
      ab.wrap.addEventListener('click', (e) => {
        const b = e.target.closest('[data-r]');
        if (!b) return;
        if (b.dataset.r === 'add') U.openPop(b, curMeta());
        else U.toggleDock(b.getBoundingClientRect());
      });
    }
    if (box.firstElementChild !== ab.host) box.prepend(ab.host);
  }
  U.onPop = (o) => { if (ab) ab.add.classList.toggle('open', o); };
  U.onDock = () => refreshActions();
  U.onLyrics = (has) => { if (ab) ab.lyr.hidden = !has; };

  /* ---------- video metadata ---------- */
  function domMeta(id) {
    const q = (s) => { const e = document.querySelector(s); return e ? e.textContent.trim() : ''; };
    const v = U.videoEl();
    return {
      id,
      title: q('ytd-watch-metadata h1') || document.title.replace(/ - YouTube$/, ''),
      channel: q('ytd-watch-metadata ytd-channel-name a') || q('#owner #channel-name a'),
      channelId: '', views: 0, duration: v && isFinite(v.duration) ? Math.round(v.duration) : 0,
    };
  }
  function curMeta() { const id = U.vid(); return meta && meta.id === id ? meta : domMeta(id); }

  function bridgeMeta() {
    return new Promise((res) => {
      const rid = Math.random().toString(36).slice(2);
      const h = (e) => {
        if (e.source !== g || !e.data || e.data.ulist !== 2 || e.data.rid !== rid) return;
        g.removeEventListener('message', h); res(e.data.data);
      };
      g.addEventListener('message', h);
      g.postMessage({ ulist: 1, type: 'meta', rid }, '*');
      setTimeout(() => { g.removeEventListener('message', h); res(null); }, 1200);
    });
  }
  async function loadMeta(id) {
    for (let i = 0; i < 8; i++) {
      const m = await bridgeMeta();
      if (m && m.id === id) return m;
      if (U.vid() !== id) return null;
      await sleep(700);
    }
    return domMeta(id);
  }

  /* ---------- lyrics ---------- */
  async function loadLyrics(id, m) {
    if (!m || !m.title || m.live) return;
    const r = await U.send({ u: 'lyrics', id, title: m.title, channel: m.channel, duration: m.duration });
    if (U.vid() !== id) return;
    if (r && r.lines && r.lines.length) U.setLyrics(r, m);
  }

  /* ---------- playback queue ---------- */
  const QK = 'ulist.q';
  const qget = () => { try { return JSON.parse(sessionStorage.getItem(QK)); } catch (e) { return null; } };
  const qset = (q) => { try { q ? sessionStorage.setItem(QK, JSON.stringify(q)) : sessionStorage.removeItem(QK); } catch (e) { /* noop */ } };

  function go(id) {
    if (U.vid() === id) { const v = U.videoEl(); if (v) { v.currentTime = 0; v.play && v.play().catch(() => {}); } return; }
    g.postMessage({ ulist: 1, type: 'nav', id }, '*');
    setTimeout(() => { if (U.vid() !== id) location.href = '/watch?v=' + id; }, 1800);
  }
  U.playQueue = (ids, i, ctx) => {
    qset({ ids, i, t: ctx.type, id: ctx.id });
    U.closePanel();
    go(ids[i]);
  };

  document.addEventListener('ended', (e) => {
    if (!(e.target instanceof HTMLVideoElement)) return;
    if (document.querySelector('#movie_player.ad-showing')) return;
    const q = qget();
    if (!q || q.ids[q.i] !== U.vid() || !q.ids.length) return;
    e.stopImmediatePropagation(); /* keep YouTube from autoplaying its own pick */
    q.i = (q.i + 1) % q.ids.length;
    qset(q);
    go(q.ids[q.i]);
  }, true);

  /* ---------- navigation ---------- */
  let lastVid = '__';
  async function onNav() {
    ensureMasthead(); ensureActions();
    const id = U.vid();
    if (id === lastVid) return;
    lastVid = id;
    meta = null;
    U.setLyrics(null);
    U.closePop();
    refreshActions();
    if (!id) return;
    const q = qget();
    if (q) { const i = q.ids.indexOf(id); if (i >= 0) { q.i = i; qset(q); } else qset(null); }
    const m = await loadMeta(id);
    if (!m || U.vid() !== id) return;
    meta = m;
    U.setLyricMeta(m);
    const d = St.data;
    if (d.videos[id] && m.views) St.touchVideo(m);
    loadLyrics(id, m);
  }

  g.addEventListener('yt-navigate-start', () => { U.closePanel(); U.closePop(); });
  g.addEventListener('yt-navigate-finish', onNav);
  g.addEventListener('popstate', () => setTimeout(onNav, 300));

  let tm = 0;
  new MutationObserver(() => {
    if (tm) return;
    tm = setTimeout(() => { tm = 0; ensureMasthead(); ensureActions(); }, 250);
  }).observe(document.documentElement, { childList: true, subtree: true });
  setInterval(() => { if (U.vid() !== lastVid) onNav(); }, 1000);

  St.on((w) => {
    if (w === 'data') refreshActions();
    if (w === 'settings') { paintActions(); U.applyTransparency(); }
    if (w === 'update') paintUpd();
  });

  onNav();
})(globalThis);
