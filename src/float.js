/* Ulist - popup float window (fallback when Document PiP is unavailable, e.g. Firefox) */
(function (g) {
  const api = g.UAPI;
  const st = document.createElement('style');
  st.textContent = g.ULIST_CSS + 'html,body{margin:0;height:100%}';
  document.head.appendChild(st);
  document.body.className = 'u';
  document.body.innerHTML = '<div class="fw"><div class="dk-h"><div class="dk-t"><b></b><small></small></div><button class="ib" data-a="sm"><b>A-</b></button><button class="ib" data-a="lg"><b>A+</b></button></div></div>';
  const wrap = document.body.firstChild;
  let tab = null, size = 20, last = '';
  const view = g.ULyricView(document, { size, onSeek: (s) => { if (tab != null) api.tabs.sendMessage(tab, { ulyr: 'seek', t: s }).catch(() => {}); } });
  wrap.appendChild(view.el);
  wrap.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    size = Math.max(12, Math.min(40, size + (b.dataset.a === 'lg' ? 2 : -2)));
    view.size(size);
  });
  api.runtime.onMessage.addListener((m, sender) => {
    if (!m || !m.ulyr) return;
    if (sender && sender.tab) tab = sender.tab.id;
    if (m.ulyr === 'state') {
      document.body.setAttribute('data-theme', m.theme || 'dark');
      const key = m.title + (m.data ? m.data.lines.length + m.data.source : '');
      if (key !== last) { last = key; view.set(m.data); }
      if (m.size && m.size !== size) { size = m.size; view.size(size); }
      wrap.querySelector('.dk-t b').textContent = m.title || '';
      wrap.querySelector('.dk-t small').textContent = m.sub || '';
      document.title = (m.title || 'Ulist');
    }
    view.tick(m.t || 0);
  });
})(globalThis);
