import { test, assert } from './harness.js';
import { createFileContentRepo } from '../core/repo/content-repo.js';
import { config } from './fixtures.js';

test('content repo: both users read the same, frozen curriculum', async () => {
  const c = createFileContentRepo({ globals: globalThis, config: await config() });
  assert.ok(Object.isFrozen(c.getCatalog()));
  assert.equal(c.getCatalog(), c.getCatalog());
  assert.equal(c.getAppSettings().exam.overall.pass, 90);
});
test('content repo: learners cannot write content; admins get "not available in file mode"', async () => {
  const c = createFileContentRepo({ globals: globalThis, config: await config() });
  await assert.rejects(() => c.saveDraft({ role: 'learner' }), /admin only/);
  await assert.rejects(() => c.approve(null), /admin only/);
  await assert.rejects(() => c.saveDraft({ role: 'admin' }), /not available in local file mode/);
});
