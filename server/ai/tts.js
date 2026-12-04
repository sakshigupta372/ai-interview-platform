const MAX_CHARS = 900;

const LANG = {
  English: "en-IN",
  Hinglish: "en-IN",
  Hindi: "hi",
};

function chunkText(text, size) {
  const words = text.split(/\s+/).filter(Boolean);
  const chunks = [];
  let buf = "";
  for (const w of words) {
    if ((buf + " " + w).trim().length > size) {
      if (buf) chunks.push(buf);
      buf = w;
    } else {
      buf = buf ? `${buf} ${w}` : w;
    }
  }
  if (buf) chunks.push(buf);
  return chunks;
}

async function fetchMp3(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
        Referer: "https://translate.google.com/",
      },
    });
    if (!res.ok) throw new Error(`TTS ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 200) throw new Error("TTS audio too small");
    return buf;
  } finally {
    clearTimeout(t);
  }
}

async function googleTranslateTTS(text, tl) {
  const parts = [];
  for (const chunk of chunkText(text, 180)) {
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(tl)}&q=${encodeURIComponent(chunk)}`;
    parts.push(await fetchMp3(url));
  }
  return Buffer.concat(parts);
}

async function synthesizeSpeech(rawText, language = "English") {
  const text = String(rawText || "").replace(/\s+/g, " ").trim().slice(0, MAX_CHARS);
  if (!text) throw new Error("empty text");
  const tl = LANG[language] || LANG.English;
  try {
    return await googleTranslateTTS(text, tl);
  } catch (first) {
    console.warn("Voice failed, retrying:", first.message);
    return await googleTranslateTTS(text, tl);
  }
}

module.exports = { synthesizeSpeech };
