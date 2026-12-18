/*
 * UserRepository: one signed-in user's private data. The user id is fixed when the repository is
 * created, and no method accepts another user's id, so code holding user A's repository cannot
 * reach user B's data. A hosted version enforces the same rule in the database (row-level security).
 *
 * Interface:
 *   userId
 *   getSettings() / saveSettings(patch)
 *   appendEvents(events)  → { added, skipped }   idempotent: the same event twice is skipped;
 *                                                 a different event reusing an id is an error
 *   readEvents({ kinds?, since? })
 *   exportData()          → self-describing JSON for this user only
 *   importData(obj, { allowOtherUser? }) → { added, skipped }  merges; never deletes
 *   deleteAll()
 *   usage()
 */
import { checkEvent, canonical } from '../events.js';
import { dayKey } from '../util.js';
import { isUuid } from '../ids.js';

export const EXPORT_KIND = 'jlpt-study-v2-user';
export const EXPORT_VERSION = 1;
const monthOf = t => dayKey(t).slice(0, 7);

export function createLocalUserRepo({ backend, prefix, userId, defaults }) {
  if (!isUuid(userId)) throw new Error('A valid user id is required');
  const base = `${prefix}u:${userId}:`;
  const own = k => { if (!k.startsWith(base)) throw new Error(`Refusing to touch a key outside this user's space: ${k}`); return k; };
  const get = k => backend.get(own(k)), set = (k, v) => backend.set(own(k), v), remove = k => backend.remove(own(k));
  const SETTINGS = base + 'settings', EV = m => `${base}ev:${m}`;
  const months = async () => (await backend.keys()).filter(k => k.startsWith(base + 'ev:')).map(k => k.slice(-7)).sort();

  let index = null; // id → canonical text, loaded once
  async function loadIndex() {
    if (index) return index;
    index = new Map();
    for (const m of await months()) JSON.parse((await get(EV(m))) || '[]').forEach(e => index.set(e.id, canonical(e)));
    return index;
  }

  const repo = {
    userId,
    async getSettings() { return { ...defaults, ...JSON.parse((await get(SETTINGS)) || '{}') }; },
    async saveSettings(patch, now = Date.now()) {
      const allowed = Object.keys(defaults);
      const bad = Object.keys(patch).filter(k => !allowed.includes(k));
      if (bad.length) throw new Error('Unknown settings: ' + bad.join(', '));
      const cur = JSON.parse((await get(SETTINGS)) || '{}');
      const next = { ...cur, ...patch, updatedAt: now };
      await set(SETTINGS, JSON.stringify(next));
      return { ...defaults, ...next };
    },
    async appendEvents(events) {
      events.forEach((e, i) => { const p = checkEvent(e); if (p.length) throw new Error(`Event ${i}: ${p.join(', ')}`); });
      const idx = await loadIndex();
      const fresh = [], seen = new Map();
      let skipped = 0;
      for (const e of events) {
        const c = canonical(e), prev = idx.get(e.id) || seen.get(e.id);
        if (prev === c) { skipped++; continue; }
        if (prev) throw new Error(`Event ${e.id} already exists with different content; events are immutable`);
        seen.set(e.id, c); fresh.push(e);
      }
      const byMonth = {};
      fresh.forEach(e => { (byMonth[monthOf(e.t)] = byMonth[monthOf(e.t)] || []).push(e); });
      for (const [m, evs] of Object.entries(byMonth)) {
        const cur = JSON.parse((await get(EV(m))) || '[]');
        cur.push(...evs); cur.sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
        await set(EV(m), JSON.stringify(cur));
      }
      fresh.forEach(e => idx.set(e.id, seen.get(e.id)));
      return { added: fresh.length, skipped };
    },
    async readEvents({ kinds, since } = {}) {
      const out = [];
      for (const m of await months()) {
        if (since != null && m < monthOf(since)) continue;
        JSON.parse((await get(EV(m))) || '[]').forEach(e => { if ((!kinds || kinds.includes(e.kind)) && (since == null || e.t >= since)) out.push(Object.freeze(e)); });
      }
      return out.sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
    },
    async exportData(now = Date.now()) {
      return { kind: EXPORT_KIND, version: EXPORT_VERSION, exportedAt: now, userId, settings: JSON.parse((await get(SETTINGS)) || '{}'), events: await repo.readEvents() };
    },
    async importData(obj, { allowOtherUser = false } = {}) {
      if (!obj || obj.kind !== EXPORT_KIND) throw new Error('Not a V2 user export (V1 backups are not imported in this build)');
      if (obj.version !== EXPORT_VERSION) throw new Error(`Unsupported export version ${obj.version}`);
      if (obj.userId !== userId && !allowOtherUser) throw new Error('This export belongs to a different user');
      if (!Array.isArray(obj.events)) throw new Error('Export has no event list');
      obj.events.forEach((e, i) => { const p = checkEvent(e); if (p.length) throw new Error(`Event ${i}: ${p.join(', ')}`); });
      const res = await repo.appendEvents(obj.events);
      const s = obj.settings || {};
      const cur = JSON.parse((await get(SETTINGS)) || '{}');
      if (Object.keys(s).length && !((cur.updatedAt || 0) >= (s.updatedAt || 0))) {
        const patch = Object.fromEntries(Object.entries(s).filter(([k]) => k in defaults));
        await set(SETTINGS, JSON.stringify({ ...cur, ...patch, updatedAt: s.updatedAt || 0 }));
      }
      return res;
    },
    async deleteAll() {
      for (const k of (await backend.keys()).filter(k => k.startsWith(base))) await remove(k);
      index = null;
    },
    async usage() {
      let bytes = 0, keys = 0;
      for (const k of (await backend.keys()).filter(k => k.startsWith(base))) { bytes += (k.length + ((await backend.get(k)) || '').length) * 2; keys++; }
      return { bytes, keys };
    }
  };
  return repo;
}
