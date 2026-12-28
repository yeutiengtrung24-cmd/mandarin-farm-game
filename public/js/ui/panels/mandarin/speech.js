// Chinese text-to-speech for the Mandarin Bloom. Web Speech API (zh-CN) where the device has a Chinese voice;
// phones often ship without one (or without speechSynthesis at all), so those fall back to a streamed Google
// Translate TTS clip — same trick voice assistants use, no key, plays through a plain <audio> element.
let supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
let streamEl = null;

export function speechSupported() { return supported || typeof Audio !== 'undefined'; }

function stream(text, rate) {
  try {
    const synth = window.speechSynthesis;
    synth?.cancel();
    streamEl?.pause();
    const q = encodeURIComponent(String(text).slice(0, 200));
    const a = new Audio(`https://translate.google.com/translate_tts?ie=UTF-8&client=gtx&tl=zh-CN&q=${q}`);
    a.playbackRate = rate;
    streamEl = a;
    a.play().catch(() => { /* blocked before a gesture: the next tap tries again */ });
    return true;
  } catch { return false; }
}

export function speak(text, { rate = 0.86 } = {}) {
  if (!text) return false;
  if (supported) {
    try {
      const synth = window.speechSynthesis;
      const voices = synth.getVoices();
      const zh = voices.find((v) => v.lang === 'zh-CN') ?? voices.find((v) => v.lang?.startsWith('zh'));
      if (zh) {
        synth.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'zh-CN';
        u.rate = rate;
        u.voice = zh;
        synth.speak(u);
        return true;
      }
      // the voice list is loaded and holds no Chinese: stream instead of staying silent
      if (voices.length) return stream(text, rate);
      // list not loaded yet (first call): try the synthesiser; an error falls back to the stream
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'zh-CN';
      u.rate = rate;
      u.onerror = () => stream(text, rate);
      synth.speak(u);
      return true;
    } catch { /* fall through to the stream */ }
  }
  return stream(text, rate);
}

export function stopSpeak() {
  try { window.speechSynthesis?.cancel(); } catch { /* noop */ }
  try { streamEl?.pause(); } catch { /* noop */ }
}
