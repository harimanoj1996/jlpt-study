/* Tiny test harness that works in JavaScriptCore (jsc) and in the browser. */
const tests = [];
export const SKIP = Symbol('skip');
export function test(name, fn) { tests.push({ name, fn }); }
export class AssertionError extends Error {}
const fmt = v => { try { return JSON.stringify(v); } catch (e) { return String(v); } };
export const assert = {
  ok(v, msg) { if (!v) throw new AssertionError(msg || `expected truthy, got ${fmt(v)}`); },
  equal(a, b, msg) { if (a !== b) throw new AssertionError(`${msg ? msg + ': ' : ''}expected ${fmt(b)}, got ${fmt(a)}`); },
  notEqual(a, b, msg) { if (a === b) throw new AssertionError(`${msg ? msg + ': ' : ''}expected anything but ${fmt(b)}`); },
  deepEqual(a, b, msg) { if (fmt(a) !== fmt(b)) throw new AssertionError(`${msg ? msg + ': ' : ''}\n  expected ${fmt(b)}\n  got      ${fmt(a)}`); },
  near(a, b, eps, msg) { if (!(Math.abs(a - b) <= eps)) throw new AssertionError(`${msg ? msg + ': ' : ''}expected ${b} ± ${eps}, got ${a}`); },
  throws(fn, re, msg) {
    try { fn(); } catch (e) { if (re && !re.test(e.message)) throw new AssertionError(`${msg || 'wrong error'}: ${e.message}`); return; }
    throw new AssertionError(msg || 'expected an error');
  },
  async rejects(fn, re, msg) {
    try { await fn(); } catch (e) { if (re && !re.test(e.message)) throw new AssertionError(`${msg || 'wrong error'}: ${e.message}`); return; }
    throw new AssertionError(msg || 'expected a rejection');
  }
};
export async function run(log = s => (typeof print === 'function' ? print(s) : console.log(s))) {
  let pass = 0, skipped = 0; const fails = [];
  for (const t of tests) {
    try { const r = await t.fn(); if (r === SKIP) { skipped++; log('  – ' + t.name + ' (skipped in this environment)'); } else { pass++; log('  ✓ ' + t.name); } }
    catch (e) { fails.push({ name: t.name, error: e }); log('  ✗ ' + t.name + '\n      ' + (e && e.message)); }
  }
  log(`\n${pass} passed, ${fails.length} failed, ${skipped} skipped, ${tests.length} total`);
  return { pass, fails, skipped, total: tests.length };
}
