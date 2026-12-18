/* Tests that need a real browser (IndexedDB). They skip in the headless runner. */
import { test, assert, SKIP } from './harness.js';
import { indexedDbBackend } from '../core/repo/backends.js';
import { createLocalUserRepo } from '../core/repo/user-repo.js';
import { makeEvent } from '../core/events.js';
import { ids } from './fixtures.js';

const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222';
const defaults = { examDate: '2027-07-04', dailyMinutes: 65, showRomaji: false, showFurigana: true };

test('indexedDB: user repositories work the same, stay isolated, and are replay-safe', async () => {
  if (!globalThis.indexedDB) return SKIP;
  const name = 'jlpt-v2-test-' + Date.now();
  const b = await indexedDbBackend(name), id = ids(21);
  const a = createLocalUserRepo({ backend: b, prefix: 'jlpt2:', userId: A, defaults }), bb = createLocalUserRepo({ backend: b, prefix: 'jlpt2:', userId: B, defaults });
  const e = makeEvent('review', { item: 'x', grade: 3, correct: true }, { newId: id, now: Date.now() });
  assert.deepEqual(await a.appendEvents([e, e]), { added: 1, skipped: 1 });
  assert.equal((await bb.readEvents()).length, 0);
  await a.saveSettings({ dailyMinutes: 30 });
  const again = createLocalUserRepo({ backend: await indexedDbBackend(name), prefix: 'jlpt2:', userId: A, defaults });
  assert.equal((await again.readEvents()).length, 1, 'survives reopening');
  assert.equal((await again.getSettings()).dailyMinutes, 30);
  await new Promise(r => { const d = indexedDB.deleteDatabase(name); d.onsuccess = d.onerror = d.onblocked = r; });
});
