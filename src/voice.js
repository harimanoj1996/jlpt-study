/* Speech: picks the most natural voices available, speaks Japanese with natural pacing,
   and plays Hoshi-sensei's mixed English/Japanese narration. */
(function () {
  const V = { jaVoice: null, enVoice: null, jaList: [], enList: [], playing: null };
  const has = 'speechSynthesis' in window;
  const prefs = () => (window.Model && window.Model.S && window.Model.S.settings) || {};

  // Higher score = more natural sounding. Premium / neural / online voices first, old compact voices last.
  function score(v, lang) {
    const n = v.name;
    let s = 0;
    if (/premium/i.test(n)) s += 60;
    if (/enhanced|neural|natural|online/i.test(n)) s += 45;
    if (/siri/i.test(n)) s += 40;
    if (/^Google/i.test(n)) s += 35;
    if (lang === 'ja') {
      if (/O-ren|Nanami|Hattori|Kyoko \(Enhanced\)/i.test(n)) s += 15;
      if (/Kyoko/i.test(n)) s += 5;
      if (/Otoya|Keita|Ichiro|Ayumi|Haruka/i.test(n)) s += 3;
    } else {
      if (/Ava|Samantha|Allison|Aria|Jenny|Serena|Karen|Moira|Tessa|Daniel/i.test(n)) s += 12;
      if (/en[-_]US/i.test(v.lang)) s += 4;
      if (/Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Wobble|Zarvox|Trinoids|Whisper|Good News|Jester|Organ|Superstar|Ralph|Fred|Junior|Kathy|Grandma|Grandpa|Rocko|Shelley|Flo|Eddy|Reed|Sandy/i.test(n)) s -= 80;
    }
    if (v.localService === false) s += 5;
    return s;
  }
  function load() {
    if (!has) return;
    const all = speechSynthesis.getVoices();
    V.jaList = all.filter(v => /^ja/i.test(v.lang)).sort((a, b) => score(b, 'ja') - score(a, 'ja'));
    V.enList = all.filter(v => /^en/i.test(v.lang)).sort((a, b) => score(b, 'en') - score(a, 'en'));
    const p = prefs();
    V.jaVoice = V.jaList.find(v => v.name === p.jaVoice) || V.jaList[0] || null;
    V.enVoice = V.enList.find(v => v.name === p.enVoice) || V.enList[0] || null;
  }
  V.load = load;
  if (has) { load(); speechSynthesis.addEventListener ? speechSynthesis.addEventListener('voiceschanged', load) : (speechSynthesis.onvoiceschanged = load); }

  // ---------- Kokoro (local neural voices): jf_alpha for Japanese, af_heart for Sensei ----------
  V.KOKORO = { ja: 'jf_alpha', en: 'af_heart' };
  V.kokoro = null; // null = checking, true = server running, false = not running (pre-made clips may still exist)
  // FNV-1a over UTF-8 of 'voice|text'. Must match clip_key() in tts/server.py
  V.key = function (voice, text) {
    let h = 0x811c9dc5;
    for (const b of new TextEncoder().encode(voice + '|' + text)) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; }
    return voice + '-' + h.toString(16).padStart(8, '0');
  };
  const useKokoro = () => prefs().engine !== 'browser';
  const clipUrls = seg => {
    const voice = seg.voice || (seg.lang === 'ja' ? V.KOKORO.ja : V.KOKORO.en), t = seg.s.trim();
    // the server answers saved clips instantly, so ask it directly; without it, look for a saved file
    return V.kokoro ? ['tts?v=' + voice + '&t=' + encodeURIComponent(t)] : ['audio/' + V.key(voice, t) + '.mp3'];
  };
  V.check = function () {
    const ctl = new AbortController(); setTimeout(() => ctl.abort(), 2500);
    return fetch('tts/health', { signal: ctl.signal, cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => { V.kokoro = !!(j && j.ok); }).catch(() => { V.kokoro = false; })
      .then(() => { document.dispatchEvent(new Event('voice-engine')); return V.kokoro; });
  };
  if (location.protocol.startsWith('http')) V.check(); else V.kokoro = false;
  V.engineName = () => !useKokoro() ? 'browser' : V.kokoro ? 'kokoro' : 'clips';
  const warm = new Set();
  const prefetch = seg => { if (!seg || !seg.s.trim() || !V.kokoro || !useKokoro()) return; const u = clipUrls(seg).pop(); if (!warm.has(u)) { warm.add(u); fetch(u).catch(() => warm.delete(u)); } };

  let token = 0, watchdog = null, audio = null;
  V.stop = function () {
    token++; clearTimeout(watchdog);
    if (has) speechSynthesis.cancel();
    if (audio) { audio.onended = audio.onerror = null; audio.pause(); audio = null; }
    if (V.playing && V.playing.onEnd) { const f = V.playing.onEnd; V.playing = null; f(true); }
    V.playing = null;
  };

  // browser speech for one segment
  function sayBrowser(seg, onstart, done) {
    if (!has) { done(); return; }
    const u = new SpeechSynthesisUtterance(seg.s);
    const p = prefs();
    if (seg.lang === 'ja') {
      u.lang = 'ja-JP'; u.rate = seg.rate || p.rate || 0.92; u.pitch = 1;
      const male = seg.male && V.jaList.find(v => /Otoya|Hattori|Keita|Ichiro|Eddy|Reed|Rocko/i.test(v.name));
      u.voice = male || V.jaVoice || null;
      if (seg.male && !male) u.pitch = 0.7; // no male voice installed: lower the pitch instead
      if (seg.role === 'N') u.pitch = 1.15;
    }
    else { u.lang = (V.enVoice && V.enVoice.lang) || 'en-US'; if (V.enVoice) u.voice = V.enVoice; u.rate = p.senseiRate || 1; u.pitch = 1.05; }
    u.onstart = onstart; u.onend = done; u.onerror = done;
    // some browsers occasionally never fire onend: keep the queue moving
    clearTimeout(watchdog); watchdog = setTimeout(done, 2500 + seg.s.length * (seg.lang === 'ja' ? 260 : 110) / (u.rate || 1));
    speechSynthesis.speak(u);
  }
  // Kokoro clip for one segment: pre-made file first, then the local server, then browser speech
  function sayKokoro(seg, my, onstart, done) {
    const urls = clipUrls(seg);
    const p = prefs();
    const tryNext = () => {
      if (my !== token) return;
      const url = urls.shift();
      if (!url) { sayBrowser(seg, onstart, done); return; }
      const a = new Audio(url); audio = a;
      a.playbackRate = seg.lang === 'ja' ? (seg.rate || p.rate || 0.92) / 0.92 : (p.senseiRate || 1);
      a.preservesPitch = true;
      a.onplaying = () => { clearTimeout(watchdog); onstart(); };
      a.onended = done;
      a.onerror = () => { a.onerror = null; tryNext(); };
      a.play().catch(err => { if (err && err.name === 'NotAllowedError') done(); else if (a.onerror) { a.onerror = null; tryNext(); } });
    };
    tryNext();
  }

  // Speak a queue of segments [{lang:'ja'|'en', s:'text', pause:ms}] one after another.
  V.queue = function (segs, opts = {}) {
    if (!V.available) { opts.onEnd && opts.onEnd(true); return false; }
    V.stop();
    const my = ++token;
    V.playing = { onEnd: opts.onEnd };
    let i = 0;
    const kok = useKokoro() && V.kokoro !== false || (useKokoro() && location.protocol.startsWith('http'));
    if (kok) prefetch(segs.find(x => x.s && x.s.trim()));
    const step = () => {
      if (my !== token) return;
      while (i < segs.length && !segs[i].s.trim()) i++;
      if (i >= segs.length) { const f = V.playing && V.playing.onEnd; V.playing = null; f && f(false); return; }
      const seg = segs[i], idx = i; i++;
      let finished = false;
      const done = () => { if (finished || my !== token) return; finished = true; clearTimeout(watchdog); setTimeout(step, seg.pause != null ? seg.pause : (seg.lang === 'ja' ? 260 : 120)); };
      const onstart = () => { opts.onSeg && opts.onSeg(idx, seg); if (kok) for (let j = i; j < segs.length; j++) if (segs[j].s.trim()) { prefetch(segs[j]); break; } };
      if (kok) sayKokoro(seg, my, onstart, done); else sayBrowser(seg, onstart, done);
    };
    setTimeout(step, 60); // Chrome drops an utterance spoken right after cancel()
    return true;
  };

  // Japanese with natural pacing: split into sentences, small breath between them.
  V.ja = function (text, opts = {}) {
    const parts = String(text).split(/(?<=[。！？!?])/).map(s => s.trim()).filter(Boolean);
    return V.queue(parts.map(s => ({ lang: 'ja', s, rate: opts.rate, pause: 320 })), opts);
  };

  // Split mixed narration into English and Japanese runs.
  const JA = /([々぀-ヿ㐀-䶿一-鿿～〜ー・「」『』、。！？][々぀-ヿ㐀-䶿一-鿿～〜ー・「」『』、。！？…\s]*)/;
  V.split = function (text) {
    const out = [];
    String(text).split(JA).forEach((p, i) => {
      if (!p) return;
      const isJa = i % 2 === 1;
      // a particle on its own is pronounced differently from the kana: は = wa, へ = e, を = o
      if (isJa) { const t = p.trim(); out.push({ lang: 'ja', s: ({ 'は': 'わ', 'へ': 'え', 'を': 'お' })[t] || t, d: p }); return; }
      // English: one utterance per sentence keeps browsers from stalling
      const parts = p.split(/(?<=[.!?:])\s+/);
      parts.forEach((sent, j) => { if (sent) out.push({ lang: 'en', s: /[a-z0-9]/i.test(sent) ? sent : '', d: sent + (j < parts.length - 1 ? ' ' : '') }); });
    });
    return out;
  };

  V.available = has || typeof Audio !== 'undefined';
  window.Voice = V;
})();

/* Hoshi-sensei: avatar and speech bubble */
(function () {
  const SE = {};
  SE.avatar = (cls = '') => `<svg class="sensei-svg ${cls}" viewBox="0 0 100 100" aria-hidden="true">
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
  SE.name = () => (window.SENSEI && window.SENSEI.name) || 'Sensei';
  window.Sensei = SE;
})();
