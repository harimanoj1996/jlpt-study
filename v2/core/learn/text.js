/*
 * Japanese example markup used by V1's data:  漢字{かんじ} gives furigana; [ ... ] marks the grammar
 * target; spaces mark chunk boundaries and are not shown. These helpers parse it without changing it.
 */
const KANJI = /[㐀-鿿々〆ヶ]/;

/** → [{ t: text, r?: reading, target?: true }] */
export function parse(markup) {
  const out = []; let target = false, buf = '';
  const flush = () => { if (buf) { out.push(target ? { t: buf, target: true } : { t: buf }); buf = ''; } };
  for (let i = 0; i < markup.length; i++) {
    const ch = markup[i];
    if (ch === '{') {
      const end = markup.indexOf('}', i);
      const reading = markup.slice(i + 1, end);
      let j = buf.length; while (j > 0 && KANJI.test(buf[j - 1])) j--;
      const base = buf.slice(j); buf = buf.slice(0, j); flush();
      out.push(target ? { t: base, r: reading, target: true } : { t: base, r: reading });
      i = end; continue;
    }
    if (ch === '[') { flush(); target = true; continue; }
    if (ch === ']') { flush(); target = false; continue; }
    if (ch === ' ') continue;
    buf += ch;
  }
  flush();
  return out;
}
export const surface = markup => parse(markup).map(x => x.t).join('');
export const targetOf = markup => parse(markup).filter(x => x.target).map(x => x.t).join('');

/**
 * Replaces a span of the sentence with a blank. which: 'target' (the grammar target) or a word to find.
 * Returns tokens where the blanked part is one { blank: true } token, or null if the word is not found.
 */
export function blank(markup, which) {
  const toks = parse(markup);
  let start, end;
  if (which === 'target') {
    const idx = toks.map((t, i) => (t.target ? i : -1)).filter(i => i >= 0);
    if (!idx.length) return null;
    return [...toks.slice(0, idx[0]), { blank: true }, ...toks.slice(idx[idx.length - 1] + 1)];
  }
  const s = toks.map(x => x.t).join('');
  start = s.indexOf(which); if (start < 0 || !which) return null; end = start + which.length;
  const out = []; let pos = 0, placed = false;
  for (const t of toks) {
    const a = pos, b = pos + t.t.length; pos = b;
    if (b <= start || a >= end) { out.push(t); continue; }
    if (a < start) out.push({ t: t.t.slice(0, start - a) });             // keep text before the word
    if (!placed) { out.push({ blank: true }); placed = true; }
    if (b > end) out.push({ t: t.t.slice(end - a) });                      // keep text after the word
  }
  return out;
}

/** Hiragana ← katakana, for comparing readings. */
export const toHira = s => (s || '').replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
