/* Kana → romaji (simple Hepburn, long vowels written out: がっこう → gakkou). Mechanical; adds no content. */
const T = {あ:'a',い:'i',う:'u',え:'e',お:'o',か:'ka',き:'ki',く:'ku',け:'ke',こ:'ko',さ:'sa',し:'shi',す:'su',せ:'se',そ:'so',た:'ta',ち:'chi',つ:'tsu',て:'te',と:'to',
  な:'na',に:'ni',ぬ:'nu',ね:'ne',の:'no',は:'ha',ひ:'hi',ふ:'fu',へ:'he',ほ:'ho',ま:'ma',み:'mi',む:'mu',め:'me',も:'mo',や:'ya',ゆ:'yu',よ:'yo',
  ら:'ra',り:'ri',る:'ru',れ:'re',ろ:'ro',わ:'wa',を:'o',ん:'n',が:'ga',ぎ:'gi',ぐ:'gu',げ:'ge',ご:'go',ざ:'za',じ:'ji',ず:'zu',ぜ:'ze',ぞ:'zo',
  だ:'da',ぢ:'ji',づ:'zu',で:'de',ど:'do',ば:'ba',び:'bi',ぶ:'bu',べ:'be',ぼ:'bo',ぱ:'pa',ぴ:'pi',ぷ:'pu',ぺ:'pe',ぽ:'po',ゔ:'vu',
  ぁ:'a',ぃ:'i',ぅ:'u',ぇ:'e',ぉ:'o'};
const Y = { ゃ: 'a', ゅ: 'u', ょ: 'o' };
const hira = s => (s || '').replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
export function toRomaji(kana) {
  const s = hira(kana); let out = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i], nx = s[i + 1];
    if (c === 'っ') { const r = romajiAt(s, i + 1); out += r ? (r.startsWith('ch') ? 't' : r[0]) : ''; continue; }
    if (c === 'ー') { out += out.slice(-1); continue; }
    if (c === 'ん') { out += nx && /[あいうえおやゆよ]/.test(nx) ? "n'" : 'n'; continue; }
    const r = romajiAt(s, i);
    if (r == null) { out += c; continue; }
    if (Y[nx]) i++;
    out += r;
  }
  return out;
}
function romajiAt(s, i) {
  const c = s[i], nx = s[i + 1], base = T[c];
  if (base == null) return null;
  if (Y[nx] && /i$/.test(base) && base.length > 1) {
    const stem = base.slice(0, -1);
    return (/(sh|ch|j)$/.test(stem) ? stem : stem + 'y') + Y[nx];
  }
  return base;
}

/* ---------- typed answers: romaji (or kana from an IME) → hiragana ---------- */
const R2K = {};
Object.entries(T).forEach(([k, r]) => { if (!(r in R2K) && !'ぁぃぅぇぉ'.includes(k)) R2K[r] = k; });
Object.assign(R2K, { si: 'し', ti: 'ち', tu: 'つ', hu: 'ふ', zi: 'じ', di: 'ぢ', du: 'づ', wo: 'を', o: 'お', ji: 'じ', zu: 'ず', n: 'ん', nn: 'ん',
  xa: 'ぁ', xi: 'ぃ', xu: 'ぅ', xe: 'ぇ', xo: 'ぉ', xtu: 'っ', xtsu: 'っ', ltu: 'っ', xya: 'ゃ', xyu: 'ゅ', xyo: 'ょ', '-': 'ー' });
['k', 'g', 's', 'z', 't', 'd', 'n', 'h', 'b', 'p', 'm', 'r'].forEach(c => {
  const i = R2K[c + 'i'] || R2K[{ s: 'shi', t: 'chi', z: 'ji', d: 'ji' }[c]];
  if (!i) return; R2K[c + 'ya'] = i + 'ゃ'; R2K[c + 'yu'] = i + 'ゅ'; R2K[c + 'yo'] = i + 'ょ';
});
Object.assign(R2K, { sha: 'しゃ', shu: 'しゅ', sho: 'しょ', she: 'しぇ', cha: 'ちゃ', chu: 'ちゅ', cho: 'ちょ', che: 'ちぇ', ja: 'じゃ', ju: 'じゅ', jo: 'じょ', je: 'じぇ',
  jya: 'じゃ', jyu: 'じゅ', jyo: 'じょ', tya: 'ちゃ', tyu: 'ちゅ', tyo: 'ちょ', sya: 'しゃ', syu: 'しゅ', syo: 'しょ', zya: 'じゃ', zyu: 'じゅ', zyo: 'じょ',
  fa: 'ふぁ', fi: 'ふぃ', fe: 'ふぇ', fo: 'ふぉ', ti_: 'てぃ', thi: 'てぃ', di_: 'でぃ', dhi: 'でぃ', we: 'うぇ', wi: 'うぃ', va: 'ゔぁ', vi: 'ゔぃ', ve: 'ゔぇ', vo: 'ゔぉ' });

/** Converts typed romaji to hiragana as you type it (kana already present is kept). Unfinished letters stay as letters. */
export function fromRomaji(input) {
  const s = (input || '').toLowerCase().replace(/[āâ]/g, 'aa').replace(/[īî]/g, 'ii').replace(/[ūû]/g, 'uu').replace(/[ēê]/g, 'ee').replace(/[ōô]/g, 'ou');
  let out = '', i = 0;
  while (i < s.length) {
    const c = s[i];
    if (!/[a-z'\-]/.test(c)) { out += c; i++; continue; }
    if (c === "'") { i++; continue; }
    // small っ: doubled consonant (not n)
    if (/[bcdfghjkmpqrstvwxyz]/.test(c) && s[i + 1] === c) { out += 'っ'; i++; continue; }
    if (c === 't' && s[i + 1] === 'c' && s[i + 2] === 'h') { out += 'っ'; i++; continue; }
    // ん: n before a consonant (not y), before ', or at the end
    if (c === 'n' && (s[i + 1] === "'" || (s[i + 1] && !/[aiueoyn]/.test(s[i + 1])))) { out += 'ん'; i += s[i + 1] === "'" ? 2 : 1; continue; }
    // nn: ん; if a vowel or y follows, the second n starts the next syllable (konnichiha → こんにちは)
    if (c === 'n' && s[i + 1] === 'n') { out += 'ん'; i += /[aiueoy]/.test(s[i + 2] || '') ? 1 : 2; continue; }
    let hit = null;
    for (let len = 4; len >= 1; len--) { const k = s.slice(i, i + len); if (R2K[k] && k !== 'n') { hit = k; break; } }
    if (hit) { out += R2K[hit]; i += hit.length; continue; }
    if (c === 'n' && i === s.length - 1) { out += 'ん'; i++; continue; }
    out += c; i++;
  }
  return out;
}

const VOWEL_OF = {};
'あかさたなはまやらわがざだばぱぁゃ'.split('').forEach(c => VOWEL_OF[c] = 'あ');
'いきしちにひみりぎじぢびぴぃ'.split('').forEach(c => VOWEL_OF[c] = 'い');
'うくすつぬふむゆるぐずづぶぷぅゅゔ'.split('').forEach(c => VOWEL_OF[c] = 'う');
'えけせてねへめれげぜでべぺぇ'.split('').forEach(c => VOWEL_OF[c] = 'え');
'おこそとのほもよろをごぞどぼぽぉょ'.split('').forEach(c => VOWEL_OF[c] = 'お');

/** Normal form for comparing a typed answer with the stored kana: hiragana, no spaces or 〜, ー spelled as its vowel. */
export function normKana(s) {
  const h = hira(fromRomaji(s)).replace(/[\s〜~・、。,.!?！？()（）]/g, '');
  let out = '';
  for (const c of h) out += c === 'ー' ? (VOWEL_OF[out.slice(-1)] || 'ー') : c;
  return out;
}
/** True when the typed text is the expected kana. */
export const kanaMatches = (typed, expected) => !!typed && normKana(typed) === normKana(expected);
