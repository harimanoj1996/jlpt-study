/*
 * V1's course scheduler (src/model.js: introduce + grade), ported line for line as the baseline.
 * Differences from V1 are only in plumbing: time is passed in, state is copied instead of mutated,
 * and answer history lives in the V2 log rather than inside the state.
 * A parity test runs V1's own code side by side with this port.
 */
import { DAY, MIN, HOUR } from '../util.js';
import { GRADE } from './index.js';

const toV1 = g => (g === GRADE.again ? 0 : g === GRADE.hard ? 1 : 2); // V1 had no "easy": it counted as correct

export const v1Baseline = {
  id: 'v1-baseline',
  label: 'Version 1 scheduler (baseline)',
  kind: 'baseline',
  description: 'The interval rules V1 uses today: 1 day, then 3 days, then interval × ease, capped at 120 days; a miss returns in 30 minutes.',
  available: () => ({ ok: true }),
  newState(now, opts = {}) {
    // V1 introduce(): first review 12 h after meeting the item. Seeded items (themes marked done) are due at once.
    return opts.seeded
      ? { r: 0, iv: 0, ease: 2.3, due: now, intro: now, lapses: 0, best: 0, seed: 1 }
      : { r: 0, iv: 0, ease: 2.3, due: now + 12 * HOUR, intro: now, lapses: 0, best: 0 };
  },
  review(prev, grade, now) {
    const r = Object.assign({}, prev);
    const g = toV1(grade);
    const since = r.last || r.intro || now;
    const gap = (now - since) / DAY;
    if (g === 0) {
      r.lapses++; r.ease = Math.max(1.3, r.ease - 0.2); r.iv = 0; r.due = now + 30 * MIN;
    } else {
      if (r.lastG === 0 || r.r === 0) r.iv = (r.seed && r.r === 0 && gap >= 3) ? 4 : 1;
      else if (gap < 0.5) r.iv = Math.max(r.iv, 1);
      else if (r.iv < 3) r.iv = 3;
      else r.iv = Math.round(r.iv * r.ease * (g === 1 ? 0.6 : 1));
      if (g === 1) r.ease = Math.max(1.3, r.ease - 0.1);
      r.iv = Math.min(r.iv, 120);
      r.r++;
      if (gap > r.best) r.best = gap;
      r.due = now + r.iv * DAY - 2 * HOUR;
    }
    r.lastG = g; r.last = now;
    return r;
  },
  dueAt: s => s.due,
  retrievability: () => null // V1 has no memory model
};

/** V1's separate kanji flashcard deck (flashNext in model.js). Kept so that deck can be compared and imported later. */
export const v1Flash = {
  id: 'v1-flash',
  label: 'Version 1 kanji flashcard deck',
  kind: 'baseline',
  description: 'The Again/Hard/Good/Easy deck V1 uses for kanji flashcards (an SM-2 variant).',
  available: () => ({ ok: true }),
  newState: () => ({ iv: 0, ease: 2.5, n: 0, lapses: 0, due: null }),
  review(prev, grade, now) {
    const r = Object.assign({ iv: 0, ease: 2.5, n: 0, lapses: 0 }, prev);
    const g = grade - 1; // V1 flash grades: 0 again, 1 hard, 2 good, 3 easy
    if (g === 0) { r.lapses++; r.n = 0; r.iv = 0; r.ease = Math.max(1.3, r.ease - 0.2); r.due = now + 10 * MIN; r.last = now; return r; }
    if (g === 1) { r.iv = Math.max(1, (r.iv || 0.5) * 1.2); r.ease = Math.max(1.3, r.ease - 0.15); }
    else if (g === 2) r.iv = r.n === 0 || r.iv < 1 ? 1 : r.iv < 3 ? 3 : Math.round(r.iv * r.ease);
    else { r.iv = r.n === 0 || r.iv < 1 ? 4 : Math.round(r.iv * r.ease * 1.3); r.ease += 0.15; }
    r.n++; r.due = now + r.iv * DAY; r.last = now;
    return r;
  },
  dueAt: s => s.due,
  retrievability: () => null
};
