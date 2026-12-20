// Synthesised sound: no audio files. Ambient drone, UI blips, gate rumble, scroll whoosh, static, morse.
window.SFX = (() => {
  let ctx = null, master = null, wind = null, windGain = null, droneGain = null, muted = true;
  let noiseBuf = null;

  function init() {
    if (ctx) return;
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.7; master.connect(ctx.destination);
    // white noise buffer
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // drone
    droneGain = ctx.createGain(); droneGain.gain.value = 0; droneGain.connect(master);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.connect(droneGain);
    [55, 55.4, 82.5, 110.3].forEach((f, i) => {
      const o = ctx.createOscillator(); o.type = i % 2 ? 'sawtooth' : 'sine'; o.frequency.value = f;
      const g = ctx.createGain(); g.gain.value = i % 2 ? 0.05 : 0.22; o.connect(g); g.connect(lp); o.start();
    });
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07; const lg = ctx.createGain(); lg.gain.value = 180;
    lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
    droneGain.gain.linearRampToValueAtTime(0.35, ctx.currentTime + 4);
    // wind (scroll whoosh)
    wind = ctx.createBufferSource(); wind.buffer = noiseBuf; wind.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 600; bp.Q.value = 0.8;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    wind.connect(bp); bp.connect(windGain); windGain.connect(master); wind.start();
    wind._bp = bp;
  }

  function env(node, t, a, peak, dec) {
    node.gain.setValueAtTime(0.0001, t);
    node.gain.exponentialRampToValueAtTime(peak, t + a);
    node.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
  }
  function tone(freq, dur = 0.12, type = 'sine', vol = 0.15, when = 0, slide = 0) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
    const g = ctx.createGain(); env(g, t, 0.005, vol, dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur = 0.3, vol = 0.2, f = 1200, q = 0.7, when = 0, type = 'bandpass', sweepTo = 0) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + when;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
    if (sweepTo) fl.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    const g = ctx.createGain(); env(g, t, 0.02, vol, dur);
    s.connect(fl); fl.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur + 0.1);
  }

  return {
    init,
    get ctx() { return ctx; },
    get muted() { return muted; },
    toggle() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.7; return muted; },
    blip() { tone(1400, 0.06, 'square', 0.04); tone(2100, 0.05, 'square', 0.03, 0.04); },
    click() { tone(900, 0.04, 'triangle', 0.08); },
    type() { tone(2400 + Math.random() * 600, 0.015, 'square', 0.015); },
    good() { [660, 880, 1320].forEach((f, i) => tone(f, 0.18, 'triangle', 0.12, i * 0.08)); },
    bad() { tone(220, 0.3, 'sawtooth', 0.1, 0, -120); tone(160, 0.35, 'square', 0.06, 0.05, -60); },
    scan() { for (let i = 0; i < 10; i++) tone(500 + i * 90, 0.08, 'sine', 0.06, i * 0.18); },
    granted() { tone(523, 0.25, 'sine', 0.15); tone(784, 0.4, 'sine', 0.15, 0.15); tone(1046, 0.6, 'sine', 0.12, 0.3); },
    rumble(d = 2.2) { noise(d, 0.5, 90, 1, 0, 'lowpass', 300); tone(45, d, 'sawtooth', 0.12, 0, 20); },
    hiss(d = 1.2) { noise(d, 0.25, 4000, 0.5, 0, 'highpass'); },
    whooshBig() { noise(1.6, 0.45, 200, 1.2, 0, 'bandpass', 3000); },
    static(d = 0.25, vol = 0.12) { noise(d, vol, 2600, 0.4); },
    warn() { tone(880, 0.25, 'square', 0.07); tone(660, 0.25, 'square', 0.07, 0.3); },
    // continuous scroll wind, v = 0..1
    wind(v) {
      if (!ctx || !windGain) return;
      const t = ctx.currentTime;
      windGain.gain.setTargetAtTime(muted ? 0 : Math.min(0.5, v * 0.6), t, 0.08);
      wind._bp.frequency.setTargetAtTime(400 + v * 2600, t, 0.1);
    },
    // Morse playback. Returns total duration seconds.
    morse(word, unit = 0.09) {
      const M = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..' };
      let t = 0; const marks = [];
      for (const ch of word.toUpperCase()) {
        const code = M[ch]; if (!code) { t += unit * 7; continue; }
        for (const s of code) {
          const d = s === '.' ? unit : unit * 3;
          tone(700, d, 'sine', 0.18, t); marks.push([t, d]); t += d + unit;
        }
        t += unit * 2;
      }
      return { dur: t, marks };
    }
  };
})();
