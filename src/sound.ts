// Звук без файлов: Web Audio API, громкость 0.2–0.4, только после первого клика.
let ctx: AudioContext | null = null;
let ambient: { stop: () => void } | null = null;
/** Тревога: сердцебиение, звон в ушах, «заикающиеся» уведомления. Уровень 0 — плавно стихает. */
let anx: { level: number; timers: number[]; ring: OscillatorNode; ringG: GainNode } | null = null;
function thump(a: AudioContext, at: number, vol: number) {
  const o = a.createOscillator(), g = a.createGain(); o.type = "sine";
  o.frequency.setValueAtTime(70, at); o.frequency.exponentialRampToValueAtTime(38, at + 0.14);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
  o.connect(g).connect(a.destination); o.start(at); o.stop(at + 0.22);
}
let hum: { f: BiquadFilterNode; g: GainNode; mode: "cold" | "mech"; stop: () => void } | null = null;
const ac = () => (ctx ??= new AudioContext());
let rb: OscillatorNode | null = null;

function tone(freq: number, dur: number, vol: number, type: OscillatorType = "sine") {
  try {
    const a = ac(), o = a.createOscillator(), g = a.createGain(), now = a.currentTime;
    o.type = type; o.frequency.value = freq; g.gain.value = 0.0001;
    o.connect(g).connect(a.destination);
    g.gain.exponentialRampToValueAtTime(vol, now + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.start(now); o.stop(now + dur + 0.02);
  } catch { /* нет звука */ }
}
function seq(notes: [number, number, number][], type: OscillatorType = "sine") { notes.forEach(([f, at, d]) => setTimeout(() => tone(f, d, 0.22, type), at)); }
let muted = sessionStorage.getItem("ddkg.mute") === "1";
export const sfx = {
  get muted() { return muted; },
  toggle() { muted = !muted; sessionStorage.setItem("ddkg.mute", muted ? "1" : "0"); if (muted) { sound.ambientOff(); sound.hum(false); sound.anxiety(0); } },
  found() { if (!muted) seq([[988, 0, .12], [1319, 70, .2]]); },          // улика отмечена
  pin() { if (!muted) { tone(180, .12, .35, "triangle"); setTimeout(() => tone(1200, .05, .08, "square"), 40); } }, // карточка на доску
  choose() { if (!muted) seq([[523, 0, .1], [659, 60, .1], [784, 120, .18]], "triangle"); },
  done() { if (!muted) seq([[523, 0, .15], [659, 120, .15], [784, 240, .15], [1047, 360, .45]], "triangle"); }, // глава пройдена
  tick() { if (!muted) tone(1800, .02, .03, "square"); },                 // печать реплики
  ring() { if (!muted) seq([[880, 0, .3], [740, 350, .3]]); },
};
export const sound = {
  notify() { if (muted) return; tone(880, 0.22, 0.3); setTimeout(() => tone(1320, 0.18, 0.2), 90); },
  typing() { tone(2400 + Math.random() * 400, 0.03, 0.05, "square"); },
  ambientOn() {
    if (ambient) return;
    try {
      const a = ac(), len = a.sampleRate * 2, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
      let last = 0; for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3; } // «коричневый» шум — гул кондиционера
      const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      src.buffer = buf; src.loop = true; f.type = "lowpass"; f.frequency.value = 400; g.gain.value = 0.2;
      src.connect(f).connect(g).connect(a.destination); src.start();
      ambient = { stop: () => { try { src.stop(); } catch { /* */ } ambient = null; } };
    } catch { /* нет звука */ }
  },
  ambientOff() { ambient?.stop(); },
  /** «Пустая квартира»: тихий холодный гул. mode=mech — приглушённый, механический (перемотка). */
  hum(on: boolean, mode: "cold" | "mech" = "cold") {
    hum?.stop(); hum = null;
    if (!on || muted) return;
    try {
      const a = ac(), len = a.sampleRate * 2, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
      let last = 0; for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3; }
      const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      src.buffer = buf; src.loop = true; f.type = "lowpass"; f.frequency.value = mode === "mech" ? 160 : 220; g.gain.value = mode === "mech" ? 0.08 : 0.14;
      src.connect(f).connect(g).connect(a.destination); src.start();
      let lfo: OscillatorNode | null = null;
      if (mode === "mech") { lfo = a.createOscillator(); const lg = a.createGain(); lfo.type = "square"; lfo.frequency.value = 6; lg.gain.value = 0.04; lfo.connect(lg).connect(g.gain); lfo.start(); }
      hum = { f, g, mode, stop: () => { try { src.stop(); lfo?.stop(); } catch { /* */ } } };
    } catch { /* нет звука */ }
  },
  anxiety(level: number) {
    if (muted) level = 0;
    if (anx && anx.level === level) return;
    if (anx) { const old = anx; old.timers.forEach(clearTimeout); try { const n = ac().currentTime; old.ringG.gain.cancelScheduledValues(n); old.ringG.gain.setValueAtTime(old.ringG.gain.value, n); old.ringG.gain.linearRampToValueAtTime(0, n + 2.5); old.ring.stop(n + 2.6); } catch { /* */ } anx = null; }
    if (level <= 0) return;
    try {
      const a = ac(), ring = a.createOscillator(), ringG = a.createGain();
      ring.frequency.value = 6800 + level * 500; ringG.gain.value = 0; ring.connect(ringG).connect(a.destination); ring.start();
      ringG.gain.linearRampToValueAtTime(0.004 + level * 0.004, a.currentTime + 4); // звон в ушах нарастает
      const timers: number[] = [];
      const bpm = [0, 96, 124, 152][Math.min(3, level)], beat = 60000 / bpm;
      const heart = () => { const n = ac().currentTime; thump(a, n, 0.18 + level * 0.06); thump(a, n + 0.17, 0.12 + level * 0.04); timers.push(window.setTimeout(heart, beat * (0.92 + Math.random() * 0.16))); };
      heart();
      // «Глюк»: уведомление заикается, звук проваливается вниз
      const glitch = () => {
        const n = ac().currentTime, reps = 2 + Math.floor(Math.random() * (level + 2));
        for (let i = 0; i < reps; i++) { const o = a.createOscillator(), g = a.createGain(); o.type = "square"; o.frequency.setValueAtTime(880 * (1 - i * 0.07), n + i * 0.055); g.gain.setValueAtTime(0.0001, n + i * 0.055); g.gain.exponentialRampToValueAtTime(0.03, n + i * 0.055 + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, n + i * 0.055 + 0.045); o.connect(g).connect(a.destination); o.start(n + i * 0.055); o.stop(n + i * 0.055 + 0.05); }
        if (level >= 2 && Math.random() < 0.5) { const o = a.createOscillator(), g = a.createGain(); o.type = "sawtooth"; o.frequency.setValueAtTime(320, n); o.frequency.exponentialRampToValueAtTime(40, n + 0.6); g.gain.setValueAtTime(0.04, n); g.gain.exponentialRampToValueAtTime(0.0001, n + 0.65); const f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 900; o.connect(f).connect(g).connect(a.destination); o.start(n); o.stop(n + 0.7); }
        timers.push(window.setTimeout(glitch, (5200 - level * 1200) * (0.6 + Math.random() * 0.8)));
      };
      timers.push(window.setTimeout(glitch, 900));
      anx = { level, timers, ring, ringG };
    } catch { /* нет звука */ }
  },
  /** Цифровой сбой: уведомление «заедает», треск, провал вниз. level 1..3 — чем дальше, тем сильнее. */
  glitch(level: number) {
    if (muted || level <= 0) return;
    try {
      const a = ac(), n = a.currentTime, reps = 2 + level * 2;
      for (let i = 0; i < reps; i++) {
        const o = a.createOscillator(), g = a.createGain(), at = n + i * 0.045;
        o.type = "square"; o.frequency.setValueAtTime(i % 2 ? 1320 : 880 * (1 - i * 0.06), at);
        g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.035, at + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.03);
        o.connect(g).connect(a.destination); o.start(at); o.stop(at + 0.035);
      }
      const len = Math.floor(a.sampleRate * 0.12 * level), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (Math.floor(i / 40) % 3 ? 1 : 0.1); // «рваный» треск
      const src = a.createBufferSource(), bp = a.createBiquadFilter(), g = a.createGain();
      src.buffer = buf; bp.type = "bandpass"; bp.frequency.value = 2400; bp.Q.value = 0.8; g.gain.value = 0.03 + level * 0.012;
      src.connect(bp).connect(g).connect(a.destination); src.start(n + 0.02);
      if (level >= 2) {
        const o = a.createOscillator(), g2 = a.createGain(); o.type = "sawtooth";
        o.frequency.setValueAtTime(420, n + 0.1); o.frequency.exponentialRampToValueAtTime(38, n + 0.1 + 0.25 * level);
        g2.gain.setValueAtTime(0.0001, n + 0.1); g2.gain.exponentialRampToValueAtTime(0.03, n + 0.14); g2.gain.exponentialRampToValueAtTime(0.0001, n + 0.12 + 0.25 * level);
        o.connect(g2).connect(a.destination); o.start(n + 0.1); o.stop(n + 0.2 + 0.25 * level);
      }
    } catch { /* нет звука */ }
  },
  /** Длинный гудок исходящего звонка (425 Гц, 1 с). false — оборвать текущий. */
  ringback(on = true) {
    try { rb?.stop(); } catch { /* */ } rb = null;
    if (!on || muted) return;
    try {
      const a = ac(), n = a.currentTime, o = a.createOscillator(), g = a.createGain();
      o.frequency.value = 425; g.gain.setValueAtTime(0.0001, n); g.gain.exponentialRampToValueAtTime(0.08, n + 0.03);
      g.gain.setValueAtTime(0.08, n + 0.97); g.gain.exponentialRampToValueAtTime(0.0001, n + 1.0);
      o.connect(g).connect(a.destination); o.start(n); o.stop(n + 1.02); rb = o;
    } catch { /* нет звука */ }
  },
  /** Сброс: три коротких «занято». */
  busy() { if (!muted) [0, 330, 660].forEach((at) => setTimeout(() => tone(425, 0.18, 0.08), at)); },
  /** Тимур написал: гул на 2–3 с теплеет — фильтр открывается, звучит мягкий аккорд. На перемотке тот же жест, но глухо. */
  warm() {
    if (muted) return;
    try {
      const a = ac(), now = a.currentTime, mech = hum?.mode === "mech";
      if (hum) { hum.f.frequency.cancelScheduledValues(now); hum.f.frequency.setValueAtTime(hum.f.frequency.value, now); hum.f.frequency.linearRampToValueAtTime(mech ? 300 : 900, now + 0.6); hum.f.frequency.linearRampToValueAtTime(mech ? 160 : 220, now + 2.8); }
      for (const fr of [220, 277, 330]) {
        const o = a.createOscillator(), g = a.createGain(), lp = a.createBiquadFilter();
        o.type = mech ? "square" : "sine"; o.frequency.value = fr; lp.type = "lowpass"; lp.frequency.value = mech ? 500 : 2000;
        g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(mech ? 0.015 : 0.05, now + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);
        o.connect(lp).connect(g).connect(a.destination); o.start(now); o.stop(now + 2.7);
      }
    } catch { /* нет звука */ }
  },
};
