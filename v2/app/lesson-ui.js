/*
 * Lesson presentation brought over from V1: Hoshi-sensei's narrated panels, word / kana / kanji
 * picture cards, grammar structure blocks and the sentence-building tiles.
 * Presentation only: nothing here records answers or changes scheduling.
 * Sensei's words come from V1's data (window.SENSEI) and V1's lesson scripts, not new content.
 */
import { esc, markupHtml, speakBtn } from './ui.js';
import { surface, parse } from '../core/learn/text.js';
import { toRomaji } from '../core/learn/romaji.js';
import * as voice from './voice.js';

const SD = () => (typeof window !== 'undefined' && window.SENSEI) || { name: 'Hoshi-sensei', jp: 'ほし先生', themes: {}, grammar: {} };
const scripts = {};
let speakingKey = null;

const kanaSeg = (s, d) => ({ lang: 'ja', s, d: d || s });
const enSeg = t => ({ lang: 'en', s: t, d: t });

/** Sensei's speech bubble. script: plain text (Japanese runs read in Japanese) or a segment list. */
export function senseiPanel(key, script, opts = {}) {
  const segs = Array.isArray(script) ? script : voice.split(script);
  scripts[key] = segs;
  const body = segs.map((g, i) => `<span class="sg ${g.lang === 'ja' ? 'jp' : ''} ${g.cls || ''}" data-seg="${i}">${g.html != null ? g.html : esc(g.d != null ? g.d : g.s)}</span>`).join('');
  return `<div class="sensei ${opts.cls || ''} ${speakingKey === key ? 'talking' : ''}" data-sid="${esc(key)}">
    <div class="sensei-av">${voice.avatar()}</div>
    <div class="sensei-bubble"><div class="sensei-name">${esc(SD().name)} <span class="jp">${esc(SD().jp)}</span></div>
      <div class="sensei-text">${body}</div>${opts.extra || ''}
      <div class="sensei-ctl"><button class="btn sm" data-narrate="${esc(key)}">▶ Listen</button><button class="btn sm ghost" data-hush>■ Stop</button></div></div></div>`;
}

function clearTalking() {
  speakingKey = null;
  document.querySelectorAll('.sensei.talking').forEach(e => e.classList.remove('talking'));
  document.querySelectorAll('.sensei .sg.on, [data-card].reading').forEach(e => e.classList.remove('on', 'reading'));
}

/** Read a panel aloud, highlighting each sentence and the card it talks about. */
export function narrate(key) {
  const segs = scripts[key];
  if (!segs) return;
  clearTalking();
  voice.queue(segs, {
    onSeg: i => {
      speakingKey = key;
      document.querySelectorAll('.sensei .sg.on, [data-card].reading').forEach(e => e.classList.remove('on', 'reading'));
      const seg = segs[i];
      if (seg && seg.card) {
        const c = document.querySelector(`[data-card="${seg.card}"]`);
        if (c) { c.classList.add('reading'); const r = c.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight) c.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      }
      const p = document.querySelector(`.sensei[data-sid="${CSS.escape(key)}"]`);
      if (p) { p.classList.add('talking'); const e = p.querySelector(`[data-seg="${i}"]`); if (e) e.classList.add('on'); }
    },
    onEnd: () => clearTalking()
  });
}
export function hush() { voice.stop(); clearTalking(); }

/** Wire Listen / Stop buttons on the page. */
export function bindSensei() {
  document.querySelectorAll('[data-narrate]').forEach(b => b.onclick = () => narrate(b.dataset.narrate));
  document.querySelectorAll('[data-hush]').forEach(b => b.onclick = () => hush());
}

// ---------- Sensei's scripts (V1's wording) ----------
export function lessonIntro(l, cat) {
  const t = cat.themeById[l.theme], sd = SD().themes[t.id];
  const vocab = l.vocab.map(id => cat.byId[id]), grammar = l.grammar.map(id => cat.byId[id]).filter(Boolean), kanji = l.kanji.map(id => cat.byId[id]);
  const first = l.n === 1 && sd;
  const tip = sd && sd.do && sd.do.length ? ` A tip for this theme: ${sd.do[(l.n - 1) % sd.do.length]}.` : '';
  if (l.kind === 'kana') return (first ? sd.intro + ' ' + sd.think + ' ' : '') + `In this lesson we learn ${(l.kana || []).length} characters. For each one I will show you a picture story. Look at the shape, listen, and say the sound out loud with me.`;
  if (l.kind === 'review') return `This is a mixed review of the whole theme, ${t.title}. Mistakes are useful here: they show us exactly what to practise next.${tip}`;
  if (l.kind === 'check') return `Checkpoint time. Read each question carefully, and think about who is speaking and where.`;
  let txt = first ? sd.intro + ' ' + sd.think + ' ' : '';
  txt += `Lesson ${l.n}: ${l.title}. We have ${vocab.length} new words`;
  if (kanji.length) txt += `, ${kanji.length} new kanji, each with a picture story`;
  if (grammar.length) txt += `, and the pattern ${grammar.map(g => g.pattern).join(' and ')}, which means ${grammar.map(g => g.meaning).join('; ')}`;
  return txt + '.' + (first ? '' : tip);
}
export function wordsScript(items) {
  const segs = [enSeg('Listen and repeat after me. I will say each word, then pause so you can say it too.')];
  items.forEach((v, i) => { segs.push({ lang: 'ja', s: v.kana, html: '', card: 'w' + i, pause: 900 }); segs.push({ lang: 'en', s: v.meaning.replace(/;/g, ','), html: '', card: 'w' + i, pause: 450 }); });
  return segs;
}
export function kanaScript(items) {
  const segs = [enSeg(`Here are ${items.length} new characters. Look at the shape, hear the sound, then picture the story.`)];
  items.forEach((k, i) => {
    if (!k.mcqOnly) segs.push({ lang: 'ja', s: k.ch, html: '', card: 'w' + i, pause: 700 });
    if (k.mn) segs.push({ lang: 'en', s: k.mn.replace(/[ぁ-ゖァ-ヺー]+/g, m => m === k.ch ? 'this one' : '').replace(/\(\s*\)/g, ''), html: '', card: 'w' + i, pause: 500 });
  });
  return segs;
}
const plainStory = m => m ? (m.story || '').replace(/\*\*?(.+?)\*\*?/g, '$1') : '';
export function kanjiScript(items) {
  const segs = [enSeg('These kanji are new. First the picture story for the shape and meaning. The readings come with the words that use them.')];
  items.forEach((k, i) => segs.push({ lang: 'en', s: `${k.meaning.replace(/;/g, ',')}. ${plainStory(k.mnemonic).replace(/\([^)]*\)/g, '').replace(/[぀-ヿ一-鿿]+/g, '')}`, html: '', card: 'k' + i, pause: 600 }));
  return segs;
}
export function grammarScript(g) {
  const segs = voice.split(g.note || '');
  const note = SD().grammar[g.id];
  if (note) { segs.push({ lang: 'en', s: '', html: '<span class="sg-culture">🎎 Culture and context</span>' }); voice.split(note).forEach(x => segs.push(x)); }
  segs.push({ lang: 'en', s: 'Now listen to the examples.', html: '' });
  g.examples.slice(0, 3).forEach((ex, i) => { segs.push({ lang: 'ja', s: surface(ex[0]), html: '', card: 'ex' + i, pause: 500 }); segs.push({ lang: 'en', s: ex[1], html: '', card: 'ex' + i, pause: 300 }); });
  return segs;
}

// ---------- cards ----------
const rubyWord = v => v.word !== v.kana ? `<ruby>${esc(v.word)}<rt>${esc(v.kana)}</rt></ruby>` : esc(v.word);

/** V1-style word card: big word with furigana, romaji, meaning, the kanji it is built from, one example. */
export function wordCard(v, i, ctx, extraHtml = '') {
  const kjs = [...v.word].map(ch => ctx.cat.byId['k:' + ch]).filter(Boolean);
  const ex = exampleFor(v, ctx.cat);
  return `<div class="word-card" data-card="w${i}">
    <div class="wc-top"><div class="wc-word jp">${rubyWord(v)}</div>${speakBtn(v.kana)}</div>
    <div class="romaji">${esc(toRomaji(v.kana))}</div>
    <div class="wc-mean">${esc(v.meaning)}</div>
    ${kjs.length ? `<div class="wc-kanji">${kjs.length > 1 ? '<span class="muted small">Built from</span>' : ''}${kjs.map(k => `<span class="kchip"><b class="jp">${esc(k.ch)}</b> ${esc(k.meaning.split(';')[0])}</span>`).join('<span class="plus">+</span>')}</div>` : ''}
    ${extraHtml}
    ${ex ? `<div class="wc-ex"><div class="jp">${markupHtml(ex[0])}</div><div class="muted small">${esc(ex[1])}</div></div>` : ''}
  </div>`;
}
/** First grammar example in the course that uses this word (examples are V1 data). */
const exIndexes = new WeakMap(); // the catalog is frozen, so the index lives beside it
function exampleFor(v, cat) {
  let idx = exIndexes.get(cat);
  if (!idx) {
    idx = [];
    cat.items.forEach(it => { if (it.type === 'grammar') it.examples.forEach(e => idx.push([surface(e[0]), e])); });
    exIndexes.set(cat, idx);
  }
  const hit = idx.find(([s]) => s.includes(v.word));
  return hit ? hit[1] : null;
}

/** Picture card for a kana: the character, its picture over a faint copy, and the story. */
export function kanaCard(k, i) {
  const ro = k.ro || '';
  let cap = esc(k.mn || '');
  if (ro) { const re = new RegExp('\\b(' + ro + ')', 'i'), re2 = new RegExp('(' + ro + ')', 'i'); cap = re.test(cap) ? cap.replace(re, '<u>$1</u>') : cap.replace(re2, '<u>$1</u>'); }
  return `<div class="kana-card-wrap" data-card="w${i}"><div class="mcard"><div class="mc-ro">${esc(ro.toUpperCase())}</div>
    <div class="mc-top"><div class="mc-ch jp">${esc(k.ch)}</div><div class="mc-pic"><span class="mc-ghost jp">${esc(k.ch)}</span><span class="mc-emoji">${esc(k.pic || '')}</span></div></div>
    ${cap ? `<div class="mc-cap"><span>${cap}</span></div>` : ''}</div>
    <div class="center-row">${k.mcqOnly ? '' : speakBtn(k.ch)}</div></div>`;
}

/** Kanji picture story: the kanji as a sum of named parts (or the picture it was drawn from), then the story. */
export function kanjiMnemo(k) {
  const m = k.mnemonic;
  if (!m || !m.story) return '';
  const story = esc(m.story).replace(/\*\*(.+?)\*\*/g, '<b class="km-mean">$1</b>').replace(/\*(.+?)\*/g, '<b class="km-name">$1</b>');
  let eq;
  if (k.pictograph || /^pictograph:/.test(m.parts || '')) eq = `<div class="km-eq"><span class="km-pic">${esc(m.pic || '')}</span><span class="km-op">→</span><span class="km-k jp">${esc(k.ch)}</span></div>
    <div class="km-src">Drawn from a picture: ${esc((m.parts || '').replace(/^pictograph:\s*/, ''))}</div>`;
  else {
    const chips = (m.parts || '').split(/\s\+\s/).map(t => { const x = t.trim().match(/^([^\x00-\x7F]+?)(?:\s+(.*))?$/);
      return x ? `<span class="km-part"><b class="jp">${esc(x[1])}</b>${x[2] ? `<small>${esc(x[2])}</small>` : ''}</span>` : `<span class="km-part"><small>${esc(t)}</small></span>`; });
    eq = `<div class="km-eq">${chips.join('<span class="km-op">+</span>')}<span class="km-op">=</span><span class="km-k jp">${esc(k.ch)}</span><span class="km-pic sm">${esc(m.pic || '')}</span></div>`;
  }
  return `<div class="kmn">${eq}<div class="km-story">${story}</div></div>`;
}

/** Grammar pattern as blocks: dashed slots you fill in, solid blocks of fixed grammar. */
export function structureBlocks(form) {
  const toks = String(form || '').split(/\s+/).filter(Boolean);
  if (!toks.length) return '';
  return `<div class="blocks">${toks.map(t => {
    if (/^\[.*\]$/.test(t)) return `<span class="blk slot">${esc(t.slice(1, -1))}</span>`;
    if (t === '／' || t === '/') return `<span class="blk-or">or</span>`;
    return `<span class="blk gram jp">${esc(t)}</span>`;
  }).join('<span class="blk-join"></span>')}</div>
  <div class="legend small"><span><i class="blk-mini slot"></i>slot you fill in</span><span><i class="blk-mini gram"></i>fixed grammar</span></div>`;
}

export function grammarPanel(g, f = true) {
  return `<div class="grammar-panel">
    <div class="gp-head"><div class="gp-title jp">${esc(g.pattern)}</div><div class="gp-mean">${esc(g.meaning)}</div><div class="muted small">${esc(g.level || '')}</div></div>
    ${structureBlocks(g.form)}
    <div class="examples">${g.examples.slice(0, 3).map((ex, i) => `<div class="ex" data-card="ex${i}">
      <div class="ex-row"><div class="ex-jp jp">${markupHtml(ex[0], f)}</div>${speakBtn(surface(ex[0]))}</div>
      <div class="romaji">${esc(toRomaji(parse(ex[0]).map(x => x.r || x.t).join('')))}</div>
      <div class="ex-en">${esc(ex[1])}</div></div>`).join('')}</div></div>`;
}

// ---------- sentence building (practice only, nothing is recorded) ----------
const chunkText = c => c.replace(/\{[^}]*\}|[\[\]]/g, '');
/** Build tile puzzles from the lesson's grammar examples: put the pieces of a sentence in order. */
export function orderPuzzles(grammar, rand = Math.random) {
  const out = [];
  grammar.forEach(g => g.examples.slice(0, 2).forEach(ex => {
    const chunks = ex[0].split(/\s+/).filter(Boolean);
    if (chunks.length < 3 || chunks.length > 8) return;
    let order = chunks.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    if (order.every((v, i) => v === i)) order.reverse();
    out.push({ g: g.id, en: ex[1], chunks, order, picked: [], answer: chunks.map(chunkText).join(''), ex });
  }));
  return out.slice(0, 4);
}
export function orderHtml(pz, i, n, f = true) {
  const tile = (ci, where) => `<button class="tile jp" data-tile="${ci}" data-where="${where}">${markupHtml(pz.chunks[ci].replace(/[\[\]]/g, ''), f)}</button>`;
  const done = pz.result != null;
  return `<div class="quiz">
    <div class="progress"><span style="width:${Math.round(100 * i / n)}%"></span></div>
    <div class="muted small">${i + 1} / ${n} · practice only, not scored</div>
    <div class="q-card"><div class="q-label">Put the pieces in order</div><div class="q-en">${esc(pz.en)}</div></div>
    <div class="order-ans ${done ? (pz.result ? 'ok' : 'no') : ''}">${pz.picked.length ? pz.picked.map(ci => tile(ci, 'ans')).join('') : '<span class="muted small">Tap the pieces in order</span>'}</div>
    ${done ? `<div class="feedback ${pz.result ? 'g2' : 'g0'} pop"><div class="fb-h">${pz.result ? '✓ Well done!' : '✗ Not quite'}</div>
        <div class="ex-row"><div class="ex-jp jp">${markupHtml(pz.ex[0], f)}</div>${speakBtn(surface(pz.ex[0]))}</div><div class="muted">${esc(pz.en)}</div></div>
      <div class="row-end"><button class="btn primary" data-act="tileNext">Continue →</button></div>`
    : `<div class="order-pool">${pz.order.filter(ci => !pz.picked.includes(ci)).map(ci => tile(ci, 'pool')).join('')}</div>
      <div class="row-gap"><button class="btn primary" data-act="tileCheck" ${pz.picked.length === pz.chunks.length ? '' : 'disabled'}>Check</button>
      <button class="btn" data-act="tileGiveUp">I don't know</button> <button class="btn ghost" data-act="tileSkip">Skip practice →</button></div>`}
  </div>`;
}

/** A short line from Sensei after a run, using V1's cheers / comfort lines. */
export function senseiLine(score) {
  const sd = SD(), list = score >= 0.8 ? sd.cheers : sd.comfort;
  if (!Array.isArray(list) || !list.length) return '';
  const line = list[Math.floor(Math.random() * list.length)];
  return `<div class="sensei-mini">${voice.avatar('mini')}<span>${esc(typeof line === 'string' ? line : line.en || '')}</span></div>`;
}

export { kanaSeg, enSeg };
