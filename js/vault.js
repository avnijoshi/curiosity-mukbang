// Storage and security.
//
// The vault is really encrypted, not just hidden: a random AES-GCM key encrypts every topic, and that key is
// itself encrypted with a key derived from the password (PBKDF2, SHA-256). Nobody, this page included, can
// recover a forgotten password.
//
// To use Supabase, Firebase or your own API, write another adapter with these five async methods and return it
// from CM.pickAdapter(). Adapters only ever see encrypted bodies:
//   loadVault() -> meta | null      saveVault(meta)
//   list() -> [{ id, body }]        put(id, body)        remove(id)
window.CM = window.CM || {};

CM.localAdapter = {
  kind: 'local',
  async loadVault() { return JSON.parse(localStorage.getItem('cm.vault') || 'null'); },
  async saveVault(meta) { localStorage.setItem('cm.vault', JSON.stringify(meta)); },
  async list() {
    return Object.keys(localStorage).filter(k => k.startsWith('cm.topic.')).map(k => ({ id: k.slice(9), body: JSON.parse(localStorage.getItem(k)) }));
  },
  async put(id, body) { localStorage.setItem('cm.topic.' + id, JSON.stringify(body)); },
  async remove(id) { localStorage.removeItem('cm.topic.' + id); }
};

// Claude's own store for published pages. Everything sits under the viewer's private path.
CM.claudeAdapter = (db, uid) => {
  const meta = db.doc('data/users/' + uid + '/vault'), topics = db.collection('data/users/' + uid + '/lists/topics');
  const slow = p => Promise.race([p, new Promise((_, no) => setTimeout(() => no({ code: 'timeout', message: 'timed out' }), 15000))]);
  const retry = async f => { try { return await slow(f()); } catch (e) { if (e?.code !== 'unavailable') throw e; await new Promise(r => setTimeout(r, 400 + Math.random() * 800)); return slow(f()); } };
  return {
    kind: 'claude',
    async loadVault() {
      const s = await retry(() => meta.get());
      if (!s.exists && s.metadata?.fromCache) throw { code: 'unavailable', message: 'not confirmed' };
      return s.exists ? JSON.parse(JSON.stringify(s.data())) : null;
    },
    saveVault: m => retry(() => meta.set(m)),
    async list() {
      const s = await retry(() => topics.limit(1000).get());
      if (s.metadata?.fromCache) throw { code: 'unavailable', message: 'not confirmed' };
      return s.docs.map(d => ({ id: d.id, body: d.data() }));
    },
    put: (id, body) => retry(() => topics.doc(id).set(body)),
    remove: id => retry(() => topics.doc(id).delete())
  };
};

CM.flag = { get: k => { try { return localStorage.getItem('cm.' + k); } catch { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem('cm.' + k) : localStorage.setItem('cm.' + k, v); } catch {} } };

CM.pickAdapter = async () => {
  if (window.claude?.use) {
    const wait = ms => new Promise(r => setTimeout(r, ms, null));
    const found = await Promise.race([(async () => {
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
      const uid = db && user ? await user.id() : null;
      return uid ? CM.claudeAdapter(db, uid) : null;
    })().catch(() => null), wait(12000)]);
    if (found) return found;
    if (CM.flag.get('synced')) throw { code: 'unreachable' }; // a synced vault exists, so never offer to start a new one
  }
  return CM.localAdapter;
};

CM.crypto = (() => {
  const enc = new TextEncoder(), dec = new TextDecoder(), ROUNDS = 310000;
  const b64 = buf => { let s = ''; for (const b of new Uint8Array(buf)) s += String.fromCharCode(b); return btoa(s); };
  const raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const rand = n => crypto.getRandomValues(new Uint8Array(n));
  const derive = async (pw, salt, rounds) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds },
    await crypto.subtle.importKey('raw', enc.encode(pw.normalize('NFKC')), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const seal = async (key, bytes) => { const iv = rand(12); return { iv: b64(iv), ct: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes)) }; };
  const unseal = (key, box) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw(box.iv) }, key, raw(box.ct));
  const load = bytes => crypto.subtle.importKey('raw', bytes, 'AES-GCM', true, ['encrypt', 'decrypt']);
  const wrap = async (pw, key) => { const salt = rand(16); return { v: 1, rounds: ROUNDS, salt: b64(salt), key: await seal(await derive(pw, salt, ROUNDS), await crypto.subtle.exportKey('raw', key)) }; };
  return {
    fresh: () => load(rand(32)), wrap,
    open: async (pw, meta) => load(await unseal(await derive(pw, raw(meta.salt), meta.rounds), meta.key)), // throws on a wrong password
    lock: async (key, value) => ({ ...(await seal(key, enc.encode(JSON.stringify(value)))), at: value.updatedAt || 0 }),
    unlock: async (key, body) => JSON.parse(dec.decode(await unseal(key, body)))
  };
})();

// The store: all app state plus the actions that change it.
CM.store = (() => {
  let state = { phase: 'connecting', items: [], prefs: CM.schedule.defaults, toasts: [], saving: false, busy: {}, relay: null, auto: { left: 0, checking: 0, paused: '' }, kind: '', damaged: 0 };
  let adapter, meta, key, moveToSynced = null;
  const subs = new Set(), timers = {}, chain = {}, unsaved = new Set();
  const set = patch => { state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) }; subs.forEach(f => f()); };
  const get = id => state.items.find(i => i.id === id);

  const toast = (text, opts = {}) => {
    const t = { id: Math.random(), text, ...opts };
    set(s => ({ toasts: [...s.toasts.slice(-2), t] }));
    setTimeout(() => dismiss(t.id), opts.ms || (opts.action ? 7000 : 4000));
  };
  const dismiss = id => set(s => ({ toasts: s.toasts.filter(t => t.id !== id) }));
  const trouble = e => toast(e?.code === 'quota_exceeded' || e?.name === 'QuotaExceededError' ? 'Storage is full. Export a backup, then delete some topics.' : 'That change is not saved yet. Check your connection; trying again shortly.', { tone: 'bad', ms: 8000 });

  // One write at a time per topic, and only the latest version.
  const write = id => (chain[id] = (chain[id] || Promise.resolve()).then(async () => {
    delete timers[id];
    const it = get(id);
    if (!it || !key) return;
    try { await adapter.put(id, await CM.crypto.lock(key, it)); unsaved.delete(id); }
    catch (e) {
      if (!unsaved.has(id)) trouble(e);
      unsaved.add(id);
      if (e?.code !== 'invalid_argument' && e?.code !== 'quota_exceeded' && e?.name !== 'QuotaExceededError') timers[id] ||= setTimeout(write, 15000, id);
    }
  }).finally(() => { if (!Object.keys(timers).length) set({ saving: false }); }));
  const persist = (id, ms = 500) => { clearTimeout(timers[id]); timers[id] = setTimeout(write, ms, id); if (!state.saving) set({ saving: true }); };
  const flush = async () => { for (const id of Object.keys(timers)) { clearTimeout(timers[id]); write(id); } await Promise.all(Object.values(chain)); };

  const readAll = async () => {
    const rows = await adapter.list(), items = []; let damaged = 0;
    for (const r of rows) { try { items.push(CM.shape.item(await CM.crypto.unlock(key, r.body))); } catch { damaged++; } }
    return { items, damaged };
  };
  // The person's own AI key is encrypted with the vault, and only in memory while it is unlocked.
  const loadAiKey = async () => { let k = ''; try { if (meta.aiKey) k = (await CM.crypto.unlock(key, meta.aiKey)).k; } catch {} if (!CM.ai.inClaude) CM.ai.useGemini(k); };
  const savePrefs = async patch => {
    set(s => ({ prefs: { ...s.prefs, ...patch } }));
    meta = { ...meta, prefs: state.prefs };
    try { await adapter.saveVault(meta); } catch (e) { trouble(e); }
  };

  const api = {
    subscribe: f => (subs.add(f), () => subs.delete(f)), snapshot: () => state, get, set, toast, dismiss, flush, savePrefs,
    async connect() {
      set({ phase: 'connecting' });
      try {
        adapter = await CM.pickAdapter(); meta = await adapter.loadVault(); moveToSynced = null;
        if (!meta && adapter.kind === 'claude') { // a vault made on this device before syncing was available moves over at unlock
          let local = null; try { local = await CM.localAdapter.loadVault(); } catch {}
          if (local) { moveToSynced = adapter; adapter = CM.localAdapter; meta = local; }
        }
        if (adapter.kind === 'claude' && meta) CM.flag.set('synced', '1');
        set({ phase: meta ? 'locked' : 'setup', kind: adapter.kind, prefs: { ...CM.schedule.defaults, ...(meta?.prefs || {}) } });
      } catch { set({ phase: 'unreachable' }); }
    },
    async create(password, withSamples) {
      key = await CM.crypto.fresh();
      meta = { ...(await CM.crypto.wrap(password, key)), prefs: { ...CM.schedule.defaults, weekly: true } };
      try { await adapter.saveVault(meta); }
      catch (e) { // someone who can view but not save: keep the vault on this device
        if (adapter.kind !== 'claude' || e?.code !== 'invalid_argument') { key = null; throw e; }
        adapter = CM.localAdapter; await adapter.saveVault(meta);
      }
      if (adapter.kind === 'claude') CM.flag.set('synced', '1');
      const items = withSamples ? CM.sampleTopics(CM.date.today(), CM.date.add).map(CM.shape.item) : [];
      set({ phase: 'open', items, kind: adapter.kind, prefs: meta.prefs, damaged: 0 });
      items.forEach(i => persist(i.id, 0));
      CM.auto.kick();
    },
    async unlock(password) {
      try { key = await CM.crypto.open(password, meta); } catch { return 'wrong'; }
      try {
        if (moveToSynced) {
          for (const r of await adapter.list()) await moveToSynced.put(r.id, r.body);
          await moveToSynced.saveVault(meta); adapter = moveToSynced; moveToSynced = null; CM.flag.set('synced', '1');
        }
        const all = await readAll(); await loadAiKey();
        set({ ...all, phase: 'open', kind: adapter.kind });
        if (!state.prefs.weekly) { // once: reviews used to come back after a day or two; move those to at least a week
          state.items.filter(i => !i.sample && i.intervalDays < CM.schedule.FIRST).forEach(i => { const d = CM.date.add(i.lastReviewedDate || i.createdAt, CM.schedule.FIRST); api.patch(i.id, { intervalDays: CM.schedule.FIRST, ...(d > i.nextReviewDate ? { nextReviewDate: d } : {}) }); });
          savePrefs({ weekly: true, ...(state.prefs.ladder.join() === '1,3,7,21,60' ? { ladder: CM.schedule.defaults.ladder } : {}) });
        }
        CM.auto.kick();
        return 'ok';
      } catch { key = null; return 'unreachable'; }
    },
    async setAiKey(k) {
      const next = { ...meta }; if (k) next.aiKey = await CM.crypto.lock(key, { k }); else delete next.aiKey;
      await adapter.saveVault(next); meta = next; CM.ai.useGemini(k);
    },
    async lock() { state.relay?.cancel(); await flush(); key = null; if (!CM.ai.inClaude) CM.ai.useGemini(''); set({ phase: 'locked', items: [], toasts: [], busy: {} }); },
    async changePassword(oldPw, newPw) {
      let k; try { k = await CM.crypto.open(oldPw, meta); } catch { return 'wrong'; }
      const next = { ...(await CM.crypto.wrap(newPw, k)), prefs: state.prefs, ...(meta.aiKey ? { aiKey: meta.aiKey } : {}) };
      try { await adapter.saveVault(next); meta = next; return 'ok'; } catch { return 'unreachable'; }
    },
    // Picks up changes made on another device when this tab comes back into view.
    async refresh() {
      if (state.phase !== 'open' || adapter.kind !== 'claude' || state.saving || unsaved.size) return;
      try {
        const { items } = await readAll();
        if (state.phase === 'open' && !state.saving) set({ items: items.map(n => { const o = get(n.id); return o && o.updatedAt >= n.updatedAt ? o : n; }) });
      } catch {}
    },
    put(raw) {
      const it = CM.shape.item({ ...raw, updatedAt: Date.now() });
      set(s => ({ items: s.items.some(i => i.id === it.id) ? s.items.map(i => i.id === it.id ? it : i) : [it, ...s.items] }));
      persist(it.id); return it;
    },
    patch(id, change) { const it = get(id); if (it) return api.put({ ...it, ...(typeof change === 'function' ? change(it) : change) }); },
    async remove(id, quiet) {
      const it = get(id); if (!it) return;
      clearTimeout(timers[id]); delete timers[id];
      set(s => ({ items: s.items.filter(i => i.id !== id) }));
      chain[id] = (chain[id] || Promise.resolve()).then(() => adapter.remove(id)).catch(trouble);
      if (!quiet) toast(`Deleted "${it.title}"`, { action: 'Undo', run: () => api.put(it) });
    },
    async importItems(list, replace) {
      const items = list.map(CM.shape.item);
      if (replace) for (const i of [...state.items]) if (!items.some(n => n.id === i.id)) api.remove(i.id, true);
      items.forEach(i => api.put(i));
      return items.length;
    },
    busy: (k, v) => set(s => ({ busy: { ...s.busy, [k]: v } }))
  };
  document.addEventListener('visibilitychange', () => document.hidden ? flush() : api.refresh());
  return api;
})();
