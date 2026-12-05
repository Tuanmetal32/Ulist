/* Ulist - keeps the signed-in YouTube account's playlists cached and fresh in the background,
   so the Playlist page opens instantly (stale-while-revalidate) and updates itself while open. */
(function (g) {
  const U = g.U, S = U.S, api = g.UAPI;
  const KEY = 'ulist-ytcache';
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const FRESH = 5 * 60e3;          /* playlist list considered fresh */
  const VIDEOS_TTL = 6 * 3600e3;   /* re-read a playlist at least this often */
  const SYS_TTL = 20 * 60e3;       /* Liked videos / Watch later change often */
  let running = null, timer = 0;

  const slim = (v) => ({ id: v.id, title: v.title, channel: v.channel, channelId: v.channelId, duration: v.duration, views: v.views, ts: v.ts });
  const redraw = () => { clearTimeout(timer); timer = setTimeout(() => { if (U.panelRefresh) U.panelRefresh(); }, 350); };

  async function load() {
    try {
      const c = (await api.storage.local.get(KEY))[KEY];
      if (!c || !c.list) return;
      S.yt = { st: 'ok', list: c.list, at: c.at || 0, err: '' };
      Object.keys(c.videos || {}).forEach((id) => { const v = c.videos[id]; S.ytv['yt:' + id] = { loading: false, items: v.items || [], at: v.at || 0, err: '', listCount: v.listCount }; });
    } catch (e) { /* no cache yet */ }
  }
  async function persist() {
    const videos = {};
    Object.keys(S.ytv).forEach((k) => { const v = S.ytv[k]; if (v && v.items && v.items.length) videos[k.slice(3)] = { at: v.at, listCount: v.listCount, items: v.items.map(slim) }; });
    try { await api.storage.local.set({ [KEY]: { at: S.yt.at, list: S.yt.list, videos } }); } catch (e) { /* quota or context gone */ }
  }

  async function readVideos(key, count) {
    const old = S.ytv[key];
    S.ytv[key] = Object.assign({ items: [] }, old, { loading: true, err: '' });
    const r = await U.yt('videos', key.slice(3));
    if (r.error) S.ytv[key] = Object.assign({}, old || { items: [] }, { loading: false, err: old && old.items && old.items.length ? '' : r.error });
    else S.ytv[key] = { loading: false, items: r.data || [], at: Date.now(), err: '', listCount: count };
    redraw();
  }
  const needs = (p) => {
    const v = S.ytv['yt:' + p.id];
    if (!v || !v.items || !v.items.length) return true;
    const age = Date.now() - v.at;
    if (p.sys) return age > SYS_TTL;
    return (p.count && p.count !== v.listCount) || age > VIDEOS_TTL;
  };

  /* refresh the list of playlists, then read the ones that changed (one at a time, politely) */
  U.ytRefresh = (force) => {
    if (running) return running;
    if (!force && S.yt.st === 'ok' && Date.now() - S.yt.at < FRESH) return Promise.resolve();
    running = (async () => {
      const had = S.yt.st === 'ok';
      if (!had) { S.yt.st = 'loading'; redraw(); }
      const r = await U.yt('playlists');
      if (r.error) { if (!had) { S.yt.st = 'err'; S.yt.err = r.error; } redraw(); return; }
      S.yt = { st: 'ok', list: r.data || [], at: Date.now(), err: '' };
      const alive = new Set(S.yt.list.map((p) => 'yt:' + p.id));
      Object.keys(S.ytv).forEach((k) => { if (!alive.has(k)) delete S.ytv[k]; });
      redraw();
      for (const p of S.yt.list) {
        if (!force && !needs(p)) continue;
        await readVideos('yt:' + p.id, p.count);
        await sleep(350);
      }
      await persist();
      if (U.warm) U.warm();
    })().finally(() => { running = null; });
    return running;
  };
  /* the user opened one playlist: show the cache at once, refresh it quietly if it is older than 2 minutes */
  U.ytRefreshPlaylist = async (id, force) => {
    const v = S.ytv[id];
    if (v && v.loading) return;
    if (!force && v && v.items && v.items.length && Date.now() - v.at < 120e3) return;
    const p = S.yt.list.find((x) => 'yt:' + x.id === id);
    await readVideos(id, p ? p.count : 0);
    await persist();
  };

  U.ytBoot = async () => {
    await load();
    if (U.warm) U.warm();
    setTimeout(() => U.ytRefresh(false), 2500);
    setInterval(() => { if (document.visibilityState === 'visible') U.ytRefresh(false); }, FRESH);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') U.ytRefresh(false); });
  };
})(globalThis);
