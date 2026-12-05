/* Ulist - update check against the GitHub repo (background) */
(function (g) {
  const api = g.UAPI;
  const KEY = 'ulist-update';
  const repo = () => (g.ULIST_CONFIG && g.ULIST_CONFIG.updateRepo) || 'Tuanmetal32/Ulist';
  const RAW = () => 'https://raw.githubusercontent.com/' + repo() + '/main/';

  const parts = (v) => String(v).split('.').map((n) => parseInt(n, 10) || 0);
  function cmp(a, b) {
    const x = parts(a), y = parts(b);
    for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0 ? 1 : -1; }
    return 0;
  }
  const current = () => api.runtime.getManifest().version;

  async function status() {
    const s = (await api.storage.local.get(KEY))[KEY] || {};
    return Object.assign({ latest: '', zip: '', checkedAt: 0, error: '' }, s, { current: current(), available: !!s.latest && cmp(s.latest, current()) > 0, raw: RAW() });
  }
  async function badge(on) {
    try {
      await api.action.setBadgeText({ text: on ? 'NEW' : '' });
      if (on) await api.action.setBadgeBackgroundColor({ color: '#e60023' });
    } catch (e) { /* noop */ }
  }
  async function check() {
    let st = {};
    try {
      const r = await fetch(RAW() + 'update.json?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) throw new Error('GitHub ' + r.status);
      const j = await r.json();
      if (!/^\d+(\.\d+){0,3}$/.test(j.version) || !/^releases\/[\w.\-]+\.zip$/.test(j.zip)) throw new Error('bad update.json');
      st = { latest: j.version, zip: j.zip, notes: String(j.notes || '').slice(0, 400), checkedAt: Date.now(), error: '' };
    } catch (e) {
      const old = (await api.storage.local.get(KEY))[KEY] || {};
      st = Object.assign({}, old, { checkedAt: Date.now(), error: String((e && e.message) || e) });
    }
    await api.storage.local.set({ [KEY]: st });
    const s = await status();
    await badge(s.available);
    return s;
  }
  g.UUpdater = { check, status, cmp };
})(typeof globalThis !== 'undefined' ? globalThis : self);
