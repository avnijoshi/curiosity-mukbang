// The Taste Test session: questions, grading, mastery and rescheduling.
{
const { useState, useEffect, useRef, useMemo } = React, html = CM.html;

const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// With no written questions yet, build plain recall ones from the key concepts.
const fromConcepts = item => {
  const c = item.keyConcepts.filter(k => k.gist);
  if (!c.length) return (item.summary + item.notes).trim() ? [{ id: 'recall', type: 'short', concept: item.title, prompt: `Without looking at your notes, write down the main points of "${item.title}".`, answer: 'Compare with your notes on this topic.', points: ['The central idea', 'At least two supporting points', 'Why it matters or where it applies'] }] : [];
  return c.slice(0, 5).map((k, i) => {
    if (i % 2 === 0 && c.length >= 4) { const o = shuffle([k, ...shuffle(c.filter(x => x !== k)).slice(0, 3)]); return { id: 'c' + i, type: 'mcq', concept: k.term, prompt: `Which description fits "${k.term}"?`, options: o.map(x => x.gist), answer: o.indexOf(k), why: k.gist }; }
    return { id: 'c' + i, type: 'short', concept: k.term, prompt: `Explain "${k.term}" in your own words, and give an example.`, answer: k.gist, points: ['Captures the core meaning', 'Gives a fitting example'] };
  });
};
const pick = (item, n) => { // least-asked first, then alternate choice and open questions
  const bank = shuffle(item.questions.length ? item.questions : fromConcepts(item)).sort((a, b) => (a.asked || 0) - (b.asked || 0));
  const m = bank.filter(q => q.type === 'mcq'), o = bank.filter(q => q.type !== 'mcq'), out = [];
  while (out.length < n && (m.length || o.length)) { if (m.length) out.push(m.shift()); if (out.length < n && o.length) out.push(o.shift()); }
  return out.map(q => ({ ...q, itemId: item.id }));
};
CM.canQuiz = i => i.questions.length > 0 || i.keyConcepts.some(k => k.gist) || !!(i.summary + i.notes).trim();

const buildRounds = ({ mode, ids }) => {
  const items = ids.map(CM.store.get).filter(i => i && CM.canQuiz(i));
  if (mode === 'mixed') {
    const pools = shuffle(items).map(i => pick(i, 5)), qs = [];
    while (qs.length < 5 && pools.some(p => p.length)) for (const p of pools) if (p.length && qs.length < 5) qs.push(p.shift());
    return qs.length ? [{ mixed: true, qs }] : [];
  }
  return items.map(i => ({ id: i.id, qs: pick(i, mode === 'depth' ? 5 : 3) })).filter(r => r.qs.length);
};

const Question = ({ q, item, done, last }) => {
  const [text, setText] = useState(''), [choice, setChoice] = useState(null), [shown, setShown] = useState(false), [hits, setHits] = useState([]), [graded, setGraded] = useState(null), [busy, setBusy] = useState(false);
  const ai = CM.useAI(), next = useRef(), open = q.type !== 'mcq';
  const result = open ? graded || (shown ? { score: q.points.length ? Math.round(100 * hits.length / q.points.length) : 0 } : null) : choice != null ? { score: choice === q.answer ? 100 : 0 } : null;
  useEffect(() => { if (choice != null || graded) next.current?.focus(); }, [choice, graded]);
  useEffect(() => {
    const key = e => { if (!open && choice == null && !e.metaKey && !e.ctrlKey && /^[1-9]$/.test(e.key) && q.options[e.key - 1]) setChoice(e.key - 1); };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  }, [choice]);
  const check = async () => {
    setBusy(true);
    try { setGraded(await CM.ai.grade(q, text, item)); } catch (e) { if (e?.code === 'cancelled') return setBusy(false); if (e?.code === 'rate_limited' && ai.name === 'Gemini') { CM.ai.setAside(); CM.store.toast(CM.ai.explain(e), { ms: 9000 }); return setBusy(false); } CM.store.toast(CM.ai.explain(e) + ' You can grade this one yourself.', { tone: 'bad', ms: 7000 }); setShown(true); }
    setBusy(false);
  };
  return html`<div className="grid gap-6">
    <div className="grid gap-3"><p className="muted text-sm font-semibold">${q.type === 'eli5' ? "Explain it like I'm five" : q.type === 'short' ? 'Short answer' : 'Pick one'}${q.fromMixed ? ', on ' + item.title : ''}</p><h2 className="!text-[clamp(26px,4vw,34px)] !leading-tight" tabIndex="-1" data-first>${q.prompt}</h2></div>
    ${!open && html`<div className="grid gap-2">${q.options.map((o, i) => html`<button key=${i} disabled=${choice != null} onClick=${() => setChoice(i)} className=${'opt ' + (choice != null && i === q.answer ? 'right' : choice === i ? 'wrong' : '')}><kbd>${i + 1}</kbd><span className="flex-1">${o}</span>${choice != null && i === q.answer ? html`<${CM.Icon} name="Check"/>` : choice === i ? html`<${CM.Icon} name="X"/>` : null}</button>`)}</div>
      ${choice != null && html`<div role="status" className="grid gap-1"><p className="font-bold">${choice === q.answer ? 'Correct' : 'Not this time'}</p><p>${q.why}</p></div>`}`}
    ${open && html`<label className="lab"><span>Your answer</span><textarea id="quiz-answer" className="field" rows="6" maxLength="4000" value=${text} readOnly=${!!result} onChange=${e => setText(e.target.value)}></textarea></label>
      ${!result && html`<div className="flex flex-wrap gap-2">${ai.ready && html`<button className=${'btn ' + (ai.manual ? '' : 'main')} disabled=${busy || text.trim().length < 3} onClick=${check}><${CM.Busy} on=${busy} icon="Sparkles">${busy ? 'Reading your answer' : 'Check with ' + ai.name}<//></button>`}<button className=${'btn ' + (ai.ready && !ai.manual ? '' : 'main')} disabled=${busy} onClick=${() => setShown(true)}>${text.trim() ? 'Grade it myself' : 'Show the answer'}</button></div>`}
      ${graded && html`<div role="status" className="card grid gap-2 p-5"><p className="mono">${graded.score}%</p><p>${graded.feedback}</p></div>`}
      ${result && html`<div className="card grid gap-3 p-5"><div><p className="font-bold">A strong answer</p><p>${q.answer}</p></div>
        ${shown && !graded && html`<fieldset className="grid gap-1 border-0 p-0 m-0"><legend className="font-bold mb-1">Tick what your answer covered</legend>${q.points.map((p, i) => html`<label key=${i} className="flex items-center gap-3 min-h-11"><input type="checkbox" className="size-5 accent-[var(--sage)]" checked=${hits.includes(i)} onChange=${() => setHits(x => x.includes(i) ? x.filter(n => n !== i) : [...x, i])}/><span>${p}</span></label>`)}</fieldset>`}</div>`}`}
    ${result && html`<div><button ref=${next} className="btn main" onClick=${() => done(result.score)}>${last ? 'See results' : 'Next question'}</button></div>`}
  </div>`;
};

const Results = ({ round, scores, before, mode, more, next, close }) => {
  const st = CM.useStore(), score = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  const weak = [...new Set(round.qs.filter((q, i) => scores[i] < 70).map(q => q.concept || 'This question'))];
  const item = !round.mixed && CM.store.get(round.id), tip = score < 40 ? 'forgot' : score < 65 ? 'hard' : score < 92 ? 'good' : 'easy';
  const rate = r => { const n = CM.schedule.next(CM.store.get(round.id), r, st.prefs); CM.store.patch(round.id, n); CM.store.toast(`Next review ${CM.date.due(n.nextReviewDate).toLowerCase()}`); next(); };
  useEffect(() => {
    if (round.mixed) return;
    const key = e => { const r = CM.schedule.ratings[e.key - 1]; if (r && !e.metaKey && !e.ctrlKey) rate(r); };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  }, []);
  if (!round.mixed && !item) return html`<button className="btn main" onClick=${next}>Continue</button>`;
  return html`<div className="grid gap-8">
    ${round.mixed ? html`<div className="grid gap-4"><h1 tabIndex="-1" data-first>You scored ${score}% across the table</h1><ul className="rows">${Object.entries(before).map(([id, was]) => { const i = CM.store.get(id); return i && html`<li key=${id} className="flex items-center gap-4"><${CM.Plate} dish=${i.dish} score=${i.masteryScore} size=${54}/><span className="flex-1 font-semibold">${i.title}</span><span className="mono">${was}% to ${i.masteryScore}%</span></li>`; })}</ul></div>`
      : html`<div className="flex flex-wrap items-center gap-6"><${CM.Plate} dish=${item.dish} score=${item.masteryScore} size=${132}/><div className="grid gap-2 flex-1 basis-64"><h1 className="!text-[40px]" tabIndex="-1" data-first>You scored ${score}%</h1><p>Mastery of ${item.title} went from <span className="mono">${before[round.id]}%</span> to <span className="mono">${item.masteryScore}%</span>. That counts as ${CM.schedule.level(item.masteryScore).toLowerCase()}.</p></div></div>`}
    <div className="grid gap-3"><h2>${weak.length ? 'Go back to these' : 'Nothing to go back to'}</h2>${weak.length ? html`<ul className="flex flex-wrap gap-2">${weak.map(w => html`<li key=${w} className="pill due">${w}</li>`)}</ul>` : html`<p className="muted">Every answer held up. Pick a longer gap and see if it lasts.</p>`}</div>
    ${round.mixed ? html`<div className="grid gap-3"><p className="muted">A mixed tasting nudges mastery but leaves your review dates alone.</p><div><button className="btn main" onClick=${close}>Done</button></div></div>`
      : html`<div className="grid gap-3"><h2>How well did you remember it?</h2><div className="rate">${CM.schedule.ratings.map((r, i) => html`<button key=${r} className=${r === tip ? 'tip' : ''} onClick=${() => rate(r)}><span>${r[0].toUpperCase() + r.slice(1)}</span><small>${CM.schedule.next(item, r, st.prefs).intervalDays}d</small></button>`)}</div><p className="muted">Green marks what your score suggests. Your choice sets the next date${more ? ', then the next topic starts' : ''}.</p></div>`}
  </div>`;
};

CM.Quiz = ({ session, close }) => {
  const [rounds] = useState(() => buildRounds(session)), [r, setR] = useState(0), [scores, setScores] = useState([]), [before, setBefore] = useState({}), [leaving, setLeaving] = useState(false);
  const round = rounds[r], finished = round && scores.length === round.qs.length;
  const leave = () => scores.length && !finished ? setLeaving(true) : close();
  const ref = CM.useDialog(leave);
  useEffect(() => { ref.current?.querySelector('[data-first]')?.focus({ preventScroll: true }); if (ref.current) ref.current.scrollTop = 0; }, [r, scores.length]);
  const answer = score => {
    const all = [...scores, score];
    if (all.length === round.qs.length) { // save the result once, when the last answer lands
      const was = {}, by = {};
      round.qs.forEach((q, i) => (by[q.itemId] ||= []).push({ q, s: all[i] }));
      for (const [id, list] of Object.entries(by)) {
        const it = CM.store.get(id); if (!it) continue;
        was[id] = it.masteryScore;
        const avg = Math.round(list.reduce((a, b) => a + b.s, 0) / list.length), asked = new Set(list.map(l => l.q.id));
        CM.store.patch(id, { masteryScore: CM.schedule.mastery(it, avg, round.mixed ? 0.2 : 0.5), questions: it.questions.map(q => asked.has(q.id) ? { ...q, asked: q.asked + 1 } : q),
          evaluationHistory: [...it.evaluationHistory, { date: CM.date.today(), score: avg, mode: session.mode, count: list.length, weak: [...new Set(list.filter(l => l.s < 70).map(l => l.q.concept).filter(Boolean))] }] });
      }
      if (round.mixed) CM.store.savePrefs({ lastMixed: CM.date.today() });
      setBefore(was);
    }
    setScores(all);
  };
  const next = () => { if (r + 1 < rounds.length) { setR(r + 1); setScores([]); } else close(); };
  const q = round && !finished && round.qs[scores.length], item = q && CM.store.get(q.itemId);
  return html`<div className="quiz" role="dialog" aria-modal="true" aria-label="Taste test" ref=${ref} tabIndex="-1"><div className="in">
    <div className="flex items-center gap-4"><div className="steps" aria-label=${round ? `Question ${Math.min(scores.length + 1, round.qs.length)} of ${round.qs.length}` : ''} role="img">${round?.qs.map((_, i) => html`<i key=${i} className=${i < scores.length ? (scores[i] >= 70 ? 'ok' : scores[i] >= 40 ? 'part' : 'no') : i === scores.length ? 'cur' : ''}></i>`)}</div>${rounds.length > 1 && html`<span className="mono muted">Topic ${r + 1} of ${rounds.length}</span>`}<button className="icon" aria-label="Close taste test" onClick=${leave}><${CM.Icon} name="X" size=${22}/></button></div>
    ${!round && html`<div className="grid gap-4"><h1>Nothing to ask yet</h1><p>Add notes or key concepts to a topic first, then come back.</p><div><button className="btn main" onClick=${close}>Close</button></div></div>`}
    ${q && item && html`${!round.mixed && html`<div className="flex items-center gap-3"><${CM.Plate} dish=${item.dish} score=${item.masteryScore} size=${44}/><span className="font-semibold">${item.title}</span></div>`}<${Question} key=${r + '-' + scores.length} q=${{ ...q, fromMixed: round.mixed }} item=${item} last=${scores.length + 1 === round.qs.length} done=${answer}/>`}
    ${q && !item && html`<p>This topic was deleted. <button className="underline" onClick=${close}>Close</button></p>`}
    ${finished && html`<${Results} key=${'r' + r} round=${round} scores=${scores} before=${before} mode=${session.mode} more=${r + 1 < rounds.length} next=${next} close=${close}/>`}
  </div>${leaving && html`<${CM.Confirm} title="Leave this taste test?" text="Answers from this unfinished round will not count." action="Leave" run=${close} close=${() => setLeaving(false)}/>`}</div>`;
};
}
