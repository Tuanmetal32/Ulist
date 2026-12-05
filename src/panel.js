/* Ulist - management panel (playlists / channels / settings) */
(function (g) {
  const U = g.U, St = g.UStore, esc = U.esc, t = (k) => U.t(k);
  const S = (U.S = {
    open: false, tab: 'pl', pl: 'all', ch: null, sort: { k: 'shuf', d: -1 }, shuf: {}, feed: {},
    yt: { st: 'idle', list: [], at: 0, err: '' }, ytv: {},
    limit: 36, editing: false, delArm: null, addErr: '', busy: false, sync: null, msg: '', view: [],
  });
  const el = {};
  let built = false, delTimer = 0;

  /* ================= data helpers ================= */
  const meta = (v) => ({ id: v.id, title: v.title, channel: v.channel, channelId: v.channelId, views: v.views, duration: v.duration, published: v.published });
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const isYt = (id) => typeof id === 'string' && id.startsWith('yt:');
  const ytName = (p) => (p.sys === 'liked' ? t('yt_liked') : p.sys === 'watch_later' ? t('yt_wl') : p.name || p.id);
  const ctxKey = () => S.tab + ':' + (S.tab === 'pl' ? S.pl : S.ch);

  function rawVideos() {
    const d = St.data;
    if (S.tab === 'pl' && S.pl === 'all') return allVideos();
    if (S.tab === 'pl' && isYt(S.pl)) {
      const yv = S.ytv[S.pl];
      return ((yv && yv.items) || []).map((x) => Object.assign({}, x, { stars: (d.videos[x.id] || {}).stars || 0 }));
    }
    if (S.tab === 'pl') return St.plItems(d, S.pl).map((v) => Object.assign(v, { ts: v.added }));
    const map = new Map();
    const f = S.feed[S.ch];
    if (f && f.entries) f.entries.forEach((e) => map.set(e.id, Object.assign({}, e, { ts: e.published })));
    Object.values(d.videos).forEach((v) => {
      if (v.channelId !== S.ch) return;
      if (!(v.stars || St.playlistsOf(d, v.id).length)) return;
      map.set(v.id, Object.assign({}, map.get(v.id) || {}, v, { ts: (map.get(v.id) && map.get(v.id).ts) || v.published || v.updated || 0 }));
    });
    map.forEach((v, id) => { const sv = d.videos[id]; v.stars = (sv && sv.stars) || 0; });
    return [...map.values()];
  }
  function sorted(list) {
    const { k, d } = S.sort;
    if (k === 'shuf') {
      const key = ctxKey();
      let o = S.shuf[key] || [];
      const ids = new Set(list.map((v) => v.id));
      o = o.filter((i) => ids.has(i));
      const have = new Set(o);
      const rest = shuffle(list.filter((v) => !have.has(v.id)).map((v) => v.id));
      o = S.shuf[key] = o.concat(rest);
      const m = new Map(list.map((v) => [v.id, v]));
      return o.map((i) => m.get(i));
    }
    const val = k === 'date' ? (v) => v.ts || 0 : k === 'views' ? (v) => v.views || 0 : (v) => v.stars || 0;
    return list.slice().sort((a, b) => (val(a) - val(b)) * d || (b.ts || 0) - (a.ts || 0));
  }

  /* ================= build ================= */
  function build() {
    if (built) return;
    built = true;
    U.rootEl.insertAdjacentHTML('beforeend', `
      <div class="scrim" hidden></div>
      <section class="panel" hidden role="dialog" aria-label="Ulist" tabindex="-1">
        <header class="hd">
          <span class="logo">Ulist</span>
          <nav class="tabs"></nav>
          <button class="ib" data-act="close" aria-label="${t('close')}">${U.ic('close')}</button>
        </header>
        <div class="bd">
          <aside class="left">
            <form class="add" data-form="add" autocomplete="off"><input name="v" maxlength="200"><button aria-label="${t('add')}">${U.ic('plus')}</button></form>
            <div class="er err" hidden></div>
            <div class="ll"><i class="mark"></i><div class="items"></div></div>
          </aside>
          <main class="right"></main>
          <div class="home"></div>
          <div class="set"></div>
        </div>
      </section>`);
    const q = (s) => U.rootEl.querySelector(s);
    el.scrim = q('.scrim'); el.panel = q('.panel'); el.tabs = q('.tabs'); el.bd = q('.bd');
    el.left = q('.left'); el.form = q('.add'); el.input = q('.add input'); el.err = q('.er');
    el.ll = q('.ll'); el.mark = q('.mark'); el.items = q('.items'); el.right = q('.right'); el.set = q('.set'); el.home = q('.home');
    el.scrim.addEventListener('click', () => U.closePanel());
    el.panel.addEventListener('click', onClick);
    el.panel.addEventListener('submit', onSubmit);
    el.panel.addEventListener('change', onChange);
    el.panel.addEventListener('input', (e) => {
      if (!e.target.matches('[data-tp]')) return;
      const v = +e.target.value;
      el.set.querySelector('[data-tpv]').textContent = v + '%';
      U.applyTransparency(v);
    });
    el.panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); if (S.editing) { S.editing = false; renderPl(true); } else U.closePanel(); } });
    St.on((w) => {
      if (!S.open) return;
      if (w === 'data') { if (wallTab()) { renderLeft(false); renderPl(true); } else { renderLeft(false); if (S.tab !== 'set') { renderHead(); renderRows(true); } } }
      else if (w === 'settings') renderAll(false);
      else if (w === 'sync') loadSync();
    });
  }

  /* ================= render ================= */
  function renderTabs(anim) {
    const tabs = [['pl', 'tab_pl'], ['ch', 'tab_ch'], ['set', 'tab_set']];
    el.tabs.innerHTML = tabs.map(([k, l]) => `<button class="tab${S.tab === k ? ' on' : ''}" data-act="tab" data-tab="${k}">${t(l)}</button>`).join('') + '<i class="ind"></i>';
    U.slide(el.tabs.querySelector('.ind'), el.tabs, '.tab.on', anim);
  }

  function selected() { return S.tab === 'pl' ? S.pl : S.ch; }

  function renderLeft(anim) {
    if (!wallTab()) return;
    const d = St.data, isPl = S.tab === 'pl';
    el.input.placeholder = isPl ? t('new_pl') : t('ch_ph');
    const list = isPl ? St.plList(d) : St.chList(d);
    const rc = d.recent && d.recent.type === S.tab ? d.recent.id : null;
    const allRow = isPl ? `<button class="li${S.pl === 'all' ? ' on' : ''}" data-act="sel" data-id="all"><span class="n">${t('home_all')} · ${t('home_rand')}</span></button>` : '';
    const leftHtml = allRow + (list.length ? list.map((x) => {
      const on = x.id === selected();
      const tag = x.id === rc ? `<span class="tag">${t('recent')}</span>` : '';
      const tail = isPl ? `<span class="c">${St.plCount(d, x.id)}</span>` : '';
      const av = isPl ? '' : `<span class="av">${esc((x.name || '?').trim().charAt(0).toUpperCase())}</span>`;
      return `<button class="li${on ? ' on' : ''}" data-act="sel" data-id="${esc(x.id)}">${av}<span class="n">${esc(x.name)}</span>${tag}${tail}</button>`;
    }).join('') : `<div class="note">${t(isPl ? 'empty_pl' : 'empty_ch')}</div>`) + (isPl ? ytSection() : '');
    const probe = document.createElement('div');
    probe.innerHTML = leftHtml;
    if (probe.innerHTML === el.items.innerHTML) { placeMark(false); return; } /* identical: leave the DOM alone (no flicker) */
    el.items.innerHTML = leftHtml;
    placeMark(anim);
  }
  /* the signed-in YouTube account's own playlists, below the Ulist ones */
  function ytSection() {
    const y = S.yt;
    let body = '';
    if (y.st === 'loading' || y.st === 'idle') body = `<div class="note">${t('yt_loading')}</div>`;
    else if (y.st === 'err') body = `<div class="note">${y.err === 'login_required' ? t('yt_login') : t('yt_fail') + ': ' + esc(y.err)}</div>`;
    else if (!y.list.length) body = `<div class="note">${t('yt_none')}</div>`;
    else body = y.list.map((p) => { const id = 'yt:' + p.id; return `<button class="li${id === S.pl ? ' on' : ''}" data-act="sel" data-id="${esc(id)}"><span class="n">${esc(ytName(p))}</span><span class="c">${p.count || ''}</span></button>`; }).join('');
    const rl = y.st === 'ok' || y.st === 'err' ? `<button data-act="yt-reload">${t('yt_refresh')}</button>` : '';
    return `<div class="sec"><span>${t('yt_account')}</span>${rl}</div>${body}`;
  }
  function placeMark(anim) {
    const on = el.items.querySelector('.li.on');
    if (!on) { el.mark.style.opacity = 0; return; }
    el.mark.style.opacity = 1;
    if (!anim) el.mark.style.transition = 'none';
    el.mark.style.height = on.offsetHeight + 'px';
    el.mark.style.transform = `translateY(${on.offsetTop}px)`;
    if (!anim) { void el.mark.offsetWidth; el.mark.style.transition = ''; }
  }

  function current() {
    const d = St.data;
    if (S.tab === 'pl' && isYt(S.pl)) { const p = S.yt.list.find((x) => 'yt:' + x.id === S.pl); return p ? { id: S.pl, name: ytName(p), yt: true, ytid: p.id } : null; }
    if (S.tab === 'pl') { const p = d.playlists[S.pl]; return p && !p.deleted ? p : null; }
    const c = d.channels[S.ch];
    return c && !c.deleted ? c : null;
  }

  function renderRight(anim) {
    const it = current();
    if (!it) {
      el.right.innerHTML = `<div class="note">${t('pick')}</div>`;
      return;
    }
    el.right.innerHTML = '<div class="rh"></div><div class="rl"></div>';
    el.head = el.right.querySelector('.rh');
    el.rl = el.right.querySelector('.rl');
    renderHead();
    renderRows(false);
    if (anim && !U.reduce()) {
      [...el.right.children].forEach((c, i) => c.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: i * 50, easing: U.EASE, fill: 'backwards' }));
    }
  }

  function renderHead() {
    const it = current();
    if (!it || !el.head || S.editing && el.head.querySelector('input')) return;
    const isPl = S.tab === 'pl';
    const yv = it.yt ? S.ytv[it.id] : null;
    const n = it.yt ? ((yv && yv.items) || []).length : isPl ? St.plCount(St.data, it.id) : rawVideos().length;
    const loading = it.yt ? !!(yv && yv.loading) : !isPl && S.feed[it.id] === 'loading';
    const seg = [['shuf', 's_shuf'], ['date', 's_date'], ['views', 's_views'], ['stars', 's_stars']].map(([k, l]) => {
      const on = S.sort.k === k;
      const ar = k === 'shuf' ? U.ic('shuffle', 15) : on ? `<span class="ar">${U.ic('arrow', 13).replace('<svg', S.sort.d > 0 ? '<svg class="up"' : '<svg')}</span>` : '';
      return `<button class="${on ? 'on' : ''}" data-act="sort" data-k="${k}">${k === 'shuf' ? ar : ''}${t(l)}${k !== 'shuf' ? ar : ''}</button>`;
    }).join('');
    const title = S.editing ? `<input value="${esc(it.name)}" maxlength="80" data-edit>` : `<h2>${esc(it.name)}</h2>`;
    const armed = S.delArm === it.id;
    const tail = it.yt
      ? `<a class="btn" href="https://www.youtube.com/playlist?list=${esc(it.ytid)}" target="_self" style="text-decoration:none;color:inherit">${t('yt_open')}</a>`
      : `${isPl ? `<button class="btn" data-act="rename">${t('rename')}</button>` : `<a class="btn" href="https://www.youtube.com/channel/${esc(it.id)}" target="_self" style="text-decoration:none;color:inherit">${t('open_ch')}</a>`}
        <button class="btn${armed ? ' warn' : ''}" data-act="del">${armed ? t('del_ok') : isPl ? t('del') : t('ch_remove')}</button>`;
    el.head.innerHTML = `
      <div class="rt">${title}<span class="m">${loading ? t('loading') : n + ' ' + t('videos')}</span></div>
      <div class="rc">
        <button class="btn pri" data-act="playall">${U.ic('play', 14)}${t('play')}</button>
        <div class="seg">${seg}<i class="pill"></i></div>
        <span class="sp"></span>
        ${tail}
      </div>`;
    U.slide(el.head.querySelector('.pill'), el.head.querySelector('.seg'), 'button.on', false);
    if (S.editing) { const i = el.head.querySelector('input'); i.focus(); i.select(); }
  }

  function rowHtml(v) {
    const meta2 = [esc(v.channel || ''), U.fmtViews(v.views), S.tab === 'ch' ? U.fmtDate(v.ts) : ''].filter(Boolean).join(' · ');
    const stars = [1, 2, 3].map((n) => `<button class="${(v.stars || 0) >= n ? 'on' : ''}" data-act="star" data-n="${n}" aria-label="${n}">${U.ic('star', 17)}</button>`).join('');
    const act = S.tab === 'pl' && !isYt(S.pl)
      ? `<button class="ib" data-act="remove" title="${t('remove')}" aria-label="${t('remove')}">${U.ic('close', 16)}</button>`
      : `<button class="ib" data-act="addto" title="${t('save_to')}" aria-label="${t('save_to')}">${U.ic('plus', 16)}</button>`;
    return `<div class="vr" data-k="${esc(v.id)}" data-id="${esc(v.id)}">
      <button class="th" data-act="play" aria-label="${esc(v.title || '')}"><img loading="lazy" src="${U.thumb(v.id)}" alt=""><span class="pl">${U.ic('play', 26)}</span>${v.duration ? `<span class="du">${U.fmtDur(v.duration)}</span>` : ''}</button>
      <div class="vm"><div class="vt" data-act="play">${esc(v.title || v.id)}</div><div class="vc">${meta2}</div></div>
      <div class="stars">${stars}</div>${act}</div>`;
  }

  function renderRows(keep) {
    if (!el.rl) return;
    const it = current();
    if (!it) return;
    const all = sorted(rawVideos());
    S.view = all;
    const yv = it.yt ? S.ytv[it.id] : null;
    const f = it.yt ? (yv && yv.loading ? 'loading' : null) : S.feed[it.id];
    const shown = all.slice(0, S.limit);
    let html = shown.map(rowHtml).join('');
    if (all.length > S.limit) html += `<div class="more" data-k="more"><button class="btn" data-act="more">${t('more')} (${all.length - S.limit})</button></div>`;
    if (!all.length) {
      let m = f === 'loading' ? t('loading') : t(S.tab === 'pl' ? 'empty_list' : 'empty_feed');
      if (yv && yv.err) m = yv.err === 'login_required' ? t('yt_login') : t('yt_fail') + ': ' + esc(yv.err);
      html = `<div class="note">${m}</div>`;
    }
    const top = el.rl.scrollTop;
    U.flip(el.rl, () => { el.rl.innerHTML = html; });
    if (keep) el.rl.scrollTop = top;
  }

  /* ---------- Playlist page: Picgallery-style wall (default view = random videos from every playlist) ---------- */
  const RATIOS = [16 / 9, 16 / 9, 4 / 3, 1];
  const ratioOf = (id) => RATIOS[[...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % RATIOS.length];
  const wallCols = () => { const w = el.home.clientWidth; return w >= 1250 ? 5 : w >= 950 ? 4 : w >= 650 ? 3 : 2; };
  let wallObs = null;

  function allVideos() {
    const d = St.data, map = new Map();
    St.plList(d).forEach((p) => St.plItems(d, p.id).forEach((v) => { if (!map.has(v.id)) map.set(v.id, Object.assign(v, { ts: v.added })); }));
    /* YouTube account playlists whose videos were already opened */
    Object.keys(S.ytv).forEach((k) => ((S.ytv[k] && S.ytv[k].items) || []).forEach((v) => { if (!map.has(v.id)) map.set(v.id, Object.assign({}, v, { stars: (d.videos[v.id] || {}).stars || 0 })); }));
    return [...map.values()];
  }
  function curPl() {
    if (S.pl === 'all') return { id: 'all', name: t('home_title'), all: true };
    return current();
  }
  const wallTab = () => S.tab === 'pl' || S.tab === 'ch';
  const removable = () => S.tab === 'pl' && S.pl !== 'all' && !isYt(S.pl);

  function cardHtml(v) {
    const r = ratioOf(v.id), st = v.stars || 0;
    const pick = [1, 2, 3].map((n) => `<button class="${st >= n ? 'on' : ''}" data-act="star" data-n="${n}" aria-label="${n}">${U.ic('star', 16)}</button>`).join('');
    const meta2 = [esc(v.channel || ''), U.fmtViews(v.views)].filter(Boolean).join(' · ');
    const act = removable()
      ? `<button class="act" data-act="remove" title="${t('remove')}" aria-label="${t('remove')}">${U.ic('close', 15)}</button>`
      : `<button class="act" data-act="addto" title="${t('save_to')}" aria-label="${t('save_to')}">${U.ic('plus', 15)}</button>`;
    return `<div class="gc" data-k="${esc(v.id)}" data-id="${esc(v.id)}" data-act="play" data-r="${(1 / r).toFixed(4)}" title="${esc(v.title || '')}">
      <div class="ph" style="padding-top:${(100 / r).toFixed(3)}%"></div>
      <img loading="lazy" decoding="async" alt="" src="${U.thumb(v.id)}">
      ${v.duration ? `<span class="du">${U.fmtDur(v.duration)}</span>` : ''}
      ${st ? `<span class="rated" data-s="${st}">${U.ic('star', 14)}${st}</span>` : ''}
      ${act}<div class="pick">${pick}</div>
      <div class="gov"><div class="vt">${esc(v.title || v.id)}</div><div class="vc">${meta2}</div></div></div>`;
  }
  function wallBuild(list) {
    const wall = el.home.querySelector('.wall');
    if (!wall) return;
    wall.innerHTML = '';
    const cols = [], hs = [];
    for (let i = 0; i < wallCols(); i++) { const c = document.createElement('div'); c.className = 'wc'; wall.appendChild(c); cols.push(c); hs.push(0); }
    wall._cols = cols; wall._hs = hs; wall._n = 0; wall._list = list;
    wallMore(wall);
  }
  function wallMore(wall, batch) {
    const list = wall._list, end = Math.min(list.length, wall._n + (batch || 36));
    const tpl = document.createElement('template');
    for (let i = wall._n; i < end; i++) {
      tpl.innerHTML = cardHtml(list[i]);
      const card = tpl.content.firstElementChild;
      let k = 0; for (let j = 1; j < wall._hs.length; j++) if (wall._hs[j] < wall._hs[k] - 0.01) k = j;
      wall._cols[k].appendChild(card);
      wall._hs[k] += parseFloat(card.dataset.r) + 0.04;
      const img = card.querySelector('img');
      if (!(img.complete && img.naturalWidth)) { img.classList.add('ld'); img.onload = img.onerror = () => img.classList.remove('ld'); }
    }
    wall._n = end;
    S.limit = end;
  }
  function segHtml() {
    return [['shuf', 's_shuf'], ['date', 's_date'], ['views', 's_views'], ['stars', 's_stars']].map(([k, l]) => {
      const on = S.sort.k === k;
      const ar = k === 'shuf' ? U.ic('shuffle', 15) : on ? `<span class="ar">${U.ic('arrow', 13).replace('<svg', S.sort.d > 0 ? '<svg class="up"' : '<svg')}</span>` : '';
      return `<button class="${on ? 'on' : ''}" data-act="sort" data-k="${k}">${k === 'shuf' ? ar : ''}${t(l)}${k !== 'shuf' ? ar : ''}</button>`;
    }).join('');
  }

  function renderPl(keep, anim) {
    if (!el.home) return;
    if (S.editing && el.home.querySelector('.hh input')) return;
    const d = St.data, isCh = S.tab === 'ch';
    if (!isCh && !curPl()) S.pl = 'all';
    const it = isCh ? current() : curPl();
    if (!it) { el.home.innerHTML = `<div class="note">${t('pick')}</div>`; S.view = []; return; }
    const all = sorted(rawVideos());
    S.view = all;
    const yv = it.yt ? S.ytv[it.id] : null;
    const loading = isCh ? S.feed[it.id] === 'loading' : !!(yv && yv.loading && !(yv.items && yv.items.length));
    const armed = S.delArm === it.id;
    const tail = isCh
      ? `<a class="btn" href="https://www.youtube.com/channel/${esc(it.id)}" target="_self" style="text-decoration:none;color:inherit">${t('open_ch')}</a><button class="btn${armed ? ' warn' : ''}" data-act="del">${armed ? t('del_ok') : t('ch_remove')}</button>`
      : it.yt
        ? `<a class="btn" href="https://www.youtube.com/playlist?list=${esc(it.ytid)}" target="_self" style="text-decoration:none;color:inherit">${t('yt_open')}</a>`
        : it.all ? '' : `<button class="btn" data-act="rename">${t('rename')}</button><button class="btn${armed ? ' warn' : ''}" data-act="del">${armed ? t('del_ok') : t('del')}</button>`;
    let body;
    if (all.length) body = '<div class="wall"></div><div class="sent"></div>';
    else {
      let m = loading ? t('loading') : isCh ? t('empty_feed') : it.all ? t('home_empty') : t('empty_list');
      if (yv && yv.err) m = yv.err === 'login_required' ? t('yt_login') : t('yt_fail') + ': ' + esc(yv.err);
      body = `<div class="note">${m}</div>`;
    }
    const hbarHtml = `<div class="hh"><h2>${esc(it.name)}</h2><span class="m">${loading ? t('loading') : all.length + ' ' + t('videos')}</span><span class="sp"></span>
        <button class="btn pri" data-act="playall">${U.ic('play', 14)}${t('play')}</button><div class="seg">${segHtml()}<i class="pill"></i></div>${tail}</div>`;
    let hbar = el.home.querySelector('.hbar'), box = el.home.querySelector('.wallbox');
    if (!hbar || !box) { el.home.innerHTML = '<div class="hbar"></div><div class="wallbox"></div>'; hbar = el.home.querySelector('.hbar'); box = el.home.querySelector('.wallbox'); el.home._sig = ''; }
    if (hbar._h !== hbarHtml) {
      hbar.innerHTML = hbarHtml; hbar._h = hbarHtml;
      U.slide(hbar.querySelector('.pill'), hbar.querySelector('.seg'), 'button.on', false);
    }
    const sig = [S.tab, it.id, S.sort.k, S.sort.d, loading ? 1 : 0, all.map((v) => v.id).join(',')].join('|');
    if (keep && el.home._sig === sig && box.querySelector('.wall')) { patchCards(all); return; } /* same videos, same order: only refresh stars in place */
    el.home._sig = sig;
    const top = el.home.scrollTop;
    const keepN = keep ? Math.max(36, S.limit) : 36;
    if (wallObs) { wallObs.disconnect(); wallObs = null; }
    box.innerHTML = body;
    if (!keep) el.home.scrollTop = 0;
    if (all.length) {
      const wall = box.querySelector('.wall');
      wallBuild(all);
      if (keepN > 36) wallMore(wall, keepN - 36);
      wallObs = new IntersectionObserver((es) => { if (es[0].isIntersecting && wall._n < wall._list.length) wallMore(wall); }, { root: el.home, rootMargin: '900px 0px' });
      wallObs.observe(box.querySelector('.sent'));
    }
    if (anim && !U.reduce()) box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
    if (keep) el.home.scrollTop = top;
  }
  function patchCards(all) {
    const m = new Map(all.map((v) => [v.id, v]));
    el.home.querySelectorAll('.gc').forEach((c) => {
      const v = m.get(c.dataset.id), st = (v && v.stars) || 0;
      c.querySelectorAll('.pick button').forEach((b) => b.classList.toggle('on', st >= +b.dataset.n));
      let r = c.querySelector('.rated');
      if (st) { if (!r) { r = document.createElement('span'); r.className = 'rated'; c.querySelector('.act').before(r); } if (r.dataset.s !== String(st)) { r.dataset.s = st; r.innerHTML = U.ic('star', 14) + st; } }
      else if (r) r.remove();
    });
  }
  addEventListener('resize', () => {
    if (!S.open || !wallTab() || !el.home) return;
    const wall = el.home.querySelector('.wall');
    if (wall && wall._cols && wall._cols.length !== wallCols()) { const n = wall._n; wallBuild(wall._list); if (n > 36) wallMore(wall, n - 36); }
  });
  /* pre-compute the next random order and warm the browser cache with its first thumbnails */
  U.warm = () => {
    try {
      S.next = shuffle(allVideos().map((v) => v.id));
      S.next.slice(0, 30).forEach((id) => { const im = new Image(); im.decoding = 'async'; im.src = U.thumb(id); });
    } catch (e) { /* cosmetic */ }
  };
  /* background sync finished something: update the sidebar; only redraw the wall if it is empty or shows a single playlist,
     never re-order the "All" wall under the user's eyes */
  U.panelRefresh = () => {
    if (!S.open || S.tab !== 'pl') return;
    renderLeft(false);
    if (!(S.pl === 'all' && S.view.length)) renderPl(true);
  };
  function selectPl(id) {
    S.pl = id; S.editing = false; S.delArm = null;
    S.sort = { k: 'shuf', d: -1 };
    delete S.shuf[ctxKey()];
    S.limit = 36;
    if (el.items) { el.items.querySelectorAll('.li').forEach((b) => b.classList.toggle('on', b.dataset.id === id)); placeMark(true); }
    renderPl(false, true);
    if (isYt(id)) loadYtVideos(id);
  }

  /* ---------- settings ---------- */
  async function loadUpd() { const r = await U.send({ u: 'update', op: 'status' }); if (r && !r.error) { S.upd = r; if (S.open && S.tab === 'set') renderSet(); } }
  async function loadSync() {
    const r = await U.send({ u: 'drive', op: 'status' });
    if (r && !r.error) { S.sync = r; if (S.open && S.tab === 'set') renderSet(); }
  }
  const fmtTime = (ts) => { try { return ts ? new Intl.DateTimeFormat(U.lang, { dateStyle: 'medium', timeStyle: 'short' }).format(ts) : t('never'); } catch (e) { return ''; } };

  function renderSet() {
    const y = S.sync || {};
    const lang = U.lang;
    const stat = y.state === 'syncing' ? ['', t('syncing')] : y.connected ? ['ok', t('connected') + (y.account ? ' · ' + esc(y.account) : '')] : ['', t('not_connected')];
    const emsg = { login_required: 'relogin', no_client: 'no_client', access_denied: 'access_denied' }[y.error];
    const err = y.error ? `<div class="stat bad" style="margin-top:12px"><i></i>${emsg ? t(emsg) : t('err') + ': ' + esc(y.error)}</div>` : '';
    const u = S.upd || {};
    const tp = St.settings.transparency == null ? 30 : St.settings.transparency;
    el.set.innerHTML = `
      <section>
        <h3>${t('ui_h')}</h3>
        <label for="tp" style="display:flex;justify-content:space-between;max-width:360px;margin:0 0 8px;color:var(--ink)!important;font-size:13px!important">${t('transp')}<b data-tpv>${tp}%</b></label>
        <input id="tp" data-tp type="range" min="0" max="60" step="5" value="${tp}" style="width:360px;max-width:100%;accent-color:var(--red)">
      </section>
      <section>
        <h3>${t('lang')}</h3>
        <div class="seg"><button class="${lang === 'vi' ? 'on' : ''}" data-act="lang" data-l="vi">Tiếng Việt</button><button class="${lang === 'en' ? 'on' : ''}" data-act="lang" data-l="en">English</button><i class="pill"></i></div>
      </section>
      <section>
        <h3>${t('sync')}</h3>
        <p>${t('sync_help')}</p>
        <div class="row">
          <span class="stat ${stat[0]}"><i></i>${stat[1]}</span>
          ${y.connected ? `<button class="btn" data-act="drive-off">${t('disconnect')}</button>` : `<button class="btn pri" data-act="drive-on">${t('connect')}</button>`}
        </div>
        ${!y.hasDefault ? `<p style="margin-top:12px">${t('no_client')}</p>` : ''}
        ${err}
        ${y.connected ? `
        <div class="row">
          <label class="chk${y.auto ? ' on' : ''}" data-act="auto"><span class="cb">${U.ic('check', 14)}</span>${t('auto')}</label>
        </div>
        <div class="row"><button class="btn" data-act="drive-now"${y.state === 'syncing' ? ' disabled' : ''}>${t('sync_now')}</button><span style="color:var(--mute)">${t('last')}: ${fmtTime(y.lastSync)}</span></div>` : ''}
      </section>
      <section>
        <h3>${t('upd')}</h3>
        <div class="row" style="margin-top:0"><span class="stat ${u.available ? 'bad' : 'ok'}"><i></i>${t('upd_current')} ${esc(u.current || '')}${u.available ? ' · ' + t('upd_latest') + ' ' + esc(u.latest) : ''}</span>
          <button class="btn${u.available ? ' pri' : ''}" data-act="upd-open">${t('upd_open')}</button></div>
      </section>
      <section>
        <h3>${t('backup')}</h3>
        <div class="row"><button class="btn" data-act="export">${t('export')}</button><button class="btn" data-act="import">${t('import')}</button><input type="file" accept=".json,application/json" data-file hidden></div>
        ${S.msg ? `<p style="margin-top:12px">${esc(S.msg)}</p>` : ''}
      </section>`;
    U.slide(el.set.querySelector('.pill'), el.set.querySelector('.seg'), 'button.on', false);
  }

  function renderAll(anim) {
    renderTabs(anim);
    el.bd.dataset.tab = S.tab;
    if (S.tab === 'set') { renderSet(); loadSync(); loadUpd(); return; }
    renderLeft(anim);
    renderPl(false);
  }

  /* ================= actions ================= */
  function pickDefault() {
    const d = St.data, r = d.recent;
    const ok = r && (r.type === 'pl' ? d.playlists[r.id] && !d.playlists[r.id].deleted : d.channels[r.id] && !d.channels[r.id].deleted);
    if (ok) { S.tab = r.type; if (r.type === 'pl') S.pl = r.id; else S.ch = r.id; }
    else { S.tab = 'pl'; if (!current()) S.pl = (St.plList(d)[0] || {}).id || null; }
    if (S.tab === 'ch') loadFeed(S.ch);
    delete S.shuf[ctxKey()];
  }

  async function loadFeed(id, force) {
    if (!id) return;
    const f = S.feed[id];
    if (f === 'loading' || (f && f.entries && Date.now() - f.at < 600000 && !force)) return;
    S.feed[id] = 'loading';
    const r = await U.send({ u: 'feed', id });
    S.feed[id] = r && r.entries ? { at: Date.now(), entries: r.entries } : { at: Date.now(), entries: [] };
    if (S.open && S.tab === 'ch' && S.ch === id) renderPl(true);
  }

  /* network + cache live in ytsync.js; the panel only asks and redraws */
  const loadYt = (force) => U.ytRefresh(force);
  const loadYtVideos = (id, force) => U.ytRefreshPlaylist(id, force);

  function select(id) {
    S.ch = id;
    S.editing = false; S.delArm = null;
    S.sort = { k: 'shuf', d: -1 };
    delete S.shuf[ctxKey()];
    el.items.querySelectorAll('.li').forEach((b) => b.classList.toggle('on', b.dataset.id === id));
    placeMark(true);
    S.limit = 36;
    renderPl(false, true);
    loadFeed(id);
  }

  function playFrom(idx) {
    const list = S.view.filter((v) => v);
    if (!list[idx]) return;
    const ctx = { type: S.tab, id: selected() };
    if (ctx.id !== 'all' && !isYt(ctx.id)) St.setRecent(ctx.type, ctx.id);
    U.playQueue(list.map((v) => v.id), idx, ctx);
  }

  function setErr(m) { el.err.hidden = !m; el.err.textContent = m || ''; }

  async function onSubmit(e) {
    e.preventDefault();
    if (e.target.dataset.form === 'addpl') {
      const i = e.target.querySelector('input'), nm = i.value.trim();
      if (!nm) return;
      const id = await St.createPlaylist(nm);
      selectPl(id);
      return;
    }
    if (e.target.dataset.form !== 'add') return;
    const v = el.input.value.trim();
    if (!v) return;
    setErr('');
    if (S.tab === 'pl') {
      const id = await St.createPlaylist(v);
      el.input.value = '';
      renderLeft(false); selectPl(id);
    } else {
      el.form.querySelector('button').disabled = true;
      const r = await U.send({ u: 'resolve', q: v });
      el.form.querySelector('button').disabled = false;
      if (!r || r.error || !r.id) { setErr(t('err') + ': ' + ((r && r.error) || '?')); return; }
      await St.addChannel(r);
      el.input.value = '';
      renderLeft(false); select(r.id);
    }
  }

  async function onClick(e) {
    const b = e.target.closest('[data-act]');
    if (!b || !el.panel.contains(b)) return;
    const act = b.dataset.act;
    const row = b.closest('.vr, .gc');
    const id = row && row.dataset.id;
    const v = id && S.view.find((x) => x && x.id === id);
    switch (act) {
      case 'close': U.closePanel(); break;
      case 'tab': {
        if (S.tab === b.dataset.tab) break;
        S.tab = b.dataset.tab; S.editing = false; S.delArm = null; setErr('');
        const d = St.data;
        if (S.tab === 'ch') { if (!current()) S.ch = (St.chList(d)[0] || {}).id || null; loadFeed(S.ch); }
        S.sort = { k: 'shuf', d: -1 };
        if (S.tab === 'pl') loadYt();
        renderAll(true);
        el.bd.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 260, easing: U.EASE });
        break;
      }
      case 'sel': if (S.tab === 'pl') selectPl(b.dataset.id); else select(b.dataset.id); break;
      case 'pl-sel': selectPl(b.dataset.id); break;
      case 'yt-reload': loadYt(true); if (isYt(S.pl)) loadYtVideos(S.pl, true); break;
      case 'sort': {
        const k = b.dataset.k;
        if (k === 'shuf') { delete S.shuf[ctxKey()]; S.sort = { k, d: -1 }; }
        else if (S.sort.k === k) S.sort.d = -S.sort.d;
        else S.sort = { k, d: -1 };
        renderPl(false, true);
        break;
      }
      case 'playall': playFrom(0); break;
      case 'play': if (v) playFrom(S.view.indexOf(v)); break;
      case 'star': if (v) St.setStars(meta(v), (v.stars || 0) === +b.dataset.n ? 0 : +b.dataset.n); break;
      case 'remove': if (id) St.removeVideo(S.pl, id); break;
      case 'addto': if (v) U.openPop(b, meta(v)); break;
      case 'more': S.limit += 150; renderRows(true); break;
      case 'rename': S.editing = true; { const hostEl = el.home; hostEl.querySelector('h2').outerHTML = `<input value="${esc(current().name)}" maxlength="80" data-edit>`; const i = hostEl.querySelector('input'); i.focus(); i.select(); i.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') commitRename(i.value); }); i.addEventListener('blur', () => commitRename(i.value)); } break;
      case 'del': {
        const it = current();
        if (!it) break;
        if (S.delArm === it.id) {
          clearTimeout(delTimer); S.delArm = null;
          const was = S.tab;
          if (was === 'pl') await St.deletePlaylist(it.id); else await St.removeChannel(it.id);
          if (was === 'pl') { S.pl = 'all'; renderLeft(false); renderPl(false, true); }
          else {
            const nx = (St.chList(St.data)[0] || {}).id || null;
            S.ch = nx;
            renderLeft(false); renderPl(false, true);
            if (nx) loadFeed(nx);
          }
        } else {
          S.delArm = it.id; renderPl(true);
          clearTimeout(delTimer); delTimer = setTimeout(() => { S.delArm = null; if (S.open) renderPl(true); }, 3000);
        }
        break;
      }
      /* settings */
      case 'upd-open': U.send({ u: 'openUpdate' }); break;
      case 'lang': await St.setSettings({ lang: b.dataset.l }); break;
      case 'drive-on': { const r = await U.send({ u: 'drive', op: 'connect' }); await loadSync(); if (r && r.error) { S.sync = Object.assign({}, S.sync, { error: r.error === 'no_client' ? t('no_client') : r.error }); renderSet(); } break; }
      case 'drive-off': await U.send({ u: 'drive', op: 'disconnect' }); await loadSync(); break;
      case 'drive-now': S.sync = Object.assign({}, S.sync, { state: 'syncing' }); renderSet(); await U.send({ u: 'drive', op: 'sync' }); await loadSync(); break;
      case 'auto': await U.send({ u: 'drive', op: 'auto', value: !(S.sync && S.sync.auto) }); await loadSync(); break;
      case 'export': {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([JSON.stringify(St.data, null, 1)], { type: 'application/json' }));
        a.download = 'ulist-backup.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        break;
      }
      case 'import': el.set.querySelector('[data-file]').click(); break;
    }
  }

  async function commitRename(val) {
    if (!S.editing) return;
    S.editing = false;
    const it = current();
    if (it && val.trim()) await St.renamePlaylist(it.id, val);
    renderPl(true); renderLeft(false);
  }

  async function onChange(e) {
    if (e.target.matches('[data-tp]')) { await St.setSettings({ transparency: +e.target.value }); return; }
    if (e.target.matches('[data-file]') && e.target.files[0]) {
      try {
        const obj = JSON.parse(await e.target.files[0].text());
        await St.importData(obj);
        S.msg = t('imported');
      } catch (er) { S.msg = t('err') + ': ' + er.message; }
      renderSet();
    }
  }

  /* ================= open / close ================= */
  U.openPanel = (from) => {
    if (S.open) return;
    build();
    S.open = true; S.sort = { k: 'shuf', d: -1 }; S.limit = 150; S.editing = false; S.delArm = null; S.msg = '';
    S.tab = 'pl'; S.pl = 'all'; S.limit = 36;
    if (S.next) { S.shuf['pl:all'] = S.next; S.next = null; } else delete S.shuf['pl:all'];
    el.scrim.hidden = false;
    requestAnimationFrame(() => el.scrim.classList.add('in'));
    el.panel.hidden = false;
    renderAll(false);
    if (S.tab === 'pl') loadYt();
    U.morphIn(el.panel, from, 520);
    el.panel.focus({ preventScroll: true });
    if (U.onPanel) U.onPanel(true);
  };
  U.closePanel = () => {
    if (!S.open) return Promise.resolve();
    S.open = false;
    setTimeout(() => U.warm && U.warm(), 600);
    el.scrim.classList.remove('in');
    if (U.onPanel) U.onPanel(false);
    const to = U.btnRect && U.btnRect();
    return U.morphOut(el.panel, to, 340).then(() => { if (!S.open) el.scrim.hidden = true; });
  };
  U.togglePanel = (from) => (S.open ? U.closePanel() : U.openPanel(from));
})(globalThis);
