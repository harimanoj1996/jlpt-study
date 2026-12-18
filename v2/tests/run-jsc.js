/*
 * Headless test runner for JavaScriptCore. Run from the project root:  tools/test-v2.sh
 * Loads V1's data files AND V1's own model.js (read-only, in memory) so the parity tests can
 * compare V2 against V1's real code. Nothing is written to disk or to any browser.
 */
globalThis.window = globalThis;
const mem = {};
globalThis.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; }, key: i => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; } };
globalThis.__readJson = async p => JSON.parse(readFile(p));
['vocab', 'vocab_n4', 'grammar', 'kanji', 'course', 'kana', 'mnemonics', 'sensei', 'grammar_n4', 'listening', 'wordtypes'].forEach(f => load(`src/data/${f}.js`));
// snapshot the data before V1's model.js runs (it adds fields to GRAMMAR objects)
load('src/kana.js');
const realNow = Date.now; let fake = null;
Date.now = () => (fake == null ? realNow() : fake);
globalThis.__clock = { set: t => { fake = t; } };
load('src/model.js');
window.Model.load();
globalThis.__V1Model = window.Model;

const { run } = await import('./all.js');
const res = await run();
if (res.fails.length) throw new Error(`${res.fails.length} test(s) failed`);
