/*
 * Which reading of a kanji each curriculum word uses. Calculated from the existing word and kanji
 * data; nothing is added. When a word cannot be split confidently, no reading is credited.
 *
 *   matched       the word uses one of the kanji's listed readings exactly
 *   sound-change  a listed reading with a regular sound change (がく → がっ in 学校, ひと → びと)
 *   special       a whole-word reading (今日 きょう, 一人 ひとり): no single kanji is credited
 *   unlisted      a single-kanji word whose reading is not in the kanji's list (行う おこなう)
 */
import { isKanji } from '../util.js';
import { toHira } from './text.js';

const VOICE = { か:'が',き:'ぎ',く:'ぐ',け:'げ',こ:'ご',さ:'ざ',し:'じ',す:'ず',せ:'ぜ',そ:'ぞ',た:'だ',ち:'じ',つ:'ず',て:'で',と:'ど',は:'ば',ひ:'び',ふ:'ぶ',へ:'べ',ほ:'ぼ' };
const SEMI = { は:'ぱ',ひ:'ぴ',ふ:'ぷ',へ:'ぺ',ほ:'ぽ' };

/** "まな(ぶ)・い(きる)" / "ガク・ゴウ" → [{ key, type, label }] */
export function parseReadings(kun, on) {
  const out = [];
  const split = s => (s || '').split(/[・、,，\s]+/).map(x => x.trim()).filter(Boolean);
  split(on).forEach(r => { const key = toHira(r.replace(/[^ぁ-ゖァ-ヶー]/g, '')); if (key) out.push({ key, type: 'on', label: r }); });
  split(kun).forEach(r => { const key = r.replace(/[（(].*$/, '').replace(/[.\-].*$/, '').replace(/[^ぁ-ゖ]/g, ''); if (key) out.push({ key, type: 'kun', label: r }); });
  const seen = new Set();
  return out.filter(r => { const k = r.type + ':' + r.key; if (seen.has(k)) return false; seen.add(k); return true; });
}
export const readingId = r => `${r.type}:${r.key}`;

/** Spellings of a reading in a word: as listed, voiced (not at the start of a word), or with a small っ. */
function forms(key, first, last) {
  const fs = [{ text: key, change: false }];
  if (!first) { if (VOICE[key[0]]) fs.push({ text: VOICE[key[0]] + key.slice(1), change: true }); if (SEMI[key[0]]) fs.push({ text: SEMI[key[0]] + key.slice(1), change: true }); }
  if (!last && key.length > 1 && /[つくちき]$/.test(key)) fs.push({ text: key.slice(0, -1) + 'っ', change: true });
  return fs;
}

/** Splits one word's kana across its kanji. readingsOf(ch) → parsed readings, or null for a kanji not in the catalog. */
export function alignWord(word, kana, readingsOf) {
  const w = [...word.replace(/^〜/, '')], k = toHira(kana.replace(/^〜/, ''));
  const memo = new Map();
  function dfs(i, p) {
    const key = i + ',' + p;
    if (memo.has(key)) return memo.get(key);
    let best = null;
    if (i === w.length) best = p === k.length ? { cost: 0, parts: [] } : null;
    else if (!isKanji(w[i])) {
      if (toHira(w[i]) === k[p]) { const r = dfs(i + 1, p + 1); if (r) best = r; }
    } else {
      const cands = [];
      (readingsOf(w[i]) || []).forEach(r => forms(r.key, i === 0, i === w.length - 1).forEach(f => { if (k.startsWith(f.text, p)) cands.push({ len: f.text.length, cost: f.change ? 1 : 0, part: { ch: w[i], reading: r, sound: f.text, change: f.change } }); }));
      for (let len = 1; len <= Math.min(5, k.length - p); len++) cands.push({ len, cost: 10, part: { ch: w[i], reading: null, sound: k.slice(p, p + len) } });
      for (const c of cands) {
        const r = dfs(i + 1, p + c.len);
        if (r && (!best || r.cost + c.cost < best.cost)) best = { cost: r.cost + c.cost, parts: [c.part, ...r.parts] };
      }
    }
    memo.set(key, best);
    return best;
  }
  const res = dfs(0, 0);
  // Kanji outside the course have no listed readings; they are "unknown" and don't make the word special.
  // A course kanji whose reading can't be explained does: then no kanji in the word is credited.
  const courseKanji = w.filter(ch => isKanji(ch) && readingsOf(ch)).length;
  if (!res) return w.filter(isKanji).map(ch => ({ ch, kind: !readingsOf(ch) ? 'unknown' : courseKanji > 1 ? 'special' : 'unlisted', reading: null, sound: null }));
  const wild = res.parts.some(p => !p.reading && readingsOf(p.ch));
  return res.parts.map(p => {
    if (!readingsOf(p.ch)) return { ch: p.ch, kind: 'unknown', reading: null, sound: p.sound };
    if (wild && (courseKanji > 1 || w.filter(isKanji).length > 1)) return { ch: p.ch, kind: 'special', reading: null, sound: null };
    if (!p.reading) return { ch: p.ch, kind: readingsOf(p.ch) ? 'unlisted' : 'unknown', reading: null, sound: p.sound };
    return { ch: p.ch, kind: p.change ? 'sound-change' : 'matched', reading: readingId(p.reading), sound: p.sound };
  });
}

/**
 * For every catalog kanji: its readings, and for each curriculum word containing it, which reading the
 * word uses. Also the first lesson (in course order) where each reading appears: that is where it is taught.
 */
export function buildKanjiLinks(cat) {
  const kanji = cat.items.filter(i => i.type === 'kanji');
  const R = {}; kanji.forEach(k => { R[k.ch] = parseReadings(k.kun, k.on); });
  const readingsOf = ch => R[ch] || null;
  const order = {}; cat.lessons.forEach((l, i) => { order[l.id] = i; });
  const byWord = {}, flags = [];
  const links = {};
  kanji.forEach(k => { links[k.id] = { readings: R[k.ch].map(r => ({ ...r, id: readingId(r), words: [], taughtIn: null })), words: [] }; });
  cat.items.filter(i => i.type === 'vocab' && i.hasKanji).forEach(v => {
    const parts = alignWord(v.word, v.kana, readingsOf);
    byWord[v.id] = parts;
    parts.forEach(p => {
      const kid = 'k:' + p.ch, L = links[kid];
      if (!L) return;
      L.words.push({ word: v.id, kind: p.kind, reading: p.reading, sound: p.sound });
      if (p.reading) {
        const r = L.readings.find(x => x.id === p.reading);
        r.words.push(v.id);
        if (v.lesson && (r.taughtIn == null || order[v.lesson] < order[r.taughtIn])) r.taughtIn = v.lesson;
      } else if (p.kind === 'special' || p.kind === 'unlisted') {
        flags.push({ kind: 'reading-' + p.kind, id: v.id, detail: `${v.word} (${v.kana}): ${p.kind === 'special' ? 'whole-word reading; no reading credited to ' + p.ch : `the reading of ${p.ch} here is not in its listed readings`}.` });
      }
    });
  });
  return { links, byWord, flags: [...new Map(flags.map(f => [f.id + f.detail, f])).values()], order };
}
