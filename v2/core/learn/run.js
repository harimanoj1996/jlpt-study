/*
 * A study run: a queue of items asked one question at a time. Each answer becomes one immutable
 * review event. An item answered wrongly comes back once at the end of the run (same-session retry);
 * the retry is recorded too, as V1 did. Pure logic: the caller stores the events it returns.
 */
import { createQuestionMaker, gradeAnswer } from './questions.js';
import { makeEvent } from '../events.js';
import { kanaMatches } from './romaji.js';

export function createRun({ cat, items, makerOpts = {}, build = null, history = {}, rand, newId, clock, slowMs, slowTypedMs = slowMs, context = 'review', prefer = null, retry = true }) {
  const maker = createQuestionMaker(cat, makerOpts);
  const queue = items.filter(id => maker.types(cat.byId[id] || {}).length);
  const skipped = items.filter(id => !queue.includes(id));
  const retried = new Set();
  const results = [];
  let current = null, askedAt = null;

  return {
    skipped, results,
    get remaining() { return queue.length + (current ? 1 : 0); },
    get total() { return results.length + queue.length + (current ? 1 : 0); },
    next() {
      if (current) return current;
      const id = queue.shift();
      if (!id) return null;
      current = maker.question(id, history[id], rand, typeof prefer === 'function' ? prefer(id) : prefer);
      askedAt = clock();
      return current;
    },
    /**
     * input: the option index (choice questions) or the typed text (typed questions; '' = "I don't know").
     * Returns { correct, grade, event, question }. A wrong answer records what was given.
     */
    answer(input) {
      if (!current) throw new Error('No question is open');
      const q = current, now = clock(), ms = Math.max(0, now - askedAt);
      const typed = q.input === 'typed';
      const correct = typed ? (q.accept || [q.expected]).some(k => kanaMatches(String(input || ''), k)) : input === q.answer;
      const grade = gradeAnswer(correct, ms, typed ? slowTypedMs : slowMs);
      const given = correct ? '' : typed ? String(input || '').trim().slice(0, 120) : (q.options[input] || '').slice(0, 120);
      const event = makeEvent('review', { item: q.item, grade, correct, qtype: q.qtype, ms, mode: typed ? 'typed' : 'choice', ...(q.facet ? { facet: q.facet } : {}), ...(correct ? {} : { err: q.err }), ...(given ? { given } : {}), ctx: context, ...(build ? { build } : {}) }, { newId, now });
      (history[q.item] = history[q.item] || []).push(event);
      const first = !retried.has(q.item);
      results.push({ item: q.item, correct, first, qtype: q.qtype });
      if (!correct && retry && first) { retried.add(q.item); queue.push(q.item); }
      current = null;
      return { correct, grade, event, question: q };
    },
    /** Share of first attempts answered correctly (0–1). */
    score() { const f = results.filter(r => r.first); return f.length ? f.filter(r => r.correct).length / f.length : 0; }
  };
}

/** Items a lesson teaches, in teaching order. Review and checkpoint lessons draw on the whole theme. */
export function lessonItems(cat, lesson, rand, limit = 24) {
  if (lesson.kind === 'learn' || lesson.kind === 'kana') return [...lesson.vocab, ...lesson.kanji, ...lesson.grammar, ...lesson.kana];
  const t = cat.themeById[lesson.theme];
  const all = [...t.vocab, ...t.kanji, ...t.grammar, ...t.kana];
  const a = all.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, lesson.kind === 'check' ? Math.max(limit, 30) : limit);
}
