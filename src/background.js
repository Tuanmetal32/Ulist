/* Ulist - background (service worker on Chrome/Edge, event page on Firefox) */
if (typeof importScripts === 'function') importScripts('config.js', 'api.js', 'store.js', 'lyrics.js', 'drive.js', 'updater.js');

(function (g) {
  const api = g.UAPI, St = g.UStore;

  const dec = (s) => String(s || '').replace(/&(#x?[0-9a-f]+|amp|lt|gt|quot|apos);/gi, (m, e) => {
    if (e[0] === '#') return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1));
    return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[e.toLowerCase()];
  });

  function parseFeed(xml) {
    const head = xml.replace(/<entry>[\s\S]*$/, '');
    const title = dec((head.match(/<title>([^<]*)</) || [])[1] || '');
    const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((m) => {
      const e = m[1], x = (re) => { const r = e.match(re); return r ? r[1] : ''; };
      return {
        id: x(/<yt:videoId>([^<]+)</), title: dec(x(/<title>([^<]*)</)), channelId: x(/<yt:channelId>([^<]+)</),
        channel: dec(x(/<name>([^<]*)</)), published: Date.parse(x(/<published>([^<]+)</)) || 0,
        views: +x(/<media:statistics views="(\d+)"/) || 0,
      };
    }).filter((v) => v.id);
    return { title, entries };
  }
  async function feed(id) {
    const r = await fetch('https://www.youtube.com/feeds/videos.xml?channel_id=' + encodeURIComponent(id));
    if (!r.ok) throw new Error('Feed ' + r.status);
    return parseFeed(await r.text());
  }

  async function resolve(q) {
    q = String(q || '').trim();
    let id = (q.match(/UC[\w-]{22}/) || [])[0];
    let handle = '', thumb = '';
    if (!id) {
      const h = q.match(/@[\w.\-%]+/);
      let url = '';
      if (h) { handle = decodeURIComponent(h[0]); url = 'https://www.youtube.com/' + h[0]; }
      else if (/youtube\.com\/(c|user)\//i.test(q)) url = q.startsWith('http') ? q : 'https://' + q;
      else if (/^[\w.\-]+$/.test(q)) { handle = '@' + q; url = 'https://www.youtube.com/@' + q; }
      if (!url) throw new Error('?');
      const html = await (await fetch(url, { headers: { 'Accept-Language': 'en' } })).text();
      id = (html.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/channel\/(UC[\w-]{22})"/) || html.match(/"externalId":"(UC[\w-]{22})"/) || html.match(/"channelId":"(UC[\w-]{22})"/) || [])[1];
      thumb = dec((html.match(/<meta property="og:image" content="([^"]+)"/) || [])[1] || '');
    }
    if (!id) throw new Error('Channel not found');
    const f = await feed(id);
    return { id, name: f.title || handle || id, handle, thumb };
  }

  async function handle(m) {
    switch (m.u) {
      case 'lyrics': return (await g.ULyrics.get(m)) || {};
      case 'feed': return { entries: (await feed(m.id)).entries };
      case 'resolve': return resolve(m.q);
      case 'openUpdate': await api.tabs.create({ url: api.runtime.getURL('update.html') }); return {};
      case 'update': return m.op === 'check' ? g.UUpdater.check() : g.UUpdater.status();
      case 'drive': {
        const D = g.UDrive;
        switch (m.op) {
          case 'status': return D.status();
          case 'connect': return D.connect();
          case 'disconnect': return D.disconnect();
          case 'auto': return D.auto(m.value);
          case 'folders': return D.folders(m.parent);
          case 'mkdir': return D.mkdir(m.parent, m.name);
          case 'folder': return D.folder(m.id, m.name);
          case 'sync': await D.syncNow(); return {};
        }
      }
    }
    return {};
  }

  api.runtime.onMessage.addListener((m, sender, send) => {
    if (!m || !m.u) return false;
    handle(m).then(send, (e) => send({ error: String((e && e.message) || e) }));
    return true;
  });

  /* ---------- auto sync ---------- */
  let timer = 0;
  const kick = async (ms) => {
    if (!(await g.UDrive.autoEnabled())) return;
    clearTimeout(timer);
    timer = setTimeout(() => g.UDrive.syncNow(), ms);
  };
  api.storage.onChanged.addListener((ch, area) => { if (area === 'local' && ch[St.KEY]) kick(5000); });
  const arm = () => {
    try {
      api.alarms.create('ulist-sync', { periodInMinutes: 5 });
      api.alarms.create('ulist-update', { periodInMinutes: 360 });
    } catch (e) { /* noop */ }
  };
  api.runtime.onInstalled.addListener(() => { arm(); g.UUpdater.check(); });
  api.runtime.onStartup.addListener(() => { arm(); kick(1500); g.UUpdater.check(); });
  api.alarms.onAlarm.addListener((a) => {
    if (a.name === 'ulist-sync') kick(100);
    if (a.name === 'ulist-update') g.UUpdater.check();
  });
  api.action.onClicked.addListener(() => api.tabs.create({ url: api.runtime.getURL('update.html') }));
  arm();
})(typeof globalThis !== 'undefined' ? globalThis : self);
