import { test, assert } from './harness.js';
import { evaluateScores, totalMinutes, rawPercent } from '../core/exam.js';
import { readConfigJson } from './fixtures.js';

const rules = () => readConfigJson('jlpt-n4-exam');

test('exam: booklet times add up to 115 minutes (25 + 55 + 35)', async () => {
  assert.equal(totalMinutes(await rules()), 115);
});
test('exam: passing both sections and the total passes', async () => {
  const r = evaluateScores(await rules(), { lkReading: 71, listening: 19 });
  assert.equal(r.total, 90); assert.equal(r.pass, true);
});
test('exam: one point short of the total fails, even with both section minimums met', async () => {
  const r = evaluateScores(await rules(), { lkReading: 70, listening: 19 });
  assert.equal(r.pass, false); assert.deepEqual(r.failed, ['overall']);
});
test('exam: Listening below 19 fails however high the written score is', async () => {
  const r = evaluateScores(await rules(), { lkReading: 120, listening: 18 });
  assert.equal(r.total, 138); assert.equal(r.pass, false); assert.deepEqual(r.failed, ['listening']);
});
test('exam: written section below 38 fails', async () => {
  const r = evaluateScores(await rules(), { lkReading: 37, listening: 60 });
  assert.equal(r.pass, false); assert.deepEqual(r.failed, ['lkReading']);
});
test('exam: section minimums are inclusive (38 and 19 count as met)', async () => {
  const r = evaluateScores(await rules(), { lkReading: 38, listening: 19 });
  assert.equal(r.sections.every(s => s.pass), true); assert.deepEqual(r.failed, ['overall']);
});
test('exam: missing or out-of-range scores are refused, not guessed', async () => {
  const R = await rules();
  assert.throws(() => evaluateScores(R, { lkReading: 80 }), /Missing score/);
  assert.throws(() => evaluateScores(R, { lkReading: 121, listening: 30 }), /between 0 and 120/);
  assert.throws(() => evaluateScores(R, { lkReading: 50, listening: -1 }), /between 0 and 60/);
});
test('exam: changing the rules file changes the verdict (rules are data, not code)', async () => {
  const R = JSON.parse(JSON.stringify(await rules())); R.overall.pass = 100;
  assert.equal(evaluateScores(R, { lkReading: 71, listening: 19 }).pass, false);
});
test('exam: raw percentage is reported as-is, never converted to official points', () => {
  assert.equal(rawPercent(17, 28), 60.7);
  assert.equal(rawPercent(0, 0), null);
});
