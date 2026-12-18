/* V2 app shell: boot, sign-in, navigation. */
import { loadConfig, CONFIG_FILES } from '../core/config.js';
import { inventory, PROVENANCE } from '../core/content.js';
import { createFileContentRepo } from '../core/repo/content-repo.js';
import { localStorageBackend, memoryBackend, indexedDbBackend } from '../core/repo/backends.js';
import { createLocalDevAuth } from '../core/auth/index.js';
import { openSession } from '../core/session.js';
import { makeIdGenerator } from '../core/ids.js';
import { createRegistry } from '../core/scheduler/index.js';
import { v1Baseline, v1Flash } from '../core/scheduler/v1-baseline.js';
import { createFsrsEngine } from '../core/scheduler/fsrs-adapter.js';
import { statusCounts, STATUSES } from '../core/evidence.js';
import { totalMinutes } from '../core/exam.js';
import { itemStatus } from '../core/evidence.js';
import { buildPlan, forecast } from '../core/learn/plan.js';
import { createStudyScreen, todaysNew } from './study.js';
import { speak } from './ui.js';
import { senseiPanel, bindSensei, hush } from './lesson-ui.js';
import { STATUS_LABEL } from './labels.js';
import { buildKanjiLinks } from '../core/learn/readings.js';
import { userKanjiState, readingStates } from '../core/learn/kanji-progress.js';
import { byDelay, aloneVsSentence, leechRate, weekly, confusions } from '../core/learn/measure.js';
import { answerRows, dayRows, summary, toCsv, ANSWER_COLUMNS, DAY_COLUMNS } from '../core/learn/analysis.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n = x => Number(x).toLocaleString('en-GB');
const ctx = {};

// ---------- boot ----------
async function boot() {
  ctx.cfg = await loadConfig(name => fetch(`config/${name}.json`, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(`config/${name}.json: HTTP ${r.status}`); return r.json(); }));
  ctx.content = createFileContentRepo({ globals: window, config: ctx.cfg });
  ctx.cat = ctx.content.getCatalog();
  ctx.links = buildKanjiLinks(ctx.cat);
  ctx.reg = createRegistry();
  [v1Baseline, v1Flash, createFsrsEngine(window.FSRS || null)].forEach(e => ctx.reg.register(e));
  ctx.engine = ctx.reg.resolveDefault(ctx.cfg.app.scheduler.default);
  const { backend, prefix } = ctx.cfg.app.storage;
  ctx.backend = backend === 'memory' ? memoryBackend() : backend === 'localStorage' ? localStorageBackend(localStorage) : await indexedDbBackend();
  ctx.auth = await createLocalDevAuth({ backend: ctx.backend, prefix });
  ctx.newId = makeIdGenerator();
  ctx.study = createStudyScreen(ctx, refreshPlan);
  ctx.onEvent = () => { ctx.kuser = userKanjiState(ctx.events); };
  if (ctx.auth.currentUser()) await startSession();
  addEventListener('hashchange', route);
  route();
}

async function startSession() {
  ctx.session = openSession({ user: ctx.auth.currentUser(), backend: ctx.backend, config: ctx.cfg, content: ctx.content, engine: ctx.engine, newId: ctx.newId });
  ctx.settings = await ctx.session.repo.getSettings();
  ctx.events = (await ctx.session.repo.readEvents()).slice();
  refreshPlan();
  // Ask the browser not to clear this site's storage under disk pressure (it may still say no).
  if (navigator.storage && navigator.storage.persist && ctx.storagePersistent == null) {
    try { ctx.storagePersistent = (await navigator.storage.persisted()) || (await navigator.storage.persist()); } catch (e) { ctx.storagePersistent = false; }
  }
}
function refreshPlan() {
  ctx.plan = buildPlan({ cat: ctx.cat, events: ctx.events, engine: ctx.engine, cfg: ctx.cfg, now: Date.now(), settings: ctx.settings });
  const byItem = {};
  ctx.events.forEach(e => { if (e.kind === 'review') (byItem[e.item] = byItem[e.item] || []).push(e); });
  ctx.statusOf = id => itemStatus(byItem[id], ctx.cfg.status, Date.now());
  ctx.kuser = userKanjiState(ctx.events);
}
const user = () => ctx.session && ctx.session.user;

function download(text, what, ext, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = `jlpt-v2-${user().displayName.toLowerCase().replace(/\W+/g, '-')}-${what}-${new Date().toISOString().slice(0, 10)}.${ext}`;
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function backupText() {
  const t = ctx.settings.lastExportAt;
  return t ? `Last backup downloaded ${new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}.` : 'No backup downloaded yet.';
}
/** Today shows a reminder when there is data and no backup in the last 7 days: everything lives in this one browser. */
const backupDue = () => ctx.events.length > 0 && (!ctx.settings.lastExportAt || Date.now() - ctx.settings.lastExportAt > 7 * 864e5);

/** Read-only count of V1 progress saved in this browser (V1 profile ids were names). Nothing is imported. */
function peekV1(name) {
  try {
    const raw = localStorage.getItem(ctx.cfg.app.v1.stateKeyPrefix + String(name || '').toLowerCase());
    if (!raw) return null;
    const s = JSON.parse(raw);
    return { items: Object.keys(s.items || {}).length, lessons: Object.values(s.lessons || {}).filter(l => l && l.done).length, bytes: raw.length * 2 };
  } catch (e) { return { error: e.message }; }
}

// ---------- routing ----------
const ROUTES = [
  [/^#\/signin$/, viewSignIn, null],
  [/^#\/themes$/, viewThemes, 'themes'],
  [/^#\/theme\/(\d+)$/, viewTheme, 'themes'],
  [/^#\/content$/, viewContent, 'content'],
  [/^#\/study\/(lesson|review|repair|recap)(?:\/(.+))?$/, viewStudy, 'today'],
  [/^#\/progress$/, viewProgress, 'progress'],
  [/^#\/settings$/, viewSettings, 'settings'],
  [/^#\/system$/, viewSystem, 'system'],
  [/^#?\/?$/, viewToday, 'today']
];
async function route() {
  const h = location.hash || '#/';
  if (!ctx.session && h !== '#/signin') { location.hash = '#/signin'; return; }
  const [re, view, nav] = ROUTES.find(([re]) => re.test(h)) || [null, viewNotFound, null];
  const m = re ? h.match(re) : [];
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.r === nav));
  $('#who').textContent = user() ? user().displayName + ' ▾' : '';
  if (!h.startsWith('#/study')) hush();
  try { $('#main').innerHTML = await view(...m.slice(1)); bind(); }
  catch (e) { $('#main').innerHTML = `<div class="card err"><b>Something went wrong.</b><br>${esc(e.message)}</div>`; console.error(e); }
  scrollTo(0, 0);
}
function bind() {
  bindSensei();
  document.querySelectorAll('[data-say]').forEach(b => b.onclick = e => { e.stopPropagation(); speak(b.dataset.say); });
  if (location.hash.startsWith('#/study')) ctx.study.bind(() => { $('#main').innerHTML = ctx.study.render(); bind(); });
  document.querySelectorAll('[data-user]').forEach(b => b.onclick = async () => { await ctx.auth.signIn(b.dataset.user); await startSession(); location.hash = '#/'; });
  const nu = $('#newUser');
  if (nu) nu.onsubmit = async ev => {
    ev.preventDefault();
    try { const u = await ctx.auth.createUser($('#newName').value, $('#newRole').value); await ctx.auth.signIn(u.userId); await startSession(); location.hash = '#/'; }
    catch (e) { $('#newErr').textContent = e.message; }
  };
  const so = $('#signOut');
  if (so) so.onclick = async () => { await ctx.auth.signOut(); ctx.session = null; location.hash = '#/signin'; };
  const d = $('#examDate');
  if (d) d.onchange = async () => { ctx.settings = await ctx.session.repo.saveSettings({ examDate: d.value }); $('#saved').textContent = 'Saved.'; };
  ['typedAnswers', 'listenQuestions', 'senseiAuto'].forEach(k => { const el = $('#' + k); if (el) el.onchange = async () => { ctx.settings = await ctx.session.repo.saveSettings({ [k]: el.checked }); $('#qSaved').textContent = 'Saved.'; }; });
  const im = $('#importFile');
  if (im) im.onchange = async () => {
    try { const res = await ctx.session.repo.importData(JSON.parse(await im.files[0].text())); await startSession(); $('#importMsg').textContent = `Imported: ${res.added} new events, ${res.skipped} already here.`; }
    catch (e) { $('#importMsg').textContent = 'Not imported: ' + e.message; }
  };
  const us = $('#usage');
  if (us) ctx.session.repo.usage().then(u => { us.textContent = `${u.keys} keys, ${(u.bytes / 1024).toFixed(1)} KB used by V2 in this browser (${ctx.backend.name}).`; });
  const ex = $('#export');
  if (ex) ex.onclick = async () => {
    const data = await ctx.session.repo.exportData();
    download(JSON.stringify(data, null, 1), 'backup', 'json', 'application/json');
    ctx.settings = await ctx.session.repo.saveSettings({ lastExportAt: Date.now() });
    const lb = $('#lastBackup'); if (lb) lb.textContent = backupText();
  };
  const an = (id, fn) => { const b = $('#' + id); if (b) b.onclick = fn; };
  an('exAnswers', () => download(toCsv(ANSWER_COLUMNS, answerRows(ctx.events, ctx.cat)), 'answers', 'csv', 'text/csv'));
  an('exDays', () => download(toCsv(DAY_COLUMNS, dayRows(ctx.events, ctx.cat)), 'days', 'csv', 'text/csv'));
  an('exSummary', () => download(JSON.stringify(summary({ events: ctx.events, cat: ctx.cat, cfg: ctx.cfg, settings: ctx.settings, now: Date.now(), userLabel: user().displayName }), null, 1), 'summary', 'json', 'application/json'));
  const dm = $('#dailyMinutes');
  if (dm) dm.onchange = async () => {
    const v = Math.round(+dm.value);
    if (!(v >= 10 && v <= 240)) { $('#dmSaved').textContent = 'Between 10 and 240 minutes.'; return; }
    ctx.settings = await ctx.session.repo.saveSettings({ dailyMinutes: v }); refreshPlan(); $('#dmSaved').textContent = 'Saved.';
  };
}
const badge = prov => `<span class="badge ${prov === 'unverified' ? 'unverified' : prov === 'checked' ? 'ok' : ''}" title="${esc(PROVENANCE[prov]?.label)}">${esc(PROVENANCE[prov]?.short || prov)}</span>`;

// ---------- views ----------
async function viewSignIn() {
  const users = await ctx.auth.listUsers();
  return `<h1>Sign in</h1>
    <div class="note"><b>Development sign-in.</b> ${esc(ctx.auth.label)}. Anyone using this browser can choose any user. A real login replaces this before the app goes online.</div>
    <div class="profiles">${users.map(u => `<button data-user="${esc(u.userId)}"><div class="big">${esc(u.displayName)}</div><div class="small muted">${esc(u.role)}</div></button>`).join('') || '<p class="muted">No users yet. Create one below.</p>'}</div>
    <form id="newUser" class="card" style="margin-top:1rem"><b>New user</b><br><input id="newName" placeholder="Name" required style="font:inherit;padding:.4rem;margin:.5rem .5rem 0 0">
      <select id="newRole" style="font:inherit;padding:.4rem"><option value="learner">learner</option><option value="admin">admin</option></select>
      <button class="btn primary">Create and sign in</button> <span id="newErr" class="err small"></span></form>`;
}

function viewStudy(mode, arg) {
  const st = ctx.study.state;
  if (!st || st.mode !== mode || (st.arg || null) !== (arg ? decodeURIComponent(arg) : null) || st.phase === 'done') { refreshPlan(); ctx.study.start(mode, arg ? decodeURIComponent(arg) : null); }
  return ctx.study.render();
}

function viewToday() {
  refreshPlan();
  const p = ctx.plan, cat = ctx.cat, L = id => cat.lessonById[id];
  const days = Math.ceil((new Date(ctx.settings.examDate + 'T09:00:00') - Date.now()) / 864e5);
  const recap = todaysNew(ctx);
  const steps = [
    { key: 'review', n: p.due.length, label: `Reviews due`, href: '#/study/review', detail: p.dueTotal > p.due.length ? `${p.dueTotal} due; today's cap is ${p.cap}.` : 'Missed items first, then the most overdue.' },
    { key: 'repair', n: p.repair.length, label: 'Repair', href: '#/study/repair', detail: 'Items missed on 3 or more days in the last two weeks: study again, then answer.' },
    ...p.lessons.map(id => ({ key: 'lesson', n: 1, label: `New: ${L(id).title}`, href: `#/study/lesson/${encodeURIComponent(id)}`, detail: `Theme ${cat.themeById[L(id).theme].no} · ${L(id).vocab.length} words, ${L(id).kanji.length} kanji, ${L(id).grammar.length} grammar` })),
    { key: 'recap', n: recap.length && p.lessonsToday ? recap.length : 0, label: "Today's recap", href: '#/study/recap', detail: 'A quick pass over what you met for the first time today.' }
  ];
  const nextStep = steps.find(s => s.n > 0);
  const acc = p.accuracy;
  const fc = forecast(p.cards, ctx.engine, Date.now(), 7);
  const kana = p.nextKana && L(p.nextKana);
  const curL = L(p.lessons[0] || p.next || '') , curT = curL && cat.themeById[curL.theme];
  const greet = !ctx.events.length ? window.SENSEI && window.SENSEI.hello
    : nextStep ? `おかえりなさい! Welcome back. ${nextStep.key === 'review' ? `You have ${nextStep.n} reviews waiting. Let's start with those, while your memory is fresh.` : nextStep.key === 'lesson' ? `Today we continue with ${L(p.lessons[0]).title}.` : nextStep.key === 'repair' ? 'A few items keep slipping. Let us look at them together.' : "Let's do a quick recap of today's new words."}`
    : 'よくできました! Everything is done for today. Rest is part of learning too.';
  return `<div class="hero"><div><div class="eyebrow">JLPT N4 · ${esc(new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))}</div>
      <h1 class="hero-h">ようこそ、${esc(user().displayName)}さん!</h1>
      ${curT ? `<div class="muted">You are in <b>${esc(curT.icon || '')} Theme ${curT.no}: ${esc(curT.title)}</b>. Short sessions every day beat long cramming sessions.</div>` : ''}</div>
      <div class="countdown"><div class="cd-num">${days}</div><div class="small">days to the exam</div></div></div>
    ${greet ? senseiPanel('today', greet, { cls: 'compact' }) : ''}
    ${backupDue() ? `<div class="card warn small">Your study data lives only in this browser. <a href="#/settings">Download a backup</a> (about once a week during the trial).</div>` : ''}
    <div class="grid">
      <div class="card stat"><div class="muted small">Accuracy, last ${ctx.cfg.planner.accuracyWindowDays} days</div><div class="big">${acc.acc == null ? '–' : Math.round(acc.acc * 100) + '%'}</div><div class="small muted">${n(acc.n)} answers</div></div>
      <div class="card stat"><div class="muted small">Reviews due</div><div class="big">${p.due.length}</div><div class="small muted">${p.repair.length ? p.repair.length + ' to repair' : 'missed items first'}</div></div>
      <div class="card stat"><div class="muted small">New items today</div><div class="big">${p.newItems.newToday} / ${p.newItems.newToday + p.newItems.budget}</div><div class="small muted">kanji ${p.newItems.kanjiToday} / ${ctx.cfg.planner.maxNewKanjiPerDay} · grammar ${p.newItems.grammarToday} / ${ctx.cfg.planner.maxNewGrammarPerDay}</div></div>
    </div>
    <div class="card next">${nextStep ? `<a class="btn primary big-btn" href="${nextStep.href}">Next: ${esc(nextStep.label)}${nextStep.key === 'review' ? ` (${nextStep.n})` : ''} →</a>` : `<div class="big">All done for today 🎉</div><p class="muted">Come back tomorrow; reviews will be waiting.</p>`}
      <p class="small muted">${esc(p.reason)}${p.blockedBy ? ' ' + esc(p.blockedBy) : ''}</p>
      <details class="small muted"><summary>How today's new material was worked out</summary><ul>
        <li>Accuracy: room for ${p.newItems.limits.accuracy} more new items.</li>
        <li>Time: ${p.newItems.minutes} minutes a day, about ${Math.round(p.newItems.secondsPerAnswer.seconds)} s an answer${p.newItems.secondsPerAnswer.measured ? ' (measured)' : ' (estimate)'}: room for ${p.newItems.limits.time}.</li>
        <li>Next ${ctx.cfg.planner.time.lookaheadDays} days: up to ${p.newItems.upcoming} reviews a day already, about ${p.newItems.reviewCapacity} fit: room for ${p.newItems.limits.lookahead}.</li>
        <li>The smallest of these applies: <b>${p.newItems.budget}</b>.</li></ul></details></div>
    <h2>Today's plan</h2>
    <div class="card">${steps.filter(s => s.key !== 'recap' || s.n).map(s => `<div class="step ${s.n ? '' : 'muted'}"><b>${esc(s.label)}</b> ${s.key === 'lesson' ? '' : `<span class="badge">${s.n}</span>`} ${s.n ? `<a href="${s.href}">start</a>` : '✓'}<div class="small muted">${esc(s.detail)}</div></div>`).join('')}
      ${!p.lessons.length && p.next ? `<div class="step muted"><b>Next lesson: ${esc(L(p.next).title)}</b> <a href="#/study/lesson/${encodeURIComponent(p.next)}">start anyway</a><div class="small">Not in today's allowance. Starting it anyway is allowed and will be counted.</div></div>` : ''}
      ${kana ? `<div class="step"><b>Kana track: ${esc(kana.title)}</b> <a href="#/study/lesson/${encodeURIComponent(kana.id)}">start</a><div class="small muted">Runs alongside the main course; it doesn't use the allowance.</div></div>` : ''}
    </div>
    <h2>Reviews coming up</h2>
    <div class="card"><div class="fc">${fc.map((d, i) => `<div><div class="fc-bar" style="height:${Math.min(100, d.n * 2)}px"></div><div class="small">${d.n}</div><div class="small muted">${i === 0 ? 'today' : new Date(d.day + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short' })}</div></div>`).join('')}</div></div>`;
}

function viewProgress() {
  const types = [['vocab', 'Vocabulary'], ['kanji', 'Kanji'], ['grammar', 'Grammar'], ['kana', 'Kana']];
  const rows = [];
  types.forEach(([t, label]) => ['Kana', 'N5', 'N4'].forEach(lv => {
    const ids = ctx.cat.items.filter(i => i.type === t && i.level === lv).map(i => i.id);
    if (!ids.length) return;
    const c = Object.fromEntries(STATUSES.map(s => [s, 0])); ids.forEach(id => c[ctx.statusOf(id)]++);
    rows.push(`<tr><td>${label} ${lv === 'Kana' ? '' : lv}</td><td>${n(ids.length)}</td>${STATUSES.map(s => `<td class="st-${s}">${c[s] || ''}</td>`).join('')}</tr>`);
  }));
  const rc = { 'not yet taught': 0, taught: 0, learning: 0, reviewing: 0, retained: 0, mastered: 0, leech: 0 };
  ctx.cat.items.filter(i => i.type === 'kanji').forEach(k => readingStates(k.id, ctx.links, ctx.kuser, ctx.cfg.status, Date.now())
    .filter(r => r.state !== 'not-in-course').forEach(r => { if (r.state !== 'taught') rc['not yet taught']++; else if (!r.answers) rc.taught++; else rc[r.status]++; }));
  rows.push(`<tr><td>Kanji readings</td><td>${n(Object.values(rc).reduce((a, b) => a + b, 0))}</td><td>${rc['not yet taught'] || ''}</td><td>${(rc.taught + rc.learning) || ''}</td><td>${rc.reviewing || ''}</td><td>${rc.retained || ''}</td><td>${rc.mastered || ''}</td><td>${rc.leech || ''}</td></tr>`);
  const reviews = ctx.events.filter(e => e.kind === 'review');
  const errs = {}; reviews.filter(e => e.err).forEach(e => { errs[e.err] = (errs[e.err] || 0) + 1; });
  return `<h1>Progress</h1><p class="muted">Worked out from your own answers only (${n(reviews.length)} so far). Shared content, separate progress.</p>
    <div class="card"><table><tr><th>Items</th><th>Total</th>${STATUSES.map(s => `<th>${esc(STATUS_LABEL[s])}</th>`).join('')}</tr>${rows.join('')}</table>
    <p class="small muted">Kanji readings count only answers to reading questions about that exact reading; seeing a word does not count. "Learning" includes readings taught but not yet tested.<br>Retained = right after a gap of 7+ days. Mastered = right after 21+ days, in at least 2 kinds of question, with no miss since.</p></div>
    ${measuresHtml(reviews)}
    <h2>Kinds of mistake</h2><div class="card">${Object.keys(errs).length ? Object.entries(errs).map(([k, v]) => `<span class="badge">${esc(k)}: ${v}</span>`).join(' ') : '<span class="muted">None yet.</span>'}</div>
    ${confusionsHtml(reviews)}`;
}

const pct = r => r.acc == null ? '–' : Math.round(r.acc * 100) + '%';
const cell = r => `<td>${pct(r)}</td><td class="muted small">${r.n ? n(r.n) : ''}</td>`;
function measuresHtml(reviews) {
  const now = Date.now(), d = byDelay(reviews), av = aloneVsSentence(reviews, ctx.cat), lr = leechRate(reviews, ctx.cfg.status, now), wk = weekly(reviews, now, 8);
  return `<h2>Is it sticking?</h2>
    <div class="card"><h3>First-try accuracy by time since you last saw the item</h3>
      <table><tr><th>When asked</th><th>Right</th><th>Answers</th></tr>${d.map(b => `<tr><td>${esc(b.label)}</td>${cell(b)}</tr>`).join('')}</table>
      <p class="small muted">Same-day answers show short-term familiarity. Answers a week or more later show what has really stuck. Same-sitting retries are left out.</p></div>
    <div class="card"><h3>On its own vs in a sentence</h3>
      <table><tr><th></th><th>On its own</th><th></th><th>In a sentence</th><th></th></tr>
        <tr><td>Vocabulary</td>${cell(av.vocab.alone)}${cell(av.vocab.sentence)}</tr>
        <tr><td>Grammar</td>${cell(av.grammar.alone)}${cell(av.grammar.sentence)}</tr></table>
      <p class="small muted">Only answers given a day or more after the last one. A big gap means words are known as flashcards but not yet usable in sentences.</p></div>
    <div class="card"><h3>Week by week</h3>
      <table><tr><th>Week of</th><th>Answers</th><th>First try</th><th></th><th>A day or more later</th><th></th></tr>
      ${wk.map(w => `<tr><td>${esc(new Date(w.week + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }))}</td><td>${w.answers ? n(w.answers) : ''}</td>${cell(w.firstTry)}${cell(w.delayed)}</tr>`).join('')}</table>
      <p class="small muted">Improving looks like the right-hand column holding steady or rising while more items are studied.</p>
      <p class="small">Items that keep slipping: <b>${lr.leeches}</b> of ${n(lr.studied)} studied${lr.rate != null ? ` (${Math.round(lr.rate * 100)}%)` : ''}.</p></div>`;
}
function confusionsHtml(reviews) {
  const c = confusions(reviews, 10);
  if (!c.length) return '';
  const label = id => { const it = ctx.cat.byId[id]; return it ? esc(it.word || it.ch || it.pattern || id) + (it.type === 'kanji' ? ' <span class="small muted">kanji</span>' : it.type === 'grammar' ? ' <span class="small muted">grammar</span>' : '') : esc(id); };
  return `<h2>Most frequent wrong answers</h2><div class="card"><table><tr><th>Item</th><th>You answered</th><th>Times</th></tr>
    ${c.map(x => `<tr><td class="jp">${label(x.item)}</td><td class="jp">${esc(x.given)}</td><td>${x.n}</td></tr>`).join('')}</table></div>`;
}

function viewThemes() {
  const done = ctx.plan.done;
  return `<h1>Themes</h1><p class="muted">${ctx.cat.themes.length} themes. The kana track runs alongside the others. Take them at your own pace; lessons are never locked.</p>
    <div class="theme-list">${ctx.cat.themes.map(t => {
      const learn = t.lessons.filter(l => l.kind === 'learn' || l.kind === 'kana'), nDone = t.lessons.filter(l => done.has(l.id)).length;
      return `<a class="card theme-row" href="#/theme/${t.id}" style="--tc:${esc(t.color || 'var(--accent)')}"><div class="tr-ic">${esc(t.icon || '')}</div>
        <div class="tr-body"><div class="tr-title">${t.no}. ${esc(t.title)} <span class="jp muted small">${esc(t.jp || '')}</span> <span class="lv">${esc(t.lv)}</span></div>
          <div class="small muted">${learn.length} lessons · ${t.vocab.length} words · ${t.kanji.length} kanji · ${t.grammar.length} grammar</div>
          <div class="pbar"><i style="width:${Math.round(100 * nDone / Math.max(1, t.lessons.length))}%"></i></div></div>
        <div class="small muted">${nDone}/${t.lessons.length}</div></a>`;
    }).join('')}</div>`;
}

function viewTheme(id) {
  const t = ctx.cat.themeById[+id];
  if (!t) return viewNotFound();
  const it = iid => ctx.cat.byId[iid];
  const done = ctx.plan.done;
 const chip = x => `<span class="stw st-${ctx.statusOf(x.id)}" title="${esc(STATUS_LABEL[ctx.statusOf(x.id)])}">` + chip0(x) + '</span>';
  const chip0 = x => x.type === 'vocab' ? `<span class="it jp" title="${esc(x.meaning)}">${esc(x.word)}${x.word !== x.kana ? ` <span class="muted small">${esc(x.kana)}</span>` : ''}</span>`
    : x.type === 'kanji' ? `<span class="it jp" title="${esc(x.meaning)}">${esc(x.ch)}</span>`
    : x.type === 'kana' ? `<span class="it jp">${esc(x.ch || x.id.slice(3))}</span>`
    : `<span class="it jp" title="${esc(x.meaning)}">${esc(x.pattern)}</span>`;
  const sd = window.SENSEI && window.SENSEI.themes && window.SENSEI.themes[t.id];
  return `<p><a href="#/themes">← Themes</a></p>
    <div class="theme-hero" style="--tc:${esc(t.color || 'var(--accent)')}"><div class="th-ic">${esc(t.icon || '')}</div><div><div class="eyebrow">Theme ${t.no} · ${esc(t.lv)}</div><h1>${esc(t.title)}</h1><div class="jp">${esc(t.jp || '')}</div></div></div>
    ${sd && sd.intro ? senseiPanel('theme-' + t.id, sd.intro + (sd.think ? ' ' + sd.think : ''), { cls: 'compact' }) : ''}
    ${sd && (sd.do || sd.avoid) ? `<div class="grid ctx-grid">${sd.do && sd.do.length ? `<div class="ctx-col do"><b>✓ Do</b><ul>${sd.do.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}${sd.avoid && sd.avoid.length ? `<div class="ctx-col avoid"><b>✗ Avoid</b><ul>${sd.avoid.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}</div>` : ''}
    <p class="muted small">${t.lessons.length} lessons · content ${badge('unverified')}</p>
    <div class="path" style="--tc:${esc(t.color || 'var(--accent)')}">
    ${t.lessons.map(l => {
      const groups = [['Words', l.vocab], ['Kanji', l.kanji], ['Grammar', l.grammar], ['Kana', l.kana]].filter(([, a]) => a.length);
      return `<div class="station ${done.has(l.id) ? 'done' : ''}"><div class="st-dot">${done.has(l.id) ? '✓' : l.n}</div><div class="card lesson st-card"><h3>${esc(l.title)} <span class="badge">${esc(l.kind)}</span> ${done.has(l.id) ? '<span class="badge ok">done</span>' : ''} <a class="btn sm ${done.has(l.id) ? '' : 'primary'}" href="#/study/lesson/${encodeURIComponent(l.id)}">${done.has(l.id) ? 'Study again' : 'Start →'}</a></h3>
        ${groups.length ? groups.map(([lab, ids]) => `<div class="small muted">${lab}</div><div class="items">${ids.map(i => it(i) ? chip(it(i)) : `<span class="it err">${esc(i)}?</span>`).join('')}</div>`).join('') : '<div class="small muted">Built from earlier lessons when it runs.</div>'}</div></div>`;
    }).join('')}</div>`;
}

function viewContent() {
  const inv = inventory(ctx.cat);
  const order = ['vocab', 'kanji', 'grammar', 'kana', 'reading', 'listening'];
  const byKind = {};
  [...ctx.cat.flags, ...ctx.links.flags].forEach(f => { (byKind[f.kind] = byKind[f.kind] || []).push(f); });
  return `<h1>Content inventory</h1>
    <div class="note"><b>Nothing has been added and nothing is verified yet.</b> All content comes from V1's data files. It stays marked <span class="badge unverified">Unverified</span> until it can be checked against a source: the N5 vocabulary CSV, the N5 PDF and an N4 list are still missing.</div>
    <div class="card"><table><tr><th>Type</th><th>Total</th><th>N5</th><th>N4</th><th>Other</th><th>Provenance</th></tr>
    ${order.filter(k => inv[k]).map(k => { const x = inv[k]; const other = x.total - (x.byLevel.N5 || 0) - (x.byLevel.N4 || 0);
      return `<tr><td>${k}</td><td><b>${n(x.total)}</b></td><td>${n(x.byLevel.N5 || 0)}</td><td>${n(x.byLevel.N4 || 0)}</td><td>${other ? n(other) : ''}</td><td>${Object.entries(x.byProv).map(([p, c]) => `${badge(p)} ${n(c)}`).join(' ')}</td></tr>`; }).join('')}
    </table><p class="small muted">${n(ctx.cat.lessons.length)} lessons in ${ctx.cat.themes.length} themes. Reading has only ${inv.reading?.total || 0} passages and listening ${inv.listening?.total || 0} items (all N4-style, none N5).</p></div>
    <h2>Things found in the V1 data (${ctx.cat.flags.length + ctx.links.flags.length})</h2>
    <p class="muted small">Flagged, not changed. Each needs a decision once the source files are available.</p>
    ${Object.entries(byKind).map(([k, fs]) => `<div class="card"><b>${esc(k)}</b> <span class="muted">(${fs.length})</span><ul class="small">${fs.map(f => `<li>${esc(f.detail)}</li>`).join('')}</ul></div>`).join('') || '<p class="muted">None.</p>'}`;
}

function viewSettings() {
  return `<h1>Settings</h1>
    <div class="card"><h2 style="margin-top:0">Account</h2><p><b>${esc(user().displayName)}</b> <span class="badge">${esc(user().role)}</span> <span class="small muted">id ${esc(user().userId)}</span></p>
      <p class="small muted">Signed in with ${esc(ctx.auth.label)}.</p><button class="btn" id="signOut">Sign out</button></div>
    <div class="card"><h2 style="margin-top:0">Exam date</h2><input type="date" id="examDate" value="${esc(ctx.settings.examDate)}"> <span id="saved" class="small muted"></span>
      <p class="small muted">Yours only. Default: ${esc(ctx.cfg.app.userDefaults.examDate)}.</p></div>
    <div class="card"><h2 style="margin-top:0">Daily study time</h2><input type="number" id="dailyMinutes" min="10" max="240" step="5" value="${esc(ctx.settings.dailyMinutes)}"> minutes a day <span id="dmSaved" class="small muted"></span>
      <p class="small muted">Yours only. The planner fits new material into this time after reviews. Default: ${esc(ctx.cfg.app.userDefaults.dailyMinutes)}.</p></div>
    <div class="card"><h2 style="margin-top:0">Questions</h2>
      <label><input type="checkbox" id="typedAnswers" ${ctx.settings.typedAnswers !== false ? 'checked' : ''}> Type readings and Japanese words (recall) instead of choosing them</label><br>
      <label><input type="checkbox" id="listenQuestions" ${ctx.settings.listenQuestions !== false ? 'checked' : ''}> Include listen-first questions (hear a word, choose its meaning)</label><br>
      <label><input type="checkbox" id="senseiAuto" ${ctx.settings.senseiAuto !== false ? 'checked' : ''}> Hoshi-sensei reads each lesson step aloud automatically</label>
      <span id="qSaved" class="small muted"></span>
      <p class="small muted">Yours only. Meaning and grammar questions stay multiple choice, like the exam.</p></div>
    <div class="card"><h2 style="margin-top:0">Your data</h2><p class="small" id="usage">…</p>
      <p class="small"><span id="lastBackup">${esc(backupText())}</span> Storage: ${ctx.storagePersistent ? 'kept by the browser (persistent).' : 'the browser may clear it if the disk runs low, so back up regularly.'}</p>
      <button class="btn" id="export">Download my data (backup)</button>
      <label class="btn">Import my data <input type="file" id="importFile" accept="application/json" hidden></label> <span id="importMsg" class="small"></span>
      <p class="small muted">Export and import cover only your own account. Importing merges: nothing is deleted, and events already here are skipped. Version 1 backups are not imported.</p></div>
    <div class="card"><h2 style="margin-top:0">Data for analysis</h2>
      <button class="btn" id="exAnswers">Answers (CSV)</button> <button class="btn" id="exDays">Days (CSV)</button> <button class="btn" id="exSummary">Summary (JSON)</button>
      <p class="small muted">Every answer with its question type, typed or chosen, time taken and delay since last seen; one row per day with study time; and the measures, limits and settings in force (build ${esc(ctx.cfg.app.build)}). Read-only: downloading changes nothing. Limits of these numbers: docs/v2-trial-measurement.md.</p></div>
    <div class="card"><h2 style="margin-top:0">Scheduler</h2><p><b>${esc(ctx.engine.label)}</b> <span class="badge ok">active</span></p>
      <p class="small muted">Shared by all users and not changeable yet.</p></div>`;
}

function viewSystem() {
  const ex = ctx.cfg['jlpt-n4-exam'];
  return `<h1>System</h1>
    <div class="card"><h2 style="margin-top:0">Scheduling engines</h2><table><tr><th>Engine</th><th>Role</th><th>State</th></tr>
    ${ctx.reg.list().map(e => `<tr><td><b>${esc(e.label)}</b><br><span class="small muted">${esc(ctx.reg.get(e.id).description || '')}</span></td><td>${e.id === ctx.engine.id ? '<span class="badge ok">default</span>' : esc(e.kind)}</td><td>${e.ok ? '<span class="badge ok">available</span>' : `<span class="badge off">unavailable</span><br><span class="small muted">${esc(e.reason)}</span>`}</td></tr>`).join('')}
    </table></div>
    <div class="card"><h2 style="margin-top:0">Exam rules (config/jlpt-n4-exam.json)</h2>
      <p class="small">${ex.verified ? '<span class="badge ok">verified</span>' : '<span class="badge unverified">not yet checked against the official site</span>'} <span class="muted">${esc(ex.source)}</span></p>
      <table><tr><th>Booklet</th><th>Minutes</th></tr>${ex.booklets.map(b => `<tr><td>${esc(b.label)}</td><td>${b.minutes}</td></tr>`).join('')}<tr><td><b>Total</b></td><td><b>${totalMinutes(ex)}</b></td></tr></table>
      <table style="margin-top:.8rem"><tr><th>Scored section</th><th>Max</th><th>Minimum</th></tr>${ex.scoringSections.map(s => `<tr><td>${esc(s.label)}</td><td>${s.max}</td><td>${s.min}</td></tr>`).join('')}<tr><td><b>Overall</b></td><td><b>${ex.overall.max}</b></td><td><b>${ex.overall.pass}</b></td></tr></table>
      <p class="small muted">${esc(ex.note)}</p></div>
    <div class="card"><h2 style="margin-top:0">Planner limits in force (config/planner.json)</h2>${plannerTable()}
      <p class="small muted">Shared by all users and changed only by editing the file. Nothing adjusts them automatically. Recent accuracy is used only after ${ctx.cfg.planner.minAnswersForAccuracy} answers in ${ctx.cfg.planner.accuracyWindowDays} days, and measured answer speed only after ${ctx.cfg.planner.time.minAnswersForTiming}; before that, the starting values apply. Build: ${esc(ctx.cfg.app.build)}.</p></div>
    <div class="card"><h2 style="margin-top:0">Config files</h2><p class="small">${CONFIG_FILES.map(f => `<a href="config/${f}.json" target="_blank">${f}.json</a>`).join(' · ')}</p>
      <p class="small muted">All loaded and checked at start-up. A broken file stops the app with a message instead of running with wrong rules.</p></div>
    <div class="card"><h2 style="margin-top:0">Tests</h2><p class="small"><a href="tests/" target="_blank">Run the unit tests in this browser</a>. The full set, including the checks against V1's own code, runs with <code>tools/test-v2.sh</code>.</p></div>`;
}
function plannerTable() {
  const P = ctx.cfg.planner, T = P.time;
  const rows = [
    ['New items a day by 7-day accuracy', P.allowance.map(r => `≥${Math.round(r.minAccuracy * 100)}%: ${r.newItems} items, up to ${r.lessons[1]} lessons`).join('<br>')],
    ['Before enough answers', `${P.startingNewItems} items, up to ${P.startingLessons} lessons`],
    ['New kanji a day', P.maxNewKanjiPerDay], ['New grammar points a day', P.maxNewGrammarPerDay],
    ['Review cap', `${P.overdueCapMultiplier} × max(${P.reviewCapBase}, recent answers a day)`],
    ['Time per new item', `${T.teachSecondsPerItem} s teaching + ${T.questionsPerNewItem} answers`], ['Seconds per answer before measuring', `${T.defaultSecondsPerAnswer} + ${T.answerOverheadSeconds} s`],
    ['Share of the day for reviews (look-ahead)', `${Math.round(T.reviewShareOfTime * 100)}% over the next ${T.lookaheadDays} days`],
    ['After a break of more than', `${P.returnAfterBreakDays} days: at most 1 lesson`],
    ['Lesson / checkpoint pass', `${Math.round(P.lessonPassScore * 100)}% / ${Math.round(P.checkPassScore * 100)}%`],
    ['"Slow" answer (grade hard)', `${P.slowAnswerMs / 1000} s chosen, ${P.slowTypedAnswerMs / 1000} s typed`]
  ];
  return `<table>${rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${v}</td></tr>`).join('')}</table>`;
}
function viewNotFound() { return `<h1>Not found</h1><p><a href="#/">Home</a></p>`; }

boot().catch(e => { $('#main').innerHTML = `<div class="card err"><b>V2 could not start.</b><br>${esc(e.message)}</div>`; console.error(e); });
