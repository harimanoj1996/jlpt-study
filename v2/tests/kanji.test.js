import { test, assert } from './harness.js';
import { buildCatalog, sourceFrom } from '../core/content.js';
import { parseReadings, alignWord, buildKanjiLinks } from '../core/learn/readings.js';
import { toRomaji } from '../core/learn/romaji.js';

let _c, _l; const cat = () => _c || (_c = buildCatalog(sourceFrom(globalThis)));
const links = () => _l || (_l = buildKanjiLinks(cat()));
const ro = ch => { const k = cat().byId['k:' + ch]; return k ? parseReadings(k.kun, k.on) : null; };
const al = (w, k) => alignWord(w, k, ro).map(p => `${p.ch}:${p.kind}:${p.reading || '-'}`).join(' ');

test('readings: on and kun readings are parsed and kept apart', () => {
  assert.deepEqual(parseReadings('まな(ぶ)', 'ガク').map(r => r.type + ':' + r.key), ['on:がく', 'kun:まな']);
  assert.deepEqual(parseReadings('ひ・か', 'ニチ・ジツ').map(r => r.type + ':' + r.key), ['on:にち', 'on:じつ', 'kun:ひ', 'kun:か']);
});
test('readings: plain, sound-change and okurigana words are credited to the right reading', () => {
  assert.equal(al('学生', 'がくせい'), '学:matched:on:がく 生:matched:on:せい');
  assert.equal(al('学校', 'がっこう'), '学:sound-change:on:がく 校:matched:on:こう');
  assert.equal(al('日記', 'にっき'), '日:sound-change:on:にち 記:unknown:-', '記 is not a course kanji: no reading credited to it');
  assert.equal(al('生まれる', 'うまれる'), '生:matched:kun:う');
});
test('readings: whole-word readings credit no kanji; unlisted readings are not guessed', () => {
  assert.equal(al('今日', 'きょう'), '今:special:- 日:special:-');
  assert.equal(al('一人', 'ひとり'), '一:special:- 人:special:-');
  assert.ok(/^行:unlisted:-$/.test(al('行う', 'おこなう')));
});
test('readings: every kanji reading credited by a word is one of that kanji\'s listed readings', () => {
  const { links: L } = links();
  Object.entries(L).forEach(([kid, x]) => x.words.filter(w => w.reading).forEach(w => assert.ok(x.readings.some(r => r.id === w.reading), `${kid} ${w.word}`)));
});
test('readings: a reading is taught in the earliest lesson whose word uses it', () => {
  const { links: L, order } = links();
  const r = L['k:学'].readings.find(x => x.id === 'on:がく');
  assert.ok(r.taughtIn); r.words.forEach(w => assert.ok(order[cat().byId[w].lesson] >= order[r.taughtIn]));
});
test('readings: most word–kanji pairs are credited; the rest are flagged for review, not hidden', () => {
  const { links: L, flags } = links();
  const all = Object.values(L).flatMap(x => x.words), credited = all.filter(w => w.reading).length;
  assert.ok(credited / all.length > 0.8, `${credited}/${all.length}`);
  assert.ok(flags.length > 0 && flags.every(f => f.detail));
});
test('romaji: simple Hepburn with doubled consonants, ん and small ゃゅょ', () => {
  assert.equal(toRomaji('がっこう'), 'gakkou'); assert.equal(toRomaji('がくせい'), 'gakusei');
  assert.equal(toRomaji('しゃしん'), 'shashin'); assert.equal(toRomaji('きょう'), 'kyou');
  assert.equal(toRomaji('こんいん'), "kon'in"); assert.equal(toRomaji('ちょっと'), 'chotto'); assert.equal(toRomaji('コーヒー'), 'koohii');
});

// ---------- taught vs encountered vs evidence (per user) ----------
import { userKanjiState, readingStates, readingQuestionWords, exampleWords } from '../core/learn/kanji-progress.js';
import { createQuestionMaker } from '../core/learn/questions.js';
import { makeEvent, checkEvent } from '../core/events.js';
import { config, ids, rng } from './fixtures.js';
import { DAY } from '../core/util.js';

const T0 = new Date('2027-01-10T08:00:00').getTime();
const gaku = () => links().links['k:学'].readings.find(r => r.id === 'on:がく');

test('kanji progress: before any lesson, readings are "coming", not taught, with no status', async () => {
  const st = readingStates('k:学', links(), userKanjiState([]), (await config()).status, T0);
  assert.ok(st.length >= 2); assert.ok(st.every(r => r.state !== 'taught' && r.status == null));
});
test('kanji progress: meeting a word or answering its meaning does not teach or prove a kanji reading', async () => {
  const id = ids(30), w = gaku().words[0];
  const evs = [makeEvent('review', { item: w, grade: 3, correct: true, qtype: 'meaning' }, { newId: id, now: T0 })];
  const r = readingStates('k:学', links(), userKanjiState(evs), (await config()).status, T0 + DAY).find(x => x.id === 'on:がく');
  assert.equal(r.encountered, true); assert.equal(r.state, 'coming'); assert.equal(r.status, null);
});
test('kanji progress: a studied lesson teaches its readings; only reading answers give evidence, per reading', async () => {
  const id = ids(31), cfg = (await config()).status, f = 'reading:on:がく';
  const evs = [makeEvent('lesson', { lesson: gaku().taughtIn, score: 0.5 }, { newId: id, now: T0 }),
    makeEvent('review', { item: 'k:学', grade: 3, correct: true, qtype: 'kanji-meaning' }, { newId: id, now: T0 + 1 }),
    makeEvent('review', { item: 'k:学', grade: 3, correct: true, qtype: 'kanji-reading', facet: f }, { newId: id, now: T0 + 2 }),
    makeEvent('review', { item: 'k:学', grade: 3, correct: true, qtype: 'kanji-reading', facet: f }, { newId: id, now: T0 + 2 * DAY })];
  const st = readingStates('k:学', links(), userKanjiState(evs), cfg, T0 + 2 * DAY);
  const g = st.find(x => x.id === 'on:がく');
  assert.equal(g.state, 'taught'); assert.equal(g.status, 'reviewing'); assert.equal(g.answers, 2);
  st.filter(x => x.id !== 'on:がく').forEach(x => assert.ok(x.answers === 0, x.id + ' has no evidence'));
});
test('kanji progress: reading questions only use met words with a taught reading (no 今日-style words)', () => {
  const id = ids(32), c = cat();
  const lesson = gaku().taughtIn;
  const user = userKanjiState([makeEvent('lesson', { lesson, score: 1 }, { newId: id, now: T0 })]);
  assert.deepEqual(readingQuestionWords('k:学', links(), user, c), [], 'taught but no word met yet');
  const inLesson = readingQuestionWords('k:学', links(), userKanjiState([]), c, lesson);
  assert.ok(inLesson.length > 0 && inLesson.every(w => c.byId[w.word].lesson === lesson && w.reading));
  const today = readingQuestionWords('k:今', links(), userKanjiState([]), c, c.byId['v:今日|きょう']?.lesson);
  assert.ok(today.every(w => w.word !== 'v:今日|きょう'), 'whole-word readings are never used');
});
test('kanji progress: reading questions record which reading they tested; facets are validated', () => {
  const c = cat(), lesson = gaku().taughtIn;
  const qm = createQuestionMaker(c, { readingWords: kid => readingQuestionWords(kid, links(), userKanjiState([]), c, lesson) });
  const q = qm.question('k:学', [], rng(1), 'kanji-reading');
  assert.equal(q.qtype, 'kanji-reading'); assert.ok(/^reading:on:がく$/.test(q.facet), q.facet);
  const bad = { id: '11111111-1111-4111-8111-111111111111', kind: 'review', t: T0, v: 1, item: 'k:学', grade: 3, correct: true, qtype: 'meaning', facet: 'reading:on:がく' };
  assert.ok(checkEvent(bad).some(p => /only kanji-reading/.test(p)));
});
test('kanji card: 2–4 example words, own-lesson words first, upcoming ones labelled', () => {
  const c = cat(), ex = exampleWords('k:学', links(), userKanjiState([]), c);
  assert.ok(ex.length >= 2 && ex.length <= 4);
  assert.equal(c.byId[ex[0].word].lesson, c.byId['k:学'].lesson);
  ex.forEach(w => assert.ok(['this lesson', 'met', 'coming later'].includes(w.when)));
  ex.forEach(w => assert.ok(c.byId[w.word].word.includes('学'), 'every example contains the kanji'));
});
