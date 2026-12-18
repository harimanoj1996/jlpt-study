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

const STATE_LABEL = { taught: 'taught', coming: 'coming later', 'not-in-course': 'not in course words yet' };
const KIND_LABEL = { matched: '', 'sound-change': 'sound change', special: 'special whole-word reading', unlisted: 'reading not in the kanji list', unknown: '' };

/** Kanji card: meaning, parts + story, on/kun readings with this user's state, and 2–4 curriculum words. */
export function kanjiCard(it, ctx, lesson = null) {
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
  return `<div class="tcard kcard"><div class="tc-main jp big-k">${esc(it.ch)}</div><div class="tc-mean">${esc(it.meaning)}</div>
    ${m ? `<div class="mn">${m.pic ? esc(m.pic) + ' ' : ''}<b>${esc(m.parts)}</b><br>${esc(m.story).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>')}</div>` : ''}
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
  const f = opts.furigana !== false;
  if (it.type === 'vocab') return `<div class="tcard"><div class="tc-main jp">${esc(it.word)} ${speakBtn(it.kana)}</div>${it.word !== it.kana ? `<div class="tc-kana jp">${esc(it.kana)} <span class="muted small">${esc(toRomaji(it.kana))}</span></div>` : ''}<div class="tc-mean">${esc(it.meaning)}</div>${opts.ctx ? wordKanjiLine(it, opts.ctx, opts.lesson) : ''}${opts.status ? `<div class="small muted">${esc(STATUS_LABEL[opts.status] || opts.status)}</div>` : ''}</div>`;
  if (it.type === 'kanji' && opts.ctx) return kanjiCard(it, opts.ctx, opts.lesson);
  if (it.type === 'kanji') {
    const m = it.mnemonic;
    return `<div class="tcard"><div class="tc-main jp big-k">${esc(it.ch)}</div><div class="tc-mean">${esc(it.meaning)}</div>
      <div class="small muted jp">${it.kun ? 'kun: ' + esc(it.kun) : ''} ${it.on ? ' · on: ' + esc(it.on) : ''}</div>
      ${m ? `<div class="mn">${m.pic ? esc(m.pic) + ' ' : ''}<b>${esc(m.parts)}</b><br>${esc(m.story).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>')}</div>` : ''}</div>`;
  }
  if (it.type === 'grammar') return `<div class="tcard"><div class="tc-main jp">${esc(it.pattern)}</div><div class="tc-mean">${esc(it.meaning)}</div>
    <div class="small jp">${esc(it.form || '')}</div><p class="small">${esc(it.note || '')}</p>
    ${it.examples.slice(0, 3).map(e => `<div class="ex"><span class="jp">${markupHtml(e[0], f)}</span> ${speakBtn(e[0].replace(/\{[^}]*\}|[\[\] ]/g, ''))}<div class="small muted">${esc(e[1])}</div></div>`).join('')}</div>`;
  if (it.type === 'kana') return `<div class="tcard"><div class="tc-main jp big-k">${esc(it.ch)} ${speakBtn(it.mcqOnly ? '' : it.ch)}</div><div class="tc-mean">${esc(it.ro)}</div>${it.mn ? `<div class="mn">${esc(it.pic || '')} ${esc(it.mn)}</div>` : ''}</div>`;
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
    st = { mode, arg, title, items, lesson, run, phase: teach && items.length ? 'teach' : 'quiz', last: null, startedAt: Date.now(), quizAt: teach && items.length ? null : Date.now() };
  }

  function render() {
    if (!st) return '<p>Nothing to study.</p>';
    const f = ctx.settings.showFurigana !== false;
    const head = `<p><a href="#/">← Today</a></p><h1>${esc(st.title)}</h1>${ctx.saveError ? `<div class="card err">${esc(ctx.saveError)}</div>` : ''}`;
    if (!st.items.length) return head + '<p class="muted">Nothing here right now.</p><a class="btn primary" href="#/">Back to Today</a>';
    if (st.phase === 'teach') {
      return head + `<p class="muted">${st.mode === 'repair' ? 'Look at each one again, slowly. Say the words aloud. Then answer a question on each.' : `${st.items.length} new items. Read each card and listen; then answer a question on each.`}</p>
        <div class="tgrid">${st.items.map(id => itemCard(ctx.cat.byId[id], { furigana: f, ctx, lesson: st.lesson && st.lesson.id })).join('')}</div>
        <button class="btn primary" data-act="begin">I've studied these: start questions</button>`;
    }
    if (st.phase === 'done') return head + st.summary;
    const bar = `<div class="progress"><span style="width:${Math.round(100 * st.run.results.length / Math.max(1, st.run.total))}%"></span></div>`;
    if (st.last) {
      const { correct, question: q } = st.last, it = ctx.cat.byId[q.item];
      return head + bar + `<div class="card qcard ${correct ? 'good' : 'bad'}"><div class="verdict">${correct ? '✓ Correct' : '✗ Not quite'}</div>
        ${promptHtml(q, f)}${q.input === 'typed'
          ? `<div class="typed-fb">${correct ? '' : `<div>You typed: <span class="jp">${esc(st.last.choice ? fromRomaji(st.last.choice) : '(no answer)')}</span></div>`}<div>Answer: <b class="jp">${esc(q.expected)}</b> <span class="muted">${esc(q.expectedRomaji)}</span>${q.produceWord && q.produceWord !== q.expected ? ` · <span class="jp">${esc(q.produceWord)}</span>` : ''}</div></div>`
          : `<div class="opts">${q.options.map((o, i) => `<div class="opt ${i === q.answer ? 'right' : i === st.last.choice ? 'wrong' : ''} ${q.jpOptions ? 'jp' : ''}">${esc(o)}</div>`).join('')}</div>`}
        ${itemCard(it, { furigana: f, ctx, lesson: st.lesson && st.lesson.id })}${!correct ? '<p class="small muted">This one will come back at the end.</p>' : ''}
        <button class="btn primary" data-act="next" autofocus>Next ⏎</button></div>`;
    }
    const q = st.run.next();
    if (!q) return finish(head);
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
    st.summary = `<div class="card"><div class="big">${Math.round(score * 100)}%</div><div class="muted">${first.filter(x => x.correct).length} of ${first.length} right first time · ${Math.round((Date.now() - st.startedAt) / 60000)} min</div>${extra}
      ${missed.length ? `<h2>To look at again</h2><div class="tgrid">${missed.map(id => itemCard(ctx.cat.byId[id], { ctx })).join('')}</div>` : ''}
      <a class="btn primary" href="#/">Back to Today</a></div>`;
    return head + st.summary;
  }

  function bind(rerender) {
    const act = a => document.querySelector(`[data-act="${a}"]`);
    if (act('begin')) act('begin').onclick = () => { st.phase = 'quiz'; st.quizAt = Date.now(); rerender(); };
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
