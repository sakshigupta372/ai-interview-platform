// Interviewer voice: a "Natural" browser voice when there is one (Microsoft
// Edge), otherwise MP3 from same-origin /api/speak. speechSynthesis can hang
// with no audio, so every utterance is guarded by timeouts.

export const EL_KEY = "nexus_elevenlabs_key";
export function loadElevenLabsKey() {
  return typeof window !== "undefined" ? sessionStorage.getItem(EL_KEY) || "" : "";
}
export function saveElevenLabsKey(k) {
  sessionStorage.setItem(EL_KEY, k);
}

export function getVoiceId() {
  return "TxGEqnHWrfWFTfGW9XjX";
}

const SILENT_WAV =
  "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

let audioCtx = null;
let silentOsc = null;
let bufferSource = null;
let player = null;
let speakGen = 0;
let chainGen = 0;
let playChain = Promise.resolve();
let voiceRate = 1;
const audioCache = new Map();

const ACKS = {
  English: ["Mm-hmm.", "Hmm.", "Right."],
  Hindi: ["हम्म।", "अच्छा।"],
  Hinglish: ["Hmm.", "Achha."],
};

function ackList(language) {
  return ACKS[language] || ACKS.English;
}
const SPEED_KEY = "nexus_voice_speed";

export function getVoiceSpeed() {
  return voiceRate;
}

const SPEEDS = [1, 1.15, 1.3];

function normalizeSpeed(rate) {
  const n = Number(rate);
  return SPEEDS.find((s) => Math.abs(s - n) < 0.02) || 1;
}

export function setVoiceSpeed(rate) {
  const n = normalizeSpeed(rate);
  voiceRate = n;
  if (typeof window !== "undefined") sessionStorage.setItem(SPEED_KEY, String(voiceRate));
  if (player) player.playbackRate = voiceRate;
  if (bufferSource) {
    try { bufferSource.playbackRate.value = voiceRate; } catch {}
  }
}

export function loadVoiceSpeed() {
  if (typeof window === "undefined") return voiceRate;
  voiceRate = normalizeSpeed(sessionStorage.getItem(SPEED_KEY));
  return voiceRate;
}

function getPlayer() {
  if (typeof window === "undefined") return null;
  if (!player) {
    player = new Audio();
    player.preload = "auto";
    player.crossOrigin = "anonymous";
  }
  return player;
}

export function cleanForSpeech(text) {
  return String(text || "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/[_#]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function cancelSpeech() {
  speakGen += 1;
  chainGen += 1;
  playChain = Promise.resolve();
  if (bufferSource) {
    try { bufferSource.stop(); } catch {}
    bufferSource = null;
  }
  if (player) {
    try {
      player.pause();
      player.removeAttribute("src");
      player.load();
    } catch {}
  }
  if (typeof window !== "undefined") {
    try { window.speechSynthesis?.cancel(); } catch {}
  }
}

function ensureAudioContext() {
  if (typeof window === "undefined") return null;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === "suspended") audioCtx.resume();
    if (!silentOsc && audioCtx) {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      gain.gain.value = 0.00001;
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      silentOsc = osc;
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function findNaturalVoice(language) {
  const voices = window.speechSynthesis?.getVoices() || [];
  const natural = voices.filter((v) => /natural/i.test(v.name));
  const langs = language === "Hindi" ? ["hi"] : ["en-in", "en-gb", "en-us"];
  const preferred = language === "Hindi" ? /swara/i : /neerja/i;
  for (const code of langs) {
    const matches = natural.filter((v) => v.lang.toLowerCase().startsWith(code));
    if (matches.length) return matches.find((v) => preferred.test(v.name)) || matches[0];
  }
  return null;
}

/** Speaks with a natural browser voice. Resolves false so the caller can fall back to MP3. */
function speakNatural(text, language, onPlaying) {
  if (typeof window === "undefined" || !window.speechSynthesis) return Promise.resolve(false);
  const voice = findNaturalVoice(language);
  if (!voice) return Promise.resolve(false);
  const synth = window.speechSynthesis;
  return new Promise((resolve) => {
    let done = false;
    let startTimer = null;
    let endTimer = null;
    const finish = (ok) => {
      if (done) return;
      done = true;
      clearTimeout(startTimer);
      clearTimeout(endTimer);
      resolve(ok);
    };
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = voiceRate;
    u.onstart = () => { clearTimeout(startTimer); onPlaying?.(); };
    u.onend = () => finish(true);
    // Being cancelled is deliberate, so it must not trigger the fallback voice.
    u.onerror = (e) => finish(e.error === "interrupted" || e.error === "canceled");
    startTimer = setTimeout(() => { finish(false); synth.cancel(); }, 4000);
    endTimer = setTimeout(() => { finish(true); synth.cancel(); }, 6000 + text.length * 130);
    synth.resume();
    synth.speak(u);
  });
}

/** Must run inside a click. Unlocks HTMLAudio + WebAudio. */
export function unlockSpeech() {
  if (typeof window === "undefined") return;
  const ctx = ensureAudioContext();
  const el = getPlayer();
  if (el) {
    el.muted = false;
    el.volume = 1;
    try {
      el.src = SILENT_WAV;
      const p = el.play();
      if (p?.then) p.then(() => { try { el.pause(); } catch {} }).catch(() => {});
    } catch {}
  }
  try {
    window.speechSynthesis?.getVoices(); // voices load lazily; ask early
    window.speechSynthesis?.resume();
  } catch {}
  return ctx;
}

export function primeInterviewerVoice() {
  unlockSpeech();
}

export const holdSpeech = primeInterviewerVoice;

async function fetchSpeech(text, language) {
  const key = `${language}|${text}`;
  if (audioCache.has(key)) return audioCache.get(key);

  const res = await fetch("/api/speak", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, language }),
  });
  if (!res.ok) throw new Error(`speak ${res.status}`);
  const buf = await res.arrayBuffer();
  if (!buf.byteLength) throw new Error("empty audio");
  audioCache.set(key, buf);
  if (audioCache.size > 10) audioCache.delete(audioCache.keys().next().value);
  return buf;
}

export function prefetchSpeech(text, language = "English") {
  const cleaned = cleanForSpeech(text);
  if (!cleaned) return;
  fetchSpeech(cleaned, language).catch(() => {});
}

export function warmupAcks(language = "English") {
  ackList(language).forEach((p) => fetchSpeech(p, language).catch(() => {}));
}

function chainPlay(fn) {
  const g = chainGen;
  playChain = playChain.then(async () => {
    if (g !== chainGen) return;
    await fn();
  }).catch(() => {});
  return playChain;
}

/** Instant "Okay" on submit so the gap is not silent. */
export function playAck(language = "English") {
  const phrases = ackList(language);
  const phrase = phrases[Math.floor(Math.random() * phrases.length)];
  const key = `${language}|${phrase}`;
  if (typeof window !== "undefined" && findNaturalVoice(language)) {
    chainPlay(() => speakNatural(phrase, language));
    return;
  }
  const cached = audioCache.get(key);
  if (cached) {
    chainPlay(() => playViaElement(cached));
    return;
  }
  tryBrowserSpeak(phrase, language);
  fetchSpeech(phrase, language).catch(() => {});
}

export function enqueueSpeak(text, language = "English", { onStart, onEnd } = {}) {
  const cleaned = cleanForSpeech(text);
  if (!cleaned) return;
  const g = chainGen;
  chainPlay(async () => {
    if (g !== chainGen) return;
    onStart?.();
    try {
      if (await speakNatural(cleaned, language)) return;
      if (g !== chainGen) return;
      const buf = await fetchSpeech(cleaned, language);
      if (g !== chainGen) return;
      let ok = await playViaElement(buf);
      if (!ok && g === chainGen) {
        try { ok = await playViaContext(buf); } catch {}
      }
      if (!ok && g === chainGen) tryBrowserSpeak(cleaned, language);
    } catch (e) {
      console.warn("enqueueSpeak:", e.message);
      if (g === chainGen) tryBrowserSpeak(cleaned, language);
    } finally {
      if (g === chainGen) onEnd?.();
    }
  });
}

export function flushSpokenSentences(fullText, spokenUpTo, language, hooks, { final = false } = {}) {
  const text = String(fullText || "");
  let start = Math.max(0, spokenUpTo || 0);
  if (start > text.length) start = text.length;
  const rest = text.slice(start);
  if (!rest) return start;
  if (final) {
    if (cleanForSpeech(rest)) enqueueSpeak(rest, language, hooks);
    return text.length;
  }
  const match = rest.match(/^[\s\S]{8,}?[.!?…](\s|$)/);
  if (!match) return start;
  enqueueSpeak(match[0], language, hooks);
  return start + match[0].length;
}

function playViaElement(arrayBuffer, onPlaying) {
  const el = getPlayer();
  if (!el) return Promise.resolve(false);
  const url = URL.createObjectURL(new Blob([arrayBuffer], { type: "audio/mpeg" }));
  return new Promise((resolve) => {
    const finish = (ok) => {
      el.onended = null;
      el.onerror = null;
      el.onplaying = null;
      URL.revokeObjectURL(url);
      resolve(ok);
    };
    try { el.pause(); } catch {}
    el.muted = false;
    el.volume = 1;
    el.playbackRate = voiceRate;
    el.onplaying = () => onPlaying?.();
    el.onended = () => finish(true);
    el.onerror = () => finish(false);
    el.src = url;
    const p = el.play();
    el.playbackRate = voiceRate;
    if (p?.catch) {
      p.catch((err) => {
        console.warn("audio.play():", err?.message || err);
        finish(false);
      });
    }
  });
}

async function playViaContext(arrayBuffer) {
  const ctx = ensureAudioContext();
  if (!ctx) return false;
  if (ctx.state === "suspended") await ctx.resume();
  const audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
  if (bufferSource) {
    try { bufferSource.stop(); } catch {}
  }
  const src = ctx.createBufferSource();
  src.buffer = audioBuffer;
  src.playbackRate.value = voiceRate;
  src.connect(ctx.destination);
  bufferSource = src;
  return new Promise((resolve) => {
    src.onended = () => {
      if (bufferSource === src) bufferSource = null;
      resolve(true);
    };
    try {
      src.start();
    } catch {
      bufferSource = null;
      resolve(false);
    }
  });
}

function pickBrowserVoice(language) {
  const s = window.speechSynthesis;
  const voices = s.getVoices();
  if (!voices.length) return null;
  const langs = language === "Hindi" ? ["hi-IN", "hi"] : ["en-IN", "en-GB", "en-US"];
  let best = null;
  let bestScore = -1;
  for (const v of voices) {
    let score = 0;
    if (langs.some((code) => v.lang.toLowerCase().startsWith(code.toLowerCase()))) score += 5;
    if (/natural|neural|google|premium/i.test(v.name)) score += 3;
    if (/neerja|prabhat|swara|heera|ravi/i.test(v.name)) score += 4;
    if (score > bestScore) { best = v; bestScore = score; }
  }
  return bestScore > 0 ? best : null;
}

function tryBrowserSpeak(text, language) {
  const s = typeof window !== "undefined" ? window.speechSynthesis : null;
  if (!s) return;
  const utter = () => {
    try {
      s.cancel();
      s.resume();
      const u = new SpeechSynthesisUtterance(text);
      const voice = pickBrowserVoice(language);
      if (voice) { u.voice = voice; u.lang = voice.lang; }
      else u.lang = language === "Hindi" ? "hi-IN" : "en-IN";
      u.rate = 0.96;
      u.pitch = 1;
      u.volume = 1;
      s.speak(u);
    } catch {}
  };
  if (s.getVoices().length) utter();
  else {
    s.addEventListener("voiceschanged", utter, { once: true });
    utter();
  }
}

/** Short pieces download much faster than one long clip, so the voice starts sooner. */
function splitForSpeech(text, max = 170) {
  const parts = [];
  for (const sentence of text.match(/[^.!?…।]+[.!?…।]*\s*/g) || [text]) {
    const last = parts.length - 1;
    // The first piece stays on its own so it can start playing right away.
    if (last > 0 && (parts[last] + sentence).length <= max) parts[last] += sentence;
    else parts.push(sentence);
  }
  return parts.map((p) => p.trim()).filter(Boolean);
}

/** `onStart` fires when sound actually begins, so the text can appear with it. */
export async function speak(text, _persona, _elevenLabsKey, { onStart, onEnd } = {}, language = "English") {
  const cleaned = cleanForSpeech(text);
  if (!cleaned) {
    onEnd?.();
    return false;
  }

  const gen = ++speakGen;
  if (bufferSource) {
    try { bufferSource.stop(); } catch {}
    bufferSource = null;
  }
  ensureAudioContext();

  const stillMine = () => gen === speakGen;
  let started = false;
  const begin = () => {
    if (started || !stillMine()) return;
    started = true;
    onStart?.();
  };

  try {
    try { window.speechSynthesis?.cancel(); } catch {}
    if (await speakNatural(cleaned, language, begin)) {
      if (stillMine()) onEnd?.();
      return true;
    }
    if (!stillMine()) return;
    // Download every piece at once, then play them in order.
    const parts = splitForSpeech(cleaned);
    const clips = parts.map((part) => fetchSpeech(part, language));
    clips.forEach((clip) => clip.catch(() => {}));
    let ok = true;
    for (let i = 0; i < clips.length; i++) {
      const buf = await clips[i];
      if (!stillMine()) return;
      ok = await playViaElement(buf, begin);
      if (!ok && stillMine()) {
        try { begin(); ok = await playViaContext(buf); } catch (e) {
          console.warn("AudioContext TTS:", e.message);
        }
      }
      if (!stillMine()) return;
      if (!ok) {
        begin();
        tryBrowserSpeak(parts.slice(i).join(" "), language);
        break;
      }
    }
    onEnd?.();
    return ok;
  } catch (e) {
    console.warn("TTS failed:", e.message);
    if (stillMine()) {
      begin();
      tryBrowserSpeak(cleaned, language);
      onEnd?.();
    }
    return false;
  }
}
