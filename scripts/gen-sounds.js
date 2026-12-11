// Génère les sons cristallins d'Olos (création originale : partiels inharmoniques façon cloche de verre).
const fs = require('fs');
const SR = 22050;
function tone(notes, dur) {
  const n = Math.floor(SR * dur), out = new Float32Array(n);
  notes.forEach(({ f, t0, amp = 1 }) => {
    [[1, 1], [2.756, 0.35], [5.404, 0.15]].forEach(([mul, a]) => {
      for (let i = Math.floor(t0 * SR); i < n; i++) {
        const t = i / SR - t0, env = Math.min(1, t * 400) * Math.exp(-t * (3 + mul * 1.5));
        out[i] += Math.sin(2 * Math.PI * f * mul * t) * env * a * amp * 0.35;
      }
    });
  });
  return out;
}
function wav(samples) {
  const b = Buffer.alloc(44 + samples.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + samples.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((s, i) => b.writeInt16LE(Math.max(-1, Math.min(1, s)) * 32767, 44 + i * 2));
  return b;
}
const out = 'assets/sounds/';
fs.writeFileSync(out + 'tap.wav', wav(tone([{ f: 1318.5, t0: 0 }], 0.9)));
fs.writeFileSync(out + 'ok.wav', wav(tone([{ f: 880, t0: 0 }, { f: 1108.7, t0: 0.12 }, { f: 1318.5, t0: 0.24 }], 1.4)));
fs.writeFileSync(out + 'warn.wav', wav(tone([{ f: 659.3, t0: 0 }, { f: 587.3, t0: 0.16 }], 1.1)));
fs.writeFileSync(out + 'absorb.wav', wav(tone([{ f: 1568, t0: 0 }, { f: 1318.5, t0: 0.08 }, { f: 1046.5, t0: 0.16 }, { f: 784, t0: 0.24 }], 1.3)));
fs.writeFileSync(out + 'scan.wav', wav(tone([{ f: 523.3, t0: 0, amp: 0.7 }, { f: 784, t0: 0.3, amp: 0.7 }, { f: 1046.5, t0: 0.6, amp: 0.7 }], 1.6)));
