/*
 * Study screens: teaching cards, then questions. Every answer is saved at once as an event,
 * so closing the tab mid-way loses nothing.
 */
import { esc, markupHtml, tokensHtml, speakBtn, speak } from './ui.js';
import { createRun, lessonItems } from '../core/learn/run.js';
import { makeEvent } from '../core/events.js';
import { STATUS_LABEL } from './labels.js';
import { readingStates, readingQuestionWords, exampleWords } from '../core/learn/kanji-progress.js';
import { toRomaji, fromRomaji } from '../core/learn/romaji.js';
import { senseiPanel, bindSensei, narrate, hush, lessonIntro, wordsScript, kanaScript, kanjiScript, grammarScript, wordCard, kanaCard, kanjiMnemo, grammarPanel, orderPuzzles, orderHtml, senseiLine } from './lesson-ui.js';
import { surface } from '../core/learn/text.js';

const STATE_LABEL = { taught: 'taught', coming: 'coming later', 'not-in-course': 'not in course words yet' };
const KIND_LABEL = { matched: '', 'sound-change': 'sound change', special: 'special whole-word reading', unlisted: 'reading not in the kanji list', unknown: '' };

/** Kanji card: meaning, parts + story, on/kun readings with this user's state, and 2–4 curriculum words. */
export function kanjiCard(it, ctx, lesson = null, opts = {}) {
  const m = it.mnemonic, now = Date.now();
  const rs = readingStates(it.id, ctx.links, ctx.kuser, ctx.cfg.status, now, lesson);
  const row = type => {
    const list = rs.filter(r => r.type === type);
    if (!list.length) return '';
    return `<div class="rd"><span class="rd-t">${type === 'on' ? "On'yomi" : "Kun'yomi"}</span>${list.map(r => `<span class="rd-r rd-${r.state}" title="${esc(STATE_LABEL[r.state])}${r.encountered && r.state !== 'taught' ? ' · seen in a word, not yet taught' : ''}"><span class="jp">${esc(r.label)}</span>
      <span class="rd-s">${r.newHere ? '<b>new here</b>' : esc(STATE_LABEL[r.state])}${r.status && r.answers ? ' · ' + esc(STATUS_LABEL[r.status]) : ''}</span></span>`).join('')}</div>`;
  };
  const ex = exampleWords(it.id, ctx.links, ctx.kuser, ctx.cat, lesson);
  const words = ex.map(w => {
    const v = ctx.cat.byId[w.word], hl = esc(v.word).split(esc(it.ch)).join(`<mark>${esc(it.ch)}</mark>`);
    const r = w.reading && rs.find(x => x.id === w.reading);
    return `<div class="kw"><div><ruby class="jp kw-w">${hl}<rt>${esc(v.kana)}</rt></ruby> ${speakBtn(v.kana)}</div>
      <div class="small"><span class="muted">${esc(toRomaji(v.kana))}</span> · ${esc(v.meaning)}</div>
      <div class="small muted">${r ? `${esc(it.ch)} = <span class="jp">${esc(w.sound)}</span> (${r.type === 'on' ? 'on' : 'kun'}${w.kind === 'sound-change' ? ', sound change' : ''})` : esc(KIND_LABEL[w.kind] || '')} · ${esc(w.when)}</div></div>`;
  }).join('');
  return `<div class="tcard kcard" ${opts.i != null ? `data-card="k${opts.i}"` : ''}><div class="kc-ch jp">${esc(it.ch)}</div><div class="kc-mean">${esc(it.meaning)}</div>
    ${m ? kanjiMnemo(it) : ''}
    ${row('on')}${row('kun')}
    ${words ? `<div class="small muted" style="margin-top:.5rem">Words with ${esc(it.ch)} from the course</div>${words}` : '<div class="small muted">No course word uses this kanji yet.</div>'}</div>`;
}

/** Vocab card line: which reading each course kanji takes in this word, and whether it is new in this lesson. */
function wordKanjiLine(v, ctx, lesson) {
  const parts = ctx.links.byWord[v.id];
  if (!parts) return '';
  const bits = parts.filter(p => p.kind !== 'unknown').map(p => {
    if (!p.reading) return `<span class="jp">${esc(p.ch)}</span>: ${esc(KIND_LABEL[p.kind])}`;
    const r = ctx.links.links['k:' + p.ch].readings.find(x => x.id === p.reading);
    const isNew = lesson && r.taughtIn === lesson && ctx.cat.byId['k:' + p.ch].lesson !== lesson;
    return `<span class="jp">${esc(p.ch)} = ${esc(p.sound)}</span> (${r.type})${isNew ? ' <b>new reading</b>' : ''}`;
  });
  return bits.length ? `<div class="small muted">${bits.join(' · ')}</div>` : '';
}

const rand = Math.random;

/** A teaching card for one item, built from its catalog entry. */
export function itemCard(it, opts = {}) {
  const f = opts.furigana !== false, i = opts.i ?? 0;
  if (it.type === 'vocab' && opts.ctx) return wordCard(it, i, opts.ctx, wordKanjiLine(it, opts.ctx, opts.lesson) + (opts.status ? `<div class="small muted">${esc(STATUS_LABEL[opts.status] || opts.status)}</div>` : ''));
  if (it.type === 'vocab') return `<div class="word-card"><div class="wc-top"><div class="wc-word jp">${esc(it.word)}</div>${speakBtn(it.kana)}</div>${it.word !== it.kana ? `<div class="jp muted">${esc(it.kana)}</div>` : ''}<div class="romaji">${esc(toRomaji(it.kana))}</div><div class="wc-mean">${esc(it.meaning)}</div></div>`;
  if (it.type === 'kanji' && opts.ctx) return kanjiCard(it, opts.ctx, opts.lesson, { i: opts.i });
  if (it.type === 'kanji') return `<div class="tcard kcard"><div class="kc-ch jp">${esc(it.ch)}</div><div class="kc-mean">${esc(it.meaning)}</div>
      <div class="small muted jp">${it.kun ? '訓 ' + esc(it.kun) : ''} ${it.on ? ' · 音 ' + esc(it.on) : ''}</div>${kanjiMnemo(it)}</div>`;
  if (it.type === 'grammar') return grammarPanel(it, f) + (it.note ? `<p class="gp-note small">${esc(it.note)}</p>` : '');
  if (it.type === 'kana') return kanaCard(it, i);
  return '';
}

function promptHtml(q, f) {
  const p = q.prompt;
  switch (p.kind) {
    case 'word': return `<div class="q-big jp">${esc(p.word)}</div>${!p.hideKana && p.kana !== p.word ? `<div class="jp muted">${esc(p.kana)}</div>` : ''}<div class="q-ask">${q.qtype === 'reading' ? (q.input === 'typed' ? 'Type how it is read' : 'How is this read?') : 'What does it mean?'}</div>`;
    case 'meaning': return `<div class="q-big">${esc(p.text)}</div><div class="q-ask">${q.input === 'typed' ? 'Type the Japanese word in kana' : 'Which Japanese word?'}</div>`;
    case 'listen': return `<div class="q-big"><button class="btn listen" data-say="${esc(q.audio)}">🔊 Play again</button></div><div class="q-ask">Listen: what does it mean?</div>`;
    case 'kanji': return `<div class="q-big jp big-k">${esc(p.ch)}</div><div class="q-ask">What does this kanji mean?</div>`;
    case 'kana': return `<div class="q-big jp big-k">${esc(p.ch)}</div><div class="q-ask">How is it read?</div>`;
    case 'kanji-in-word': return `<div class="q-big jp">${esc(p.word).replace(esc(p.ch), `<u>${esc(p.ch)}</u>`)}</div><div class="muted">${esc(p.meaning)}</div><div class="q-ask">${q.input === 'typed' ? 'Type how this word is read' : 'How is this word read?'}</div>`;
    case 'pattern': return `<div class="q-big jp">${esc(p.pattern)}</div><div class="q-ask">What does this pattern mean?</div>`;
    case 'sentence': return `<div class="q-sent jp">${tokensHtml(p.tokens, f)}</div><div class="muted small">${esc(p.en)}</div><div class="q-ask">Which fits the blank?</div>`;
  }
  return '';
}

export function createStudyScreen(ctx, refresh) {
  let st = null; // { mode, title, items, phase: 'teach'|'quiz'|'done', run, last, lesson }

  /** Saves at once. A failure is shown on screen, never swallowed: the trial data must be complete. */
  async function save(event) {
    try { await ctx.session.repo.appendEvents([event]); }
    catch (e) { ctx.saveError = `Your last answer could not be saved (${e.message}). Download a backup from Settings before continuing.`; console.error(e); throw e; }
    ctx.saveError = null; ctx.events.push(event); ctx.onEvent && ctx.onEvent(event);
  }
  const history = () => { const h = {}; ctx.events.forEach(e => { if (e.kind === 'review') (h[e.item] = h[e.item] || []).push(e); }); return h; };

  function start(mode, arg) {
    const cat = ctx.cat, plan = ctx.plan;
    let items, title, teach = false, lesson = null;
    if (mode === 'lesson') {
      lesson = cat.lessonById[arg]; if (!lesson) throw new Error('Unknown lesson ' + arg);
      items = lessonItems(cat, lesson, rand); title = lesson.title; teach = lesson.kind === 'learn' || lesson.kind === 'kana';
    } else if (mode === 'review') { items = plan.due.slice(0, ctx.cfg.planner.reviewBatch); title = 'Reviews'; }
    else if (mode === 'repair') { items = plan.repair.slice(); title = 'Repair: items that keep slipping'; teach = true; }
    else if (mode === 'recap') { items = todaysNew(ctx); title = "Today's recap"; }
    else throw new Error('Unknown study mode');
    const cur = lesson ? lesson.id : null;
    const makerOpts = { readingWords: kid => readingQuestionWords(kid, ctx.links, ctx.kuser, cat, cur), typed: ctx.settings.typedAnswers !== false, listen: ctx.settings.listenQuestions !== false };
    const run = createRun({ cat, items, makerOpts, build: ctx.cfg.app.build, history: history(), rand, newId: ctx.newId, clock: () => Date.now(), slowMs: ctx.cfg.planner.slowAnswerMs, slowTypedMs: ctx.cfg.planner.slowTypedAnswerMs, context: mode, retry: mode !== 'recap' });
    const steps = teachSteps(mode, lesson, items, teach);
    st = { mode, arg, title, items, lesson, run, steps, step: 0, phase: steps.length && items.length ? 'teach' : 'quiz', last: null, startedAt: Date.now(), quizAt: steps.length && items.length ? null : Date.now(), uid: Date.now() };
    if (st.phase === 'teach') st.pendingNarrate = true;
  }

  /** The teaching part, split into V1-style steps. Questions follow as before. */
  function teachSteps(mode, lesson, items, teach) {
    const cat = ctx.cat, of = t => items.map(id => cat.byId[id]).filter(x => x && x.type === t);
    const steps = [];
    if (mode === 'lesson') steps.push({ type: 'intro', title: 'Sensei' });
    if (!teach) return steps;
    if (mode === 'repair') return [{ type: 'cards', title: 'Look again', items: items.map(id => cat.byId[id]).filter(Boolean) }];
    const chunk = (arr, n) => { const out = []; for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n)); return out; };
    chunk(of('kana'), 6).forEach(c => steps.push({ type: 'kana', title: 'New kana', items: c }));
    chunk(of('vocab'), 6).forEach(c => steps.push({ type: 'words', title: 'New words', items: c }));
    if (of('kanji').length) steps.push({ type: 'kanji', title: 'Kanji focus', items: of('kanji') });
    of('grammar').forEach(g => steps.push({ type: 'grammar', title: 'Grammar', g }));
    const pz = orderPuzzles(of('grammar'), rand);
    if (pz.length) steps.push({ type: 'tiles', title: 'Sentence building', puzzles: pz, idx: 0 });
    return steps;
  }

  function stepper() {
    const n = st.steps.length + 2, cur = st.phase === 'teach' ? st.step : st.phase === 'quiz' ? st.steps.length : n - 1;
    const label = st.phase === 'teach' ? st.steps[st.step].title : st.phase === 'quiz' ? 'Questions' : 'Summary';
    return `<div class="stepper">${Array.from({ length: n }, (_, i) => `<span class="${i < cur ? 'done' : i === cur ? 'cur' : ''}"></span>`).join('')}</div>
      <div class="muted small">${esc(label)} · step ${cur + 1} of ${n}</div>`;
  }

  function teachHtml(f) {
    const s = st.steps[st.step], key = `st-${st.uid}-${st.step}`;
    const lid = st.lesson && st.lesson.id;
    const next = (label = 'Continue →') => `<div class="row-end">${st.step > 0 ? '<button class="btn ghost" data-act="stepPrev">← Back</button>' : ''}<button class="btn primary" data-act="stepNext">${st.step === st.steps.length - 1 ? 'Start the questions →' : label}</button></div>`;
    switch (s.type) {
      case 'intro': return senseiPanel(key, lessonIntro(st.lesson, ctx.cat)) + next("Let's begin →");
      case 'kana': return senseiPanel(key, kanaScript(s.items), { cls: 'compact' }) + `<div class="word-grid">${s.items.map((k, i) => kanaCard(k, i)).join('')}</div>` + next("I've got these →");
      case 'words': return senseiPanel(key, wordsScript(s.items), { cls: 'compact' }) + `<p class="muted small">Tap 🔊 on a card to hear it again.</p>
        <div class="word-grid">${s.items.map((v, i) => itemCard(v, { furigana: f, ctx, lesson: lid, i })).join('')}</div>` + next("I've read these →");
      case 'kanji': return senseiPanel(key, kanjiScript(s.items), { cls: 'compact' }) + `<div class="kanji-grid">${s.items.map((k, i) => itemCard(k, { ctx, lesson: lid, i })).join('')}</div>` + next();
      case 'grammar': return senseiPanel(key, grammarScript(s.g)) + grammarPanel(s.g, f) + next();
      case 'tiles': return orderHtml(s.puzzles[s.idx], s.idx, s.puzzles.length, f);
      case 'cards': return `<p class="muted">Look at each one again, slowly. Say the words aloud. Then answer a question on each.</p>
        <div class="word-grid">${s.items.map((it, i) => itemCard(it, { furigana: f, ctx, i })).join('')}</div>` + next('Start the questions →');
    }
    return '';
  }
  function goStep(i) {
    hush();
    if (i >= st.steps.length) { st.phase = 'quiz'; st.quizAt = Date.now(); }
    else { st.step = Math.max(0, i); st.pendingNarrate = true; }
    scrollTo(0, 0);
  }

  function render() {
    if (!st) return '<p>Nothing to study.</p>';
    const f = ctx.settings.showFurigana !== false;
    const t = st.lesson ? ctx.cat.themeById[st.lesson.theme] : null;
    const head = `<div class="lesson-head" style="--tc:${esc((t && t.color) || 'var(--accent)')}">
      <a class="back" href="${t ? '#/theme/' + t.id : '#/'}">← ${t ? `${esc(t.icon || '')} Theme ${t.no}` : 'Today'}</a>
      <div class="lh-title">${esc(st.title)}</div>${stepper()}</div>${ctx.saveError ? `<div class="card err">${esc(ctx.saveError)}</div>` : ''}`;
    if (!st.items.length) return head + '<p class="muted">Nothing here right now.</p><a class="btn primary" href="#/">Back to Today</a>';
    if (st.phase === 'teach') {
      const enter = st.shownStep !== st.step; st.shownStep = st.step;
      return head + `<div class="lesson-body ${enter ? 'enter' : ''}" style="--tc:${esc((t && t.color) || 'var(--accent)')}">${teachHtml(f)}</div>`;
    }
    if (st.phase === 'done') return head + st.summary;
    const bar = `<div class="progress"><span style="width:${Math.round(100 * st.run.results.length / Math.max(1, st.run.total))}%"></span></div><div class="muted small q-count">${st.run.results.length} answered · ${st.run.total} questions</div>`;
    if (st.last) {
      const { correct, question: q } = st.last, it = ctx.cat.byId[q.item];
      return head + bar + `<div class="card qcard ${correct ? 'good' : 'bad'} pop"><div class="verdict">${correct ? '✓ Correct' : '✗ Not quite'}</div>
        ${promptHtml(q, f)}${q.input === 'typed'
          ? `<div class="typed-fb">${correct ? '' : `<div>You typed: <span class="jp">${esc(st.last.choice ? fromRomaji(st.last.choice) : '(no answer)')}</span></div>`}<div>Answer: <b class="jp">${esc(q.expected)}</b> <span class="muted">${esc(q.expectedRomaji)}</span>${q.produceWord && q.produceWord !== q.expected ? ` · <span class="jp">${esc(q.produceWord)}</span>` : ''}</div></div>`
          : `<div class="opts">${q.options.map((o, i) => `<div class="opt ${i === q.answer ? 'right' : i === st.last.choice ? 'wrong' : ''} ${q.jpOptions ? 'jp' : ''}">${esc(o)}</div>`).join('')}</div>`}
        <div class="fb-card">${itemCard(it, { furigana: f, ctx, lesson: st.lesson && st.lesson.id })}</div>${!correct ? '<p class="small muted">This one will come back at the end.</p>' : ''}
        <button class="btn primary" data-act="next" autofocus>Next ⏎</button></div>`;
    }
    const q = st.run.next();
    if (!q) { finish(head); return render(); }
    st.q = q;
    if (q.audio && (q.prompt.kind === 'word' || q.prompt.kind === 'kana' || q.prompt.kind === 'listen')) setTimeout(() => speak(q.audio), 150);
    if (q.input === 'typed') return head + bar + `<div class="card qcard">${promptHtml(q, f)}
      <form id="typedForm" autocomplete="off"><input id="typed" class="typed jp" lang="ja" autocapitalize="off" spellcheck="false" placeholder="type in romaji or kana" autofocus>
      <div class="small muted typed-preview jp" id="typedPreview">&nbsp;</div>
      <button class="btn primary" type="submit">Check ⏎</button> <button class="btn" type="button" data-act="dontknow">I don't know</button></form>
      <p class="small muted">Romaji turns into kana as you type: gakkou → がっこう, nn or n' → ん, a hyphen → ー.</p></div>`;
    return head + bar + `<div class="card qcard">${promptHtml(q, f)}<div class="opts">${q.options.map((o, i) => `<button class="opt ${q.jpOptions ? 'jp' : ''}" data-choice="${i}"><span class="key">${i + 1}</span> ${esc(o)}</button>`).join('')}</div></div>`;
  }

  function finish(head) {
    const r = st.run, score = r.score(), first = r.results.filter(x => x.first);
    let extra = '';
    const now = Date.now(), build = ctx.cfg.app.build;
    const sess = makeEvent('session', { mode: st.mode, ...(st.lesson ? { lesson: st.lesson.id } : {}), ms: now - st.startedAt, teachMs: st.quizAt ? st.quizAt - st.startedAt : 0, answers: r.results.length, build }, { newId: ctx.newId, now });
    if (st.mode === 'lesson') {
      const need = st.lesson.kind === 'check' ? ctx.cfg.planner.checkPassScore : ctx.cfg.planner.lessonPassScore;
      const ev = makeEvent('lesson', { lesson: st.lesson.id, score: Math.round(score * 1000) / 1000, n: first.length, build }, { newId: ctx.newId, now });
      save(ev).then(() => save(sess)).then(refresh, () => {});
      extra = score >= need ? `<p>Lesson complete. These items are now in your review schedule.</p>`
        : `<p>Below the ${Math.round(need * 100)}% needed to count this lesson as done. The items are still scheduled for review. <button class="btn" data-act="again">Try the lesson again</button></p>`;
    } else if (r.results.length) save(sess).then(refresh, () => {}); else refresh();
    const missed = [...new Set(r.results.filter(x => !x.correct).map(x => x.item))];
    st.phase = 'done';
    const pctScore = Math.round(score * 100), band = score >= 0.8 ? 'good' : score >= 0.6 ? 'mid' : 'low';
    st.summary = `<div class="card summary pop"><div class="sum-score ${band}"><svg class="ring" viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" class="ring-bg"/><circle cx="60" cy="60" r="52" class="ring-fg" style="stroke-dasharray:${(326.7 * score).toFixed(1)} 326.7"/></svg><div class="ring-num">${pctScore}%</div></div>
      <div class="muted center">${first.filter(x => x.correct).length} of ${first.length} right first time · ${Math.round((Date.now() - st.startedAt) / 60000)} min</div>
      ${senseiLine(score)}${extra}
      ${missed.length ? `<h2>To look at again</h2><div class="word-grid">${missed.map((id, i) => itemCard(ctx.cat.byId[id], { ctx, i })).join('')}</div>` : ''}
      <div class="row-end"><a class="btn primary" href="#/">Back to Today</a></div></div>`;
    return head + st.summary;
  }

  function bind(rerender) {
    const act = a => document.querySelector(`[data-act="${a}"]`);
    bindSensei();
    if (st && st.phase === 'teach' && st.pendingNarrate) {
      st.pendingNarrate = false;
      const key = `st-${st.uid}-${st.step}`;
      if (ctx.settings.senseiAuto !== false && document.querySelector(`[data-narrate="${key}"]`)) setTimeout(() => narrate(key), 250);
    }
    if (act('stepNext')) act('stepNext').onclick = () => { goStep(st.step + 1); rerender(); };
    if (act('stepPrev')) act('stepPrev').onclick = () => { goStep(st.step - 1); rerender(); };
    // sentence-building tiles: practice only, nothing is saved
    const tiles = st && st.phase === 'teach' && st.steps[st.step].type === 'tiles' ? st.steps[st.step] : null;
    if (tiles) {
      const pz = tiles.puzzles[tiles.idx];
      document.querySelectorAll('[data-tile]').forEach(b => b.onclick = () => {
        if (pz.result != null) return;
        const ci = +b.dataset.tile;
        if (b.dataset.where === 'pool') pz.picked.push(ci); else pz.picked = pz.picked.filter(x => x !== ci);
        rerender();
      });
      const finishPz = ok => { pz.result = ok; if (!ok) pz.picked = pz.chunks.map((_, i) => i); speak(surface(pz.ex[0])); rerender(); };
      if (act('tileCheck')) act('tileCheck').onclick = () => finishPz(pz.picked.map(ci => pz.chunks[ci].replace(/\{[^}]*\}|[\[\]]/g, '')).join('') === pz.answer);
      if (act('tileGiveUp')) act('tileGiveUp').onclick = () => finishPz(false);
      if (act('tileSkip')) act('tileSkip').onclick = () => { goStep(st.step + 1); rerender(); };
      if (act('tileNext')) act('tileNext').onclick = () => { if (tiles.idx < tiles.puzzles.length - 1) tiles.idx++; else goStep(st.step + 1); rerender(); };
    }
    if (act('again')) act('again').onclick = () => { start(st.mode, st.arg); rerender(); };
    if (act('next')) act('next').onclick = () => { st.last = null; rerender(); };
    const submitTyped = async text => { const res = st.run.answer(text); st.last = { ...res, choice: text }; try { await save(res.event); } finally { rerender(); } };
    const form = document.getElementById('typedForm');
    if (form) {
      const inp = document.getElementById('typed'), prev = document.getElementById('typedPreview');
      inp.oninput = () => { prev.textContent = fromRomaji(inp.value) || '\u00a0'; };
      form.onsubmit = e => { e.preventDefault(); if (inp.value.trim()) submitTyped(inp.value); };
      act('dontknow').onclick = () => submitTyped('');
      setTimeout(() => inp.focus(), 0);
    }
    document.querySelectorAll('[data-choice]').forEach(b => b.onclick = async () => {
      const choice = +b.dataset.choice, res = st.run.answer(choice);
      st.last = { ...res, choice };
      try { await save(res.event); } finally { rerender(); }
    });
    document.onkeydown = e => {
      if (!st || location.hash.indexOf('#/study') !== 0) return;
      if (st.phase === 'teach') { if (e.key === 'Enter' && act('stepNext') && e.target === document.body) { e.preventDefault(); act('stepNext').click(); } return; }
      if (st.last && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); act('next') && act('next').click(); }
      else if (!st.last && /^[1-4]$/.test(e.key) && !document.getElementById('typed')) { const b = document.querySelector(`[data-choice="${+e.key - 1}"]`); b && b.click(); }
    };
  }
  return { start, render, bind, get state() { return st; } };
}

/** Items first answered today (for the recap). */
export function todaysNew(ctx) {
  const first = {}, today = new Date().toDateString();
  ctx.events.forEach(e => { if (e.kind === 'review' && first[e.item] == null) first[e.item] = e.t; });
  return Object.entries(first).filter(([, t]) => new Date(t).toDateString() === today).map(([id]) => id);
}
