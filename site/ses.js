// Pencerenin sesi: yağmur, rüzgâr ve dalga dosya indirmeden cihazda üretilir. Yalnız düğmeye dokununca açılır
let c = null, K = null
function kur() {
  c = new (window.AudioContext ?? window.webkitAudioContext); const n = c.sampleRate * 4, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let p = 0
  for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; p = (p + .02 * w) / 1.02; d[i] = w * .28 + p * 2.2 } for (let i = 0; i < 4000; i++) d[i] = d[i] * i / 4000 + d[n - 4000 + i] * (1 - i / 4000)
  const ana = c.createGain(); ana.gain.value = 0; ana.connect(c.destination)
  const kanal = (tur, f, q, hiz) => { const s = c.createBufferSource(), z = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopEnd = (n - 4000) / c.sampleRate; s.playbackRate.value = hiz; z.type = tur; z.frequency.value = f; z.Q.value = q; g.gain.value = 0; s.connect(z).connect(g).connect(ana); s.start(0, Math.random() * 3); return { z, g } }
  K = { ana, yagmur: kanal('highpass', 1500, .4, 1), dam: kanal('bandpass', 700, .8, .8), ruzgar: kanal('bandpass', 320, 1.3, .6), dalga: kanal('lowpass', 520, .3, .7) }
}
export async function sesAc(a) { if (a && !c) kur(); if (!c) return; if (a) await c.resume(); K.ana.gain.setTargetAtTime(a ? .55 : 0, c.currentTime, .35); if (!a) setTimeout(() => K.ana.gain.value < .02 && c.suspend(), 1800) }
export function sesAyar(t, yag, kar, ruz, deniz) { // her karede: hava değişince ses de yumuşakça değişir
  if (!K || c.state !== 'running') return; const s = (g, v) => g.gain.setTargetAtTime(v, c.currentTime, .4), r = Math.min(1, ruz / 60), y = kar ? 0 : yag, es = .5 + .5 * Math.sin(t * .5) * Math.sin(t * .23 + 1)
  s(K.yagmur.g, y * .5); s(K.dam.g, y * .32); s(K.ruzgar.g, (.05 + r * .9) * (.35 + .65 * es)); K.ruzgar.z.frequency.setTargetAtTime(240 + 380 * r * es, c.currentTime, .5); s(K.dalga.g, deniz ? (.12 + .5 * r) * Math.pow(.5 + .5 * Math.sin(t * .75), 2) : 0)
}
