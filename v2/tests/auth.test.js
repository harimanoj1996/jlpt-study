import { test, assert } from './harness.js';
import { createLocalDevAuth, checkAuth } from '../core/auth/index.js';
import { memoryBackend } from '../core/repo/backends.js';
import { isUuid } from '../core/ids.js';
import { rng } from './fixtures.js';

const mk = (b = memoryBackend()) => createLocalDevAuth({ backend: b, prefix: 'jlpt2:', random: rng(3) });

test('auth: the local provider is marked development-only and meets the interface', async () => {
  const a = await mk();
  assert.equal(a.devOnly, true); assert.ok(/not for online use/.test(a.label));
  assert.throws(() => checkAuth({ id: 'x', currentUser() {}, signIn() {}, signOut() {} }), /devOnly/);
});
test('auth: users get opaque UUIDs, not names', async () => {
  const a = await mk();
  const u = await a.createUser('Hari');
  assert.ok(isUuid(u.userId)); assert.equal(u.role, 'learner');
});
test('auth: sign in, sign out, and the session survives a reload', async () => {
  const b = memoryBackend(); const a = await mk(b);
  const u = await a.createUser('Akhila');
  assert.equal(a.currentUser(), null);
  await a.signIn(u.userId); assert.equal(a.currentUser().displayName, 'Akhila');
  const again = await mk(b); assert.equal(again.currentUser().userId, u.userId, 'remembered');
  await again.signOut(); assert.equal(again.currentUser(), null);
});
test('auth: unknown users, blank names, duplicate names and bad roles are refused', async () => {
  const a = await mk(); await a.createUser('Hari');
  await assert.rejects(() => a.signIn('00000000-0000-4000-8000-000000000000'), /Unknown/);
  await assert.rejects(() => a.createUser('  '), /name/);
  await assert.rejects(() => a.createUser('hari'), /already exists/);
  await assert.rejects(() => a.createUser('X', 'root'), /Role/);
});
test('auth: the returned user cannot be edited to change identity or role', async () => {
  const a = await mk(); const u = await a.createUser('Hari'); await a.signIn(u.userId);
  const cur = a.currentUser(); cur.role = 'admin';
  assert.equal(a.currentUser().role, 'learner');
});
