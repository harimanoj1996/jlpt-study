/*
 * Item status worked out from the answer log alone, never copied from V1.
 * Thresholds come from config/status.json.
 *
 *   new        never answered
 *   learning   answered, but no correct answer yet after a gap of reviewingGapDays (or the last answer was wrong)
 *   reviewing  correct after a gap of at least reviewingGapDays
 *   retained   correct after a gap of at least retainedGapDays, no miss since
 *   mastered   correct after a gap of at least masteredGapDays, no miss since, and correct (after a real gap)
 *              in at least masteredQuestionTypes different question types. Answers with no recorded
 *              question type (everything imported from V1) never count towards this.
 *   leech      at least leechLapses missed days within the last leechWindowDays
 */
import { DAY, dayKey } from './util.js';

export const STATUSES = ['new', 'learning', 'reviewing', 'retained', 'mastered', 'leech'];

export function itemStatus(events, cfg, now) {
  if (!events || !events.length) return 'new';
  const evs = events.slice().sort((a, b) => a.t - b.t);
  const missDays = new Set(evs.filter(e => !e.correct && now - e.t <= cfg.leechWindowDays * DAY && e.t <= now).map(e => dayKey(e.t)));
  if (missDays.size >= cfg.leechLapses) return 'leech';
  const last = evs[evs.length - 1];
  if (!last.correct) return 'learning';
  let lastMiss = -1;
  evs.forEach((e, i) => { if (!e.correct) lastMiss = i; });
  // correct answers since the last miss, each with the gap since the answer before it
  let maxGap = 0; const types = new Set();
  for (let i = lastMiss + 1; i < evs.length; i++) {
    if (i === 0) continue; // the very first answer has no gap to measure
    const gap = (evs[i].t - evs[i - 1].t) / DAY;
    maxGap = Math.max(maxGap, gap);
    if (gap >= cfg.reviewingGapDays && evs[i].qtype) types.add(evs[i].qtype);
  }
  if (maxGap >= cfg.masteredGapDays && types.size >= cfg.masteredQuestionTypes) return 'mastered';
  if (maxGap >= cfg.retainedGapDays) return 'retained';
  if (maxGap >= cfg.reviewingGapDays) return 'reviewing';
  return 'learning';
}

/** Status for many items at once. log: all events; ids: items to report on. */
export function statusCounts(ids, log, cfg, now) {
  const byItem = {};
  log.forEach(e => { (byItem[e.item] = byItem[e.item] || []).push(e); });
  const counts = Object.fromEntries(STATUSES.map(s => [s, 0]));
  ids.forEach(id => { counts[itemStatus(byItem[id], cfg, now)]++; });
  return counts;
}
