/* Shared fixtures. Config is read from the real files, so tests check what the app actually uses. */
import { loadConfig } from '../core/config.js';
import { makeIdGenerator } from '../core/ids.js';
export const CONFIG_NAMES = ['app', 'jlpt-n4-exam', 'status', 'planner'];
export async function readConfigJson(name) { return globalThis.__readJson(`v2/config/${name}.json`); }
export const config = () => loadConfig(readConfigJson);
/** A seeded random generator, so "random" tests are repeatable. */
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const ids = (seed = 1) => makeIdGenerator(rng(seed));
export function fakeLocalStorage(init = {}) {
  const m = { ...init };
  return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; }, key: i => Object.keys(m)[i] ?? null, get length() { return Object.keys(m).length; }, _m: m };
}
