/* Kana / romaji conversion, furigana markup and answer grading. */
(function () {
  const K = {};

  // ---------- romaji → hiragana ----------
  const R = {
    a:'あ',i:'い',u:'う',e:'え',o:'お',
    ka:'か',ki:'き',ku:'く',ke:'け',ko:'こ',kya:'きゃ',kyu:'きゅ',kyo:'きょ',
    ga:'が',gi:'ぎ',gu:'ぐ',ge:'げ',go:'ご',gya:'ぎゃ',gyu:'ぎゅ',gyo:'ぎょ',
    sa:'さ',si:'し',shi:'し',su:'す',se:'せ',so:'そ',sha:'しゃ',shu:'しゅ',sho:'しょ',she:'しぇ',sya:'しゃ',syu:'しゅ',syo:'しょ',
    za:'ざ',zi:'じ',ji:'じ',zu:'ず',ze:'ぜ',zo:'ぞ',ja:'じゃ',ju:'じゅ',jo:'じょ',je:'じぇ',jya:'じゃ',jyu:'じゅ',jyo:'じょ',zya:'じゃ',zyu:'じゅ',zyo:'じょ',
    ta:'た',ti:'ち',chi:'ち',tu:'つ',tsu:'つ',te:'て',to:'と',cha:'ちゃ',chu:'ちゅ',cho:'ちょ',che:'ちぇ',tya:'ちゃ',tyu:'ちゅ',tyo:'ちょ',cya:'ちゃ',cyu:'ちゅ',cyo:'ちょ',
    da:'だ',di:'ぢ',du:'づ',de:'で',do:'ど',dya:'ぢゃ',dyu:'ぢゅ',dyo:'ぢょ',
    na:'な',ni:'に',nu:'ぬ',ne:'ね',no:'の',nya:'にゃ',nyu:'にゅ',nyo:'にょ',
    ha:'は',hi:'ひ',hu:'ふ',fu:'ふ',he:'へ',ho:'ほ',hya:'ひゃ',hyu:'ひゅ',hyo:'ひょ',
    fa:'ふぁ',fi:'ふぃ',fe:'ふぇ',fo:'ふぉ',
    ba:'ば',bi:'び',bu:'ぶ',be:'べ',bo:'ぼ',bya:'びゃ',byu:'びゅ',byo:'びょ',
    pa:'ぱ',pi:'ぴ',pu:'ぷ',pe:'ぺ',po:'ぽ',pya:'ぴゃ',pyu:'ぴゅ',pyo:'ぴょ',
    ma:'ま',mi:'み',mu:'む',me:'め',mo:'も',mya:'みゃ',myu:'みゅ',myo:'みょ',
    ya:'や',yu:'ゆ',yo:'よ',
    ra:'ら',ri:'り',ru:'る',re:'れ',ro:'ろ',rya:'りゃ',ryu:'りゅ',ryo:'りょ',
    la:'ら',li:'り',lu:'る',le:'れ',lo:'ろ',
    wa:'わ',wo:'を',we:'うぇ',wi:'うぃ',
    va:'ゔぁ',vi:'ゔぃ',vu:'ゔ',ve:'ゔぇ',vo:'ゔぉ',
    ti_:'てぃ',thi:'てぃ',dhi:'でぃ',
    xa:'ぁ',xi:'ぃ',xu:'ぅ',xe:'ぇ',xo:'ぉ',xya:'ゃ',xyu:'ゅ',xyo:'ょ',xtu:'っ',xtsu:'っ',ltu:'っ',
    "n'":'ん', nn:'ん', '-':'ー'
  };
  const VOW = 'aiueo';
  K.toKana = function (input, final = true) {
    const s = String(input || '').toLowerCase();
    let out = '', i = 0;
    while (i < s.length) {
      const c = s[i];
      if (!/[a-z'\-]/.test(c)) { out += c; i++; continue; }
      // double consonant → っ
      if (c === s[i + 1] && /[bcdfghjkmpqrstvwxyz]/.test(c)) { out += 'っ'; i++; continue; }
      if (c === 't' && s[i + 1] === 'c' && s[i + 2] === 'h') { out += 'っ'; i++; continue; }
      if (c === 'n') {
        const nx = s[i + 1];
        if (nx === 'n') { out += 'ん'; i += 2; continue; }
        if (nx === "'") { out += 'ん'; i += 2; continue; }
        if (nx === undefined) { out += final ? 'ん' : 'n'; i++; continue; }
        if (!VOW.includes(nx) && nx !== 'y') { out += 'ん'; i++; continue; }
      }
      let hit = false;
      for (let L = 3; L >= 1; L--) {
        const chunk = s.substr(i, L);
        if (R[chunk]) { out += R[chunk]; i += L; hit = true; break; }
      }
      if (!hit) { out += c; i++; }
    }
    return out;
  };

  // ---------- kana → romaji (Hepburn, long vowels written out: kyoukasho) ----------
  const H = {
    'きゃ':'kya','きゅ':'kyu','きょ':'kyo','ぎゃ':'gya','ぎゅ':'gyu','ぎょ':'gyo',
    'しゃ':'sha','しゅ':'shu','しょ':'sho','しぇ':'she','じゃ':'ja','じゅ':'ju','じょ':'jo','じぇ':'je',
    'ちゃ':'cha','ちゅ':'chu','ちょ':'cho','ちぇ':'che','ぢゃ':'ja','ぢゅ':'ju','ぢょ':'jo',
    'にゃ':'nya','にゅ':'nyu','にょ':'nyo','ひゃ':'hya','ひゅ':'hyu','ひょ':'hyo',
    'びゃ':'bya','びゅ':'byu','びょ':'byo','ぴゃ':'pya','ぴゅ':'pyu','ぴょ':'pyo',
    'みゃ':'mya','みゅ':'myu','みょ':'myo','りゃ':'rya','りゅ':'ryu','りょ':'ryo',
    'ふぁ':'fa','ふぃ':'fi','ふぇ':'fe','ふぉ':'fo','てぃ':'ti','でぃ':'di','うぃ':'wi','うぇ':'we','ゔぁ':'va',
    'あ':'a','い':'i','う':'u','え':'e','お':'o','か':'ka','き':'ki','く':'ku','け':'ke','こ':'ko',
    'が':'ga','ぎ':'gi','ぐ':'gu','げ':'ge','ご':'go','さ':'sa','し':'shi','す':'su','せ':'se','そ':'so',
    'ざ':'za','じ':'ji','ず':'zu','ぜ':'ze','ぞ':'zo','た':'ta','ち':'chi','つ':'tsu','て':'te','と':'to',
    'だ':'da','ぢ':'ji','づ':'zu','で':'de','ど':'do','な':'na','に':'ni','ぬ':'nu','ね':'ne','の':'no',
    'は':'ha','ひ':'hi','ふ':'fu','へ':'he','ほ':'ho','ば':'ba','び':'bi','ぶ':'bu','べ':'be','ぼ':'bo',
    'ぱ':'pa','ぴ':'pi','ぷ':'pu','ぺ':'pe','ぽ':'po','ま':'ma','み':'mi','む':'mu','め':'me','も':'mo',
    'や':'ya','ゆ':'yu','よ':'yo','ら':'ra','り':'ri','る':'ru','れ':'re','ろ':'ro','わ':'wa','を':'o',
    'ゔ':'vu','ぁ':'a','ぃ':'i','ぅ':'u','ぇ':'e','ぉ':'o','ゃ':'ya','ゅ':'yu','ょ':'yo','ゎ':'wa'
  };
  K.toHira = s => String(s || '').replace(/[ァ-ヶ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60));
  K.toRomaji = function (kana) {
    const s = K.toHira(kana);
    let out = '', i = 0;
    while (i < s.length) {
      const c = s[i];
      if (c === 'っ') {
        const nx = H[s.substr(i + 1, 2)] || H[s[i + 1]] || '';
        out += nx.startsWith('ch') ? 't' : (nx[0] || '');
        i++; continue;
      }
      if (c === 'ん') {
        const nx = H[s.substr(i + 1, 2)] || H[s[i + 1]] || '';
        out += (nx && (VOW.includes(nx[0]) || nx[0] === 'y')) ? "n'" : 'n';
        i++; continue;
      }
      if (c === 'ー') { const m = out.match(/[aeiou](?=[^aeiou]*$)/); out += m ? m[0] : '-'; i++; continue; }
      const two = s.substr(i, 2);
      if (H[two]) { out += H[two]; i += 2; continue; }
      if (H[c]) { out += H[c]; i++; continue; }
      out += c; i++;
    }
    return out;
  };

  // ---------- furigana markup: 漢字{かんじ} ----------
  const KJ = '[\\u3005\\u3006\\u30f6\\u4e00-\\u9fff\\u3400-\\u4dbf]';
  const RUBY_RE = new RegExp('(' + KJ + '+)\\{([^}]+)\\}', 'g');
  K.isKanji = ch => new RegExp('^' + KJ + '$').test(ch);
  K.hasKanji = s => new RegExp(KJ).test(s || '');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  K.esc = esc;
  // markup → html with <ruby>; brackets highlighted
  K.ruby = function (markup, opts = {}) {
    let s = esc(markup);
    s = s.replace(RUBY_RE, (m, kj, rd) => `<ruby>${kj}<rt>${rd}</rt></ruby>`);
    if (opts.blank) s = s.replace(/\[[^\]]*\]/g, '<span class="blank">＿＿＿</span>');
    else if (opts.plainTarget) s = s.replace(/\[([^\]]*)\]/g, '$1');
    else s = s.replace(/\[([^\]]*)\]/g, '<mark>$1</mark>');
    return s.replace(/ /g, '');
  };
  K.surface = markup => String(markup).replace(RUBY_RE, '$1').replace(/[\[\] ]/g, '');
  K.reading = markup => String(markup).replace(RUBY_RE, '$2').replace(/[\[\] ]/g, '');
  // romaji for a sentence: chunk-final は/へ/を read as wa/e/o
  K.sentenceRomaji = function (markup) {
    return String(markup).split(' ').filter(Boolean).map(ch => {
      const isTarget = /^\[.*\]$/.test(ch);
      let kana = K.reading(ch).replace(/[。、！？「」]/g, '');
      let tail = '';
      if (kana.length > 1 || isTarget) {
        if (/は$/.test(kana)) { kana = kana.slice(0, -1); tail = 'wa'; }
        else if (/へ$/.test(kana)) { kana = kana.slice(0, -1); tail = 'e'; }
      }
      if (kana === 'は') return 'wa';
      if (kana === 'へ') return 'e';
      return (K.toRomaji(kana) + (tail ? (kana ? ' ' : '') + tail : '')).trim();
    }).join(' ');
  };
  const WA_WORDS = { 'こんにちは': 'konnichiwa', 'こんばんは': 'konbanwa' };
  K.wordRomaji = kana => WA_WORDS[kana] || K.toRomaji(kana);
  // split a markup sentence into chunks for the order puzzle (max 5)
  K.chunks = function (markup) {
    let toks = String(markup).split(' ').filter(Boolean).map(t => t.replace(/[\[\]]/g, ''));
    const isSmall = t => K.surface(t).replace(/[。、！？]/g, '').length <= 2 && !K.hasKanji(K.surface(t));
    while (toks.length > 5) {
      let idx = toks.findIndex((t, i) => i > 0 && isSmall(t));
      if (idx < 1) idx = toks.length - 1;
      toks.splice(idx - 1, 2, toks[idx - 1] + toks[idx]);
    }
    return toks;
  };

  // ---------- grading ----------
  const PUNCT = /[\s。、．，！？!?.,~〜「」・…]/g;
  K.normKana = s => {
    const raw = String(s || '').trim();
    const k = /[a-z]/i.test(raw) ? K.toKana(raw) : raw;
    return K.toHira(k).replace(PUNCT, '');
  };
  const loose = r => r.replace(/n'/g, 'n').replace(/tch/g, 'ch').replace(/([bcdfghjkmprstwz])\1/g, '$1')
    .replace(/ou/g, 'o').replace(/ei/g, 'e').replace(/([aeiou])\1+/g, '$1');
  /** returns {g:0|1|2, note} ; expected: array of acceptable kana/kanji strings */
  K.gradeKana = function (input, expected) {
    const a = K.normKana(input);
    if (!a) return { g: 0, note: '' };
    const exp = expected.filter(Boolean).map(e => K.toHira(String(e)).replace(PUNCT, ''));
    if (exp.includes(a)) return { g: 2 };
    // particle spelling: は/へ/を typed as わ/え/お
    const pa = a.replace(/わ/g, 'は').replace(/え/g, 'へ').replace(/お/g, 'を');
    if (exp.some(e => e.length <= 4 && e.replace(/わ/g, 'は').replace(/え/g, 'へ').replace(/お/g, 'を') === pa))
      return { g: 2, note: 'Particle spelling: は is written は (read "wa"), へ is read "e", を is read "o".' };
    const la = loose(K.toRomaji(a));
    if (exp.some(e => loose(K.toRomaji(e)) === la))
      return { g: 1, note: 'Almost: check long vowels (おう / えい / ー) and small っ.' };
    return { g: 0 };
  };

  const STOP = /^(to|a|an|the|be|is)\s+/;
  const normEn = s => String(s || '').toLowerCase().replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim().replace(STOP, '').replace(STOP, '');
  function lev(a, b) {
    const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[n];
  }
  K.gradeMeaning = function (input, meaning) {
    const a = normEn(input);
    if (!a) return { g: 0 };
    const cands = String(meaning).split(/[;,/]| or /).map(normEn).filter(Boolean);
    // also accept the meaning with brackets kept, e.g. "(my) father" → "my father"
    String(meaning).split(/[;,/]/).forEach(m => cands.push(normEn(m.replace(/[()]/g, ''))));
    for (const c of cands) {
      if (a === c) return { g: 2 };
      const words = c.split(' ');
      if (a.length >= 3 && (words.includes(a) || (c.includes(a) && a.length >= c.length * 0.6))) return { g: 2 };
      if (c.length >= 3 && a.includes(c)) return { g: 2 };
      const tol = c.length >= 8 ? 2 : c.length >= 4 ? 1 : 0;
      if (tol && lev(a, c) <= tol) return { g: 2, note: 'Small typo, but counted as correct.' };
    }
    return { g: 0 };
  };

  // exact kana match (for kana drills: は must be typed "ha", not "wa")
  K.gradeExact = function (input, expected) {
    const a = K.normKana(input);
    if (!a) return { g: 0 };
    return { g: expected.some(e => K.toHira(e) === a) ? 2 : 0 };
  };
  // free translation: compare with the model sentence, allowing small slips
  K.gradeSentence = function (input, expected) {
    const r = K.gradeKana(input, expected);
    if (r.g) return r;
    // particles typed as they sound (wa / e / o) are fine in a sentence
    const pn = x => x.replace(/は/g, 'わ').replace(/へ/g, 'え').replace(/を/g, 'お');
    const a = pn(K.normKana(input));
    if (!a) return { g: 0 };
    const exps = expected.filter(Boolean).map(e => pn(K.toHira(String(e)).replace(PUNCT, '')));
    if (exps.includes(a)) return { g: 2, note: 'Remember: the particles are written は, へ, を even though they sound like wa, e, o.' };
    const best = Math.max(...exps.map(b => 1 - lev(a, b) / Math.max(a.length, b.length)));
    if (best >= 0.85) return { g: 1, note: 'Very close to the model sentence. Compare the two carefully.' };
    return { g: 0, note: best >= 0.6 ? 'Part of it matches. Other word orders can be fine, but check particles and verb endings against the model.' : '' };
  };
  // is a wrong English answer plausibly the same meaning? (shares a real word, or a small typo)
  const STOPW = new Set(['the', 'and', 'for', 'with', 'something', 'someone', 'thing', 'one', 'not', 'very', 'make', 'get', 'have', 'did', 'does', 'its']);
  K.closeMeaning = function (input, meaning) {
    const a = normEn(input);
    if (!a) return false;
    const aw = a.split(' ').filter(w => w.length >= 3 && !STOPW.has(w));
    const cands = String(meaning).split(/[;,/]| or /).map(normEn).filter(Boolean);
    return cands.some(c => {
      const cw = c.split(' ').filter(w => w.length >= 3 && !STOPW.has(w));
      if (aw.some(w => cw.some(x => x === w || (w.length >= 4 && x.length >= 4 && (x.startsWith(w.slice(0, 4)) && Math.abs(x.length - w.length) <= 3))))) return true;
      return lev(a, c) <= Math.max(2, Math.floor(c.length * 0.3));
    });
  };

  window.Kana = K;
})();
