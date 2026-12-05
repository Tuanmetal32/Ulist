/* Ulist - page-world bridge (runs in the YouTube page, not the extension sandbox) */
(function () {
  if (window.__ulistBridge) return;
  window.__ulistBridge = 1;

  function meta() {
    const p = document.getElementById('movie_player');
    let r = null;
    try { r = p && p.getPlayerResponse && p.getPlayerResponse(); } catch (e) { /* noop */ }
    const vd = r && r.videoDetails;
    if (!vd) return null;
    return {
      id: vd.videoId, title: vd.title, channel: vd.author, channelId: vd.channelId,
      views: +vd.viewCount || 0, duration: +vd.lengthSeconds || 0, live: !!vd.isLive,
    };
  }

  function nav(id) {
    const app = document.querySelector('ytd-app');
    if (!app) return false;
    const url = '/watch?v=' + id;
    try {
      app.dispatchEvent(new CustomEvent('yt-navigate', {
        bubbles: true, composed: true,
        detail: {
          endpoint: {
            commandMetadata: { webCommandMetadata: { url, webPageType: 'WEB_PAGE_TYPE_WATCH', rootVe: 3832 } },
            watchEndpoint: { videoId: id },
          },
        },
      }));
      return true;
    } catch (e) { return false; }
  }

  /* ---------- the signed-in user's own YouTube playlists (same requests the YouTube site makes) ---------- */
  const cfg = (k) => { try { return window.ytcfg && window.ytcfg.get ? window.ytcfg.get(k) : undefined; } catch (e) { return undefined; } };
  const cookie = (n) => { const m = document.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)')); return m ? m[1] : ''; };
  const sha1 = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-1', new TextEncoder().encode(s)))].map((x) => x.toString(16).padStart(2, '0')).join('');

  async function authHeader() {
    const jar = [['SAPISIDHASH', 'SAPISID'], ['SAPISID1PHASH', '__Secure-1PAPISID'], ['SAPISID3PHASH', '__Secure-3PAPISID']];
    const ts = Math.floor(Date.now() / 1000), parts = [];
    for (const [name, ck] of jar) { const v = cookie(ck); if (v) parts.push(name + ' ' + ts + '_' + (await sha1(ts + ' ' + v + ' https://www.youtube.com'))); }
    return parts.join(' ');
  }
  async function browse(body) {
    const auth = await authHeader();
    if (!auth) throw new Error('login_required');
    const key = cfg('INNERTUBE_API_KEY');
    const headers = {
      'Content-Type': 'application/json', Authorization: auth, 'X-Origin': 'https://www.youtube.com',
      'X-Goog-AuthUser': String(cfg('SESSION_INDEX') || 0),
      'X-Youtube-Client-Name': String(cfg('INNERTUBE_CONTEXT_CLIENT_NAME') || 1),
      'X-Youtube-Client-Version': cfg('INNERTUBE_CONTEXT_CLIENT_VERSION') || '',
    };
    const r = await fetch('/youtubei/v1/browse?prettyPrint=false' + (key ? '&key=' + encodeURIComponent(key) : ''), {
      method: 'POST', credentials: 'include', headers, body: JSON.stringify(Object.assign({ context: cfg('INNERTUBE_CONTEXT') }, body)),
    });
    if (r.status === 401 || r.status === 403) throw new Error('login_required');
    if (!r.ok) throw new Error('YouTube ' + r.status);
    return r.json();
  }

  const walk = (o, f) => { if (Array.isArray(o)) o.forEach((x) => walk(x, f)); else if (o && typeof o === 'object') { f(o); for (const k in o) walk(o[k], f); } };
  const txt = (t) => (!t ? '' : typeof t === 'string' ? t : t.simpleText || (t.runs ? t.runs.map((r) => r.text).join('') : '') || t.content || '');
  const MULT = { k: 1e3, n: 1e3, m: 1e6, tr: 1e6, b: 1e9, 'tỷ': 1e9, t: 1e9 };
  function parseCount(s) {
    const m = String(s || '').match(/(\d[\d.,]*)\s*([A-Za-zÀ-ỹ]*)/);
    if (!m) return 0;
    const mul = MULT[m[2].toLowerCase()];
    return mul ? Math.round(parseFloat(m[1].replace(',', '.')) * mul) : parseInt(m[1].replace(/[.,]/g, ''), 10) || 0;
  }
  const contToken = (j) => {
    let tok = '';
    walk(j, (o) => { if (!tok && o.continuationItemRenderer) { const c = o.continuationItemRenderer.continuationEndpoint; tok = (c && c.continuationCommand && c.continuationCommand.token) || ''; } });
    return tok;
  };
  function parsePlaylists(j) {
    const out = [];
    walk(j, (o) => {
      const r = o.gridPlaylistRenderer || o.playlistRenderer;
      if (r && r.playlistId) { out.push({ id: r.playlistId, name: txt(r.title), count: parseCount(txt(r.videoCountText) || r.videoCount || txt(r.thumbnailText)) }); }
      const l = o.lockupViewModel;
      if (l && l.contentType === 'LOCKUP_CONTENT_TYPE_PLAYLIST' && l.contentId) {
        let count = 0;
        walk(l.contentImage, (x) => { if (x.thumbnailBadgeViewModel && !count) count = parseCount(x.thumbnailBadgeViewModel.text); });
        const md = l.metadata && l.metadata.lockupMetadataViewModel;
        out.push({ id: l.contentId, name: txt(md && md.title), count });
      }
    });
    return out;
  }
  function parseVideos(j) {
    const out = [];
    walk(j, (o) => {
      const r = o.playlistVideoRenderer;
      if (!r || !r.videoId || r.isPlayable === false) return;
      const by = r.shortBylineText && r.shortBylineText.runs && r.shortBylineText.runs[0];
      const ch = by && by.navigationEndpoint && by.navigationEndpoint.browseEndpoint;
      const info = r.videoInfo && r.videoInfo.runs && r.videoInfo.runs[0];
      out.push({ id: r.videoId, title: txt(r.title), channel: by ? by.text : '', channelId: (ch && ch.browseId) || '', duration: parseInt(r.lengthSeconds, 10) || 0, views: info ? parseCount(info.text) : 0 });
    });
    return out;
  }
  async function ytPlaylists() {
    let out = [], body = { browseId: 'FEplaylist_aggregation' };
    for (let i = 0; i < 40; i++) {
      const j = await browse(body);
      out = out.concat(parsePlaylists(j));
      const t = contToken(j);
      if (!t) break;
      body = { continuation: t };
      await new Promise((r) => setTimeout(r, 150));
    }
    const seen = new Set(), list = [];
    out.forEach((p) => { if (p.id && !seen.has(p.id)) { seen.add(p.id); list.push(p); } });
    /* Liked videos and Watch later are system playlists: make sure they are offered even if the library page omits them */
    [['LL', 'liked'], ['WL', 'watch_later']].forEach(([id, tag]) => { if (!seen.has(id)) list.push({ id, name: '', sys: tag, count: 0 }); });
    return list;
  }
  async function ytVideos(id) {
    let out = [], body = { browseId: 'VL' + id };
    for (let i = 0; i < 100; i++) {
      const j = await browse(body);
      out = out.concat(parseVideos(j));
      const t = contToken(j);
      if (!t) break;
      body = { continuation: t };
      await new Promise((r) => setTimeout(r, 150));
    }
    const seen = new Set();
    return out.filter((v) => (seen.has(v.id) ? false : seen.add(v.id))).map((v, i) => Object.assign(v, { ts: i }));
  }
  window.__ulistYt = { parseCount, parsePlaylists, parseVideos, contToken };

  window.addEventListener('message', async (e) => {
    if (e.source !== window || !e.data || e.data.ulist !== 1) return;
    if (e.data.type === 'meta') window.postMessage({ ulist: 2, rid: e.data.rid, data: meta() }, '*');
    else if (e.data.type === 'nav') nav(e.data.id);
    else if (e.data.type === 'yt') {
      try { window.postMessage({ ulist: 2, rid: e.data.rid, data: e.data.op === 'playlists' ? await ytPlaylists() : await ytVideos(e.data.id) }, '*'); }
      catch (er) { window.postMessage({ ulist: 2, rid: e.data.rid, error: String((er && er.message) || er) }, '*'); }
    }
  });
})();
