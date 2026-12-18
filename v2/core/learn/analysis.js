/*
 * Analysis export for the Priority 1 trial. Pure functions over one user's events: nothing is stored or
 * changed. Three files: every answer (CSV), every day (CSV), and a summary with the measures (JSON).
 * Known limits of these numbers: docs/v2-trial-measurement.md.
 */
import { annotate, DELAY_BUCKETS, byDelay, aloneVsSentence, leechRate, weekly, confusions } from './measure.js';
import { itemStatus, STATUSES } from '../evidence.js';
import { dayKey, HOUR } from '../util.js';

export const ANALYSIS_VERSION = 1;
const MS_CAP = 60000; // an answer left open longer than this (tab in the background) counts as 60 s for time totals

const csvCell = v => { if (v == null) return ''; const s = String(v); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
export const toCsv = (cols, rows) => [cols.join(','), ...rows.map(r => cols.map(c => csvCell(r[c])).join(','))].join('\n') + '\n';
const bucketOf = gap => DELAY_BUCKETS.find(b => b.test(gap)).id;
const labelOf = it => it ? (it.word || it.ch || it.pattern || it.id) : '';

export const ANSWER_COLUMNS = ['time', 'day', 'build', 'item', 'label', 'type', 'level', 'theme', 'lesson', 'qtype', 'mode', 'facet', 'correct', 'grade',
  'ms', 'first_attempt', 'hours_since_last', 'delay_bucket', 'study_mode', 'err', 'given', 'event_id'];

export function answerRows(events, cat) {
  return annotate(events.filter(e => e.kind === 'review')).map(({ e, gap, first }) => {
    const it = cat.byId[e.item];
    return { time: new Date(e.t).toISOString(), day: dayKey(e.t), build: e.build || 'before-p1', item: e.item, label: labelOf(it), type: it ? it.type : 'unknown',
      level: it ? it.level : '', theme: it ? it.theme : '', lesson: it ? it.lesson : '', qtype: e.qtype || '', mode: e.mode || (e.build ? 'choice' : ''),
      facet: e.facet || '', correct: e.correct ? 1 : 0, grade: e.grade, ms: e.ms ?? '', first_attempt: first ? 1 : 0,
      hours_since_last: gap == null ? '' : Math.round(gap / HOUR * 10) / 10, delay_bucket: first ? bucketOf(gap) : 'retry', study_mode: e.ctx || '', err: e.err || '', given: e.given || '', event_id: e.id };
  });
}

export const DAY_COLUMNS = ['day', 'answers', 'first_try', 'first_try_correct', 'delayed_first_try', 'delayed_correct', 'new_items', 'new_vocab', 'new_kanji', 'new_grammar',
  'review_answers', 'lesson_answers', 'lessons_finished', 'sessions', 'session_minutes', 'teach_minutes', 'answer_minutes'];

export function dayRows(events, cat) {
  const days = {}, D = k => (days[k] = days[k] || Object.fromEntries(DAY_COLUMNS.map(c => [c, 0])));
  const seen = new Set();
  annotate(events.filter(e => e.kind === 'review')).forEach(({ e, gap, first }) => {
    const d = D(dayKey(e.t)); d.day = dayKey(e.t); d.answers++;
    if (first) { d.first_try++; d.first_try_correct += e.correct ? 1 : 0; }
    if (first && gap != null && gap >= 20 * HOUR) { d.delayed_first_try++; d.delayed_correct += e.correct ? 1 : 0; }
    if (!seen.has(e.item)) { seen.add(e.item); const t = cat.byId[e.item]?.type; if (t !== 'kana') { d.new_items++; if (t) d['new_' + t] = (d['new_' + t] || 0) + 1; } }
    if (e.ctx === 'review') d.review_answers++; else if (e.ctx === 'lesson') d.lesson_answers++;
    if (e.ms != null) d.answer_minutes += Math.min(e.ms, MS_CAP) / 60000;
  });
  events.forEach(e => {
    if (e.kind === 'lesson') { const d = D(dayKey(e.t)); d.day = dayKey(e.t); d.lessons_finished++; }
    if (e.kind === 'session') { const d = D(dayKey(e.t)); d.day = dayKey(e.t); d.sessions++; d.session_minutes += e.ms / 60000; d.teach_minutes += e.teachMs / 60000; }
  });
  return Object.values(days).sort((a, b) => a.day < b.day ? -1 : 1).map(d => {
    const r = {}; DAY_COLUMNS.forEach(c => { r[c] = typeof d[c] === 'number' && c.endsWith('minutes') ? Math.round(d[c] * 10) / 10 : d[c]; }); return r;
  });
}

const acc = list => ({ n: list.length, correct: list.filter(x => x.e.correct).length, accuracy: list.length ? Math.round(1000 * list.filter(x => x.e.correct).length / list.length) / 1000 : null });
const groupAcc = (list, keyOf) => { const g = {}; list.forEach(x => { const k = keyOf(x); if (k != null) (g[k] = g[k] || []).push(x); }); return Object.fromEntries(Object.entries(g).map(([k, v]) => [k, acc(v)])); };

/** Everything the trial review asks for, computed from the events. */
export function summary({ events, cat, cfg, settings, now, links = null, userLabel = null }) {
  const reviews = events.filter(e => e.kind === 'review');
  const ann = annotate(reviews), firsts = ann.filter(x => x.first);
  const typeOf = x => cat.byId[x.e.item]?.type;
  const byDelayFor = pred => { const f = firsts.filter(pred); return Object.fromEntries(DELAY_BUCKETS.map(b => [b.id, acc(f.filter(x => bucketOf(x.gap) === b.id))])); };
  const by = {}; reviews.forEach(e => { (by[e.item] = by[e.item] || []).push(e); });
  const statusCounts = type => { const c = Object.fromEntries(STATUSES.map(s => [s, 0])); Object.entries(by).filter(([id]) => cat.byId[id]?.type === type).forEach(([, l]) => c[itemStatus(l, cfg.status, now)]++); return c; };
  const facets = {}; reviews.filter(e => e.facet).forEach(e => { const k = e.item + '#' + e.facet; (facets[k] = facets[k] || []).push(e); });
  const facetStatus = Object.fromEntries(STATUSES.map(s => [s, 0])); Object.values(facets).forEach(l => facetStatus[itemStatus(l, cfg.status, now)]++);
  const missed = Object.entries(by).map(([id, l]) => ({ item: id, label: labelOf(cat.byId[id]), type: cat.byId[id]?.type, answers: l.length, wrong: l.filter(e => !e.correct).length,
    missedDays: new Set(l.filter(e => !e.correct).map(e => dayKey(e.t))).size, status: itemStatus(l, cfg.status, now) }))
    .filter(x => x.missedDays >= 2).sort((a, b) => b.missedDays - a.missedDays || b.wrong - a.wrong).slice(0, 40);
  const sessions = events.filter(e => e.kind === 'session');
  const builds = {}; events.forEach(e => { const b = e.build || 'before-p1'; builds[b] = builds[b] || { first: e.t, last: e.t, events: 0 }; builds[b].last = e.t; builds[b].events++; });
  return {
    kind: 'jlpt-study-v2-analysis', version: ANALYSIS_VERSION, exportedAt: new Date(now).toISOString(), user: userLabel,
    period: reviews.length ? { from: dayKey(reviews[0].t), to: dayKey(reviews[reviews.length - 1].t), studyDays: new Set(reviews.map(e => dayKey(e.t))).size } : null,
    builds, settings: { dailyMinutes: settings.dailyMinutes, typedAnswers: settings.typedAnswers, listenQuestions: settings.listenQuestions, examDate: settings.examDate },
    config: { build: cfg.app.build, planner: cfg.planner, status: cfg.status, scheduler: cfg.app.scheduler.default },
    totals: { answers: reviews.length, firstAttempts: firsts.length, items: Object.keys(by).length, sessions: sessions.length,
      sessionMinutes: Math.round(sessions.reduce((a, e) => a + e.ms, 0) / 6000) / 10, answerMinutes: Math.round(reviews.reduce((a, e) => a + Math.min(e.ms || 0, MS_CAP), 0) / 6000) / 10 },
    accuracyByDelay: { all: byDelay(reviews), vocab: byDelayFor(x => typeOf(x) === 'vocab'), kanji: byDelayFor(x => typeOf(x) === 'kanji'), grammar: byDelayFor(x => typeOf(x) === 'grammar'),
      kanjiReadings: byDelayFor(x => !!x.e.facet), listening: byDelayFor(x => x.e.qtype === 'listen'), typed: byDelayFor(x => x.e.mode === 'typed') },
    standaloneVsContext: aloneVsSentence(reviews, cat),
    byQuestionType: groupAcc(firsts, x => x.e.qtype || 'none'),
    typedVsChoice: { all: groupAcc(firsts, x => x.e.mode || null), byQuestionType: groupAcc(firsts.filter(x => x.e.mode), x => `${x.e.qtype}/${x.e.mode}`) },
    statuses: { vocab: statusCounts('vocab'), kanji: statusCounts('kanji'), grammar: statusCounts('grammar'), kanjiReadings: facetStatus },
    leeches: leechRate(reviews, cfg.status, now), frequentWrongAnswers: confusions(reviews, 30), difficultItems: missed,
    weekly: weekly(reviews, now, 8), days: dayRows(events, cat)
  };
}
