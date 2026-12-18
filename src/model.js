/* Data model: builds the course from data files, holds progress, schedules reviews. */
(function () {
  const DAY = 864e5, MIN = 6e4;
  const M = { DAY };

  // ---------- build vocabulary + lessons ----------
  const vocab = [], vocabById = {}, lessons = [], lessonById = {};
  const themes = window.THEMES.map(t => ({ ...t, lessons: [] }));
  const themeById = {}; themes.forEach((t, i) => { themeById[t.id] = t; t.no = i; }); // t.no = number shown to the user
  const grammarById = {}; window.GRAMMAR.forEach(g => grammarById[g.id] = g);

  function addVocab(word, kana, meaning, theme, extra = {}) {
    const id = extra.id || ('v:' + word + '|' + kana);
    if (vocabById[id]) return vocabById[id];
    const v = { id, type: 'v', word, kana, meaning, theme, lv: theme && themeById[theme] ? (themeById[theme].lv === 'N4' ? 'N4' : 'N5') : 'CSV', ...extra };
    v.disp = word.replace(/^〜/, '〜');
    v.hasKanji = Kana.hasKanji(word);
    vocab.push(v); vocabById[id] = v;
    return v;
  }

  // Lessons come from the "# headers" in vocab.js. A long section is split into short parts
  // (see MAX_LOAD below) so every lesson stays small enough to absorb.
  // Part 1 keeps the section's original id (t3-l1); later parts are t3-l1-p2, t3-l1-p3 ...
  const MAX_LOAD = 13, MAX_W = 9;
  const KSET = new Set(['N5', 'N4'].flatMap(lv => window.KANJI_SRC[lv].split('\n').map(x => x.trim().split('|')[0]).filter(Boolean)));
  const seenK = new Set();
  M.splitFrom = {}; // part id -> original section id
  Object.keys(window.VOCAB_SRC).forEach(tk => {
    const th = +tk;
    const secs = []; let cur = null;
    window.VOCAB_SRC[tk].split('\n').forEach(line => {
      line = line.trim();
      if (!line) return;
      if (line.startsWith('#')) {
        const m = line.slice(1).trim().match(/^(.*?)(?:\s*@(.*))?$/);
        cur = { title: m[1].trim(), grammar: m[2] ? m[2].split(',').map(s => s.trim()).filter(Boolean) : [], words: [] };
        secs.push(cur);
        return;
      }
      const p = line.split('|');
      cur.words.push(p.length === 2 ? [p[0], p[0], p[1]] : p);
    });
    secs.forEach((sec, si) => {
      const baseId = `t${th}-l${si + 1}`;
      const tid = ((window.THEME_SECTIONS || {})[th] || {})[si + 1] || th, home = themeById[tid];
      // new kanji each word brings (kanji not met in any earlier word)
      const local = new Set();
      const items = sec.words.map(w => { const nk = [...new Set([...w[0]].filter(ch => KSET.has(ch) && !seenK.has(ch) && !local.has(ch)))]; nk.forEach(ch => local.add(ch)); return { w, nk: nk.length }; });
      local.forEach(ch => seenK.add(ch));
      // load = words + new kanji. Themes 1–2 peak at about 13, which felt right, so anything heavier
      // is split into the fewest even parts that each stay at or under that (and at most 9 words).
      const load = items.reduce((a, x) => a + 1 + x.nk, 0);
      const n = Math.max(1, Math.ceil(load / MAX_LOAD), Math.ceil(items.length / MAX_W));
      const chunks = Array.from({ length: n }, () => []); let c = 0;
      items.forEach(x => { const l1 = 1 + x.nk; chunks[Math.min(n - 1, Math.floor((c + l1 / 2) * n / load))].push(x.w); c += l1; });
      for (let ci = chunks.length - 1; ci >= 0; ci--) if (!chunks[ci].length) chunks.splice(ci, 1);
      // grammar goes with the later parts, once the words it uses have been met
      const gs = sec.grammar, parts = chunks.length;
      chunks.forEach((ws, pi) => {
        const id = pi === 0 ? baseId : `${baseId}-p${pi + 1}`;
        const g0 = Math.floor(gs.length * pi / parts), g1 = Math.floor(gs.length * (pi + 1) / parts);
        const l = { id, theme: tid, kind: 'learn', title: parts > 1 ? `${sec.title} · part ${pi + 1} of ${parts}` : sec.title, section: baseId,
          grammar: gs.slice(g0, g1), vocab: [], kanji: [] };
        if (pi > 0) M.splitFrom[id] = baseId;
        ws.forEach(([word, kana, meaning]) => { const v = addVocab(word, kana, meaning, tid, { lesson: id }); l.vocab.push(v.id); });
        home.lessons.push(l);
      });
    });
  });
  // ---------- kana (theme 0) ----------
  const kana = [], kanaById = {};
  const kTheme = themeById[0];
  if (kTheme) (window.KANA_LESSONS || []).forEach((kl, i) => {
    const l = { id: `t0-l${i + 1}`, theme: 0, kind: 'kana', title: kl.title, grammar: [], vocab: [], kanji: [], kana: [] };
    kl.items.forEach(x => { if (kanaById[x.id]) return; const it = { ...x, theme: 0, lesson: l.id }; kana.push(it); kanaById[it.id] = it; l.kana.push(it.id); });
    kTheme.lessons.push(l);
  });
  const lastOf = lv => themes.filter(t => t.lv === lv).pop();
  themes.forEach(t => {
    t.lessons.push({ id: `t${t.id}-review`, theme: t.id, kind: 'review', title: 'Mixed review', grammar: [], vocab: [], kanji: [] });
    t.lessons.push({ id: `t${t.id}-check`, theme: t.id, kind: 'check', title: (t.id === 0 ? 'Kana checkpoint' : t === lastOf('N5') ? 'N5 final checkpoint' : t === lastOf('N4') ? 'N4 final checkpoint' : 'Theme checkpoint'), grammar: [], vocab: [], kanji: [] });
    t.lessons.forEach((l, i) => { l.n = i + 1; lessons.push(l); lessonById[l.id] = l; });
    t.grammar = t.lessons.flatMap(l => l.grammar);
    t.vocab = t.lessons.flatMap(l => l.vocab);
    t.kana = t.lessons.flatMap(l => l.kana || []);
    t.grammar.forEach(gid => { const g = grammarById[gid]; if (g) { g.theme = t.id; g.type = 'g'; } });
  });
  window.GRAMMAR.forEach(g => { g.type = 'g'; if (!g.theme) g.theme = g.lv === 'N5' ? 12 : 21; });
  // attach grammar to its lesson
  lessons.forEach(l => l.grammar.forEach(gid => { if (grammarById[gid]) grammarById[gid].lesson = l.id; }));

  // ---------- kanji ----------
  const kanji = [], kanjiById = {};
  ['N5', 'N4'].forEach(lv => window.KANJI_SRC[lv].split('\n').forEach(line => {
    line = line.trim(); if (!line) return;
    const [ch, kun, on, meaning] = line.split('|');
    const k = { id: 'k:' + ch, type: 'k', ch, kun, on, meaning, lv };
    kanji.push(k); kanjiById[k.id] = k;
  }));
  // assign each kanji to the first lesson whose words use it
  lessons.forEach(l => l.vocab.forEach(vid => {
    for (const ch of vocabById[vid].word) {
      const k = kanjiById['k:' + ch];
      if (k && !k.lesson) { k.lesson = l.id; k.theme = l.theme; l.kanji.push(k.id); }
    }
  }));
  // mnemonics.js: kanji|emoji|parts|story, with *part* and **meaning** marked in the story
  const MN = {};
  (window.KANJI_MNEMO_SRC || '').split('\n').forEach(line => { const p = line.split('|'); if (p.length >= 4) MN[p[0].trim()] = { pic: p[1].trim(), parts: p[2].trim(), story: p.slice(3).join('|').trim() }; });
  kanji.forEach(k => {
    const m = MN[k.ch] || { pic: '', parts: '', story: '' };
    k.pic = m.pic; k.parts = m.parts; k.story = m.story;
    k.mn = m.story.replace(/\*/g, ''); // plain text for quizzes and the voice
    k.pictograph = /^pictograph:/.test(m.parts);
    k.words = vocab.filter(v => v.word.includes(k.ch)).map(v => v.id);
    if (!k.lesson) { // not in any word yet → final lesson of its level
      const l = lessonById[k.lv === 'N5' ? 't12-l5' : 't21-l4'];
      if (l) { k.lesson = l.id; k.theme = l.theme; l.kanji.push(k.id); }
    }
  });

  // ---------- word types (for vocabulary training) ----------
  const WT = window.WORD_TYPES || { na: '', notI: '', exp: '' };
  const wset = s => new Set(s.split(/\s+/).filter(Boolean));
  const NA = wset(WT.na), NOTI = wset(WT.notI), EXP = wset(WT.exp);
  M.posOf = v => {
    const w = v.word.replace(/^〜/, '');
    if (EXP.has(w) || /(ございます|ます|ません|なさい|でした)$/.test(w) || /^\(said/.test(v.meaning)) return 'exp';
    if (/^to /i.test(v.meaning)) return 'verb';
    if (NA.has(w)) return 'na';
    if (/い$/.test(w) && /い$/.test(v.kana) && !NOTI.has(w)) return 'i';
    return 'noun';
  };
  vocab.forEach(v => { v.pos = M.posOf(v); v.kanjiCount = [...v.word].filter(Kana.isKanji).length; });

  M.vocab = vocab; M.vocabById = vocabById; M.lessons = lessons; M.lessonById = lessonById;
  M.themes = themes; M.themeById = themeById; M.N5_LAST = themes.filter(t => t.lv !== 'N4').length - 1; M.grammar = window.GRAMMAR; M.grammarById = grammarById;
  M.kanji = kanji; M.kanjiById = kanjiById; M.kana = kana; M.kanaById = kanaById;
  M.item = id => vocabById[id] || grammarById[id] || kanjiById[id] || kanaById[id];

  // examples that contain a word (for context)
  M.examplesFor = function (word) {
    const s = word.replace(/^〜/, '');
    if (s.length < 1) return [];
    const out = [];
    M.grammar.forEach(g => g.ex.forEach(ex => { if (Kana.surface(ex[0]).includes(s)) out.push({ g, ex }); }));
    return out.slice(0, 4);
  };

  // ---------- state ----------
  M.PROFILES = [
    { id: 'hari', name: 'Hari', color: '#3b5bdb', jp: 'ハリ' },
    { id: 'akhila', name: 'Akhila', color: '#d6336c', jp: 'アキラ' }
  ];
  const PKEY = 'jlpt-profile';
  M.profileId = function () { try { const p = localStorage.getItem(PKEY); return M.PROFILES.some(x => x.id === p) ? p : null; } catch (e) { return null; } };
  M.setProfile = function (id) { try { localStorage.setItem(PKEY, id); } catch (e) { } };
  M.profile = () => M.PROFILES.find(p => p.id === M.profileId()) || null;
  const keyFor = id => 'jlpt-study-v2-' + id;
  let KEY = keyFor('guest');
  let S;
  function fresh() {
    const now = Date.now();
    const st = { v: 1, created: now, settings: { romaji: true, furigana: true, examDate: window.EXAM_DEFAULT, sessionSize: 20, rate: 0.9,
        senseiAuto: true, senseiRate: 1, jaVoice: '', enVoice: '' },
      items: {}, lessons: {}, errors: [], log: {}, mocks: [], csv: null, splitV: 1 };
    // Optionally mark themes as already completed (empty = everyone starts fresh)
    const seedAt = now - 10 * DAY;
    (window.COURSE_START.completedThemes || []).forEach(tid => {
      themeById[tid].lessons.forEach(l => {
        st.lessons[l.id] = { done: seedAt, score: null, seeded: true };
        [...l.vocab, ...l.grammar, ...l.kanji].forEach(id => {
          st.items[id] = { r: 0, iv: 0, ease: 2.3, due: now, intro: seedAt, lapses: 0, hist: [], best: 0, seed: 1 };
        });
      });
    });
    return st;
  }
  M.load = function () {
    KEY = keyFor(M.profileId() || 'guest');
    try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
    if (!S || S.v !== 1) S = fresh();
    S.settings = Object.assign(fresh().settings, S.settings || {});
    // one-time: a section finished before lessons were split into parts covered all its parts
    if (!S.splitV) {
      Object.entries(M.splitFrom).forEach(([pid, base]) => { const b = S.lessons[base]; if (b && b.done && !S.lessons[pid]) S.lessons[pid] = Object.assign({}, b, { fromSplit: true }); });
      S.splitV = 1;
    }
    M.S = S;
    if (S.csv && S.csv.extra) S.csv.extra.forEach(r => addVocab(r.kanji || r.furigana, r.furigana || r.kanji, r.meaning, 0,
      { id: 'csv:' + r.index, csv: r.index, section: r.section, lv: 'CSV', lesson: null }));
    return S;
  };
  M.save = function () {
    try { localStorage.setItem(KEY, JSON.stringify(S)); M.saveOk = true; } catch (e) { M.saveOk = false; }
  };
  M.reset = function () { S = fresh(); M.S = S; M.save(); };
  M.importState = function (obj) { if (!obj || obj.v !== 1) throw new Error('Not a JLPT Study backup file'); S = obj; M.S = S; M.save(); };

  // ---------- spaced repetition ----------
  M.rec = id => S.items[id];

  // ---------- flashcard scheduler (separate deck: does not touch the course reviews) ----------
  // keys: 'r:<kanji>' recognition, 'w:<kanji>' recollection (writing). Grades: 0 again, 1 hard, 2 good, 3 easy.
  M.flashRec = key => (S.flash || {})[key];
  function flashNext(r, g) {
    r = Object.assign({ iv: 0, ease: 2.5, n: 0, lapses: 0 }, r || {});
    if (g === 0) { r.lapses++; r.n = 0; r.iv = 0; r.ease = Math.max(1.3, r.ease - 0.2); r.due = Date.now() + 10 * MIN; return r; }
    if (g === 1) { r.iv = Math.max(1, (r.iv || 0.5) * 1.2); r.ease = Math.max(1.3, r.ease - 0.15); }
    else if (g === 2) r.iv = r.n === 0 || r.iv < 1 ? 1 : r.iv < 3 ? 3 : Math.round(r.iv * r.ease);
    else { r.iv = r.n === 0 || r.iv < 1 ? 4 : Math.round(r.iv * r.ease * 1.3); r.ease += 0.15; }
    r.n++; r.due = Date.now() + r.iv * DAY;
    return r;
  }
  M.flashPreview = (key, g) => { const r = flashNext(M.flashRec(key), g); return g === 0 ? '10 min' : r.iv < 1.5 ? '1 day' : r.iv < 30 ? Math.round(r.iv) + ' days' : Math.round(r.iv / 30) + ' mo'; };
  M.flashGrade = (key, g) => { S.flash = S.flash || {}; S.flash[key] = Object.assign(flashNext(S.flash[key], g), { last: Date.now() }); M.save(); };
  M.introduce = function (id) {
    if (!S.items[id]) S.items[id] = { r: 0, iv: 0, ease: 2.3, due: Date.now() + 12 * 36e5, intro: Date.now(), lapses: 0, hist: [], best: 0 };
    return S.items[id];
  };
  /** g: 0 wrong, 1 almost/hard, 2 correct */
  M.grade = function (id, g) {
    const now = Date.now();
    const r = M.introduce(id);
    const since = r.last || r.intro || now;
    const gap = (now - since) / DAY;
    if (g === 0) {
      r.lapses++; r.ease = Math.max(1.3, r.ease - 0.2); r.iv = 0; r.due = now + 30 * MIN;
    } else {
      if (r.lastG === 0 || r.r === 0) r.iv = (r.seed && r.r === 0 && gap >= 3) ? 4 : 1;
      else if (gap < 0.5) r.iv = Math.max(r.iv, 1); // same-day repeat: don't inflate
      else if (r.iv < 3) r.iv = 3;
      else r.iv = Math.round(r.iv * r.ease * (g === 1 ? 0.6 : 1));
      if (g === 1) r.ease = Math.max(1.3, r.ease - 0.1);
      r.iv = Math.min(r.iv, 120);
      r.r++;
      if (gap > r.best) r.best = gap;
      r.due = now + r.iv * DAY - 2 * 36e5;
    }
    r.lastG = g; r.last = now;
    r.hist.push([now, g]); if (r.hist.length > 12) r.hist.shift();
    const d = M.dayKey(now); S.log[d] = S.log[d] || { n: 0, ok: 0, lessons: 0 };
    S.log[d].n++; if (g > 0) S.log[d].ok++;
  };
  M.logError = function (id, kind, given, expected) {
    S.errors.unshift({ t: Date.now(), id, kind, given: String(given || '').slice(0, 60), expected: String(expected || '').slice(0, 60) });
    if (S.errors.length > 300) S.errors.length = 300;
  };
  M.STATUS = {
    new: { label: 'Not started', cls: 'st-new' },
    introduced: { label: 'Introduced', cls: 'st-intro' },
    practised: { label: 'Practised (earlier, unverified)', short: 'Practised', cls: 'st-prac' },
    review: { label: 'Needs review', cls: 'st-review' },
    recalled: { label: 'Recalled', cls: 'st-recall' },
    retained: { label: 'Retention confirmed', short: 'Retained', cls: 'st-retain' },
    mastered: { label: 'Mastered', cls: 'st-master' }
  };
  M.status = function (id) {
    const r = S.items[id];
    if (!r) return 'new';
    if (r.lastG === 0) return 'review';
    if (r.r >= 4 && r.best >= 21) return 'mastered';
    if (r.r >= 1 && r.best >= 6.5) return 'retained';
    if (r.r >= 1) return 'recalled';
    if (r.seed) return 'practised';
    return 'introduced';
  };
  M.isDue = id => { const r = S.items[id]; return r && r.due <= Date.now(); };
  M.dueList = function () {
    const now = Date.now();
    return Object.keys(S.items).filter(id => M.item(id) && S.items[id].due <= now)
      .sort((a, b) => ((S.items[a].lastG === 0 ? 0 : 1) - (S.items[b].lastG === 0 ? 0 : 1)) || (S.items[a].due - S.items[b].due));
  };
  M.nextDue = function () {
    let m = Infinity; Object.values(S.items).forEach(r => { if (r.due < m) m = r.due; }); return m;
  };
  M.counts = function (list) {
    const c = { new: 0, introduced: 0, practised: 0, review: 0, recalled: 0, retained: 0, mastered: 0, total: list.length };
    list.forEach(x => c[M.status(x.id || x)]++);
    return c;
  };

  // ---------- lessons ----------
  M.lessonDone = id => !!(S.lessons[id] && S.lessons[id].done && (S.lessons[id].pass !== false));
  M.themeProgress = function (tid) {
    const t = themeById[tid];
    const done = t.lessons.filter(l => M.lessonDone(l.id)).length;
    return { done, total: t.lessons.length, pct: done / t.lessons.length };
  };
  M.themeState = function (tid) {
    const p = M.themeProgress(tid);
    if (p.done === p.total) return 'done';
    if (p.done > 0 || tid === M.currentTheme() || tid === 0) return 'current'; // kana runs alongside the main track
    return 'planned';
  };
  // Two tracks run in parallel: themes 1–21 (main) and kana (theme 0). Kana never blocks Theme 1.
  M.nextLesson = function () { return lessons.find(l => l.theme > 0 && !M.lessonDone(l.id)); };
  M.nextKana = function () { return lessons.find(l => l.theme === 0 && !M.lessonDone(l.id)); };
  M.currentTheme = function () { const l = M.nextLesson(); return l ? l.theme : themes[themes.length - 1].id; };
  M.completeLesson = function (id, score, extra = {}) {
    const prev = S.lessons[id] || {};
    S.lessons[id] = Object.assign({}, prev, { done: Date.now(), score, best: Math.max(prev.best || 0, score), attempts: (prev.attempts || 0) + 1, first: prev.first || (prev.seeded ? null : prev.done) || Date.now() }, extra);
    const d = M.dayKey(Date.now()); S.log[d] = S.log[d] || { n: 0, ok: 0, lessons: 0 }; S.log[d].lessons++;
  };

  // ---------- dates ----------
  M.dayKey = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  M.daysToExam = function () {
    const e = new Date(S.settings.examDate + 'T09:00:00');
    return Math.ceil((e - Date.now()) / DAY);
  };
  M.examLevel = () => 'N4';
  M.pace = function () {
    const remaining = lessons.filter(l => !M.lessonDone(l.id)).length;
    const exam = new Date(S.settings.examDate + 'T09:00:00').getTime();
    const finishBy = exam - 28 * DAY; // leave four weeks for mock exams
    const weeks = Math.max(0.5, (finishBy - Date.now()) / (7 * DAY));
    const n5left = lessons.filter(l => themeById[l.theme].lv !== 'N4' && !M.lessonDone(l.id)).length;
    // lessons done in the last 14 days
    const recent = Object.values(S.lessons).filter(x => x.done && !x.seeded && Date.now() - x.done < 14 * DAY).length;
    return { remaining, weeks, perWeek: Math.ceil(remaining / weeks), finishBy, n5left, recentPerWeek: recent / 2 };
  };

  // ---------- projection to the JLPT ----------
  // The JLPT runs on the first Sunday of July and of December. Registration usually
  // closes about 3 months before; these deadlines are approximate and vary by country.
  M.sittings = function (n = 5, from = Date.now()) {
    const out = [];
    for (let y = new Date(from).getFullYear(); out.length < n; y++) {
      for (const mo of [6, 11]) {
        const d = new Date(y, mo, 1, 9); d.setDate(1 + (7 - d.getDay()) % 7);
        const reg = new Date(y, mo === 6 ? 3 : 8, 15, 23, 59);
        if (d.getTime() > from) out.push({ date: d.getTime(), reg: reg.getTime(), label: (mo === 6 ? 'July ' : 'December ') + y });
      }
    }
    return out.slice(0, n);
  };
  M.BUFFER = { N5: 21, N4: 35 }; // days of review and mock tests after the last lesson
  M.streaks = function (st = S) {
    const on = d => { const x = st.log[d]; return !!(x && (x.n || x.lessons)); };
    const keys = Object.keys(st.log || {}).filter(on).sort();
    let longest = 0, run = 0, prev = null;
    for (const k of keys) {
      run = prev && M.dayKey(new Date(prev + 'T12:00').getTime() + DAY) === k ? run + 1 : 1;
      longest = Math.max(longest, run); prev = k;
    }
    let cur = 0, t = Date.now();
    if (!on(M.dayKey(t))) t -= DAY;           // today isn't over yet, so the streak can still continue from yesterday
    while (on(M.dayKey(t))) { cur++; t -= DAY; }
    return { current: cur, longest, today: on(M.dayKey(Date.now())), days: keys.length };
  };
  M.projection = function (st = S) {
    const now = Date.now(), WEEK = 7 * DAY;
    const done = id => { const x = st.lessons[id]; return !!(x && x.done && x.pass !== false); };
    const n5 = lessons.filter(l => themeById[l.theme].lv !== 'N4'), n4 = lessons.filter(l => themeById[l.theme].lv === 'N4');
    const left = { N5: n5.filter(l => !done(l.id)).length, N4: n4.filter(l => !done(l.id)).length };
    const total = { N5: n5.length, N4: n4.length };
    const real = Object.values(st.lessons).filter(x => x.done && !x.seeded);
    const starts = real.map(x => x.first || x.done);
    const since = starts.length ? Math.min(...starts) : now;
    const windowDays = Math.max(7, Math.min(21, (now - since) / DAY));
    const recentN = starts.filter(t => now - t < 21 * DAY).length;
    const recent = recentN / (windowDays / 7);
    const plan = +(st.settings.planPerWeek || 5);
    const mode = st.settings.paceMode || (recentN >= 4 ? 'recent' : 'plan');
    const pace = mode === 'recent' && recent > 0 ? recent : plan;
    const studyDays = Array.from({ length: 21 }, (_, i) => M.dayKey(now - i * DAY)).filter(d => st.log[d] && (st.log[d].n || st.log[d].lessons)).length;
    const sittings = M.sittings(6);
    const finish = { N5: now + left.N5 / pace * WEEK, N4: now + (left.N5 + left.N4) / pace * WEEK };
    const ready = { N5: finish.N5 + M.BUFFER.N5 * DAY, N4: finish.N4 + M.BUFFER.N4 * DAY };
    const pick = lv => sittings.find(s => s.date >= ready[lv] && s.reg >= now) || null;
    const need = (s, lv) => {
      const n = lv === 'N5' ? left.N5 : left.N5 + left.N4;
      const w = (s.date - M.BUFFER[lv] * DAY - now) / WEEK;
      return n === 0 ? 0 : w <= 0 ? Infinity : n / w;
    };
    const mocks = lv => (st.mocks || []).filter(m => m.lv === lv);
    const best = lv => { const m = mocks(lv); return m.length ? Math.max(...m.map(x => x.pct)) : null; };
    return { now, left, total, pace, plan, recent, recentN, mode, studyDays, sittings, finish, ready,
      sitting: { N5: pick('N5'), N4: pick('N4') }, need, best: { N5: best('N5'), N4: best('N4') } };
  };

  window.Model = M;
})();
