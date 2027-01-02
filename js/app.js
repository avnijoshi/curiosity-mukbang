// Lock screen, navigation, command palette and start-up.
{
const { useState, useEffect, useRef, useMemo } = React, html = CM.html, { Icon, Plate } = CM, S = CM.store;

const root = document.documentElement, dark = matchMedia('(prefers-color-scheme: dark)');
const mode = () => CM.flag.get('mode') || root.dataset.theme || (dark.matches ? 'dark' : 'light');
const paint = () => { root.dataset.mode = mode(); };
paint(); dark.addEventListener('change', paint);
const themeWatch = new MutationObserver(paint); themeWatch.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
const ThemeButton = ({ wide }) => { const [m, setM] = useState(root.dataset.mode), flip = () => { CM.flag.set('mode', m === 'dark' ? 'light' : 'dark'); paint(); setM(root.dataset.mode); }, l = m === 'dark' ? 'Light mode' : 'Dark mode', i = html`<${Icon} name=${m === 'dark' ? 'Sun' : 'Moon'}/>`; return wide ? html`<button onClick=${flip}>${i}${l}</button>` : html`<button className="icon" aria-label=${l} onClick=${flip}>${i}</button>`; };

const Gate = ({ phase }) => {
  const [pw, setPw] = useState(''), [again, setAgain] = useState(''), [show, setShow] = useState(false), [samples, setSamples] = useState(true), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [tries, setTries] = useState(0), fresh = phase === 'setup';
  const submit = async e => {
    e.preventDefault(); setErr('');
    if (fresh && pw.length < 8) return setErr('Use at least 8 characters.');
    if (fresh && pw !== again) return setErr('The two passwords do not match.');
    setBusy(true);
    if (fresh) { try { await S.create(pw, samples); } catch (x) { console.error(x); setErr('Could not create your vault. Check your connection and try again.'); setBusy(false); } return; }
    await new Promise(r => setTimeout(r, Math.min(4000, tries > 2 ? (tries - 2) * 800 : 0)));
    const r = await S.unlock(pw);
    if (r !== 'ok') { setBusy(false); if (r === 'wrong') { setTries(tries + 1); setPw(''); setTimeout(() => document.getElementById('gate-pw')?.focus()); } setErr(r === 'wrong' ? 'That password is not right.' : 'Your library did not load. Check your connection and try again.'); }
  };
  return html`<main className="gate"><div className="form"><div className="grid gap-4"><h1 className="logo">Curiosity Mukbang</h1><p className="text-lg muted">A feast for the restless mind</p></div>
    ${phase === 'connecting' && html`<p role="status" className="flex items-center gap-3 muted"><${Icon} name="LoaderCircle" className="spin"/>Opening your vault</p>`}
    ${phase === 'unreachable' && html`<div className="grid gap-3"><p>Your saved vault cannot be reached right now. Nothing is lost.</p><div><button className="btn main" onClick=${S.connect}>Try again</button></div></div>`}
    ${(fresh || phase === 'locked') && html`<${CM.motion.form} key=${tries} className="grid gap-4 max-w-sm" onSubmit=${submit} animate=${tries ? { x: [0, -9, 8, -5, 3, 0] } : {}} transition=${{ duration: .35 }}>
      <label className="lab">${fresh ? 'Choose a password' : 'Password'}<span className="relative block"><input id="gate-pw" autoFocus type=${show ? 'text' : 'password'} autoComplete=${fresh ? 'new-password' : 'current-password'} className="field !pr-12" required value=${pw} onChange=${e => { setPw(e.target.value); setErr(''); }}/><button type="button" className="icon !absolute right-0.5 top-px" aria-label=${show ? 'Hide password' : 'Show password'} onClick=${() => setShow(!show)}><${Icon} name=${show ? 'EyeOff' : 'Eye'}/></button></span></label>
      ${fresh && html`<label className="lab">Password again<input id="gate-again" type=${show ? 'text' : 'password'} autoComplete="new-password" className="field" required value=${again} onChange=${e => setAgain(e.target.value)}/></label><label className="flex items-center gap-3 min-h-11"><input id="gate-samples" type="checkbox" className="size-5 accent-[var(--terra)]" checked=${samples} onChange=${e => setSamples(e.target.checked)}/>Start with five sample topics</label>`}
      ${err && html`<p role="alert" className="font-semibold text-(--terra-ink)">${err}</p>`}
      <button className="btn main" disabled=${busy || !pw}>${busy ? html`<${Icon} name="LoaderCircle" className="spin"/>` : html`<${Icon} name=${fresh ? 'UtensilsCrossed' : 'LockOpen'}/>`}${fresh ? 'Set the table' : 'Unlock'}</button>
      ${fresh && html`<p className="muted text-sm">This password encrypts your library. It cannot be reset, so keep it somewhere safe.</p>`}<//>`}</div>
    <div className="cloth" aria-hidden="true">${[[2, 46, 40, 34, 78], [0, 66, -12, -8, 46], [1, 44, 58, 4, 92], [5, 56, 62, 62, 63], [4, 42, -12, 44, 34], [3, 38, 12, 80, 88]].map(([d, w, x, y, s]) => html`<${Plate} key=${d} dish=${d} score=${s} size="100%" style=${{ width: w + '%', height: 'auto', left: x + '%', top: y + '%' }}/>`)}</div></main>`;
};

const Palette = ({ close, go }) => {
  const { items } = CM.useStore(), ai = CM.useAI(), [q, setQ] = useState(''), [at, setAt] = useState(0), list = useRef(), ref = CM.useDialog(close);
  const rows = useMemo(() => {
    const due = items.filter(CM.schedule.isDue), focusAdd = () => { go.view('table'); setTimeout(() => { scrollTo(0, 0); document.getElementById('omni')?.focus(); }, 60); };
    const acts = [
      { icon: 'Youtube', text: 'Add new YouTube video', run: focusAdd }, { icon: 'Plus', text: 'Add a book, article or concept', run: focusAdd },
      due.length && { icon: 'Utensils', text: `Start due reviews (${due.length})`, run: () => go.quiz('review', due.map(i => i.id)) },
      items.length && { icon: 'Shuffle', text: 'Start weekly mixed tasting', run: () => go.quiz('mixed', items.map(i => i.id)) },
      ai.ready && ai.search && items.length && { icon: 'RefreshCw', text: 'Check topic updates', run: () => { go.view('table'); CM.jobs.updates([...items].sort((a, b) => a.checkedAt.localeCompare(b.checkedAt)).slice(0, 10).map(i => i.id)); } },
      { icon: 'LayoutGrid', text: 'Open the Pantry', run: () => go.view('pantry') }, { icon: 'Settings', text: 'Open Settings', run: () => go.view('preferences') }, { icon: 'Lock', text: 'Lock vault', run: S.lock }
    ].filter(Boolean);
    if (!q.trim()) return [...acts, ...items.slice(0, 5).map(i => ({ plate: i, text: i.title, note: CM.types[i.type].label, run: () => go.open(i.id) }))];
    const hit = [];
    for (const i of items) {
      const run = () => go.open(i.id), base = { plate: i, text: i.title, run }, t = CM.fuzzy(q, i.title), g = CM.fuzzy(q, i.tags.join(' ') + ' ' + i.authorOrChannel), k = i.keyConcepts.find(c => CM.fuzzy(q, c.term)), r = i.recommendations.find(c => CM.fuzzy(q, c.title)), n = CM.fuzzy(q, i.summary + ' ' + i.notes);
      if (t) hit.push({ ...base, s: t + 20, note: CM.types[i.type].label }); else if (g) hit.push({ ...base, s: g + 10, note: i.tags.join(', ') }); else if (k) hit.push({ ...base, s: 9, note: 'Concept: ' + k.term }); else if (n) hit.push({ ...base, s: 5, note: 'Found in notes' });
      if (r) hit.push({ ...base, icon: 'ArrowUpRight', plate: null, text: r.title, s: 8, note: 'Suggested in ' + i.title });
    }
    acts.forEach(a => { const s = CM.fuzzy(q, a.text); if (s) hit.push({ ...a, s: s + 6 }); });
    const t = q.trim();
    return [...hit.sort((a, b) => b.s - a.s).slice(0, 12), { icon: 'Plus', text: `Add "${t.length > 60 ? t.slice(0, 60) + '…' : t}"`, run: () => CM.addTopic(t, null, go.open) }];
  }, [q, items, ai]);
  const pick = r => { close(); setTimeout(r.run); };
  useEffect(() => setAt(0), [q]);
  useEffect(() => { list.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' }); }, [at]);
  return html`<div><div className="veil high" onClick=${close}></div><div ref=${ref} className="modal pal" role="dialog" aria-modal="true" aria-label="Search and commands">
    <input data-first id="palette-input" role="combobox" aria-expanded="true" aria-controls="palette-list" aria-activedescendant=${'pal-' + at} placeholder="Search or type something to add" autoComplete="off" value=${q} onChange=${e => setQ(e.target.value)} onKeyDown=${e => { if (e.key === 'ArrowDown') { e.preventDefault(); setAt((at + 1) % rows.length); } if (e.key === 'ArrowUp') { e.preventDefault(); setAt((at + rows.length - 1) % rows.length); } if (e.key === 'Enter' && !e.nativeEvent.isComposing && rows[at]) { e.preventDefault(); pick(rows[at]); } }}/>
    <ul ref=${list} id="palette-list" role="listbox" className="py-2">${rows.map((r, i) => html`<li key=${i} role="presentation"><button id=${'pal-' + i} role="option" tabIndex="-1" aria-selected=${i === at} onMouseMove=${() => at !== i && setAt(i)} onClick=${() => pick(r)}>${r.plate ? html`<${Plate} dish=${r.plate.dish} score=${r.plate.masteryScore} size=${32}/>` : html`<span className="grid place-items-center w-8"><${Icon} name=${r.icon}/></span>`}<span className="font-semibold flex-1 truncate">${r.text}</span>${r.note && html`<span className="muted text-sm truncate max-w-[45%]">${r.note}</span>`}</button></li>`)}</ul></div></div>`;
};

const VIEWS = { table: ['The Table', 'Utensils', CM.Table], pantry: ['The Pantry', 'LayoutGrid', CM.Pantry], 'taste-test': ['The Taste Test', 'ChefHat', CM.Studio], preferences: ['Settings', 'Settings', CM.Settings] };
const fromHash = () => { const h = location.hash.slice(1); return VIEWS[h] ? h : 'table'; };

const Shell = () => {
  const { items } = CM.useStore(), [view, setView] = useState(fromHash), [open, setOpen] = useState(null), [quiz, setQuiz] = useState(null), [pal, setPal] = useState(false), due = items.filter(CM.schedule.isDue).length;
  const [, tick] = useState(CM.date.today());
  const go = useMemo(() => ({ view: v => { setOpen(null); setView(v); if (location.hash !== '#' + v) location.hash = v; scrollTo(0, 0); }, open: id => setOpen(id), quiz: (mode, ids) => setQuiz({ mode, ids, key: Date.now() }) }), []);
  useEffect(() => {
    const hash = () => setView(fromHash()), key = e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (!document.querySelector('.quiz')) setPal(p => !p); } };
    addEventListener('hashchange', hash); addEventListener('keydown', key); const day = setInterval(() => tick(CM.date.today()), 60000);
    return () => { removeEventListener('hashchange', hash); removeEventListener('keydown', key); clearInterval(day); };
  }, []);
  const View = VIEWS[view][2], mac = /Mac|iP/.test(navigator.platform);
  const links = short => Object.entries(VIEWS).map(([k, [l, ic]]) => html`<button key=${k} aria-current=${view === k ? 'page' : null} onClick=${() => go.view(k)}><${Icon} name=${ic} size=${short ? 21 : 18}/>${short ? l.replace('The ', '') : l}${!short && k === 'taste-test' && due > 0 && html`<span className="n" aria-label=${due + ' due'}>${due}</span>`}</button>`);
  return html`<div className="shell"><aside className="side"><p className="logo">Curiosity<br/>Mukbang</p><button className="btn small !justify-start !font-medium muted !min-h-11" onClick=${() => setPal(true)}><${Icon} name="Search" size=${16}/><span className="flex-1">Search</span><kbd>${mac ? '⌘' : 'Ctrl '}K</kbd></button><nav className="nav" aria-label="Main">${links()}</nav><div className="nav mt-auto"><${ThemeButton} wide/><button onClick=${S.lock}><${Icon} name="Lock"/>Lock vault</button></div></aside>
    <header className="topbar"><p className="logo">Curiosity Mukbang</p><button className="icon" aria-label="Search or add" onClick=${() => setPal(true)}><${Icon} name="Search"/></button><${ThemeButton}/><button className="icon" aria-label="Lock vault" onClick=${S.lock}><${Icon} name="Lock"/></button></header>
    <main className="main-col"><${View} go=${go}/></main><nav className="tabs" aria-label="Main">${links(true)}</nav>
    <${CM.AnimatePresence}>${open && html`<${CM.Drawer} key=${open} id=${open} go=${go} close=${() => setOpen(null)}/>`}<//>
    ${quiz && html`<${CM.Quiz} key=${quiz.key} session=${quiz} close=${() => setQuiz(null)}/>`}${pal && html`<${Palette} go=${go} close=${() => setPal(false)}/>`}</div>`;
};

// Carries one request to the person's own Claude chat and back. It takes the reply as soon as a readable one is pasted.
const Relay = ({ relay }) => {
  const [text, setText] = useState(''), [err, setErr] = useState(''), [copied, setCopied] = useState(''), box = useRef(), src = useRef(), ref = CM.useDialog(relay.cancel);
  const copy = () => { const ok = () => setCopied('yes'), no = () => { src.current.hidden = false; src.current.select(); setCopied(document.execCommand('copy') ? 'yes' : 'no'); }; try { navigator.clipboard.writeText(relay.prompt).then(ok, no); } catch { no(); } setTimeout(() => box.current?.focus(), 200); };
  const read = (v, tell) => { setText(v); setErr(''); if (!v.trim()) return; try { const d = CM.ai.parse(v); if (d && typeof d === 'object') return relay.done(d); } catch {} if (tell) setErr(v.includes('Put the whole JSON reply') ? "That is the request, not Claude's reply. Paste it into Claude first, then copy what comes back." : 'That reply could not be read. Copy the whole code block from Claude, from the first { to the last }.'); };
  return html`<div><div className="veil top"></div><div ref=${ref} role="dialog" aria-modal="true" aria-label="Ask Claude" tabIndex="-1" className="modal top"><div className="grid gap-5 p-6">
    <div className="flex items-start justify-between gap-3"><h2>Ask your Claude chat</h2><button className="icon -mt-2 -mr-2" aria-label="Cancel" onClick=${relay.cancel}><${Icon} name="X" size=${22}/></button></div>
    <div className="grid gap-2 justify-items-start"><p>First, copy the request and paste it into a new Claude chat.</p><div className="flex flex-wrap gap-2"><a data-first className="btn main no-underline" href="https://claude.ai/new" target="_blank" rel="noreferrer" onClick=${copy}><${Icon} name="Copy"/>Copy and open Claude</a><button className="btn" onClick=${copy}>${copied === 'yes' ? 'Copied' : 'Only copy'}</button></div>${copied === 'no' && html`<p className="text-(--terra-ink)">Your browser blocked copying. Select the text below and copy it yourself.</p>`}<textarea ref=${src} hidden readOnly className="field mono" rows="5" aria-label="The request" value=${relay.prompt}></textarea></div>
    <label className="lab"><span>Then paste Claude's reply here</span><textarea id="relay-reply" ref=${box} className="field mono" rows="6" value=${text} onChange=${e => read(e.target.value, e.nativeEvent.inputType === 'insertFromPaste')}></textarea></label>
    ${err && html`<p role="alert" className="font-semibold text-(--terra-ink)">${err}</p>`}
    <div className="flex flex-wrap justify-end gap-2"><button className="btn" onClick=${relay.cancel}>Cancel</button><button className="btn" disabled=${!text.trim()} onClick=${() => read(text, true)}>Use this reply</button></div></div></div></div>`;
};
const Toasts = () => { const { toasts } = CM.useStore(); return html`<div className="toasts" role="status" aria-live="polite"><${CM.AnimatePresence}>${toasts.map(t => html`<${CM.motion.div} key=${t.id} layout className="toast" initial=${{ opacity: 0, y: 14 }} animate=${{ opacity: 1, y: 0 }} exit=${{ opacity: 0 }}><${Icon} name=${t.tone === 'bad' ? 'CircleAlert' : 'Check'}/><span className="flex-1">${t.text}</span>${t.action && html`<button onClick=${() => { t.run(); S.dismiss(t.id); }}>${t.action}</button>`}<//>`)}<//></div>`; };
const App = () => { const { phase, relay } = CM.useStore(); return html`<${Motion.MotionConfig} reducedMotion="user">${phase === 'open' ? html`<${Shell}/>` : html`<${Gate} key=${phase === 'connecting' ? 'c' : 'g'} phase=${phase}/>`}${phase === 'open' && relay && html`<${Relay} key=${relay.id} relay=${relay}/>`}<${Toasts}/><//>`; };
ReactDOM.createRoot(document.getElementById('root')).render(html`<${App}/>`);
S.connect(); CM.ai.connect();
}
