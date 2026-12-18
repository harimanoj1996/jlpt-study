import { test, assert, SKIP } from './harness.js';
import { GRADE, createRegistry, replay, rebuildCards, checkEngine } from '../core/scheduler/index.js';
import { v1Baseline, v1Flash } from '../core/scheduler/v1-baseline.js';
import { createFsrsEngine } from '../core/scheduler/fsrs-adapter.js';
import { rng } from './fixtures.js';
import { DAY, HOUR, clone } from '../core/util.js';

const T0 = new Date('2026-11-01T09:00:00').getTime();
const registry = () => { const r = createRegistry(); r.register(v1Baseline); r.register(v1Flash); r.register(createFsrsEngine(null)); return r; };

test('scheduler: all engines satisfy the common interface', () => {
  [v1Baseline, v1Flash, createFsrsEngine(null)].forEach(checkEngine);
  assert.throws(() => checkEngine({ id: 'x' }), /missing/);
});
test('scheduler: the configured default resolves to the V1 baseline', () => {
  assert.equal(registry().resolveDefault('v1-baseline').id, 'v1-baseline');
});
test('scheduler: FSRS is registered but unavailable until ts-fsrs is installed, and cannot be made the default', () => {
  const r = registry();
  const f = r.list().find(e => e.id === 'fsrs');
  assert.equal(f.ok, false); assert.ok(/not installed/.test(f.reason));
  assert.throws(() => r.resolveDefault('fsrs'), /not available/);
  assert.throws(() => r.get('fsrs').newState(T0), /not installed/);
});
test('scheduler: unknown or duplicate engines are refused', () => {
  const r = registry();
  assert.throws(() => r.get('sm2'), /Unknown/);
  assert.throws(() => r.register(v1Baseline), /already/);
});
test('baseline: review never mutates the state it is given', () => {
  const s0 = v1Baseline.newState(T0); const copy = clone(s0);
  v1Baseline.review(s0, GRADE.good, T0 + DAY);
  assert.deepEqual(s0, copy);
});
test('baseline: known V1 path — 1 day, 3 days, then × ease; a miss returns in 30 minutes', () => {
  let s = v1Baseline.newState(T0);
  assert.equal(s.due, T0 + 12 * HOUR);
  s = v1Baseline.review(s, GRADE.good, T0); assert.equal(s.iv, 1);
  s = v1Baseline.review(s, GRADE.good, T0 + 1 * DAY); assert.equal(s.iv, 3);
  s = v1Baseline.review(s, GRADE.good, T0 + 4 * DAY); assert.equal(s.iv, Math.round(3 * 2.3));
  s = v1Baseline.review(s, GRADE.again, T0 + 11 * DAY); assert.equal(s.iv, 0); assert.equal(s.due, T0 + 11 * DAY + 30 * 6e4);
  assert.near(s.ease, 2.1, 1e-9); assert.equal(s.lapses, 1);
});
test('baseline: "easy" is treated as "good" (V1 had no easy grade)', () => {
  const s = v1Baseline.review(v1Baseline.newState(T0), GRADE.good, T0 + DAY);
  const e = v1Baseline.review(v1Baseline.newState(T0), GRADE.easy, T0 + DAY);
  assert.deepEqual(e, s);
});
test('baseline: intervals are capped at 120 days', () => {
  let s = v1Baseline.newState(T0), t = T0;
  for (let i = 0; i < 12; i++) { s = v1Baseline.review(s, GRADE.good, t); t = s.due + HOUR; }
  assert.equal(s.iv, 120);
});
test('scheduler: rebuilding from the log gives the same state as answering step by step', () => {
  const rand = rng(7); const log = []; const live = {};
  const ids = ['v:a|a', 'v:b|b', 'k:日'];
  let t = T0;
  for (let i = 0; i < 300; i++) {
    const id = ids[Math.floor(rand() * ids.length)]; t += Math.floor(rand() * 3 * DAY);
    const grade = 1 + Math.floor(rand() * 4);
    live[id] = live[id] ? v1Baseline.review(live[id], grade, t) : v1Baseline.review(v1Baseline.newState(t), grade, t);
    log.push({ t, item: id, grade, correct: grade > 1 });
  }
  const cards = rebuildCards(v1Baseline, log.slice().reverse());
  ids.forEach(id => assert.deepEqual(cards[id].state, live[id], id));
});
test('scheduler: replay refuses bad grades and unsorted events', () => {
  assert.throws(() => replay(v1Baseline, [{ t: T0, grade: 0 }]), /Bad grade/);
  assert.throws(() => replay(v1Baseline, [{ t: T0 + 5, grade: 3 }, { t: T0, grade: 3 }]), /sorted/);
});

// ---- FSRS adapter, tested against a stand-in with ts-fsrs's API shape (the real library is not installed) ----
function fakeTsFsrs() {
  const Rating = { Again: 1, Hard: 2, Good: 3, Easy: 4 };
  return {
    Rating,
    createEmptyCard: now => ({ due: now, stability: 0, difficulty: 0, reps: 0, lapses: 0, state: 0, last_review: undefined }),
    generatorParameters: p => ({ request_retention: 0.9, ...p }),
    fsrs: params => ({
      params,
      next(card, now, rating) {
        assert.ok(card.due instanceof Date, 'adapter hands the library real Date objects');
        const days = [0, 0.007, 1, 3, 7][rating] * (card.reps + 1);
        return { card: { ...card, due: new Date(now.getTime() + days * DAY), reps: card.reps + 1, lapses: card.lapses + (rating === 1 ? 1 : 0), last_review: now, state: 2, lastRating: rating }, log: {} };
      },
      get_retrievability: (card, now) => Math.exp(-(now - card.last_review) / DAY / 10)
    })
  };
}
test('fsrs adapter: maps the four grades to ts-fsrs ratings and stores dates as numbers', () => {
  const e = createFsrsEngine(fakeTsFsrs(), { request_retention: 0.9 });
  assert.equal(e.available().ok, true);
  let s = e.newState(T0);
  assert.equal(typeof s.due, 'number');
  [GRADE.again, GRADE.hard, GRADE.good, GRADE.easy].forEach(g => { s = e.review(s, g, T0 + DAY); assert.equal(s.lastRating, g); });
  assert.equal(s.lapses, 1); assert.equal(typeof s.last_review, 'number');
  assert.deepEqual(JSON.parse(JSON.stringify(s)), s, 'state survives a JSON round trip');
  assert.near(e.retrievability(s, s.last_review + 10 * DAY), Math.exp(-1), 1e-9);
});
test('fsrs adapter: the same log can be replayed through either engine (the comparison path)', () => {
  const log = [1, 2, 3].map(i => ({ t: T0 + i * DAY, item: 'v:x|x', grade: GRADE.good, correct: true }));
  const a = rebuildCards(v1Baseline, log), b = rebuildCards(createFsrsEngine(fakeTsFsrs()), log);
  assert.equal(a['v:x|x'].engine, 'v1-baseline'); assert.equal(b['v:x|x'].engine, 'fsrs');
});

// ---- parity with V1's own grade() (jsc runner only: it needs V1's model.js and a controllable clock) ----
test('parity: the baseline matches V1\'s grade() on 2,000 random answer sequences', () => {
  const M = globalThis.__V1Model, clock = globalThis.__clock;
  if (!M || !clock) return SKIP;
  const rand = rng(42);
  const keys = ['r', 'iv', 'ease', 'due', 'lapses', 'best', 'last', 'lastG'];
  for (let n = 0; n < 2000; n++) {
    const id = 'v:parity' + n + '|x';
    let t = T0 + Math.floor(rand() * 30 * DAY);
    clock.set(t); M.introduce(id);
    let s = v1Baseline.newState(t);
    const steps = 1 + Math.floor(rand() * 15);
    for (let k = 0; k < steps; k++) {
      t += Math.floor(rand() * rand() * 40 * DAY) + (rand() < 0.2 ? 0 : 60e3);
      const g1 = Math.floor(rand() * 3);            // V1 grades 0/1/2
      clock.set(t); M.grade(id, g1);
      s = v1Baseline.review(s, [GRADE.again, GRADE.hard, GRADE.good][g1], t);
      const v1 = M.rec(id);
      keys.forEach(key => assert.equal(s[key], v1[key], `seq ${n} step ${k} field ${key}`));
    }
  }
});
test('parity: the flashcard engine matches V1\'s kanji deck', () => {
  const M = globalThis.__V1Model, clock = globalThis.__clock;
  if (!M || !clock) return SKIP;
  const rand = rng(9);
  for (let n = 0; n < 500; n++) {
    const key = 'r:p' + n; let s = v1Flash.newState(T0), t = T0;
    for (let k = 0; k < 10; k++) {
      t += Math.floor(rand() * 20 * DAY); const g = Math.floor(rand() * 4);
      clock.set(t); M.flashGrade(key, g); s = v1Flash.review(s, g + 1, t);
      const v1 = M.flashRec(key);
      ['iv', 'ease', 'n', 'lapses', 'due'].forEach(f => assert.equal(s[f], v1[f], `${key} ${k} ${f}`));
    }
  }
});
