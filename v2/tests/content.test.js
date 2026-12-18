import { test, assert, SKIP } from './harness.js';
import { buildCatalog, sourceFrom, inventory } from '../core/content.js';

let _cat;
const cat = () => _cat || (_cat = buildCatalog(sourceFrom(globalThis)));
const V1 = () => globalThis.__V1Model;

test('content: catalog builds from the V1 data files without errors', () => {
  const c = cat();
  assert.ok(c.items.length > 1000); assert.equal(c.themes.length, 52);
});
test('content: every V1 word line is accounted for (kept, or flagged as a merged duplicate)', () => {
  const c = cat();
  const vocab = c.items.filter(i => i.type === 'vocab').length;
  const merged = c.flags.filter(f => f.kind === 'merged-duplicate').length;
  assert.equal(vocab + merged, c.stats.sourceVocabLines);
});
test('content: every V1 reading passage and listening item is kept (all four listening types)', () => {
  const c = cat();
  assert.equal(c.items.filter(i => i.type === 'reading').length, globalThis.READINGS.length);
  const ls = c.items.filter(i => i.type === 'listening');
  assert.equal(ls.length, globalThis.LISTENING.length);
  assert.deepEqual([...new Set(ls.map(i => i.qtype))].sort(), ['point', 'quick', 'task', 'utter']);
  assert.ok(ls.every(i => i.prompt && i.options.length >= 3 && i.options[i.answer] != null), 'each has a prompt and a valid answer');
});
test('content: nothing is marked verified while the source files are missing', () => {
  const c = cat();
  const notUnverified = c.items.filter(i => i.prov !== 'unverified');
  assert.equal(notUnverified.length, 0, 'all V1 content starts unverified');
  assert.ok(c.items.every(i => i.file), 'every item names the V1 file it came from');
});
test('content: references hold together (lessons → items, items → lessons)', () => {
  const c = cat();
  c.lessons.forEach(l => [...l.vocab, ...l.kanji, ...l.kana].forEach(id => assert.ok(c.byId[id], `${l.id} → ${id}`)));
  c.items.filter(i => i.type === 'vocab' || i.type === 'kanji' || i.type === 'kana').forEach(i => assert.ok(c.lessonById[i.lesson], `${i.id} has a lesson`));
});
test('content: ids are unique', () => {
  const c = cat();
  assert.equal(new Set(c.items.map(i => i.id)).size, c.items.length);
  assert.equal(new Set(c.lessons.map(l => l.id)).size, c.lessons.length);
});

// ---- parity with V1 itself (runs where V1's model.js is loaded: the jsc runner) ----
test('parity: lesson ids, order, titles and themes match V1 exactly', () => {
  if (!V1()) return SKIP;
  const c = cat();
  assert.deepEqual(c.lessons.map(l => [l.id, l.theme, l.kind, l.title, l.n]), V1().lessons.map(l => [l.id, l.theme, l.kind, l.title, l.n]));
});
test('parity: each lesson holds the same vocabulary, kanji, grammar and kana as in V1', () => {
  if (!V1()) return SKIP;
  const c = cat();
  V1().lessons.forEach(l => {
    const m = c.lessonById[l.id];
    assert.deepEqual([m.vocab, m.kanji, m.grammar, m.kana], [l.vocab, l.kanji, l.grammar, l.kana || []], l.id);
  });
});
test('parity: item ids match V1 (vocab, kanji, grammar, kana) so saved progress maps 1:1', () => {
  if (!V1()) return SKIP;
  const c = cat();
  const ids = t => c.items.filter(i => i.type === t).map(i => i.id).sort();
  assert.deepEqual(ids('vocab'), V1().vocab.map(v => v.id).sort());
  assert.deepEqual(ids('kanji'), V1().kanji.map(k => k.id).sort());
  assert.deepEqual(ids('grammar'), V1().grammar.map(g => g.id).sort());
  assert.deepEqual(ids('kana'), V1().kana.map(k => k.id).sort());
});
test('parity: kanji and grammar sit in the same lesson and theme as in V1', () => {
  if (!V1()) return SKIP;
  const c = cat();
  V1().kanji.forEach(k => { const m = c.byId[k.id]; assert.deepEqual([m.lesson, m.theme], [k.lesson, k.theme], k.ch); });
  V1().grammar.forEach(g => { const m = c.byId[g.id]; assert.deepEqual([m.lesson || undefined, m.theme], [g.lesson, g.theme], g.id); });
});
test('content: inventory counts by type, level and provenance', () => {
  const inv = inventory(cat());
  assert.equal(inv.vocab.total, inv.vocab.byLevel.N5 + inv.vocab.byLevel.N4);
  assert.equal(inv.kanji.byProv.unverified, inv.kanji.total);
});
