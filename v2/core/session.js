/*
 * A session ties one signed-in user to their own repository and to the shared content.
 * The learning engine receives a session and never reaches storage or auth directly.
 */
import { createLocalUserRepo } from './repo/user-repo.js';

export function openSession({ user, backend, config, content, engine, newId, clock = () => Date.now() }) {
  if (!user || !user.userId) throw new Error('Sign in first');
  const repo = createLocalUserRepo({ backend, prefix: config.app.storage.prefix, userId: user.userId, defaults: config.app.userDefaults });
  return Object.freeze({ user: Object.freeze({ ...user }), repo, content, engine, config, newId, now: clock });
}
