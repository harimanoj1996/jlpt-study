/* Small rendering helpers shared by the screens. */
import { parse } from '../core/learn/text.js';
import { stop as stopNarration } from './voice.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const n = x => Number(x).toLocaleString('en-GB');

/** Tokens (from text.js) → HTML with furigana. showFurigana false hides readings. */
export function tokensHtml(tokens, showFurigana = true) {
  return tokens.map(t => t.blank ? '<span class="blank">＿＿＿</span>'
    : t.r && showFurigana ? `<ruby>${esc(t.t)}<rt>${esc(t.r)}</rt></ruby>` : esc(t.t)).join('');
}
export const markupHtml = (m, f = true) => tokensHtml(parse(m), f);

/** Saved clip name. FNV-1a over UTF-8 of 'voice|text'; must match clip_key() in tts/server.py and src/voice.js. */
export function clipKey(voice, text) {
  let h = 0x811c9dc5;
  for (const b of new TextEncoder().encode(voice + '|' + text)) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; }
  return voice + '-' + h.toString(16).padStart(8, '0');
}

/**
 * Kokoro voice: a saved clip in ../audio first (works on a static website too), then the
 * local server (makes missing clips), then the browser's own Japanese voice.
 * Paths are relative so the app works at any address, e.g. a GitHub Pages project site.
 */
let audio = null;
export function speak(text) {
  if (!text) return;
  try { stopNarration(); } catch (e) { }
  try { if (audio) audio.pause(); } catch (e) { }
  try { speechSynthesis.cancel(); } catch (e) { }
  const urls = ['../audio/' + clipKey('jf_alpha', text) + '.mp3', '../tts?v=jf_alpha&t=' + encodeURIComponent(text)];
  const attempt = i => {
    if (i >= urls.length) {
      if (!('speechSynthesis' in window)) return;
      const u = new SpeechSynthesisUtterance(text); u.lang = 'ja-JP'; speechSynthesis.speak(u);
      return;
    }
    const a = audio = new Audio(urls[i]);
    a.play().catch(() => { if (audio === a) attempt(i + 1); });
  };
  attempt(0);
}
export const speakBtn = text => text ? `<button class="btn small-btn" data-say="${esc(text)}" title="Listen">🔊</button>` : '';
