/*
 * Narration for V2: Hoshi-sensei's mixed English/Japanese scripts, read one segment at a time.
 * Adapted from V1's src/voice.js (V1's file is not changed). Differences: no V1 profile settings,
 * clip and server paths are relative to the V2 page (../audio, ../tts) so the app also works on
 * a static website, and the browser's own voice is the last fallback.
 * Japanese uses Kokoro's jf_alpha voice, Sensei's English uses af_heart (same clip names as V1).
 */
import { clipKey } from './ui.js';

const has = typeof window !== 'undefined' && 'speechSynthesis' in window;
const KOKORO = { ja: 'jf_alpha', en: 'af_heart' };
let jaVoice = null, enVoice = null;

function pickVoices() {
  if (!has) return;
  const all = speechSynthesis.getVoices();
  const score = (v, lang) => (/premium/i.test(v.name) ? 60 : 0) + (/enhanced|neural|natural|online/i.test(v.name) ? 45 : 0) + (/siri/i.test(v.name) ? 40 : 0) + (/^Google/i.test(v.name) ? 35 : 0)
    + (lang === 'en' && /Ava|Samantha|Allison|Aria|Jenny|Serena|Karen|Moira|Tessa|Daniel/i.test(v.name) ? 12 : 0)
    - (/Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Wobble|Zarvox|Trinoids|Whisper|Good News|Jester|Organ|Superstar|Ralph|Fred|Junior/i.test(v.name) ? 80 : 0);
  jaVoice = all.filter(v => /^ja/i.test(v.lang)).sort((a, b) => score(b, 'ja') - score(a, 'ja'))[0] || null;
  enVoice = all.filter(v => /^en/i.test(v.lang)).sort((a, b) => score(b, 'en') - score(a, 'en'))[0] || null;
}
if (has) { pickVoices(); speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', pickVoices); }

let token = 0, watchdog = null, audio = null, playing = null;

export function stop() {
  token++; clearTimeout(watchdog);
  if (has) speechSynthesis.cancel();
  if (audio) { audio.onended = audio.onerror = null; audio.pause(); audio = null; }
  const p = playing; playing = null;
  if (p && p.onEnd) p.onEnd(true);
}

function sayBrowser(seg, onstart, done) {
  if (!has) { done(); return; }
  const u = new SpeechSynthesisUtterance(seg.s);
  if (seg.lang === 'ja') { u.lang = 'ja-JP'; u.rate = 0.92; if (jaVoice) u.voice = jaVoice; }
  else { u.lang = (enVoice && enVoice.lang) || 'en-US'; if (enVoice) u.voice = enVoice; u.pitch = 1.05; }
  u.onstart = onstart; u.onend = done; u.onerror = done;
  clearTimeout(watchdog); watchdog = setTimeout(done, 2500 + seg.s.length * (seg.lang === 'ja' ? 260 : 110));
  speechSynthesis.speak(u);
}

function sayClip(seg, my, onstart, done) {
  const voice = seg.voice || KOKORO[seg.lang === 'ja' ? 'ja' : 'en'], t = seg.s.trim();
  const urls = ['../audio/' + clipKey(voice, t) + '.mp3', '../tts?v=' + voice + '&t=' + encodeURIComponent(t)];
  const tryNext = () => {
    if (my !== token) return;
    const url = urls.shift();
    if (!url) { sayBrowser(seg, onstart, done); return; }
    const a = new Audio(url); audio = a;
    a.onplaying = () => { clearTimeout(watchdog); onstart(); };
    a.onended = done;
    a.onerror = () => { a.onerror = null; tryNext(); };
    a.play().catch(err => { if (err && err.name === 'NotAllowedError') done(); else if (a.onerror) { a.onerror = null; tryNext(); } });
  };
  tryNext();
}

/** Speak segments [{lang:'ja'|'en', s, pause}] in order. onSeg(i) fires as each one starts. */
export function queue(segs, opts = {}) {
  stop();
  const my = ++token;
  playing = { onEnd: opts.onEnd };
  let i = 0;
  const step = () => {
    if (my !== token) return;
    while (i < segs.length && !String(segs[i].s || '').trim()) i++;
    if (i >= segs.length) { const p = playing; playing = null; p && p.onEnd && p.onEnd(false); return; }
    const seg = segs[i], idx = i; i++;
    let finished = false;
    const done = () => { if (finished || my !== token) return; finished = true; clearTimeout(watchdog); setTimeout(step, seg.pause != null ? seg.pause : (seg.lang === 'ja' ? 260 : 120)); };
    sayClip(seg, my, () => opts.onSeg && opts.onSeg(idx, seg), done);
  };
  setTimeout(step, 60);
  return true;
}

/** Split mixed narration into English and Japanese runs (as V1 does, so the saved clips match). */
const JA = /([々぀-ヿ㐀-䶿一-鿿～〜ー・「」『』、。！？][々぀-ヿ㐀-䶿一-鿿～〜ー・「」『』、。！？…\s]*)/;
export function split(text) {
  const out = [];
  String(text).split(JA).forEach((p, i) => {
    if (!p) return;
    if (i % 2 === 1) { const t = p.trim(); out.push({ lang: 'ja', s: ({ 'は': 'わ', 'へ': 'え', 'を': 'お' })[t] || t, d: p }); return; }
    const parts = p.split(/(?<=[.!?:])\s+/);
    parts.forEach((sent, j) => { if (sent) out.push({ lang: 'en', s: /[a-z0-9]/i.test(sent) ? sent : '', d: sent + (j < parts.length - 1 ? ' ' : '') }); });
  });
  return out;
}

/** Hoshi-sensei's avatar (from V1). */
export const avatar = (cls = '') => `<svg class="sensei-svg ${cls}" viewBox="0 0 100 100" aria-hidden="true">
  <circle cx="50" cy="50" r="50" class="sv-bg"/>
  <path d="M20 100 C22 80 34 74 50 74 C66 74 78 80 80 100 Z" class="sv-coat"/>
  <path d="M42 75 L50 86 L58 75 Z" class="sv-shirt"/>
  <rect x="45" y="66" width="10" height="10" rx="4" class="sv-skin"/>
  <circle cx="50" cy="22" r="11" class="sv-hair"/>
  <ellipse cx="50" cy="50" rx="27" ry="28" class="sv-hair"/>
  <ellipse cx="50" cy="53" rx="22" ry="24" class="sv-skin"/>
  <path d="M27 50 C28 33 40 27 52 28 C64 29 74 36 73 50 C66 42 58 38 50 40 C42 38 34 42 27 50 Z" class="sv-hair"/>
  <polygon points="64,13 66,18 71,18 67,21 69,26 64,23 59,26 61,21 57,18 62,18" class="sv-star"/>
  <circle cx="41" cy="54" r="6.5" class="sv-glass"/><circle cx="59" cy="54" r="6.5" class="sv-glass"/><path d="M47.5 54 H52.5" class="sv-glass"/>
  <circle cx="41" cy="54.5" r="2" class="sv-eye"/><circle cx="59" cy="54.5" r="2" class="sv-eye"/>
  <circle cx="35" cy="63" r="3" class="sv-blush"/><circle cx="65" cy="63" r="3" class="sv-blush"/>
  <path d="M44 66 Q50 71 56 66" class="sv-mouth"/>
</svg>`;
