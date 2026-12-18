/* Unique ids. Uses the browser's crypto.randomUUID when present; otherwise a v4-format id from a supplied random source. */
export function makeIdGenerator(random = Math.random) {
  if (random === Math.random && globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') return () => globalThis.crypto.randomUUID();
  const hex = n => Array.from({ length: n }, () => Math.floor(random() * 16).toString(16)).join('');
  return () => `${hex(8)}-${hex(4)}-4${hex(3)}-${'89ab'[Math.floor(random() * 4)]}${hex(3)}-${hex(12)}`;
}
export const isUuid = s => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(s || '');
