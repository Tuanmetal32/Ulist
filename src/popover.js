/* Ulist - the +Ulist popover: playlists, stars, channel */
(function (g) {
  const U = g.U, St = g.UStore, esc = U.esc, t = (k) => U.t(k);
  let pop = null, anchor = null, m = null, ids = '';

  function ensure() {
    if (pop) return;
    pop = document.createElement('div');
    pop.className = 'pop';
    pop.hidden = true;
    U.rootEl.appendChild(pop);
    pop.addEventListener('click', onClick);
    pop.addEventListener('submit', onSubmit);
    pop.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); U.closePop(); } });
    document.addEventListener('pointerdown', (e) => {
      if (!pop || pop.hidden) return;
      const p = e.composedPath();
      if (p.includes(pop) || (anchor && p.includes(anchor))) return;
      U.closePop();
    }, true);
    St.on((w) => { if (w === 'data' && pop && !pop.hidden) patch(); });
  }

  function place(r) {
    const w = 300;
    pop.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px';
    pop.style.top = r.bottom + 8 + 'px';
    const h = pop.offsetHeight;
    if (r.bottom + 8 + h > innerHeight - 8) pop.style.top = Math.max(8, r.top - h - 8) + 'px';
  }

  const star = (n, on) => `<button class="${on ? 'on' : ''}" data-act="star" data-n="${n}" aria-label="${n}">${U.ic('star', 18)}</button>`;

  function render() {
    const d = St.data, pls = St.plList(d), inPl = new Set(St.playlistsOf(d, m.id));
    const v = d.videos[m.id] || {};
    const ch = m.channelId && d.channels[m.channelId] && !d.channels[m.channelId].deleted;
    ids = pls.map((p) => p.id).join();
    pop.innerHTML = `
      <div class="ph"><span>${t('save_to')}</span><button class="ib" data-act="x" aria-label="${t('close')}">${U.ic('close', 16)}</button></div>
      <div class="pls">${pls.map((p) => `<button class="pr${inPl.has(p.id) ? ' on' : ''}" data-act="tog" data-id="${esc(p.id)}"><span class="cb">${U.ic('check', 14)}</span><span class="pn">${esc(p.name)}</span><span class="pc">${St.plCount(d, p.id)}</span></button>`).join('')}</div>
      <form class="add" autocomplete="off"><input name="v" maxlength="80" placeholder="${t('new_pl')}"><button aria-label="${t('add')}">${U.ic('plus')}</button></form>
      <div class="pf"><span>${t('rating')}</span><div class="stars">${[1, 2, 3].map((n) => star(n, (v.stars || 0) >= n)).join('')}</div></div>
      ${m.channelId ? `<div class="pf"><b>${esc(m.channel || '')}</b><button class="btn" data-act="ch">${ch ? t('ch_remove') : t('add_this_ch')}</button></div>` : ''}`;
  }

  function patch() {
    const d = St.data, pls = St.plList(d);
    if (pls.map((p) => p.id).join() !== ids) { render(); return; }
    const inPl = new Set(St.playlistsOf(d, m.id));
    pop.querySelectorAll('.pr').forEach((r) => {
      r.classList.toggle('on', inPl.has(r.dataset.id));
      r.querySelector('.pc').textContent = St.plCount(d, r.dataset.id);
    });
    const v = d.videos[m.id] || {};
    pop.querySelectorAll('.stars button').forEach((b) => b.classList.toggle('on', (v.stars || 0) >= +b.dataset.n));
    const cb = pop.querySelector('[data-act=ch]');
    if (cb) { const ch = m.channelId && d.channels[m.channelId] && !d.channels[m.channelId].deleted; cb.textContent = ch ? t('ch_remove') : t('add_this_ch'); }
  }

  async function onClick(e) {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const d = St.data;
    if (b.dataset.act === 'x') U.closePop();
    else if (b.dataset.act === 'tog') {
      const on = St.playlistsOf(d, m.id).includes(b.dataset.id);
      b.classList.toggle('on', !on);
      if (on) St.removeVideo(b.dataset.id, m.id); else St.addVideo(b.dataset.id, m);
    } else if (b.dataset.act === 'star') {
      const cur = (d.videos[m.id] || {}).stars || 0, n = +b.dataset.n;
      St.setStars(m, cur === n ? 0 : n);
    } else if (b.dataset.act === 'ch') {
      const has = d.channels[m.channelId] && !d.channels[m.channelId].deleted;
      if (has) St.removeChannel(m.channelId); else St.addChannel({ id: m.channelId, name: m.channel });
    }
  }
  async function onSubmit(e) {
    e.preventDefault();
    const i = pop.querySelector('input');
    const v = i.value.trim();
    if (!v) return;
    const id = await St.createPlaylist(v);
    await St.addVideo(id, m);
    i.value = '';
  }

  U.openPop = (a, meta) => {
    ensure();
    if (!pop.hidden && anchor === a) { U.closePop(); return; }
    anchor = a; m = meta;
    render();
    pop.hidden = false;
    const r = a.getBoundingClientRect();
    place(r);
    pop.hidden = true;
    U.morphIn(pop, r, 380);
    if (U.onPop) U.onPop(true);
  };
  U.closePop = () => {
    if (!pop || pop.hidden) return;
    const r = anchor && anchor.getBoundingClientRect();
    if (U.onPop) U.onPop(false);
    U.morphOut(pop, r, 260);
  };
})(globalThis);
