/* Loads and checks the JSON files in v2/config. Every rule the app relies on lives there, not in code. */
import { deepFreeze } from './util.js';

export const CONFIG_FILES = ['app', 'jlpt-n4-exam', 'status', 'planner'];

export class ConfigError extends Error {
  constructor(file, problems) { super(`${file}.json: ${problems.join('; ')}`); this.file = file; this.problems = problems; }
}

const isNum = x => typeof x === 'number' && isFinite(x);
const isStr = x => typeof x === 'string' && x.length > 0;

const VALIDATORS = {
  app(c, p) {
    if (c.schemaVersion !== 2) p.push('schemaVersion must be 2');
    if (!isStr(c.build) || c.build.length > 40) p.push('build must be a short label (recorded with every answer)');
    if (!c.auth || !['local-dev'].includes(c.auth.provider)) p.push('auth.provider must be local-dev (the only provider in this build)');
    if (!c.storage || !['indexedDB', 'localStorage', 'memory'].includes(c.storage.backend)) p.push('storage.backend must be indexedDB, localStorage or memory');
    if (!c.storage || !isStr(c.storage.prefix)) p.push('storage.prefix is required');
    if (!c.scheduler || !isStr(c.scheduler.default)) p.push('scheduler.default is required');
    const d = c.userDefaults || {};
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.examDate || '')) p.push('userDefaults.examDate must be YYYY-MM-DD');
    if (!isNum(d.dailyMinutes) || d.dailyMinutes <= 0) p.push('userDefaults.dailyMinutes must be positive');
    if (!c.v1 || c.v1.readOnly !== true) p.push('v1.readOnly must be true: V2 never writes V1 data');
    if (c.v1 && c.storage && isStr(c.v1.stateKeyPrefix) && c.v1.stateKeyPrefix.startsWith(c.storage.prefix)) p.push('storage.prefix must not overlap the V1 key prefix');
  },
  'jlpt-n4-exam'(c, p) {
    if (!Array.isArray(c.booklets) || !c.booklets.length) p.push('booklets must be a non-empty list');
    else c.booklets.forEach((b, i) => { if (!isStr(b.id) || !isNum(b.minutes) || b.minutes <= 0) p.push(`booklets[${i}] needs an id and positive minutes`); });
    const bIds = new Set((c.booklets || []).map(b => b.id));
    if (!Array.isArray(c.scoringSections) || !c.scoringSections.length) p.push('scoringSections must be a non-empty list');
    else c.scoringSections.forEach((s, i) => {
      if (!isStr(s.id) || !isNum(s.max) || !isNum(s.min)) p.push(`scoringSections[${i}] needs id, max and min`);
      else if (s.min < 0 || s.min > s.max) p.push(`scoringSections[${i}].min must be between 0 and max`);
      (s.booklets || []).forEach(b => { if (!bIds.has(b)) p.push(`scoringSections[${i}] names unknown booklet "${b}"`); });
    });
    const sumMax = (c.scoringSections || []).reduce((a, s) => a + (s.max || 0), 0);
    if (!c.overall || !isNum(c.overall.max) || !isNum(c.overall.pass)) p.push('overall needs max and pass');
    else {
      if (c.overall.max !== sumMax) p.push(`overall.max (${c.overall.max}) must equal the sum of section maxima (${sumMax})`);
      if (c.overall.pass < 0 || c.overall.pass > c.overall.max) p.push('overall.pass must be between 0 and overall.max');
    }
  },
  status(c, p) {
    ['reviewingGapDays', 'retainedGapDays', 'masteredGapDays', 'masteredQuestionTypes', 'leechLapses', 'leechWindowDays']
      .forEach(k => { if (!isNum(c[k]) || c[k] <= 0) p.push(`${k} must be a positive number`); });
    if (c.reviewingGapDays >= c.retainedGapDays || c.retainedGapDays >= c.masteredGapDays) p.push('gaps must rise: reviewing < retained < mastered');
  },
  planner(c, p) {
    if (!Array.isArray(c.allowance) || !c.allowance.length) p.push('allowance must be a non-empty list');
    else {
      for (let i = 1; i < c.allowance.length; i++) if (!(c.allowance[i].minAccuracy < c.allowance[i - 1].minAccuracy)) p.push('allowance rows must be in falling minAccuracy order');
      if (c.allowance[c.allowance.length - 1].minAccuracy !== 0) p.push('the last allowance row must have minAccuracy 0');
    }
    if (!isNum(c.maxNewGrammarPerDay)) p.push('maxNewGrammarPerDay is required');
    if (!isNum(c.maxNewKanjiPerDay) || c.maxNewKanjiPerDay < 1) p.push('maxNewKanjiPerDay must be at least 1');
    (c.allowance || []).forEach((r, i) => { if (!isNum(r.newItems) || r.newItems < 0) p.push(`allowance[${i}].newItems must be ≥ 0`); });
    const t = c.time || {};
    ['defaultSecondsPerAnswer', 'teachSecondsPerItem', 'questionsPerNewItem', 'reviewShareOfTime', 'lookaheadDays'].forEach(k => { if (!isNum(t[k]) || t[k] <= 0) p.push(`time.${k} must be positive`); });
    if (t.reviewShareOfTime > 1) p.push('time.reviewShareOfTime must be at most 1');
    if (!isNum(c.minAnswersForAccuracy) || c.minAnswersForAccuracy < 50) p.push('minAnswersForAccuracy must be at least 50 (no limit changes from a tiny sample)');
    if (!isNum(t.minAnswersForTiming) || t.minAnswersForTiming < 50) p.push('time.minAnswersForTiming must be at least 50');
  }
};

export function validateConfig(name, obj) {
  const p = [];
  if (!obj || typeof obj !== 'object') p.push('must be a JSON object');
  else if (VALIDATORS[name]) VALIDATORS[name](obj, p);
  return p;
}

/** readJson(name) → Promise<object>. Returns one frozen object keyed by file name; throws ConfigError on any problem. */
export async function loadConfig(readJson) {
  const out = {};
  for (const name of CONFIG_FILES) {
    const obj = await readJson(name);
    const problems = validateConfig(name, obj);
    if (problems.length) throw new ConfigError(name, problems);
    out[name] = obj;
  }
  return deepFreeze(out);
}
