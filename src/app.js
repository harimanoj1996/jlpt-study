/* UI: router, views and interactions. */
(function () {
  const M = window.Model, K = window.Kana, Q = window.Quiz;
  const esc = K.esc;
  const main = document.getElementById('main');
  const app = { session: null };
  let S;

  // ---------- helpers ----------
  const pct = x => Math.round(x * 100) + '%';
  const fmtDate = t => new Date(t).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const fmtShort = t => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  function toast(msg) {
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.classList.add('show'), 10);
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2600);
  }
  const V = window.Voice, SE = window.Sensei, SD = window.SENSEI;
  // themes split off a bigger one reuse its culture tips unless they have their own
  Object.values(SD.themes).forEach(e => { const pa = e.from != null && SD.themes[e.from]; if (pa) ['think', 'do', 'avoid'].forEach(k => { if (e[k] == null) e[k] = pa[k]; }); });
  function speak(text) {
    if (!V.available) { toast('Speech is not supported in this browser'); return; }
    clearTalking(); V.ja(text);
  }

  // ---------- Hoshi-sensei ----------
  app.scripts = {};
  // script: plain text (Japanese runs are read by the Japanese voice) or [{lang, s, d|html}]
  function senseiPanel(key, script, opts = {}) {
    const segs = Array.isArray(script) ? script : V.split(script);
    app.scripts[key] = segs;
    const body = segs.map((g, i) => `<span class="sg ${g.lang === 'ja' ? 'jp' : ''} ${g.cls || ''}" data-seg="${i}">${g.html != null ? g.html : esc(g.d != null ? g.d : g.s)}</span>`).join('');
    return `<div class="sensei ${opts.cls || ''} ${app.speakingKey === key ? 'talking' : ''}" data-sid="${esc(key)}">
      <div class="sensei-av">${SE.avatar()}</div>
      <div class="sensei-bubble"><div class="sensei-name">${esc(SD.name)} <span class="jp">${esc(SD.jp)}</span></div>
        <div class="sensei-text">${body}</div>${opts.extra || ''}
        ${V.available ? `<div class="sensei-ctl"><button class="btn sm" data-act="narrate" data-arg="${esc(key)}">▶ Listen</button><button class="btn sm ghost" data-act="hush">■ Stop</button></div>` : ''}</div></div>`;
  }
  function clearTalking() {
    app.speakingKey = null;
    document.querySelectorAll('.sensei.talking').forEach(e => e.classList.remove('talking'));
    document.querySelectorAll('.sensei .sg.on, [data-card].reading').forEach(e => e.classList.remove('on', 'reading'));
  }
  function narrate(key) {
    const segs = app.scripts[key];
    if (!segs || !V.available) return;
    clearTalking();
    V.queue(segs, {
      onSeg: i => {
        app.speakingKey = key;
        document.querySelectorAll('.sensei .sg.on, [data-card].reading').forEach(e => e.classList.remove('on', 'reading'));
        const seg = segs[i];
        if (seg && seg.card) { const c = main.querySelector(`[data-card="${seg.card}"]`); if (c) { c.classList.add('reading'); const r = c.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight) c.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }
        const p = document.querySelector(`.sensei[data-sid="${CSS.escape(key)}"]`);
        if (p) { p.classList.add('talking'); const e = p.querySelector(`[data-seg="${i}"]`); if (e) e.classList.add('on'); }
      },
      onEnd: () => clearTalking()
    });
  }
  // auto-play a panel once (if the setting is on)
  function autoNarrate(key, onceKey) {
    app.seen = app.seen || {};
    if (app.seen[onceKey || key]) return;
    app.seen[onceKey || key] = true;
    if (S.settings.senseiAuto) app.pendingNarrate = key;
  }
  const kanaSeg = (ja, d) => ({ lang: 'ja', s: ja, d: d || ja });
  const enSeg = t => ({ lang: 'en', s: t, d: t });
  const spk = text => `<button class="icon-btn spk" title="Listen" data-act="speak" data-arg="${esc(text)}">🔊</button>`;
  const badge = id => { const s = M.STATUS[M.status(id)]; return `<span class="badge ${s.cls}">${s.short || s.label}</span>`; };
  function stackBar(c, big) {
    const segs = ['mastered', 'retained', 'recalled', 'practised', 'introduced', 'review'];
    return `<div class="stack ${big ? 'big' : ''}">${segs.map(k => c[k] ? `<span class="seg ${M.STATUS[k].cls}" style="width:${c[k] / c.total * 100}%" title="${M.STATUS[k].label}: ${c[k]}"></span>` : '').join('')}</div>`;
  }
  const legend = () => `<div class="legend">${['retained', 'recalled', 'practised', 'introduced', 'review', 'mastered'].map(k => `<span><i class="dot ${M.STATUS[k].cls}"></i>${M.STATUS[k].short || M.STATUS[k].label}</span>`).join('')}</div>`;
  const themeTag = tid => { const t = M.themeById[tid]; return t ? `<span class="tchip" style="--tc:${t.color}">${t.icon} ${t.no}</span>` : '<span class="tchip">CSV</span>'; };
  const themeChip = tid => { const t = M.themeById[tid]; return t ? `<a class="tchip" href="#/theme/${t.id}" style="--tc:${t.color}">${t.icon} ${t.no}</a>` : '<span class="tchip">CSV</span>'; };

  // ---------- router ----------
  const routes = [
    [/^#\/?$/, viewHome, 'home'], [/^#\/course$/, viewCourse, 'course'], [/^#\/theme\/(\d+)$/, viewTheme, 'course'], [/^#\/summary\/(\d+)$/, viewSummary, 'course'],
    [/^#\/lesson\/([\w-]+)(?:\/(test))?$/, viewLesson, 'course'], [/^#\/review$/, viewReview, 'review'],
    [/^#\/practice$/, viewPractice, 'practice'], [/^#\/mock\/(N5|N4)$/, viewMock, 'practice'], [/^#\/drill\/(\w+)(?:\/(\d+))?$/, viewDrill, 'practice'], [/^#\/profiles$/, viewProfiles, 'profiles'], [/^#\/listen(?:\/(\w+))?$/, viewListen, 'practice'],
    [/^#\/vocab$/, viewVocab, 'library'], [/^#\/grammar$/, viewGrammarList, 'library'], [/^#\/grammar\/([\w-]+)$/, viewGrammar, 'library'],
    [/^#\/train(?:\/(revise|kanji|vocab))?$/, viewTrain, 'train'], [/^#\/flash$/, viewFlash, 'train'], [/^#\/kanachart(?:\/(hira|kata))?$/, viewKanaChart, 'library'], [/^#\/kanji$/, viewKanjiList, 'library'], [/^#\/kanji\/(.+)$/, viewKanji, 'library'],
    [/^#\/progress$/, viewProgress, 'progress'], [/^#\/plan$/, viewPlan, 'plan'], [/^#\/settings$/, viewSettings, 'settings']
  ];
  function route() {
    const h = decodeURIComponent(location.hash || '#/');
    if (!M.profileId() && h !== '#/profiles') { location.hash = '#/profiles'; return; }
    for (const [re, fn, nav] of routes) {
      const m = h.match(re);
      if (m) {
        if (app.hash !== h) { app.session = null; app.hash = h; window.scrollTo(0, 0); V.stop(); clearTalking(); }
        app.view = fn; app.args = m.slice(1); app.nav = nav; render(); return;
      }
    }
    location.hash = '#/';
  }
  function render() {
    app.scripts = {};
    main.innerHTML = app.view(...app.args);
    const pr = M.profile(), pc = document.getElementById('pchip');
    if (pc) { pc.innerHTML = pr ? `<span class="pav" style="--pc:${pr.color}">${esc(pr.name[0])}</span>${esc(pr.name)}` : 'Choose profile'; }
    document.body.classList.toggle('no-profile', !pr);
    document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === app.nav));
    const due = M.dueList().length;
    document.querySelectorAll('.due-pill').forEach(p => { p.textContent = due; p.style.display = due ? '' : 'none'; });
    const inp = main.querySelector('.q-input');
    if (inp) setTimeout(() => inp.focus(), 30);
    if (app.pendingSpeak) { speak(app.pendingSpeak); app.pendingSpeak = null; }
    else if (app.pendingDialog) { const d = app.pendingDialog; app.pendingDialog = null; clearTalking(); V.queue(d); }
    else if (app.pendingNarrate) { const k = app.pendingNarrate; app.pendingNarrate = null; narrate(k); }
  }
  app.render = render;

  // ======================================================================
  // PROFILES
  // ======================================================================
  function viewProfiles() {
    const cur = M.profileId();
    const stats = id => {
      try {
        const st = JSON.parse(localStorage.getItem('jlpt-study-v2-' + id) || 'null');
        if (!st) return 'New: starts from the very beginning';
        const done = Object.values(st.lessons || {}).filter(x => x.done && x.pass !== false).length;
        return `${done} lesson${done === 1 ? '' : 's'} done · ${Object.keys(st.items || {}).length} items studied`;
      } catch (e) { return ''; }
    };
    return `<div class="page-h center-text"><h1><span class="jp">だれが べんきょうしますか？</span></h1><p class="muted">Who is studying? Each profile keeps its own progress, reviews and settings.</p></div>
      <div class="profiles">${M.PROFILES.map(p => `<button class="card profile-card ${cur === p.id ? 'cur' : ''}" data-act="pickProfile" data-arg="${p.id}" style="--pc:${p.color}">
        <span class="pav big">${esc(p.name[0])}</span><span class="pname">${esc(p.name)}</span><span class="jp muted">${esc(p.jp)}さん</span>
        <span class="muted small">${esc(stats(p.id))}</span>${cur === p.id ? '<span class="badge st-retain">Current</span>' : ''}</button>`).join('')}</div>
      ${senseiPanel('profiles', SD.hello)}`;
  }

  // ======================================================================
  // HOME
  // ======================================================================
  function viewHome() {
    const days = M.daysToExam();
    const due = M.dueList();
    const next = M.nextLesson();
    const nk = M.nextKana(), kp = M.themeProgress(0);
    const pace = M.pace();
    const vc = M.counts(M.vocab.filter(v => v.lv !== 'CSV')), gc = M.counts(M.grammar), kc = M.counts(M.kanji), knc = M.counts(M.kana);
    const pr = M.profile();
    const started = Object.keys(S.lessons).length > 0;
    const last = Object.entries(S.lessons).filter(([id, x]) => x.done && M.lessonById[id]).sort((a, b) => b[1].done - a[1].done)[0];
    const known = c => c.recalled + c.retained + c.mastered;
    const nt = next && M.themeById[next.theme];
    const errs = topErrors(5);
    const weekDays = Array.from({ length: 7 }, (_, i) => M.dayKey(Date.now() - i * M.DAY)).filter(d => S.log[d]).length;
    return `
    <section class="hero">
      <div>
        <div class="eyebrow">JLPT N4 · ${esc(fmtDate(new Date(S.settings.examDate + 'T09:00:00')))}</div>
        <h1><span class="jp">${started ? 'おかえり' : 'ようこそ'}、${esc(pr ? pr.name : '')}さん！</span> ${started ? 'Welcome back.' : 'Welcome.'}</h1>
        <p class="muted">You are in <b>Theme ${M.themeById[M.currentTheme()].no}: ${esc(M.themeById[M.currentTheme()].title)}</b>. Short sessions every day beat long cramming sessions.</p>
      </div>
      <div class="countdown"><div class="cd-num">${Math.max(0, days)}</div><div class="cd-lbl">days to the exam</div></div>
    </section>
    ${!started ? senseiPanel('home-hello', SD.hello + ' You can start Theme 1 right away, with romaji to help you. Do a kana lesson alongside it whenever you like. The two tracks run in parallel.') : ''}

    <section class="grid2">
      <div class="card today ${due.length ? 'hot' : ''}">
        <div class="card-h"><span class="ic">🔁</span> Reviews</div>
        ${due.length ? `<div class="big-num">${due.length}</div><p>item${due.length === 1 ? ' is' : 's are'} due. Reviewing what's due keeps words from fading.</p>
          <a class="btn primary" href="#/review">Start review</a>`
        : `<div class="big-num ok">0</div><p>Nothing is due. ${M.nextDue() < Infinity ? 'Next review: ' + esc(fmtShort(M.nextDue())) + '.' : 'Finish a lesson to fill your review queue.'}</p>
          <a class="btn" href="#/practice">Extra practice</a>`}
      </div>
      <div class="card today" style="--tc:${nt ? nt.color : '#888'}">
        <div class="card-h"><span class="ic">${nt ? nt.icon : '🏁'}</span> Next lesson <span class="muted small right">Themes 1–21</span></div>
        ${next ? `<div class="next-title">${esc(next.title)}</div>
          <div class="muted">Theme ${nt.no} · ${esc(nt.title)} · lesson ${next.n} of ${nt.lessons.length}</div>
          <div class="row gap">
            <a class="btn primary" href="#/lesson/${next.id}">${next.kind === 'learn' || next.kind === 'kana' ? 'Start lesson' : next.kind === 'check' ? 'Take checkpoint' : 'Start review'}</a>
            ${next.kind === 'learn' || next.kind === 'kana' ? `<a class="btn" href="#/lesson/${next.id}/test">Test out</a>` : ''}
          </div>
          ${last ? `<p class="muted small">Last finished: ${esc(M.lessonById[last[0]].title)} · <a href="#/lesson/${last[0]}">↻ Retake it</a></p>` : ''}` : `<p>You've finished every lesson. Spend your time on mock tests and reviews.</p><a class="btn primary" href="#/mock/N4">N4 mock test</a>`}
      </div>
    </section>
    <section class="card kana-track">
      <div class="card-h"><span class="ic jp">あ</span> Kana track <span class="muted small right">runs alongside your themes</span></div>
      ${nk ? `<div class="row gap wrap between"><div><div class="next-title">${esc(nk.title)}</div>
          <div class="muted small">Hiragana & katakana · ${kp.done}/${kp.total} lessons done</div><div class="pbar"><i style="width:${kp.pct * 100}%"></i></div></div>
        <div class="row gap"><a class="btn primary" href="#/lesson/${nk.id}">${nk.kind === 'kana' ? 'Start kana lesson' : nk.kind === 'check' ? 'Take checkpoint' : 'Start review'}</a>${nk.kind === 'kana' ? `<a class="btn" href="#/lesson/${nk.id}/test">Test out</a>` : ''}</div></div>
        <p class="muted small">Do one kana lesson a day next to your theme lessons. Keep romaji on (the "ro" button) until you can read kana comfortably.</p>`
      : `<p>✓ Kana complete. Try turning romaji off with the "ro" button at the top.</p>`}
    </section>

    <section class="card pace">
      <div class="card-h"><span class="ic">🧭</span> Plan to July</div>
      <div class="pace-row">
        <div><div class="pace-num">${pace.remaining}</div><div class="muted">lessons left</div></div>
        <div><div class="pace-num">${pace.perWeek}</div><div class="muted">lessons / week needed</div></div>
        <div><div class="pace-num">${Math.round(pace.recentPerWeek * 10) / 10}</div><div class="muted">your recent pace / week</div></div>
        <div><div class="pace-num">${weekDays}/7</div><div class="muted">days studied this week</div></div>
      </div>
      <p class="muted small">At about ${pace.perWeek} lessons a week you'll finish the course by ${esc(fmtShort(pace.finishBy))}, leaving the last four weeks for mock tests and weak spots. N5 lessons left: ${pace.n5left}. This is a guide, not a deadline. <a href="#/plan">See your full exam plan →</a></p>
      ${timeline()}
    </section>

    <section class="grid3">
      ${[['Kana', knc, '#/theme/0', 'あ'], ['Vocabulary', vc, '#/vocab', '語'], ['Grammar', gc, '#/grammar', '文'], ['Kanji', kc, '#/kanji', '字']].map(([n, c, href, ch]) => `
      <a class="card stat" href="${href}">
        <div class="stat-top"><span class="stat-ch jp">${ch}</span><div><div class="stat-n">${known(c)}<small> / ${c.total}</small></div><div class="muted small">${n} recalled at least once</div></div></div>
        ${stackBar(c)}
        <div class="muted small">${c.retained + c.mastered} retained · ${c.review} need review · ${c.practised} practised earlier</div>
      </a>`).join('')}
    </section>

    <section class="card">
      <div class="card-h"><span class="ic">🗺️</span> Your journey <a class="link right" href="#/course">Open map →</a></div>
      <div class="journey">${M.themes.map(t => { const st = M.themeState(t.id), p = M.themeProgress(t.id);
        return `<a class="jnode ${st}" href="#/theme/${t.id}" style="--tc:${t.color}" title="${esc(t.title)}"><span class="jicon">${t.icon}</span><span class="jnum">${t.no}</span>${st === 'current' ? `<span class="jbar"><i style="width:${p.pct * 100}%"></i></span>` : ''}</a>`; }).join('<span class="jlink"></span>')}</div>
    </section>

    <section class="grid2">
      <div class="card">
        <div class="card-h"><span class="ic">📅</span> Consistency</div>
        ${heatmap()}
        <p class="muted small">Each square is a day; darker means more reviews. Missing a day is fine. Just pick up where you left off.</p>
      </div>
      <div class="card">
        <div class="card-h"><span class="ic">🎯</span> Weak spots</div>
        ${errs.length ? `<ul class="weak">${errs.map(e => `<li>${itemLink(e.id)} <span class="muted small">missed ${plural(e.n, 'time')}</span></li>`).join('')}</ul>
          <a class="btn" href="#/drill/weak">Drill weak spots</a>` : `<p class="muted">No mistakes logged yet. Items you miss will show up here so you can drill them.</p>`}
      </div>
    </section>`;
  }
  function timeline() {
    const start = Date.now(), end = new Date(S.settings.examDate + 'T09:00:00').getTime();
    const span = end - start;
    if (span <= 0) return '';
    const marks = [
      { t: new Date('2027-02-28').getTime(), l: 'N5 themes done' },
      { t: end - 28 * M.DAY, l: 'N4 themes done' },
      { t: end, l: 'Exam' }
    ].filter(m => m.t > start);
    const nowPct = 0;
    return `<div class="timeline"><div class="tl-bar"><span class="tl-n5" style="width:${Math.max(0, Math.min(100, (new Date('2027-02-28') - start) / span * 100))}%"></span><span class="tl-n4"></span><span class="tl-mock" style="width:${28 * M.DAY / span * 100}%"></span></div>
      <div class="tl-marks">${marks.map(m => `<span style="left:${(m.t - start) / span * 100}%"><b>${esc(fmtShort(m.t))}</b>${esc(m.l)}</span>`).join('')}<span style="left:${nowPct}%"><b>Today</b></span></div>
      <div class="tl-key"><span><i class="tl-n5"></i>Kana + N5 themes 1–${M.N5_LAST}</span><span><i class="tl-n4"></i>N4 themes ${M.N5_LAST + 1}–${M.themes.length - 1}</span><span><i class="tl-mock"></i>Mock tests & weak spots</span></div></div>`;
  }
  function heatmap() {
    const cells = [];
    const today = new Date(); today.setHours(12, 0, 0, 0);
    const dow = (today.getDay() + 6) % 7; // Monday = 0
    const start = today.getTime() - (dow + 77) * M.DAY;
    for (let i = 0; i < 84; i++) {
      const t = start + i * M.DAY; const k = M.dayKey(t); const l = S.log[k];
      const n = l ? l.n + l.lessons * 10 : 0;
      const lv = t > today.getTime() ? 'f' : n === 0 ? 0 : n < 10 ? 1 : n < 25 ? 2 : n < 50 ? 3 : 4;
      cells.push(`<i class="h${lv}" title="${k}${l ? ': ' + l.n + ' answers, ' + l.lessons + ' lessons' : ''}"></i>`);
    }
    return `<div class="heat"><div class="heat-days small muted"><span>Mon</span><span></span><span>Wed</span><span></span><span>Fri</span><span></span><span>Sun</span></div><div class="heat-grid">${cells.join('')}</div></div>`;
  }
  function topErrors(n) {
    const m = {};
    S.errors.forEach(e => { if (!M.item(e.id)) return; m[e.id] = m[e.id] || { id: e.id, n: 0, last: e }; m[e.id].n++; });
    return Object.values(m).filter(e => M.status(e.id) !== 'retained' && M.status(e.id) !== 'mastered').sort((a, b) => b.n - a.n).slice(0, n);
  }
  function itemLink(id) {
    const it = M.item(id);
    if (!it) return '';
    if (it.type === 'v') return `<a class="ilink jp" href="#/vocab" data-act="openVocab" data-arg="${esc(id)}">${Q.wordRuby(it)}</a> <span class="muted small">${esc(it.meaning)}</span>`;
    if (it.type === 'g') return `<a class="ilink jp" href="#/grammar/${it.id}">${esc(it.t)}</a> <span class="muted small">${esc(it.m)}</span>`;
    if (it.type === 'kana') return `<a class="ilink jp" href="#/theme/0">${esc(it.ch)}</a> <span class="muted small">${esc(it.ro)}</span>`;
    return `<a class="ilink jp" href="#/kanji/${encodeURIComponent(it.ch)}">${it.ch}</a> <span class="muted small">${esc(it.meaning)}</span>`;
  }

  // ======================================================================
  // COURSE MAP + THEME
  // ======================================================================
  function viewCourse() {
    const n = M.themes.length, W = 360, rowH = 92;
    const xs = [70, 180, 290, 180];
    const pts = M.themes.map((t, i) => ({ x: xs[i % 4], y: 60 + i * rowH + (t.lv === 'N4' ? 50 : 0), t }));
    const lastN5 = pts.filter(p => p.t.lv !== 'N4').pop();
    let d = `M${pts[0].x},${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; const my = (a.y + b.y) / 2; d += ` C${a.x},${my} ${b.x},${my} ${b.x},${b.y}`; }
    const H = pts[n - 1].y + 70;
    const doneIdx = pts.filter(p => M.themeState(p.t.id) === 'done').length;
    const svg = `<svg viewBox="0 0 ${W} ${H}" class="map-svg" role="img" aria-label="Course map">
      <defs><pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" class="mapdot"/></pattern></defs>
      <rect x="0" y="0" width="${W}" height="${H}" fill="url(#dots)" rx="18"/>
      <text x="16" y="26" class="map-region">Kana + N5 · themes 0–${M.N5_LAST}</text>
      <line x1="16" x2="${W - 16}" y1="${lastN5.y + 70}" y2="${lastN5.y + 70}" class="map-divider"/>
      <text x="16" y="${lastN5.y + 92}" class="map-region">N4 · themes ${M.N5_LAST + 1}–${M.themes.length - 1}</text>
      <path d="${d}" class="map-path"/>
      ${pts.map(p => { const st = M.themeState(p.t.id), pr = M.themeProgress(p.t.id);
        const r = 26, C = 2 * Math.PI * (r + 5);
        return `<a href="#/theme/${p.t.id}" class="map-node ${st}">
          <circle cx="${p.x}" cy="${p.y}" r="${r + 5}" class="ring-bg"/>
          <circle cx="${p.x}" cy="${p.y}" r="${r + 5}" class="ring" stroke="${p.t.color}" stroke-dasharray="${C * pr.pct} ${C}" transform="rotate(-90 ${p.x} ${p.y})"/>
          <circle cx="${p.x}" cy="${p.y}" r="${r}" class="node" style="fill:${st === 'planned' ? 'var(--card)' : p.t.color}"/>
          <text x="${p.x}" y="${p.y + 8}" text-anchor="middle" class="node-ic">${p.t.icon}</text>
          <text x="${p.x}" y="${p.y + r + 22}" text-anchor="middle" class="node-lbl">${p.t.no}. ${esc(p.t.title.split(/[,&]/)[0].trim())}</text>
          ${st === 'done' ? `<text x="${p.x + 22}" y="${p.y - 16}" class="node-done">✓</text>` : ''}
        </a>`; }).join('')}
    </svg>`;
    return `<div class="page-h"><h1>Course map</h1><p class="muted">${M.N5_LAST} N5 themes, then ${M.themes.length - 1 - M.N5_LAST} N4 themes. The kana theme runs alongside them, so you can start Theme 1 straight away. Each theme has lessons, a mixed review and a checkpoint. Take it at your own pace. Lessons are never locked.</p></div>
    <div class="course-wrap">
      <div class="card map-card">${svg}</div>
      <div class="theme-list">${M.themes.map(t => { const st = M.themeState(t.id), p = M.themeProgress(t.id);
        return `<div class="tr-wrap"><a class="card theme-row ${st}" href="#/theme/${t.id}" style="--tc:${t.color}">
          <span class="tr-ic">${t.icon}</span>
          <div class="tr-body"><div class="tr-title">${t.no}. ${esc(t.title)} <span class="lv">${t.lv}</span></div>
          <div class="muted small">${esc(t.blurb)}</div>
          <div class="pbar"><i style="width:${p.pct * 100}%"></i></div></div>
          <span class="tr-state">${st === 'done' ? '✓ Done' : st === 'current' ? `${p.done}/${p.total}` : 'Planned'}</span></a><a class="tr-sum" href="#/summary/${t.id}" title="One-page summary">📋 Summary</a></div>`; }).join('')}</div>
    </div>`;
  }

  function viewTheme(tid) {
    const t = M.themeById[+tid];
    if (!t) return '<p>Unknown theme.</p>';
    const p = M.themeProgress(t.id);
    const vc = M.counts(t.id === 0 ? t.kana : t.vocab), gc = M.counts(t.grammar), tk = t.lessons.flatMap(l => l.kanji), kc = M.counts(tk);
    const next = t.lessons.find(l => !M.lessonDone(l.id));
    const sd = SD.themes[t.id];
    if (sd) autoNarrate('theme-' + t.id);
    return `<a class="back" href="#/course">← Course map</a>
    <section class="theme-hero" style="--tc:${t.color}">
      <div class="th-ic">${t.icon}</div>
      <div><div class="eyebrow">Theme ${t.no} · ${t.lv} · <span class="jp">${esc(t.jp)}</span></div><h1>${esc(t.title)}</h1><p>${esc(t.blurb)}</p>
      <div class="row gap wrap small">${t.id === 0 ? `<span>${p.done}/${p.total} lessons</span><span>· ${t.kana.length} kana</span>` : `<span>${p.done}/${p.total} lessons</span><span>· ${t.vocab.length} words</span><span>· ${t.grammar.length} grammar points</span><span>· ${tk.length} kanji</span>`}</div>
      <div class="row gap"><a class="btn sm" href="#/summary/${t.id}">📋 Theme summary</a></div></div>
    </section>
    ${sd ? senseiPanel('theme-' + t.id, sd.intro + ' ' + sd.think, { extra: `<div class="ctx"><div class="ctx-col ok"><b>✅ Do</b><ul>${sd.do.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div class="ctx-col no"><b>⚠️ Avoid</b><ul>${sd.avoid.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>` }) : ''}
    <section class="grid2">
      <div class="card"><div class="card-h">${t.id === 0 ? 'Kana' : 'Vocabulary'} in this theme</div>${stackBar(vc, true)}<div class="muted small">${vc.recalled + vc.retained + vc.mastered} of ${vc.total} recalled · ${vc.review} need review</div></div>
      ${t.id === 0 ? '' : `<div class="card"><div class="card-h">Grammar in this theme</div>${stackBar(gc, true)}<div class="muted small">${gc.recalled + gc.retained + gc.mastered} of ${gc.total} recalled</div></div>
      <div class="card"><div class="card-h">Kanji in this theme</div>${stackBar(kc, true)}<div class="muted small">${kc.recalled + kc.retained + kc.mastered} of ${kc.total} recalled</div></div>`}
    </section>
    <section class="card"><div class="card-h"><span class="ic">🏋️</span> Practise this theme <span class="muted small right">Uses what you've studied here (or the whole theme if you haven't started)</span></div>
      <div class="tp-row">${themeDrills(t).map(([k, ic, n]) => `<a class="btn" href="#/drill/${k}/${t.id}">${ic} ${n}</a>`).join('')}</div></section>
    <section class="path">
      ${t.lessons.map(l => {
        const done = M.lessonDone(l.id), rec = S.lessons[l.id], isNext = next && next.id === l.id;
        const failed = rec && rec.pass === false;
        return `<div class="station ${done ? 'done' : ''} ${isNext ? 'next' : ''} kind-${l.kind}" style="--tc:${t.color}">
          <div class="st-dot">${done ? '✓' : l.kind === 'check' ? '★' : l.kind === 'review' ? '↻' : l.n}</div>
          <div class="card st-card">
            <div class="st-top"><div><div class="st-title">${esc(l.title)}</div>
              <div class="muted small">${l.kind === 'kana' ? `${l.kana.length} characters` : l.kind === 'learn' ? `${l.vocab.length} words${l.grammar.length ? ' · ' + l.grammar.map(g => esc(M.grammarById[g] ? M.grammarById[g].t : g)).join(', ') : ''}${l.kanji.length ? ' · kanji ' + l.kanji.map(k => M.kanjiById[k].ch).join('') : ''}` : l.kind === 'review' ? 'Mixed quiz on everything in this theme' : 'Theme checkpoint: score 70% or more to pass'}</div></div>
              <div class="st-status">${done ? (rec && rec.seeded ? '<span class="badge st-prac">Done earlier</span>' : `<span class="badge st-retain">${rec.testOut ? 'Tested out' : 'Done'}${rec.score != null ? ' · ' + pct(rec.score) : ''}</span>`) : failed ? `<span class="badge st-review">Not passed · ${pct(rec.score)}</span>` : isNext ? '<span class="badge st-intro">Up next</span>' : ''}</div></div>
            ${l.kind === 'kana' ? `<div class="st-words jp">${l.kana.slice(0, 16).map(id => `<span>${esc(M.kanaById[id].ch)}</span>`).join('')}${l.kana.length > 16 ? '<span>…</span>' : ''}</div>` : ''}
            ${l.kind === 'learn' ? `<div class="st-words jp">${l.vocab.slice(0, 12).map(id => `<span>${esc(M.vocabById[id].word)}</span>`).join('')}${l.vocab.length > 12 ? '<span>…</span>' : ''}</div>` : ''}
            <div class="row gap">
              <a class="btn ${isNext ? 'primary' : ''} sm" href="#/lesson/${l.id}">${done ? '↻ Retake' : l.kind === 'check' ? 'Take checkpoint' : 'Start'}</a>
              ${(l.kind === 'learn' || l.kind === 'kana') && !done ? `<a class="btn sm" href="#/lesson/${l.id}/test">Test out</a>` : ''}
              ${rec && rec.attempts > 1 ? `<span class="muted small">${rec.attempts} attempts · best ${pct(rec.best || 0)}</span>` : ''}
            </div>
          </div></div>`; }).join('')}
    </section>`;
  }

  // ======================================================================
  // THEME SUMMARY (one-page cheat sheet: grammar, particles, words, kanji)
  // ======================================================================
  const PARTICLES = { 'は': 'topic marker (read "wa"): what the sentence is about', 'が': 'subject marker; also the thing liked, wanted or that exists', 'を': 'object marker (read "o"); also the place you move through', 'に': 'time, destination, place where something is, the person you act towards', 'へ': 'direction, "towards" (read "e")', 'で': 'place where an action happens; means or tool ("by", "with")', 'と': '"and" (a complete list); "with" a person; quoting', 'も': '"also", "too"; with a negative, "not ... either"', 'の': 'possession ("\'s"); links two nouns', 'か': 'question marker; "or"', 'から': '"from"; after a sentence, "because"', 'まで': '"until", "as far as"', 'や': '"and" (some examples from a longer list)', 'より': '"than"', 'ね': '"..., isn\'t it?", seeking agreement', 'よ': 'telling the listener something new', 'ごろ': '"around" (a point in time)', 'ぐらい': '"about" (an amount)', 'くらい': '"about" (an amount)', 'だけ': '"only"', 'しか': '"only" (used with a negative verb)', 'など': '"and so on", "etc."', 'でも': '"even"; "or something"', 'ので': '"because" (softer than から)', 'のに': '"even though"', 'けど': '"but" (casual)', 'が、': '"but"', 'ばかり': '"nothing but", "just"', 'ほど': '"to the extent of"; in negatives, "not as ... as"' };
  function themeParticles(gs) {
    const out = {};
    const add = (p, g, ex) => { const o = out[p] = out[p] || { p, gs: [], ex: null }; if (!o.gs.includes(g)) o.gs.push(g); if (!o.ex && ex) o.ex = ex; };
    gs.forEach(g => {
      const exFor = p => g.ex.find(e => K.surface(e[0]).includes(p)) || g.ex[0];
      g.f.split(/[\s／/]+/).map(x => x.replace(/[()（）]/g, '')).forEach(tok => { if (PARTICLES[tok]) add(tok, g, exFor(tok)); });
      g.ex.forEach(e => { const tg = K.surface((e[0].match(/\[([^\]]*)\]/) || [, ''])[1]); if (PARTICLES[tg]) add(tg, g, e); });
    });
    const order = Object.keys(PARTICLES);
    return Object.values(out).sort((a, b) => order.indexOf(a.p) - order.indexOf(b.p));
  }
  const POS_LABEL = { verb: 'Verbs', i: 'い-adjectives', na: 'な-adjectives', noun: 'Nouns and other words', exp: 'Greetings and expressions' };
  function viewSummary(tid) {
    const t = M.themeById[+tid];
    if (!t) return '<p>Unknown theme.</p>';
    const prevT = M.themes[t.no - 1], nextT = M.themes[t.no + 1];
    const nav = `<div class="row between sum-nav">${prevT ? `<a class="btn ghost sm" href="#/summary/${prevT.id}">← ${prevT.icon} ${prevT.no}. ${esc(prevT.title)}</a>` : '<span></span>'}${nextT ? `<a class="btn ghost sm" href="#/summary/${nextT.id}">${nextT.icon} ${nextT.no}. ${esc(nextT.title)} →</a>` : ''}</div>`;
    const dot = id => `<i class="dot ${M.STATUS[M.status(id)].cls}" title="${esc(M.STATUS[M.status(id)].label)}"></i>`;
    const head = `<a class="back" href="#/theme/${t.id}">← Theme ${t.no}</a>
    <section class="theme-hero sum-hero" style="--tc:${t.color}"><div class="th-ic">${t.icon}</div>
      <div><div class="eyebrow">Summary · Theme ${t.no} · ${t.lv} · <span class="jp">${esc(t.jp)}</span></div><h1>${esc(t.title)}</h1><p>${esc(t.blurb)}</p>
      <div class="row gap wrap no-print"><button class="btn sm" data-act="print">🖨 Print / save as PDF</button><a class="btn sm" href="#/theme/${t.id}">Open lessons</a></div></div></section>`;
    if (t.id === 0) {
      const sec = (title, re) => { const ks = t.kana.map(id => M.kanaById[id]).filter(k => re.test(k.ch)); return ks.length ? `<section class="card sum-sec"><div class="card-h">${title} <span class="muted small right">${ks.length}</span></div><div class="sum-kana">${ks.map(k => `<button class="sk" data-act="speak" data-arg="${esc(k.ch)}">${dot(k.id)}<b class="jp">${esc(k.ch)}</b><span class="romaji">${esc(k.ro)}</span></button>`).join('')}</div></section>` : ''; };
      return head + sec('Hiragana', /[぀-ゟ]/) + sec('Katakana', /[゠-ヿ]/) + `<p class="muted small">Picture stories for every kana are on the <a href="#/kanachart">Kana chart</a>.</p>` + nav;
    }
    const gs = t.grammar.map(id => M.grammarById[id]).filter(Boolean);
    const parts = themeParticles(gs);
    const vs = t.vocab.map(id => M.vocabById[id]).filter(Boolean);
    const ks = t.lessons.flatMap(l => l.kanji).map(id => M.kanjiById[id]).filter(Boolean);
    const toc = `<nav class="sum-toc no-print">${[['sum-g', '📘 Grammar', gs.length], ['sum-p', '🧷 Particles', parts.length], ['sum-v', '語 Words', vs.length], ['sum-k', '字 Kanji', ks.length]].filter(x => x[2]).map(([id, n, c]) => `<a href="javascript:void 0" data-act="jump" data-arg="${id}">${n} <b>${c}</b></a>`).join('')}</nav>`;
    const grammar = gs.length ? `<section class="card sum-sec" id="sum-g"><div class="card-h">📘 Grammar patterns <span class="muted small right">${gs.length}</span></div>
      <div class="sum-gram">${gs.map(g => { const ex = g.ex[0]; return `<div class="sgr">
        <div class="sg-h"><a class="sg-t jp" href="#/grammar/${g.id}">${esc(g.t)}</a><span class="sg-m">${esc(g.m)}</span>${badge(g.id)}</div>
        ${structureBlocks(g.f)}
        <p class="sg-n small">${esc(g.n)}</p>
        ${ex ? `<div class="ex-row"><div class="jp">${K.ruby(ex[0])}</div>${spk(K.surface(ex[0]))}</div><div class="muted small">${esc(ex[1])}</div>` : ''}</div>`; }).join('')}</div></section>` : '';
    const particles = parts.length ? `<section class="card sum-sec" id="sum-p"><div class="card-h">🧷 Particles in this theme <span class="muted small right">${parts.length}</span></div>
      <div class="sum-parts">${parts.map(o => `<div class="sp"><div class="sp-p jp">${esc(o.p)}</div><div class="sp-b"><div class="sp-r">${esc(PARTICLES[o.p])}</div>
        ${o.ex ? `<div class="ex-row"><div class="jp small">${K.ruby(o.ex[0])}</div>${spk(K.surface(o.ex[0]))}</div><div class="muted small">${esc(o.ex[1])}</div>` : ''}
        <div class="muted small">In: ${o.gs.map(g => `<a href="#/grammar/${g.id}" class="jp">${esc(g.t)}</a>`).join(' · ')}</div></div></div>`).join('')}</div></section>` : '';
    const groups = {}; vs.forEach(v => (groups[v.pos] = groups[v.pos] || []).push(v));
    const words = vs.length ? `<section class="card sum-sec" id="sum-v"><div class="card-h">語 Words <span class="muted small right">${vs.length}<span class="no-print"> · tap a word for details</span></span></div>
      ${['verb', 'i', 'na', 'noun', 'exp'].filter(p => groups[p]).map(p => `<h4 class="sum-sub">${POS_LABEL[p]} <span class="muted small">${groups[p].length}</span></h4>
      <div class="sum-words">${groups[p].map(v => `<button class="sw" data-act="openVocab" data-arg="${esc(v.id)}">${dot(v.id)}<span class="sw-w jp">${Q.wordRuby(v)}</span><span class="sw-m">${esc(v.meaning)}</span></button>`).join('')}</div>`).join('')}</section>` : '';
    const kanji = ks.length ? `<section class="card sum-sec" id="sum-k"><div class="card-h">字 Kanji <span class="muted small right">${ks.length}</span></div>
      <div class="sum-kanji">${ks.map(k => `<a class="skj" href="#/kanji/${encodeURIComponent(k.ch)}">${dot(k.id)}<b class="jp">${k.ch}</b><span class="skj-m">${esc(k.meaning.split(';')[0])}</span><span class="jp small muted">${esc(k.kun || '')}${k.kun && k.on ? ' · ' : ''}${esc(k.on || '')}</span>${k.parts ? `<span class="small muted">🧩 ${esc(k.parts)}</span>` : ''}${k.story ? `<span class="skj-st">${storyHtml(k.story)}</span>` : ''}</a>`).join('')}</div></section>` : '';
    return head + toc + grammar + particles + words + kanji +
      `<section class="card no-print"><div class="card-h"><span class="ic">🏋️</span> Practise this theme</div><div class="tp-row">${themeDrills(t).map(([k, ic, n]) => `<a class="btn" href="#/drill/${k}/${t.id}">${ic} ${n}</a>`).join('')}</div></section>` + nav;
  }

  function themeDrills(t) {
    if (t.id === 0) return [['kana', 'あ', 'Kana drill'], ['kanaread', '👀', 'Read kana'], ['listenkana', '🎧', 'Listen & pick']];
    const out = [['vocab', '語', 'Vocabulary'], ['produce', '✍️', 'English → Japanese']];
    if (t.lessons.some(l => l.kanji.length)) out.push(['kanjiset', '字', 'Kanji'], ['readings', '🈷️', 'Kanji readings']);
    if (t.grammar.length) out.push(['listening', '🎧', 'Listening'], ['order', '🧱', 'Sentence builder'], ['particles', '🧷', 'Particles']);
    return out;
  }

  // ======================================================================
  // LESSON PLAYER
  // ======================================================================
  function buildLesson(l, testOut) {
    const steps = [];
    const vocab = l.vocab.map(id => M.vocabById[id]);
    const grammar = l.grammar.map(id => M.grammarById[id]).filter(Boolean);
    const kanji = l.kanji.map(id => M.kanjiById[id]);
    const kana = (l.kana || []).map(id => M.kanaById[id]);
    const theme = M.themeById[l.theme];
    if (!testOut) steps.push({ type: 'intro', title: 'Sensei' });
    if (l.kind === 'kana' && !testOut)
      for (let i = 0; i < kana.length; i += 6) steps.push({ type: 'kana', title: 'New kana', items: kana.slice(i, i + 6) });
    if (l.kind === 'learn' && !testOut) {
      const warm = M.dueList().filter(id => M.item(id) && !l.vocab.includes(id)).slice(0, 4);
      if (warm.length) steps.push({ type: 'warmup', title: 'Warm-up', runner: new Q.Runner(warm.map(id => Q.forItem(id)), { retry: false }) });
      for (let i = 0; i < vocab.length; i += 6) steps.push({ type: 'words', title: 'New words', items: vocab.slice(i, i + 6) });
      if (kanji.length) steps.push({ type: 'kanji', title: 'Kanji focus', items: kanji });
      grammar.forEach(g => steps.push({ type: 'grammar', title: 'Grammar', g }));
      if (grammar.length) {
        const qs = []; grammar.forEach(g => { qs.push(Q.grammarOrder(g, 0)); qs.push(Q.translate(g, g.ex.length > 1 ? 1 : 0)); });
        steps.push({ type: 'practice', title: 'Sentence practice', runner: new Q.Runner(qs.slice(0, 6), { srs: false, retry: false }) });
      }
    }
    let qs = [];
    if (l.kind === 'kana') {
      qs = Q.shuffle(kana).slice(0, testOut ? 18 : 12).map((k, i) => Q.forKana(k, { kind: i % 3 === 2 ? 'pick' : 'read' }));
    } else if (l.kind === 'learn') {
      const vs = Q.shuffle(vocab).slice(0, testOut ? 14 : 9);
      vs.forEach((v, i) => qs.push(Q.forVocab(v, { kind: testOut ? Q.pick(v.hasKanji ? ['meaning', 'produce', 'reading'] : ['meaning', 'produce']) : (i % 3 === 2 && v.hasKanji ? 'reading' : i % 2 ? 'produce' : 'meaning') })));
      grammar.forEach(g => { qs.push(Q.grammarFill(g)); if (testOut) qs.push(Q.grammarOrder(g)); });
      Q.shuffle(kanji).slice(0, testOut ? 4 : 3).forEach((k, i) => qs.push(i % 2 ? Q.kanjiPick(k) : Q.kanjiMeaning(k)));
      qs = Q.shuffle(qs);
    } else if (theme.id === 0) {
      qs = Q.shuffle(theme.kana).slice(0, l.kind === 'check' ? 24 : 16).map(id => Q.forKana(M.kanaById[id], { mixed: true }));
    } else {
      const tv = theme.vocab.map(id => M.vocabById[id]), tg = theme.grammar.map(id => M.grammarById[id]).filter(Boolean);
      const tk = theme.lessons.flatMap(x => x.kanji).map(id => M.kanjiById[id]);
      const check = l.kind === 'check';
      const nv = check ? 8 : 7, nr = check ? 3 : 0, ng = check ? 5 : 3, no = check ? 2 : 1, nk = check ? 3 : 2;
      Q.shuffle(tv).slice(0, nv).forEach(v => qs.push(Q.forVocab(v, { kind: Q.pick(['meaning', 'produce']) })));
      Q.shuffle(tv.filter(v => v.hasKanji)).slice(0, nr).forEach(v => qs.push(Q.vocabReading(v)));
      Q.shuffle(tg).slice(0, ng).forEach(g => qs.push(Q.grammarFill(g)));
      Q.shuffle(tg).slice(0, no).forEach(g => qs.push(Q.grammarOrder(g)));
      Q.shuffle(tk).slice(0, nk).forEach((k, i) => qs.push(i % 2 ? Q.kanjiPick(k) : Q.kanjiMeaning(k)));
      qs = Q.shuffle(qs);
    }
    steps.push({ type: 'quiz', title: testOut ? 'Test-out quiz' : l.kind === 'check' ? 'Checkpoint' : l.kind === 'review' ? 'Mixed review' : 'Quiz', runner: new Q.Runner(qs, { retry: !testOut && (l.kind === 'learn' || l.kind === 'kana') }) });
    steps.push({ type: 'summary', title: 'Summary' });
    return { type: 'lesson', l, testOut, steps, idx: 0, uid: Date.now() };
  }

  function lessonIntro(l) {
    const t = M.themeById[l.theme], sd = SD.themes[t.id];
    const vocab = l.vocab.map(id => M.vocabById[id]), grammar = l.grammar.map(id => M.grammarById[id]).filter(Boolean), kanji = l.kanji.map(id => M.kanjiById[id]);
    const first = l.n === 1 && sd;
    const tip = sd && sd.do.length ? ` A tip for this theme: ${sd.do[(l.n - 1) % sd.do.length]}.` : '';
    if (l.kind === 'kana') {
      const chars = (l.kana || []).map(id => M.kanaById[id].ch);
      return (first ? sd.intro + ' ' + sd.think + ' ' : '') + `In this lesson we learn ${chars.length} characters. For each one I will show you a picture story. Look at the shape, listen, and say the sound out loud with me.`;
    }
    if (l.kind === 'review') return `This is a mixed review of the whole theme, ${t.title}. Mistakes are useful here: they show us exactly what to practise next.${tip}`;
    if (l.kind === 'check') return `Checkpoint time. You need 70 percent to pass, and you can retake it whenever you like. Read each question carefully, and think about who is speaking and where.`;
    let txt = first ? sd.intro + ' ' + sd.think + ' ' : '';
    txt += `Lesson ${l.n}: ${l.title}. We have ${vocab.length} new words`;
    if (kanji.length) txt += `, ${kanji.length} new kanji, each with a picture story`;
    if (grammar.length) txt += `, and the pattern ${grammar.map(g => g.t).join(' and ')}, which means ${grammar.map(g => g.m).join('; ')}`;
    txt += '.' + (first ? '' : tip);
    return txt;
  }
  function wordsScript(items) {
    const segs = [enSeg('Listen and repeat after me. I will say each word, then pause so you can say it too.')];
    items.forEach((v, i) => { segs.push({ lang: 'ja', s: v.kana, html: '', card: 'w' + i, pause: 900 }); segs.push({ lang: 'en', s: v.meaning.replace(/;/g, ','), html: '', card: 'w' + i, pause: 450 }); });
    return segs;
  }
  function kanaScript(items) {
    const segs = [enSeg(`Here are ${items.length} new characters. Look at the shape, hear the sound, then picture the story.`)];
    items.forEach((k, i) => {
      if (!k.mcqOnly) segs.push({ lang: 'ja', s: k.ch, html: '', card: 'w' + i, pause: 700 });
      segs.push({ lang: 'en', s: k.mn.replace(/[ぁ-ゖァ-ヺー]+/g, m => m === k.ch ? 'this one' : '').replace(/\(\s*\)/g, ''), html: '', card: 'w' + i, pause: 500 });
    });
    return segs;
  }
  function kanjiScript(items) {
    const segs = [enSeg('These kanji are new. First the picture story for the shape and meaning. The readings come with the words that use them.')];
    items.forEach((k, i) => segs.push({ lang: 'en', s: `${k.meaning.replace(/;/g, ',')}. ${(k.mn || '').replace(/\([^)]*\)/g, '').replace(/[぀-ヿ一-鿿]+/g, '')}`, html: '', card: 'k' + i, pause: 600 }));
    return segs;
  }
  function grammarScript(g) {
    const segs = V.split(g.n);
    const note = SD.grammar[g.id];
    if (note) { segs.push({ lang: 'en', s: '', html: '<span class="sg-culture">🎎 Culture and context</span>' }); V.split(note).forEach(x => segs.push(x)); }
    segs.push({ lang: 'en', s: "Now listen to the examples.", html: '' });
    g.ex.forEach((ex, i) => { segs.push({ lang: 'ja', s: K.surface(ex[0]), html: '', card: 'ex' + i, pause: 500 }); segs.push({ lang: 'en', s: ex[1], html: '', card: 'ex' + i, pause: 300 }); });
    return segs;
  }

  function viewLesson(id, test) {
    const l = M.lessonById[id];
    if (!l) return '<p>Lesson not found.</p>';
    if (!app.session) app.session = buildLesson(l, !!test);
    const s = app.session, step = s.steps[s.idx], t = M.themeById[l.theme];
    const header = `<div class="lesson-head" style="--tc:${t.color}">
      <div class="row gap wrap">${s.idx > 0 && s.steps[s.idx].type !== 'summary' ? `<button class="back linkish" data-act="stepPrev">← Previous step</button>` : ''}<a class="back" href="#/theme/${t.id}">${s.idx > 0 && s.steps[s.idx].type !== 'summary' ? '' : '← '}${t.icon} Theme ${t.no}</a></div>
      <div class="lh-title">${esc(l.title)} ${s.testOut ? '<span class="badge st-intro">Test out</span>' : ''}</div>
      <div class="stepper">${s.steps.map((x, i) => `<span class="${i < s.idx ? 'done' : i === s.idx ? 'cur' : ''}" title="${esc(x.title)}"></span>`).join('')}</div>
      <div class="muted small">${esc(step.title)} · step ${s.idx + 1} of ${s.steps.length}</div></div>`;
    const key = `ls-${s.uid}-${s.idx}`;
    let body = '';
    if (step.type === 'intro') {
      autoNarrate(key);
      body = senseiPanel(key, lessonIntro(l)) + nextBtn("Let's begin →");
    } else if (step.type === 'kana') {
      step.items.forEach(k => M.introduce(k.id)); M.save();
      autoNarrate(key);
      body = senseiPanel(key, kanaScript(step.items), { cls: 'compact' }) + `<div class="word-grid">${step.items.map(kanaCard).join('')}</div>` + nextBtn("I've got these →");
    } else if (step.type === 'words') {
      step.items.forEach(v => M.introduce(v.id)); M.save();
      autoNarrate(key);
      body = senseiPanel(key, wordsScript(step.items), { cls: 'compact' }) + `<p class="muted small">Tap 🔊 on a card to hear it again. The ro and ふ toggles at the top show or hide romaji and furigana.</p>
        <div class="word-grid">${step.items.map(wordCard).join('')}</div>` + nextBtn('I\'ve read these →');
    } else if (step.type === 'kanji') {
      step.items.forEach(k => M.introduce(k.id)); M.save();
      autoNarrate(key);
      body = senseiPanel(key, kanjiScript(step.items), { cls: 'compact' }) + `<div class="kanji-grid">${step.items.map((k, i) => kanjiCard(k, l, i)).join('')}</div>` + nextBtn();
    } else if (step.type === 'grammar') {
      M.introduce(step.g.id); M.save();
      autoNarrate(key);
      body = senseiPanel(key, grammarScript(step.g)) + grammarPanel(step.g, { noNote: true }) + nextBtn();
    } else if (step.type === 'warmup' || step.type === 'practice' || step.type === 'quiz') {
      if (step.runner.done) { s.idx++; return viewLesson(id, test); }
      body = (step.type === 'warmup' ? '<p class="muted">A few older items first, to warm up your memory.</p>' : step.type === 'practice' ? '<p class="muted">Build sentences with the new pattern. These are practice only and don\'t affect your review schedule.</p>' : '') + runnerView(step.runner);
    } else if (step.type === 'summary') {
      body = lessonSummary(s);
    }
    return header + `<div class="lesson-body">${body}</div>`;
  }
  const nextBtn = (label = 'Continue →') => `<div class="row end"><button class="btn primary" data-act="stepNext">${label}</button></div>`;

  // chart-style picture card: the character, the picture drawn over a faint copy of it, and the story with the sound underlined
  function soundMark(text, ro) {
    const t = esc(text || '');
    if (!ro) return t;
    const re = new RegExp('\\b(' + ro + ')', 'i'), re2 = new RegExp('(' + ro + ')', 'i');
    return re.test(t) ? t.replace(re, '<u>$1</u>') : t.replace(re2, '<u>$1</u>');
  }
  function mnemoCard(ch, label, pic, captionHtml, opts = {}) {
    return `<div class="mcard ${opts.cls || ''}" ${opts.attrs || ''}>${label ? `<div class="mc-ro">${esc(label)}</div>` : ''}
      <div class="mc-top"><div class="mc-ch jp">${esc(ch)}</div><div class="mc-pic"><span class="mc-ghost jp">${esc(ch)}</span><span class="mc-emoji">${pic || ''}</span></div></div>
      ${captionHtml ? `<div class="mc-cap"><span>${captionHtml}</span></div>` : ''}</div>`;
  }
  // kanji mnemonic: the kanji as a sum of named parts (or the picture it was drawn from), then the story
  const storyHtml = st => esc(st).replace(/\*\*(.+?)\*\*/g, '<b class="km-mean">$1</b>').replace(/\*(.+?)\*/g, '<b class="km-name">$1</b>');
  function kanjiMnemo(k, opts = {}) {
    if (!k.story) return '';
    let eq;
    if (k.pictograph) eq = `<div class="km-eq"><span class="km-pic">${k.pic}</span><span class="km-op">→</span><span class="km-k jp">${k.ch}</span></div>
      <div class="km-src">Drawn from a picture: ${esc(k.parts.replace(/^pictograph:\s*/, ''))}</div>`;
    else {
      const chips = k.parts.split(/\s\+\s/).map(t => { const m = t.trim().match(/^([^\x00-\x7F]+?)(?:\s+(.*))?$/);
        return m ? `<span class="km-part"><b class="jp">${esc(m[1])}</b>${m[2] ? `<small>${esc(m[2])}</small>` : ''}</span>` : `<span class="km-part"><small>${esc(t)}</small></span>`; });
      eq = `<div class="km-eq">${chips.join('<span class="km-op">+</span>')}<span class="km-op">=</span><span class="km-k jp">${k.ch}</span><span class="km-pic sm">${k.pic}</span></div>`;
    }
    return `<div class="kmn ${opts.cls || ''}">${eq}<div class="km-story">${storyHtml(k.story)}</div></div>`;
  }
  function kanaCard(k, i) {
    return `<div class="kana-card-wrap" data-card="w${i}">${mnemoCard(k.ch, k.ro.toUpperCase(), k.pic, soundMark(k.mn, k.ro))}
      <div class="row gap center">${k.mcqOnly ? '' : spk(k.ch)}</div></div>`;
  }
  function wordCard(v, i) {
    const kjs = [...v.word].map(ch => M.kanjiById['k:' + ch]).filter(Boolean);
    const ex = M.examplesFor(v.word)[0];
    return `<div class="word-card" data-card="w${i}">
      <div class="wc-top"><div class="wc-word jp">${Q.wordRuby(v)}</div>${spk(v.kana)}</div>
      <div class="romaji">${esc(K.wordRomaji(K.toHira(v.kana)))}</div>
      <div class="wc-mean">${esc(v.meaning)}</div>
      ${kjs.length ? `<div class="wc-kanji">${kjs.length > 1 ? '<span class="muted small">Built from</span>' : ''}${kjs.map(k => `<a class="kchip" href="#/kanji/${encodeURIComponent(k.ch)}"><b class="jp">${k.ch}</b> ${esc(k.meaning.split(';')[0])}</a>`).join('<span class="plus">+</span>')}</div>` : ''}
      ${ex ? `<div class="wc-ex"><div class="jp">${K.ruby(ex.ex[0], { plainTarget: true })}</div><div class="muted small">${esc(ex.ex[1])}</div></div>` : ''}
      ${v.csv != null ? `<div class="muted small">CSV #${v.csv}</div>` : ''}
    </div>`;
  }
  function kanjiCard(k, l, i) {
    const words = k.words.map(id => M.vocabById[id]).filter(v => !l || l.vocab.includes(v.id));
    return `<a class="kanji-card" data-card="k${i}" href="#/kanji/${encodeURIComponent(k.ch)}"><div class="kc-ch jp">${k.ch}</div>
      <div class="kc-mean">${esc(k.meaning)}</div>${kanjiMnemo(k)}<div class="kc-read jp small"><span>訓 ${esc(k.kun || '—')}</span><span>音 ${esc(k.on || '—')}</span></div>
      ${words.length ? `<div class="kc-words jp">${words.map(v => esc(v.word)).join('、')}</div>` : ''}</a>`;
  }
  function structureBlocks(f) {
    const toks = f.split(/\s+/).filter(Boolean);
    return `<div class="blocks">${toks.map(t => {
      if (/^\[.*\]$/.test(t)) return `<span class="blk slot">${esc(t.slice(1, -1))}</span>`;
      if (t === '／') return `<span class="blk-or">or</span>`;
      return `<span class="blk gram jp">${esc(t)}</span>`;
    }).join('<span class="blk-join"></span>')}</div>`;
  }
  function grammarPanel(g, opts = {}) {
    const t = M.themeById[g.theme];
    return `<div class="grammar-panel">
      <div class="gp-head"><div class="gp-title jp">${esc(g.t)}</div><div class="gp-mean">${esc(g.m)}</div>
        <div class="muted small">${g.lv}${t ? ` · Theme ${t.no}` : ''} ${badge(g.id)}</div></div>
      ${structureBlocks(g.f)}
      <div class="legend small"><span><i class="blk-mini slot"></i>slot you fill in</span><span><i class="blk-mini gram"></i>fixed grammar</span></div>
      ${opts.noNote ? '' : `<p class="gp-note">${esc(g.n)}</p>`}
      ${SD.grammar[g.id] && opts.practice ? `<div class="culture-note"><b>🎎 Culture and context</b><p>${esc(SD.grammar[g.id])}</p></div>` : ''}
      <div class="examples">${g.ex.map((ex, i) => `<div class="ex" data-card="ex${i}">
        <div class="ex-row"><div class="ex-jp jp">${K.ruby(ex[0])}</div>${spk(K.surface(ex[0]))}</div>
        <div class="romaji">${esc(K.sentenceRomaji(ex[0]))}</div>
        <div class="ex-en">${esc(ex[1])}</div></div>`).join('')}</div>
      ${opts.practice ? `<div class="row gap"><button class="btn primary" data-act="practiceGrammar" data-arg="${g.id}">Practise this pattern</button></div>` : ''}
    </div>`;
  }
  function lessonSummary(s) {
    const quiz = s.steps.find(x => x.type === 'quiz').runner;
    const sc = quiz.score();
    const l = s.l;
    let pass = true, msg = '';
    if (!s.recorded) {
      s.recorded = true;
      if (s.testOut) {
        pass = sc.pct >= 0.8;
        if (pass) { l.vocab.concat(l.grammar, l.kanji).forEach(id => M.introduce(id)); M.completeLesson(l.id, sc.pct, { testOut: true }); }
      } else if (l.kind === 'check') {
        pass = sc.pct >= 0.7; M.completeLesson(l.id, sc.pct, { pass });
      } else {
        M.completeLesson(l.id, sc.pct);
      }
      s.pass = pass; M.save();
    }
    pass = s.pass;
    const quizKey = `sum-${s.uid}`;
    if (s.testOut) msg = pass ? 'You tested out. The lesson is marked complete and its items are in your review queue.' : 'Not quite 80% yet, so this lesson is not marked complete. Go through it normally; it will be quick.';
    else if (l.kind === 'check') msg = pass ? 'Checkpoint passed. Missed items will come back in your reviews.' : 'Not passed yet (70% needed). Review the items below, then try again in a day or two.';
    else msg = 'Lesson complete. These items will come back for review tomorrow, then at growing intervals.';
    const wrongN = quiz.results.filter(r => !r.retry && r.g < 2).length;
    const talk = (sc.pct >= 0.9 ? 'すばらしい! Excellent work. ' : sc.pct >= 0.7 ? 'よくできました。 Well done. ' : 'おつかれさまでした。 Good effort. ') +
      (wrongN ? `You missed ${wrongN}. Look at those answers below once, out loud. They will come back in your reviews. ` : 'Every answer was right on the first try. ') +
      (sc.pct < 0.7 && !s.testOut ? 'If it felt hard, retake the lesson tomorrow. Repetition is how Japanese sticks.' : 'You can retake this lesson any time.');
    autoNarrate(quizKey);
    const skills = quiz.bySkill();
    const nextL = l.theme === 0 ? (M.nextKana() || M.nextLesson()) : M.nextLesson();
    const otherL = l.theme === 0 ? M.nextLesson() : M.nextKana();
    const t = M.themeById[l.theme];
    return `<div class="summary">
      <div class="sum-score ${sc.pct >= 0.8 ? 'good' : sc.pct >= 0.6 ? 'mid' : 'low'}"><div class="ring-num">${pct(sc.pct)}</div><div class="muted small">${sc.pts} / ${sc.n} on the first try</div></div>
      <p class="sum-msg">${msg}</p>
      ${senseiPanel(quizKey, talk, { cls: 'compact' })}
      <div class="skills">${Object.entries(skills).map(([k, v]) => `<div class="skill"><span>${esc(k)}</span><div class="pbar"><i style="width:${v.pts / v.n * 100}%"></i></div><span class="small">${v.pts}/${v.n}</span></div>`).join('')}</div>
      ${resultsList(quiz)}
      <div class="row gap wrap">
        ${s.testOut && !pass ? `<a class="btn primary" href="#/lesson/${l.id}" data-act="restartLesson" data-arg="${l.id}">Do the full lesson</a>` : ''}
        ${l.kind === 'check' && !pass ? `<button class="btn primary" data-act="restartLesson" data-arg="${l.id}">Try again</button>` : `<button class="btn" data-act="restartLesson" data-arg="${l.id}">↻ Retake this lesson</button>`}
        ${nextL && (pass || !s.testOut) ? `<a class="btn ${pass ? 'primary' : ''}" href="#/lesson/${nextL.id}">Next: ${esc(nextL.title)} →</a>` : ''}
        ${otherL && otherL !== nextL ? `<a class="btn" href="#/lesson/${otherL.id}">${l.theme === 0 ? 'Theme lesson' : 'Kana'}: ${esc(otherL.title)} →</a>` : ''}
        <a class="btn" href="#/theme/${t.id}">Back to theme</a>
        ${M.dueList().length ? `<a class="btn" href="#/review">Reviews (${M.dueList().length})</a>` : ''}
      </div></div>`;
  }
  function resultsList(runner) {
    const rows = runner.results.filter(r => !r.retry);
    if (!rows.length) return '';
    return `<details class="results" ${rows.some(r => r.g < 2) ? 'open' : ''}><summary>Answers (${rows.filter(r => r.g === 2).length}/${rows.length} correct)</summary>
      <ul>${rows.map(r => `<li class="g${r.g}"><span class="mark">${r.g === 2 ? '✓' : r.g === 1 ? '≈' : '✗'}</span>
        <div><div class="small muted">${esc(r.q.label)}</div>${r.g < 2 ? `<div class="small">You wrote: <b>${esc(r.given || '—')}</b></div>` : ''}<div class="res-ans">${r.q.answerHtml}</div></div></li>`).join('')}</ul></details>`;
  }

  // ======================================================================
  // QUIZ RUNNER VIEW
  // ======================================================================
  function runnerView(r) {
    const q = r.q;
    if (!q) return '';
    const total = r.qs.length;
    let input = '';
    if (r.phase === 'ask') {
      if (q.autoSpeak && !q._spoken) { q._spoken = true; app.pendingSpeak = q.autoSpeak; }
      if (q.dlg && !q._spoken) { q._spoken = true; app.pendingDialog = q.dlg; }
      if (q.mode === 'text') input = `<form class="q-form" data-act="submitText" onsubmit="return false">
          <input class="q-input" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${esc(q.placeholder || '')}" lang="${q.grader === 'kana' ? 'ja' : 'en'}" data-grader="${q.grader}">
          ${q.grader === 'kana' ? '<div class="kana-preview jp"></div>' : ''}
          <div class="row gap wrap"><button class="btn primary" type="submit">Check ⏎</button>
          ${q.canChoices ? '<button class="btn" type="button" data-act="showChoices">Show choices</button>' : ''}
          <button class="btn ghost" type="button" data-act="dontKnow">I don't know</button></div></form>`;
      else if (q.mode === 'mcq') input = `<div class="choices">${q.options.map((o, i) => `<button class="choice" data-act="choose" data-arg="${i}"><span class="ck">${i + 1}</span>${o.html}</button>`).join('')}</div>`;
      else if (q.mode === 'order') input = `<div class="order-ans">${q.picked.length ? q.picked.map((ci, j) => `<button class="tile jp" data-act="untile" data-arg="${j}">${K.ruby(q.chunks[ci])}</button>`).join('') : '<span class="muted small">Tap the pieces in order</span>'}</div>
          <div class="order-pool">${q.order.map(ci => q.picked.includes(ci) ? `<span class="tile ghost-tile jp">${K.ruby(q.chunks[ci])}</span>` : `<button class="tile jp" data-act="tile" data-arg="${ci}">${K.ruby(q.chunks[ci])}</button>`).join('')}</div>
          <div class="row gap"><button class="btn primary" data-act="checkOrder" ${q.picked.length === q.chunks.length ? '' : 'disabled'}>Check</button><button class="btn ghost" data-act="dontKnow">I don't know</button></div>`;
    } else {
      const L = r.last, g = L.g;
      const self = false;
      if (!L.cheer) L.cheer = Q.pick(g === 2 ? SD.cheers : SD.comfort);
      input = `<div class="feedback g${g}">
        <div class="fb-h">${g === 2 ? '✓ Correct' : g === 1 ? '≈ Almost' : self ? 'Compare with the model answer' : '✗ Not quite'}</div>
        <div class="sensei-mini">${SE.avatar('mini')}<span>${esc(L.cheer)}</span></div>
        ${L.note ? `<div class="fb-note">${esc(L.note)}</div>` : ''}
        ${g < 2 && L.given ? `<div class="small">You wrote: <b class="jp">${esc(L.given)}</b></div>` : ''}
        <div class="fb-ans">${q.answerHtml}</div>
        ${q.speakAfter ? spk(q.speakAfter) : ''}
        ${`<div class="row gap wrap">${r.canOverride && r.canOverride() ? '<button class="btn ghost" data-act="override" title="Only offered when your answer is close to the expected meaning. Counts as almost, not correct.">I meant the same thing</button>' : ''}
          <button class="btn primary q-next" data-act="nextQ">${r.i + 1 >= total ? 'Finish' : 'Next ⏎'}</button></div>`}
      </div>`;
    }
    return `<div class="quiz">
      <div class="q-progress"><i style="width:${(r.i) / total * 100}%"></i></div>
      <div class="q-meta small muted"><span>${r.i + 1} / ${total}</span>${q.retry ? '<span class="badge st-review">Retry</span>' : ''}${r.opts.timed ? `<span class="timer" data-start="${r.started}"></span>` : ''}</div>
      <div class="q-card"><div class="q-label">${esc(q.label)}</div>${q.promptHtml}</div>
      ${input}</div>`;
  }
  function currentRunner() {
    const s = app.session;
    if (!s) return null;
    if (s.type === 'lesson') return s.steps[s.idx].runner;
    return s.runner;
  }
  function afterRunnerChange() {
    const s = app.session, r = currentRunner();
    if (r && r.done) {
      if (s.type === 'lesson') s.idx++;
      else s.finished = true;
    }
    render();
  }

  // ======================================================================
  // REVIEW
  // ======================================================================
  function viewReview() {
    const due = M.dueList();
    const s = app.session;
    if (!s) {
      const cnt = { v: 0, g: 0, k: 0, kana: 0 }; due.forEach(id => cnt[M.item(id).type]++);
      const needs = due.filter(id => M.status(id) === 'review').length;
      return `<div class="page-h"><h1>Review</h1><p class="muted">Spaced review: items come back just before you'd forget them. Each answer moves an item along: introduced → recalled → retained (correct after a gap of a week or more) → mastered.</p></div>
      <div class="card review-start">
        ${due.length ? `<div class="big-num">${due.length}</div><p>${cnt.kana ? cnt.kana + ' kana · ' : ''}${cnt.v} words · ${cnt.g} grammar points · ${cnt.k} kanji due${needs ? ` · <b>${needs}</b> you recently missed` : ''}</p>
          <button class="btn primary" data-act="startReview">Review ${Math.min(due.length, S.settings.sessionSize)} now</button>
          ${due.length > S.settings.sessionSize ? `<p class="muted small">Reviews come in sets of ${S.settings.sessionSize} (you can change this in Settings).</p>` : ''}`
        : `<div class="big-num ok">✓</div><p>All caught up. ${M.nextDue() < Infinity ? 'The next item is due ' + esc(fmtDate(M.nextDue())) + '.' : ''}</p>
          <div class="row gap wrap"><button class="btn" data-act="startExtra">Practise recent items anyway</button><a class="btn" href="#/practice">Practice hub</a></div>`}
      </div>
      ${upcoming()}`;
    }
    if (s.finished) {
      const sc = s.runner.score();
      const wrong = s.runner.results.filter(r => !r.retry && r.g < 2).map(r => r.q.id).filter(Boolean);
      return `<div class="page-h"><h1>Review done</h1></div><div class="summary">
        <div class="sum-score ${sc.pct >= .8 ? 'good' : sc.pct >= .6 ? 'mid' : 'low'}"><div class="ring-num">${pct(sc.pct)}</div><div class="muted small">${sc.pts}/${sc.n} on the first try</div></div>
        ${resultsList(s.runner)}
        <div class="row gap wrap">${M.dueList().length ? `<button class="btn primary" data-act="startReview">Next set (${M.dueList().length} due)</button>` : ''}
        ${wrong.length ? `<button class="btn" data-act="drillIds" data-arg="${esc(wrong.join(','))}">Retry the ${wrong.length} I missed</button>` : ''}
        <a class="btn" href="#/">Home</a></div></div>`;
    }
    return `<div class="page-h"><h1>${s.extra ? 'Extra practice' : 'Review'}</h1></div>` + runnerView(s.runner);
  }
  function upcoming() {
    const days = Array.from({ length: 14 }, (_, i) => ({ i, n: 0 }));
    const start = new Date(); start.setHours(0, 0, 0, 0);
    Object.values(S.items).forEach(r => { const d = Math.floor((r.due - start) / M.DAY); if (d >= 0 && d < 14) days[d].n++; else if (d < 0) days[0].n++; });
    const max = Math.max(1, ...days.map(d => d.n));
    return `<div class="card"><div class="card-h">Coming up (next 14 days)</div><div class="bars">${days.map(d => `<div class="bar" title="${d.n} items"><i style="height:${d.n / max * 100}%"></i><span>${d.i === 0 ? 'Today' : fmtShort(start.getTime() + d.i * M.DAY).split(' ')[0]}</span></div>`).join('')}</div></div>`;
  }

  // ======================================================================
  // PRACTICE HUB, DRILLS, MOCK
  // ======================================================================
  function viewPractice() {
    const mocks = S.mocks.slice(-5).reverse();
    const pt = app.practiceTheme != null ? app.practiceTheme : '';
    const sfx = pt !== '' ? '/' + pt : '';
    return `<div class="page-h"><h1>Practice</h1><p class="muted">Use these on top of your daily reviews. Drills don't change your review schedule; mock tests are saved so you can track your scores.</p></div>
    <div class="card filters"><label class="row gap">Practise from <select data-act="practiceTheme"><option value="">Everything I've studied</option>${M.themes.map(t => `<option value="${t.id}" ${String(pt) === String(t.id) ? 'selected' : ''}>${t.icon} ${t.no}. ${esc(t.title)}</option>`).join('')}</select></label>
      <span class="muted small">Pick a theme to drill only its words, kanji and sentences.</span></div>
    <section class="grid2">
      <a class="card practice-card" href="#/mock/N4" style="--tc:#3b5bdb"><div class="pc-ic">📝</div><div><div class="pc-t">N4 mock test</div><div class="muted small">JLPT-style: kanji reading, kanji writing, vocabulary, grammar, sentence order ★, reading and listening. Covers N5 and N4.</div></div></a>
      <a class="card practice-card" href="#/listen" style="--tc:#0c8599"><div class="pc-ic">🎧</div><div><div class="pc-t">N4 listening (聴解)</div><div class="muted small">All four JLPT listening parts with real conversations: a man's and a woman's voice, audio-only answers.</div></div></a>
      <a class="card practice-card" href="#/mock/N5" style="--tc:#2f9e44"><div class="pc-ic">🧪</div><div><div class="pc-t">N5 mock test</div><div class="muted small">The same format, using N5 material only. A good check while you work through themes 3–12.</div></div></a>
    </section>
    <section class="grid3">
      ${[['vocab', '語', 'Vocabulary', 'Mixed meaning, reading and recall questions.'],
        ['kanjiset', '字', 'Kanji', 'Meanings with picture-story mnemonics, and words that use them.'],
        ['listening', '🎧', 'Listening', 'Hear a sentence and choose what it means.'],
        ['particles', '🧷', 'Particles', 'Fill-in-the-particle drill from the grammar examples.'],
        ['order', '🧱', 'Sentence builder', 'Put the pieces in order (★ questions).'],
        ['readings', '🈷️', 'Kanji readings', 'Read words you have met that are written in kanji.'],
        ['produce', '✍️', 'English → Japanese', 'Active recall of words you have studied.'],
        ['kana', 'あ', 'Kana', 'Hiragana and katakana with mnemonics.'],
        ['weak', '🎯', 'Weak spots', 'The items you miss most often.']].map(([k, ic, t, d]) => `
        <a class="card practice-card sm" href="#/drill/${k}${k === 'weak' || k === 'kana' ? '' : sfx}"><div class="pc-ic">${ic}</div><div><div class="pc-t">${t}</div><div class="muted small">${d}</div></div></a>`).join('')}
    </section>
    ${mocks.length ? `<div class="card"><div class="card-h">Recent mock tests</div><table class="tbl"><tr><th>Date</th><th>Level</th><th>Score</th><th>By section</th></tr>
      ${mocks.map(m => `<tr><td>${esc(fmtShort(m.t))}</td><td>${m.lv}</td><td><b>${pct(m.pct)}</b></td><td class="small">${Object.entries(m.sec).map(([k, v]) => `${k} ${Math.round(v.pts / v.n * 100)}%`).join(' · ')}</td></tr>`).join('')}</table></div>` : ''}`;
  }
  function studiedVocab() { return M.vocab.filter(v => M.rec(v.id)); }
  function drillQuestions(kind, arg, tid) {
    const scoped = tid != null && tid !== '' && !isNaN(+tid);
    const th = scoped ? +tid : null;
    const pickPool = (all, inTheme, fallback, min) => {
      if (scoped) { const t = all.filter(inTheme); const st = t.filter(x => M.rec(x.id)); return st.length >= min ? st : t; }
      const st = all.filter(x => M.rec(x.id)); return st.length >= min ? st : fallback;
    };
    const pool = pickPool(M.vocab.filter(v => v.lv !== 'CSV'), v => v.theme === th, M.vocab.filter(v => v.theme && v.theme <= 4), 8);
    const gpool = pickPool(M.grammar, g => g.theme === th, M.grammar.filter(g => g.theme <= 5), 4);
    const kpool = pickPool(M.kanji, k => k.theme === th, M.kanji.filter(k => k.theme && k.theme <= 4), 6);
    const kapool = M.kana.filter(k => M.rec(k.id)).length >= 10 ? M.kana.filter(k => M.rec(k.id)) : M.kana.slice(0, 46);
    switch (kind) {
      case 'listening': return Q.shuffle(gpool).concat(Q.shuffle(gpool)).slice(0, 10).map(listenFrom);
      case 'particles': {
        const PART = ['は', 'が', 'を', 'に', 'へ', 'で', 'と', 'も', 'の', 'から', 'まで', 'や', 'か', 'より'];
        const exs = (scoped ? gpool : M.grammar).flatMap(g => g.ex.map((ex, i) => ({ g, i, t: K.surface((ex[0].match(/\[([^\]]*)\]/) || [, ''])[1]) }))).filter(x => PART.includes(x.t));
        return Q.shuffle(exs).slice(0, 12).map(x => Q.grammarFill(x.g, x.i));
      }
      case 'order': return Q.shuffle(gpool).slice(0, 8).map(g => Q.grammarOrder(g));
      case 'readings': return Q.shuffle(pool.filter(v => v.hasKanji)).slice(0, 12).map(Q.vocabReading);
      case 'produce': return Q.shuffle(pool).slice(0, 12).map(Q.vocabProduce);
      case 'vocab': return Q.shuffle(pool).slice(0, 12).map(v => Q.forVocab(v, { mixed: true }));
      case 'kanjiset': return Q.shuffle(kpool).slice(0, 10).map(k => Q.forKanji(k, { mixed: true }));
      case 'kana': return Q.shuffle(kapool).slice(0, 15).map(k => Q.forKana(k, { mixed: true }));
      case 'kanaread': return Q.shuffle(kapool.filter(k => !k.mcqOnly)).slice(0, 15).map(Q.kanaRead);
      case 'listenkana': return Q.shuffle(kapool.filter(k => !k.mcqOnly)).slice(0, 12).map(k => { const q = Q.kanaPick(k); q.kind = 'listen'; q.label = 'Listen and choose the kana'; q.promptHtml = `<button class="btn big-speak" data-act="speak" data-arg="${esc(k.ch)}">🔊 Play again</button>`; q.autoSpeak = k.ch; return q; });
      case 'weak': { const ids = topErrors(15).map(e => e.id); return ids.map(id => Q.forItem(id, { mixed: true })); }
      case 'ids': return arg.split(',').map(id => Q.forItem(id, { mixed: true }));
      case 'grammar': { const g = M.grammarById[arg]; return [...g.ex.map((e, i) => Q.grammarFill(g, i)), Q.grammarOrder(g), Q.translate(g)]; }
      case 'revise': {
        const left = reviseLeft(app.reviseType || 'all');
        const weak = id => { const r = M.rec(id); return (r.lapses || 0) * 2 - (r.r || 0) + Math.random() * 1.5; };
        return Q.shuffle(left.sort((a, b) => weak(b) - weak(a)).slice(0, 15)).map(id => { const it = M.item(id); const make = () => reviseQ(it); const q = make(); if (q) q.again = make; return q; });
      }
      case 'k1': return repeatable(trainPool(M.kanji, th), Q.kanjiSingle);
      case 'konkun': return repeatable(trainPool(M.kanji, th), k => Q.kanjiReadMCQ(k));
      case 'kcomp': return repeatable(trainPool(compounds(), th), Q.forCompound);
      case 'kgap': return repeatable(trainPool(compounds(), th), Q.compoundGap);
      case 'vverb': case 'vadj': case 'vnoun': case 'vexp': return repeatable(trainPool(wordsOfType(kind.slice(1)), th), Q.forWordType);
      case 'kanji': { const k = M.kanjiById[arg]; return [Q.kanjiMeaning(k), Q.kanjiPick(k), ...k.words.slice(0, 4).map(id => Q.vocabReading(M.vocabById[id]))]; }
    }
    return [];
  }
  function listenFrom(g) {
    const ex = Q.pick(g.ex);
    const others = Q.shuffle(M.grammar.flatMap(x => x.ex).filter(e => e !== ex)).slice(0, 3);
    const say = K.surface(ex[0]);
    return { id: null, kind: 'listen', skill: 'listening', mode: 'mcq', label: 'Listen and choose the meaning',
      promptHtml: `<div class="row gap center"><button class="btn big-speak" data-act="speak" data-arg="${esc(say)}">🔊 Play again</button><button class="btn" data-act="speakSlow" data-arg="${esc(say)}">🐢 Slower</button></div>`, autoSpeak: say,
      options: Q.shuffle([{ html: esc(ex[1]), ok: true }, ...others.map(e => ({ html: esc(e[1]) }))]),
      answerHtml: `${Q.exampleHtml(ex)}<div class="ans-mean">${esc(ex[1])}</div>`, speakAfter: say };
  }
  const DRILL_TITLES = { revise: 'Revise everything', k1: 'Single kanji', konkun: 'On and kun readings', kcomp: 'Compound words', kgap: 'Complete the compound', vverb: 'Verbs', vadj: 'Adjectives', vnoun: 'Nouns and other words', vexp: 'Greetings and expressions', vocab: 'Vocabulary drill', kanjiset: 'Kanji drill', kana: 'Kana drill', kanaread: 'Read the kana', listenkana: 'Listen and pick the kana', listening: 'Listening drill', particles: 'Particle drill', order: 'Sentence builder', readings: 'Kanji readings', produce: 'English → Japanese', weak: 'Weak spots', ids: 'Retry missed items', grammar: 'Pattern practice', kanji: 'Kanji practice' };
  function viewDrill(kind, tid) {
    const train = TRAIN_KINDS[kind];
    const th = tid != null ? M.themeById[+tid] : null;
    const back = train ? `#/train/${train}` : th ? `#/theme/${th.id}` : '#/practice';
    if (!app.session) {
      const qs = drillQuestions(kind, app.drillArg || '', tid);
      if (!qs.length) return `<div class="page-h"><h1>${DRILL_TITLES[kind] || 'Drill'}</h1></div><div class="card"><p>Nothing to drill yet. Finish a lesson or two first.</p><a class="btn" href="#/practice">Back</a></div>`;
      app.session = { type: 'drill', runner: new Q.Runner(qs, { srs: false, retry: true, untilSticks: !!TRAIN_KINDS[kind] }) };
    }
    const s = app.session;
    if (s.finished) {
      const sc = s.runner.score();
      if (kind === 'revise' && !s.marked) { const d = reviseState().done; s.runner.qs.forEach(q => { if (q.id) d[q.id] = 1; }); s.marked = true; M.save(); }
      const revLeft = kind === 'revise' ? reviseLeft(app.reviseType || 'all').length : 0;
      return `<div class="page-h"><h1>${DRILL_TITLES[kind]}: done</h1></div>${kind === 'revise' ? `<p>${revLeft ? `${revLeft} items left in this pass.` : 'Pass complete: everything has been revised.'} <a href="#/train/revise">See progress</a></p>` : ''}<div class="summary"><div class="sum-score ${sc.pct >= .8 ? 'good' : sc.pct >= .6 ? 'mid' : 'low'}"><div class="ring-num">${pct(sc.pct)}</div></div>
        ${resultsList(s.runner)}<div class="row gap"><button class="btn primary" data-act="restartDrill">${kind === 'revise' ? (revLeft ? 'Next round' : 'Start next pass') : 'Go again'}</button><a class="btn" href="${back}">${train ? 'Back to training' : th ? 'Back to theme' : 'Practice hub'}</a></div></div>`;
    }
    return `<div class="page-h"><a class="back" href="${back}">← ${train ? 'Training' : th ? `${th.icon} Theme ${th.id}` : 'Practice'}</a><h1>${DRILL_TITLES[kind] || 'Drill'}${th ? ` <span class="muted small">· ${esc(th.title)}</span>` : ''}</h1></div>` + runnerView(s.runner);
  }

  // ---------- training: kanji (single / compound) and vocabulary (by word type) ----------
  const TRAIN_KINDS = { revise: 'revise', k1: 'kanji', konkun: 'kanji', kcomp: 'kanji', kgap: 'kanji', vverb: 'vocab', vadj: 'vocab', vnoun: 'vocab', vexp: 'vocab' };
  const WORD_TYPES = { verb: ['Verbs', '動', 'Meaning, reading and recall for action words (行く, 食べる).'], adj: ['Adjectives', '形', 'い and な adjectives, including which type each one is.'],
    noun: ['Nouns and other words', '名', 'Things, people, places, adverbs and question words.'], exp: ['Greetings and expressions', '挨', 'Set phrases like おはようございます and すみません.'] };
  const compounds = () => M.vocab.filter(v => v.lv !== 'CSV' && v.kanjiCount >= 2);
  const wordsOfType = t => M.vocab.filter(v => v.lv !== 'CSV' && (t === 'adj' ? v.pos === 'i' || v.pos === 'na' : v.pos === t));
  // studied items in scope; if too few, everything in the theme (or themes 1–4 when unscoped)
  // 10 items per round, weakest first; each question knows how to make a fresh one for the same item
  function repeatable(pool, make) {
    const weak = x => { const r = M.rec(x.id); return r ? (r.lapses || 0) * 2 - (r.r || 0) + Math.random() * 2 : Math.random() * 2; };
    return Q.shuffle(pool.slice().sort((a, b) => weak(b) - weak(a)).slice(0, 10)).map(x => { const q = make(x); if (q) q.again = () => make(x); return q; });
  }
  function trainPool(all, th, min = 6) {
    const inScope = th != null ? all.filter(x => x.theme === th) : all;
    const st = inScope.filter(x => M.rec(x.id));
    if (st.length >= min) return st;
    if (th != null) return inScope;
    const early = all.filter(x => x.theme && x.theme <= 4);
    return early.length >= min ? early : all;
  }
  // ---------- kana mnemonic chart ----------
  function viewKanaChart(sc) {
    sc = sc || app.chartScript || 'hira'; app.chartScript = sc;
    const base = window.KANA_SRC[sc].trim().split('\n').map(l => { const [ch, ro, mn, pic] = l.split('|'); return { ch, ro, mn, pic }; });
    const ROWS = ['', 'k', 's', 't', 'n', 'h', 'm', 'y', 'r', 'w', 'N'], COLS = ['a', 'i', 'u', 'e', 'o'];
    const cons = ro => ro === 'n' ? 'N' : ro === 'shi' ? 's' : ro === 'chi' || ro === 'tsu' ? 't' : ro === 'fu' ? 'h' : ro.length > 1 ? ro[0] : '';
    const grid = {}; base.forEach(k => { grid[cons(k.ro) + '|' + (k.ro === 'n' ? 'a' : k.ro.slice(-1))] = k; });
    const cell = k => { const it = M.kana.find(x => x.ch === k.ch); const st = it ? M.STATUS[M.status(it.id)] : null;
      return mnemoCard(k.ch, k.ro.toUpperCase(), k.pic, soundMark(k.mn, k.ro), { cls: 'chart ' + (st ? st.cls : ''), attrs: `data-act="speak" data-arg="${esc(k.ch)}" role="button" title="Tap to hear it"` }); };
    return `<div class="page-h"><h1>Kana chart</h1><p class="muted">Every kana as a picture. The picture is drawn over a faint copy of the character, and the sound is underlined in the story. Tap a card to hear it.</p></div>
    ${libTabs('c')}<div class="tabs"><a href="#/kanachart/hira" class="${sc === 'hira' ? 'on' : ''}">ひらがな Hiragana</a><a href="#/kanachart/kata" class="${sc === 'kata' ? 'on' : ''}">カタカナ Katakana</a></div>
    <div class="mchart">${ROWS.map(r => COLS.map(c => { const k = grid[r + '|' + c]; return k ? cell(k) : '<div class="mc-empty"></div>'; }).join('')).join('')}</div>`;
  }

  // ---------- kanji flashcards: Recognition and Recollection, with spaced repetition ----------
  const FLASH_DECKS = { learnt: 'Kanji I have met in lessons', N5: 'All N5 kanji', N4: 'All N4 kanji', all: 'All kanji' };
  const flashKey = (mode, k) => (mode === 'write' ? 'w:' : 'r:') + k.ch;
  function flashDeck(deck) {
    const order = k => { const l = k.lesson && M.lessonById[k.lesson]; return (k.theme != null && M.themeById[k.theme] ? M.themeById[k.theme].no : 99) * 100 + (l ? M.themeById[l.theme].lessons.indexOf(l) : 0); };
    let ks = M.kanji.slice();
    if (deck === 'learnt') ks = ks.filter(k => M.rec(k.id));
    else if (deck === 'N5' || deck === 'N4') ks = ks.filter(k => k.lv === deck);
    return ks.sort((a, b) => order(a) - order(b));
  }
  function flashCounts() {
    const deck = flashDeck(S.flashDeck || 'learnt'), now = Date.now(), out = {};
    ['recog', 'write'].forEach(m => { let due = 0, fresh = 0; deck.forEach(k => { const r = M.flashRec(flashKey(m, k)); if (!r) fresh++; else if (r.due <= now) due++; }); out[m] = { due, fresh, total: deck.length }; });
    return out;
  }
  function buildFlashQueue(extra) {
    const mode = S.flashMode || 'recog', deck = flashDeck(S.flashDeck || 'learnt'), now = Date.now();
    const due = deck.filter(k => { const r = M.flashRec(flashKey(mode, k)); return r && r.due <= now; });
    const fresh = deck.filter(k => !M.flashRec(flashKey(mode, k))).slice(0, extra ? 10 : 10);
    let q = Q.shuffle(due).concat(fresh);
    if (!q.length && extra === 'any') q = Q.shuffle(deck).slice(0, 10);
    app.flash = { mode, q: q.map(k => k.id), i: 0, revealed: false, drawing: null, done: 0 };
  }
  function flashBack(k, mode) {
    const words = k.words.map(id => M.vocabById[id]).filter(Boolean).sort((a, b) => (M.rec(b.id) ? 1 : 0) - (M.rec(a.id) ? 1 : 0)).slice(0, 3);
    return `<div class="fc-back">
      ${mode === 'write' ? '' : `<div class="fc-mean">${esc(k.meaning)}</div>`}
      <div class="kd-read"><div><span class="lbl">Kun 訓</span><span class="jp">${esc(k.kun || '—')}</span></div><div><span class="lbl">On 音</span><span class="jp">${esc(k.on || '—')}</span></div></div>
      ${kanjiMnemo(k, { cls: 'big' })}
      ${words.length ? `<div class="fc-words">${words.map(v => `<div class="row gap"><span class="jp">${Q.wordRuby(v)}</span><span class="muted small">${esc(v.meaning)}</span>${spk(v.kana)}</div>`).join('')}</div>` : ''}
    </div>`;
  }
  function viewFlash() {
    const mode = S.flashMode || 'recog', deck = S.flashDeck || 'learnt';
    if (!app.flash || app.flash.mode !== mode) buildFlashQueue();
    const f = app.flash, cnt = flashCounts()[mode];
    const head = `<div class="page-h"><a class="back" href="#/train/kanji">← Training</a><h1>Kanji flashcards</h1></div>
      <div class="card filters"><div class="seg"><button class="${mode === 'recog' ? 'on' : ''}" data-act="flashMode" data-arg="recog">👁 Recognition</button><button class="${mode === 'write' ? 'on' : ''}" data-act="flashMode" data-arg="write">✍️ Recollection</button></div>
        <label class="row gap small">Deck <select data-act="flashDeck">${Object.entries(FLASH_DECKS).map(([k, t]) => `<option value="${k}" ${k === deck ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <span class="muted small">${mode === 'recog' ? 'See the kanji → recall meaning, readings and parts.' : 'See the meaning and reading → write the kanji from memory.'} ${cnt.due} due · ${cnt.fresh} new of ${cnt.total}</span></div>`;
    if (f.i >= f.q.length) {
      const next = flashDeck(deck).map(k => M.flashRec(flashKey(mode, k))).filter(Boolean).map(r => r.due).sort((a, b) => a - b)[0];
      return head + `<div class="card center"><div class="big-num ok">${f.done ? '✓' : '—'}</div>
        <p>${f.done ? `Session done: ${f.done} cards.` : cnt.total ? 'Nothing due right now.' : 'No kanji in this deck yet. Finish a lesson that teaches kanji, or pick "All N5 kanji".'}${next ? ` Next card due ${esc(fmtShort(next))}.` : ''}</p>
        <div class="row gap wrap center">${cnt.fresh ? `<button class="btn primary" data-act="flashMore">Learn ${Math.min(10, cnt.fresh)} new cards</button>` : ''}${cnt.total ? `<button class="btn" data-act="flashAny">Practise 10 anyway</button>` : ''}</div>
        <p class="muted small">Cards you mark "Again" come back in 10 minutes; "Good" pushes them to 1 day, then 3, then further each time. This deck is separate from your course reviews.</p></div>`;
    }
    const k = M.kanjiById[f.q[f.i]], key = flashKey(mode, k), isNew = !M.flashRec(key);
    const prog = `<div class="muted small center">Card ${f.i + 1} of ${f.q.length}${isNew ? ' · <b>new</b>' : ''}</div>`;
    let front, back = '';
    if (mode === 'recog') {
      front = `<div class="fc-k jp">${k.ch}</div>${f.revealed ? '' : '<p class="muted small">What does it mean? How is it read? What parts is it made of?</p>'}`;
    } else {
      const hira = s => K.toHira(s || '');
      const pad = f.revealed
        ? `<div class="cmp"><div><div class="muted small">Your writing</div><div class="box">${f.drawing ? `<img src="${f.drawing}" alt="your drawing">` : '<span class="muted small">(nothing drawn)</span>'}</div></div>
           <div><div class="muted small">Answer</div><div class="box ans"><span class="jp">${k.ch}</span></div></div></div>`
        : `<div class="draw-wrap"><canvas class="draw-pad" width="600" height="600"></canvas></div>
           <div class="row gap center"><button class="btn ghost small" data-act="padUndo">↶ Undo</button><button class="btn ghost small" data-act="padClear">Clear</button></div>`;
      front = `<div class="fc-mean big">${esc(k.meaning)}</div><div class="fc-hira jp">${esc(hira(k.kun) || '')}${k.kun && k.on ? '　·　' : ''}${esc(hira(k.on) || '')}</div>${pad}`;
    }
    if (f.revealed) {
      back = flashBack(k, mode) +
        `<p class="muted small center">How well did you know it?</p><div class="grade-row">${[['Again', 0, 'bad'], ['Hard', 1, 'mid'], ['Good', 2, 'good'], ['Easy', 3, 'easy']].map(([t, g, c], j) => `<button class="btn grade ${c}" data-act="flashGrade" data-arg="${g}"><b>${j + 1}. ${t}</b><span>${M.flashPreview(key, g)}</span></button>`).join('')}</div>`;
    } else back = `<div class="row center"><button class="btn primary" data-act="flashReveal">Show answer <span class="muted small">(space)</span></button></div>`;
    return head + `<div class="card flash">${prog}<div class="fc">${front}</div>${back}</div>`;
  }

  // ---------- revise everything: one pass through every item learnt at least once ----------
  const REVISE_TYPES = { all: 'Everything', kana: 'Kana', v: 'Vocabulary', k: 'Kanji', g: 'Grammar' };
  function reviseState() { if (!S.revise) S.revise = { pass: 1, done: {}, t: Date.now() }; return S.revise; }
  function learntIds(type) { return Object.keys(S.items).filter(id => { const it = M.item(id); return it && it.lv !== 'CSV' && (type === 'all' || it.type === type); }); }
  function reviseLeft(type) { const d = reviseState().done; return learntIds(type).filter(id => !d[id]); }
  function reviseQ(it) {
    if (it.type === 'v') return Q.forWordType(it);
    if (it.type === 'k') return Q.kanjiSingle(it);
    if (it.type === 'g') return Q.forGrammar(it, { mixed: true });
    return Q.forKana(it, { mixed: true });
  }
  function reviseBody() {
    const rs = reviseState(), type = app.reviseType || 'all';
    const all = learntIds(type), left = reviseLeft(type), done = all.length - left.length;
    const per = Object.keys(REVISE_TYPES).filter(t => t !== 'all').map(t => { const a = learntIds(t), l = reviseLeft(t); return a.length ? `<span>${REVISE_TYPES[t]} <b>${a.length - l.length}/${a.length}</b></span>` : ''; }).filter(Boolean).join(' · ');
    if (!all.length) return `<div class="card"><p>Nothing learnt yet${type !== 'all' ? ' of this kind' : ''}. Finish a lesson first, then everything from it will appear here.</p></div>`;
    return `<div class="card"><div class="card-h">Revision pass ${rs.pass} <span class="muted small">since ${esc(fmtShort(rs.t))}</span></div>
      <p class="muted small">Goes through every item you have learnt at least once, 15 at a time, the ones you find hardest first. Each item counts as revised once it sticks in a round. When the pass is complete, start the next one.</p>
      <label class="row gap">Revise <select data-act="reviseType">${Object.entries(REVISE_TYPES).map(([k, t]) => `<option value="${k}" ${k === type ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <div class="big-num">${done} / ${all.length}</div><div class="pbar"><i style="width:${all.length ? done / all.length * 100 : 0}%"></i></div>
      <p class="small">${per}</p>
      <div class="row gap wrap">${left.length ? `<a class="btn primary" href="#/drill/revise">${done ? 'Continue' : 'Start'}: next ${Math.min(15, left.length)} items</a>` : `<span><b>Pass complete.</b> Everything has been revised.</span>`}
        <button class="btn" data-act="newRevisePass">${left.length ? 'Start over (new pass)' : 'Start pass ' + (rs.pass + 1)}</button></div></div>`;
  }
  function viewTrain(tab) {
    tab = tab || app.trainTab || 'revise'; app.trainTab = tab;
    const pt = app.practiceTheme != null ? app.practiceTheme : '';
    const th = pt !== '' ? +pt : null, sfx = pt !== '' ? '/' + pt : '';
    const scope = list => th != null ? list.filter(x => x.theme === th) : list;
    const cnt = list => { const l = scope(list); return `${l.filter(x => M.rec(x.id)).length}/${l.length} studied`; };
    const card = (k, ic, t, d, list) => `<a class="card practice-card sm" href="#/drill/${k}${sfx}"><div class="pc-ic jp">${ic}</div><div><div class="pc-t">${t}</div><div class="muted small">${d}</div><div class="muted small"><b>${cnt(list)}</b></div></div></a>`;
    const row = v => `<button class="vrow" data-act="openVocab" data-arg="${esc(v.id)}"><span class="vr-w jp">${Q.wordRuby(v)}</span><span class="vr-m">${esc(v.meaning)}</span>${badge(v.id)}</button>`;
    const browse = (title, list) => { const l = scope(list); const st = l.filter(x => M.rec(x.id)); const show = th != null || !st.length ? l : st;
      return `<details class="card"><summary><b>${title}</b> <span class="muted small">${show.length} ${th != null ? 'in this theme' : st.length ? 'you have studied' : 'words'}</span></summary><div class="vlist">${show.slice(0, 300).map(row).join('')}</div></details>`; };
    let body;
    if (tab === 'revise') body = reviseBody();
    else if (tab === 'kanji') {
      const ks = scope(M.kanji), studiedK = ks.filter(k => M.rec(k.id)), showK = th != null || !studiedK.length ? ks : studiedK;
      const comp = compounds(), cs = scope(comp), stC = cs.filter(v => M.rec(v.id)), showC = th != null || !stC.length ? cs : stC;
      const fd = flashCounts();
      body = `<a class="card practice-card" href="#/flash" style="--tc:#3b5bdb"><div class="pc-ic jp">札</div><div><div class="pc-t">Kanji flashcards (spaced repetition)</div><div class="muted small">Recognition: see the kanji, recall its meaning, readings and parts. Recollection: see the meaning and reading, write the kanji from memory on a drawing pad.</div><div class="small"><b>${fd.recog.due}</b> recognition due · <b>${fd.write.due}</b> recollection due · ${fd.recog.fresh} new</div></div></a>
      <h2>一字 · Single kanji</h2><p class="muted small">One character at a time: see the kanji, choose its English meaning. You don't need to memorise each kanji's readings on their own. The exam tests readings inside words, so you learn them in the compound drills below.</p>
      <section class="grid2">${card('k1', '字', 'Kanji meanings', 'See the kanji, choose the English meaning. Now and then the other way round.', M.kanji)}</section>
      <details class="card"><summary><b>Optional, for later: 音 and 訓 readings</b> <span class="muted small">not needed at this stage</span></summary><p class="small">音 on'yomi is the Chinese reading, usually used in compounds (学生 → ガク). 訓 kun'yomi is the Japanese reading, used when the kanji stands alone or has hiragana after it (学ぶ → まなぶ). Once the meanings feel easy, this drill helps you guess the reading of new words.</p><div class="grid2">${card('konkun', '音', 'On and kun readings', 'Choose the 音読み or 訓読み for each kanji.', M.kanji)}</div></details>
      <details class="card"><summary><b>Kanji list</b> <span class="muted small">${showK.length}</span></summary><div class="kgrid">${showK.map(k => `<a class="kcell ${M.STATUS[M.status(k.id)].cls}" href="#/kanji/${encodeURIComponent(k.ch)}" title="${esc(k.meaning)}"><span class="jp">${k.ch}</span></a>`).join('')}</div></details>
      <h2>熟語 · Compound words</h2><p class="muted small">Words built from two or more kanji. Each part keeps its meaning: 学 study + 生 life = 学生 student. Compounds usually take the 音 readings.</p>
      <section class="grid2">${card('kcomp', '熟', 'Compound words', 'Read it, give its meaning, and pick the right spelling.', comp)}${card('kgap', '□', 'Complete the compound', 'One kanji is missing. Choose the one that completes the word.', comp)}</section>
      <details class="card"><summary><b>Compounds and their parts</b> <span class="muted small">${showC.length}</span></summary><div class="vlist">${showC.slice(0, 300).map(v => `<button class="vrow" data-act="openVocab" data-arg="${esc(v.id)}"><span class="vr-w jp">${Q.wordRuby(v)}</span><span class="vr-m">${esc(v.meaning)}${Q.breakdown(v)}</span>${badge(v.id)}</button>`).join('')}</div></details>`;
    } else {
      body = `<p class="muted small">Words grouped by type, so you can focus on one kind at a time. Verbs and adjectives are the ones that change form, so they are worth extra practice.</p>
      <section class="grid2">${Object.entries(WORD_TYPES).map(([t, [title, ic, d]]) => card('v' + t, ic, title, d, wordsOfType(t))).join('')}</section>
      ${Object.entries(WORD_TYPES).map(([t, [title]]) => browse(title, wordsOfType(t))).join('')}`;
    }
    return `<div class="page-h"><h1>Training</h1><p class="muted">Focused practice by kind of item, 10 items a round, weakest first. Anything you miss comes back a few questions later, and again after you get it right, until it sticks. These drills don't change your review schedule.</p></div>
    <div class="tabs"><a href="#/train/revise" class="${tab === 'revise' ? 'on' : ''}">Revise all</a><a href="#/train/kanji" class="${tab === 'kanji' ? 'on' : ''}">Kanji</a><a href="#/train/vocab" class="${tab === 'vocab' ? 'on' : ''}">Vocabulary</a></div>
    ${tab === 'revise' ? '' : `<div class="card filters"><label class="row gap">Train on <select data-act="practiceTheme"><option value="">Everything I've studied</option>${M.themes.filter(t => t.id).map(t => `<option value="${t.id}" ${String(pt) === String(t.id) ? 'selected' : ''}>${t.icon} ${t.no}. ${esc(t.title)}</option>`).join('')}</select></label>
      <span class="muted small">"Everything I've studied" uses items from your lessons. If you haven't studied any of a kind yet, it uses themes 1–4.</span></div>`}${body}`;
  }

  function buildMock(lv) {
    const vpool = M.vocab.filter(v => v.lv === 'N5' || (lv === 'N4' && v.lv === 'N4'));
    const gpool = M.grammar.filter(g => g.lv === 'N5' || (lv === 'N4' && g.lv === 'N4'));
    const weight = lv === 'N4' ? (arr => Q.shuffle([...Q.shuffle(arr.filter(x => x.lv === 'N4')).slice(0, 40), ...Q.shuffle(arr.filter(x => x.lv === 'N5')).slice(0, 20)])) : Q.shuffle;
    const kv = weight(vpool.filter(v => v.hasKanji));
    const qs = [];
    kv.slice(0, 6).forEach(v => qs.push(Q.mockKanjiReading(v)));
    kv.slice(6, 10).forEach(v => qs.push(Q.mockOrtho(v)));
    weight(vpool).slice(0, 5).forEach(v => qs.push(Q.mockMeaning(v)));
    const gs = weight(gpool);
    gs.slice(0, 8).forEach(g => qs.push(Q.mockGrammar(g)));
    gs.slice(8, 11).forEach(g => qs.push(Q.mockOrder(g)));
    const passages = window.READINGS.filter(p => p.lv === lv || (lv === 'N4' && p.lv === 'N5'));
    Q.shuffle(passages).slice(0, 2).forEach(p => p.qs.forEach((x, i) => qs.push(Q.mockPassage(p, i))));
    if (lv === 'N4') listenSet('mixed').slice(0, 8).forEach(q => qs.push(q));
    else for (let i = 0; i < 5; i++) qs.push(Q.mockListen(lv));
    return qs;
  }
  function viewMock(lv) {
    const s = app.session;
    if (!s) return `<div class="page-h"><a class="back" href="#/practice">← Practice</a><h1>${lv} mock test</h1></div>
      <div class="card"><p>About 35 questions in five sections, laid out like the real exam: <b>Vocabulary</b> (漢字読み, 表記, 語彙), <b>Grammar</b> (文法形式, 並べ替え ★), <b>Reading</b> (読解) and <b>Listening</b> (聴解, read aloud by your browser's Japanese voice).</p>
      <p class="muted small">Exam mode shows no feedback until the end, like the real thing. Practice mode shows the answer after every question. Mock tests don't change your review schedule.</p>
      <div class="row gap wrap"><button class="btn primary" data-act="startMock" data-arg="${lv}|exam">Start (exam mode)</button><button class="btn" data-act="startMock" data-arg="${lv}|practice">Start (practice mode)</button></div>
      <p class="muted small">Tip: turn furigana off (toggle at the top). The real exam only gives furigana on kanji above the level.</p></div>`;
    if (s.finished) {
      const sc = s.runner.score(), sec = s.runner.bySkill('section');
      if (!s.saved) { s.saved = true; S.mocks.push({ t: Date.now(), lv, pct: sc.pct, sec, mode: s.mode }); M.save(); }
      return `<div class="page-h"><h1>${lv} mock result</h1></div><div class="summary">
        <div class="sum-score ${sc.pct >= .8 ? 'good' : sc.pct >= .6 ? 'mid' : 'low'}"><div class="ring-num">${pct(sc.pct)}</div><div class="muted small">${sc.pts}/${sc.n} · ${Math.round((Date.now() - s.runner.started) / 60000)} min</div></div>
        <div class="skills">${Object.entries(sec).map(([k, v]) => `<div class="skill"><span>${esc(k)}</span><div class="pbar"><i style="width:${v.pts / v.n * 100}%"></i></div><span class="small">${v.pts}/${v.n}</span></div>`).join('')}</div>
        <p class="muted small">The real JLPT uses scaled scores with a minimum in each section. As a rough guide, aim for 70% or more in every section before exam day.</p>
        ${resultsList(s.runner)}
        <div class="row gap"><button class="btn primary" data-act="restartMock">New mock test</button><a class="btn" href="#/practice">Practice hub</a></div></div>`;
    }
    const q = s.runner.q;
    return `<div class="page-h"><h1>${lv} mock test <span class="badge st-intro">${esc(q ? q.section : '')}</span></h1></div>` + runnerView(s.runner);
  }

  // ---------- JLPT listening (聴解) ----------
  const NUM = ['いちばん', 'にばん', 'さんばん', 'よんばん'];
  function listenQ(it) {
    const info = window.LISTENING_INFO[it.type];
    const audioOnly = it.type === 'utter' || it.type === 'quick';
    const order = Q.shuffle(it.o.map((_, i) => i));
    const nar = (s, pause) => ({ lang: 'ja', s, voice: 'jf_gongitsune', role: 'N', pause: pause != null ? pause : 700 });
    const say = (who, s) => ({ lang: 'ja', s, voice: who === 'M' ? 'jm_kumo' : 'jf_alpha', male: who === 'M', pause: 450 });
    const segs = [];
    if (it.type === 'task' || it.type === 'point') { segs.push(nar(it.q, 1200)); it.lines.forEach(([w, t]) => segs.push(say(w, t))); segs.push(nar(it.q)); }
    else {
      const speaker = it.type === 'quick' ? (it.line[0] === 'M' ? 'F' : 'M') : 'F';
      if (it.type === 'quick') segs.push(say(it.line[0], it.line[1]));
      else segs.push(nar(it.sitJa + ' 何と言いますか。', 900));
      order.forEach((oi, k) => { segs.push(nar(NUM[k], 250)); segs.push(say(speaker, it.o[oi])); });
    }
    const transcript = (it.lines || (it.line ? [it.line] : [])).map(([w, t]) => `<div class="tl-line"><b>${w === 'M' ? '男' : '女'}</b> <span class="jp">${esc(t)}</span></div>`).join('');
    const optsList = order.map((oi, k) => `<li class="${oi === it.a ? 'ok' : ''}">${k + 1}. <span class="jp">${esc(it.o[oi])}</span>${oi === it.a ? ' ✓' : ''}</li>`).join('');
    return { id: null, kind: 'jlisten', skill: 'listening', section: 'Listening', mode: 'mcq',
      label: `聴解 · ${info.jp} (${info.en})`,
      promptHtml: `${it.sit ? `<div class="q-en">${esc(it.sit)}</div><div class="q-sub jp">${esc(it.sitJa)}</div>` : ''}${it.q ? `<div class="q-jpq jp">${esc(it.q)}</div>` : ''}
        <div class="row gap center"><button class="btn big-speak" data-act="playDialog">🔊 Play</button><button class="btn" data-act="playDialog" data-arg="slow">🐢 Slower</button></div>
        ${audioOnly ? '<p class="muted small center-text">Options are audio only, as in the real test. Listen, then choose 1, 2 or 3.</p>' : ''}`,
      options: order.map((oi, k) => ({ html: audioOnly ? `<b>${k + 1}</b>` : `<span class="jp">${esc(it.o[oi])}</span>`, ok: oi === it.a })),
      answerHtml: `<div class="transcript">${transcript}${audioOnly ? `<ol class="opts-list">${optsList}</ol>` : ''}${it.en ? `<div class="ans-mean">${esc(it.en)}</div>` : ''}</div>`,
      dlg: segs };
  }
  function listenSet(type, n) {
    const L = window.LISTENING;
    if (type && type !== 'mixed') return Q.shuffle(L.filter(x => x.type === type)).slice(0, n || 8).map(listenQ);
    const per = { task: 3, point: 3, utter: 2, quick: 3 };
    return Q.shuffle(Object.entries(per).flatMap(([t, k]) => Q.shuffle(L.filter(x => x.type === t)).slice(0, k))).map(listenQ);
  }
  function viewListen(type) {
    const info = window.LISTENING_INFO;
    if (!type) {
      autoNarrate('listen-intro');
      return `<div class="page-h"><a class="back" href="#/practice">← Practice</a><h1>N4 listening <span class="jp muted">聴解</span></h1></div>
        ${senseiPanel('listen-intro', 'The N4 listening test has four parts. In each, you hear real-speed conversations between a man and a woman, with no text. Practise each part on its own, then try a mixed set. My advice: never decide from the first line. Japanese speakers often change their plans at the end.')}
        <section class="grid2">${Object.entries(info).map(([k, v]) => `<a class="card practice-card" href="#/listen/${k}"><div class="pc-ic jp">${v.jp.slice(0, 2)}</div><div><div class="pc-t">${v.jp} · ${v.en}</div><div class="muted small">${esc(v.tip)}</div><div class="muted small">${window.LISTENING.filter(x => x.type === k).length} questions</div></div></a>`).join('')}
        <a class="card practice-card" href="#/listen/mixed"><div class="pc-ic">🎧</div><div><div class="pc-t">Mixed set</div><div class="muted small">All four parts, like the exam section.</div></div></a></section>`;
    }
    if (!app.session) app.session = { type: 'drill', runner: new Q.Runner(listenSet(type), { srs: false, retry: false }) };
    const s = app.session;
    if (s.finished) {
      const sc = s.runner.score();
      return `<div class="page-h"><h1>Listening: done</h1></div><div class="summary"><div class="sum-score ${sc.pct >= .8 ? 'good' : sc.pct >= .6 ? 'mid' : 'low'}"><div class="ring-num">${pct(sc.pct)}</div></div>
        ${resultsList(s.runner)}<div class="row gap"><button class="btn primary" data-act="restartDrill">Another set</button><a class="btn" href="#/listen">All listening parts</a></div></div>`;
    }
    const t = info[type];
    return `<div class="page-h"><a class="back" href="#/listen">← Listening</a><h1>${t ? `${t.jp} · ${t.en}` : 'Mixed listening'}</h1>${t ? `<p class="muted small">${esc(t.tip)}</p>` : ''}</div>` + runnerView(s.runner);
  }

  // ======================================================================
  // LIBRARY: VOCAB / GRAMMAR / KANJI
  // ======================================================================
  const libTabs = cur => `<div class="tabs"><a href="#/vocab" class="${cur === 'v' ? 'on' : ''}">Vocabulary</a><a href="#/grammar" class="${cur === 'g' ? 'on' : ''}">Grammar</a><a href="#/kanji" class="${cur === 'k' ? 'on' : ''}">Kanji</a><a href="#/kanachart" class="${cur === 'c' ? 'on' : ''}">Kana chart</a></div>`;
  app.vf = { q: '', lv: '', theme: '', status: '', limit: 150 };
  function viewVocab() {
    const f = app.vf;
    const q = f.q.trim().toLowerCase();
    const qk = q ? K.normKana(q) : '';
    let list = M.vocab.filter(v =>
      (!f.lv || v.lv === f.lv) && (!f.theme || String(v.theme) === f.theme) && (!f.status || M.status(v.id) === f.status) &&
      (!q || v.word.includes(f.q.trim()) || K.toHira(v.kana).includes(qk) || v.meaning.toLowerCase().includes(q) || K.toRomaji(v.kana).includes(q.replace(/\s/g, ''))));
    const total = list.length;
    list = list.slice(0, f.limit);
    return `<div class="page-h"><h1>Library</h1>${libTabs('v')}</div>
    <div class="filters card">
      <input class="search" data-act="vfilter" data-key="q" value="${esc(f.q)}" placeholder="Search Japanese, romaji or English…">
      <select data-act="vfilter" data-key="lv"><option value="">All levels</option>${['N5', 'N4', 'CSV'].map(l => `<option ${f.lv === l ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <select data-act="vfilter" data-key="theme"><option value="">All themes</option>${M.themes.filter(t => t.id > 0).map(t => `<option value="${t.id}" ${f.theme == t.id ? 'selected' : ''}>${t.no}. ${esc(t.title)}</option>`).join('')}</select>
      <select data-act="vfilter" data-key="status"><option value="">Any status</option>${Object.entries(M.STATUS).map(([k, s]) => `<option value="${k}" ${f.status === k ? 'selected' : ''}>${s.label}</option>`).join('')}</select>
    </div>
    <p class="muted small">${total} words${S.csv ? ` · your CSV is imported (${S.csv.rows} rows; ${S.csv.matched} matched)` : ' · built-in list. Import your CSV in Settings to check it against this list.'}</p>
    <div class="vlist">${list.map(v => `<button class="vrow" data-act="openVocab" data-arg="${esc(v.id)}">
      <span class="vr-w jp">${Q.wordRuby(v)}</span><span class="vr-r romaji">${esc(K.wordRomaji(K.toHira(v.kana)))}</span>
      <span class="vr-m">${esc(v.meaning)}</span><span class="vr-t">${themeTag(v.theme)}</span>${badge(v.id)}</button>`).join('')}</div>
    ${total > f.limit ? `<div class="row center"><button class="btn" data-act="vmore">Show more (${total - f.limit} left)</button></div>` : ''}`;
  }
  function vocabModal(id) {
    const v = M.vocabById[id];
    if (!v) return;
    const r = M.rec(id), exs = M.examplesFor(v.word);
    const l = v.lesson && M.lessonById[v.lesson];
    const kjs = [...v.word].map(ch => M.kanjiById['k:' + ch]).filter(Boolean);
    openModal(`<div class="vm">
      <div class="vm-top"><div class="vm-word jp">${Q.wordRuby(v)}</div>${spk(v.kana)}</div>
      <div class="romaji">${esc(K.wordRomaji(K.toHira(v.kana)))}</div>
      <div class="vm-mean">${esc(v.meaning)}</div>
      <div class="row gap wrap small">${badge(id)} ${v.theme ? `<span>Theme ${v.theme}${l ? ' · ' + esc(l.title) : ''}</span>` : ''} <span>${v.lv}</span> ${v.csv != null ? `<span>CSV #${v.csv}${v.section ? ' · ' + esc(v.section) : ''}</span>` : ''}</div>
      ${kjs.length ? `<div class="wc-kanji">${kjs.map(k => `<a class="kchip" href="#/kanji/${encodeURIComponent(k.ch)}" data-act="closeModal"><b class="jp">${k.ch}</b> ${esc(k.meaning)}</a>`).join('')}</div>` : ''}
      ${exs.length ? `<div class="vm-ex"><div class="small muted">In example sentences</div>${exs.map(e => `<div class="ex"><div class="ex-row"><div class="jp">${K.ruby(e.ex[0], { plainTarget: true })}</div>${spk(K.surface(e.ex[0]))}</div><div class="small muted">${esc(e.ex[1])}</div></div>`).join('')}</div>` : ''}
      ${r ? `<div class="small muted">Introduced ${esc(fmtShort(r.intro))} · ${r.r} correct · ${r.lapses} missed · next review ${esc(fmtShort(r.due))}</div>` : ''}
      <div class="row gap wrap">${!r ? `<button class="btn primary" data-act="addItem" data-arg="${esc(id)}">Add to my reviews</button>` : ''}
        ${l ? `<a class="btn" href="#/lesson/${l.id}" data-act="closeModal">Open lesson</a>` : ''}</div>
    </div>`);
  }
  function viewGrammarList() {
    const byTheme = {};
    M.grammar.forEach(g => (byTheme[g.theme] = byTheme[g.theme] || []).push(g));
    return `<div class="page-h"><h1>Library</h1>${libTabs('g')}</div>
    ${legend()}
    ${M.themes.filter(t => byTheme[t.id]).map(t => `<section class="gsec"><h3 style="--tc:${t.color}">${t.icon} Theme ${t.no}: ${esc(t.title)} <span class="lv">${t.lv}</span></h3>
      <div class="glist">${byTheme[t.id].map(g => `<a class="card gcard" href="#/grammar/${g.id}"><div class="gc-t jp">${esc(g.t)}</div><div class="muted small">${esc(g.m)}</div>${badge(g.id)}</a>`).join('')}</div></section>`).join('')}`;
  }
  function viewGrammar(id) {
    const g = M.grammarById[id];
    if (!g) return '<p>Not found.</p>';
    const i = M.grammar.indexOf(g), prev = M.grammar[i - 1], next = M.grammar[i + 1];
    return `<a class="back" href="#/grammar">← Grammar</a>${grammarPanel(g, { practice: true })}
      <div class="row between">${prev ? `<a class="btn ghost" href="#/grammar/${prev.id}">← ${esc(prev.t)}</a>` : '<span></span>'}${next ? `<a class="btn ghost" href="#/grammar/${next.id}">${esc(next.t)} →</a>` : ''}</div>`;
  }
  function viewKanjiList() {
    const sec = lv => {
      const ks = M.kanji.filter(k => k.lv === lv);
      const c = M.counts(ks);
      return `<section class="gsec"><h3>${lv} kanji <span class="muted small">${c.recalled + c.retained + c.mastered}/${c.total} recalled</span></h3>${stackBar(c)}
      <div class="kgrid">${ks.map(k => `<a class="kcell ${M.STATUS[M.status(k.id)].cls}" href="#/kanji/${encodeURIComponent(k.ch)}" title="${esc(k.meaning)}"><span class="jp">${k.ch}</span></a>`).join('')}</div></section>`;
    };
    return `<div class="page-h"><h1>Library</h1>${libTabs('k')}</div>${legend()}
      <p class="muted small">Each kanji is taught in the first lesson that uses it, and it's tracked separately from the words. Knowing a word like 学生 doesn't count as knowing the kanji 学.</p>${sec('N5')}${sec('N4')}`;
  }
  function viewKanji(ch) {
    const k = M.kanjiById['k:' + ch];
    if (!k) return '<p>Not found.</p>';
    const words = k.words.map(id => M.vocabById[id]);
    const l = k.lesson && M.lessonById[k.lesson];
    return `<a class="back" href="#/kanji">← Kanji</a>
    <div class="kanji-detail card">
      <div class="kd-big jp">${k.ch}</div>
      <div class="kd-info"><div class="kd-mean">${esc(k.meaning)}</div>${kanjiMnemo(k, { cls: 'big' })}
        <div class="kd-read"><div><span class="lbl">Kun (Japanese)</span><span class="jp">${esc(k.kun || '—')}</span></div><div><span class="lbl">On (Chinese)</span><span class="jp">${esc(k.on || '—')}</span></div></div>
        <div class="row gap wrap small">${badge(k.id)} <span>${k.lv}</span>${l ? `<span>Taught in Theme ${M.themeById[l.theme].no} · ${esc(l.title)}</span>` : ''}</div>
        <div class="row gap"><button class="btn primary" data-act="practiceKanji" data-arg="${esc(k.id)}">Practise</button>${!M.rec(k.id) ? `<button class="btn" data-act="addItem" data-arg="${esc(k.id)}">Add to reviews</button>` : ''}</div>
      </div>
    </div>
    <div class="card"><div class="card-h">Words with ${k.ch}</div>${words.length ? `<div class="vlist">${words.map(v => `<button class="vrow" data-act="openVocab" data-arg="${esc(v.id)}"><span class="vr-w jp">${Q.wordRuby(v)}</span><span class="vr-m">${esc(v.meaning)}</span>${badge(v.id)}</button>`).join('')}</div>` : '<p class="muted">No words with this kanji in the built-in list yet.</p>'}</div>`;
  }

  // ======================================================================
  // PROGRESS
  // ======================================================================
  function viewProgress() {
    const cats = [['Kana', M.kana], ['Vocabulary', M.vocab.filter(v => v.lv !== 'CSV')], ['Grammar', M.grammar], ['Kanji', M.kanji]];
    const errs = topErrors(20);
    return `<div class="page-h"><h1>Progress</h1><p class="muted">These numbers are deliberately cautious. Seeing an item counts as <i>introduced</i>. One correct answer counts as <i>recalled</i>. Only a correct answer after a gap of a week or more counts as <i>retained</i>.</p></div>
    ${legend()}
    <div class="card">${cats.map(([n, list]) => { const c = M.counts(list);
      return `<div class="pcat"><div class="pcat-h"><b>${n}</b><span class="muted small">${c.total} total · ${c.total - c.new} started · ${c.retained + c.mastered} retained</span></div>${stackBar(c, true)}</div>`; }).join('')}</div>
    <div class="card"><div class="card-h">By theme</div><table class="tbl"><tr><th>Theme</th><th>Lessons</th><th>Words recalled</th><th>Grammar recalled</th><th>Checkpoint</th></tr>
      ${M.themes.map(t => { const p = M.themeProgress(t.id), vc = M.counts(t.vocab), gc = M.counts(t.grammar), ck = S.lessons[`t${t.id}-check`];
        const kn = c => c.recalled + c.retained + c.mastered;
        return `<tr><td><a href="#/theme/${t.id}">${t.icon} ${t.no}. ${esc(t.title)}</a></td><td>${p.done}/${p.total}</td><td>${kn(vc)}/${vc.total}</td><td>${kn(gc)}/${gc.total}</td><td>${ck ? (ck.seeded ? 'done earlier' : ck.pass === false ? '✗ ' + pct(ck.score) : '✓ ' + pct(ck.score)) : '—'}</td></tr>`; }).join('')}</table></div>
    <div class="card"><div class="card-h">Error log (most missed)</div>${errs.length ? `<table class="tbl"><tr><th>Item</th><th>Missed</th><th>Last answer</th></tr>${errs.map(e => `<tr><td>${itemLink(e.id)}</td><td>${e.n}</td><td class="small jp">${esc(e.last.given || '—')} → ${esc(e.last.expected)}</td></tr>`).join('')}</table>
      <a class="btn" href="#/drill/weak">Drill these</a>` : '<p class="muted">Nothing yet.</p>'}</div>
    <div class="card"><div class="card-h">Continue with Claude as your tutor</div>
      <p class="small">Export a progress summary and save it into this project folder, then ask Claude (in this folder) things like <i>"Look at my progress and plan this week"</i> or <i>"Explain my weak spots"</i>.</p>
      <div class="row gap wrap"><button class="btn primary" data-act="exportSummary">Export progress summary (.json)</button><button class="btn" data-act="exportBackup">Full backup</button></div></div>`;
  }

  // ======================================================================
  // PLAN: projection to N5 / N4 + consistency calendar
  // ======================================================================
  function studyCalendar(st, months = 4) {
    const now = new Date(), todayK = M.dayKey(Date.now());
    const lvl = x => { if (!x) return 0; const v = (x.n || 0) + (x.lessons || 0) * 15; return v === 0 ? 0 : v < 15 ? 1 : v < 40 ? 2 : v < 80 ? 3 : 4; };
    const out = [];
    for (let i = months - 1; i >= 0; i--) {
      const first = new Date(now.getFullYear(), now.getMonth() - i, 1, 12);
      const dim = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      const pad = (first.getDay() + 6) % 7; // weeks start on Monday
      let active = 0, cells = '';
      for (let p = 0; p < pad; p++) cells += '<i class="cd empty"></i>';
      for (let d = 1; d <= dim; d++) {
        const k = M.dayKey(new Date(first.getFullYear(), first.getMonth(), d, 12).getTime()), x = st.log[k], l = lvl(x);
        if (l) active++;
        const fut = k > todayK;
        const tip = fut ? '' : x ? `${k}: ${x.n || 0} answers, ${x.lessons || 0} lesson${x.lessons === 1 ? '' : 's'}` : `${k}: no study`;
        cells += `<i class="cd l${l} ${k === todayK ? 'today' : ''} ${fut ? 'fut' : ''}" title="${tip}">${d}</i>`;
      }
      out.push(`<div class="cal-m"><div class="cal-h"><b>${first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</b><span class="muted small">${active} day${active === 1 ? '' : 's'}</span></div>
        <div class="cal-g">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(w => `<i class="cw">${w}</i>`).join('')}${cells}</div></div>`);
    }
    return `<div class="cal">${out.join('')}</div>
      <div class="legend cal-leg"><span>Less</span>${[0, 1, 2, 3, 4].map(l => `<i class="cd l${l}"></i>`).join('')}<span>More</span></div>`;
  }
  function viewPlan() {
    const P = M.projection(), sk = M.streaks(), pr = M.profile();
    const d = t => esc(fmtDate(t)), r1 = x => Math.round(x * 10) / 10;
    const n4s = P.sitting.N4, n5s = P.sitting.N5;
    const sameSitting = n5s && n4s && n5s.date === n4s.date;
    const fit = v => v === 0 ? ['ok', 'content done'] : v === Infinity ? ['no', 'too late'] : v <= P.pace ? ['ok', 'comfortable'] : v <= P.pace * 1.5 ? ['mid', 'a stretch'] : v <= 14 ? ['no', 'very hard'] : ['no', 'not realistic'];
    const needCell = (s, lv) => { const v = P.need(s, lv), [c, w] = fit(v); return `<td><span class="fit ${c}">${v === Infinity ? '—' : v === 0 ? '✓' : r1(v) + '/wk'}</span> <span class="muted small">${w}</span></td>`; };
    const lvCard = (lv, s) => {
      const doneN = P.total[lv] - P.left[lv], b = P.best[lv];
      return `<div class="card plan-lv">
        <div class="card-h"><span class="ic">${lv === 'N5' ? '🌱' : '🌳'}</span> JLPT ${lv} <span class="muted small right">${doneN}/${P.total[lv]} lessons</span></div>
        <div class="pbar"><i style="width:${doneN / P.total[lv] * 100}%"></i></div>
        <dl class="plan-dl">
          <dt>Lessons finished</dt><dd>${P.left[lv] ? d(P.finish[lv]) : '✓ done'}</dd>
          <dt>Exam-ready</dt><dd>${d(P.ready[lv])} <span class="muted small">after ${M.BUFFER[lv] / 7} weeks of review and mock tests</span></dd>
          <dt>Best mock test</dt><dd>${b == null ? `<a href="#/mock/${lv}">not taken yet</a>` : pct(b) + (b >= 0.6 ? ' ✓' : ' <span class="muted small">(aim for 60%+)</span>')}</dd>
        </dl>
        <div class="plan-sit">${s ? `<div class="muted small">Most practical sitting</div><div class="plan-big">${esc(s.label)}</div><div class="small">Exam ${d(s.date)} · apply by about ${esc(fmtShort(s.reg))}</div>`
          : '<div class="muted">No sitting in the next three years at this pace. Raise your weekly lessons.</div>'}</div></div>`;
    };
    let advice;
    if (!n4s) advice = `At ${r1(P.pace)} lessons a week the finish line is too far away to plan. Try for at least 3 lessons a week.`;
    else if (sameSitting || !n5s) advice = `At ${r1(P.pace)} lessons a week, you'll be ready for N4 by ${esc(n4s.label)}. You can only take one level per sitting, so I suggest you skip N5 and take N4 directly. N4 includes everything from N5.`;
    else advice = `At ${r1(P.pace)} lessons a week, take N5 in ${esc(n5s.label)} for practice and confidence, then N4 in ${esc(n4s.label)}. If you would rather take one exam, go straight to N4 in ${esc(n4s.label)}.`;
    advice += sk.current >= 3 ? ` You have studied ${sk.current} days in a row. Keep it going.` : ` Short study every day matters more than long weekend sessions.`;
    const others = M.PROFILES.map(p => {
      let st = p.id === M.profileId() ? S : null;
      if (!st) try { st = JSON.parse(localStorage.getItem('jlpt-study-v2-' + p.id)); } catch (e) { st = null; }
      if (!st || !st.lessons) return `<tr><td><span class="pav" style="--pc:${p.color}">${esc(p.name[0])}</span> ${esc(p.name)}</td><td colspan="4" class="muted">Not started</td></tr>`;
      st.log = st.log || {}; st.settings = st.settings || {};
      const q = M.projection(st), k = M.streaks(st);
      return `<tr><td><span class="pav" style="--pc:${p.color}">${esc(p.name[0])}</span> ${esc(p.name)}</td><td>${q.total.N5 + q.total.N4 - q.left.N5 - q.left.N4}/${q.total.N5 + q.total.N4}</td><td>${r1(q.pace)}/wk</td><td>🔥 ${k.current} <span class="muted small">(best ${k.longest})</span></td><td>${q.sitting.N4 ? esc(q.sitting.N4.label) : '—'}</td></tr>`;
    }).join('');
    const examIsN4 = n4s && S.settings.examDate === M.dayKey(n4s.date);
    return `<div class="page-h"><h1>Exam plan</h1><p class="muted">When you can realistically take N5 and N4, based on how fast ${esc(pr ? pr.name : 'you')} ${pr ? 'is' : 'are'} actually going. The JLPT is held on the first Sunday of July and December.</p></div>

    <section class="card">
      <div class="card-h"><span class="ic">🔥</span> Consistency</div>
      <div class="pace-row">
        <div><div class="pace-num">${sk.current}${sk.today ? '' : sk.current ? ' <span class="small muted">→ study today to keep it</span>' : ''}</div><div class="muted">day streak</div></div>
        <div><div class="pace-num">${sk.longest}</div><div class="muted">longest streak</div></div>
        <div><div class="pace-num">${P.studyDays}/21</div><div class="muted">days studied, last 3 weeks</div></div>
        <div><div class="pace-num">${sk.days}</div><div class="muted">study days in total</div></div>
      </div>
      ${studyCalendar(S)}
    </section>

    <section class="card">
      <div class="card-h"><span class="ic">⚙️</span> Your pace</div>
      <div class="seg-ctl">
        <button class="btn sm ${P.mode === 'recent' ? 'primary' : ''}" data-act="paceMode" data-arg="recent" ${P.recent > 0 ? '' : 'disabled'}>Recent pace · ${r1(P.recent)}/wk</button>
        <button class="btn sm ${P.mode !== 'recent' ? 'primary' : ''}" data-act="paceMode" data-arg="plan">My plan</button>
      </div>
      <label class="plan-slider ${P.mode === 'recent' ? 'dim' : ''}">Planned lessons a week: <b id="ppw">${P.plan}</b>
        <input type="range" min="1" max="21" step="1" value="${P.plan}" data-act="planPace"></label>
      <p class="muted small">${P.recentN ? `You finished ${P.recentN} new lesson${P.recentN === 1 ? '' : 's'} in the last 3 weeks.` : 'No lessons finished yet, so the projection uses your plan.'} A lesson plus its reviews takes about 20–30 minutes, so ${P.plan} a week is about ${Math.round(P.plan * 25 / 7)} minutes a day. Retakes don't count as new lessons.</p>
    </section>

    ${senseiPanel('plan-advice', advice)}

    <section class="grid2">${lvCard('N5', n5s)}${lvCard('N4', n4s)}</section>
    ${n4s ? `<div class="row gap wrap">${examIsN4 ? `<span class="muted small">✓ Your home-page countdown is set to ${esc(n4s.label)}.</span>` : `<button class="btn" data-act="useSitting" data-arg="${M.dayKey(n4s.date)}">Count down to ${esc(n4s.label)} on the home page</button>`}</div>` : ''}

    <section class="card">
      <div class="card-h"><span class="ic">📅</span> What each sitting would take</div>
      <table class="tbl"><tr><th>Sitting</th><th>Apply by (approx.)</th><th>N5 lessons / week</th><th>N4 lessons / week</th></tr>
        ${P.sittings.map(s => `<tr class="${s.reg < P.now ? 'muted' : ''}"><td><b>${esc(s.label)}</b><div class="small muted">${esc(fmtDate(s.date))}</div></td><td>${s.reg < P.now ? 'closed' : esc(fmtShort(s.reg))}</td>${s.reg < P.now ? '<td colspan="2" class="muted small">Registration has closed</td>' : needCell(s, 'N5') + needCell(s, 'N4')}</tr>`).join('')}</table>
      <p class="muted small">"Lessons / week" is what you'd need from today to finish the course, leaving ${M.BUFFER.N5 / 7} weeks (N5) or ${M.BUFFER.N4 / 7} weeks (N4) for review and mock tests before the exam. It's compared with your current pace of ${r1(P.pace)} a week. Registration dates are estimates, so check your local test centre. Some cities hold only one sitting a year.</p>
    </section>

    <section class="card"><div class="card-h"><span class="ic">👥</span> Both profiles</div>
      <table class="tbl"><tr><th>Profile</th><th>Lessons</th><th>Pace</th><th>Streak</th><th>N4 sitting</th></tr>${others}</table></section>`;
  }

  // ======================================================================
  // SETTINGS + CSV IMPORT
  // ======================================================================
  function viewSettings() {
    const st = S.settings, csv = S.csv;
    return `<div class="page-h"><h1>Settings</h1></div>
    <div class="card form">
      <label class="tog"><input type="checkbox" data-act="setting" data-key="romaji" ${st.romaji ? 'checked' : ''}> Show romaji</label>
      <label class="tog"><input type="checkbox" data-act="setting" data-key="furigana" ${st.furigana ? 'checked' : ''}> Show furigana (readings above kanji)</label>
      <label>Exam date <input type="date" data-act="setting" data-key="examDate" value="${esc(st.examDate)}"></label>
      <label>Reviews per set <input type="number" min="5" max="100" data-act="setting" data-key="sessionSize" value="${st.sessionSize}"></label>
    </div>
    <div class="card form"><div class="card-h">🔊 Voices</div>
      <label>Voice engine <select data-act="setting" data-key="engine"><option value="kokoro" ${st.engine !== 'browser' ? 'selected' : ''}>Kokoro neural voices (jf_alpha + af_heart)</option><option value="browser" ${st.engine === 'browser' ? 'selected' : ''}>This device's built-in voices</option></select>
        <button class="btn sm" data-act="speak" data-arg="はじめまして。田中です。どうぞよろしくお願いします。">Test</button> <button class="btn sm" data-act="testSensei">Test Sensei</button></label>
      <p class="small">${st.engine === 'browser' ? 'Using built-in voices.' : V.kokoro ? '✅ Kokoro voice server is running. New phrases take a second the first time, then they are saved and play instantly.' : V.kokoro === null ? 'Checking for the Kokoro voice server…' : '⚠️ Kokoro voice server is not running. Clips made earlier still play; anything else uses the built-in voices below. Start it with <code>tts/.venv/bin/python tts/server.py</code>.'}</p>
      <p class="muted small">The settings below are the fallback voices, used when Kokoro isn't available.</p>
      <label>Japanese voice <select data-act="setting" data-key="jaVoice"><option value="">Best available${V.jaList[0] ? ' (' + esc(V.jaList[0].name) + ')' : ''}</option>${V.jaList.map(v => `<option ${st.jaVoice === v.name ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select>
</label>
      <label>Japanese speed <input type="range" min="0.6" max="1.2" step="0.05" data-act="setting" data-key="rate" value="${st.rate}"></label>
      <label>Sensei's English voice <select data-act="setting" data-key="enVoice"><option value="">Best available${V.enList[0] ? ' (' + esc(V.enList[0].name) + ')' : ''}</option>${V.enList.slice(0, 40).map(v => `<option ${st.enVoice === v.name ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select>
</label>
      <label>Sensei's speed <input type="range" min="0.7" max="1.3" step="0.05" data-act="setting" data-key="senseiRate" value="${st.senseiRate || 1}"></label>
      <label class="tog"><input type="checkbox" data-act="setting" data-key="senseiAuto" ${st.senseiAuto ? 'checked' : ''}> Sensei speaks automatically at each lesson step</label>
      <div class="note small"><b>For a more human voice:</b> the app uses the voices installed on this device, and the default ones sound robotic. ${/Mac/.test(navigator.platform) ? 'On this Mac, open <b>System Settings → Accessibility → Spoken Content → System voice → Manage Voices</b>, then download <b>Japanese → Kyoko (Premium)</b> or <b>O-ren (Premium)</b>, and an English <b>(Premium)</b> voice such as Ava. Then reload this page and pick them above.' : 'Install a "Natural" or "Premium" Japanese voice in your system speech settings, then reload and pick it above.'} In Chrome, <b>Google 日本語</b> is also fairly natural.</div>
      ${V.jaList.length ? '' : '<p class="warn small">No Japanese voice detected on this device.</p>'}
    </div>
    <div class="card"><div class="card-h">Your vocabulary CSV</div>
      <p class="small">Import <code>jlpt-n5-complete-vocabulary.csv</code> (columns: index, kanji, furigana, romaji, meaning, section). Every row is kept as it is and checked against the built-in list. Rows that match get their CSV index; rows that don't are added to the library as "CSV" words; duplicates and likely errors are flagged, never silently changed.</p>
      <input type="file" accept=".csv,text/csv" data-act="csvFile">
      ${csv ? csvReport(csv) : ''}
    </div>
    <div class="card"><div class="card-h">Backup</div>
      <p class="small">Progress is saved in this browser only${M.saveOk === false ? ' <b class="warn">(saving is currently failing. Export a backup!)</b>' : ''}. Export a backup now and then, especially before clearing browser data or switching computers.</p>
      <div class="row gap wrap"><button class="btn primary" data-act="exportAll">Export both profiles</button><button class="btn" data-act="exportBackup">Export this profile</button><label class="btn">Import backup<input type="file" accept=".json" data-act="importBackup" hidden></label></div>
      <p class="muted small">Moving to another laptop? Export both profiles here, then use Import backup on the new laptop. It restores Hari and Akhila in one step.</p>
    </div>
    <div class="card"><div class="card-h">Profile</div><p class="small">Studying as <b>${esc((M.profile() || {}).name || '')}</b>. Each profile has its own progress and settings in this browser.</p><a class="btn" href="#/profiles">Switch profile</a></div>
    <div class="card danger"><div class="card-h">Reset</div><p class="small">Start ${esc((M.profile() || {}).name || 'this profile')}'s progress over from the very beginning. The other profile is not touched.</p><button class="btn" data-act="reset">Reset this profile</button></div>`;
  }
  function csvReport(csv) {
    return `<div class="csv-rep"><p><b>${esc(csv.name)}</b> · imported ${esc(fmtShort(csv.t))} · ${csv.rows} rows · <b>${csv.matched}</b> matched the built-in list · <b>${csv.extra.length}</b> added as CSV-only words</p>
      ${csv.flags.length ? `<details open><summary>${csv.flags.length} flagged rows (not changed)</summary><table class="tbl small"><tr><th>#</th><th>Row</th><th>Flag</th></tr>${csv.flags.map(f => `<tr><td>${f.index}</td><td class="jp">${esc(f.kanji || '')} ${esc(f.furigana || '')} · ${esc(f.meaning || '')}</td><td>${esc(f.flag)}</td></tr>`).join('')}</table></details>` : ''}
      <p class="muted small">Built-in words not in your CSV: ${csv.missing}. These are labelled "built-in" and treated as supplemental.</p></div>`;
  }
  function parseCSV(text) {
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true; else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => r.some(x => x.trim()));
  }
  function importCSV(name, text) {
    const rows = parseCSV(text.replace(/^﻿/, ''));
    const head = rows[0].map(h => h.trim().toLowerCase());
    const col = n => head.indexOf(n);
    const hasHead = col('furigana') >= 0 || col('kanji') >= 0 || col('meaning') >= 0;
    const ci = hasHead ? { index: col('index'), kanji: col('kanji'), furigana: col('furigana'), romaji: col('romaji'), meaning: col('meaning'), section: col('section') } : { index: 0, kanji: 1, furigana: 2, romaji: 3, meaning: 4, section: 5 };
    const data = (hasHead ? rows.slice(1) : rows).map((r, i) => {
      const g = k => ci[k] >= 0 ? (r[ci[k]] || '').trim() : '';
      return { index: g('index') || String(i), kanji: g('kanji'), furigana: g('furigana'), romaji: g('romaji'), meaning: g('meaning'), section: g('section') };
    });
    const byWord = {}, byKana = {};
    M.vocab.filter(v => !v.csv && v.lv !== 'CSV').forEach(v => { const w = v.word.replace(/^〜/, ''); (byWord[w] = byWord[w] || []).push(v); (byKana[K.toHira(v.kana)] = byKana[K.toHira(v.kana)] || []).push(v); });
    const flags = [], extra = [], matchedIds = new Set(), seen = {};
    let matched = 0;
    data.forEach(r => {
      const w = r.kanji.replace(/^[〜~]/, ''), kana = K.toHira(r.furigana.replace(/^[〜~]/, ''));
      const key = w + '|' + kana;
      if (seen[key] != null) flags.push({ ...r, flag: `Duplicate of row ${seen[key]}` }); else seen[key] = r.index;
      // known source issues (flag only)
      if (/見せる/.test(r.kanji) && /look|watch/i.test(r.meaning)) flags.push({ ...r, flag: 'Meaning looks wrong: 見せる means "to show"' });
      if (/皆さん/.test(r.kanji) && /minsan/i.test(r.romaji)) flags.push({ ...r, flag: 'Romaji looks wrong: should be "minasan"' });
      if (/とても/.test(r.kanji + r.furigana) && /quiet/i.test(r.meaning)) flags.push({ ...r, flag: 'Meaning looks wrong: とても means "very"' });
      if (r.romaji && kana && K.toRomaji(kana).replace(/[^a-z]/g, '') !== r.romaji.toLowerCase().replace(/[^a-z]/g, '') && !/[āīūēō]/.test(r.romaji)) {
        const a = K.toRomaji(kana).replace(/[^a-z]/g, ''), b = r.romaji.toLowerCase().replace(/[^a-z]/g, '');
        if (a.replace(/(ou|oo)/g, 'o').replace(/uu/g, 'u') !== b.replace(/(ou|oo)/g, 'o').replace(/uu/g, 'u')) flags.push({ ...r, flag: `Romaji "${r.romaji}" doesn't match furigana (${a})` });
      }
      let cand = (w && byWord[w]) || null;
      if (cand && kana && cand.length > 1) cand = cand.filter(v => K.toHira(v.kana) === kana);
      if ((!cand || !cand.length) && kana && (!w || w === r.furigana)) cand = byKana[kana];
      if (cand && cand.length) {
        const v = cand.find(x => !matchedIds.has(x.id)) || cand[0];
        if (matchedIds.has(v.id)) flags.push({ ...r, flag: `Matches the same word as an earlier row (${v.word})` });
        matchedIds.add(v.id); v.csv = r.index; v.section = r.section; matched++;
        if (cand.length > 1 && !kana) flags.push({ ...r, flag: 'Ambiguous: several built-in words share this spelling' });
      } else extra.push(r);
    });
    const missing = M.vocab.filter(v => v.lv !== 'CSV' && !matchedIds.has(v.id)).length;
    S.csv = { name, t: Date.now(), rows: data.length, matched, extra, flags, missing, map: [...matchedIds].map(id => [id, M.vocabById[id].csv]) };
    extra.forEach(r => { const id = 'csv:' + r.index; if (!M.vocabById[id]) { const v = { id, type: 'v', word: r.kanji || r.furigana, kana: r.furigana || r.kanji, meaning: r.meaning, theme: 0, lv: 'CSV', csv: r.index, section: r.section }; v.disp = v.word; v.hasKanji = K.hasKanji(v.word); M.vocab.push(v); M.vocabById[id] = v; } });
    M.save();
    toast(`Imported ${data.length} rows: ${matched} matched, ${extra.length} added, ${flags.length} flagged`);
    render();
  }
  function restoreCsvMap() { if (S.csv && S.csv.map) S.csv.map.forEach(([id, idx]) => { if (M.vocabById[id]) M.vocabById[id].csv = idx; }); }

  function download(name, obj) {
    const blob = new Blob([JSON.stringify(obj, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function progressSummary() {
    const cat = list => { const c = M.counts(list); delete c.total; return c; };
    return {
      exported: new Date().toISOString(), examDate: S.settings.examDate, daysToExam: M.daysToExam(),
      currentTheme: M.currentTheme(), nextLesson: M.nextLesson() && M.nextLesson().id, pace: M.pace(),
      totals: { vocab: cat(M.vocab), grammar: cat(M.grammar), kanji: cat(M.kanji) },
      lessons: Object.fromEntries(Object.entries(S.lessons).map(([k, v]) => [k, { done: new Date(v.done).toISOString().slice(0, 10), score: v.score, testOut: !!v.testOut, pass: v.pass, seeded: !!v.seeded }])),
      weakSpots: topErrors(25).map(e => { const it = M.item(e.id); return { item: it.word || it.t || it.ch, meaning: it.meaning || it.m, missed: e.n, lastAnswer: e.last.given, expected: e.last.expected }; }),
      needsReview: Object.keys(S.items).filter(id => M.status(id) === 'review' && M.item(id)).map(id => { const it = M.item(id); return it.word || it.t || it.ch; }),
      mocks: S.mocks.map(m => ({ date: new Date(m.t).toISOString().slice(0, 10), level: m.lv, pct: Math.round(m.pct * 100), sections: Object.fromEntries(Object.entries(m.sec).map(([k, v]) => [k, Math.round(v.pts / v.n * 100)])) })),
      recentDays: Object.entries(S.log).slice(-30)
    };
  }

  // ---------- modal ----------
  function openModal(html) {
    closeModal();
    const m = document.createElement('div'); m.className = 'modal-wrap'; m.innerHTML = `<div class="modal card"><button class="icon-btn modal-x" data-act="closeModal">✕</button>${html}</div>`;
    m.addEventListener('click', e => { if (e.target === m) closeModal(); });
    document.body.appendChild(m);
  }
  function closeModal() { document.querySelectorAll('.modal-wrap').forEach(m => m.remove()); }

  // ======================================================================
  // ACTIONS
  // ======================================================================
  const A = {
    flashMode: m => { S.flashMode = m; M.save(); app.flash = null; render(); },
    flashReveal: () => { const c = main.querySelector('canvas.draw-pad'); if (c) app.flash.drawing = c._strokes && c._strokes.length ? c.toDataURL() : null; app.flash.revealed = true; render(); },
    flashGrade: g => { const f = app.flash, k = M.kanjiById[f.q[f.i]]; M.flashGrade(flashKey(f.mode, k), +g); if (+g === 0) f.q.splice(Math.min(f.q.length, f.i + 4), 0, k.id); f.i++; f.done++; f.revealed = false; f.drawing = null; render(); },
    flashMore: () => { buildFlashQueue(true); render(); },
    flashAny: () => { buildFlashQueue('any'); render(); },
    padClear: () => { const c = main.querySelector('canvas.draw-pad'); if (c) { c._strokes = []; padRedraw(c); } },
    padUndo: () => { const c = main.querySelector('canvas.draw-pad'); if (c && c._strokes) { c._strokes.pop(); padRedraw(c); } },
    newRevisePass: () => { const rs = reviseState(); S.revise = { pass: rs.pass + 1, done: {}, t: Date.now() }; M.save(); render(); },
    speak: a => speak(a),
    print: () => window.print(),
    jump: a => { const el = document.getElementById(a); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
    speakSlow: a => { clearTalking(); V.ja(a, { rate: Math.max(0.55, (S.settings.rate || 0.9) - 0.25) }); },
    narrate: k => narrate(k),
    playDialog: a => { const q = currentRunner() && currentRunner().q; if (!q || !q.dlg) return; clearTalking(); V.queue(a === 'slow' ? q.dlg.map(x => ({ ...x, rate: 0.72 })) : q.dlg); },
    hush: () => { V.stop(); clearTalking(); },
    testSensei: () => { app.scripts.test = V.split('Hello! I am Hoshi-sensei. こんにちは。 Let us study together.'); narrate('test'); },
    pickProfile: id => { V.stop(); M.setProfile(id); location.hash = '#/'; location.reload(); },
    stepNext: () => { V.stop(); clearTalking(); const s = app.session; s.idx++; s.max = Math.max(s.max || 0, s.idx); s.tok = s.tok || Math.random().toString(36).slice(2);
      history.pushState({ lstep: s.idx, tok: s.tok }, '', location.href); window.scrollTo(0, 0); render(); },
    stepPrev: () => { const s = app.session; if (history.state && history.state.tok === s.tok && history.state.lstep > 0) history.back(); else gotoStep(prevStep(s, s.idx - 1)); },
    restartLesson: (id, el, e) => { e && e.preventDefault(); go('#/lesson/' + id); },
    choose: i => {
      const r = currentRunner(); const q = r.q; const o = q.options[+i];
      const g = o.ok ? 2 : 0;
      r.answer(g, o.ok ? '' : o.html.replace(/<[^>]+>/g, ''));
      if (r.opts.noFeedback) { r.next(); afterRunnerChange(); return; }
      if (q.speakAfter && g) app.pendingSpeak = q.speakAfter;
      render();
    },
    submitText: () => {
      const r = currentRunner(), q = r.q, inp = main.querySelector('.q-input');
      const val = inp.value.trim();
      if (!val) { inp.focus(); return; }
      const res = q.grader === 'meaning' ? K.gradeMeaning(val, q.meaning) : q.grader === 'exact' ? K.gradeExact(val, q.expected) : q.fuzzy ? K.gradeSentence(val, q.expected) : K.gradeKana(val, q.expected);
      r.answer(res.g, val, res.note);
      if (r.opts.noFeedback) { r.next(); afterRunnerChange(); return; }
      if (q.speakAfter && res.g > 0) app.pendingSpeak = q.speakAfter;
      render();
    },
    dontKnow: () => { const r = currentRunner(); r.answer(0, ''); if (r.opts.noFeedback) { r.next(); afterRunnerChange(); return; } render(); },
    showChoices: () => { const r = currentRunner(); Q.toChoices(r.q); render(); },
    tile: ci => { const q = currentRunner().q; q.picked.push(+ci); render(); },
    untile: j => { const q = currentRunner().q; q.picked.splice(+j, 1); render(); },
    checkOrder: () => {
      const r = currentRunner(), q = r.q;
      const join = q.picked.map(ci => K.surface(q.chunks[ci])).join('');
      const ok = join === q.correctJoin;
      r.answer(ok ? 2 : 0, q.picked.map(ci => K.surface(q.chunks[ci])).join(' / '));
      if (r.opts.noFeedback) { r.next(); afterRunnerChange(); return; }
      if (ok) app.pendingSpeak = q.speakAfter;
      render();
    },
    selfGrade: g => {
      const r = currentRunner(); g = +g;
      const res = r.results[r.results.length - 1];
      if (g > 0) { res.g = g; r.last.g = g; if (r.opts.srs && res.q.id) M.grade(res.q.id, g); if (S.errors[0] && S.errors[0].id === res.q.id) S.errors.shift(); }
      r.last.selfDone = true; M.save(); render();
    },
    override: () => { currentRunner().override(); render(); },
    nextQ: () => { const r = currentRunner(); r.next(); afterRunnerChange(); },
    startReview: () => {
      const ids = M.dueList().slice(0, S.settings.sessionSize);
      app.session = { type: 'review', runner: new Q.Runner(Q.shuffle(ids).map(id => Q.forItem(id)), { retry: true }) };
      render();
    },
    startExtra: () => {
      const ids = Q.shuffle(Object.keys(S.items).filter(id => M.item(id))).sort((a, b) => S.items[a].due - S.items[b].due).slice(0, 12);
      if (!ids.length) { toast('Do a lesson first'); return; }
      app.session = { type: 'review', extra: true, runner: new Q.Runner(ids.map(id => Q.forItem(id, { mixed: true })), { srs: false }) };
      render();
    },
    drillIds: ids => { app.drillArg = ids; go('#/drill/ids'); },
    restartDrill: () => { if (app.session && app.session.marked && !reviseLeft(app.reviseType || 'all').length) { const rs = reviseState(); S.revise = { pass: rs.pass + 1, done: {}, t: Date.now() }; M.save(); } app.session = null; render(); },
    practiceGrammar: id => { app.drillArg = id; go('#/drill/grammar'); },
    practiceKanji: id => { app.drillArg = id; go('#/drill/kanji'); },
    startMock: arg => { const [lv, mode] = arg.split('|'); app.session = { type: 'mock', mode, runner: new Q.Runner(buildMock(lv), { srs: false, retry: false, noFeedback: mode === 'exam', timed: true }) }; render(); },
    restartMock: () => { app.session = null; render(); },
    openVocab: (id, el, e) => { e && e.preventDefault(); vocabModal(id); },
    closeModal: () => closeModal(),
    addItem: id => { M.introduce(id); M.S.items[id].due = Date.now(); M.save(); toast('Added. It will appear in your next review.'); closeModal(); render(); },
    vmore: () => { app.vf.limit += 200; render(); },
    exportBackup: () => download(`jlpt-study-backup-${(M.profileId() || 'guest')}-${M.dayKey(Date.now())}.json`, S),
    exportAll: () => {
      M.save();
      const profiles = {};
      M.PROFILES.forEach(p => { try { const st = JSON.parse(localStorage.getItem('jlpt-study-v2-' + p.id) || 'null'); if (st) profiles[p.id] = st; } catch (e) { } });
      download(`jlpt-study-all-profiles-${M.dayKey(Date.now())}.json`, { kind: 'jlpt-all-profiles', v: 1, exported: new Date().toISOString(), profiles });
    },
    exportSummary: () => download(`progress-summary-${M.dayKey(Date.now())}.json`, progressSummary()),
    paceMode: a => { S.settings.paceMode = a; M.save(); render(); },
    useSitting: a => { S.settings.examDate = a; M.save(); toast('Home countdown updated'); render(); },
    reset: () => { if (confirm(`Reset ALL of ${(M.profile() || {}).name || 'this profile'}'s progress? This cannot be undone. (Export a backup first if unsure.)`)) { M.reset(); S = M.S; toast('Progress reset'); location.hash = '#/'; render(); } }
  };
  // change/input handlers
  const C = {
    setting: el => {
      const k = el.dataset.key; let v = el.type === 'checkbox' ? el.checked : el.value;
      if (k === 'sessionSize') v = Math.max(5, Math.min(100, +v || 20));
      if (k === 'rate' || k === 'senseiRate') v = +v;
      S.settings[k] = v; M.save(); applyDisplay();
      if (k === 'jaVoice' || k === 'enVoice') V.load();
      if (k !== 'rate' && k !== 'senseiRate') render();
    },
    planPace: el => { S.settings.planPerWeek = +el.value; S.settings.paceMode = 'plan'; M.save(); render(); },
    practiceTheme: el => { app.practiceTheme = el.value; render(); },
    reviseType: el => { app.reviseType = el.value; render(); },
    flashDeck: el => { S.flashDeck = el.value; M.save(); app.flash = null; render(); },
    vfilter: el => { app.vf[el.dataset.key] = el.value; app.vf.limit = 150; const pos = el.selectionStart; render(); if (el.dataset.key === 'q') { const n = main.querySelector('.search'); n.focus(); n.setSelectionRange(pos, pos); } },
    csvFile: el => { const f = el.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => importCSV(f.name, rd.result); rd.readAsText(f); },
    importBackup: el => {
      const f = el.files[0]; if (!f) return; const rd = new FileReader();
      rd.onload = () => {
        try {
          const obj = JSON.parse(rd.result);
          if (obj && obj.kind === 'jlpt-all-profiles') {
            const ids = Object.keys(obj.profiles || {}).filter(id => M.PROFILES.some(p => p.id === id));
            if (!ids.length) throw new Error('No profiles in this file');
            if (!confirm(`Replace the progress of ${ids.map(id => M.PROFILES.find(p => p.id === id).name).join(' and ')} on this laptop with the backup?`)) return;
            ids.forEach(id => localStorage.setItem('jlpt-study-v2-' + id, JSON.stringify(obj.profiles[id])));
            toast('Both profiles restored'); setTimeout(() => location.reload(), 800); return;
          }
          M.importState(obj); S = M.S; restoreCsvMap(); toast('Backup restored'); render();
        } catch (e) { alert('Could not import: ' + e.message); }
      };
      rd.readAsText(f);
    }
  };

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el || el.tagName === 'FORM' || el.tagName === 'SELECT' || (el.tagName === 'INPUT' && el.type !== 'button')) return;
    const fn = A[el.dataset.act];
    if (fn) { if (el.tagName === 'BUTTON') e.preventDefault(); fn(el.dataset.arg, el, e); }
  });
  document.addEventListener('submit', e => { const f = e.target.closest('[data-act]'); if (f && A[f.dataset.act]) { e.preventDefault(); A[f.dataset.act](); } });
  document.addEventListener('change', e => { const el = e.target.closest('[data-act]'); if (el && C[el.dataset.act] && el.dataset.act !== 'vfilter') C[el.dataset.act](el); else if (el && el.dataset.act === 'vfilter' && el.tagName === 'SELECT') C.vfilter(el); });
  let vt;
  document.addEventListener('input', e => {
    const el = e.target;
    if (el.classList.contains('q-input') && el.dataset.grader === 'kana') {
      const pv = el.parentElement.querySelector('.kana-preview');
      if (pv) pv.textContent = /[a-z]/i.test(el.value) ? K.toKana(el.value, false) : '';
    }
    if (el.dataset && el.dataset.act === 'vfilter' && el.tagName === 'INPUT') { clearTimeout(vt); vt = setTimeout(() => C.vfilter(el), 250); }
    if (el.dataset && el.dataset.act === 'setting' && el.type === 'range') C.setting(el);
    if (el.dataset && el.dataset.act === 'planPace') { const b = document.getElementById('ppw'); if (b) b.textContent = el.value; }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeModal();
    const r = currentRunner();
    if (!r || r.done) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (r.phase === 'feedback' && e.key === 'Enter' && tag !== 'textarea') {
      const nb = main.querySelector('.q-next'); if (nb) { e.preventDefault(); nb.click(); }
    } else if (r.phase === 'ask' && r.q.mode === 'mcq' && /^[1-4]$/.test(e.key) && tag !== 'input') {
      A.choose(+e.key - 1);
    }
  });
  setInterval(() => { document.querySelectorAll('.timer').forEach(t => { const s = Math.floor((Date.now() - +t.dataset.start) / 1000); t.textContent = '⏱ ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }); }, 1000);

  function applyDisplay() {
    document.body.classList.toggle('no-romaji', !S.settings.romaji);
    document.body.classList.toggle('no-furi', !S.settings.furigana);
    document.querySelectorAll('[data-quick]').forEach(b => b.classList.toggle('on', !!S.settings[b.dataset.quick]));
  }
  A.quick = k => { S.settings[k] = !S.settings[k]; M.save(); applyDisplay(); };

  function go(hash) { app.session = null; app.hash = null; if (location.hash === hash) route(); else location.hash = hash; }

  // ---------- boot ----------
  S = M.load(); restoreCsvMap(); if (M.profileId()) M.save();
  applyDisplay();

  // Lesson steps are browser history entries, so Back goes to the previous step instead of leaving the lesson.
  // Finished quizzes are skipped on the way back (they can't be redone mid-lesson).
  function prevStep(s, i) { while (i > 0 && s.steps[i].runner && s.steps[i].runner.done) i--; return Math.max(0, i); }
  function gotoStep(i) { V.stop(); clearTalking(); app.session.idx = i; window.scrollTo(0, 0); render(); }
  window.addEventListener('popstate', e => {
    const s = app.session; if (!s || !s.steps || !/^#\/lesson\//.test(location.hash)) return;
    const st = e.state || {};
    if (st.tok && st.tok !== s.tok) return; // an entry from an earlier visit to this lesson
    const target = st.lstep || 0;
    if (target < s.idx) gotoStep(prevStep(s, target));
    else if (target > s.idx && target <= (s.max || 0)) gotoStep(target);
  });
  // ---------- drawing pad (mouse, pen or finger) ----------
  function padRedraw(c) {
    const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height);
    x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = c.width / 28; x.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#1f2430';
    (c._strokes || []).forEach(st => { x.beginPath(); st.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); if (st.length === 1) x.lineTo(st[0][0] + .1, st[0][1]); x.stroke(); });
  }
  const padPt = (c, e) => { const b = c.getBoundingClientRect(); return [(e.clientX - b.left) * c.width / b.width, (e.clientY - b.top) * c.height / b.height]; };
  document.addEventListener('pointerdown', e => {
    const c = e.target.closest && e.target.closest('canvas.draw-pad'); if (!c) return;
    e.preventDefault(); c.setPointerCapture(e.pointerId); c._strokes = c._strokes || []; c._strokes.push([padPt(c, e)]); c._drawing = true; padRedraw(c);
  });
  document.addEventListener('pointermove', e => { const c = e.target.closest && e.target.closest('canvas.draw-pad'); if (!c || !c._drawing) return; c._strokes[c._strokes.length - 1].push(padPt(c, e)); padRedraw(c); });
  ['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, e => { const c = e.target.closest && e.target.closest('canvas.draw-pad'); if (c) c._drawing = false; }));
  document.addEventListener('keydown', e => {
    if (app.nav !== 'train' || !app.flash || location.hash !== '#/flash') return;
    const tag = (e.target.tagName || '').toLowerCase(); if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
    if (!app.flash.revealed && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); A.flashReveal(); }
    else if (app.flash.revealed && /^[1-4]$/.test(e.key)) A.flashGrade(+e.key - 1);
  });
  window.addEventListener('hashchange', route);
  document.addEventListener('voice-engine', () => { if (app.nav === 'settings') render(); });
  route();
  window.App = app;
})();
