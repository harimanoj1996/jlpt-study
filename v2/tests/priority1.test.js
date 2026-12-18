import { test, assert } from './harness.js';
import { buildCatalog, sourceFrom } from '../core/content.js';
import { createQuestionMaker } from '../core/learn/questions.js';
import { createRun } from '../core/learn/run.js';
import { buildPlan } from '../core/learn/plan.js';
import { fromRomaji, kanaMatches } from '../core/learn/romaji.js';
import { byDelay, aloneVsSentence, leechRate, weekly, confusions } from '../core/learn/measure.js';
import { makeEvent, checkEvent } from '../core/events.js';
import { v1Baseline } from '../core/scheduler/v1-baseline.js';
import { config, rng, ids } from './fixtures.js';
import { DAY, HOUR, MIN, dayKey } from '../core/util.js';

let _c; const cat = () => _c || (_c = buildCatalog(sourceFrom(globalThis)));
const T0 = new Date('2027-01-10T08:00:00').getTime();
const rev = (newId, t, item, correct = true, qtype = 'meaning', extra = {}) => makeEvent('review', { item, grade: correct ? 3 : 1, correct, qtype, ...extra }, { newId, now: t });

// ---------- typed answers ----------
test('typed: romaji becomes kana (っ, ん, ゃゅょ, ー); kana typed with an IME is kept', () => {
  [['gakkou', 'がっこう'], ['minna', 'みんな'], ['onnna', 'おんな'], ['shinnen', 'しんねん'], ['shinbun', 'しんぶん'], ["kon'in", 'こんいん'], ['konnichiha', 'こんにちは'], ['chotto', 'ちょっと'], ['matcha', 'まっちゃ'],
   ['kyou', 'きょう'], ['jisho', 'じしょ'], ['ko-hi-', 'こーひー'], ['tsukue', 'つくえ'], ['hon', 'ほん'], ['がっこう', 'がっこう']]
    .forEach(([r, k]) => assert.equal(fromRomaji(r), k, r));
});
test('typed: answers compare as hiragana; long-vowel spellings match; near misses do not', () => {
  assert.ok(kanaMatches('koohii', 'コーヒー')); assert.ok(kanaMatches('ko-hi-', 'コーヒー')); assert.ok(kanaMatches('ガッコウ', 'がっこう'));
  assert.ok(kanaMatches(' gakkou ', 'がっこう')); assert.ok(kanaMatches('tachi', '〜たち'));
  assert.ok(!kanaMatches('gakou', 'がっこう')); assert.ok(!kanaMatches('kohi', 'コーヒー')); assert.ok(!kanaMatches('', 'がっこう'));
});
test('typed: reading and produce questions ask for typed kana; meaning and grammar stay multiple choice', () => {
  const qm = createQuestionMaker(cat(), { typed: true }), r = rng(3);
  const rd = qm.question('v:学生|がくせい', [], r, 'reading');
  assert.equal(rd.input, 'typed'); assert.equal(rd.expected, 'がくせい'); assert.equal(rd.options.length, 0);
  const pr = qm.question('v:学生|がくせい', [], r, 'produce');
  assert.equal(pr.input, 'typed'); assert.equal(pr.expected, 'がくせい'); assert.equal(pr.produceWord, '学生');
  assert.equal(qm.question('v:学生|がくせい', [], r, 'meaning').input, 'choice');
  const g = cat().items.find(i => i.type === 'grammar');
  assert.ok(qm.types(g).every(t => qm.question(g.id, [], r, t).input === 'choice'));
  assert.equal(createQuestionMaker(cat()).question('v:学生|がくせい', [], r, 'reading').input, 'choice', 'off by default in the maker');
});
test('typed: a run records mode, and what was typed only when wrong; "I don\'t know" is wrong with nothing stored', () => {
  const run = createRun({ cat: cat(), items: ['v:学生|がくせい', 'v:先生|せんせい', 'v:学校|がっこう'], makerOpts: { typed: true }, prefer: 'reading', rand: rng(4), newId: ids(40), clock: () => T0, slowMs: 15000, retry: false });
  const a = run.answer((run.next(), 'gakusei')); assert.equal(a.correct, true); assert.equal(a.event.mode, 'typed'); assert.equal(a.event.given, undefined);
  const b = run.answer((run.next(), 'sensee')); assert.equal(b.correct, false); assert.equal(b.event.given, 'sensee'); assert.equal(b.event.err, 'reading-miss');
  const c = run.answer((run.next(), '')); assert.equal(c.correct, false); assert.equal(c.event.given, undefined);
  [a, b, c].forEach(x => assert.deepEqual(checkEvent(x.event), []));
});
test('typed: slow typed answers use their own, longer threshold', () => {
  let now = T0; const run = createRun({ cat: cat(), items: ['v:学生|がくせい'], makerOpts: { typed: true }, prefer: 'reading', rand: rng(5), newId: ids(41), clock: () => now, slowMs: 15000, slowTypedMs: 25000 });
  run.next(); now += 20000; assert.equal(run.answer('gakusei').grade, 3);
});
test('wrong choices are recorded too, and given is refused on correct answers', () => {
  const run = createRun({ cat: cat(), items: ['v:学生|がくせい'], prefer: 'meaning', rand: rng(6), newId: ids(42), clock: () => T0, slowMs: 15000 });
  const q = run.next(), wrong = (q.answer + 1) % q.options.length;
  assert.equal(run.answer(wrong).event.given, q.options[wrong]);
  const bad = { id: '11111111-1111-4111-8111-111111111111', kind: 'review', t: T0, v: 1, item: 'x', grade: 3, correct: true, given: 'y' };
  assert.ok(checkEvent(bad).some(p => /wrong answers only/.test(p)));
});

// ---------- listen-first ----------
test('listen: audio-first questions show no Japanese text before the answer, only when switched on', () => {
  const v = 'v:学生|がくせい';
  assert.ok(!createQuestionMaker(cat()).types(cat().byId[v]).includes('listen'));
  const q = createQuestionMaker(cat(), { listen: true }).question(v, [], rng(7), 'listen');
  assert.equal(q.prompt.kind, 'listen'); assert.equal(q.audio, 'がくせい');
  assert.equal(JSON.stringify(q.prompt).includes('学生') || JSON.stringify(q.prompt).includes('がくせい'), false);
  assert.equal(q.options[q.answer], cat().byId[v].meaning); assert.equal(q.input, 'choice');
});

// ---------- measures ----------
test('measure: accuracy by delay uses first attempts only; same-sitting retries are left out', () => {
  const id = ids(43), w = 'v:学生|がくせい';
  const evs = [rev(id, T0, w, false), rev(id, T0 + 5 * MIN, w, true), rev(id, T0 + DAY, w, true), rev(id, T0 + 4 * DAY, w, false), rev(id, T0 + 12 * DAY, w, true), rev(id, T0 + 40 * DAY, w, true)];
  const d = Object.fromEntries(byDelay(evs).map(b => [b.id, b]));
  assert.equal(d.first.n, 1); assert.equal(d.first.acc, 0);
  assert.equal(d['same-day'].n, 0, 'the 5-minute retry is not counted');
  assert.equal(d['1d'].acc, 1); assert.equal(d['2-6d'].acc, 0); assert.equal(d['7-20d'].acc, 1); assert.equal(d['21d+'].n, 1);
});
test('measure: words alone vs in a sentence, delayed answers only', () => {
  const id = ids(44), w = 'v:学生|がくせい';
  const evs = [rev(id, T0, w), rev(id, T0 + DAY, w, true, 'meaning'), rev(id, T0 + 3 * DAY, w, false, 'context'), rev(id, T0 + 9 * DAY, w, true, 'context')];
  const av = aloneVsSentence(evs, cat());
  assert.equal(av.vocab.alone.n, 1); assert.equal(av.vocab.sentence.n, 2); assert.equal(av.vocab.sentence.acc, 0.5);
});
test('measure: weekly trend, leech rate and frequent wrong answers', async () => {
  const id = ids(45), k = 'k:日', cfg = (await config()).status;
  const evs = [rev(id, T0 - 6 * DAY, k, false, 'kanji-meaning', { given: 'moon' }), rev(id, T0 - 4 * DAY, k, false, 'kanji-meaning', { given: 'moon' }), rev(id, T0 - 2 * DAY, k, false), rev(id, T0 - 2 * DAY, 'v:学生|がくせい')];
  const wk = weekly(evs, T0, 4); assert.equal(wk.length, 4); assert.equal(wk.reduce((a, w) => a + w.answers, 0), 4);
  const lr = leechRate(evs, cfg, T0); assert.equal(lr.studied, 2); assert.equal(lr.leeches, 1);
  assert.deepEqual(confusions(evs), [{ item: k, given: 'moon', n: 2 }]);
});

// ---------- planner: items, kanji, time and the days ahead ----------
const planFor = async (events, now, settings = { dailyMinutes: 65 }) => buildPlan({ cat: cat(), events, engine: v1Baseline, cfg: await config(), now, settings });
test('plan: new material is limited by items, and the binding limit is explained', async () => {
  const p = await planFor([], T0);
  assert.ok(p.newItems.budget > 0); assert.equal(p.newItems.limits.accuracy, (await config()).planner.startingNewItems);
  assert.ok(p.lessons.length >= 1); assert.ok(typeof p.newItems.why === 'string' && p.newItems.why.length > 10);
});
test('plan: a short day leaves room for less new material', async () => {
  const long = await planFor([], T0, { dailyMinutes: 65 }), short = await planFor([], T0, { dailyMinutes: 10 });
  assert.ok(short.newItems.limits.time < long.newItems.limits.time);
  assert.ok(short.newItems.budget <= long.newItems.budget);
});
test('plan: a heavy next few days stops new lessons, with the reason', async () => {
  const id = ids(46), vs = cat().items.filter(i => i.type === 'vocab').slice(0, 260);
  // met yesterday, answered again this morning → all due again within the next few days (none new today)
  const evs = [...vs.map((v, k) => rev(id, T0 - DAY - 2 * HOUR + k, v.id)), ...vs.map((v, k) => rev(id, T0 - HOUR + k, v.id))];
  const p = await planFor(evs, T0, { dailyMinutes: 30 });
  assert.equal(p.newItems.limits.lookahead, 0); assert.equal(p.lessons.length, 0); assert.ok(p.blockedBy && /reviews/.test(p.blockedBy));
});
test('plan: no more than the daily limit of new kanji', async () => {
  const id = ids(47), pl = (await config()).planner;
  const ks = cat().items.filter(i => i.type === 'kanji').slice(0, pl.maxNewKanjiPerDay);
  const evs = ks.map((k, i) => rev(id, T0 + i, k.id, true, 'kanji-meaning'));
  const p = await planFor(evs, T0 + HOUR);
  assert.equal(p.newItems.kanjiToday, pl.maxNewKanjiPerDay);
  const withKanji = p.lessons.filter(l => cat().lessonById[l].kanji.some(k => !evs.some(e => e.item === k)));
  assert.equal(withKanji.length, 0, 'no lesson with new kanji is offered');
});
test('plan: items already met today count against the day', async () => {
  const id = ids(48), vs = cat().items.filter(i => i.type === 'vocab').slice(0, 15);
  const p = await planFor(vs.map((v, k) => rev(id, T0 + k, v.id)), T0 + HOUR);
  assert.equal(p.newItems.newToday, 15); assert.equal(p.newItems.limits.accuracy, (await config()).planner.startingNewItems - 15);
});
test('typed: produce accepts any course word with exactly the same meaning', () => {
  const c = cat(), a = c.items.find(i => i.type === 'vocab' && i.word === '晩ご飯'), b = c.items.find(i => i.type === 'vocab' && i.word === '夕飯');
  const run = createRun({ cat: c, items: [a.id], makerOpts: { typed: true }, prefer: 'produce', rand: rng(8), newId: ids(49), clock: () => T0, slowMs: 15000 });
  run.next(); assert.ok(run.answer(b.kana).correct, 'ゆうはん is accepted for "dinner"');
});

// ---------- trial data: persistence and export ----------
import { createLocalUserRepo } from '../core/repo/user-repo.js';
import { memoryBackend } from '../core/repo/backends.js';
import { canonical } from '../core/events.js';
import { answerRows, dayRows, summary, toCsv, ANSWER_COLUMNS, DAY_COLUMNS } from '../core/learn/analysis.js';

const trialEvents = () => {
  const id = ids(60), b = 'p1-test', w = 'v:学生|がくせい';
  return [
    rev(id, T0, w, true, 'listen', { mode: 'choice', ctx: 'lesson', ms: 4000, build: b }),
    rev(id, T0 + 1000, w, false, 'reading', { mode: 'typed', given: 'gakusee, "x"', err: 'reading-miss', ctx: 'lesson', ms: 9000, build: b }),
    rev(id, T0 + 2000, 'k:学', true, 'kanji-reading', { mode: 'typed', facet: 'reading:on:がく', ctx: 'lesson', ms: 7000, build: b }),
    makeEvent('lesson', { lesson: 't1-l1', score: 0.5, n: 3, build: b }, { newId: id, now: T0 + 3000 }),
    makeEvent('session', { mode: 'lesson', lesson: 't1-l1', ms: 600000, teachMs: 240000, answers: 3, build: b }, { newId: id, now: T0 + 3001 }),
    rev(id, T0 + DAY, w, true, 'context', { mode: 'choice', ctx: 'review', ms: 300000, build: b })
  ];
};
test('trial data: every new field survives saving, export and import unchanged', async () => {
  const A = '11111111-1111-4111-8111-111111111111', defaults = (await config()).app.userDefaults;
  const r1 = createLocalUserRepo({ backend: memoryBackend(), prefix: 'jlpt2:', userId: A, defaults });
  const evs = trialEvents(); await r1.appendEvents(evs);
  const dump = JSON.parse(JSON.stringify(await r1.exportData()));
  const r2 = createLocalUserRepo({ backend: memoryBackend(), prefix: 'jlpt2:', userId: A, defaults });
  assert.deepEqual(await r2.importData(dump), { added: evs.length, skipped: 0 });
  assert.deepEqual((await r2.readEvents()).map(canonical).sort(), evs.map(canonical).sort());
  assert.deepEqual(await r2.importData(dump), { added: 0, skipped: evs.length }, 'importing twice adds nothing');
});
test('trial data: session events are checked', () => {
  const bad = { id: '11111111-1111-4111-8111-111111111111', kind: 'session', t: T0, v: 1, mode: 'nap', ms: -1, teachMs: 0, answers: 0 };
  const p = checkEvent(bad); assert.ok(p.some(x => /mode/.test(x)) && p.some(x => /ms must/.test(x)));
});
test('trial data: answers CSV has one row per answer, escapes text, and marks retries', () => {
  const rows = answerRows(trialEvents(), cat());
  assert.equal(rows.length, 4); assert.equal(rows[1].delay_bucket, 'retry'); assert.equal(rows[3].delay_bucket, '1d');
  const csv = toCsv(ANSWER_COLUMNS, rows), lines = csv.trim().split('\n');
  assert.equal(lines.length, 5); assert.ok(csv.includes('"gakusee, ""x"""'), 'commas and quotes are escaped');
  assert.equal(rows[2].facet, 'reading:on:がく'); assert.equal(rows[1].mode, 'typed');
});
test('trial data: day rows add up time from sessions and capped answer times', () => {
  const d = dayRows(trialEvents(), cat());
  assert.equal(d.length, 2); assert.equal(d[0].answers, 3); assert.equal(d[0].new_items, 2); assert.equal(d[0].session_minutes, 10); assert.equal(d[0].teach_minutes, 4);
  assert.equal(d[1].answer_minutes, 1, 'a 5-minute answer is capped at 60 s'); assert.equal(d[1].delayed_first_try, 1);
  assert.deepEqual(Object.keys(d[0]), DAY_COLUMNS);
});
test('trial data: the summary covers every area of the trial review', async () => {
  const cfg = await config(), s = summary({ events: trialEvents(), cat: cat(), cfg, settings: cfg.app.userDefaults, now: T0 + 2 * DAY });
  ['accuracyByDelay', 'standaloneVsContext', 'typedVsChoice', 'statuses', 'leeches', 'difficultItems', 'frequentWrongAnswers', 'days', 'weekly', 'config', 'builds'].forEach(k => assert.ok(k in s, k));
  assert.equal(s.accuracyByDelay.kanjiReadings.first.n, 1); assert.equal(s.accuracyByDelay.listening.first.n, 1);
  assert.equal(s.typedVsChoice.all.typed.n, 1, 'the typed retry is not a first attempt');
  assert.equal(s.config.planner.maxNewKanjiPerDay, cfg.planner.maxNewKanjiPerDay);
  assert.ok(JSON.stringify(s).length < 200000);
});
