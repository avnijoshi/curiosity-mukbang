// Dates, spaced repetition and topic shape. Pure functions, no DOM.
window.CM = window.CM || {};
CM.date = {
  str: d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'),
  today: () => CM.date.str(new Date()),
  parse: s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); },
  add: (s, n) => { const d = CM.date.parse(s); d.setDate(d.getDate() + n); return CM.date.str(d); },
  diff: (a, b) => Math.round((CM.date.parse(a) - CM.date.parse(b)) / 864e5),
  short: s => CM.date.parse(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
  due: s => { const n = CM.date.diff(s, CM.date.today()); return n < 0 ? (-n === 1 ? '1 day late' : -n + ' days late') : n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : 'In ' + n + ' days'; }
};

CM.schedule = {
  ratings: ['forgot', 'hard', 'good', 'easy'],
  FIRST: 7, // days before anything new, or forgotten, comes back
  defaults: { scheduler: 'sm2', ladder: [7, 14, 30, 60, 120] },
  // Returns the fields that change after a review. Used for the button previews too.
  next(item, rating, prefs) {
    const p = { ...CM.schedule.defaults, ...prefs };
    let { reps = 0, ease = 2.5, step = 0, intervalDays = 0 } = item, days;
    if (p.scheduler === 'ladder') {
      const L = p.ladder, last = L.length - 1, seen = reps > 0;
      step = rating === 'forgot' ? 0 : rating === 'hard' ? step : rating === 'good' ? (seen ? step + 1 : 0) : (seen ? step + 2 : 1);
      step = Math.max(0, Math.min(last, step));
      days = L[step];
      reps = rating === 'forgot' ? 0 : reps + 1;
    } else {
      // SM-2: quality 1, 3, 4, 5. A lapse restarts the interval but keeps a reduced ease.
      const q = { forgot: 1, hard: 3, good: 4, easy: 5 }[rating];
      ease = Math.max(1.3, ease + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
      if (rating === 'forgot') { reps = 0; days = CM.schedule.FIRST; }
      else {
        const i = Math.max(1, intervalDays);
        if (reps === 0) days = { hard: 7, good: 14, easy: 21 }[rating];
        else if (reps === 1) days = { hard: 14, good: 30, easy: 45 }[rating];
        else days = { hard: Math.max(i + 1, Math.round(i * 1.2)), good: Math.max(i + 2, Math.round(i * ease)), easy: Math.max(i + 3, Math.round(i * ease * 1.3)) }[rating];
        days = Math.max(CM.schedule.FIRST, Math.min(days, 730));
        reps++;
      }
    }
    return { reps, ease: +ease.toFixed(2), step, intervalDays: days, nextReviewDate: CM.date.add(CM.date.today(), days), lastReviewedDate: CM.date.today() };
  },
  // First test sets the score; later ones move it part of the way.
  mastery: (item, score, weight = 0.5) => Math.round(item.evaluationHistory.length ? item.masteryScore + (score - item.masteryScore) * weight : score),
  level: n => n >= 80 ? 'Mastered' : n >= 50 ? 'Grasped' : 'Skimmed',
  isDue: item => item.nextReviewDate <= CM.date.today()
};

// Every topic passes through here, whether typed, imported or written by an AI provider.
CM.shape = (() => {
  const str = (v, max = 500) => typeof v === 'string' ? v.trim().slice(0, max) : typeof v === 'number' ? String(v) : '';
  const arr = v => Array.isArray(v) ? v : [];
  const num = (v, lo, hi, d) => Number.isFinite(+v) && v !== null && v !== '' ? Math.min(hi, Math.max(lo, +v)) : d;
  const url = v => { try { const u = new URL(str(v, 2000)); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch { return ''; } };
  const day = (v, d) => { const s = str(v, 10); return /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(CM.date.parse(s)) && CM.date.str(CM.date.parse(s)) === s ? s : d; };
  const id = () => crypto.randomUUID();
  const type = v => ['youtube', 'book', 'concept', 'article'].includes(v) ? v : v === 'video' ? 'youtube' : v === 'paper' ? 'article' : 'concept';
  const tag = v => str(v, 40).toLowerCase().replace(/^#/, '').replace(/\s+/g, '-');
  const concepts = v => arr(v).map(c => typeof c === 'string' ? { term: str(c, 120), gist: '' } : { term: str(c?.term, 120), gist: str(c?.gist, 600) }).filter(c => c.term).slice(0, 12);
  const recs = v => arr(v).map(r => ({ title: str(r?.title, 200), type: type(r?.type), reason: str(r?.reason, 500), url: url(r?.url), added: !!r?.added })).filter(r => r.title).slice(0, 20);
  const updates = v => arr(v).map(u => ({ id: str(u?.id, 64) || id(), date: day(u?.date, ''), headline: str(u?.headline, 240), summary: str(u?.summary, 900), sourceUrl: url(u?.sourceUrl), read: !!u?.read })).filter(u => u.headline && u.date).slice(0, 60);
  const questions = v => arr(v).map(q => {
    const t = ['mcq', 'short', 'eli5'].includes(q?.type) ? q.type : 'short';
    const base = { id: str(q?.id, 80) || id(), type: t, concept: str(q?.concept, 120), prompt: str(q?.prompt, 900), asked: num(q?.asked, 0, 1e6, 0) };
    if (t === 'mcq') return { ...base, options: arr(q.options).map(o => str(o, 300)).filter(Boolean), answer: Math.round(num(q.answer, 0, 9, -1)), why: str(q.why, 900) };
    return { ...base, answer: str(q.answer, 1500), points: arr(q.points).map(p => str(p, 300)).filter(Boolean).slice(0, 6) };
  }).filter(q => q.prompt && (q.type !== 'mcq' || (q.options.length >= 2 && q.answer >= 0 && q.answer < q.options.length))).slice(0, 80);
  const item = raw => {
    const now = CM.date.today(), r = raw || {};
    return {
      id: typeof r.id === 'string' && /^[\w-]{1,64}$/.test(r.id) ? r.id : id(),
      title: str(r.title, 300) || 'Untitled topic', type: type(r.type), sourceUrl: url(r.sourceUrl), authorOrChannel: str(r.authorOrChannel, 200),
      tags: [...new Set(arr(r.tags).map(tag).filter(Boolean))].slice(0, 12), summary: typeof r.summary === 'string' ? r.summary.slice(0, 60000) : '', summaryBy: str(r.summaryBy, 30), notes: typeof r.notes === 'string' ? r.notes.slice(0, 60000) : '', keyConcepts: concepts(r.keyConcepts),
      recommendations: recs(r.recommendations), updates: updates(r.updates), questions: questions(r.questions),
      masteryScore: Math.round(num(r.masteryScore, 0, 100, 0)), intervalDays: num(r.intervalDays, 0, 3650, 0),
      nextReviewDate: day(r.nextReviewDate, CM.date.add(now, CM.schedule.FIRST)), lastReviewedDate: day(r.lastReviewedDate, ''),
      evaluationHistory: arr(r.evaluationHistory).map(e => ({ date: day(e?.date, now), score: Math.round(num(e?.score, 0, 100, 0)), mode: str(e?.mode, 20) || 'review', count: num(e?.count, 0, 99, 0), weak: arr(e?.weak).map(w => str(w, 120)).filter(Boolean) })).slice(-60),
      reps: num(r.reps, 0, 999, 0), ease: num(r.ease, 1.3, 5, 2.5), step: num(r.step, 0, 20, 0),
      dish: Math.round(num(r.dish, 0, 5, Math.floor(Math.random() * 6))), createdAt: day(r.createdAt, now), checkedAt: day(r.checkedAt, ''),
      sample: !!r.sample, filled: !!r.filled, tries: num(r.tries, 0, 99, 0), updatedAt: num(r.updatedAt, 0, 1e15, Date.now())
    };
  };
  // Works out type, title and author from whatever was dropped in the add bar.
  const guess = text => {
    const t = text.trim(), u = /^https?:\/\/\S+$/i.test(t) ? url(t) : /^(www\.|youtu\.be\/|youtube\.com\/)\S+$/i.test(t) ? url('https://' + t) : '';
    if (u) { const h = new URL(u).hostname.replace(/^(www|m)\./, ''); return { type: h === 'youtu.be' || h === 'youtube.com' ? 'youtube' : 'article', url: u }; }
    return { type: /\S\s+by\s+[A-Z]\S+/.test(t) ? 'book' : null, url: '' };
  };
  const videoId = u => (String(u).match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/) || [])[1] || '';
  return { str, arr, url, day, id, tag, concepts, recs, updates, questions, item, guess, videoId };
})();
