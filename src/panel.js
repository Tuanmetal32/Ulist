/* Ulist - management panel (playlists / channels / settings) */
(function (g) {
  const U = g.U, St = g.UStore, esc = U.esc, t = (k) => U.t(k);
  const S = (U.S = {
    open: false, tab: 'pl', pl: null, ch: null, sort: { k: 'shuf', d: -1 }, shuf: {}, feed: {},
    limit: 150, editing: false, delArm: null, addErr: '', busy: false, sync: null, fb: null, msg: '', view: [],
  });
  const el = {};
  let built = false, delTimer = 0;

  /* ================= data helpers ================= */
  const meta = (v) => ({ id: v.id, title: v.title, channel: v.channel, channelId: v.channelId, views: v.views, duration: v.duration, published: v.published });
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const ctxKey = () => S.tab + ':' + (S.tab === 'pl' ? S.pl : S.ch);

  function rawVideos() {
    const d = St.data;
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
          <div class="set"></div>
        </div>
      </section>`);
    const q = (s) => U.rootEl.querySelector(s);
    el.scrim = q('.scrim'); el.panel = q('.panel'); el.tabs = q('.tabs'); el.bd = q('.bd');
    el.left = q('.left'); el.form = q('.add'); el.input = q('.add input'); el.err = q('.er');
    el.ll = q('.ll'); el.mark = q('.mark'); el.items = q('.items'); el.right = q('.right'); el.set = q('.set');
    el.scrim.addEventListener('click', () => U.closePanel());
    el.panel.addEventListener('click', onClick);
    el.panel.addEventListener('submit', onSubmit);
    el.panel.addEventListener('change', onChange);
    el.panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); if (S.editing) { S.editing = false; renderHead(); } else U.closePanel(); } });
    St.on((w) => {
      if (!S.open) return;
      if (w === 'data') { renderLeft(false); if (S.tab !== 'set') { renderHead(); renderRows(true); } }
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
    if (S.tab === 'set') return;
    const d = St.data, isPl = S.tab === 'pl';
    el.input.placeholder = isPl ? t('new_pl') : t('ch_ph');
    const list = isPl ? St.plList(d) : St.chList(d);
    const rc = d.recent && d.recent.type === S.tab ? d.recent.id : null;
    el.items.innerHTML = list.length ? list.map((x) => {
      const on = x.id === selected();
      const tag = x.id === rc ? `<span class="tag">${t('recent')}</span>` : '';
      const tail = isPl ? `<span class="c">${St.plCount(d, x.id)}</span>` : '';
      const av = isPl ? '' : `<span class="av">${esc((x.name || '?').trim().charAt(0).toUpperCase())}</span>`;
      return `<button class="li${on ? ' on' : ''}" data-act="sel" data-id="${esc(x.id)}">${av}<span class="n">${esc(x.name)}</span>${tag}${tail}</button>`;
    }).join('') : `<div class="note">${t(isPl ? 'empty_pl' : 'empty_ch')}</div>`;
    placeMark(anim);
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
    const n = isPl ? St.plCount(St.data, it.id) : rawVideos().length;
    const loading = !isPl && S.feed[it.id] === 'loading';
    const seg = [['shuf', 's_shuf'], ['date', 's_date'], ['views', 's_views'], ['stars', 's_stars']].map(([k, l]) => {
      const on = S.sort.k === k;
      const ar = k === 'shuf' ? U.ic('shuffle', 15) : on ? `<span class="ar">${U.ic('arrow', 13).replace('<svg', S.sort.d > 0 ? '<svg class="up"' : '<svg')}</span>` : '';
      return `<button class="${on ? 'on' : ''}" data-act="sort" data-k="${k}">${k === 'shuf' ? ar : ''}${t(l)}${k !== 'shuf' ? ar : ''}</button>`;
    }).join('');
    const title = S.editing ? `<input value="${esc(it.name)}" maxlength="80" data-edit>` : `<h2>${esc(it.name)}</h2>`;
    const armed = S.delArm === it.id;
    el.head.innerHTML = `
      <div class="rt">${title}<span class="m">${loading ? t('loading') : n + ' ' + t('videos')}</span></div>
      <div class="rc">
        <button class="btn pri" data-act="playall">${U.ic('play', 14)}${t('play')}</button>
        <div class="seg">${seg}<i class="pill"></i></div>
        <span class="sp"></span>
        ${isPl ? `<button class="btn" data-act="rename">${t('rename')}</button>` : `<a class="btn" href="https://www.youtube.com/channel/${esc(it.id)}" target="_self" style="text-decoration:none;color:inherit">${t('open_ch')}</a>`}
        <button class="btn${armed ? ' warn' : ''}" data-act="del">${armed ? t('del_ok') : isPl ? t('del') : t('ch_remove')}</button>
      </div>`;
    U.slide(el.head.querySelector('.pill'), el.head.querySelector('.seg'), 'button.on', false);
    if (S.editing) { const i = el.head.querySelector('input'); i.focus(); i.select(); }
  }

  function rowHtml(v) {
    const meta2 = [esc(v.channel || ''), U.fmtViews(v.views), S.tab === 'ch' ? U.fmtDate(v.ts) : ''].filter(Boolean).join(' · ');
    const stars = [1, 2, 3].map((n) => `<button class="${(v.stars || 0) >= n ? 'on' : ''}" data-act="star" data-n="${n}" aria-label="${n}">${U.ic('star', 17)}</button>`).join('');
    const act = S.tab === 'pl'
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
    const f = S.feed[it.id];
    const shown = all.slice(0, S.limit);
    let html = shown.map(rowHtml).join('');
    if (all.length > S.limit) html += `<div class="more" data-k="more"><button class="btn" data-act="more">${t('more')} (${all.length - S.limit})</button></div>`;
    if (!all.length) html = `<div class="note">${f === 'loading' ? t('loading') : t(S.tab === 'pl' ? 'empty_list' : 'empty_feed')}</div>`;
    const top = el.rl.scrollTop;
    U.flip(el.rl, () => { el.rl.innerHTML = html; });
    if (keep) el.rl.scrollTop = top;
  }

  /* ---------- settings ---------- */
  async function loadSync() {
    const r = await U.send({ u: 'drive', op: 'status' });
    if (r && !r.error) { S.sync = r; if (S.open && S.tab === 'set') renderSet(); }
  }
  const fmtTime = (ts) => { try { return ts ? new Intl.DateTimeFormat(U.lang, { dateStyle: 'medium', timeStyle: 'short' }).format(ts) : t('never'); } catch (e) { return ''; } };

  function renderSet() {
    const y = S.sync || {};
    const lang = U.lang;
    const stat = y.state === 'syncing' ? ['', t('syncing')] : y.connected ? ['ok', t('connected')] : ['', t('not_connected')];
    const err = y.error ? `<div class="stat bad"><i></i>${t('err')}: ${esc(y.error)}</div>` : '';
    let fb = '';
    if (S.fb) {
      const bc = S.fb.path.map((p, i) => `<button data-act="fb-up" data-i="${i}">${esc(i === 0 ? t('root') : p.name)}</button>`).join('<span>/</span>');
      const rows = S.fb.loading ? `<div class="note">${t('loading')}</div>` : S.fb.items.length ? S.fb.items.map((f) => `<button class="fi" data-act="fb-go" data-id="${esc(f.id)}" data-name="${esc(f.name)}">${U.ic('folder', 16)}${esc(f.name)}</button>`).join('') : `<div class="note">${t('no_folders')}</div>`;
      fb = `<div class="fb"><div class="bc">${bc}</div><div class="fl">${rows}</div>
        <div class="ft"><input data-fb-name placeholder="${t('new_folder')}"><button class="btn" data-act="fb-new">${t('add')}</button><button class="btn pri" data-act="fb-use">${t('use_folder')}</button></div></div>`;
    }
    el.set.innerHTML = `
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
        ${!y.hasDefault && !y.clientId ? `<p style="margin-top:12px">${t('no_client')}</p>` : ''}
        ${err}
        ${y.connected ? `
        <label>${t('folder')}</label>
        <div class="fld"><input readonly value="${esc(y.folderName || t('root'))}"><button class="btn" data-act="fb-open">${t('choose_folder')}</button></div>
        ${fb}
        <div class="row">
          <label class="chk${y.auto ? ' on' : ''}" data-act="auto"><span class="cb">${U.ic('check', 14)}</span>${t('auto')}</label>
        </div>
        <div class="row"><button class="btn" data-act="drive-now"${y.state === 'syncing' ? ' disabled' : ''}>${t('sync_now')}</button><span style="color:var(--mute)">${t('last')}: ${fmtTime(y.lastSync)}</span></div>` : ''}
        <details style="margin-top:18px"><summary style="cursor:pointer;color:var(--mute)">${t('advanced')}</summary>
          <label>${t('redirect')}</label>
          <div class="fld"><input readonly value="${esc(y.redirect || '')}" data-sel><button class="btn" data-act="copy">${t('copy')}</button></div>
          <label>${t('client_id')}</label>
          <div class="fld"><input data-cid value="${esc(y.clientId || '')}" placeholder="xxxx.apps.googleusercontent.com" spellcheck="false"><button class="btn" data-act="drive-save">${t('save')}</button></div>
        </details>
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
    if (S.tab === 'set') { renderSet(); loadSync(); return; }
    renderLeft(anim);
    renderRight(false);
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
    if (S.open && S.tab === 'ch' && S.ch === id) { renderHead(); renderRows(false); }
  }

  function select(id) {
    if (S.tab === 'pl') S.pl = id; else S.ch = id;
    S.editing = false; S.delArm = null; S.limit = 150;
    S.sort = { k: 'shuf', d: -1 };
    delete S.shuf[ctxKey()];
    el.items.querySelectorAll('.li').forEach((b) => b.classList.toggle('on', b.dataset.id === id));
    placeMark(true);
    renderRight(true);
    if (S.tab === 'ch') loadFeed(id);
  }

  function playFrom(idx) {
    const list = S.view.filter((v) => v);
    if (!list[idx]) return;
    const ctx = { type: S.tab, id: selected() };
    St.setRecent(ctx.type, ctx.id);
    U.playQueue(list.map((v) => v.id), idx, ctx);
  }

  function setErr(m) { el.err.hidden = !m; el.err.textContent = m || ''; }

  async function onSubmit(e) {
    e.preventDefault();
    if (e.target.dataset.form !== 'add') return;
    const v = el.input.value.trim();
    if (!v) return;
    setErr('');
    if (S.tab === 'pl') {
      const id = await St.createPlaylist(v);
      el.input.value = '';
      S.pl = id;
      renderLeft(false); select(id);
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
    const row = b.closest('.vr');
    const id = row && row.dataset.id;
    const v = id && S.view.find((x) => x && x.id === id);
    switch (act) {
      case 'close': U.closePanel(); break;
      case 'tab': {
        if (S.tab === b.dataset.tab) break;
        S.tab = b.dataset.tab; S.editing = false; S.delArm = null; setErr('');
        const d = St.data;
        if (S.tab === 'pl' && !current()) S.pl = (St.plList(d)[0] || {}).id || null;
        if (S.tab === 'ch') { if (!current()) S.ch = (St.chList(d)[0] || {}).id || null; loadFeed(S.ch); }
        S.sort = { k: 'shuf', d: -1 };
        renderAll(true);
        el.bd.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 260, easing: U.EASE });
        break;
      }
      case 'sel': select(b.dataset.id); break;
      case 'sort': {
        const k = b.dataset.k;
        if (k === 'shuf') { delete S.shuf[ctxKey()]; S.sort = { k, d: -1 }; }
        else if (S.sort.k === k) S.sort.d = -S.sort.d;
        else S.sort = { k, d: -1 };
        renderHead(); renderRows(false);
        break;
      }
      case 'playall': playFrom(0); break;
      case 'play': if (v) playFrom(S.view.indexOf(v)); break;
      case 'star': if (v) St.setStars(meta(v), (v.stars || 0) === +b.dataset.n ? 0 : +b.dataset.n); break;
      case 'remove': if (id) St.removeVideo(S.pl, id); break;
      case 'addto': if (v) U.openPop(b, meta(v)); break;
      case 'more': S.limit += 150; renderRows(true); break;
      case 'rename': S.editing = true; el.head.querySelector('h2').outerHTML = `<input value="${esc(current().name)}" maxlength="80" data-edit>`; { const i = el.head.querySelector('input'); i.focus(); i.select(); i.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') commitRename(i.value); }); i.addEventListener('blur', () => commitRename(i.value)); } break;
      case 'del': {
        const it = current();
        if (!it) break;
        if (S.delArm === it.id) {
          clearTimeout(delTimer); S.delArm = null;
          const was = S.tab;
          if (was === 'pl') await St.deletePlaylist(it.id); else await St.removeChannel(it.id);
          const list = was === 'pl' ? St.plList(St.data) : St.chList(St.data);
          const nx = (list[0] || {}).id || null;
          if (was === 'pl') S.pl = nx; else S.ch = nx;
          renderLeft(false); renderRight(true);
          if (was === 'ch' && nx) loadFeed(nx);
        } else {
          S.delArm = it.id; renderHead();
          clearTimeout(delTimer); delTimer = setTimeout(() => { S.delArm = null; if (S.open) renderHead(); }, 3000);
        }
        break;
      }
      /* settings */
      case 'lang': await St.setSettings({ lang: b.dataset.l }); break;
      case 'copy': try { await navigator.clipboard.writeText((S.sync && S.sync.redirect) || ''); b.textContent = t('copied'); } catch (er) { el.set.querySelector('[data-sel]').select(); } break;
      case 'drive-save': { const cid = el.set.querySelector('[data-cid]').value.trim(); await U.send({ u: 'drive', op: 'client', clientId: cid }); await loadSync(); break; }
      case 'drive-on': { const r = await U.send({ u: 'drive', op: 'connect' }); await loadSync(); if (r && r.error) { S.sync = Object.assign({}, S.sync, { error: r.error === 'no_client' ? t('no_client') : r.error }); renderSet(); } break; }
      case 'drive-off': await U.send({ u: 'drive', op: 'disconnect' }); S.fb = null; await loadSync(); break;
      case 'drive-now': S.sync = Object.assign({}, S.sync, { state: 'syncing' }); renderSet(); await U.send({ u: 'drive', op: 'sync' }); await loadSync(); break;
      case 'auto': await U.send({ u: 'drive', op: 'auto', value: !(S.sync && S.sync.auto) }); await loadSync(); break;
      case 'fb-open': S.fb = { path: [{ id: 'root', name: t('root') }], items: [], loading: true }; renderSet(); fbLoad(); break;
      case 'fb-go': S.fb.path.push({ id: b.dataset.id, name: b.dataset.name }); S.fb.loading = true; renderSet(); fbLoad(); break;
      case 'fb-up': S.fb.path = S.fb.path.slice(0, +b.dataset.i + 1); S.fb.loading = true; renderSet(); fbLoad(); break;
      case 'fb-new': {
        const inp = el.set.querySelector('[data-fb-name]');
        if (!inp.value.trim()) break;
        const p = S.fb.path[S.fb.path.length - 1];
        const r = await U.send({ u: 'drive', op: 'mkdir', parent: p.id, name: inp.value.trim() });
        if (r && r.id) { S.fb.path.push({ id: r.id, name: r.name }); S.fb.loading = true; renderSet(); fbLoad(); }
        break;
      }
      case 'fb-use': {
        const p = S.fb.path[S.fb.path.length - 1];
        await U.send({ u: 'drive', op: 'folder', id: p.id, name: p.id === 'root' ? '' : p.name });
        S.fb = null; await loadSync(); break;
      }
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
    renderHead(); renderLeft(false);
  }

  async function onChange(e) {
    if (e.target.matches('[data-file]') && e.target.files[0]) {
      try {
        const obj = JSON.parse(await e.target.files[0].text());
        await St.importData(obj);
        S.msg = t('imported');
      } catch (er) { S.msg = t('err') + ': ' + er.message; }
      renderSet();
    }
  }

  async function fbLoad() {
    const p = S.fb.path[S.fb.path.length - 1];
    const r = await U.send({ u: 'drive', op: 'folders', parent: p.id });
    if (!S.fb) return;
    S.fb.loading = false;
    S.fb.items = (r && r.folders) || [];
    if (r && r.error) S.sync = Object.assign({}, S.sync, { error: r.error });
    renderSet();
  }

  /* ================= open / close ================= */
  U.openPanel = (from) => {
    if (S.open) return;
    build();
    S.open = true; S.sort = { k: 'shuf', d: -1 }; S.limit = 150; S.editing = false; S.delArm = null; S.msg = '';
    pickDefault();
    el.scrim.hidden = false;
    requestAnimationFrame(() => el.scrim.classList.add('in'));
    el.panel.hidden = false;
    renderAll(false);
    U.morphIn(el.panel, from, 520);
    el.panel.focus({ preventScroll: true });
    if (U.onPanel) U.onPanel(true);
  };
  U.closePanel = () => {
    if (!S.open) return Promise.resolve();
    S.open = false;
    el.scrim.classList.remove('in');
    if (U.onPanel) U.onPanel(false);
    const to = U.btnRect && U.btnRect();
    return U.morphOut(el.panel, to, 340).then(() => { if (!S.open) el.scrim.hidden = true; });
  };
  U.togglePanel = (from) => (S.open ? U.closePanel() : U.openPanel(from));
})(globalThis);
