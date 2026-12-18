/* Question generators and the quiz runner used by lessons, reviews, checkpoints and mock tests. */
(function () {
  const M = window.Model, K = window.Kana;
  const Q = {};
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  Q.shuffle = shuffle; Q.pick = pick;

  const wordRuby = v => v.hasKanji ? `<ruby>${K.esc(v.word)}<rt>${K.esc(v.kana)}</rt></ruby>` : K.esc(v.word);
  Q.wordRuby = wordRuby;
  const romajiTag = v => `<span class="romaji">${K.esc(K.wordRomaji(K.toHira(v.kana)))}</span>`;
  const answerVocab = v => `<div class="ans-word jp">${wordRuby(v)}</div>${romajiTag(v)}<div class="ans-mean">${K.esc(v.meaning)}</div>`;

  const sameLevel = v => M.vocab.filter(x => x.id !== v.id && x.lv === v.lv && x.meaning !== v.meaning);

  // ---------- vocabulary ----------
  Q.vocabMeaning = v => ({ id: v.id, kind: 'meaning', skill: 'vocab', mode: 'text', grader: 'meaning', meaning: v.meaning,
    label: 'What does this mean?', promptHtml: `<div class="q-big jp">${wordRuby(v)}</div>`, placeholder: 'Type the English meaning',
    speak: v.kana, answerHtml: answerVocab(v), expectedText: v.meaning });
  Q.vocabProduce = v => ({ id: v.id, kind: 'produce', skill: 'vocab', mode: 'text', grader: 'kana', expected: [v.kana, v.word, v.word.replace(/^〜/, '')],
    label: 'Say it in Japanese', promptHtml: `<div class="q-en">${K.esc(v.meaning)}</div>`, placeholder: 'Type in romaji or kana',
    answerHtml: answerVocab(v), expectedText: v.kana, speakAfter: v.kana });
  Q.vocabReading = v => ({ id: v.id, kind: 'reading', skill: 'reading', mode: 'text', grader: 'kana', expected: [v.kana],
    label: 'How do you read this?', promptHtml: `<div class="q-big jp">${K.esc(v.word)}</div><div class="q-sub">${K.esc(v.meaning)}</div>`,
    placeholder: 'Type the reading (romaji or kana)', answerHtml: answerVocab(v), expectedText: v.kana, speakAfter: v.kana });
  Q.vocabMCQ = function (v) {
    const opts = shuffle([{ html: K.esc(v.meaning), ok: true }, ...shuffle(sameLevel(v)).slice(0, 3).map(x => ({ html: K.esc(x.meaning) }))]);
    return { id: v.id, kind: 'mcq', skill: 'vocab', mode: 'mcq', label: 'Choose the meaning', promptHtml: `<div class="q-big jp">${wordRuby(v)}</div>`,
      options: opts, answerHtml: answerVocab(v), speak: v.kana };
  };
  Q.listenWord = function (v) {
    const q = Q.vocabMCQ(v); q.kind = 'listen'; q.skill = 'listening'; q.label = 'Listen and choose the meaning';
    q.promptHtml = `<button class="btn big-speak" data-act="speak" data-arg="${K.esc(v.kana)}">🔊 Play again</button>`; q.autoSpeak = v.kana;
    return q;
  };
  Q.forVocab = function (v, opts = {}) {
    const r = M.rec(v.id);
    const reps = r ? r.r : 0;
    const kinds = ['meaning', 'produce'];
    if (v.hasKanji) kinds.push('reading');
    let kind = opts.kind;
    if (!kind) {
      if (Math.random() < 0.1) kind = 'mcq';
      else if (reps === 0 && !opts.mixed) kind = 'meaning';
      else kind = pick(kinds);
    }
    return { meaning: Q.vocabMeaning, produce: Q.vocabProduce, reading: Q.vocabReading, mcq: Q.vocabMCQ, listen: Q.listenWord }[kind](v);
  };

  // ---------- grammar ----------
  const target = ex => { const m = ex[0].match(/\[([^\]]*)\]/); return m ? m[1] : ''; };
  const exampleHtml = (ex, o = {}) => `<div class="ex-jp jp">${K.ruby(ex[0], o)}</div>`;
  Q.exampleHtml = exampleHtml;
  function grammarAnswer(g, ex) {
    return `${exampleHtml(ex)}<span class="romaji">${K.esc(K.sentenceRomaji(ex[0]))}</span><div class="ans-mean">${K.esc(ex[1])}</div>
      <div class="ans-note"><b>${K.esc(g.t)}</b> · ${K.esc(g.m)}</div>`;
  }
  Q.grammarFill = function (g, i) {
    const ex = g.ex[i == null ? Math.floor(Math.random() * g.ex.length) : i];
    const t = target(ex);
    return { id: g.id, kind: 'fill', skill: 'grammar', mode: 'text', grader: 'kana', expected: [K.reading(t), K.surface(t)],
      label: 'Fill in the blank', promptHtml: `${exampleHtml(ex, { blank: true })}<div class="q-sub">${K.esc(ex[1])}</div>`,
      placeholder: 'Type the missing part (romaji or kana)', answerHtml: grammarAnswer(g, ex), expectedText: K.surface(t),
      speakAfter: K.surface(ex[0]), canChoices: true, g, ex };
  };
  function grammarDistractors(g, ex) {
    const t = K.surface(target(ex));
    const PART = ['は', 'が', 'を', 'に', 'へ', 'で', 'と', 'も', 'の', 'から', 'まで', 'や', 'か', 'より'];
    let pool;
    if (PART.includes(t)) pool = PART.filter(p => p !== t);
    else pool = [...new Set(M.grammar.filter(x => x.id !== g.id && x.lv === g.lv).flatMap(x => x.ex.map(e => K.surface(target(e)))).filter(s => s && s !== t && Math.abs(s.length - t.length) <= 3))];
    return shuffle(pool).slice(0, 3);
  }
  Q.toChoices = function (q) {
    const t = K.surface(target(q.ex));
    q.mode = 'mcq'; q.options = shuffle([{ html: K.esc(t), ok: true }, ...grammarDistractors(q.g, q.ex).map(d => ({ html: K.esc(d) }))]);
    q.usedChoices = true; q.label = 'Choose the missing part';
    return q;
  };
  Q.grammarMCQ = g => Q.toChoices(Q.grammarFill(g));
  Q.grammarOrder = function (g, i) {
    const ex = g.ex[i == null ? Math.floor(Math.random() * g.ex.length) : i];
    const chunks = K.chunks(ex[0]);
    if (chunks.length < 3) return Q.grammarFill(g, i);
    let order = shuffle(chunks.map((c, j) => j));
    if (order.every((v, j) => v === j)) order = order.reverse();
    return { id: g.id, kind: 'order', skill: 'sentence', mode: 'order', label: 'Put the pieces in order',
      promptHtml: `<div class="q-en">${K.esc(ex[1])}</div>`, chunks, order, picked: [], correctJoin: chunks.map(K.surface).join(''),
      answerHtml: grammarAnswer(g, ex), speakAfter: K.surface(ex[0]), g, ex };
  };
  Q.translate = function (g, i) {
    const ex = g.ex[i == null ? Math.floor(Math.random() * g.ex.length) : i];
    return { id: g.id, kind: 'translate', skill: 'sentence', mode: 'text', grader: 'kana', expected: [K.reading(ex[0]), K.surface(ex[0])],
      label: 'Translate into Japanese', promptHtml: `<div class="q-en">${K.esc(ex[1])}</div><div class="q-sub">Pattern: ${K.esc(g.t)}</div>`,
      placeholder: 'Type in romaji or kana', answerHtml: grammarAnswer(g, ex), fuzzy: true, speakAfter: K.surface(ex[0]), g, ex };
  };
  Q.forGrammar = function (g, opts = {}) {
    const r = M.rec(g.id);
    if (opts.kind === 'order') return Q.grammarOrder(g);
    if (r && r.r >= 2 && Math.random() < 0.3) return Q.grammarOrder(g);
    return Q.grammarFill(g);
  };

  // ---------- kanji ----------
  Q.kanjiMeaning = k => ({ id: k.id, kind: 'k-meaning', skill: 'kanji', mode: 'text', grader: 'meaning', meaning: k.meaning,
    label: 'What does this kanji mean?', promptHtml: `<div class="q-kanji jp">${k.ch}</div>`, placeholder: 'Type the English meaning',
    answerHtml: `<div class="ans-word jp">${k.ch}</div><div class="ans-mean">${K.esc(k.meaning)}</div><div class="ans-note">訓 ${K.esc(k.kun || '—')} · 音 ${K.esc(k.on || '—')}</div>${k.mn ? `<div class="ans-mn">💡 ${K.esc(k.mn)}</div>` : ''}`, expectedText: k.meaning });
  Q.kanjiPick = function (k) {
    const pool = M.kanji.filter(x => x.id !== k.id && x.meaning !== k.meaning);
    const near = pool.filter(x => x.lesson === k.lesson || x.theme === k.theme);
    const opts = shuffle([{ html: `<span class="jp q-opt-k">${k.ch}</span>`, ok: true }, ...shuffle(near.length >= 3 ? near : pool).slice(0, 3).map(x => ({ html: `<span class="jp q-opt-k">${x.ch}</span>` }))]);
    return { id: k.id, kind: 'k-pick', skill: 'kanji', mode: 'mcq', label: 'Which kanji means this?', promptHtml: `<div class="q-en">${K.esc(k.meaning)}</div>`,
      options: opts, answerHtml: `<div class="ans-word jp">${k.ch}</div><div class="ans-mean">${K.esc(k.meaning)}</div>${k.mn ? `<div class="ans-mn">💡 ${K.esc(k.mn)}</div>` : ''}` };
  };
  Q.kanjiWord = function (k) {
    const words = k.words.map(id => M.vocabById[id]).filter(Boolean);
    if (!words.length) return Q.kanjiMeaning(k);
    const known = words.filter(v => M.rec(v.id));
    const v = pick(known.length ? known : words);
    const q = Q.vocabReading(v); q.id = k.id; q.skill = 'kanji'; q.label = `Read the word (kanji: ${k.ch})`;
    return q;
  };
  Q.forKanji = (k, opts = {}) => {
    const r = M.rec(k.id);
    if (opts.mixed || (r && r.r >= 1)) return pick([Q.kanjiWord, Q.kanjiMeaning, Q.kanjiPick])(k);
    return Q.kanjiMeaning(k);
  };

  // ---------- kanji training: readings and compounds ----------
  Q.breakdown = v => {
    const ks = [...v.word].filter(K.isKanji).map(ch => M.kanjiById['k:' + ch]);
    if (ks.length < 1) return '';
    return `<div class="wc-kanji">${ks.map((k, i) => k ? `<span class="kchip"><b class="jp">${k.ch}</b> ${K.esc(k.meaning.split(';')[0])}</span>` : '').join('<span class="plus">+</span>')}</div>`;
  };
  const answerCompound = v => answerVocab(v) + Q.breakdown(v);
  Q.kanjiReadMCQ = function (k, which) {
    which = which || (k.on && k.kun ? pick(['on', 'kun']) : k.on ? 'on' : 'kun');
    const val = k[which];
    if (!val) return Q.kanjiMeaning(k);
    const pool = [...new Set(M.kanji.filter(x => x.id !== k.id && x[which] && x[which] !== val).map(x => x[which]))];
    const near = pool.filter(r => r.length <= val.length + 4);
    const opts = shuffle([{ html: `<span class="jp">${K.esc(val)}</span>`, ok: true }, ...shuffle(near.length >= 3 ? near : pool).slice(0, 3).map(r => ({ html: `<span class="jp">${K.esc(r)}</span>` }))]);
    const name = which === 'on' ? "on'yomi 音読み (Chinese reading, katakana)" : "kun'yomi 訓読み (Japanese reading, hiragana)";
    return { id: k.id, kind: 'k-' + which, skill: 'kanji', mode: 'mcq', label: `Which is the ${name}?`, promptHtml: `<div class="q-kanji jp">${k.ch}</div><div class="q-sub">${K.esc(k.meaning)}</div>`,
      options: opts, answerHtml: `<div class="ans-word jp">${k.ch}</div><div class="ans-mean">${K.esc(k.meaning)}</div><div class="ans-note">訓 ${K.esc(k.kun || '—')} · 音 ${K.esc(k.on || '—')}</div>${k.mn ? `<div class="ans-mn">💡 ${K.esc(k.mn)}</div>` : ''}` };
  };
  // kanji shown big, four English meanings to choose from
  Q.kanjiMeaningMCQ = function (k) {
    const pool = M.kanji.filter(x => x.id !== k.id && x.meaning !== k.meaning);
    const near = pool.filter(x => x.theme && k.theme && Math.abs(x.theme - k.theme) <= 2);
    const opts = shuffle([{ html: K.esc(k.meaning), ok: true }, ...shuffle(near.length >= 3 ? near : pool).slice(0, 3).map(x => ({ html: K.esc(x.meaning) }))]);
    const q = Q.kanjiMeaning(k);
    return Object.assign(q, { kind: 'k-mcq', mode: 'mcq', label: 'What does this kanji mean?', options: opts, grader: undefined, placeholder: undefined });
  };
  // meaning first; the reverse (English → kanji) now and then for shape recognition. Readings are practised through words.
  Q.kanjiSingle = k => Math.random() < 0.75 ? Q.kanjiMeaningMCQ(k) : Q.kanjiPick(k);
  Q.compoundRead = v => { const q = Q.vocabReading(v); q.label = 'Read the compound'; q.answerHtml = answerCompound(v); return q; };
  Q.compoundMeaning = v => { const q = Q.vocabMCQ(v); q.label = 'What does this compound mean?'; q.promptHtml = `<div class="q-big jp">${K.esc(v.word)}</div>`; q.answerHtml = answerCompound(v); q.speak = null; q.speakAfter = v.kana; return q; };
  Q.compoundSpell = v => { const q = Q.mockOrtho(v); q.section = null; q.label = 'Choose the correct kanji'; q.answerHtml = answerCompound(v); q.speakAfter = v.kana; return q; };
  Q.compoundGap = function (v) {
    const chars = [...v.word];
    const pos = chars.map((c, i) => K.isKanji(c) && M.kanjiById['k:' + c] ? i : -1).filter(i => i >= 0);
    if (!pos.length) return Q.compoundRead(v);
    const at = pick(pos), k = M.kanjiById['k:' + chars[at]];
    const pool = M.kanji.filter(x => !chars.includes(x.ch));
    const near = pool.filter(x => x.theme && k.theme && Math.abs(x.theme - k.theme) <= 2);
    const opts = shuffle([{ html: `<span class="jp q-opt-k">${k.ch}</span>`, ok: true }, ...shuffle(near.length >= 3 ? near : pool).slice(0, 3).map(x => ({ html: `<span class="jp q-opt-k">${x.ch}</span>` }))]);
    const shown = chars.map((c, i) => i === at ? '<span class="gap-box">？</span>' : K.esc(c)).join('');
    return { id: v.id, kind: 'c-gap', skill: 'kanji', mode: 'mcq', label: 'Which kanji completes the word?',
      promptHtml: `<div class="q-big jp">${shown}</div><div class="q-sub jp">${K.esc(v.kana)} · ${K.esc(v.meaning)}</div>`, options: opts, answerHtml: answerCompound(v), speakAfter: v.kana };
  };
  Q.forCompound = v => pick([Q.compoundRead, Q.compoundMeaning, Q.compoundSpell, Q.compoundGap])(v);

  // ---------- vocabulary training by word type ----------
  Q.adjType = v => ({ id: v.id, kind: 'adj-type', skill: 'vocab', mode: 'mcq', label: 'い-adjective or な-adjective?',
    promptHtml: `<div class="q-big jp">${wordRuby(v)}</div><div class="q-sub">${K.esc(v.meaning)}</div>`,
    options: [{ html: 'い-adjective (高い本)', ok: v.pos === 'i' }, { html: 'な-adjective (静かな町)', ok: v.pos === 'na' }],
    answerHtml: answerVocab(v) + `<div class="ans-note">${v.pos === 'i' ? `い-adjective: ${K.esc(v.word)} + noun, negative ${K.esc(v.word.slice(0, -1))}くない` : `な-adjective: ${K.esc(v.word)}な + noun, negative ${K.esc(v.word)}じゃない`}</div>`, speakAfter: v.kana });
  Q.forWordType = function (v) {
    if ((v.pos === 'i' || v.pos === 'na') && Math.random() < 0.3) return Q.adjType(v);
    if (Math.random() < 0.15) return Q.listenWord(v);
    return Q.forVocab(v, { mixed: true });
  };

  // ---------- kana ----------
  const LOOK = ['シツ', 'ソン', 'ぬめ', 'ねれわ', 'るろ', 'さちき', 'はほ', 'こに', 'いり', 'クタケ', 'ウワフ', 'ユコヨ', 'アマ', 'ナメ', 'セヒ', 'チテ', 'ノメ', 'あおめ', 'たなに', 'まも', 'ゆよ', 'うら', 'っつ', 'ーニ'];
  const kanaAns = k => `<div class="ans-word jp">${K.esc(k.ch)}</div><span class="romaji">${K.esc(k.ro)}</span><div class="ans-mn">${k.pic || ''} ${K.esc(k.mn)}</div>`;
  Q.kanaRead = function (k) {
    const exp = [k.ch];
    if (/^[をヲ]$/.test(k.ch)) exp.push('お');
    if (/^[ぢヂ]$/.test(k.ch)) exp.push('じ');
    if (/^[づヅ]$/.test(k.ch)) exp.push('ず');
    return { id: k.id, kind: 'kana-read', skill: 'kana', mode: 'text', grader: 'exact', expected: exp,
      label: 'How do you read this?', promptHtml: `<div class="q-kanji jp">${K.esc(k.ch)}</div>`, placeholder: 'Type it in romaji',
      speak: k.ch, speakAfter: k.ch, answerHtml: kanaAns(k), expectedText: k.ro };
  };
  Q.kanaPick = function (k) {
    const same = M.kana.filter(x => x.id !== k.id && x.script === k.script && x.ro !== k.ro);
    const look = LOOK.find(g => g.includes(k.ch));
    let d = look ? same.filter(x => look.includes(x.ch)) : [];
    const sameLen = same.filter(x => x.ch.length === k.ch.length && !d.includes(x));
    d = d.concat(shuffle(sameLen.filter(x => x.lesson === k.lesson)), shuffle(sameLen)).filter((x, i, a) => a.indexOf(x) === i).slice(0, 3);
    if (k.mcqOnly && d.length < 3) d = d.concat(same.filter(x => x.ch.length === 1 && !d.includes(x)).slice(0, 3 - d.length));
    const opts = shuffle([{ html: `<span class="jp q-opt-k">${K.esc(k.ch)}</span>`, ok: true }, ...d.map(x => ({ html: `<span class="jp q-opt-k">${K.esc(x.ch)}</span>` }))]);
    return { id: k.id, kind: 'kana-pick', skill: 'kana', mode: 'mcq', label: k.mcqOnly ? 'Which one is this?' : 'Which kana is this sound?',
      promptHtml: `<div class="q-en">${K.esc(k.ro)}</div>${k.script === 'kata' ? '<div class="q-sub">katakana</div>' : '<div class="q-sub">hiragana</div>'}`,
      options: opts, answerHtml: kanaAns(k), speakAfter: k.mcqOnly ? null : k.ch };
  };
  Q.forKana = function (k, opts = {}) {
    if (k.mcqOnly) return Q.kanaPick(k);
    if (opts.kind === 'read') return Q.kanaRead(k);
    if (opts.kind === 'pick') return Q.kanaPick(k);
    const r = M.rec(k.id);
    return (!r || r.r === 0) && !opts.mixed ? Q.kanaRead(k) : pick([Q.kanaRead, Q.kanaRead, Q.kanaPick])(k);
  };

  Q.forItem = function (id, opts) {
    const it = M.item(id);
    if (!it) return null;
    if (it.type === 'v') return Q.forVocab(it, opts);
    if (it.type === 'g') return Q.forGrammar(it, opts);
    if (it.type === 'kana') return Q.forKana(it, opts);
    return Q.forKanji(it, opts);
  };

  // ---------- JLPT-style (mock test) ----------
  const SMALL = { 'ゃ': 'や', 'ゅ': 'ゆ', 'ょ': 'よ', 'や': 'ゃ', 'ゆ': 'ゅ', 'よ': 'ょ' };
  const DAK = { 'か': 'が', 'き': 'ぎ', 'く': 'ぐ', 'け': 'げ', 'こ': 'ご', 'さ': 'ざ', 'し': 'じ', 'す': 'ず', 'せ': 'ぜ', 'そ': 'ぞ', 'た': 'だ', 'ち': 'ぢ', 'て': 'で', 'と': 'ど', 'は': 'ば', 'ひ': 'び', 'ふ': 'ぶ', 'へ': 'べ', 'ほ': 'ぼ' };
  Object.keys(DAK).forEach(k => DAK[DAK[k]] = k);
  function mutate(r) {
    const out = new Set();
    const tries = [
      s => s.replace(/(ょ|ゅ|お|こ|そ|と|の|ほ|も|よ|ろ|ご|ぞ|ど|ぼ|ぽ)う/, '$1'),
      s => s.replace(/(ょ|ゅ|こ|そ|と|ほ|よ|ろ|ご|ぞ|ど)(?!う)([^う]|$)/, '$1う$2'),
      s => s.includes('っ') ? s.replace('っ', '') : s.replace(/^(.)(か|き|く|け|こ|さ|し|す|せ|そ|た|ち|つ|て|と|ぱ|ぴ|ぷ|ぺ|ぽ)/, '$1っ$2'),
      s => { for (let i = 0; i < s.length; i++) if (DAK[s[i]]) return s.slice(0, i) + DAK[s[i]] + s.slice(i + 1); return s; },
      s => { for (let i = s.length - 1; i >= 0; i--) if (DAK[s[i]]) return s.slice(0, i) + DAK[s[i]] + s.slice(i + 1); return s; },
      s => s.replace(/[ゃゅょやゆよ]/, c => SMALL[c]),
      s => s.replace(/い$/, 'え').replace(/ん/, 'ん'),
      s => s.replace(/う$/, 'お')
    ];
    shuffle(tries).forEach(f => { const m = f(r); if (m && m !== r) out.add(m); });
    return [...out];
  }
  Q.mockKanjiReading = function (v) {
    let d = mutate(v.kana);
    if (d.length < 3) d = d.concat(shuffle(M.vocab.filter(x => x.kana !== v.kana && Math.abs(x.kana.length - v.kana.length) <= 1)).slice(0, 3).map(x => x.kana));
    const opts = shuffle([{ html: v.kana, ok: true }, ...[...new Set(d)].slice(0, 3).map(x => ({ html: K.esc(x) }))]);
    return { id: v.id, kind: 'm-read', skill: 'vocab', section: 'Vocabulary', mode: 'mcq', label: '漢字読み · Choose the correct reading',
      promptHtml: `<div class="q-big jp"><u>${K.esc(v.word)}</u></div>`, options: opts, answerHtml: answerVocab(v) };
  };
  Q.mockOrtho = function (v) {
    const chars = [...v.word].filter(K.isKanji);
    let pool = M.vocab.filter(x => x.id !== v.id && x.hasKanji && x.word !== v.word && [...x.word].some(c => chars.includes(c)));
    if (pool.length < 3) pool = pool.concat(M.vocab.filter(x => x.hasKanji && x.word !== v.word && x.word.length === v.word.length));
    const opts = shuffle([{ html: K.esc(v.word), ok: true }, ...shuffle([...new Map(pool.map(x => [x.word, x])).values()]).slice(0, 3).map(x => ({ html: K.esc(x.word) }))]);
    return { id: v.id, kind: 'm-ortho', skill: 'vocab', section: 'Vocabulary', mode: 'mcq', label: '表記 · Choose the correct kanji',
      promptHtml: `<div class="q-big jp"><u>${K.esc(v.kana)}</u></div><div class="q-sub">${K.esc(v.meaning)}</div>`, options: opts, answerHtml: answerVocab(v) };
  };
  Q.mockMeaning = function (v) { const q = Q.vocabMCQ(v); q.section = 'Vocabulary'; q.label = '語彙 · Choose the meaning'; return q; };
  Q.mockGrammar = function (g) { const q = Q.grammarMCQ(g); q.section = 'Grammar'; q.label = '文法 · Choose the best option'; return q; };
  Q.mockOrder = function (g) { const q = Q.grammarOrder(g); q.section = 'Grammar'; q.label = '並べ替え · Put the pieces in order'; return q; };
  Q.mockPassage = function (p, qi) {
    const it = p.qs[qi];
    return { id: null, kind: 'm-passage', skill: 'reading', section: 'Reading', mode: 'mcq', label: '読解 · Read and answer',
      promptHtml: `<div class="passage jp"><div class="passage-title">${K.esc(p.title)}</div>${K.ruby(p.text)}</div><div class="q-jpq jp">${K.ruby(it.q)}</div>`,
      options: it.o.map((o, i) => ({ html: `<span class="jp">${K.ruby(o)}</span>`, ok: i === it.a })), answerHtml: `<div class="jp">${K.ruby(it.o[it.a])}</div>` };
  };
  Q.mockListen = function (lv) {
    const pool = M.grammar.filter(g => lv === 'N4' ? true : g.lv === 'N5');
    const g = pick(pool), ex = pick(g.ex);
    const others = shuffle(M.grammar.flatMap(x => x.ex).filter(e => e !== ex)).slice(0, 3);
    return { id: null, kind: 'm-listen', skill: 'listening', section: 'Listening', mode: 'mcq', label: '聴解 · Listen and choose what was said',
      promptHtml: `<button class="btn big-speak" data-act="speak" data-arg="${K.esc(K.surface(ex[0]))}">🔊 Play again</button>`, autoSpeak: K.surface(ex[0]),
      options: shuffle([{ html: K.esc(ex[1]), ok: true }, ...others.map(e => ({ html: K.esc(e[1]) }))]), answerHtml: grammarAnswer(g, ex) };
  };

  // ---------- runner ----------
  class Runner {
    constructor(questions, opts = {}) {
      this.qs = questions.filter(Boolean); this.opts = Object.assign({ srs: true, retry: true }, opts);
      this.i = 0; this.results = []; this.phase = 'ask'; this.retries = 0; this.started = Date.now();
    }
    get q() { return this.qs[this.i]; }
    get done() { return this.i >= this.qs.length; }
    score() {
      const firsts = this.results.filter(r => !r.retry);
      const pts = firsts.reduce((s, r) => s + (r.g === 2 ? 1 : r.g === 1 ? 0.5 : 0), 0);
      return { pts, n: firsts.length, pct: firsts.length ? pts / firsts.length : 0 };
    }
    bySkill(key = 'skill') {
      const out = {};
      this.results.filter(r => !r.retry).forEach(r => { const k = r.q[key] || 'other'; out[k] = out[k] || { pts: 0, n: 0 }; out[k].n++; out[k].pts += r.g === 2 ? 1 : r.g === 1 ? .5 : 0; });
      return out;
    }
    answer(g, given, note) {
      const q = this.q;
      this.last = { g, given, note };
      this.results.push({ q, g, given, retry: !!q.retry });
      if (this.opts.srs && q.id && !q.retry && !q.noSrs) M.grade(q.id, q.usedChoices && g === 2 ? 1 : g);
      if (g === 0 && q.id && !q.retry) M.logError(q.id, q.kind, given, q.expectedText || '');
      if (this.opts.untilSticks && q.again) {
        // repeat until it sticks: a miss comes back 3 questions later and must then be right twice (spaced apart)
        const need = g === 2 ? (q.need || 0) - 1 : 2;
        if (need > 0 && this.retries < 60) {
          const again = q.again(); again.again = q.again; again.retry = true; again.need = need;
          again.label = (again.label || '') + (g === 2 ? ' · once more to lock it in' : ' · again');
          this.retries++; this.qs.splice(Math.min(this.qs.length, this.i + 1 + (g === 2 ? 6 : 3)), 0, again);
        }
      } else if (g === 0 && this.opts.retry && q.id && !q.retry && this.retries < 8) {
        const again = Q.forItem(q.id, { kind: q.kind === 'order' ? 'order' : undefined });
        if (again) { again.retry = true; this.retries++; this.qs.push(again); }
      }
      this.phase = 'feedback';
      M.save();
    }
    canOverride() { // only when the typed meaning is genuinely close to the expected one
      const r = this.results[this.results.length - 1];
      return !!(r && r.g === 0 && r.q.grader === 'meaning' && r.given && !this.last.overridden && K.closeMeaning(r.given, r.q.meaning));
    }
    override() { // learner says "I meant the same thing": accepted as "almost", never as a full pass
      const r = this.results[this.results.length - 1];
      if (!this.canOverride()) return;
      r.g = 1; this.last.g = 1; this.last.overridden = true; this.last.note = 'Accepted as close. It will come back a little sooner to make sure.';
      if (this.opts.srs && r.q.id && !r.q.retry) {
        const rec = M.rec(r.q.id); // undo the lapse, then grade as "almost"
        if (rec) { rec.lapses = Math.max(0, rec.lapses - 1); rec.ease = Math.min(2.5, rec.ease + 0.2); rec.hist.pop(); rec.lastG = rec.hist.length ? rec.hist[rec.hist.length - 1][1] : undefined; }
        if (M.S.errors[0] && M.S.errors[0].id === r.q.id) M.S.errors.shift();
        M.grade(r.q.id, 1);
      }
      const lastQ = this.qs[this.qs.length - 1];
      if (lastQ && lastQ.retry && lastQ.id === r.q.id && this.qs.length - 1 > this.i) { this.qs.pop(); this.retries--; }
      M.save();
    }
    next() { this.i++; this.phase = 'ask'; this.last = null; }
  }
  Q.Runner = Runner;
  window.Quiz = Q;
})();
