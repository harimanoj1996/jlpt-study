/*
 * Builds the V2 content catalog from the V1 data files, read-only.
 *
 * The lesson split, the kanji assignment and every id follow V1's model.js exactly, so progress
 * saved by V1 keeps pointing at the same items (a parity test checks this against V1 itself).
 *
 * Nothing is added here. Every item carries provenance; all V1 content starts as "unverified"
 * because its source list (the N5 CSV / PDF, an N4 list) is not yet available to check against.
 */
import { hash, hasKanji } from './util.js';

export const PROVENANCE = {
  unverified: { label: 'V1 data, not checked against a source', short: 'Unverified' },
  checked: { label: 'Checked against a named source', short: 'Source-checked' },
  supplemental: { label: 'Not in the source list (supplemental)', short: 'Supplemental' },
  draft: { label: 'Draft, waiting for your review', short: 'Draft' }
};

const MAX_LOAD = 13, MAX_W = 9;            // V1 model.js lesson-split constants
const FILES = { vocab: 'src/data/vocab.js + vocab_n4.js', grammar: 'src/data/grammar.js + grammar_n4.js', kanji: 'src/data/kanji.js + grammar_n4.js',
  kana: 'src/data/kana.js', mnemonic: 'src/data/mnemonics.js', reading: 'src/data/course.js (READINGS)', listening: 'src/data/listening.js' };

/** The V1 data globals the catalog needs. In the browser pass window; in tests, globalThis after loading the files. */
export function sourceFrom(g) {
  const need = ['VOCAB_SRC', 'GRAMMAR', 'KANJI_SRC', 'THEMES'];
  const missing = need.filter(k => !g[k]);
  if (missing.length) throw new Error('V1 data files not loaded: ' + missing.join(', '));
  return { VOCAB_SRC: g.VOCAB_SRC, GRAMMAR: g.GRAMMAR, KANJI_SRC: g.KANJI_SRC, THEMES: g.THEMES, THEME_SECTIONS: g.THEME_SECTIONS || {},
    KANA_LESSONS: g.KANA_LESSONS || [], KANJI_MNEMO_SRC: g.KANJI_MNEMO_SRC || '', READINGS: g.READINGS || [], LISTENING: g.LISTENING || [] };
}

/** overlay: { [itemId]: { prov: 'checked'|'supplemental'|..., sourceRef } } from a future source audit. Empty for now. */
export function buildCatalog(src, overlay = {}) {
  const items = [], byId = {}, lessons = [], lessonById = {}, flags = [];
  const themes = src.THEMES.map((t, i) => ({ id: t.id, no: i, lv: t.lv, title: t.title, jp: t.jp, icon: t.icon, color: t.color, lessons: [] }));
  const themeById = {}; themes.forEach(t => { themeById[t.id] = t; });
  const prov = (id, file) => Object.assign({ prov: 'unverified', file, sourceRef: null }, overlay[id] || {});
  const add = it => { items.push(it); byId[it.id] = it; return it; };

  // ---------- vocabulary + learn lessons ----------
  const KSET = new Set(['N5', 'N4'].flatMap(lv => (src.KANJI_SRC[lv] || '').split('\n').map(x => x.trim().split('|')[0]).filter(Boolean)));
  const seenK = new Set();
  const splitFrom = {};
  let sourceLines = 0;
  Object.keys(src.VOCAB_SRC).forEach(tk => {
    const th = +tk;
    const secs = []; let cur = null;
    src.VOCAB_SRC[tk].split('\n').forEach(line => {
      line = line.trim();
      if (!line) return;
      if (line.startsWith('#')) {
        const m = line.slice(1).trim().match(/^(.*?)(?:\s*@(.*))?$/);
        cur = { title: m[1].trim(), grammar: m[2] ? m[2].split(',').map(s => s.trim()).filter(Boolean) : [], words: [] };
        secs.push(cur);
        return;
      }
      const p = line.split('|');
      if (!cur) { flags.push({ kind: 'orphan-line', detail: `Theme ${th}: word line before any lesson header: ${line}` }); return; }
      cur.words.push(p.length === 2 ? [p[0], p[0], p[1]] : p);
      sourceLines++;
    });
    secs.forEach((sec, si) => {
      const baseId = `t${th}-l${si + 1}`;
      const tid = (src.THEME_SECTIONS[th] || {})[si + 1] || th, home = themeById[tid];
      const local = new Set();
      const ws = sec.words.map(w => { const nk = [...new Set([...w[0]].filter(ch => KSET.has(ch) && !seenK.has(ch) && !local.has(ch)))]; nk.forEach(ch => local.add(ch)); return { w, nk: nk.length }; });
      local.forEach(ch => seenK.add(ch));
      const load = ws.reduce((a, x) => a + 1 + x.nk, 0);
      const n = Math.max(1, Math.ceil(load / MAX_LOAD), Math.ceil(ws.length / MAX_W));
      const chunks = Array.from({ length: n }, () => []); let c = 0;
      ws.forEach(x => { const l1 = 1 + x.nk; chunks[Math.min(n - 1, Math.floor((c + l1 / 2) * n / load))].push(x.w); c += l1; });
      for (let ci = chunks.length - 1; ci >= 0; ci--) if (!chunks[ci].length) chunks.splice(ci, 1);
      const gs = sec.grammar, parts = chunks.length;
      chunks.forEach((words, pi) => {
        const id = pi === 0 ? baseId : `${baseId}-p${pi + 1}`;
        const g0 = Math.floor(gs.length * pi / parts), g1 = Math.floor(gs.length * (pi + 1) / parts);
        const l = { id, theme: tid, kind: 'learn', title: parts > 1 ? `${sec.title} · part ${pi + 1} of ${parts}` : sec.title, section: baseId,
          grammar: gs.slice(g0, g1), vocab: [], kanji: [], kana: [] };
        if (pi > 0) splitFrom[id] = baseId;
        words.forEach(([word, kana, meaning]) => {
          const vid = 'v:' + word + '|' + kana;
          if (byId[vid]) flags.push({ kind: 'merged-duplicate', id: vid, detail: `"${word}" (${kana}) appears more than once in the V1 word lists; V1 treats it as one item (first meaning kept: "${byId[vid].meaning}", other: "${meaning}").` });
          else add({ id: vid, type: 'vocab', word, kana, meaning, level: home.lv === 'N4' ? 'N4' : 'N5', theme: tid, lesson: id, hasKanji: hasKanji(word), ...prov(vid, FILES.vocab) });
          l.vocab.push(vid);
        });
        home.lessons.push(l);
      });
    });
  });

  // ---------- kana (theme 0) ----------
  const kTheme = themeById[0];
  if (kTheme) src.KANA_LESSONS.forEach((kl, i) => {
    const l = { id: `t0-l${i + 1}`, theme: 0, kind: 'kana', title: kl.title, grammar: [], vocab: [], kanji: [], kana: [] };
    kl.items.forEach(x => { if (byId[x.id]) return; add({ ...x, type: 'kana', level: 'Kana', theme: 0, lesson: l.id, ...prov(x.id, FILES.kana) }); l.kana.push(x.id); });
    kTheme.lessons.push(l);
  });

  // ---------- review + checkpoint lessons, numbering ----------
  const lastOf = lv => themes.filter(t => t.lv === lv).pop();
  themes.forEach(t => {
    t.lessons.push({ id: `t${t.id}-review`, theme: t.id, kind: 'review', title: 'Mixed review', grammar: [], vocab: [], kanji: [], kana: [] });
    t.lessons.push({ id: `t${t.id}-check`, theme: t.id, kind: 'check', title: (t.id === 0 ? 'Kana checkpoint' : t === lastOf('N5') ? 'N5 final checkpoint' : t === lastOf('N4') ? 'N4 final checkpoint' : 'Theme checkpoint'), grammar: [], vocab: [], kanji: [], kana: [] });
    t.lessons.forEach((l, i) => { l.n = i + 1; lessons.push(l); lessonById[l.id] = l; });
  });

  // ---------- grammar ----------
  const grammarTheme = {};
  themes.forEach(t => t.lessons.forEach(l => l.grammar.forEach(gid => { grammarTheme[gid] = t.id; })));
  const grammarLesson = {};
  lessons.forEach(l => l.grammar.forEach(gid => { grammarLesson[gid] = l.id; }));
  src.GRAMMAR.forEach(g => {
    if (byId[g.id]) { flags.push({ kind: 'duplicate-id', id: g.id, detail: `Grammar id ${g.id} is used twice.` }); return; }
    const theme = grammarTheme[g.id] != null ? grammarTheme[g.id] : (g.lv === 'N5' ? 12 : 21);
    if (grammarLesson[g.id] == null) flags.push({ kind: 'unplaced-grammar', id: g.id, detail: `Grammar "${g.t}" is not attached to any lesson header; V1 files it under theme ${theme}.` });
    add({ id: g.id, type: 'grammar', level: g.lv, pattern: g.t, meaning: g.m, form: g.f, note: g.n, examples: g.ex || [], theme, lesson: grammarLesson[g.id] || null, ...prov(g.id, FILES.grammar) });
  });
  lessons.forEach(l => l.grammar.forEach(gid => { if (!byId[gid]) flags.push({ kind: 'missing-grammar', id: gid, detail: `Lesson ${l.id} names grammar "${gid}", which does not exist.` }); }));

  // ---------- kanji ----------
  const MN = {};
  src.KANJI_MNEMO_SRC.split('\n').forEach(line => { const p = line.split('|'); if (p.length >= 4) MN[p[0].trim()] = { pic: p[1].trim(), parts: p[2].trim(), story: p.slice(3).join('|').trim() }; });
  const kanjiList = [];
  ['N5', 'N4'].forEach(lv => (src.KANJI_SRC[lv] || '').split('\n').forEach(line => {
    line = line.trim(); if (!line) return;
    const [ch, kun, on, meaning] = line.split('|');
    const id = 'k:' + ch;
    if (byId[id]) { flags.push({ kind: 'duplicate-id', id, detail: `Kanji ${ch} is listed twice.` }); return; }
    const m = MN[ch];
    if (!m) flags.push({ kind: 'missing-mnemonic', id, detail: `Kanji ${ch} has no mnemonic.` });
    kanjiList.push(add({ id, type: 'kanji', level: lv, ch, kun, on, meaning, mnemonic: m || null, pictograph: !!(m && /^pictograph:/.test(m.parts)), theme: null, lesson: null, ...prov(id, FILES.kanji) }));
  }));
  lessons.forEach(l => l.vocab.forEach(vid => {
    for (const ch of byId[vid].word) {
      const k = byId['k:' + ch];
      if (k && !k.lesson) { k.lesson = l.id; k.theme = l.theme; l.kanji.push(k.id); }
    }
  }));
  kanjiList.forEach(k => {
    k.words = items.filter(v => v.type === 'vocab' && v.word.includes(k.ch)).map(v => v.id);
    if (!k.lesson) {
      const l = lessonById[k.level === 'N5' ? 't12-l5' : 't21-l4'];
      if (l) { k.lesson = l.id; k.theme = l.theme; l.kanji.push(k.id); }
      flags.push({ kind: 'kanji-without-words', id: k.id, detail: `Kanji ${k.ch} is not used in any V1 word; V1 files it under ${l ? l.id : 'no lesson'}.` });
    }
  });

  // ---------- reading passages + listening (V1 had no ids; these are content hashes) ----------
  src.READINGS.forEach(r => {
    const id = 'rd:' + hash(r.lv + '|' + r.title + '|' + r.text);
    add({ id, type: 'reading', level: r.lv, title: r.title, text: r.text, questions: r.qs || [], theme: null, lesson: null, ...prov(id, FILES.reading) });
  });
  src.LISTENING.forEach(x => {
    // The four V1 question types store their prompt differently: task/point use q + lines,
    // utter uses sit/sitJa (a situation), quick uses a single spoken line.
    const id = 'ls:' + hash(JSON.stringify(x));
    const prompt = x.q || x.sitJa || x.sit || (x.line ? x.line[1] : '') || '';
    if (byId[id]) { flags.push({ kind: 'duplicate-content', id, detail: `Listening item "${prompt}" appears twice with identical content.` }); return; }
    add({ id, type: 'listening', level: 'N4', qtype: x.type, prompt, situation: x.sit || null, lines: x.lines || (x.line ? [x.line] : null),
      options: x.o, answer: x.a, explanation: x.en || null, raw: x, theme: null, lesson: null, ...prov(id, FILES.listening) });
  });

  // same spelling, different reading (kept as separate items, as in V1; listed so a source check can confirm them)
  const bySpelling = {};
  items.filter(i => i.type === 'vocab').forEach(v => { (bySpelling[v.word] = bySpelling[v.word] || []).push(v); });
  Object.values(bySpelling).filter(vs => vs.length > 1).forEach(vs => flags.push({ kind: 'same-spelling', id: vs[0].id,
    detail: `"${vs[0].word}" appears ${vs.length} times with different readings: ${vs.map(v => `${v.kana} (${v.meaning})`).join('; ')}.` }));

  // finish themes
  themes.forEach(t => {
    t.grammar = t.lessons.flatMap(l => l.grammar);
    t.vocab = t.lessons.flatMap(l => l.vocab);
    t.kanji = t.lessons.flatMap(l => l.kanji);
    t.kana = t.lessons.flatMap(l => l.kana);
  });

  return { items, byId, themes, themeById, lessons, lessonById, splitFrom, flags, stats: { sourceVocabLines: sourceLines } };
}

/** Counts by type × level × provenance, for the inventory screen and the docs. */
export function inventory(cat) {
  const out = {};
  cat.items.forEach(it => {
    const t = out[it.type] = out[it.type] || { total: 0, byLevel: {}, byProv: {} };
    t.total++;
    t.byLevel[it.level] = (t.byLevel[it.level] || 0) + 1;
    t.byProv[it.prov] = (t.byProv[it.prov] || 0) + 1;
  });
  return out;
}
