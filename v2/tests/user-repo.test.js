import { test, assert } from './harness.js';
import { createLocalUserRepo } from '../core/repo/user-repo.js';
import { memoryBackend, localStorageBackend } from '../core/repo/backends.js';
import { makeEvent, checkEvent } from '../core/events.js';
import { ids, fakeLocalStorage } from './fixtures.js';
import { DAY } from '../core/util.js';

const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222';
const defaults = { examDate: '2027-07-04', dailyMinutes: 65, showRomaji: false, showFurigana: true };
const T0 = new Date('2026-12-30T09:00:00').getTime();
const repoFor = (backend, userId) => createLocalUserRepo({ backend, prefix: 'jlpt2:', userId, defaults });
const rev = (newId, t, item, grade = 3) => makeEvent('review', { item, grade, correct: grade > 1, qtype: 'meaning' }, { newId, now: t });

// ---------- isolation ----------
test('isolation: one user\'s events are invisible to the other', async () => {
  const b = memoryBackend(), id = ids(1);
  const a = repoFor(b, A), bb = repoFor(b, B);
  await a.appendEvents([rev(id, T0, 'v:x|x')]);
  assert.equal((await a.readEvents()).length, 1);
  assert.equal((await bb.readEvents()).length, 0);
});
test('isolation: settings (exam date, preferences) are per user', async () => {
  const b = memoryBackend(); const a = repoFor(b, A), bb = repoFor(b, B);
  await a.saveSettings({ examDate: '2027-12-05' });
  assert.equal((await a.getSettings()).examDate, '2027-12-05');
  assert.equal((await bb.getSettings()).examDate, '2027-07-04');
});
test('isolation: an export contains only that user\'s data', async () => {
  const b = memoryBackend(), id = ids(2);
  const a = repoFor(b, A), bb = repoFor(b, B);
  await a.appendEvents([rev(id, T0, 'a1')]); await bb.appendEvents([rev(id, T0, 'b1'), rev(id, T0 + 1, 'b2')]);
  const ex = await a.exportData(T0);
  assert.equal(ex.userId, A); assert.deepEqual(ex.events.map(e => e.item), ['a1']);
});
test('isolation: deleting one user leaves the other untouched', async () => {
  const b = memoryBackend(), id = ids(3);
  const a = repoFor(b, A), bb = repoFor(b, B);
  await a.appendEvents([rev(id, T0, 'a1')]); await bb.appendEvents([rev(id, T0, 'b1')]); await bb.saveSettings({ dailyMinutes: 40 });
  await a.deleteAll();
  assert.equal((await a.readEvents()).length, 0);
  assert.equal((await bb.readEvents()).length, 1); assert.equal((await bb.getSettings()).dailyMinutes, 40);
});
test('isolation: a repository only writes keys inside its own user space', async () => {
  const ls = fakeLocalStorage({ 'jlpt-study-v2-hari': 'V1 DATA' }); const b = localStorageBackend(ls), id = ids(4);
  const a = repoFor(b, A); await a.appendEvents([rev(id, T0, 'a1')]); await a.saveSettings({ showRomaji: true });
  const keys = Object.keys(ls._m);
  assert.ok(keys.filter(k => k !== 'jlpt-study-v2-hari').every(k => k.startsWith(`jlpt2:u:${A}:`)), keys.join());
  assert.equal(ls._m['jlpt-study-v2-hari'], 'V1 DATA', 'V1 data untouched');
});
test('isolation: a repository cannot be created without a valid user id', () => {
  assert.throws(() => repoFor(memoryBackend(), 'hari'), /valid user id/);
  assert.throws(() => repoFor(memoryBackend(), `${A}:../${B}`), /valid user id/);
});

// ---------- events: unique, immutable, replay-safe ----------
test('events: every event gets a unique id', () => {
  const id = ids(5); const seen = new Set();
  for (let i = 0; i < 5000; i++) seen.add(rev(id, T0 + i, 'x').id);
  assert.equal(seen.size, 5000);
});
test('events: appending the same events again adds nothing (replay-safe)', async () => {
  const r = repoFor(memoryBackend(), A), id = ids(6);
  const evs = [rev(id, T0, 'a'), rev(id, T0 + DAY, 'a', 1), rev(id, T0 + 40 * DAY, 'b')];
  assert.deepEqual(await r.appendEvents(evs), { added: 3, skipped: 0 });
  assert.deepEqual(await r.appendEvents(evs), { added: 0, skipped: 3 });
  assert.deepEqual(await r.appendEvents([...evs, ...evs]), { added: 0, skipped: 6 });
  assert.equal((await r.readEvents()).length, 3);
});
test('events: a different event reusing an existing id is refused (immutability)', async () => {
  const r = repoFor(memoryBackend(), A), id = ids(7);
  const e = rev(id, T0, 'a');
  await r.appendEvents([e]);
  await assert.rejects(() => r.appendEvents([{ ...e, grade: 1, correct: false }]), /immutable/);
  assert.equal((await r.readEvents())[0].grade, 3);
});
test('events: events are frozen once made and when read back', async () => {
  const r = repoFor(memoryBackend(), A), id = ids(8);
  const e = rev(id, T0, 'a'); assert.ok(Object.isFrozen(e));
  await r.appendEvents([e]);
  assert.ok(Object.isFrozen((await r.readEvents())[0]));
});
test('events: invalid events are rejected and nothing from the batch is stored', async () => {
  const r = repoFor(memoryBackend(), A), id = ids(9);
  await assert.rejects(() => r.appendEvents([rev(id, T0, 'a'), { id: 'nope', kind: 'review', t: T0, v: 1 }]), /Event 1/);
  assert.equal((await r.readEvents()).length, 0);
  assert.ok(checkEvent({ ...rev(id, T0, 'a'), grade: 3, correct: false }).length > 0);
  assert.ok(checkEvent({ ...rev(id, T0, 'a'), qtype: 'telepathy' }).length > 0);
});
test('events: read back in time order across months, with kind and since filters', async () => {
  const r = repoFor(memoryBackend(), A), id = ids(10);
  const jan = new Date('2027-01-03T10:00:00').getTime();
  await r.appendEvents([rev(id, jan, 'c'), rev(id, T0, 'a'), makeEvent('lesson', { lesson: 't1-l1', score: 1 }, { newId: id, now: T0 + 5 })]);
  assert.deepEqual((await r.readEvents()).map(e => e.kind + ':' + (e.item || e.lesson)), ['review:a', 'lesson:t1-l1', 'review:c']);
  assert.equal((await r.readEvents({ kinds: ['review'] })).length, 2);
  assert.equal((await r.readEvents({ since: jan })).length, 1);
});

// ---------- export / import ----------
test('export/import: round trip into a fresh store restores everything exactly', async () => {
  const id = ids(11); const a = repoFor(memoryBackend(), A);
  await a.appendEvents([rev(id, T0, 'a'), rev(id, T0 + DAY, 'b', 1)]); await a.saveSettings({ examDate: '2027-12-05' }, T0);
  const dump = JSON.parse(JSON.stringify(await a.exportData(T0)));
  const fresh = repoFor(memoryBackend(), A);
  assert.deepEqual(await fresh.importData(dump), { added: 2, skipped: 0 });
  assert.deepEqual(await fresh.exportData(T0), dump);
});
test('export/import: importing the same file twice changes nothing the second time', async () => {
  const id = ids(12); const a = repoFor(memoryBackend(), A);
  await a.appendEvents([rev(id, T0, 'a')]);
  const dump = await a.exportData(T0), r = repoFor(memoryBackend(), A);
  await r.importData(dump);
  assert.deepEqual(await r.importData(dump), { added: 0, skipped: 1 });
});
test('export/import: merging keeps events from both sides', async () => {
  const id = ids(13); const laptop = repoFor(memoryBackend(), A), phone = repoFor(memoryBackend(), A);
  await laptop.appendEvents([rev(id, T0, 'a')]); await phone.appendEvents([rev(id, T0 + 1, 'b')]);
  await laptop.importData(await phone.exportData());
  assert.deepEqual((await laptop.readEvents()).map(e => e.item), ['a', 'b']);
});
test('export/import: another user\'s export, V1 backups and tampered files are refused', async () => {
  const id = ids(14); const a = repoFor(memoryBackend(), A), bb = repoFor(memoryBackend(), B);
  await bb.appendEvents([rev(id, T0, 'b')]);
  const bDump = await bb.exportData();
  await assert.rejects(() => a.importData(bDump), /different user/);
  await assert.rejects(() => a.importData({ v: 1, items: {} }), /Not a V2 user export/);
  const bad = JSON.parse(JSON.stringify(bDump)); bad.userId = A; bad.events[0].grade = 9;
  await assert.rejects(() => a.importData(bad), /Event 0/);
  assert.equal((await a.readEvents()).length, 0);
});
test('settings: unknown keys are refused; newer settings win on import', async () => {
  const a = repoFor(memoryBackend(), A);
  await assert.rejects(() => a.saveSettings({ isAdmin: true }), /Unknown settings/);
  await a.saveSettings({ dailyMinutes: 50 }, T0 + 10);
  const r = repoFor(memoryBackend(), A); await r.saveSettings({ dailyMinutes: 80 }, T0);
  await r.importData(await a.exportData());
  assert.equal((await r.getSettings()).dailyMinutes, 50);
});
