/* Ulist - multi-source lyric lookup (background). Sources: LRCLIB, NetEase, lyrics.ovh */
(function (g) {
  const api = g.UAPI;

  /* ---------- title cleaning ---------- */
  const NOISE = /\b(official\s*(music\s*)?(video|audio|mv|lyric\s*video)|music\s*video|lyric\s*video|lyrics?|audio|visuali[sz]er|karaoke|full\s*(hd|version)|hd|4k|mv|m\/v)\b/gi;
  function cleanTitle(s) {
    return String(s || '')
      .replace(/\([^)]*\)|\[[^\]]*\]|【[^】]*】|「[^」]*」|『[^』]*』/g, ' ')
      .replace(NOISE, ' ')
      .replace(/\s+(ft|feat)\.?\s.*$/i, ' ')
      .replace(/["“”]/g, '')
      .replace(/\s+/g, ' ').replace(/^[\s\-–|]+|[\s\-–|]+$/g, '').trim();
  }
  function cleanChannel(s) {
    return String(s || '').replace(/\s*-\s*Topic$/i, '').replace(/VEVO$/i, '').replace(/\b(official|music|channel)\b/gi, '').replace(/\s+/g, ' ').trim();
  }
  function candidates(title, channel) {
    const ct = cleanTitle(title), ch = cleanChannel(channel);
    const out = [];
    const parts = ct.split(/\s+[-–—|]\s+/).map((x) => x.trim()).filter(Boolean);
    if (parts.length >= 2) {
      out.push({ artist: parts[0], track: parts.slice(1).join(' ') });
      out.push({ artist: parts[parts.length - 1], track: parts[0] });
    }
    if (ch) out.push({ artist: ch, track: parts.length >= 2 ? parts[1] : ct });
    out.push({ artist: '', track: ct });
    const seen = new Set();
    return out.filter((c) => { const k = c.artist + '|' + c.track; if (!c.track || seen.has(k)) return false; seen.add(k); return true; }).slice(0, 4);
  }

  /* ---------- LRC ---------- */
  function parseLrc(txt) {
    const lines = [];
    String(txt || '').split(/\r?\n/).forEach((raw) => {
      const re = /\[(\d+):(\d+(?:[.:]\d+)?)\]/g;
      const ts = [];
      let m, last = 0;
      while ((m = re.exec(raw))) { ts.push(+m[1] * 60 + parseFloat(m[2].replace(':', '.'))); last = re.lastIndex; }
      if (!ts.length) return;
      const text = raw.slice(last).replace(/<\d+:\d+(?:\.\d+)?>/g, '').trim();
      if (!text) return;
      ts.forEach((t) => lines.push({ t, text }));
    });
    return lines.sort((a, b) => a.t - b.t);
  }
  const plainLines = (txt) => String(txt || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean).map((text) => ({ t: null, text }));
  const synced = (source, txt) => { const lines = parseLrc(txt); return lines.length > 3 ? { source, synced: true, lines } : null; };
  const plain = (source, txt) => { const lines = plainLines(txt); return lines.length > 3 ? { source, synced: false, lines } : null; };

  async function getJson(url, ms) {
    const ctl = new AbortController();
    const to = setTimeout(() => ctl.abort(), ms || 8000);
    try {
      const r = await fetch(url, { signal: ctl.signal });
      if (!r.ok) return null;
      return await r.json();
    } catch (e) { return null; } finally { clearTimeout(to); }
  }
  const q = (o) => Object.entries(o).filter(([, v]) => v !== '' && v != null).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');

  /* ---------- sources ---------- */
  async function lrclib(c, dur) {
    let j = null;
    if (c.artist) j = await getJson('https://lrclib.net/api/get?' + q({ artist_name: c.artist, track_name: c.track, duration: dur || '' }));
    if (!j || (!j.syncedLyrics && !j.plainLyrics)) {
      const arr = await getJson('https://lrclib.net/api/search?' + q(c.artist ? { artist_name: c.artist, track_name: c.track } : { q: c.track }));
      if (Array.isArray(arr) && arr.length) {
        const ok = arr.filter((x) => x.syncedLyrics || x.plainLyrics);
        ok.sort((a, b) => (!!b.syncedLyrics - !!a.syncedLyrics) || Math.abs((a.duration || 0) - dur) - Math.abs((b.duration || 0) - dur));
        const best = ok[0];
        if (best && (!dur || !best.duration || Math.abs(best.duration - dur) <= 8)) j = best;
      }
    }
    if (!j) return null;
    return (j.syncedLyrics && synced('LRCLIB', j.syncedLyrics)) || (j.plainLyrics && plain('LRCLIB', j.plainLyrics)) || null;
  }

  async function netease(c, dur) {
    const s = await getJson('https://music.163.com/api/search/get?' + q({ s: (c.artist + ' ' + c.track).trim(), type: 1, limit: 6 }));
    const songs = s && s.result && s.result.songs;
    if (!songs || !songs.length) return null;
    const near = songs.filter((x) => !dur || !x.duration || Math.abs(x.duration / 1000 - dur) <= 8);
    const pick = (near.length ? near : songs.slice(0, 1))[0];
    if (!near.length && dur) return null;
    const l = await getJson('https://music.163.com/api/song/lyric?' + q({ id: pick.id, lv: 1, kv: 1, tv: -1 }));
    const txt = l && l.lrc && l.lrc.lyric;
    return (txt && synced('NetEase', txt)) || null;
  }

  async function ovh(c) {
    if (!c.artist) return null;
    const j = await getJson('https://api.lyrics.ovh/v1/' + encodeURIComponent(c.artist) + '/' + encodeURIComponent(c.track));
    return j && j.lyrics ? plain('lyrics.ovh', j.lyrics) : null;
  }

  /* ---------- orchestration ---------- */
  async function find(title, channel, dur) {
    const cands = candidates(title, channel);
    const jobs = [];
    cands.forEach((c) => { jobs.push(() => lrclib(c, dur), () => netease(c, dur)); });
    cands.slice(0, 2).forEach((c) => jobs.push(() => ovh(c)));
    let best = null, left = jobs.length;
    return new Promise((resolve) => {
      jobs.forEach((j) => {
        j().catch(() => null).then((r) => {
          if (r && (!best || (r.synced && !best.synced))) best = r;
          if (r && r.synced) { resolve(r); return; }
          if (--left <= 0) resolve(best);
        });
      });
    });
  }

  const cacheKey = 'ulist-lyrics';
  g.ULyrics = {
    candidates, parseLrc, cleanTitle,
    async get({ id, title, channel, duration }) {
      const store = (await api.storage.local.get(cacheKey))[cacheKey] || {};
      if (store[id]) return store[id].none ? null : store[id].r;
      const r = await find(title, channel, duration || 0);
      const keys = Object.keys(store);
      if (keys.length > 150) delete store[keys[0]];
      store[id] = r ? { r } : { none: 1 };
      await api.storage.local.set({ [cacheKey]: store });
      return r;
    },
  };
})(typeof globalThis !== 'undefined' ? globalThis : self);
