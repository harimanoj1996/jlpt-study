/*
 * Per-user kanji reading progress. Three separate ideas, never merged:
 *   taught       a lesson that presents this reading (through one of its words) has been studied
 *   encountered  the reading appears in a word the user has seen; this alone is NOT learning
 *   evidence     kanji-reading answers about this exact reading (status from the usual gap rules)
 * Seeing a word, or answering a meaning question about it, never counts towards a kanji reading.
 */
import { itemStatus } from '../evidence.js';

/** From one user's events: lessons studied, words met, and reading answers by kanji + reading. */
export function userKanjiState(events) {
  const presented = new Set(), met = new Set(), facets = {};
  events.forEach(e => {
    if (e.kind === 'lesson') presented.add(e.lesson);
    if (e.kind === 'review') {
      met.add(e.item);
      if (e.facet) { const k = e.item + '#' + e.facet; (facets[k] = facets[k] || []).push(e); }
    }
  });
  return { presented, met, facets };
}

/** Reading list for one kanji with this user's state for each. currentLesson counts as presented. */
export function readingStates(kid, links, user, statusCfg, now, currentLesson = null) {
  const L = links.links[kid];
  if (!L) return [];
  return L.readings.map(r => {
    const taught = !!r.taughtIn && (user.presented.has(r.taughtIn) || r.taughtIn === currentLesson);
    const encountered = r.words.some(w => user.met.has(w));
    const evidence = user.facets[kid + '#reading:' + r.id] || [];
    return { ...r, state: !r.words.length ? 'not-in-course' : taught ? 'taught' : 'coming', encountered,
      status: taught ? itemStatus(evidence, statusCfg, now) : null, answers: evidence.length,
      newHere: !!currentLesson && r.taughtIn === currentLesson };
  });
}

/** Words that may be used to test a kanji's reading: credited to a taught reading, and already met (or in this lesson). */
export function readingQuestionWords(kid, links, user, cat, currentLesson = null) {
  const L = links.links[kid];
  if (!L) return [];
  const taught = new Set(L.readings.filter(r => r.taughtIn && (user.presented.has(r.taughtIn) || r.taughtIn === currentLesson)).map(r => r.id));
  return L.words.filter(w => w.reading && taught.has(w.reading) && (user.met.has(w.word) || (currentLesson && cat.byId[w.word].lesson === currentLesson)))
    .map(w => ({ word: w.word, reading: w.reading }));
}

/** 2–4 example words for a kanji card: this kanji's own lesson first, then words met, then upcoming ones (labelled). */
export function exampleWords(kid, links, user, cat, currentLesson = null, max = 4) {
  const L = links.links[kid], k = cat.byId[kid];
  if (!L) return [];
  const rank = w => { const v = cat.byId[w.word]; return v.lesson === k.lesson || v.lesson === currentLesson ? 0 : user.met.has(w.word) ? 1 : 2; };
  const seen = new Set(), out = [];
  const sorted = L.words.slice().sort((a, b) => rank(a) - rank(b) || (links.order[cat.byId[a.word].lesson] - links.order[cat.byId[b.word].lesson]));
  // prefer variety of readings within the same rank
  for (const pass of [true, false]) for (const w of sorted) {
    if (out.length >= max || seen.has(w.word)) continue;
    if (pass && out.some(o => o.reading && o.reading === w.reading && rank(o) === rank(w))) continue;
    seen.add(w.word); out.push(w);
  }
  return out.sort((a, b) => rank(a) - rank(b)).map(w => ({ ...w, when: ['this lesson', 'met', 'coming later'][rank(w)] }));
}
