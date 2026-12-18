/*
 * Question generator. Every prompt, option and sentence comes from the existing catalog; nothing is
 * written here. Distractors are other catalog entries of the same type and level.
 *
 * Question: { item, qtype, prompt, options: string[], answer: index, jpOptions: bool, audio, err, input }
 *   prompt.kind: 'word' | 'kanji' | 'meaning' | 'sentence' | 'pattern' | 'kanji-in-word' | 'listen'
 *   input: 'choice' (pick an option) or 'typed' (type the kana; expected: the kana answer, options empty)
 */
import { surface, targetOf, blank } from './text.js';
import { toRomaji } from './romaji.js';

const pick = (arr, n, rand) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };

/** Builds 4 options (fewer if the pool is small): the answer plus distinct distractors, shuffled. */
function options(answer, pool, rand, n = 4) {
  const seen = new Set([answer]);
  const ds = pick(pool, pool.length, rand).filter(x => x && !seen.has(x) && seen.add(x)).slice(0, n - 1);
  const opts = pick([answer, ...ds], ds.length + 1, rand);
  return { options: opts, answer: opts.indexOf(answer) };
}

/**
 * readingWords(kanjiId) → [{ word, reading }]: words allowed for a kanji-reading question (taught reading,
 * word already met). Without it, any credited word is used (tests only).
 */
const TYPED_QTYPES = new Set(['reading', 'kanji-reading', 'produce']);

/**
 * typed: reading, kanji-reading and produce questions are answered by typing kana (recall) instead of
 * picking (recognition). listen: vocabulary can be asked audio-first (hear it, choose the meaning).
 */
export function createQuestionMaker(cat, { links = null, readingWords = null, typed = false, listen = false } = {}) {
  const kana = cat.items.filter(i => i.type === 'kana');
  const vocab = cat.items.filter(i => i.type === 'vocab'), grammar = cat.items.filter(i => i.type === 'grammar'), kanji = cat.items.filter(i => i.type === 'kanji');
  const byLevel = (list, lv) => list.filter(x => x.level === lv);
  const near = (list, it) => { const same = list.filter(x => x.theme === it.theme && x.id !== it.id); return same.length >= 6 ? same : byLevel(list, it.level).filter(x => x.id !== it.id); };
  // example sentences (all from grammar data), indexed for context questions
  const examples = grammar.flatMap(g => g.examples.map(ex => ({ g, ja: ex[0], en: ex[1], s: surface(ex[0]) })));
  const contextFor = v => { const w = v.word.replace(/^〜/, ''); return w.length >= 2 || v.hasKanji ? examples.filter(e => e.s.includes(w)) : []; };
  const targets = lv => [...new Set(examples.filter(e => e.g.level === lv).map(e => targetOf(e.ja)).filter(Boolean))];

  const readingPool = it => readingWords ? readingWords(it.id) : links ? (links.links[it.id]?.words || []).filter(w => w.reading).map(w => ({ word: w.word, reading: w.reading })) : [];
  /** Which question types this item supports. */
  function types(it) {
    if (it.type === 'vocab') return ['meaning', ...(it.hasKanji && it.kana !== it.word ? ['reading'] : []), 'produce', ...(contextFor(it).length ? ['context'] : []), ...(listen ? ['listen'] : [])];
    if (it.type === 'kanji') return ['kanji-meaning', ...(readingPool(it).length ? ['kanji-reading'] : [])];
    if (it.type === 'grammar') return [...(it.examples.some(ex => targetOf(ex[0])) ? ['grammar-fill'] : []), 'meaning'];
    if (it.type === 'kana') return ['kana-reading'];
    return [];
  }

  function make(it, qtype, rand) {
    if (it.type === 'vocab') {
      const pool = near(vocab, it);
      if (qtype === 'meaning') return { prompt: { kind: 'word', word: it.word, kana: it.kana }, ...options(it.meaning, pool.map(x => x.meaning), rand), jpOptions: false, audio: it.kana, err: 'meaning-miss' };
      if (qtype === 'reading') return { prompt: { kind: 'word', word: it.word, hideKana: true }, ...options(it.kana, pool.filter(x => x.kana !== it.kana).map(x => x.kana), rand), jpOptions: true, audio: null, err: 'reading-miss' };
      if (qtype === 'listen') return { prompt: { kind: 'listen' }, ...options(it.meaning, pool.map(x => x.meaning), rand), jpOptions: false, audio: it.kana, err: 'meaning-miss' };
      if (qtype === 'produce') return { prompt: { kind: 'meaning', text: it.meaning }, ...options(it.word, pool.filter(x => x.meaning !== it.meaning).map(x => x.word), rand), jpOptions: true, audio: null, err: 'meaning-miss' };
      if (qtype === 'context') {
        const ex = pick(contextFor(it), 1, rand)[0], w = it.word.replace(/^〜/, '');
        return { prompt: { kind: 'sentence', tokens: blank(ex.ja, w), en: ex.en, source: ex.g.id }, ...options(w, pool.map(x => x.word.replace(/^〜/, '')).filter(x => !ex.s.includes(x)), rand), jpOptions: true, audio: null, err: 'context-miss' };
      }
    }
    if (it.type === 'kanji') {
      const pool = byLevel(kanji, it.level).filter(x => x.id !== it.id);
      if (qtype === 'kanji-meaning') return { prompt: { kind: 'kanji', ch: it.ch }, ...options(it.meaning, pool.map(x => x.meaning), rand), jpOptions: false, audio: null, err: 'meaning-miss' };
      if (qtype === 'kanji-reading') {
        const choice = pick(readingPool(it), 1, rand)[0], w = cat.byId[choice.word];
        return { prompt: { kind: 'kanji-in-word', word: w.word, ch: it.ch, meaning: w.meaning }, ...options(w.kana, near(vocab, w).filter(x => x.kana !== w.kana).map(x => x.kana), rand), jpOptions: true, audio: w.kana, err: 'reading-miss', facet: 'reading:' + choice.reading };
      }
    }
    if (it.type === 'grammar') {
      if (qtype === 'grammar-fill') {
        const ex = pick(it.examples.filter(e => targetOf(e[0])), 1, rand)[0], t = targetOf(ex[0]);
        return { prompt: { kind: 'sentence', tokens: blank(ex[0], 'target'), en: ex[1], source: it.id }, ...options(t, targets(it.level), rand), jpOptions: true, audio: null, err: 'grammar-confusion' };
      }
      if (qtype === 'meaning') return { prompt: { kind: 'pattern', pattern: it.pattern, form: it.form }, ...options(it.meaning, byLevel(grammar, it.level).filter(x => x.id !== it.id).map(x => x.meaning), rand), jpOptions: false, audio: null, err: 'grammar-confusion' };
    }
    if (it.type === 'kana' && qtype === 'kana-reading') {
      const pool = kana.filter(x => x.script === it.script && x.id !== it.id);
      return { prompt: { kind: 'kana', ch: it.ch }, ...options(it.ro, pool.map(x => x.ro), rand), jpOptions: false, audio: it.mcqOnly ? null : it.ch, err: 'reading-miss' };
    }
    throw new Error(`No ${qtype} question for ${it.id}`);
  }

  /**
   * Picks a question type the item has been asked least, so evidence spreads across types
   * (needed for "mastered"). history: this user's review events for the item.
   */
  function question(itemId, history, rand, prefer) {
    const it = cat.byId[itemId];
    if (!it) throw new Error('Unknown item ' + itemId);
    const ts = types(it);
    if (!ts.length) return null;
    let qtype = prefer && ts.includes(prefer) ? prefer : null;
    if (!qtype) {
      const n = Object.fromEntries(ts.map(t => [t, 0]));
      (history || []).forEach(e => { if (e.qtype in n) n[e.qtype]++; });
      const min = Math.min(...Object.values(n));
      qtype = pick(ts.filter(t => n[t] === min), 1, rand)[0];
    }
    const q = { item: itemId, qtype, input: 'choice', ...make(it, qtype, rand) };
    if (typed && TYPED_QTYPES.has(qtype)) {
      const expected = qtype === 'produce' ? it.kana : q.options[q.answer];
      // produce: any course word with exactly the same English meaning is also right (e.g. dinner: ばんごはん or ゆうはん)
      const also = qtype === 'produce' ? vocab.filter(x => x.meaning === it.meaning && x.kana !== it.kana).map(x => x.kana) : [];
      return { ...q, input: 'typed', expected, accept: [expected, ...also], expectedRomaji: toRomaji(expected), produceWord: qtype === 'produce' ? it.word : null, options: [], answer: -1 };
    }
    return q;
  }
  return { types, question, make };
}

/** Answer → canonical grade. Wrong = again (1). Right but slow = hard (2). Right = good (3). "Easy" is not used. */
export function gradeAnswer(correct, ms, slowMs) {
  if (!correct) return 1;
  return ms != null && ms > slowMs ? 2 : 3;
}
