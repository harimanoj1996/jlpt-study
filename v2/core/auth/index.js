/*
 * Authentication interface. The rest of the app only ever sees:
 *   currentUser()  → { userId, displayName, role } | null
 *   signIn(arg), signOut(), listUsers?() and createUser?() (local dev only)
 *   devOnly: true for providers that must never be used online
 * A hosted provider (e.g. Supabase) implements the same members later.
 */
import { makeIdGenerator, isUuid } from '../ids.js';

export function checkAuth(a) {
  const missing = ['id', 'currentUser', 'signIn', 'signOut'].filter(k => !a || a[k] == null);
  if (missing.length) throw new Error('Auth provider is missing: ' + missing.join(', '));
  if (typeof a.devOnly !== 'boolean') throw new Error('Auth provider must say whether it is devOnly');
  return a;
}

/*
 * ⚠ DEVELOPMENT ONLY. No passwords: anyone using this browser can pick any local user.
 * It exists so two people can test separate accounts on one machine. Never deploy it.
 */
export async function createLocalDevAuth({ backend, prefix, random }) {
  const KEY = prefix + 'dev:users', CUR = prefix + 'dev:current';
  const newId = makeIdGenerator(random);
  const read = async () => JSON.parse((await backend.get(KEY)) || '[]');
  let current = null;
  const curId = await backend.get(CUR);
  if (curId) current = (await read()).find(u => u.userId === curId) || null;
  return checkAuth({
    id: 'local-dev', devOnly: true,
    label: 'Local development sign-in (no passwords, not for online use)',
    currentUser: () => (current ? { ...current } : null),
    async listUsers() { return (await read()).map(u => ({ ...u })); },
    async createUser(displayName, role = 'learner') {
      const name = String(displayName || '').trim();
      if (!name) throw new Error('A name is required');
      if (!['learner', 'admin'].includes(role)) throw new Error('Role must be learner or admin');
      const users = await read();
      if (users.some(u => u.displayName.toLowerCase() === name.toLowerCase())) throw new Error(`A user called "${name}" already exists`);
      const u = { userId: newId(), displayName: name, role };
      users.push(u); await backend.set(KEY, JSON.stringify(users));
      return { ...u };
    },
    async signIn(userId) {
      if (!isUuid(userId)) throw new Error('Unknown user');
      const u = (await read()).find(x => x.userId === userId);
      if (!u) throw new Error('Unknown user');
      current = u; await backend.set(CUR, userId);
      return { ...u };
    },
    async signOut() { current = null; await backend.remove(CUR); }
  });
}
