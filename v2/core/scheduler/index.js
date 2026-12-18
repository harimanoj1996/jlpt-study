/*
 * Scheduler interface. Every scheduling engine implements the same five members, so the rest of
 * the app never knows which one is running:
 *
 *   id, label, kind               'baseline' | 'candidate'
 *   available()                   → { ok: boolean, reason?: string }
 *   newState(now, opts)           → state for an item met for the first time (opts.seeded for items marked done without study)
 *   review(state, grade, now)     → NEW state (never mutates its input)
 *   dueAt(state)                  → ms timestamp
 *   retrievability(state, now)    → 0..1, or null if the engine has no memory model
 *
 * Grades are the four canonical values below (the same numbers ts-fsrs uses). The answer log is the
 * source of truth; engine state is a cache that can be rebuilt from the log with any engine, which
 * keeps the scheduler decision reversible.
 */
export const GRADE = Object.freeze({ again: 1, hard: 2, good: 3, easy: 4 });
export const GRADE_NAMES = Object.freeze({ 1: 'again', 2: 'hard', 3: 'good', 4: 'easy' });
export const isGrade = g => g === 1 || g === 2 || g === 3 || g === 4;

const REQUIRED = ['id', 'label', 'kind', 'available', 'newState', 'review', 'dueAt', 'retrievability'];

export function checkEngine(e) {
  const missing = REQUIRED.filter(k => e == null || e[k] == null);
  if (missing.length) throw new Error(`Scheduler engine is missing: ${missing.join(', ')}`);
  if (!['baseline', 'candidate'].includes(e.kind)) throw new Error(`Engine ${e.id}: kind must be baseline or candidate`);
  return e;
}

export function createRegistry() {
  const engines = new Map();
  return {
    register(e) { checkEngine(e); if (engines.has(e.id)) throw new Error(`Engine ${e.id} is already registered`); engines.set(e.id, e); return e; },
    get(id) { const e = engines.get(id); if (!e) throw new Error(`Unknown scheduler engine "${id}"`); return e; },
    has: id => engines.has(id),
    list: () => [...engines.values()].map(e => ({ id: e.id, label: e.label, kind: e.kind, ...e.available() })),
    /** The engine named in config. Fails loudly instead of silently falling back to another engine. */
    resolveDefault(id) {
      const e = this.get(id);
      const a = e.available();
      if (!a.ok) throw new Error(`Configured scheduler "${id}" is not available: ${a.reason}`);
      return e;
    }
  };
}

/** Replays one item's answers (sorted by time) through an engine. opts.introAt: when the item was first met. */
export function replay(engine, events, opts = {}) {
  if (!events.length && opts.introAt == null) return null;
  let state = engine.newState(opts.introAt != null ? opts.introAt : events[0].t, { seeded: !!opts.seeded });
  let prev = -Infinity;
  for (const ev of events) {
    if (!isGrade(ev.grade)) throw new Error(`Bad grade ${ev.grade} at ${ev.t}`);
    if (ev.t < prev) throw new Error('Events must be sorted by time');
    state = engine.review(state, ev.grade, ev.t);
    prev = ev.t;
  }
  return state;
}

/** Rebuilds every item's engine state from the whole answer log. intro: { [itemId]: { at, seeded } }. */
export function rebuildCards(engine, log, intro = {}) {
  const byItem = {};
  log.forEach(e => { (byItem[e.item] = byItem[e.item] || []).push(e); });
  Object.keys(intro).forEach(id => { byItem[id] = byItem[id] || []; });
  const cards = {};
  Object.entries(byItem).forEach(([id, evs]) => {
    evs.sort((a, b) => a.t - b.t);
    const meta = intro[id] || {};
    const state = replay(engine, evs, { introAt: meta.at, seeded: meta.seeded });
    if (state) cards[id] = { engine: engine.id, state };
  });
  return cards;
}
