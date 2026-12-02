// Звук без файлов: Web Audio API, громкость 0.2–0.4, только после первого клика.
let ctx: AudioContext | null = null;
let ambient: { stop: () => void } | null = null;
const ac = () => (ctx ??= new AudioContext());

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
  toggle() { muted = !muted; sessionStorage.setItem("ddkg.mute", muted ? "1" : "0"); if (muted) sound.ambientOff(); },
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
};
