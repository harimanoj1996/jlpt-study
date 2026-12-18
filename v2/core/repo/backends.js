/* Key-value backends for local mode. Async, so callers don't change when the backend does. */
export function memoryBackend() {
  const m = new Map();
  return { name: 'memory', get: async k => (m.has(k) ? m.get(k) : null), set: async (k, v) => { m.set(k, v); }, remove: async k => { m.delete(k); }, keys: async () => [...m.keys()] };
}
export function localStorageBackend(ls) {
  return {
    name: 'localStorage',
    get: async k => ls.getItem(k),
    set: async (k, v) => { try { ls.setItem(k, v); } catch (e) { throw new Error('Browser storage is full or blocked: ' + e.message); } },
    remove: async k => { ls.removeItem(k); },
    keys: async () => { const out = []; for (let i = 0; i < ls.length; i++) out.push(ls.key(i)); return out; }
  };
}

/**
 * IndexedDB backend: same key-value interface, far more room than localStorage (which holds about 5 MB,
 * roughly 25,000 answers). Default for real use. Not available in the headless test runner, so the
 * browser test page covers it.
 */
export async function indexedDbBackend(name = 'jlpt-study-v2', idb = globalThis.indexedDB) {
  if (!idb) throw new Error('IndexedDB is not available in this browser');
  const db = await new Promise((res, rej) => {
    const r = idb.open(name, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  const tx = (mode, fn) => new Promise((res, rej) => {
    const t = db.transaction('kv', mode), st = t.objectStore('kv'), req = fn(st);
    t.oncomplete = () => res(req && req.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('Storage transaction aborted'));
  });
  return {
    name: 'indexedDB',
    get: async k => { const v = await tx('readonly', s => s.get(k)); return v === undefined ? null : v; },
    set: (k, v) => tx('readwrite', s => s.put(v, k)).then(() => undefined),
    remove: k => tx('readwrite', s => s.delete(k)).then(() => undefined),
    keys: async () => (await tx('readonly', s => s.getAllKeys())).map(String)
  };
}
