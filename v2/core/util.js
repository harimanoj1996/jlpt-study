/* Small shared helpers. No DOM, no globals: safe to use in tests. */
export const DAY = 864e5, HOUR = 36e5, MIN = 6e4;

export function deepFreeze(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    Object.values(o).forEach(deepFreeze);
  }
  return o;
}

export const clone = o => JSON.parse(JSON.stringify(o));

/** Local calendar day as YYYY-MM-DD (same rule as V1's dayKey). */
export function dayKey(t) {
  const d = new Date(t);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

/** FNV-1a 32-bit hash as 8 hex chars, for stable ids of content that has none. */
export function hash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}

const KANJI_RE = /[㐀-䶿一-鿿豈-﫿々]/;
export const isKanji = ch => KANJI_RE.test(ch);
export const hasKanji = s => KANJI_RE.test(s || '');
