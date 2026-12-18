import { test, assert } from './harness.js';
import { itemStatus, statusCounts } from '../core/evidence.js';
import { readConfigJson } from './fixtures.js';
import { DAY } from '../core/util.js';

const T0 = new Date('2026-10-01T09:00:00').getTime();
const ev = (d, correct, qtype = null) => ({ t: T0 + d * DAY, item: 'x', grade: correct ? 3 : 1, correct, qtype });
const cfg = () => readConfigJson('status');
const at = d => T0 + d * DAY;

test('status: never answered → new', async () => assert.equal(itemStatus([], await cfg(), at(0)), 'new'));
test('status: correct only on the same day → learning (no gap yet)', async () => {
  assert.equal(itemStatus([ev(0, true), ev(0.01, true), ev(0.02, true)], await cfg(), at(0.1)), 'learning');
});
test('status: correct after a 1-day gap → reviewing', async () => {
  assert.equal(itemStatus([ev(0, true), ev(1, true)], await cfg(), at(1)), 'reviewing');
});
test('status: correct after a 7-day gap → retained', async () => {
  assert.equal(itemStatus([ev(0, true), ev(1, true), ev(8, true)], await cfg(), at(8)), 'retained');
});
test('status: last answer wrong → learning, whatever came before', async () => {
  assert.equal(itemStatus([ev(0, true), ev(10, true), ev(40, false)], await cfg(), at(40)), 'learning');
});
test('status: a miss resets the evidence; the gap after a miss is measured from the miss', async () => {
  const c = await cfg();
  assert.equal(itemStatus([ev(0, true), ev(30, true), ev(31, false), ev(31.1, true)], c, at(32)), 'learning');
  assert.equal(itemStatus([ev(0, true), ev(31, false), ev(39, true)], c, at(39)), 'retained');
});
test('status: mastered needs a 21-day gap AND two question types', async () => {
  const c = await cfg();
  assert.equal(itemStatus([ev(0, true, 'meaning'), ev(1, true, 'meaning'), ev(25, true, 'meaning')], c, at(25)), 'retained');
  assert.equal(itemStatus([ev(0, true, 'meaning'), ev(1, true, 'reading'), ev(25, true, 'meaning')], c, at(25)), 'mastered');
});
test('status: answers imported from V1 (no question type) can never reach mastered', async () => {
  const c = await cfg();
  const v1 = [ev(0, true), ev(3, true), ev(10, true), ev(40, true), ev(100, true)];
  assert.equal(itemStatus(v1, c, at(100)), 'retained');
});
test('status: 3 missed days within 14 days → leech; misses on the same day count once', async () => {
  const c = await cfg();
  assert.equal(itemStatus([ev(0, false), ev(3, false), ev(6, false), ev(7, true)], c, at(7)), 'leech');
  assert.equal(itemStatus([ev(0, false), ev(0.1, false), ev(0.2, false), ev(1, true)], c, at(1)), 'learning');
  assert.notEqual(itemStatus([ev(0, false), ev(3, false), ev(6, false), ev(7, true)], c, at(30)), 'leech', 'old misses age out');
});
test('status: counts cover every requested item', async () => {
  const log = [ev(0, true), ev(1, true)].map(e => ({ ...e, item: 'a' }));
  const n = statusCounts(['a', 'b'], log, await cfg(), at(1));
  assert.equal(n.reviewing, 1); assert.equal(n.new, 1);
});
