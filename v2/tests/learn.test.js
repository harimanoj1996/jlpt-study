import { test, assert } from './harness.js';
import { buildCatalog, sourceFrom } from '../core/content.js';
import { buildKanjiLinks } from '../core/learn/readings.js';
import { createQuestionMaker, gradeAnswer } from '../core/learn/questions.js';
import { parse, surface, targetOf, blank } from '../core/learn/text.js';
import { createRun, lessonItems } from '../core/learn/run.js';
import { buildPlan, allowanceFor, doneLessons } from '../core/learn/plan.js';
import { makeEvent, checkEvent } from '../core/events.js';
import { v1Baseline } from '../core/scheduler/v1-baseline.js';
import { config, rng, ids } from './fixtures.js';
import { DAY, HOUR } from '../core/util.js';

let _c; const cat = () => _c || (_c = buildCatalog(sourceFrom(globalThis)));
const T0 = new Date('2027-01-10T08:00:00').getTime();
const rev = (newId, t, item, correct = true, qtype = 'meaning') => makeEvent('review', { item, grade: correct ? 3 : 1, correct, qtype }, { newId, now: t });
const lessonEv = (newId, t, lesson, score = 1) => makeEvent('lesson', { lesson, score }, { newId, now: t });

// ---------- sentence markup ----------
test('text: furigana, targets and spaces are parsed without changing the sentence', () => {
  const m = '私{わたし} [は] 学生{がくせい} です。';
  assert.equal(surface(m), '私は学生です。'); assert.equal(targetOf(m), 'は');
  assert.deepEqual(parse(m)[0], { t: '私', r: 'わたし' });
  assert.deepEqual(parse('今日{きょう}は')[0], { t: '今日', r: 'きょう' });
});
test('text: blanking a target or a word keeps the rest of the sentence intact', () => {
  const m = '毎朝{まいあさ} 六時{ろくじ}に 起{お}きます。';
  const b = blank(m, '六時');
  assert.equal(b.filter(t => t.blank).length, 1);
  assert.equal(b.map(t => (t.blank ? '＿' : t.t)).join(''), '毎朝＿に起きます。');
  assert.equal(blank(m, '学校'), null);
  assert.equal(blank('これ [は] 本{ほん} です。', 'target').map(t => (t.blank ? '＿' : t.t)).join(''), 'これ＿本です。');
});

// ---------- questions: built only from existing content ----------
test('questions: every vocab, kanji, grammar and kana item gets at least one question type', () => {
  const qm = createQuestionMaker(cat());
  const none = cat().items.filter(i => ['vocab', 'kanji', 'grammar', 'kana'].includes(i.type) && !qm.types(i).length).map(i => i.id);
  assert.deepEqual(none, []);
});
test('questions: every question has the right answer exactly once among distinct options', () => {
  const qm = createQuestionMaker(cat(), { links: buildKanjiLinks(cat()) }), rand = rng(5);
  cat().items.filter(i => ['vocab', 'kanji', 'grammar', 'kana'].includes(i.type)).forEach(it => qm.types(it).forEach(qt => {
    const q = qm.make(it, qt, rand);
    assert.ok(q.options.length >= 2, `${it.id} ${qt} has options`);
    assert.equal(new Set(q.options).size, q.options.length, `${it.id} ${qt} options are distinct`);
    assert.ok(q.answer >= 0, `${it.id} ${qt} includes the answer`);
  }));
});
test('questions: options and sentences all come from the catalog (no invented content)', () => {
  const c = cat(), qm = createQuestionMaker(c), rand = rng(6);
  const strings = new Set();
  c.items.forEach(i => ['word', 'kana', 'meaning', 'ro'].forEach(k => i[k] && strings.add(i[k]) && strings.add(String(i[k]).replace(/^〜/, ''))));
  const exampleTargets = new Set(c.items.filter(i => i.type === 'grammar').flatMap(g => g.examples.map(e => targetOf(e[0]))));
  const exampleSentences = new Set(c.items.filter(i => i.type === 'grammar').flatMap(g => g.examples.map(e => e[1])));
  c.items.filter(i => ['vocab', 'kanji', 'grammar', 'kana'].includes(i.type)).slice(0, 900).forEach(it => qm.types(it).forEach(qt => {
    const q = qm.make(it, qt, rand);
    q.options.forEach(o => assert.ok(strings.has(o) || exampleTargets.has(o), `${it.id} ${qt}: option "${o}" not in catalog`));
    if (q.prompt.kind === 'sentence') assert.ok(exampleSentences.has(q.prompt.en), `${it.id}: sentence comes from an existing example`);
  }));
});
test('questions: the type least asked so far is chosen, spreading evidence across types', () => {
  const qm = createQuestionMaker(cat()), id = ids(1);
  const v = cat().items.find(i => i.type === 'vocab' && qm.types(i).includes('reading'));
  const hist = [rev(id, T0, v.id, true, 'meaning'), rev(id, T0 + 1, v.id, true, 'produce')];
  const q = qm.question(v.id, hist, rng(2));
  assert.ok(!['meaning', 'produce'].includes(q.qtype), q.qtype);
});
test('grading: wrong → again, slow → hard, otherwise good; "easy" is never given', () => {
  assert.equal(gradeAnswer(false, 1000, 15000), 1);
  assert.equal(gradeAnswer(true, 20000, 15000), 2);
  assert.equal(gradeAnswer(true, 3000, 15000), 3);
});

// ---------- a study run ----------
test('run: each answer is one valid, unique event; wrong items return once at the end', () => {
  let now = T0; const id = ids(3), c = cat();
  const lesson = c.lessonById['t1-l1'];
  const items = lessonItems(c, lesson, rng(1));
  const run = createRun({ cat: c, items, rand: rng(4), newId: id, clock: () => now, slowMs: 15000, context: 'lesson' });
  const events = []; let first = true;
  for (let q = run.next(); q; q = run.next()) {
    now += 4000;
    const wrong = first; first = false;               // get the very first one wrong
    const r = run.answer(wrong ? (q.answer + 1) % q.options.length : q.answer);
    assert.equal(checkEvent(r.event).length, 0); events.push(r.event);
  }
  assert.equal(events.length, items.length + 1, 'one retry');
  assert.equal(new Set(events.map(e => e.id)).size, events.length);
  assert.near(run.score(), (items.length - 1) / items.length, 1e-9);
  assert.equal(events[0].err != null, true);
});

// ---------- the daily plan ----------
const planFor = async (events, now) => { const cfg = await config(); return buildPlan({ cat: cat(), events, engine: v1Baseline, cfg, now }); };
test('plan: a new user starts with the starting allowance and the first lesson', async () => {
  const p = await planFor([], T0);
  assert.equal(p.due.length, 0); assert.equal(p.next, 't1-l1');
  assert.ok(p.lessons.length >= 1 && p.lessons[0] === 't1-l1'); assert.ok(/starting allowance/.test(p.reason));
});
test('plan: allowance follows recent accuracy bands from config', async () => {
  const pl = (await config()).planner;
  const at = acc => allowanceFor({ n: 100, ok: acc * 100, acc }, pl).lessons;
  assert.equal(at(0.9), 3); assert.equal(at(0.8), 2); assert.equal(at(0.72), 1); assert.equal(at(0.5), 0);
});
test('plan: items answered yesterday are due today; missed ones come first', async () => {
  const id = ids(4); const y = T0 - DAY;
  const evs = [rev(id, y, 'v:学生|がくせい'), rev(id, y + 1000, 'v:先生|せんせい', false), rev(id, y + 2000, 'v:先生|せんせい', false)];
  const p = await planFor(evs, T0 + 2 * HOUR);
  assert.deepEqual(p.due, ['v:先生|せんせい', 'v:学生|がくせい']);
});
test('plan: a passed lesson is not offered again; a failed one is', async () => {
  const id = ids(5);
  assert.notEqual((await planFor([lessonEv(id, T0 - DAY, 't1-l1', 0.9)], T0)).next, 't1-l1');
  assert.equal((await planFor([lessonEv(id, T0 - DAY, 't1-l1', 0.5)], T0)).next, 't1-l1');
});
test('plan: a review backlog over the cap stops new lessons, with the reason shown', async () => {
  const id = ids(6), c = cat();
  const evs = c.items.filter(i => i.type === 'vocab').slice(0, 200).map((v, k) => rev(id, T0 - 8 * DAY + k, v.id));
  const p = await planFor(evs, T0);
  assert.ok(p.backlog); assert.equal(p.lessons.length, 0); assert.ok(p.due.length <= p.cap); assert.ok(/catch up/.test(p.reason));
});
test('plan: low accuracy means reviews only; coming back after a break limits new lessons to 1', async () => {
  const id = ids(7), c = cat(); const vs = c.items.filter(i => i.type === 'vocab').slice(0, 30);
  const few = vs.map((v, k) => rev(id, T0 - DAY + k, v.id, k % 2 === 0));
  assert.ok((await planFor(few, T0)).lessons.length > 0, '30 answers is too small a sample to cut new material');
  const many = c.items.filter(i => i.type === 'vocab').slice(0, 120).map((v, k) => rev(id, T0 - DAY + k, v.id, k % 2 === 0));
  assert.equal((await planFor(many, T0)).lessons.length, 0);
  const old = vs.map((v, k) => rev(id, T0 - 10 * DAY + k, v.id));
  const p = await planFor(old, T0);
  assert.ok(p.returning); assert.ok(p.lessons.length <= 1);
});
test('plan: three missed days in two weeks puts an item into repair', async () => {
  const id = ids(8); const k = 'k:日';
  const p = await planFor([rev(id, T0 - 6 * DAY, k, false), rev(id, T0 - 4 * DAY, k, false), rev(id, T0 - 2 * DAY, k, false)], T0);
  assert.deepEqual(p.repair, [k]);
});
test('plan: replaying the same events twice gives the same plan (derived data only)', async () => {
  const id = ids(9); const evs = [rev(id, T0 - DAY, 'v:学生|がくせい'), lessonEv(id, T0 - DAY, 't1-l1')];
  const a = await planFor(evs, T0), b = await planFor([...evs].reverse().sort((x, y) => x.t - y.t), T0);
  assert.deepEqual([a.due, a.lessons, a.next], [b.due, b.lessons, b.next]);
});
test('plan: two users\' plans depend only on their own events', async () => {
  const id = ids(10);
  const hari = [lessonEv(id, T0 - DAY, 't1-l1'), rev(id, T0 - DAY, 'v:学生|がくせい')];
  const pa = await planFor(hari, T0), pb = await planFor([], T0);
  assert.equal(pb.next, 't1-l1'); assert.notEqual(pa.next, 't1-l1'); assert.equal(pb.due.length, 0);
});
