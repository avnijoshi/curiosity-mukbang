// Shared pieces: htm binding, icons, plates, markdown, dialogs.
{
const { createElement: h, useState, useEffect, useRef, useSyncExternalStore, useCallback } = React;
const html = CM.html = htm.bind(h);
const { motion, AnimatePresence } = Motion;
Object.assign(CM, { motion, AnimatePresence });

CM.useStore = () => useSyncExternalStore(CM.store.subscribe, CM.store.snapshot);
CM.useAI = () => useSyncExternalStore(useCallback(f => (CM.ai.listeners.add(f), () => CM.ai.listeners.delete(f)), []), () => CM.ai.provider);

const camel = s => s.replace(/-(\w)/g, (_, c) => c.toUpperCase());
CM.Icon = ({ name, size = 18, className = '' }) => {
  const [, base, kids] = lucide.icons[name] || lucide.icons.Circle;
  const fix = a => Object.fromEntries(Object.entries(a).map(([k, v]) => [camel(k), v]));
  return h('svg', { ...fix(base), width: size, height: size, strokeWidth: 1.75, className, 'aria-hidden': true }, kids.map(([t, a], i) => h(t, { ...fix(a), key: i })));
};
CM.types = {
  youtube: { label: 'Video', icon: 'Youtube' }, book: { label: 'Book', icon: 'BookOpen' },
  concept: { label: 'Concept', icon: 'Lightbulb' }, article: { label: 'Article', icon: 'FileText' }
};

// Six dishes seen from above, drawn inside a circle of radius 31 around 50,50.
const spin = (n, f, off = 0) => Array.from({ length: n }, (_, i) => f(i * 360 / n + off, i));
const dishes = [
  () => html`<g key="ramen"><circle cx="50" cy="50" r="31" fill="#C9682F"/><circle cx="50" cy="50" r="28" fill="#E08A45"/>
    <g fill="none" stroke="#F8DDA0" strokeWidth="2.6" strokeLinecap="round"><path d="M27 52c8-9 16 5 24-3s14 3 22-3"/><path d="M26 58c9-8 17 5 25-2s15 3 23-3"/><path d="M29 65c8-7 15 4 22-2s13 2 19-2"/></g>
    <path d="M31 28l14-6 5 17-14 5z" fill="#2B4A3A"/><path d="M34 29l1 3m5-6l2 5m-3 4l1 4" stroke="#40634F" strokeWidth="1.2"/>
    <g><ellipse cx="63" cy="36" rx="9.5" ry="8" fill="#FFF9EC"/><circle cx="63" cy="36" r="4.6" fill="#EFA32F"/><circle cx="61.6" cy="34.6" r="1.4" fill="#FBD27A"/></g>
    <g fill="none" stroke="#6E9B4E" strokeWidth="1.8"><circle cx="46" cy="70" r="2.6"/><circle cx="57" cy="66" r="2.2"/><circle cx="37" cy="48" r="2.2"/></g><circle cx="66" cy="60" r="6.5" fill="#F6C9BE"/><path d="M62 60a4 4 0 1 1 5 3" fill="none" stroke="#D95D39" strokeWidth="1.8"/></g>`,
  () => html`<g key="dumpling">${spin(6, (a, i) => html`<g key=${i} transform=${`rotate(${a} 50 50) translate(50 29)`}><path d="M-11 5C-10-7 10-7 11 5 6 9-6 9-11 5z" fill="#F3DDB3" stroke="#D9B77E" strokeWidth=".8"/><path d="M-7-1l2 5M-2.4-3.4l1 6M2.4-3.4l-1 6M7-1l-2 5" stroke="#CFA766" strokeWidth="1.1" strokeLinecap="round"/><path d="M-9 5.4c5 2.6 13 2.6 18 0" stroke="#B97B36" strokeWidth="1.6" fill="none"/></g>`)}
    <circle cx="50" cy="50" r="9.5" fill="#FFFDF9" stroke="#D8CDBB"/><circle cx="50" cy="50" r="7.2" fill="#4A2618"/><path d="M46 48a5 5 0 0 1 5-3" stroke="#A3654A" strokeWidth="1.3" fill="none" strokeLinecap="round"/></g>`,
  () => html`<g key="maki">${[[50, 30, '#EE7E55'], [68, 40, '#7FA65A'], [68, 61, '#EE7E55'], [50, 71, '#EFA32F'], [32, 61, '#7FA65A'], [32, 40, '#EFA32F']].map(([x, y, c], i) => html`<g key=${i}><circle cx=${x} cy=${y} r="9.6" fill="#22382E"/><circle cx=${x} cy=${y} r="7.8" fill="#FFFBF2"/><circle cx=${x} cy=${y} r="3.7" fill=${c}/><circle cx=${x - 1.2} cy=${y - 1.2} r="1" fill="#fff" fillOpacity=".55"/></g>`)}
    <path d="M44 50c2-5 9-6 12-1 1 4-3 7-7 6s-6-2-5-5z" fill="#A9C77A"/></g>`,
  () => html`<g key="citrus">${[[41, 42, 15, '#F2A03D', '#FBC675'], [62, 45, 11, '#D95D39', '#F2977A'], [50, 65, 12, '#E9BE3E', '#F8E08D']].map(([x, y, r, rind, flesh], i) => html`<g key=${i} transform=${`translate(${x} ${y})`}><circle r=${r} fill=${rind}/><circle r=${r - 1.6} fill="#FFF6E3"/>${spin(8, (a, j) => html`<path key=${j} transform=${`rotate(${a})`} d=${`M0-1.4L${r * .27} ${-(r - 3)}Q0 ${-(r - .9)} ${-r * .27} ${-(r - 3)}z`} fill=${flesh}/>`)}</g>`)}<path d="M66 62c7-3 10 1 9 7-6 2-10-1-9-7z" fill="#5E8F55"/><path d="M67 63l7 5" stroke="#3F6B3B" strokeWidth=".9"/></g>`,
  () => html`<g key="egg"><path d="M28 47c-3-14 13-21 24-17 13-4 26 7 21 20 4 12-9 22-20 18-13 5-26-7-25-21z" fill="#FFFDF6" stroke="#E6D8BC" strokeWidth="1"/><circle cx="50" cy="48" r="10.5" fill="#EFA32F"/><path d="M43 45a8 8 0 0 1 6-5" stroke="#FCDB90" strokeWidth="2.4" fill="none" strokeLinecap="round"/><g fill="#4A3A30"><circle cx="64" cy="41" r="1"/><circle cx="60" cy="60" r="1"/><circle cx="38" cy="57" r="1"/><circle cx="41" cy="36" r="1"/><circle cx="67" cy="52" r="1"/></g><path d="M34 68c8 8 24 9 32-1" stroke="#C5532F" strokeWidth="5" fill="none" strokeLinecap="round"/><path d="M36 68c8 6 20 7 28 0" stroke="#F0A48A" strokeWidth="1.4" fill="none"/></g>`,
  () => html`<g key="curry"><circle cx="50" cy="50" r="31" fill="#B8652A"/><path d="M50 19a31 31 0 0 0 0 62c-9-9 8-19 0-31s8-20 0-31z" fill="#FFFBF1"/><g stroke="#E8DCC3" strokeWidth="1.4" strokeLinecap="round"><path d="M31 40l3 1M38 32l2 2M28 52l3-1M36 48l2 2M34 62l3-1M42 70l1-3M43 57l-3 1M41 41l3-1"/></g><rect x="58" y="33" width="9" height="8" rx="2" fill="#EE8B3A" transform="rotate(16 62 37)"/><rect x="63" y="52" width="9" height="8" rx="2" fill="#EE8B3A" transform="rotate(-20 67 56)"/><rect x="55" y="62" width="9" height="8" rx="2" fill="#F0CF83" transform="rotate(12 59 66)"/><rect x="66" y="42" width="8" height="7" rx="2" fill="#F0CF83"/><g fill="#7FA65A"><circle cx="59" cy="50" r="2.4"/><circle cx="62" cy="47" r="2.4"/><circle cx="68" cy="66" r="2.4"/></g></g>`
];
// A topic is a plate. Its rim fills in sage as mastery grows.
CM.Plate = ({ dish = 0, score, size = 72, style, x, y }) => {
  const C = 2 * Math.PI * 45;
  return html`<svg className="plate" width=${size} height=${size} x=${x} y=${y} viewBox="0 0 100 100" style=${style} aria-hidden="true">
    <circle className="china" cx="50" cy="50" r="49"/>
    ${score != null && html`<circle className="track" cx="50" cy="50" r="45" fill="none" strokeWidth="5"/><circle className="rim" cx="50" cy="50" r="45" fill="none" strokeWidth="5" strokeLinecap=${score > 2 ? 'round' : 'butt'} strokeDasharray=${C} strokeDashoffset=${C * (1 - score / 100)} transform="rotate(-90 50 50)"/>`}
    <circle className="well" cx="50" cy="50" r="37"/>${dishes[dish % 6]()}
  </svg>`;
};

// Small, safe markdown: builds elements, never raw HTML.
const inline = (s, k = 0) => {
  const out = [], re = /(\*\*(.+?)\*\*)|(\*(?!\s)(.+?)\*)|(`([^`]+)`)|(\[([^\]]+)\]\((https?:\/\/[^\s)]+)\))/g; let last = 0, m;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(s.slice(last, m.index));
    const key = k + '-' + m.index;
    out.push(m[1] ? h('strong', { key }, inline(m[2], key)) : m[3] ? h('em', { key }, inline(m[4], key)) : m[5] ? h('code', { key }, m[6]) : h('a', { key, href: m[9], target: '_blank', rel: 'noreferrer' }, m[8]));
    last = re.lastIndex;
  }
  if (last < s.length) out.push(s.slice(last));
  return out;
};
CM.Markdown = ({ text }) => {
  const out = [], lines = text.split('\n'); let i = 0;
  const run = test => { const r = []; while (i < lines.length && test.test(lines[i])) r.push(lines[i++].replace(test, '')); return r; };
  while (i < lines.length) {
    const l = lines[i], key = i;
    if (!l.trim()) { i++; continue; }
    if (/^#{1,6}\s/.test(l)) { out.push(h('h3', { key }, inline(l.replace(/^#+\s+/, '')))); i++; }
    else if (/^\s*[-*]\s+/.test(l)) out.push(h('ul', { key }, run(/^\s*[-*]\s+/).map((x, n) => h('li', { key: n }, inline(x)))));
    else if (/^\s*\d+[.)]\s+/.test(l)) out.push(h('ol', { key }, run(/^\s*\d+[.)]\s+/).map((x, n) => h('li', { key: n }, inline(x)))));
    else if (/^>\s?/.test(l)) out.push(h('blockquote', { key }, inline(run(/^>\s?/).join(' '))));
    else { const p = []; while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|\s*[-*]\s+|\s*\d+[.)]\s+|>)/.test(lines[i])) p.push(lines[i++]); if (!p.length) p.push(lines[i++]); out.push(h('p', { key }, inline(p.join(' ')))); }
  }
  return html`<div className="md">${out}</div>`;
};

// Focus moves in, stays in, and goes back afterwards. Only the top dialog hears Escape.
const stack = [];
CM.useDialog = close => {
  const ref = useRef(), cb = useRef(close); cb.current = close;
  useEffect(() => {
    const el = ref.current, back = document.activeElement, me = {}; stack.push(me);
    if (!el.contains(document.activeElement)) (el.querySelector('[data-first]') || el).focus({ preventScroll: true });
    const key = e => {
      if (stack[stack.length - 1] !== me) return;
      if (e.key === 'Escape') { e.preventDefault(); cb.current(); }
      if (e.key === 'Tab') {
        const f = [...el.querySelectorAll('a[href],button:not(:disabled),input,textarea,select,[tabindex="0"]')].filter(x => x.getClientRects().length); if (!f.length) return;
        const a = document.activeElement;
        if (e.shiftKey && (a === f[0] || a === el)) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    };
    addEventListener('keydown', key); document.body.style.overflow = 'hidden';
    return () => { removeEventListener('keydown', key); stack.splice(stack.indexOf(me), 1); if (!stack.length) document.body.style.overflow = ''; back?.focus?.({ preventScroll: true }); };
  }, []);
  return ref;
};
CM.dialogOpen = () => stack.length > 0;
CM.Modal = ({ label, close, children }) => {
  const ref = CM.useDialog(close);
  return html`<div><div className="veil high" onClick=${close}></div><div ref=${ref} role="dialog" aria-modal="true" aria-label=${label} tabIndex="-1" className="modal">${children}</div></div>`;
};
CM.Confirm = ({ title, text, action, run, close }) => html`<${CM.Modal} label=${title} close=${close}><div className="grid gap-4 p-6"><h2>${title}</h2><p className="muted">${text}</p><div className="flex flex-wrap justify-end gap-2"><button className="btn" data-first onClick=${close}>Cancel</button><button className="btn main" onClick=${() => { close(); run(); }}>${action}</button></div></div><//>`;

CM.Busy = ({ on, icon, children }) => html`<${React.Fragment}>${on ? html`<${CM.Icon} name="LoaderCircle" className="spin"/>` : html`<${CM.Icon} name=${icon}/>`}${children}<//>`;
CM.Due = ({ item }) => html`<span className=${'pill ' + (CM.schedule.isDue(item) ? 'due' : '')}>${CM.date.due(item.nextReviewDate)}</span>`;
CM.fuzzy = (q, text) => { // every typed word must appear; a loose in-order match counts for less
  const t = text.toLowerCase(); let s = 0;
  for (const w of q.toLowerCase().split(/\s+/).filter(Boolean)) {
    const at = t.indexOf(w);
    if (at >= 0) { s += at === 0 ? 12 : /\W/.test(t[at - 1]) ? 9 : 5; continue; }
    if (w.length < 3 || text.length > 160) return 0;
    let p = -1, gap = 0; for (const c of w) { const n = t.indexOf(c, p + 1); if (n < 0) return 0; if (p >= 0) gap += n - p - 1; p = n; }
    if (gap > w.length) return 0; s += 1;
  }
  return s;
};

// Jobs that call the AI provider, shared by several screens.
const job = (id, name, fn) => async (...a) => {
  const k = id + name; if (CM.store.snapshot().busy[k]) return;
  CM.store.busy(k, true);
  try { return await fn(...a); }
  catch (e) {
    if (e?.code === 'cancelled') return;
    console.warn(name, e);
    const again = job(id, name, fn), limit = e?.code === 'rate_limited' && CM.ai.provider.name === 'Gemini'; let act;
    if (limit) { CM.ai.setAside(); act = { action: 'Use Claude', run: () => again(...a) }; }
    else if (e?.code === 'no_search') act = { action: 'Use Claude', run: () => CM.ai.once(() => again(...a)) };
    CM.store.toast(CM.ai.explain(e), { tone: 'bad', ms: act ? 15000 : 7000, ...act });
  } finally { CM.store.busy(k, false); }
};
// Merges what the AI wrote into an item without touching the person's own words. Says whether a summary was replaced.
const apply = (id, d, fromNotes, transcript) => {
  const old = CM.store.get(id); if (!old) return false;
  const swap = !!(d.summary && old.summary.trim() && !fromNotes && (transcript || old.summaryBy === 'Wikipedia'));
  CM.store.patch(id, i => ({
    title: (fromNotes || i.sourceUrl) && !/^Untitled /.test(i.title) ? i.title : d.title, authorOrChannel: i.authorOrChannel || d.authorOrChannel, tags: [...new Set([...i.tags, ...d.tags])],
    ...(i.summary.trim() && !swap ? {} : { summary: d.summary, summaryBy: d.summaryBy }), keyConcepts: [...i.keyConcepts, ...d.keyConcepts.filter(k => !i.keyConcepts.some(o => o.term.toLowerCase() === k.term.toLowerCase()))],
    recommendations: [...i.recommendations, ...d.recommendations.filter(r => !i.recommendations.some(o => o.title === r.title))], questions: [...i.questions, ...d.questions],
    ...(d.updates ? { updates: [...d.updates, ...i.updates], checkedAt: CM.date.today() } : {}), ...(fromNotes ? {} : { filled: true })
  }));
  return swap;
};
CM.jobs = {
  // Free lookups that need no AI: YouTube for a video's title, Wikipedia for books and ideas.
  details: id => job(id, 'digest', async () => {
    const it = CM.store.get(id), blank = /^Untitled /.test(it.title), yt = blank && await CM.ai.youtube(it.sourceUrl), wiki = !blank && !it.summary.trim() && await CM.ai.wikipedia(it);
    if (!CM.store.get(id)) return;
    if (yt) { CM.store.patch(id, i => ({ title: yt.title, authorOrChannel: i.authorOrChannel || yt.authorOrChannel })); CM.store.toast('Title and channel filled in'); }
    else if (wiki) { CM.store.patch(id, i => i.summary.trim() ? {} : wiki); CM.store.toast('Summary filled in from Wikipedia'); }
    else if (blank && CM.shape.videoId(it.sourceUrl)) CM.store.toast('YouTube did not return a title, so type it in yourself.', { ms: 8000 });
  })(),
  digest: (id, fromNotes, transcript) => job(id, 'digest', async () => {
    const ready = await CM.ai.whenReady(), who = CM.ai.provider.name;
    let it = CM.store.get(id); if (!it) return;
    if (!fromNotes && it.sourceUrl && /^Untitled /.test(it.title)) { // name it first, so the title shows within seconds
      const found = await CM.ai.youtube(it.sourceUrl) || (ready && !CM.ai.provider.manual ? await CM.ai.lookup(it) : null);
      if (!CM.store.get(id)) return;
      if (!found && !CM.ai.provider.manual) return CM.store.toast(ready ? `That link did not turn up. Type its title and ${who} will do the rest.` : 'The title could not be fetched, so type it in yourself.', { ms: 9000 });
      if (found) it = CM.store.patch(id, i => ({ title: found.title, authorOrChannel: i.authorOrChannel || found.authorOrChannel }));
    }
    if (!ready) return CM.store.toast(CM.ai.inClaude ? 'Claude is not available here, so fill in the details yourself.' : 'Title and channel filled in');
    const d = CM.ai.provider.manual && !fromNotes && !transcript ? (await CM.ai.digestMany([it]))[0] : await CM.ai.digest(it, fromNotes, transcript), old = CM.store.get(id);
    if (!old) return;
    if (!d) return CM.store.toast(`${who} could not tell what that is. Give it a clearer title or write some notes, then try again.`, { ms: 9000 });
    const swap = apply(id, d, fromNotes, transcript);
    CM.store.toast(fromNotes ? 'Concepts and questions added from your notes' : `"${CM.store.get(id).title}" is digested`, swap ? { action: 'Undo summary', run: () => CM.store.patch(id, { summary: old.summary, summaryBy: old.summaryBy }) } : {});
  })(),
  fill: ids => job('all', 'fill', async () => {
    const found = await CM.ai.digestMany(ids.map(CM.store.get).filter(Boolean));
    found.forEach(d => apply(d.id, d));
    CM.store.toast(found.length ? `Filled in ${found.length} item${found.length > 1 ? 's' : ''}` : 'None of those could be identified. Check their titles.');
  })(),
  summarise: id => job(id, 'digest', async () => {
    const d = await CM.ai.summarise(CM.store.get(id)), old = CM.store.get(id); if (!old) return;
    if (!d) return CM.store.toast(`${CM.ai.provider.name} could not tell what that is. Give it a clearer title, then try again.`, { ms: 9000 });
    CM.store.patch(id, d);
    CM.store.toast('New summary written', old.summary.trim() ? { action: 'Undo', run: () => CM.store.patch(id, { summary: old.summary, summaryBy: old.summaryBy }) } : {});
  })(),
  questions: id => job(id, 'questions', async () => {
    const q = await CM.ai.questions(CM.store.get(id)); if (!q.length) throw { code: 'empty' };
    CM.store.patch(id, i => ({ questions: [...i.questions, ...q] })); CM.store.toast(`${q.length} new questions added`); return q.length;
  })(),
  recommend: id => job(id, 'recommend', async () => {
    const r = (await CM.ai.recommend(CM.store.get(id))) || [];
    CM.store.patch(id, i => ({ recommendations: [...i.recommendations, ...r.filter(x => !i.recommendations.some(o => o.title === x.title))] }));
    if (!r.length) CM.store.toast('No new recommendations this time.');
  })(),
  topics: ids => job('all', 'topics', async () => {
    const found = await CM.ai.topics(ids.map(CM.store.get).filter(Boolean));
    found.forEach(f => CM.store.patch(f.id, i => ({ tags: [...i.tags, ...f.tags] })));
    CM.store.toast(found.length ? `Topics added to ${found.length} item${found.length > 1 ? 's' : ''}` : 'No topics could be worked out from those titles.');
  })(),
  updates: ids => job('all', 'updates', async () => {
    const items = ids.map(CM.store.get).filter(Boolean), found = await CM.ai.updates(items); let n = 0;
    items.forEach(it => { const u = found[it.id] || []; n += u.length; CM.store.patch(it.id, i => ({ checkedAt: CM.date.today(), updates: [...u, ...i.updates] })); });
    CM.store.toast(n ? `${n} new update${n > 1 ? 's' : ''} found` : `Nothing major is new on ${items.length === 1 ? 'this topic' : 'these topics'}`);
  })()
};
// Fills in whatever is missing, by itself: new items first, then everything saved earlier, then a weekly look for updates.
// It needs an AI that can run unattended, so it rests while requests go through the person's own chat.
CM.missing = i => !i.filled && (!i.summary.trim() || !i.keyConcepts.length || !i.recommendations.length);
CM.auto = (() => {
  const S = CM.store, wait = ms => new Promise(r => setTimeout(r, ms));
  let running = false, noSearch = false, asked = false;
  const can = () => S.snapshot().phase === 'open' && CM.ai.provider.ready && !CM.ai.provider.manual && S.snapshot().prefs.autoFill !== false;
  const say = patch => S.set({ auto: { ...S.snapshot().auto, ...patch } });
  const todo = () => S.snapshot().items.filter(i => CM.missing(i) && i.tries < 3);
  const stale = () => noSearch || !CM.ai.provider.search ? [] : S.snapshot().items.filter(i => !/^Untitled /.test(i.title) && (!i.checkedAt || CM.date.diff(CM.date.today(), i.checkedAt) >= 7)).slice(0, 8);
  const one = async it => {
    const k = it.id + 'digest'; if (S.snapshot().busy[k]) return wait(1500);
    S.busy(k, true);
    try {
      let now = it;
      if (it.sourceUrl && /^Untitled /.test(it.title)) {
        const f = await CM.ai.youtube(it.sourceUrl) || await CM.ai.lookup(it); if (!f) return S.patch(it.id, i => ({ tries: i.tries + 1 }));
        now = S.patch(it.id, i => ({ title: f.title, authorOrChannel: i.authorOrChannel || f.authorOrChannel })); if (!now) return;
      }
      const d = await CM.ai.digest(now); d ? apply(it.id, d) : S.patch(it.id, i => ({ tries: i.tries + 1 }));
    } finally { S.busy(k, false); }
  };
  const run = async () => {
    let slow = 0;
    while (can()) {
      const list = todo(), old = list.length ? [] : stale();
      if (!list.length && !old.length) break;
      say({ left: list.length, checking: old.length, paused: '' });
      try {
        if (list.length) await one(list[0]);
        else { const f = await CM.ai.updates(old); old.forEach(o => S.patch(o.id, i => ({ checkedAt: CM.date.today(), updates: [...(f[o.id] || []), ...i.updates] }))); }
        slow = 0;
      } catch (e) {
        console.warn('auto', e);
        if (e?.code === 'no_search') { noSearch = true; if (list.length) S.patch(list[0].id, { tries: 3 }); continue; }
        if (['rate_limited', 'busy', 'offline'].includes(e?.code)) { if (++slow < 3) { say({ paused: 'wait' }); await wait(65000); continue; } return say({ paused: 'limit' }); }
        if (['not_granted', 'bad_key'].includes(e?.code)) return say({ paused: e.code });
        if (list.length) S.patch(list[0].id, i => ({ tries: i.tries + 1 })); else old.forEach(o => S.patch(o.id, { checkedAt: CM.date.today() }));
      }
    }
    say({ left: 0, checking: 0, paused: '' });
  };
  const kick = () => { if (running) { asked = true; return; } if (!can()) return; running = true; asked = false; run().finally(() => { running = false; if (asked) kick(); }); };
  CM.ai.listeners.add(() => { noSearch = false; setTimeout(kick); });
  setInterval(kick, 3600000);
  return { kick, can };
})();
CM.fileUpdate = (item, u) => {
  CM.store.patch(item.id, i => ({ updates: i.updates.map(x => x.id === u.id ? { ...x, read: true } : x), notes: (i.notes.trimEnd() + `\n\n**Update, ${CM.date.short(u.date)}:** ${u.headline}. ${u.summary}${u.sourceUrl ? ` [Source](${u.sourceUrl})` : ''}`).trimStart() }));
  CM.store.toast(`Added to your notes on "${item.title}"`);
};
}
