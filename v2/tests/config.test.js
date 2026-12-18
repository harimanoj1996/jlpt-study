import { test, assert } from './harness.js';
import { loadConfig, validateConfig, ConfigError } from '../core/config.js';
import { readConfigJson } from './fixtures.js';
import { clone } from '../core/util.js';

test('config: the real config files load and pass validation', async () => {
  const c = await loadConfig(readConfigJson);
  assert.equal(c.app.scheduler.default, 'v1-baseline');
  assert.ok(Object.isFrozen(c.app.userDefaults), 'config is frozen');
  assert.equal(c.app.profiles, undefined, 'no hard-coded people in config');
  assert.equal(c.app.auth.provider, 'local-dev');
});
test('config: FSRS is not the default scheduler and users cannot switch yet', async () => {
  const c = await loadConfig(readConfigJson);
  assert.ok(c.app.scheduler.default !== 'fsrs');
  assert.equal(c.app.scheduler.userCanSwitch, false);
});
test('config: V2 storage prefix cannot overlap V1 keys, and V1 must stay read-only', async () => {
  const app = clone(await readConfigJson('app'));
  app.storage.prefix = 'jlpt-study-';
  assert.ok(validateConfig('app', app).some(p => /overlap/.test(p)));
  const app2 = clone(await readConfigJson('app')); app2.v1.readOnly = false;
  assert.ok(validateConfig('app', app2).some(p => /readOnly/.test(p)));
});
test('config: exam rules must add up (overall max = sum of sections, min ≤ max)', async () => {
  const ex = clone(await readConfigJson('jlpt-n4-exam'));
  ex.overall.max = 200;
  assert.ok(validateConfig('jlpt-n4-exam', ex).some(p => /sum of section/.test(p)));
  const ex2 = clone(await readConfigJson('jlpt-n4-exam')); ex2.scoringSections[1].min = 70;
  assert.ok(validateConfig('jlpt-n4-exam', ex2).some(p => /between 0 and max/.test(p)));
  const ex3 = clone(await readConfigJson('jlpt-n4-exam')); ex3.scoringSections[0].booklets.push('nope');
  assert.ok(validateConfig('jlpt-n4-exam', ex3).some(p => /unknown booklet/.test(p)));
});
test('config: status gaps must rise and planner rows must fall', async () => {
  const st = clone(await readConfigJson('status')); st.retainedGapDays = 30;
  assert.ok(validateConfig('status', st).length > 0);
  const pl = clone(await readConfigJson('planner')); pl.allowance.reverse();
  assert.ok(validateConfig('planner', pl).length > 0);
});
test('config: a bad file stops loading with a clear error', async () => {
  await assert.rejects(() => loadConfig(async n => (n === 'status' ? { leechLapses: -1 } : readConfigJson(n))), /status\.json/);
  try { await loadConfig(async n => (n === 'app' ? {} : readConfigJson(n))); } catch (e) { assert.ok(e instanceof ConfigError); assert.equal(e.file, 'app'); }
});
