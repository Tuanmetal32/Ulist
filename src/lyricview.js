/* Ulist - lyric renderer usable in any document (shadow root, PiP window, popup) */
(function (g) {
  g.ULyricView = function (doc, opts) {
    opts = opts || {};
    const el = doc.createElement('div');
    el.className = 'lv';
    let lines = [], synced = false, cur = -1, hold = 0;

    function size(n) { el.style.setProperty('--lv', n + 'px'); }
    size(opts.size || 20);

    function set(l) {
      lines = (l && l.lines) || [];
      synced = !!(l && l.synced);
      cur = -1;
      el.textContent = '';
      el.scrollTop = 0;
      el.classList.toggle('plain', !synced);
      const frag = doc.createDocumentFragment();
      lines.forEach((ln, i) => {
        const p = doc.createElement('p');
        p.textContent = ln.text;
        p.dataset.i = i;
        if (synced) p.className = 's';
        frag.appendChild(p);
      });
      el.appendChild(frag);
    }
    function tick(t) {
      if (!synced || !lines.length) return;
      let lo = 0, hi = lines.length - 1, idx = -1;
      while (lo <= hi) {
        const m = (lo + hi) >> 1;
        if (lines[m].t <= t + 0.2) { idx = m; lo = m + 1; } else hi = m - 1;
      }
      if (idx === cur) return;
      const ps = el.children;
      if (ps[cur]) ps[cur].classList.remove('on');
      cur = idx;
      const p = ps[idx];
      if (p) {
        p.classList.add('on');
        if (Date.now() > hold) el.scrollTo({ top: p.offsetTop - el.clientHeight / 2 + p.offsetHeight / 2, behavior: 'smooth' });
      }
    }
    el.addEventListener('click', (e) => {
      const p = e.target.closest && e.target.closest('p.s');
      if (p && opts.onSeek) { hold = 0; opts.onSeek(lines[+p.dataset.i].t); }
    });
    el.addEventListener('wheel', () => { hold = Date.now() + 3500; }, { passive: true });
    el.addEventListener('touchmove', () => { hold = Date.now() + 3500; }, { passive: true });
    return { el, set, tick, size };
  };
})(globalThis);
