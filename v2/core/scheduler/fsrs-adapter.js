/*
 * Integration point for ts-fsrs (https://github.com/open-spaced-repetition/ts-fsrs).
 *
 * NOT INSTALLED and NOT THE DEFAULT. The library has not been downloaded. When it is, put its
 * browser build at v2/vendor/ts-fsrs.js (it exposes a global `FSRS`), then pass that object here.
 * Until then this engine reports itself unavailable and the app cannot select it.
 *
 * The adapter only translates: canonical grades → ts-fsrs Rating, and Date fields ↔ numbers so the
 * state can be stored as JSON. The library's API (fsrs, generatorParameters, createEmptyCard,
 * Rating, scheduler.next, scheduler.get_retrievability) must be checked against the installed
 * version before this engine is used for real.
 */
export const FSRS_ENGINE_ID = 'fsrs';

const NOT_INSTALLED = 'ts-fsrs is not installed (expected at v2/vendor/ts-fsrs.js). Waiting for your go-ahead to download it.';

function toJson(card) {
  const out = {}, dates = [];
  Object.entries(card).forEach(([k, v]) => {
    if (v instanceof Date) { out[k] = v.getTime(); dates.push(k); } else out[k] = v;
  });
  out._dates = dates;
  return out;
}
function fromJson(state) {
  const card = {};
  Object.entries(state).forEach(([k, v]) => { if (k !== '_dates') card[k] = (state._dates || []).includes(k) && v != null ? new Date(v) : v; });
  return card;
}

/** lib: the ts-fsrs module object, or null. params: passed to generatorParameters (e.g. { request_retention: 0.9 }). */
export function createFsrsEngine(lib, params = {}) {
  const ok = !!(lib && typeof lib.fsrs === 'function' && typeof lib.createEmptyCard === 'function' && lib.Rating);
  let scheduler = null;
  const sched = () => scheduler || (scheduler = lib.fsrs(lib.generatorParameters ? lib.generatorParameters(params) : params));
  const rating = g => [null, lib.Rating.Again, lib.Rating.Hard, lib.Rating.Good, lib.Rating.Easy][g];
  return {
    id: FSRS_ENGINE_ID,
    label: 'FSRS (ts-fsrs)',
    kind: 'candidate',
    description: 'Free Spaced Repetition Scheduler. Candidate only: to be compared with the V1 baseline on your history before any decision.',
    params,
    available: () => (ok ? { ok: true } : { ok: false, reason: NOT_INSTALLED }),
    newState(now) { if (!ok) throw new Error(NOT_INSTALLED); return toJson(lib.createEmptyCard(new Date(now))); },
    review(state, grade, now) {
      if (!ok) throw new Error(NOT_INSTALLED);
      const res = sched().next(fromJson(state), new Date(now), rating(grade));
      return toJson(res.card);
    },
    dueAt: s => s.due,
    retrievability(state, now) {
      if (!ok || typeof sched().get_retrievability !== 'function') return null;
      const r = sched().get_retrievability(fromJson(state), new Date(now), false);
      return typeof r === 'number' ? r : null;
    }
  };
}
