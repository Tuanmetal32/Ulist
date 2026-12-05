/* Ulist - data store + deterministic merge (used by content and background) */
(function (g) {
  const api = g.UAPI;
  const KEY = 'ulist-data';
  const SET = 'ulist-settings';
  const subs = new Set();
  let cache = null;
  let settings = { lang: 'vi' };
  let chain = Promise.resolve();

  const now = () => Date.now();
  const uid = (p) => p + Math.random().toString(36).slice(2, 8) + now().toString(36).slice(-4);

  function norm(d) {
    d = d && typeof d === 'object' ? d : {};
    return { v: 1, playlists: d.playlists || {}, videos: d.videos || {}, channels: d.channels || {}, recent: d.recent || null };
  }
  function stable(o) {
    return JSON.stringify(o, (k, v) =>
      v && typeof v === 'object' && !Array.isArray(v)
        ? Object.keys(v).sort().reduce((a, x) => ((a[x] = v[x]), a), {})
        : v);
  }

  /* ---------- merge ---------- */
  function newer(x, y) {
    const a = x.updated || 0, b = y.updated || 0;
    if (a !== b) return b > a ? y : x;
    return stable(y) > stable(x) ? y : x;
  }
  function mergeMap(A, B, fn) {
    const out = {};
    const ids = new Set([...Object.keys(A || {}), ...Object.keys(B || {})]);
    ids.forEach((id) => {
      const a = A && A[id], b = B && B[id];
      out[id] = a && b ? fn(a, b) : a || b;
    });
    return out;
  }
  function merge(a, b) {
    a = norm(a); b = norm(b);
    return {
      v: 1,
      playlists: mergeMap(a.playlists, b.playlists, (x, y) => {
        const w = newer(x, y);
        return Object.assign({}, w, { items: mergeMap(x.items, y.items, newer) });
      }),
      videos: mergeMap(a.videos, b.videos, (x, y) => {
        const w = newer(x, y);
        const s = (y.starsAt || 0) > (x.starsAt || 0) ? y : x;
        return Object.assign({}, w, { stars: s.stars || 0, starsAt: s.starsAt || 0 });
      }),
      channels: mergeMap(a.channels, b.channels, newer),
      recent: !a.recent ? b.recent : !b.recent ? a.recent : (b.recent.at || 0) > (a.recent.at || 0) ? b.recent : a.recent,
    };
  }

  /* ---------- io ---------- */
  async function read() {
    const r = await api.storage.local.get(KEY);
    return norm(r[KEY]);
  }
  async function write(d) {
    cache = d;
    await api.storage.local.set({ [KEY]: d });
  }
  function mutate(fn) {
    const run = async () => { const d = await read(); const out = fn(d); await write(d); notify('data'); return out; };
    const p = chain.then(run, run);
    chain = p.catch(() => {});
    return p;
  }
  function notify(w) { subs.forEach((f) => { try { f(w); } catch (e) { console.error(e); } }); }

  async function init() {
    cache = await read();
    const r = await api.storage.local.get(SET);
    settings = Object.assign({ lang: 'vi' }, r[SET]);
    if (g.U) g.U.lang = settings.lang === 'en' ? 'en' : 'vi';
    api.storage.onChanged.addListener((ch, area) => {
      if (area !== 'local') return;
      if (ch[KEY]) { cache = norm(ch[KEY].newValue); notify('data'); }
      if (ch[SET]) {
        settings = Object.assign({ lang: 'vi' }, ch[SET].newValue);
        if (g.U) g.U.lang = settings.lang === 'en' ? 'en' : 'vi';
        notify('settings');
      }
      if (ch['ulist-sync']) notify('sync');
      if (ch['ulist-update']) notify('update');
    });
  }

  /* ---------- selectors ---------- */
  const plList = (d) => Object.values(d.playlists).filter((p) => !p.deleted).sort((a, b) => (a.created || 0) - (b.created || 0));
  const plItems = (d, pid) => {
    const p = d.playlists[pid];
    if (!p) return [];
    return Object.entries(p.items || {}).filter(([, it]) => !it.removed)
      .map(([id, it]) => Object.assign({ title: id }, d.videos[id] || {}, { id, added: it.added || 0 }));
  };
  const plCount = (d, pid) => Object.values((d.playlists[pid] && d.playlists[pid].items) || {}).filter((i) => !i.removed).length;
  const chList = (d) => Object.values(d.channels).filter((c) => !c.deleted).sort((a, b) => (a.created || 0) - (b.created || 0));
  const playlistsOf = (d, vid) => plList(d).filter((p) => p.items && p.items[vid] && !p.items[vid].removed).map((p) => p.id);

  /* ---------- mutators ---------- */
  function putVideo(d, m) {
    const o = d.videos[m.id] || {};
    const n = Object.assign({}, o);
    ['title', 'channel', 'channelId', 'views', 'duration', 'published'].forEach((k) => {
      if (m[k] != null && m[k] !== '' && m[k] !== 0) n[k] = m[k];
    });
    n.id = m.id;
    if (stable(n) !== stable(o)) n.updated = now();
    d.videos[m.id] = n;
    return n;
  }

  const S = {
    KEY, SET, merge, stable, norm, read, write, mutate, init, uid,
    plList, plItems, plCount, chList, playlistsOf,
    on: (f) => (subs.add(f), () => subs.delete(f)),
    get data() { return cache || norm(null); },
    get settings() { return settings; },
    async setSettings(p) { settings = Object.assign({}, settings, p); await api.storage.local.set({ [SET]: settings }); },
    createPlaylist: (name) => mutate((d) => {
      const id = uid('p');
      d.playlists[id] = { id, name: String(name).trim().slice(0, 80) || 'Playlist', created: now(), updated: now(), items: {} };
      return id;
    }),
    renamePlaylist: (id, name) => mutate((d) => {
      const p = d.playlists[id];
      if (p) { p.name = String(name).trim().slice(0, 80) || p.name; p.updated = now(); }
    }),
    deletePlaylist: (id) => mutate((d) => {
      const p = d.playlists[id];
      if (p) { p.deleted = true; p.updated = now(); }
      if (d.recent && d.recent.id === id) d.recent = null;
    }),
    addVideo: (pid, m) => mutate((d) => {
      const p = d.playlists[pid];
      if (!p || p.deleted) return;
      putVideo(d, m);
      const it = p.items[m.id];
      p.items[m.id] = { added: it && !it.removed ? it.added : now(), updated: now(), removed: false };
    }),
    removeVideo: (pid, vid) => mutate((d) => {
      const p = d.playlists[pid];
      if (p && p.items[vid]) p.items[vid] = Object.assign({}, p.items[vid], { removed: true, updated: now() });
    }),
    setStars: (m, n) => mutate((d) => {
      const v = putVideo(d, m);
      v.stars = n; v.starsAt = now(); v.updated = now();
    }),
    touchVideo: (m) => mutate((d) => { putVideo(d, m); }),
    addChannel: (c) => mutate((d) => {
      const o = d.channels[c.id];
      d.channels[c.id] = { id: c.id, name: c.name || (o && o.name) || c.id, handle: c.handle || (o && o.handle) || '', created: (o && o.created) || now(), updated: now(), deleted: false };
    }),
    removeChannel: (id) => mutate((d) => {
      const c = d.channels[id];
      if (c) { c.deleted = true; c.updated = now(); }
      if (d.recent && d.recent.id === id) d.recent = null;
    }),
    setRecent: (type, id) => mutate((d) => { d.recent = { type, id, at: now() }; }),
    importData: (obj) => mutate((d) => {
      const m = merge(d, obj);
      d.playlists = m.playlists; d.videos = m.videos; d.channels = m.channels; d.recent = m.recent;
    }),
  };
  g.UStore = S;
})(typeof globalThis !== 'undefined' ? globalThis : self);
