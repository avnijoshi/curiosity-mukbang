// The four pages and the topic drawer. `go` carries the app-level actions: view, open, quiz, palette.
{
const { useState, useEffect, useRef, useMemo } = React, html = CM.html, { Icon, Plate, Busy, Due } = CM;
const S = CM.store, D = CM.date;
const sampleNote = items => items.some(i => i.sample) && html`<p className="muted text-sm">Topics marked Sample are examples: the news items are real, the scores and dates are not. Clear them in Settings.</p>`;

// Drop anything in; it becomes a topic straight away and Claude fills it in.
CM.addTopic = (text, chosen, open, notes = '') => {
  const g = CM.shape.guess(text), type = g.url ? g.type : chosen || g.type || 'concept'; let title = text.trim(), by = '';
  if (!g.url && type === 'book') { const m = title.match(/^(.+?)\s+by\s+(.+)$/i); if (m) [, title, by] = m; }
  const same = S.snapshot().items.find(i => g.url ? i.sourceUrl === CM.shape.url(g.url) : i.title.toLowerCase() === title.toLowerCase());
  if (same) { if (notes.trim()) S.patch(same.id, i => ({ notes: (i.notes.trimEnd() + '\n\n' + notes).trimStart() })); S.toast(`"${same.title}" is already in your Pantry${notes.trim() ? '. Your note was added to it.' : ''}`); open(same.id); return same; }
  const it = S.put({ title: g.url ? 'Untitled ' + CM.types[type].label.toLowerCase() : title, type, sourceUrl: g.url, authorOrChannel: by, notes, nextReviewDate: D.add(D.today(), CM.schedule.FIRST), intervalDays: CM.schedule.FIRST }), ai = CM.ai;
  const auto = S.snapshot().prefs.autoFill !== false, who = ai.inClaude ? 'Claude' : ai.provider.name;
  if (!ai.inClaude && (ai.provider.manual || !ai.provider.ready)) { CM.jobs.details(it.id); S.toast('Added to your Pantry'); open(it.id); }
  else if (auto) { CM.auto.kick(); S.toast(`Added. ${who} is filling in the rest.`, { action: 'Open', run: () => open(it.id) }); }
  else { CM.jobs.details(it.id); S.toast('Added to your Pantry'); open(it.id); }
  return it;
};

const Omni = ({ go }) => {
  const [text, setText] = useState(''), [type, setType] = useState(null), [note, setNote] = useState(null), g = CM.shape.guess(text), shown = g.url ? g.type : type || (text.trim() ? g.type || 'concept' : null);
  const hint = { youtube: 'Paste a YouTube link', book: 'Title by author', concept: 'Name an idea', article: 'Paste an article link' }[type] || 'A YouTube link, a book, an article, an idea';
  return html`<div className="omni"><form onSubmit=${e => { e.preventDefault(); if (text.trim()) { CM.addTopic(text, shown, go.open, note || ''); setText(''); setType(null); setNote(null); } }}>
      <input id="omni" aria-label="Add something to your library" autoComplete="off" maxLength="2000" placeholder=${hint} value=${text} onChange=${e => setText(e.target.value)}/>
      <button className="btn main" disabled=${!text.trim()}><${Icon} name="Plus"/>Add to the feast</button></form>
    <div className="row" role="group" aria-label="Type">${Object.entries(CM.types).map(([k, t]) => html`<button key=${k} type="button" className="chip" aria-pressed=${shown === k} disabled=${!!g.url && g.type !== k} onClick=${() => setType(type === k ? null : k)}><${Icon} name=${t.icon} size=${16}/>${t.label}</button>`)}<button type="button" className="btn small bare sm:ml-auto" aria-expanded=${note != null} onClick=${() => setNote(note == null ? '' : null)}><${Icon} name=${note == null ? 'NotebookPen' : 'X'} size=${16}/>${note == null ? 'Add a note' : 'Remove note'}</button></div>
    ${note != null && html`<div className="p-1.5"><textarea id="omni-note" className="field" rows="3" autoFocus aria-label="Your note" placeholder="What struck you? Only you see this." value=${note} onChange=${e => setNote(e.target.value)}></textarea></div>`}</div>`;
};

// Says what is being filled in, or offers to do it in one go.
const FillBar = ({ go }) => {
  const st = CM.useStore(), ai = CM.useAI(), a = st.auto, gaps = st.items.filter(CM.missing), n = gaps.length, things = k => `${k} item${k > 1 ? 's' : ''}`;
  const Bar = (icon, spin, text, side) => html`<div className="card flex flex-wrap items-center gap-x-4 gap-y-3 p-4" role="status"><${Icon} name=${icon} className=${spin ? 'spin' : ''}/><p className="flex-1 basis-60">${text}</p>${side}</div>`;
  if (ai.manual) return n ? Bar('Sparkles', false, `${things(n)} still need${n > 1 ? '' : 's'} a summary, key concepts, next steps and updates. One copy and paste does ${n > 4 ? '4 at a time' : n > 1 ? 'them all' : 'it all'}.`, html`<button className="btn small" disabled=${!!st.busy.allfill} onClick=${() => CM.jobs.fill(gaps.slice(0, 4).map(i => i.id))}>${n > 4 ? 'Fill in the next 4' : 'Fill in with Claude'}</button>`) : null;
  if (!ai.ready) return null;
  if (st.prefs.autoFill === false) return n ? Bar('Sparkles', false, `${things(n)} still need${n > 1 ? '' : 's'} filling in.`, html`<button className="btn small" onClick=${() => { S.savePrefs({ autoFill: true }); setTimeout(CM.auto.kick); }}>Fill in automatically</button>`) : null;
  if (a.paused === 'limit') return Bar('Clock', false, `${ai.name}'s limit is used up for now, so ${n ? things(n) + (n > 1 ? ' are' : ' is') : 'the update check is'} waiting. It tries again every hour while this page is open, and each time you unlock it.`, html`<button className="btn small" onClick=${CM.auto.kick}>Try now</button>`);
  if (a.paused === 'not_granted' || a.paused === 'bad_key') return Bar('CircleAlert', false, CM.ai.explain({ code: a.paused }), html`<button className="btn small" onClick=${a.paused === 'bad_key' ? () => go.view('preferences') : CM.auto.kick}>${a.paused === 'bad_key' ? 'Open Settings' : 'Try again'}</button>`);
  if (a.left || a.checking) return Bar(a.paused ? 'Clock' : 'LoaderCircle', !a.paused, a.left ? `${a.paused ? `${ai.name} asked for a short pause` : `${ai.name} is filling in your library`}, ${things(a.left)} to go. Keep this page open.` : 'Checking your topics for major updates.');
  return null;
};

const UpdateRow = ({ item, u, go, inTopic }) => html`<li>
  <p className="flex flex-wrap items-center gap-x-3 gap-y-1"><span className="mono muted">${D.short(u.date)}</span>${!inTopic && html`<button className="text-sm font-semibold underline underline-offset-3 decoration-line hover:decoration-ink" onClick=${() => go.open(item.id)}>${item.title}</button>`}${inTopic && !u.read && html`<span className="pill due">New</span>`}</p>
  <h3>${u.headline}</h3><p className="muted">${u.summary}</p>
  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">${!u.read && html`<button className="btn small" onClick=${() => CM.fileUpdate(item, u)}><${Icon} name="BookmarkPlus" size=${16}/>Mark read and add to topic</button><button className="btn small bare" onClick=${() => S.patch(item.id, i => ({ updates: i.updates.map(x => x.id === u.id ? { ...x, read: true } : x) }))}>Mark read</button>`}${u.sourceUrl && html`<a className="text-sm font-semibold py-2" href=${u.sourceUrl} target="_blank" rel="noreferrer">Read the source</a>`}</div></li>`;

const CheckUpdates = ({ ids, small }) => {
  const ai = CM.useAI(), st = CM.useStore(), on = !!st.busy.allupdates;
  const list = [...ids].map(S.get).filter(Boolean).sort((a, b) => a.checkedAt.localeCompare(b.checkedAt)).slice(0, 10).map(i => i.id);
  return ai.ready && ai.search && ids.length ? html`<button className=${'btn ' + (small ? 'small' : '')} disabled=${on} onClick=${() => CM.jobs.updates(list)}><${Busy} on=${on} icon="RefreshCw">${on ? 'Searching the web' : 'Check for updates'}<//></button>` : null;
};

CM.Table = ({ go }) => {
  const { items, prefs } = CM.useStore(), today = D.today();
  const due = items.filter(CM.schedule.isDue).sort((a, b) => a.nextReviewDate.localeCompare(b.nextReviewDate));
  const fresh = items.flatMap(i => i.updates.filter(u => !u.read).map(u => ({ i, u }))).sort((a, b) => b.u.date.localeCompare(a.u.date));
  const avg = items.length ? Math.round(items.reduce((a, i) => a + i.masteryScore, 0) / items.length) : 0;
  const days = Array.from({ length: 14 }, (_, n) => { const d = D.add(today, n); return { d, n: items.filter(i => n ? i.nextReviewDate === d : i.nextReviewDate <= d).length }; }), top = Math.max(1, ...days.map(d => d.n));
  return html`<div className="grid gap-9">
    <div className="grid gap-5"><h1>What did you take in today?</h1><${Omni} go=${go}/><${FillBar} go=${go}/></div>
    <div className="stats">
      <button onClick=${() => go.view('pantry')}><b>${items.length}</b><span>Topics digested</span></button>
      <div><b>${avg}%</b><span>Average mastery</span></div>
      <button disabled=${!due.length} onClick=${() => go.quiz('review', due.map(i => i.id))}><b className=${due.length ? 'text-(--amber-ink)' : ''}>${due.length}</b><span>${due.length ? 'Due today, start now' : 'Due today'}</span></button>
      <button onClick=${() => document.getElementById('pulse')?.scrollIntoView({ behavior: 'smooth' })}><b>${fresh.length}</b><span>Fresh updates</span></button>
    </div>
    ${due.length ? html`<section className="setting cloth grid gap-4" aria-label="Due today"><div className="flex flex-wrap items-center justify-between gap-3 pr-[22px]"><h2 className="!text-[32px]">On the table today</h2>${due.length > 1 && html`<button className="btn text-ink" onClick=${() => go.quiz('review', due.map(i => i.id))}>Review all ${due.length}</button>`}</div>
      <ul className="queue">${due.map(i => html`<li key=${i.id}><div className="card"><button className="grid gap-3" onClick=${() => go.open(i.id)}><span className="flex items-center justify-between gap-3"><${Plate} dish=${i.dish} score=${i.masteryScore} size=${84}/><span className="grid gap-2 justify-items-end"><${Due} item=${i}/><span className="mono muted">${i.masteryScore}%</span></span></span><h3>${i.title}</h3></button><button className="btn small justify-self-start" onClick=${() => go.quiz('review', [i.id])}><${Icon} name="Utensils" size=${16}/>Start review</button></div></li>`)}</ul></section>`
      : html`<section className="card flex flex-wrap items-center gap-5 p-6"><${Plate} dish=${3} score=${100} size=${84}/><div className="grid gap-1 flex-1 basis-60"><h2>${items.length ? 'The plates are clean' : 'The table is empty'}</h2><p className="muted">${items.length ? 'Nothing is due today. A mixed tasting keeps older topics warm.' : 'Add the last thing that made you curious, using the box above.'}</p></div>${items.some(CM.canQuiz) && html`<button className="btn" onClick=${() => go.quiz('mixed', items.map(i => i.id))}>Start a mixed tasting</button>`}</section>`}
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
      <section id="pulse" className="grid gap-4 content-start scroll-mt-20"><div className="flex flex-wrap items-center justify-between gap-3"><h2>Live topic pulse</h2><${CheckUpdates} ids=${items.map(i => i.id)} small/></div>
        ${fresh.length ? html`<ul className="news">${fresh.map(({ i, u }) => html`<${UpdateRow} key=${i.id + u.id} item=${i} u=${u} go=${go}/>`)}</ul>` : html`<p className="muted">You are up to date. New papers, discoveries and arguments about your topics appear here.</p>`}</section>
      <section className="grid gap-7 content-start"><div className="card grid gap-4 p-5"><h2>Next two weeks</h2><div className="cast" role="img" aria-label=${days.map(d => `${D.short(d.d)}: ${d.n} reviews`).join(', ')}>${days.map((d, n) => html`<div key=${d.d} title=${`${D.short(d.d)}: ${d.n} due`}>${d.n > 0 && html`<span>${d.n}</span>`}<i className=${!d.n ? 'zero' : n ? '' : 'now'} style=${{ height: d.n ? 12 + 74 * d.n / top : 3 }}></i><span>${D.parse(d.d).toLocaleDateString('en-GB', { weekday: 'narrow' })}</span></div>`)}</div><p className="muted text-sm">Reviews due each day, starting today.</p></div>
        <div className="card grid gap-3 p-5"><h2>Weekly mixed tasting</h2><p className="muted">Five questions from across your topics, to keep ideas talking to each other.${prefs.lastMixed ? ` Last one: ${D.short(prefs.lastMixed)}.` : ''}</p><button className="btn justify-self-start" disabled=${!items.some(CM.canQuiz)} onClick=${() => go.quiz('mixed', items.map(i => i.id))}><${Icon} name="Shuffle"/>Start tasting</button></div>${sampleNote(items)}</section>
    </div></div>`;
};

// Connections: every subject is a neuron. It grows each time it comes up, and links to the subjects it comes up with.
const nice = t => t.length < 3 ? t.toUpperCase() : (t[0].toUpperCase() + t.slice(1)).replace(/-/g, ' ');
const Sky = ({ items, go }) => {
  const box = useRef(), [w, setW] = useState(800), [hover, setHover] = useState(null), [sel, setSel] = useState(null), ai = CM.useAI(), st = CM.useStore(), phone = w < 560;
  useEffect(() => { const ro = new ResizeObserver(e => setW(Math.max(280, Math.round(e[0].contentRect.width)))); ro.observe(box.current); return () => ro.disconnect(); }, []);
  const { nodes, links, H } = useMemo(() => {
    const by = new Map(); items.forEach(i => i.tags.forEach(t => by.set(t, [...(by.get(t) || []), i])));
    const top = [...by].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])).slice(0, 90), n = top.length, grow = phone ? .78 : 1;
    const nodes = top.map(([t, list], i) => {
      const r = Math.min(66, 11 * Math.pow(list.length, .85)) * grow, fs = Math.min(26, 13 + 2.6 * (list.length - 1)), a = i * 2.4, d = 40 + 46 * Math.sqrt(i), label = nice(t);
      return { t, label, list, r, fs, x: d * Math.cos(a) * 1.3, y: d * Math.sin(a), hw: Math.max(r, label.length * fs * .29) + 7, up: r + 8, down: r + fs + 14, score: Math.round(list.reduce((x, k) => x + k.masteryScore, 0) / list.length) };
    });
    const links = []; nodes.forEach((a, i) => nodes.forEach((b, j) => { if (j > i) { const c = a.list.filter(k => b.list.includes(k)).length; if (c) links.push({ i, j, c }); } }));
    const rounds = n > 50 ? 160 : 340, wide = w - 16;
    for (let t = 0; t < rounds; t++) {
      const cool = 1 - t / rounds;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        const a = nodes[i], b = nodes[j], dx = b.x - a.x || .1, dy = b.y - a.y || .1, d = Math.hypot(dx, dy), far = a.r + b.r + (phone ? 70 : n < 25 ? 190 : 120);
        if (d < far) { const f = (far - d) / d * .07 * cool; a.x -= dx * f; a.y -= dy * f; b.x += dx * f; b.y += dy * f; }
        // circle and label together must never cover another one
        const ox = a.hw + b.hw - Math.abs(dx), oy = dy > 0 ? a.down + b.up - dy : b.down + a.up + dy;
        if (ox > 0 && oy > 0) { if (ox < oy && !phone) { const m = ox / 2 * Math.sign(dx); a.x -= m; b.x += m; } else { const m = oy / 2 * Math.sign(dy); a.y -= m; b.y += m; } }
      }
      for (const l of links) { const a = nodes[l.i], b = nodes[l.j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - a.r - b.r - (phone ? 50 : n < 25 ? 120 : 80)) / d * .04 * cool * Math.min(2, l.c); a.x += dx * f; a.y += dy * f; b.x -= dx * f; b.y -= dy * f; }
      for (const p of nodes) { p.x -= p.x * .012 * cool; p.y -= p.y * .02 * cool; p.x = Math.max(p.hw - wide / 2, Math.min(wide / 2 - p.hw, p.x)); }
    }
    // last sweep, top to bottom: anything still touching an earlier one moves down until it is clear
    const order = [...nodes].sort((a, b) => a.y - b.y);
    order.forEach((b, k) => { for (let again = true; again;) { again = false; for (const a of order.slice(0, k)) if (Math.abs(a.x - b.x) < a.hw + b.hw - 1 && b.y - b.up < a.y + a.down - 1 && a.y - a.up < b.y + b.down - 1) { b.y = a.y + a.down + b.up; again = true; } } });
    const y0 = Math.min(0, ...nodes.map(p => p.y - p.up)), y1 = Math.max(0, ...nodes.map(p => p.y + p.down)), H = Math.max(phone ? 380 : 460, y1 - y0 + 40), lift = (H - (y1 - y0)) / 2 - y0;
    nodes.forEach(p => { p.x += w / 2; p.y += lift; });
    return { nodes, links, H };
  }, [items.map(i => i.id + i.tags.join() + i.masteryScore).join('|'), w]);
  const on = hover ?? sel, at = nodes.findIndex(x => x.t === on), pick = nodes.find(x => x.t === sel), bare = st.items.filter(i => !i.tags.length);
  const near = i => at < 0 || i === at || links.some(l => (l.i === at && l.j === i) || (l.j === at && l.i === i));
  const wire = ({ i, j }) => { const a = nodes[i], b = nodes[j], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, k = ((i + j) % 2 ? 1 : -1) * .12; return `M${a.x} ${a.y}Q${mx - (b.y - a.y) * k} ${my + (b.x - a.x) * k} ${b.x} ${b.y}`; };
  return html`<div className="card net" ref=${box}>${nodes.length ? html`<svg className="sky" viewBox=${`0 0 ${w} ${H}`} height=${H} role="group" aria-label="The topics you have covered and how they connect">
    ${links.map(l => { const hot = at >= 0 && (l.i === at || l.j === at); return html`<path key=${nodes[l.i].t + ' ' + nodes[l.j].t} className=${'wire ' + (hot ? 'hot' : '')} d=${wire(l)} strokeWidth=${Math.min(7, .8 + l.c * 1.1)} opacity=${at < 0 || hot ? 1 : .12}/>`; })}
    ${nodes.map((p, i) => html`<g key=${p.t} className=${'neuron ' + CM.schedule.level(p.score).toLowerCase()} role="button" tabIndex="0" aria-pressed=${sel === p.t} aria-label=${`${p.label}, in ${p.list.length} item${p.list.length > 1 ? 's' : ''}, average mastery ${p.score}%`} opacity=${near(i) ? 1 : .2}
      onMouseEnter=${() => setHover(p.t)} onMouseLeave=${() => setHover(null)} onFocus=${() => setHover(p.t)} onBlur=${() => setHover(null)} onClick=${() => setSel(sel === p.t ? null : p.t)} onKeyDown=${e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSel(sel === p.t ? null : p.t); } }}>
      <circle className="halo" cx=${p.x} cy=${p.y} r=${p.r + 6}/><circle className="core" cx=${p.x} cy=${p.y} r=${p.r}/>${p.list.length > 1 && p.r > 14 && html`<text className="count" x=${p.x} y=${p.y + 5}>${p.list.length}</text>`}<text x=${p.x} y=${p.y + p.r + p.fs + 5} fontSize=${p.fs}>${p.label}</text></g>`)}
  </svg>` : html`<p className="p-10 text-center muted">No topics yet. Add tags to what you have saved and they appear here.</p>`}
  ${pick && html`<div className="border-t border-line p-5 grid gap-3" role="status"><div className="flex items-center justify-between gap-3"><h2>${pick.label}</h2><button className="icon -my-2" aria-label="Close" onClick=${() => setSel(null)}><${Icon} name="X"/></button></div><p className="muted">In ${pick.list.length} thing${pick.list.length > 1 ? 's' : ''} you saved, with ${pick.score}% average mastery.</p><div className="flex flex-wrap gap-2">${pick.list.map(i => html`<button key=${i.id} className="btn small max-w-full" onClick=${() => go.open(i.id)}><${Icon} name=${CM.types[i.type].icon} size=${16}/><span className="truncate">${i.title}</span></button>`)}</div></div>`}</div>
  <p className="muted">A circle grows each time its topic comes up, and a line means two topics came up together. Green topics are mastered, amber ones grasped and orange ones only skimmed. Select a topic to see where it came from.</p>
  ${bare.length > 0 && html`<div className="flex flex-wrap items-center gap-3"><p>${bare.length} saved item${bare.length > 1 ? 's have' : ' has'} no topics yet, so ${bare.length > 1 ? 'they are' : 'it is'} missing here.</p>${ai.ready && html`<button className="btn small" disabled=${!!st.busy.alltopics} onClick=${() => CM.jobs.topics(bare.slice(0, 40).map(i => i.id))}><${Busy} on=${!!st.busy.alltopics} icon="Sparkles">Find topics with ${ai.name}<//></button>`}</div>`}`;
};

const PLAIN = { q: '', type: '', level: '', tag: '', due: false };
CM.Pantry = ({ go }) => {
  const { items, prefs, busy } = CM.useStore(), [f, setF] = useState(PLAIN), up = p => setF(x => ({ ...x, ...p }));
  const view = prefs.view || 'grid', sort = prefs.sort || 'due';
  const tags = [...items.flatMap(i => i.tags).reduce((m, t) => m.set(t, (m.get(t) || 0) + 1), new Map())].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const list = items.filter(i => (!f.type || i.type === f.type) && (!f.level || CM.schedule.level(i.masteryScore) === f.level) && (!f.tag || i.tags.includes(f.tag)) && (!f.due || CM.schedule.isDue(i)) && (!f.q.trim() || CM.fuzzy(f.q, i.title) || CM.fuzzy(f.q, [i.authorOrChannel, i.tags.join(' '), i.summary, i.notes].join(' '))))
    .sort({ due: (a, b) => a.nextReviewDate.localeCompare(b.nextReviewDate), new: (a, b) => b.createdAt.localeCompare(a.createdAt), weak: (a, b) => a.masteryScore - b.masteryScore, az: (a, b) => a.title.localeCompare(b.title) }[sort]);
  const filtered = JSON.stringify(f) !== JSON.stringify(PLAIN);
  return html`<div className="grid gap-6">
    <div className="flex flex-wrap items-end justify-between gap-4"><h1>The Pantry</h1><div className="seg" role="group" aria-label="View">${[['grid', 'LayoutGrid', 'Grid'], ['table', 'Rows3', 'Table'], ['sky', 'Network', 'Connections']].map(([k, ic, l]) => html`<button key=${k} aria-pressed=${view === k} onClick=${() => S.savePrefs({ view: k })}><${Icon} name=${ic} size=${16}/>${l}</button>`)}</div></div>
    <div className="grid gap-3"><div className="flex flex-wrap gap-2"><input id="pantry-search" className="field !w-auto flex-1 basis-56 !min-h-10" type="search" aria-label="Search topics" placeholder="Search titles, tags and notes" value=${f.q} onChange=${e => up({ q: e.target.value })}/>
      <select id="f-type" className="field" aria-label="Source type" value=${f.type} onChange=${e => up({ type: e.target.value })}><option value="">All types</option>${Object.entries(CM.types).map(([k, t]) => html`<option key=${k} value=${k}>${t.label}</option>`)}</select>
      <select id="f-level" className="field" aria-label="Mastery level" value=${f.level} onChange=${e => up({ level: e.target.value })}><option value="">Any mastery</option><option>Skimmed</option><option>Grasped</option><option>Mastered</option></select>
      <select id="f-sort" className="field" aria-label="Sort by" value=${sort} onChange=${e => S.savePrefs({ sort: e.target.value })}><option value="due">Due soonest</option><option value="new">Newest</option><option value="weak">Weakest first</option><option value="az">A to Z</option></select></div>
      ${items.length > 0 && html`<div className="flex flex-wrap gap-2"><button className="chip" aria-pressed=${f.due} onClick=${() => up({ due: !f.due })}>Needs review</button>${tags.slice(0, 12).map(([t]) => html`<button key=${t} className="chip mono" aria-pressed=${f.tag === t} onClick=${() => up({ tag: f.tag === t ? '' : t })}>${t}</button>`)}${filtered && html`<button className="btn small bare" onClick=${() => setF(PLAIN)}>Clear filters</button>`}</div>`}</div>
    <${FillBar} go=${go}/>
    ${!list.length ? html`<div className="card grid justify-items-center gap-3 p-12 text-center"><${Plate} dish=${3} score=${0} size=${96}/><h2>${items.length ? 'No topics match' : 'Your pantry is empty'}</h2>${items.length ? html`<button className="btn" onClick=${() => setF(PLAIN)}>Clear filters</button>` : html`<button className="btn main" onClick=${() => go.view('table')}>Add your first topic</button>`}</div>`
      : view === 'sky' ? html`<${Sky} items=${list} go=${go}/>`
      : view === 'table' ? html`<div className="card scroll"><table><thead><tr><th>Topic</th><th className="wide">Type</th><th className="wide">Tags</th><th>Mastery</th><th>Next review</th></tr></thead><tbody>${list.map(i => html`<tr key=${i.id}><td><button className="font-semibold hover:underline underline-offset-3 py-1" onClick=${() => go.open(i.id)}>${i.title}</button></td><td className="wide">${CM.types[i.type].label}</td><td className="wide"><span className="flex flex-wrap gap-1">${i.tags.slice(0, 3).map(t => html`<span key=${t} className="tag">${t}</span>`)}</span></td><td><span className="flex items-center gap-2"><span className="bar w-14 wide"><i style=${{ width: i.masteryScore + '%' }}></i></span><span className="mono">${i.masteryScore}%</span></span></td><td><${Due} item=${i}/></td></tr>`)}</tbody></table></div>`
      : html`<div className="grid-cards">${list.map(i => html`<button key=${i.id} className="card topic" onClick=${() => go.open(i.id)}><span className="flex items-start justify-between"><${Plate} dish=${i.dish} score=${i.masteryScore} size=${104}/><span className="grid gap-2 justify-items-end"><${Due} item=${i}/>${i.sample && html`<span className="pill">Sample</span>`}${i.updates.some(u => !u.read) && html`<span className="pill due">Update</span>`}</span></span>
        <span className="grid gap-1"><h3>${i.title}</h3><span className="muted text-sm flex items-center gap-2"><${Icon} name=${busy[i.id + 'digest'] ? 'LoaderCircle' : CM.types[i.type].icon} className=${busy[i.id + 'digest'] ? 'spin' : ''} size=${16}/><span className="truncate">${busy[i.id + 'digest'] ? 'Digesting' : i.authorOrChannel || CM.types[i.type].label}</span></span></span>
        <span className="flex flex-wrap items-center gap-1.5"><span className="mono mr-1">${i.masteryScore}% ${CM.schedule.level(i.masteryScore).toLowerCase()}</span>${i.tags.slice(0, 2).map(t => html`<span key=${t} className="tag">${t}</span>`)}</span></button>`)}</div>`}
    ${sampleNote(list)}</div>`;
};

const Section = ({ title, side, children }) => html`<section className="grid gap-4"><div className="flex flex-wrap items-center justify-between gap-2"><h2>${title}</h2>${side}</div>${children}</section>`;
const Thumb = ({ item }) => { // YouTube's own still where the host allows it, otherwise a plate
  const v = CM.shape.videoId(item.sourceUrl), [ok, setOk] = useState(false);
  return html`<div className="relative">${v && html`<img src=${`https://i.ytimg.com/vi/${v}/mqdefault.jpg`} alt="" className=${ok ? 'w-56 rounded-xl border border-line' : 'hidden'} onLoad=${() => setOk(true)}/>`}${!ok && html`<${Plate} dish=${item.dish} score=${item.masteryScore} size=${148}/>`}</div>`;
};
const Details = ({ item, close }) => {
  const ai = CM.useAI(), blank = /^Untitled /.test(item.title), direct = !CM.ai.inClaude && !!CM.shape.videoId(item.sourceUrl);
  const [v, setV] = useState({ title: item.title, authorOrChannel: item.authorOrChannel, sourceUrl: item.sourceUrl, type: item.type, tags: item.tags.join(', ') }), up = k => e => setV({ ...v, [k]: e.target.value });
  const bad = v.sourceUrl.trim() && !CM.shape.url(v.sourceUrl);
  return html`<form className="card grid gap-4 p-5" onSubmit=${e => { e.preventDefault(); if (bad || !v.title.trim()) return; const n = S.patch(item.id, { ...v, tags: v.tags.split(',') }); close(); if (ai.ready && !ai.manual && blank && !/^Untitled /.test(n.title) && !n.summary.trim()) CM.jobs.digest(item.id); }}>
    ${(ai.ready || direct) && blank && item.sourceUrl && html`<div className="grid gap-2 justify-items-start"><button type="button" className="btn" onClick=${() => direct ? CM.jobs.details(item.id) : CM.jobs.digest(item.id)}><${Icon} name="Sparkles"/>Fill in from the link</button><p className="muted text-sm">${direct ? 'Gets the title and channel from YouTube.' : ai.manual ? 'Your Claude chat looks up the link and fills in everything.' : `${ai.name} searches for the link. If it comes up empty, type the title and save, and ${ai.name} fills in the rest.`}</p></div>`}
    <label className="lab">Title<input id="d-title" className="field" required value=${v.title} onChange=${up('title')}/></label>
    <div className="grid gap-4 sm:grid-cols-2"><label className="lab">Author or channel<input id="d-by" className="field" value=${v.authorOrChannel} onChange=${up('authorOrChannel')}/></label><label className="lab">Type<select id="d-type" className="field !w-full !min-h-[46px]" value=${v.type} onChange=${up('type')}>${Object.entries(CM.types).map(([k, t]) => html`<option key=${k} value=${k}>${t.label}</option>`)}</select></label></div>
    <label className="lab">Link<input id="d-url" className="field" inputMode="url" value=${v.sourceUrl} onChange=${up('sourceUrl')} aria-invalid=${!!bad}/>${bad && html`<span className="text-(--terra-ink)">Use a full link that starts with https://</span>`}</label>
    <label className="lab">Tags, separated by commas<input id="d-tags" className="field" value=${v.tags} onChange=${up('tags')}/></label>
    <div className="flex gap-2"><button className="btn main">Save details</button><button type="button" className="btn" onClick=${close}>Cancel</button></div></form>`;
};
const Concepts = ({ item }) => {
  const [t, setT] = useState(''), [g, setG] = useState('');
  return html`<ul className="rows">${item.keyConcepts.map((k, n) => html`<li key=${n} className="flex items-start gap-3"><div className="flex-1"><p className="font-bold">${k.term}</p><p className="muted">${k.gist}</p></div><button className="icon -my-2" aria-label=${'Remove ' + k.term} onClick=${() => S.patch(item.id, i => ({ keyConcepts: i.keyConcepts.filter((_, x) => x !== n) }))}><${Icon} name="X" size=${16}/></button></li>`)}</ul>
    <form className="flex flex-wrap gap-2" onSubmit=${e => { e.preventDefault(); if (!t.trim()) return; S.patch(item.id, i => ({ keyConcepts: [...i.keyConcepts, { term: t, gist: g }] })); setT(''); setG(''); }}><input id="k-term" className="field flex-1 basis-36" aria-label="New concept" placeholder="Concept" value=${t} onChange=${e => setT(e.target.value)}/><input id="k-gist" className="field flex-2 basis-56" aria-label="What it means" placeholder="What it means, in a sentence" value=${g} onChange=${e => setG(e.target.value)}/><button className="btn" disabled=${!t.trim()}>Add</button></form>`;
};

const madeBy = item => { const [who, how] = item.summaryBy.split(' '); if (who === 'Wikipedia') return 'From Wikipedia, shared under CC BY-SA.'; return `Written by ${who} ${how === 'video' ? 'from the video itself' : how === 'notes' ? 'from your notes' : how === 'transcript' ? "from the video's transcript" : item.type === 'youtube' ? 'from what is written about the video, not from watching it' : 'from a web search'}. Check anything you plan to rely on.`; };
CM.Drawer = ({ id, go, close }) => {
  const st = CM.useStore(), ai = CM.useAI(), item = S.get(id), ref = CM.useDialog(close);
  const [edit, setEdit] = useState(() => /^Untitled /.test(item?.title) && !st.busy[id + 'digest']), [sum, setSum] = useState(false), [script, setScript] = useState(null), [notes, setNotes] = useState(() => !item?.notes.trim()), [confirm, setConfirm] = useState(false);
  useEffect(() => { if (!item) close(); }, [!item]);
  const digesting = !!st.busy[id + 'digest'], was = useRef(digesting);
  useEffect(() => { // when Claude finishes, show what it found, or ask for a title if it found nothing
    if (was.current && !digesting && item) { setEdit(/^Untitled /.test(item.title)); setSum(false); }
    was.current = digesting;
  }, [digesting]);
  if (!item) return html`<div ref=${ref} tabIndex="-1"></div>`;
  const full = !item.summary.trim() || (item.summaryBy === 'Wikipedia' && !item.questions.length); // nothing of its own yet: write the lot, not only a summary
  const b = k => !!st.busy[id + k], hist = item.evaluationHistory, weak = [...new Set(hist.slice(-3).flatMap(e => e.weak))];
  const kin = st.items.filter(i => i.id !== id).map(i => ({ i, t: i.tags.filter(t => item.tags.includes(t)) })).filter(x => x.t.length).sort((a, c) => c.t.length - a.t.length).slice(0, 6);
  return html`<div><${CM.motion.div} className="veil" initial=${{ opacity: 0 }} animate=${{ opacity: 1 }} exit=${{ opacity: 0 }} onClick=${close}/>
  <${CM.motion.aside} ref=${ref} role="dialog" aria-modal="true" aria-label=${item.title} tabIndex="-1" className="drawer" initial=${{ x: '100%' }} animate=${{ x: 0 }} exit=${{ x: '100%' }} transition=${{ type: 'tween', duration: .26, ease: [.2, .8, .2, 1] }}>
    <div className="head"><span className="muted text-sm mr-auto">${st.saving ? 'Saving' : 'Saved'}</span><button className="btn small bare" onClick=${() => setEdit(!edit)}><${Icon} name="Pencil" size=${16}/>Edit details</button><button className="icon" aria-label="Delete topic" onClick=${() => setConfirm(true)}><${Icon} name="Trash2"/></button><button className="icon" aria-label="Close topic" onClick=${close}><${Icon} name="X" size=${22}/></button></div>
    <div className="body">
      <div className="flex flex-wrap items-center gap-6"><${Thumb} item=${item}/><div className="grid gap-3 flex-1 basis-64 justify-items-start"><h1 className="!text-[clamp(32px,5vw,42px)]">${item.title}</h1>
        <p className="muted flex flex-wrap items-center gap-x-3 gap-y-1"><span className="flex items-center gap-2"><${Icon} name=${CM.types[item.type].icon} size=${16}/>${CM.types[item.type].label}</span>${item.authorOrChannel && html`<span>${item.authorOrChannel}</span>`}<span className="mono">Added ${D.short(item.createdAt)}</span></p>
        ${item.sourceUrl && html`<a className="font-semibold" href=${item.sourceUrl} target="_blank" rel="noreferrer">${item.type === 'youtube' ? 'Watch the video' : 'Open the source'}</a>`}<div className="flex flex-wrap gap-1.5">${item.tags.map(t => html`<span key=${t} className="tag">${t}</span>`)}</div></div></div>
      ${edit && !digesting && html`<${Details} item=${item} close=${() => setEdit(false)}/>`}
      <div className="card grid gap-4 p-5"><div className="flex flex-wrap items-baseline justify-between gap-2"><p><span className="serif text-[34px]">${item.masteryScore}%</span> <span className="font-semibold">${CM.schedule.level(item.masteryScore)}</span></p><p className="muted">Next review <span className="mono">${D.due(item.nextReviewDate).toLowerCase()}</span></p></div><div className="bar" role="meter" aria-label="Mastery" aria-valuenow=${item.masteryScore} aria-valuemin="0" aria-valuemax="100"><i style=${{ width: item.masteryScore + '%' }}></i></div>
        <div className="flex flex-wrap gap-2"><button className="btn main" disabled=${!CM.canQuiz(item)} onClick=${() => go.quiz('depth', [id])}><${Icon} name="Utensils"/>Test my depth</button>${ai.ready && html`<button className="btn" disabled=${b('questions') || !CM.canQuiz(item)} onClick=${() => CM.jobs.questions(id)}><${Busy} on=${b('questions')} icon="Sparkles">${b('questions') ? 'Writing questions' : 'Write new questions'}<//></button>`}</div>
        <p className="muted text-sm">${CM.canQuiz(item) ? item.questions.length ? `${item.questions.length} question${item.questions.length > 1 ? 's' : ''} ready.` : 'No written questions yet, so tests use the concepts, summary and notes.' : 'Add notes or a concept below to unlock tests.'}</p></div>
      <${Section} title="Summary" side=${html`<div className="flex flex-wrap gap-1">${ai.ready && !b('digest') && !/^Untitled /.test(item.title) && html`<button className="btn small" onClick=${() => full ? CM.jobs.digest(id) : CM.jobs.summarise(id)}><${Icon} name="Sparkles" size=${16}/>${!full ? 'Rewrite with ' + ai.name : 'Summarise with ' + ai.name}</button>`}${!b('digest') && html`<button className="btn small bare" onClick=${() => setSum(!sum)}><${Icon} name=${sum ? 'Check' : 'Pencil'} size=${16}/>${sum ? 'Done' : 'Edit'}</button>`}</div>`}>
        ${b('digest') && html`<p className="card flex items-center gap-3 p-4" role="status"><${Icon} name="LoaderCircle" className="spin"/><span>${ai.manual ? 'Filling in the details.' : `${ai.ready ? ai.name : 'Claude'} ${/^Untitled /.test(item.title) ? 'is looking up the link.' : ai.video && CM.shape.videoId(item.sourceUrl) ? 'is watching the video. This can take a minute or two.' : 'is reading up on this.'} You can close the panel and carry on.`}</span></p>`}
        ${sum ? html`<textarea id="summary" className="field" rows="14" aria-label="Summary, in Markdown" value=${item.summary} onChange=${e => S.patch(id, { summary: e.target.value })}></textarea>`
          : item.summary.trim() ? html`<${CM.Markdown} text=${item.summary}/>${item.summaryBy && html`<p className="muted text-sm">${madeBy(item)}</p>`}`
          : !b('digest') && html`<p className="muted">${CM.auto.can() && CM.missing(item) && item.tries < 3 ? 'Waiting its turn to be filled in.' : ai.ready ? `${ai.name} can write the summary, key concepts and quiz questions for you${ai.manual ? ', using your own Claude chat' : ''}.` : 'No summary yet.'}</p>`}
        ${ai.ready && !ai.video && item.type === 'youtube' && !b('digest') && html`<div><button className="btn small" onClick=${() => setScript('')}><${Icon} name="Captions" size=${16}/>Use the video's transcript</button><p className="muted text-sm mt-2">Claude cannot watch videos. With the transcript, the summary comes from what is really said.</p></div>`}<//>
      <${Section} title="My notes" side=${html`<div className="flex flex-wrap gap-1">${ai.ready && !b('digest') && item.notes.trim().length > 40 && html`<button className="btn small bare" onClick=${() => CM.jobs.digest(id, true)}><${Icon} name="Sparkles" size=${16}/>Make questions from my notes</button>`}${item.notes.trim() && html`<button className="btn small bare" onClick=${() => setNotes(!notes)}><${Icon} name=${notes ? 'Check' : 'Pencil'} size=${16}/>${notes ? 'Done' : 'Edit'}</button>`}</div>`}>
        ${notes || !item.notes.trim() ? html`<textarea id="notes" className="field" rows="6" aria-label="My notes" placeholder="What struck you, what you disagree with, where you could use it. Saves as you type." value=${item.notes} onFocus=${() => setNotes(true)} onChange=${e => S.patch(id, { notes: e.target.value })}></textarea>` : html`<div className="card p-5"><${CM.Markdown} text=${item.notes}/></div>`}<//>
      <${Section} title="Key concepts"><${Concepts} item=${item}/><//>
      <${Section} title="Go deeper" side=${ai.ready && html`<button className="btn small bare" disabled=${b('recommend')} onClick=${() => CM.jobs.recommend(id)}><${Busy} on=${b('recommend')} icon="Sparkles">${b('recommend') ? 'Looking' : 'Suggest more'}<//></button>`}>
        ${item.recommendations.length ? html`<ul className="rows">${item.recommendations.map((r, n) => { const has = st.items.some(i => i.title.toLowerCase() === r.title.toLowerCase()); return html`<li key=${n} className="flex flex-wrap items-center gap-x-4 gap-y-2"><div className="flex-1 basis-72"><p className="font-bold flex items-center gap-2"><${Icon} name=${CM.types[r.type].icon} size=${16}/>${r.url ? html`<a href=${r.url} target="_blank" rel="noreferrer" className="!text-ink underline decoration-line">${r.title}</a>` : r.title}</p><p className="muted">${r.reason}</p></div><button className="btn small" disabled=${has} onClick=${() => { const it = S.put({ title: r.title, type: r.type, sourceUrl: r.url, tags: item.tags.slice(0, 2), nextReviewDate: D.add(D.today(), CM.schedule.FIRST), intervalDays: CM.schedule.FIRST }); if (CM.auto.can()) CM.auto.kick(); else CM.jobs.details(it.id); S.toast(`"${r.title}" is in your Pantry`, { action: 'Open', run: () => go.open(it.id) }); }}><${Icon} name=${has ? 'Check' : 'Plus'} size=${16}/>${has ? 'In your Pantry' : 'Add to Pantry'}</button></li>`; })}</ul>` : html`<p className="muted">No suggestions yet.</p>`}<//>
      ${kin.length > 0 && html`<${Section} title="Connects to"><ul className="grid gap-3 sm:grid-cols-2">${kin.map(({ i, t }) => html`<li key=${i.id}><button className="card flex items-center gap-3 p-3 w-full hover:border-muted" onClick=${() => go.open(i.id)}><${Plate} dish=${i.dish} score=${i.masteryScore} size=${48}/><span className="grid"><span className="font-semibold leading-snug">${i.title}</span><span className="mono muted">${t.join(', ')}</span></span></button></li>`)}</ul><//>`}
      <${Section} title="Major updates" side=${html`<${CheckUpdates} ids=${[id]} small/>`}>${item.updates.length ? html`<ul className="news">${[...item.updates].sort((x, y) => y.date.localeCompare(x.date)).map(u => html`<${UpdateRow} key=${u.id} item=${item} u=${u} go=${go} inTopic/>`)}</ul>` : html`<p className="muted">${item.checkedAt ? `Nothing major found as of ${D.short(item.checkedAt)}.` : 'Not checked yet.'}</p>`}<//>
      <${Section} title="Evaluation history">${hist.length ? html`${weak.length > 0 && html`<p>Weak spots lately: ${weak.map(w => html`<span key=${w} className="pill due mr-2 inline-block mb-1">${w}</span>`)}</p>`}<ul className="grid gap-3">${[...hist].reverse().slice(0, 12).map((e, n) => html`<li key=${n} className="grid grid-cols-[104px_minmax(0,1fr)_48px] items-center gap-3"><span className="mono muted">${D.short(e.date)}</span><span className="bar" title=${e.weak.join(', ')}><i style=${{ width: e.score + '%' }}></i></span><span className="mono text-right">${e.score}%</span></li>`)}</ul>` : html`<p className="muted">No tests taken yet.</p>`}<//>
    </div><//>
  ${script != null && html`<${CM.Modal} label="Use the transcript" close=${() => setScript(null)}><form className="grid gap-4 p-6" onSubmit=${e => { e.preventDefault(); const t = script.trim(); setScript(null); CM.jobs.digest(id, false, t); }}><h2>Use the video's transcript</h2><p>On YouTube, open the description under the video and press Show transcript. Select all of it, copy it, and paste it here.</p><textarea id="transcript" data-first className="field" rows="9" aria-label="Transcript" value=${script} onChange=${e => setScript(e.target.value)}></textarea>${script.length > 90000 && html`<p className="muted">This is long, so only about the first ${Math.round(9e6 / script.length)}% will be used.</p>`}<div className="flex flex-wrap justify-end gap-2"><button type="button" className="btn" onClick=${() => setScript(null)}>Cancel</button><button className="btn main" disabled=${script.trim().length < 100}>Summarise it</button></div></form><//>`}
  ${confirm && html`<${CM.Confirm} title="Delete this topic?" text=${`"${item.title}" and its notes, questions and history will be removed. You can undo this for a few seconds.`} action="Delete topic" run=${() => { S.remove(id); close(); }} close=${() => setConfirm(false)}/>`}</div>`;
};

CM.Studio = ({ go }) => {
  const { items, prefs, busy } = CM.useStore(), ai = CM.useAI(), ready = items.filter(CM.canQuiz), [id, setId] = useState('');
  const due = items.filter(CM.schedule.isDue), cur = S.get(id) || [...ready].sort((a, b) => a.masteryScore - b.masteryScore)[0];
  const coming = [...items].sort((a, b) => a.nextReviewDate.localeCompare(b.nextReviewDate));
  return html`<div className="grid gap-9"><h1>The Taste Test</h1>
    <section className="setting cloth !pr-[22px] flex flex-wrap items-center gap-6"><div className="flex -space-x-7">${(due.length ? due : items).slice(0, 4).map(i => html`<${Plate} key=${i.id} dish=${i.dish} score=${i.masteryScore} size=${104}/>`)}</div><div className="grid gap-1 flex-1 basis-56"><h2 className="!text-[32px]">${due.length ? `${due.length} topic${due.length > 1 ? 's' : ''} due today` : 'No reviews due today'}</h2><p>${due.length ? 'Three questions each, then you rate how well it stuck.' : 'Test your depth on anything below, or come back when a review is due.'}</p></div>${due.length > 0 && html`<button className="btn text-ink" onClick=${() => go.quiz('review', due.map(i => i.id))}>Start reviews</button>`}</section>
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="card grid gap-4 p-6 content-start"><h2>Test your depth</h2><p className="muted">Five questions on one topic that ask you to apply and connect ideas, not recite them.</p>
        ${cur ? html`<label className="lab">Topic<select id="studio-topic" className="field !w-full !min-h-[46px] !text-base" value=${cur.id} onChange=${e => setId(e.target.value)}>${ready.map(i => html`<option key=${i.id} value=${i.id}>${i.title} (${i.masteryScore}%)</option>`)}</select></label><div className="flex flex-wrap gap-2"><button className="btn main" onClick=${() => go.quiz('depth', [cur.id])}>Start test</button>${ai.ready && html`<button className="btn" disabled=${!!busy[cur.id + 'questions']} onClick=${async () => { if (await CM.jobs.questions(cur.id)) go.quiz('depth', [cur.id]); }}><${Busy} on=${!!busy[cur.id + 'questions']} icon="Sparkles">${busy[cur.id + 'questions'] ? 'Writing questions' : 'Start with new questions'}<//></button>`}</div>` : html`<p>Add notes to a topic to unlock tests.</p>`}</section>
      <section className="card grid gap-4 p-6 content-start"><h2>Weekly mixed tasting</h2><p className="muted">Five questions pulled from different subjects. Switching between them makes recall harder now and stronger later.</p><div><button className="btn" disabled=${!ready.length} onClick=${() => go.quiz('mixed', ready.map(i => i.id))}><${Icon} name="Shuffle"/>Start tasting</button></div>${prefs.lastMixed && html`<p className="muted">Last one: <span className="mono">${D.short(prefs.lastMixed)}</span></p>`}</section></div>
    <section className="grid gap-4"><div className="flex flex-wrap items-baseline justify-between gap-2"><h2>Review schedule</h2><button className="btn small bare" onClick=${() => go.view('preferences')}>${prefs.scheduler === 'ladder' ? 'Fixed steps: ' + prefs.ladder.join(', ') + ' days' : 'Adaptive spacing (SM-2)'}</button></div>
      <ul className="card px-5">${coming.map(i => html`<li key=${i.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 border-t border-line first:border-t-0"><${Plate} dish=${i.dish} score=${i.masteryScore} size=${44}/><button className="font-semibold flex-1 basis-44 hover:underline underline-offset-3" onClick=${() => go.open(i.id)}>${i.title}</button><span className="mono muted">${i.intervalDays}-day gap</span><${Due} item=${i}/></li>`)}${!items.length && html`<li className="py-4 muted">Topics appear here once you add them.</li>`}</ul></section></div>`;
};

const Password = () => {
  const [v, setV] = useState({ a: '', b: '', c: '' }), [err, setErr] = useState(''), [busy, setBusy] = useState(false), up = k => e => { setV({ ...v, [k]: e.target.value }); setErr(''); };
  const go = async e => {
    e.preventDefault(); if (v.b.length < 8) return setErr('Use at least 8 characters.'); if (v.b !== v.c) return setErr('The two new passwords do not match.');
    setBusy(true); const r = await S.changePassword(v.a, v.b); setBusy(false);
    if (r === 'ok') { setV({ a: '', b: '', c: '' }); S.toast('Password changed'); } else setErr(r === 'wrong' ? 'The current password is not right.' : 'Could not save the new password. The old one still works.');
  };
  return html`<form className="grid gap-4 max-w-md" onSubmit=${go}><label className="lab">Current password<input id="pw-old" type="password" autoComplete="current-password" className="field" required value=${v.a} onChange=${up('a')}/></label><label className="lab">New password<input id="pw-new" type="password" autoComplete="new-password" className="field" required value=${v.b} onChange=${up('b')}/></label><label className="lab">New password again<input id="pw-again" type="password" autoComplete="new-password" className="field" required value=${v.c} onChange=${up('c')}/></label>${err && html`<p role="alert" className="text-(--terra-ink) font-semibold">${err}</p>`}<div><button className="btn" disabled=${busy}>${busy ? 'Changing' : 'Change password'}</button></div></form>`;
};
const Backup = () => {
  const { items } = CM.useStore(), [dl, setDl] = useState(null), [pending, setPending] = useState(null), [sure, setSure] = useState(false), file = useRef();
  useEffect(() => { let on = true; window.claude?.use?.('downloads').then(d => on && setDl(() => d)).catch(() => {}); return () => { on = false; }; }, []);
  const local = !window.claude?.use, json = () => JSON.stringify({ app: 'curiosity-mukbang', version: 1, exportedAt: new Date().toISOString(), items }, null, 2);
  const md = () => items.map(i => `# ${i.title}\n\n${CM.types[i.type].label}${i.authorOrChannel ? ' by ' + i.authorOrChannel : ''}${i.sourceUrl ? '\n' + i.sourceUrl : ''}\nTags: ${i.tags.join(', ') || 'none'}\nMastery: ${i.masteryScore}%\n\n${i.summary}${i.notes.trim() ? '\n\n## My notes\n\n' + i.notes.trim() : ''}\n\n## Key concepts\n\n${i.keyConcepts.map(k => `- **${k.term}**: ${k.gist}`).join('\n')}`).join('\n\n---\n\n');
  const save = async (name, data) => {
    try {
      if (dl) await dl.save({ filename: name, data });
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data])); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
      S.toast('Export ready');
    } catch (e) { if (e?.code !== 'declined') S.toast('This view cannot save files. Use Copy backup instead.', { tone: 'bad' }); }
  };
  const read = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { const d = JSON.parse(await f.text()), list = Array.isArray(d) ? d : d.items; if (!Array.isArray(list) || !list.length || !list.every(i => i && typeof i.title === 'string')) throw 0; setPending(list); }
    catch { S.toast('That file is not a Curiosity Mukbang backup. Choose the .json file you exported.', { tone: 'bad', ms: 7000 }); }
  };
  const bring = async replace => { const n = await S.importItems(pending, replace); setPending(null); S.toast(`${n} topic${n > 1 ? 's' : ''} imported`); };
  return html`<div className="grid gap-4"><p className="muted">A backup holds every topic, note, question and score. It is not encrypted, so keep it somewhere safe.</p><div className="flex flex-wrap gap-2">
    ${(dl || local) && html`<button className="btn" disabled=${!items.length} onClick=${() => save(`curiosity-mukbang-${D.today()}.json`, json())}><${Icon} name="Download"/>Export backup</button><button className="btn" disabled=${!items.length} onClick=${() => save(`curiosity-mukbang-notes-${D.today()}.md`, md())}>Export notes as Markdown</button>`}
    <button className="btn" disabled=${!items.length} onClick=${() => navigator.clipboard.writeText(json()).then(() => S.toast('Backup copied. Paste it into a .json file.'), () => S.toast('Copying was blocked by the browser.', { tone: 'bad' }))}><${Icon} name="Copy"/>Copy backup</button><button className="btn" onClick=${() => file.current.click()}><${Icon} name="Upload"/>Import backup</button><input ref=${file} type="file" id="import-file" accept=".json,application/json" className="hidden" onChange=${read}/></div>
    ${pending && html`<div className="card grid gap-3 p-5"><p className="font-bold">${pending.length} topic${pending.length > 1 ? 's' : ''} in this file</p><p className="muted">Merge keeps your other topics. If the same topic is in both, the file wins.</p><div className="flex flex-wrap gap-2"><button className="btn main" onClick=${() => bring(false)}>Merge</button><button className="btn danger" onClick=${() => setSure(true)}>Replace everything</button><button className="btn bare" onClick=${() => setPending(null)}>Cancel</button></div></div>`}
    ${sure && html`<${CM.Confirm} title="Replace everything?" text=${`Your ${items.length} current topics will be deleted and replaced with the ${pending.length} in this file. This cannot be undone.`} action="Replace everything" run=${() => bring(true)} close=${() => setSure(false)}/>`}</div>`;
};
const AutoSwitch = () => { const { prefs } = CM.useStore(), ai = CM.useAI(); return !ai.manual && html`<label className="flex items-start gap-3"><input id="auto-fill" type="checkbox" className="size-5 mt-0.5 accent-[var(--terra)]" checked=${prefs.autoFill !== false} onChange=${e => { S.savePrefs({ autoFill: e.target.checked }); setTimeout(CM.auto.kick); }}/><span><span className="font-semibold">Fill in everything automatically</span><br/><span className="muted">Writes the summary, key concepts, next steps and questions for anything that lacks them, and looks for major updates once a week.</span></span></label>`; };
const AiHelp = () => {
  const ai = CM.useAI(), [v, setV] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  if (CM.ai.inClaude) return html`<p>${ai.ready ? `Claude can summarise topics, write questions and grade answers here${ai.search ? ', and search the web for updates' : ', but web search is not available in this view'}.` : 'Claude is not connected in this view. Everything else works: write your own notes and concepts, and grade yourself.'}</p><p className="muted">It runs while this page is open and uses your own Claude usage. Web searches use a topic's title, author and link, never your notes. Notes are sent to Claude only when it writes questions.</p>`;
  const save = async e => {
    e.preventDefault(); const k = v.trim(); if (!k) return; setBusy(true); setErr('');
    try { await CM.ai.testKey(k); await S.setAiKey(k); setV(''); S.toast('Gemini connected'); }
    catch (x) { setErr(x?.code === 'bad_key' ? 'Google did not accept that key. Copy it again and check nothing is missing.' : x?.code === 'rate_limited' ? 'That key has hit its limit for now. Try again later.' : 'The key could not be checked. Check your connection and try again.'); }
    setBusy(false);
  };
  return !ai.manual ? html`<p className="flex items-center gap-2 font-semibold"><${Icon} name="Check" className="text-sage"/>Gemini is connected</p><p className="muted">It watches YouTube videos to summarise them, writes concepts and questions and grades answers. Finding updates needs web search, which Google leaves out of its free tier. It runs while this page is open.</p><p className="muted">Topic details go to Google, and so do your notes when it writes questions. Your use counts against your own Google account.</p><div><button className="btn" onClick=${() => S.setAiKey('').then(() => S.toast('Gemini disconnected'), () => S.toast('Could not remove the key. Try again.', { tone: 'bad' }))}>Disconnect Gemini</button></div>`
    : html`${CM.ai.spent && html`<div className="card grid gap-3 p-5 justify-items-start"><p>Gemini's free limit is used up for now. Your key is still saved, and your Claude chat is covering for it.</p><button className="btn" onClick=${CM.ai.resume}>Try Gemini again</button></div>`}<p className="flex items-center gap-2 font-semibold"><${Icon} name="Check" className="text-sage"/>Using your own Claude chat, no key needed</p><p>Press any Claude button, and the app copies the request and opens Claude. Copy Claude's reply, paste it back, and everything fills in. It works with a free Claude account, and with other AI chats too.</p><p className="muted">YouTube titles and Wikipedia summaries fill in by themselves. For those, the link or title goes to YouTube or Wikipedia.</p>
      <details><summary className="cursor-pointer font-semibold py-2">Skip the copying with a Gemini key</summary><div className="grid gap-4 pt-3"><p>A key from Google AI Studio lets Gemini do most of these jobs automatically. It has a free tier with limits.</p>
      <form className="grid gap-3 max-w-md" onSubmit=${save}><label className="lab">Gemini API key<input id="ai-key" type="password" autoComplete="off" spellCheck="false" className="field" value=${v} onChange=${e => { setV(e.target.value); setErr(''); }}/></label>${err && html`<p role="alert" className="text-(--terra-ink) font-semibold">${err}</p>`}<div className="flex flex-wrap items-center gap-4"><button className="btn main" disabled=${busy || !v.trim()}>${busy ? 'Checking' : 'Connect Gemini'}</button><a className="font-semibold" href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Get a key from Google</a></div></form>
      <p className="muted">Your key is encrypted with your password, kept in this browser and sent only to Google. It is not in backups. On Google's free tier, Google may use what you send to improve its products.</p></div></details>`;
};
CM.Settings = () => {
  const { items, prefs, kind, damaged } = CM.useStore(), [steps, setSteps] = useState(prefs.ladder.join(', ')), n = items.filter(i => i.sample).length;
  const parsed = steps.split(/[\s,]+/).filter(Boolean).map(Number), ok = parsed.length > 1 && parsed.length <= 12 && parsed.every((x, i) => Number.isInteger(x) && x > (i ? parsed[i - 1] : 0) && x <= 3650);
  const Row = ({ title, children }) => html`<section className="grid gap-4 border-t border-line pt-7 md:grid-cols-[220px_minmax(0,1fr)]"><h2>${title}</h2><div className="grid gap-4">${children}</div></section>`;
  return html`<div className="grid gap-8"><h1>Settings</h1>
    ${Row({ title: 'Review spacing', children: html`<div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Review spacing">${[['sm2', 'Adaptive (SM-2)', 'Gaps grow with each success and shrink when you slip.'], ['ladder', 'Fixed steps', 'Move up one step for Good, two for Easy.']].map(([k, t, d]) => html`<button key=${k} role="radio" aria-checked=${prefs.scheduler === k} className=${'card p-4 grid gap-1 content-start ' + (prefs.scheduler === k ? '!border-terra' : '')} onClick=${() => S.savePrefs({ scheduler: k })}><span className="font-bold flex items-center justify-between">${t}${prefs.scheduler === k && html`<${Icon} name="Check"/>`}</span><span className="muted">${d}</span></button>`)}</div>
      ${prefs.scheduler === 'ladder' && html`<form className="grid gap-2 max-w-md" onSubmit=${e => { e.preventDefault(); if (ok) { S.savePrefs({ ladder: parsed }); S.toast('Steps saved'); } }}><label className="lab">Days between reviews<input id="ladder" className="field mono" value=${steps} onChange=${e => setSteps(e.target.value)}/></label>${!ok && html`<p className="text-(--terra-ink)">Use at least two whole numbers that go up, such as 7, 14, 30.</p>`}<div><button className="btn" disabled=${!ok}>Save steps</button></div></form>`}` })}
    ${Row({ title: 'Password', children: html`<p className="muted">Your topics are encrypted with this password. Nobody can recover it for you, so if you forget it, only an exported backup can bring your library back.</p><${Password}/>` })}
    ${Row({ title: 'Export and import', children: html`<${Backup}/>` })}
    ${Row({ title: 'AI help', children: html`<div id="ai-help" className="grid gap-4 scroll-mt-20"><${AiHelp}/><${AutoSwitch}/></div>` })}
    ${Row({ title: 'Your data', children: html`<p className="muted">${kind === 'claude' ? 'Saved privately to your Claude account, so it follows you to other devices.' : 'Saved in this browser only. Clearing site data removes it, so export a backup now and then.'}</p>${damaged > 0 && html`<p role="alert">${damaged} saved topic${damaged > 1 ? 's' : ''} could not be opened and ${damaged > 1 ? 'are' : 'is'} hidden.</p>`}${n > 0 && html`<div><button className="btn" onClick=${() => { const old = items.filter(i => i.sample); old.forEach(i => S.remove(i.id, true)); S.toast(`Removed ${n} sample topics`, { action: 'Undo', run: () => old.forEach(i => S.put(i)) }); }}>Remove ${n} sample topic${n > 1 ? 's' : ''}</button></div>`}` })}</div>`;
};
}
