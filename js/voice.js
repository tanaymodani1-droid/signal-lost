// Spoken lines. Off by default so the room stays quiet; teams turn it on (with headphones) from the top bar.
// The clips are listed in js/media.js, so real actors' recordings can replace them file for file.
window.VOICE = (() => {
  let on = false, cur = null;
  try { on = localStorage.getItem('ns-voice') === '1'; } catch (e) { }
  const list = id => ((window.MEDIA && window.MEDIA[id]) || {}).voice || [];
  function stop() { if (cur) { cur.pause(); cur = null; } }
  function play(id, i) { stop(); if (!on) return; const src = list(id)[i]; if (!src) return; cur = new Audio(src); cur.play().catch(() => { }); }
  function tapeLine(canvas, i) { if (!canvas || canvas.dataset.voice !== '1') return; if (canvas._vl === i) return; canvas._vl = i; if (i >= 0) play('meera', i); }
  function set(v) { on = !!v; try { localStorage.setItem('ns-voice', on ? '1' : '0'); } catch (e) { } if (!on) stop(); document.querySelectorAll('[data-voicebtn]').forEach(b => { b.classList.toggle('on', on); b.querySelector('span').textContent = on ? 'Voices on' : 'Voices off'; }); }
  document.addEventListener('DOMContentLoaded', () => { document.querySelectorAll('[data-voicebtn]').forEach(b => b.addEventListener('click', () => set(!on))); set(on); });
  return { play, stop, tapeLine, set, get on() { return on; } };
})();
