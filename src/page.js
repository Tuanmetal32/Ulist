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

  window.addEventListener('message', (e) => {
    if (e.source !== window || !e.data || e.data.ulist !== 1) return;
    if (e.data.type === 'meta') window.postMessage({ ulist: 2, rid: e.data.rid, data: meta() }, '*');
    else if (e.data.type === 'nav') nav(e.data.id);
  });
})();
