/*
 * Today's plan for one user, from that user's events only.
 * Order: due reviews (missed items first, then most overdue; capped) → repair (leeches) → new lessons.
 * The new-lesson allowance follows the user's recent accuracy (config/planner.json) and is explained.
 */
import { rebuildCards } from '../scheduler/index.js';
import { reviewsOf } from '../events.js';
import { itemStatus } from '../evidence.js';
import { DAY, dayKey } from '../util.js';

/** Lessons count as done once a lesson event reaches the pass score (checkpoints use checkPassScore). */
export function doneLessons(events, cat, planner) {
  const best = {};
  events.forEach(e => { if (e.kind === 'lesson') best[e.lesson] = Math.max(best[e.lesson] || 0, e.score); });
  const done = new Set();
  Object.entries(best).forEach(([id, s]) => { const l = cat.lessonById[id]; if (l && s >= (l.kind === 'check' ? planner.checkPassScore : planner.lessonPassScore)) done.add(id); });
  return done;
}

export function recentAccuracy(reviews, now, days) {
  const r = reviews.filter(e => e.t > now - days * DAY && e.t <= now);
  return { n: r.length, ok: r.filter(e => e.correct).length, acc: r.length ? r.filter(e => e.correct).length / r.length : null };
}

export function allowanceFor(acc, planner) {
  if (acc.n < planner.minAnswersForAccuracy) return { lessons: planner.startingLessons, newItems: planner.startingNewItems, band: null, reason: `Fewer than ${planner.minAnswersForAccuracy} answers in the last ${planner.accuracyWindowDays} days, so the starting allowance applies.` };
  const row = planner.allowance.find(r => acc.acc >= r.minAccuracy);
  const pct = Math.round(acc.acc * 100);
  return { lessons: row.lessons[1], newItems: row.newItems, band: row, reason: row.lessons[1] === 0
    ? `Recent accuracy is ${pct}%, below ${Math.round(planner.allowance[planner.allowance.length - 2].minAccuracy * 100)}%: today is for reviews and repair only.`
    : `Recent accuracy is ${pct}%, so up to ${row.lessons[1]} new lesson${row.lessons[1] > 1 ? 's' : ''} today.` };
}

/** Seconds one answer takes this user (median of recent answers, plus time on the feedback screen). */
export function secondsPerAnswer(reviews, now, planner) {
  const t = planner.time, ms = reviews.filter(e => e.ms != null && e.t > now - 14 * DAY).map(e => Math.min(e.ms, 60000)).sort((a, b) => a - b);
  const base = ms.length >= (t.minAnswersForTiming || 20) ? ms[Math.floor(ms.length / 2)] / 1000 : t.defaultSecondsPerAnswer;
  return { seconds: base + (t.answerOverheadSeconds || 0), measured: ms.length >= (t.minAnswersForTiming || 20) };
}

/** Lesson items that would be new to this user (the kana track is separate and not counted). */
const newIn = (l, firstSeen) => ({
  items: [...l.vocab, ...l.kanji, ...l.grammar].filter(id => firstSeen[id] == null).length,
  kanji: l.kanji.filter(id => firstSeen[id] == null).length,
  grammar: l.grammar.filter(id => firstSeen[id] == null).length
});

export function buildPlan({ cat, events, engine, cfg, now, settings = null }) {
  const planner = cfg.planner, status = cfg.status;
  const reviews = reviewsOf(events);
  const cards = rebuildCards(engine, reviews);
  const byItem = {};
  reviews.forEach(e => { (byItem[e.item] = byItem[e.item] || []).push(e); });
  const known = id => !!cat.byId[id];

  // ---- due reviews ----
  const lastWrong = id => { const l = byItem[id]; return l && !l[l.length - 1].correct; };
  const dueAll = Object.entries(cards).filter(([id, c]) => known(id) && engine.dueAt(c.state) <= now).map(([id, c]) => ({ id, due: engine.dueAt(c.state) }));
  dueAll.sort((a, b) => (lastWrong(b.id) - lastWrong(a.id)) || (a.due - b.due));
  const days7 = new Set(reviews.filter(e => e.t > now - 7 * DAY).map(e => dayKey(e.t))).size || 1;
  const avgPerDay = reviews.filter(e => e.t > now - 7 * DAY).length / days7;
  const cap = Math.round(planner.overdueCapMultiplier * Math.max(planner.reviewCapBase, avgPerDay));
  const due = dueAll.slice(0, cap).map(x => x.id);
  const backlog = dueAll.length > cap;

  // ---- repair: leeches ----
  const repair = Object.keys(byItem).filter(id => known(id) && itemStatus(byItem[id], status, now) === 'leech').slice(0, planner.repairItemsPerDay[1]);

  // ---- new lessons ----
  const done = doneLessons(events, cat, planner);
  const today = dayKey(now);
  const lessonsToday = new Set(events.filter(e => e.kind === 'lesson' && dayKey(e.t) === today && cat.lessonById[e.lesson] && cat.lessonById[e.lesson].kind === 'learn').map(e => e.lesson)).size;
  const acc = recentAccuracy(reviews, now, planner.accuracyWindowDays);
  let { lessons: allowed, reason } = allowanceFor(acc, planner);
  const lastActive = events.length ? events[events.length - 1].t : null;
  const returning = lastActive != null && now - lastActive > planner.returnAfterBreakDays * DAY;
  if (returning) { allowed = Math.min(allowed, 1); reason = `Welcome back: ${Math.floor((now - lastActive) / DAY)} days since your last session, so at most 1 new lesson today.`; }
  if (backlog) { allowed = 0; reason = `${dueAll.length} reviews are due, more than today's cap of ${cap}: catch up first, no new lessons today.`; }

  const firstSeen = {};
  reviews.forEach(e => { if (firstSeen[e.item] == null) firstSeen[e.item] = e.t; });
  const seenToday = type => Object.entries(firstSeen).filter(([id, t]) => dayKey(t) === today && cat.byId[id] && cat.byId[id].type === type).length;
  const grammarToday = seenToday('grammar'), kanjiToday = seenToday('kanji');
  const newToday = grammarToday + kanjiToday + seenToday('vocab');

  // ---- how much new material fits: accuracy band, today's minutes, and the next few days' reviews ----
  const T = planner.time, minutes = (settings && settings.dailyMinutes) || (cfg.app && cfg.app.userDefaults.dailyMinutes) || 60;
  const spa = secondsPerAnswer(reviews, now, planner);
  const answersToday = reviews.filter(e => dayKey(e.t) === today).length;
  const freeSec = minutes * 60 - (answersToday + due.length) * spa.seconds;
  const perNewItemSec = T.teachSecondsPerItem + T.questionsPerNewItem * spa.seconds;
  const fc = forecast(cards, engine, now, T.lookaheadDays + 1).slice(1);
  const upcoming = Math.max(0, ...fc.map(d => d.n));
  const reviewCapacity = Math.floor(minutes * 60 * T.reviewShareOfTime / spa.seconds);
  const limits = {
    accuracy: Math.max(0, (allowanceFor(acc, planner).newItems) - newToday),
    time: Math.max(0, Math.floor(freeSec / perNewItemSec)),
    lookahead: Math.max(0, reviewCapacity - upcoming)
  };
  const budget = Math.min(limits.accuracy, limits.time, limits.lookahead);
  const binding = Object.keys(limits).find(k => limits[k] === budget);
  const why = {
    accuracy: `Recent accuracy allows ${allowanceFor(acc, planner).newItems} new items a day${newToday ? ` (${newToday} met already today)` : ''}.`,
    time: `Your ${minutes} minutes leave room for about ${limits.time} new items after ${due.length} due reviews (about ${Math.round(spa.seconds)} s an answer${spa.measured ? ', measured from your answers' : ', an estimate until there are enough answers'}).`,
    lookahead: `The next ${T.lookaheadDays} days already have up to ${upcoming} reviews a day; each new item adds about one more, and about ${reviewCapacity} reviews fit in a day.`
  }[binding];

  const mainTrack = cat.lessons.filter(l => l.theme !== 0);
  const kanaTrack = cat.lessons.filter(l => l.theme === 0);
  const next = mainTrack.find(l => !done.has(l.id)) || null;
  const nextKana = kanaTrack.find(l => !done.has(l.id)) || null;
  const lessons = [];
  let grammarLeft = planner.maxNewGrammarPerDay - grammarToday, kanjiLeft = planner.maxNewKanjiPerDay - kanjiToday, itemsLeft = budget, blockedBy = null;
  const which = () => lessons.length ? 'The lesson after that' : 'The next lesson';
  for (const l of mainTrack) {
    if (lessons.length >= Math.max(0, allowed - lessonsToday)) break;
    if (done.has(l.id)) continue;
    const c = newIn(l, firstSeen);
    if (c.grammar > grammarLeft) { blockedBy = `${which()} adds ${c.grammar} new grammar point${c.grammar > 1 ? 's' : ''}, which would go over today's limit of ${planner.maxNewGrammarPerDay} new grammar points.`; break; }
    if (c.kanji > kanjiLeft) { blockedBy = `${which()} adds ${c.kanji} new kanji, which would go over today's limit of ${planner.maxNewKanjiPerDay} new kanji.`; break; }
    // The day's first lesson may run a little over the item budget so progress never stalls on lesson size.
    const firstOfDay = lessonsToday === 0 && lessons.length === 0 && itemsLeft > 0 && c.items <= itemsLeft * 2;
    if (c.items > itemsLeft && !firstOfDay) { blockedBy = `${which()} has ${c.items} new items; about ${itemsLeft} fit today. ${why}`; break; }
    grammarLeft -= c.grammar; kanjiLeft -= c.kanji; itemsLeft -= c.items; lessons.push(l.id);
    if (l.kind !== 'learn') break; // a review or checkpoint ends the day's new material
  }
  if (!lessons.length && !blockedBy && allowed > lessonsToday && budget === 0 && next) blockedBy = `No room for new items today. ${why}`;
  return {
    due, dueTotal: dueAll.length, cap, backlog, repair, lessons, lessonsToday, allowed, reason, blockedBy, returning,
    accuracy: acc, next: next && next.id, nextKana: nextKana && nextKana.id, done, cards,
    newItems: { budget, limits, binding, why, newToday, kanjiToday, grammarToday, secondsPerAnswer: spa, minutes, upcoming, reviewCapacity }
  };
}

/** Reviews falling due on each of the next `days` days (for the forecast). */
export function forecast(cards, engine, now, days = 7) {
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  const out = Array.from({ length: days }, (_, i) => ({ day: dayKey(start.getTime() + i * DAY), n: 0 }));
  Object.values(cards).forEach(c => { const i = Math.floor((engine.dueAt(c.state) - start.getTime()) / DAY); if (i >= 0 && i < days) out[i].n++; else if (i < 0) out[0].n++; });
  return out;
}
