// Spoken lines. Always on for every team (organisers' choice); the opening starts after the Start click, so browsers allow sound.
// The clips are listed in js/media.js, so real actors' recordings can replace them file for file.
window.VOICE = (() => {
  let on = true, cur = null;
  const list = id => ((window.MEDIA && window.MEDIA[id]) || {}).voice || [];
  function stop() { if (cur) { cur.pause(); cur = null; } }
  function play(id, i) { stop(); if (!on) return; const src = list(id)[i]; if (!src) return; cur = new Audio(src); cur.play().catch(() => { }); }
  function tapeLine(canvas, i) { if (!canvas || canvas.dataset.voice !== '1') return; if (canvas._vl === i) return; canvas._vl = i; if (i >= 0) play('meera', i); }
  function set() { on = true; }
  return { play, stop, tapeLine, set, get on() { return on; } };
})();
