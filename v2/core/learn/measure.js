/*
 * Learning measures from one user's review events. Nothing here changes scheduling; it only reports.
 *
 * "First attempt": an answer that is not a same-sitting retry (no earlier answer on that item in the
 * previous 30 minutes). Delay = time since the item's previous answer. This is what tells durable
 * retention (right after days) apart from short-term familiarity (right minutes after seeing it).
 */
import { DAY, MIN, dayKey } from '../util.js';
import { itemStatus } from '../evidence.js';

export const RETRY_WINDOW = 30 * MIN;
export const DELAY_BUCKETS = [
  { id: 'first', label: 'First time asked', test: g => g == null },
  { id: 'same-day', label: 'Same day', test: g => g != null && g < 20 * 60 * 60 * 1000 },
  { id: '1d', label: 'About 1 day later', test: g => g < 2 * DAY },
  { id: '2-6d', label: '2–6 days later', test: g => g < 7 * DAY },
  { id: '7-20d', label: '7–20 days later', test: g => g < 21 * DAY },
  { id: '21d+', label: '21+ days later', test: () => true }
];
const IN_SENTENCE = new Set(['context', 'grammar-fill']);

/** Review events annotated with { first, gap } (gap = ms since the item's previous answer, null if none). */
export function annotate(reviews) {
  const last = {};
  return reviews.slice().sort((a, b) => a.t - b.t).map(e => {
    const prev = last[e.item]; last[e.item] = e.t;
    const gap = prev == null ? null : e.t - prev;
    return { e, gap, first: gap == null || gap > RETRY_WINDOW };
  });
}
const rate = list => ({ n: list.length, ok: list.filter(x => x.e.correct).length, acc: list.length ? list.filter(x => x.e.correct).length / list.length : null });

export function byDelay(reviews) {
  const firsts = annotate(reviews).filter(x => x.first);
  const bucketOf = x => DELAY_BUCKETS.find(b => b.test(x.gap)).id; // first matching bucket: each answer counted once
  return DELAY_BUCKETS.map(b => ({ id: b.id, label: b.label, ...rate(firsts.filter(x => bucketOf(x) === b.id)) }));
}

/** Words alone vs words in a sentence, and the same for grammar (pattern meaning vs filling a sentence). */
export function aloneVsSentence(reviews, cat) {
  const firsts = annotate(reviews).filter(x => x.first && x.gap != null && x.gap >= 20 * 60 * 60 * 1000);
  const of = (type, inSent) => rate(firsts.filter(x => cat.byId[x.e.item]?.type === type && IN_SENTENCE.has(x.e.qtype) === inSent));
  return { delayedOnly: true, vocab: { alone: of('vocab', false), sentence: of('vocab', true) }, grammar: { alone: of('grammar', false), sentence: of('grammar', true) } };
}

/** Share of studied items that are leeches now. */
export function leechRate(reviews, statusCfg, now) {
  const by = {}; reviews.forEach(e => { (by[e.item] = by[e.item] || []).push(e); });
  const ids = Object.keys(by), leeches = ids.filter(id => itemStatus(by[id], statusCfg, now) === 'leech');
  return { studied: ids.length, leeches: leeches.length, rate: ids.length ? leeches.length / ids.length : null };
}

/** Week-by-week (Monday start): answers, first-attempt accuracy, and accuracy on answers given a day or more later. */
export function weekly(reviews, now, weeks = 8) {
  const monday = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
  const start0 = monday(now) - (weeks - 1) * 7 * DAY;
  const rows = Array.from({ length: weeks }, (_, i) => ({ week: dayKey(start0 + i * 7 * DAY), all: [], })); 
  annotate(reviews).forEach(x => { const i = Math.floor((monday(x.e.t) - start0) / (7 * DAY)); if (i >= 0 && i < weeks) rows[i].all.push(x); });
  return rows.map(r => {
    const firsts = r.all.filter(x => x.first);
    return { week: r.week, answers: r.all.length, firstTry: rate(firsts), delayed: rate(firsts.filter(x => x.gap != null && x.gap >= 20 * 60 * 60 * 1000)) };
  });
}

/** Most common wrong choices ("you chose X when the answer was Y"), from the given field on wrong answers. */
export function confusions(reviews, limit = 10) {
  const c = {};
  reviews.filter(e => !e.correct && e.given).forEach(e => { const k = e.item + '\u0000' + e.given; c[k] = (c[k] || 0) + 1; });
  return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, limit).map(([k, n]) => { const [item, given] = k.split('\u0000'); return { item, given, n }; });
}
