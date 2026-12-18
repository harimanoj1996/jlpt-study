/* JLPT pass rules, read from config. Works on scaled section scores (e.g. an official score report). */

/** scores: { [sectionId]: number }. Returns per-section results and the overall verdict. */
export function evaluateScores(rules, scores) {
  const sections = rules.scoringSections.map(s => {
    const v = scores[s.id];
    if (typeof v !== 'number' || !isFinite(v)) throw new Error(`Missing score for section "${s.id}"`);
    if (v < 0 || v > s.max) throw new Error(`Score for "${s.id}" must be between 0 and ${s.max}`);
    return { id: s.id, label: s.label, score: v, max: s.max, min: s.min, pass: v >= s.min };
  });
  const total = sections.reduce((a, s) => a + s.score, 0);
  const totalPass = total >= rules.overall.pass;
  const failed = sections.filter(s => !s.pass).map(s => s.id);
  if (!totalPass) failed.push('overall');
  return { sections, total, max: rules.overall.max, totalPass, pass: failed.length === 0, failed };
}

/** Total exam time in minutes. */
export const totalMinutes = rules => rules.booklets.reduce((a, b) => a + b.minutes, 0);

/** Raw percentage from correct/total. Deliberately NOT converted to official points. */
export function rawPercent(correct, total) {
  if (!(total > 0)) return null;
  return Math.round(correct / total * 1000) / 10;
}
