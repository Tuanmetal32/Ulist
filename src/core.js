/* Ulist - content core: shadow root, helpers, morph */
(function (g) {
  const U = g.U;
  const EASE = 'cubic-bezier(.2,.8,.2,1)';
  U.EASE = EASE;
  U.reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  U.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- formatting ---------- */
  U.fmtViews = (n) => {
    if (!n) return '';
    try { return new Intl.NumberFormat(U.lang, { notation: 'compact', maximumFractionDigits: 1 }).format(n) + ' ' + U.t('views'); }
    catch (e) { return n + ' ' + U.t('views'); }
  };
  U.fmtDur = (s) => {
    s = Math.round(s || 0);
    if (!s) return '';
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0');
  };
  U.fmtDate = (ts) => {
    if (!ts) return '';
    try { return new Intl.DateTimeFormat(U.lang, { dateStyle: 'medium' }).format(ts); } catch (e) { return ''; }
  };

  /* ---------- icons (stroke, square caps) ---------- */
  const P = {
    close: '<path d="M4 4l12 12M16 4L4 16"/>',
    plus: '<path d="M10 4v12M4 10h12"/>',
    check: '<path d="M4.5 10.5l3.7 3.7L15.5 6"/>',
    star: '<polygon points="10,2.4 12.4,7.5 18,8.2 13.9,12 15,17.5 10,14.7 5,17.5 6.1,12 2,8.2 7.6,7.5" stroke-linejoin="miter"/>',
    play: '<polygon points="6,4 16,10 6,16" fill="currentColor" stroke="none"/>',
    shuffle: '<path d="M2.5 6h3c4.5 0 4.5 8 9 8h3M2.5 14h3c1.6 0 2.7-1 3.5-2.3M17.5 6h-3c-1.6 0-2.7 1-3.5 2.3M15.5 3.5l2 2.5-2 2.5M15.5 11.5l2 2.5-2 2.5"/>',
    arrow: '<path d="M10 4v12M5 11l5 5 5-5"/>',
    lyric: '<path d="M3 5h14M3 10h9M3 15h12"/>',
    float: '<path d="M2.5 4.5h15v11h-15z"/><path d="M10.5 9.5h7v6h-7z" fill="currentColor"/>',
    minus: '<path d="M4 10h12"/>',
    folder: '<path d="M2.5 5h5l2 2h8v9h-15z"/>',
    back: '<path d="M12 4l-6 6 6 6"/>',
  };
  U.ic = (n, s) => `<svg viewBox="0 0 20 20" width="${s || 18}" height="${s || 18}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" aria-hidden="true">${P[n]}</svg>`;

  /* ---------- root ---------- */
  const themed = new Set();
  const theme = () => (document.documentElement.hasAttribute('dark') ? 'dark' : 'light');
  U.themed = (el) => { themed.add(el); el.setAttribute('data-theme', theme()); return el; };

  /* keep typing inside our UI from triggering YouTube hotkeys */
  const isolateKeys = (host) => ['keydown', 'keypress', 'keyup'].forEach((ev) => host.addEventListener(ev, (e) => e.stopPropagation()));

  U.shadowHost = (css) => {
    const host = document.createElement('div');
    isolateKeys(host);
    host.style.cssText = 'all:initial';
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = '<style>' + (css || g.ULIST_CSS) + '</style><div class="u"></div>';
    const wrap = root.querySelector('.u');
    U.themed(wrap);
    return { host, root, wrap };
  };

  /* transparency of the Ulist window, 0-60 percent (default 30): lets the YouTube page show through */
  U.applyTransparency = (tp) => {
    if (tp == null) tp = g.UStore && g.UStore.settings.transparency;
    if (tp == null) tp = 30;
    if (U.rootEl) U.rootEl.style.setProperty('--pct', (100 - tp) + '%');
  };

  U.init = () => {
    const host = document.createElement('div');
    host.id = 'ulist-host';
    isolateKeys(host);
    host.style.cssText = 'all:initial;position:fixed;top:0;left:0;width:0;height:0;z-index:2147483000';
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = '<style>' + g.ULIST_CSS + '</style><div class="u"></div>';
    U.rootEl = root.querySelector('.u');
    U.themed(U.rootEl);
    document.documentElement.appendChild(host);
    U.applyTransparency();
    new MutationObserver(() => themed.forEach((el) => el.setAttribute('data-theme', theme()))).observe(document.documentElement, { attributes: true, attributeFilter: ['dark'] });
  };

  /* ---------- morph helpers ---------- */
  function insetFrom(box, r) {
    const b = box.getBoundingClientRect();
    const c = (v) => Math.max(0, v);
    return `inset(${c(r.top - b.top)}px ${c(b.right - r.right)}px ${c(b.bottom - r.bottom)}px ${c(r.left - b.left)}px)`;
  }
  /* grow an element out of the rect of the control that opened it */
  U.morphIn = (el, from, dur) => {
    el.hidden = false;
    if (U.reduce() || !from) return Promise.resolve();
    const a = el.animate([{ clipPath: insetFrom(el, from), opacity: 0.2 }, { clipPath: 'inset(0px 0px 0px 0px)', opacity: 1 }], { duration: dur || 460, easing: EASE, fill: 'backwards' });
    const kids = [...el.children];
    kids.forEach((k, i) => k.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 90 + i * 45, easing: EASE, fill: 'backwards' }));
    return a.finished.catch(() => {});
  };
  U.morphOut = async (el, to, dur) => {
    if (!U.reduce() && to) {
      const a = el.animate([{ clipPath: 'inset(0px 0px 0px 0px)', opacity: 1 }, { clipPath: insetFrom(el, to), opacity: 0 }], { duration: dur || 320, easing: EASE, fill: 'forwards' });
      try { await Promise.race([a.finished, new Promise((r) => setTimeout(r, (dur || 320) + 150))]); } catch (e) { /* cancelled */ }
      a.cancel();
    }
    el.hidden = true;
  };

  /* FLIP: animate children of a container to their new positions after mutate() */
  U.flip = (box, mutate) => {
    const key = (c) => c.dataset && c.dataset.k;
    const bb = box.getBoundingClientRect();
    const first = new Map();
    [...box.children].forEach((c) => { const k = key(c); if (k) first.set(k, c.getBoundingClientRect()); });
    mutate();
    if (U.reduce()) return;
    let n = 0;
    [...box.children].forEach((c) => {
      const k = key(c);
      if (!k) return;
      const l = c.getBoundingClientRect();
      if (l.bottom < bb.top - 50 || l.top > bb.bottom + 50) return;
      if (++n > 60) return;
      const f = first.get(k);
      if (f) {
        const dy = f.top - l.top;
        if (dy) c.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 480, easing: EASE });
      } else c.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: EASE });
    });
  };

  /* slide an indicator under/over the active child */
  U.slide = (ind, box, sel, animate) => {
    const t = box.querySelector(sel);
    if (!t) { ind.style.opacity = 0; return; }
    ind.style.opacity = 1;
    if (!animate) ind.style.transition = 'none';
    ind.style.width = t.offsetWidth + 'px';
    ind.style.transform = `translateX(${t.offsetLeft}px)`;
    if (!animate) { void ind.offsetWidth; ind.style.transition = ''; }
  };

  /* ask the page-world bridge for the signed-in user's YouTube playlists / playlist videos */
  U.yt = (op, id) => new Promise((res) => {
    const rid = Math.random().toString(36).slice(2);
    const done = (v) => { globalThis.removeEventListener('message', h); clearTimeout(to); res(v); };
    const h = (e) => { if (e.source === globalThis && e.data && e.data.ulist === 2 && e.data.rid === rid) done(e.data.error ? { error: e.data.error } : { data: e.data.data }); };
    const to = setTimeout(() => done({ error: 'timeout' }), op === 'playlists' ? 60000 : 180000);
    globalThis.addEventListener('message', h);
    globalThis.postMessage({ ulist: 1, type: 'yt', op, id, rid }, '*');
  });

  /* ---------- video helpers ---------- */
  U.vid = () => {
    try { if (location.pathname === '/watch') return new URL(location.href).searchParams.get('v') || ''; } catch (e) { /* noop */ }
    return '';
  };
  U.thumb = (id) => 'https://i.ytimg.com/vi/' + id + '/mqdefault.jpg';
  U.videoEl = () => document.querySelector('video.html5-main-video') || document.querySelector('video');
})(globalThis);
