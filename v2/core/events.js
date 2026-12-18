/*
 * Learning events: everything a user does is recorded as an immutable event with a unique id.
 *   { id, kind, t, v, ...payload }
 * Derived data (review queue, statuses, schedules, readiness) is always computed from events,
 * so appending the same event twice, or replaying the log, can never create duplicates.
 */
import { isGrade } from './scheduler/index.js';
import { isUuid } from './ids.js';

export const EVENT_VERSION = 1;
export const QTYPES = ['meaning', 'reading', 'produce', 'kanji-meaning', 'kanji-reading', 'grammar-fill', 'context', 'kana-reading', 'listen'];
export const ANSWER_MODES = ['choice', 'typed'];
export const ERROR_TYPES = ['miss', 'meaning-miss', 'reading-miss', 'lookalike', 'grammar-confusion', 'context-miss'];

export const STUDY_MODES = ['lesson', 'review', 'repair', 'recap'];
/** Which app build wrote the event, so data from before and after a change can be told apart. */
function build(e, p) { if (e.build != null && !(typeof e.build === 'string' && e.build.length <= 40)) p.push('build must be short text'); }

const KINDS = {
  review(e, p) {
    if (typeof e.item !== 'string' || !e.item) p.push('item is required');
    if (!isGrade(e.grade)) p.push('grade must be 1–4');
    if (typeof e.correct !== 'boolean') p.push('correct must be true/false');
    else if ((e.grade === 1) === e.correct) p.push('grade 1 (again) means incorrect; 2–4 mean correct');
    if (e.qtype != null && !QTYPES.includes(e.qtype)) p.push('unknown qtype ' + e.qtype);
    if (e.err != null && !ERROR_TYPES.includes(e.err)) p.push('unknown error type ' + e.err);
    if (e.ms != null && !(Number.isFinite(e.ms) && e.ms >= 0)) p.push('ms must be ≥ 0');
    if (e.facet != null && !/^reading:(on|kun):[\u3041-\u3096ー]+$/.test(e.facet)) p.push('facet must look like reading:on:がく');
    if (e.facet != null && e.qtype !== 'kanji-reading') p.push('only kanji-reading answers carry a reading facet');
    if (e.mode != null && !ANSWER_MODES.includes(e.mode)) p.push('mode must be choice or typed');
    if (e.given != null && !(typeof e.given === 'string' && e.given.length <= 120)) p.push('given must be text of 120 characters or fewer');
    if (e.given != null && e.correct) p.push('given is recorded for wrong answers only');
    build(e, p);
  },
  lesson(e, p) {
    if (typeof e.lesson !== 'string' || !e.lesson) p.push('lesson is required');
    build(e, p);
    if (!(typeof e.score === 'number' && e.score >= 0 && e.score <= 1)) p.push('score must be 0–1');
  },
  /** One study sitting (lesson, review, repair or recap), written when it finishes: how long it took. */
  session(e, p) {
    if (!STUDY_MODES.includes(e.mode)) p.push('mode must be one of ' + STUDY_MODES.join(', '));
    ['ms', 'teachMs', 'answers'].forEach(k => { if (!(Number.isFinite(e[k]) && e[k] >= 0)) p.push(k + ' must be ≥ 0'); });
    if (e.lesson != null && typeof e.lesson !== 'string') p.push('lesson must be text');
    build(e, p);
  },
  override(e, p) { if (!e.what) p.push('what is required'); }
};
export const EVENT_KINDS = Object.keys(KINDS);

export function checkEvent(e) {
  const p = [];
  if (!e || typeof e !== 'object') return ['not an object'];
  if (!isUuid(e.id)) p.push('id must be a UUID');
  if (!KINDS[e.kind]) p.push('unknown kind ' + e.kind);
  if (!(Number.isFinite(e.t) && e.t > 0)) p.push('t must be a timestamp');
  if (e.v !== EVENT_VERSION) p.push('v must be ' + EVENT_VERSION);
  if (KINDS[e.kind]) KINDS[e.kind](e, p);
  return p;
}

/** Builds a new event. newId comes from makeIdGenerator(); now is a timestamp. */
export function makeEvent(kind, payload, { newId, now }) {
  const e = Object.freeze({ ...payload, id: newId(), kind, t: now, v: EVENT_VERSION });
  const p = checkEvent(e);
  if (p.length) throw new Error(`Invalid ${kind} event: ${p.join(', ')}`);
  return e;
}

/** Stable text form (sorted keys) used to tell "the same event again" from "a different event with a reused id". */
export function canonical(e) {
  return JSON.stringify(Object.keys(e).sort().reduce((o, k) => { o[k] = e[k]; return o; }, {}));
}

/** Adapts review events to the scheduler's replay format. */
export const reviewsOf = events => events.filter(e => e.kind === 'review');
