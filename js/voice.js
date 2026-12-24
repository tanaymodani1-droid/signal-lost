// Spoken lines. Always on for every team (organisers' choice).
// Plays through Web Audio: the first click or key press on the page unlocks sound in every browser, Safari included,
// and from then on lines can play at any time. The clips are listed in js/media.js (swap for real actors file for file).
window.VOICE = (() => {
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null, gain = null, cur = null, el = null, want = null;
  const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
  const DBG = /[?&]sound/.test(location.search), logs = [];
  function log(m) { logs.push(m); if (logs.length > 8) logs.shift(); console.log('voice: ' + m); diag(); }
  function diag() {
    if (!DBG) return; let d = document.getElementById('sounddbg');
    if (!d) { d = document.createElement('div'); d.id = 'sounddbg'; d.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99999;background:#111;color:#fff;font:12px monospace;padding:8px;border:1px solid #444;max-width:420px;white-space:pre-wrap'; document.body.appendChild(d); const b = document.createElement('button'); b.textContent = 'Play test line'; b.style.cssText = 'display:block;margin-top:6px'; b.addEventListener('click', () => play('meera', 0)); d.appendChild(b); d.appendChild(document.createElement('pre')); }
    d.querySelector('pre').textContent = 'web audio: ' + (ctx ? ctx.state : 'none') + ' · loaded ' + Object.keys(bufs).length + '\n' + logs.join('\n');
  }
  const bufs = {}, list = id => ((window.MEDIA && window.MEDIA[id]) || {}).voice || [];
  function unlock() {
    if (!ctx && AC) { try { ctx = new AC(); gain = ctx.createGain(); gain.gain.value = 1; gain.connect(ctx.destination); } catch (e) { ctx = null; } }
    if (ctx && ctx.state !== 'running') ctx.resume().catch(() => { });
    if (ctx) { const b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(0); }
    // HTML audio fallback, also unlocked inside the gesture
    if (!el) { el = new Audio(); el.preload = 'auto'; el.src = SILENT; el.play().then(() => log('html audio unlocked')).catch(e => log('html unlock: ' + e.name)); }
    preload(); diag();
  }
  ['pointerdown', 'touchstart', 'keydown', 'click'].forEach(ev => addEventListener(ev, unlock, { capture: true, passive: true }));
  function load(src) {
    if (bufs[src]) return bufs[src];
    return (bufs[src] = fetch(src).then(r => { if (!r.ok) throw new Error(src + ' ' + r.status); return r.arrayBuffer(); })
      .then(a => new Promise((ok, no) => ctx.decodeAudioData(a, ok, no))).catch(e => { log('load ' + src.split('/').pop() + ': ' + (e && (e.message || e.name))); delete bufs[src]; return null; }));
  }
  function preload() { if (!ctx) return; ['meera', 'vikram', 'vivek', 'kabir', 'tanya', 'sana'].forEach(id => list(id).forEach(load)); }
  function stop() { want = null; if (cur) { try { cur.stop(); } catch (e) { } cur = null; } if (el) el.pause(); }
  function play(id, i) {
    stop(); const src = list(id)[i]; if (!src) return;
    const token = want = {};
    if (ctx) {
      if (ctx.state !== 'running') ctx.resume().catch(() => { });
      load(src).then(buf => {
        if (want !== token) return;
        if (buf && ctx.state === 'running') { const s = ctx.createBufferSource(); s.buffer = buf; s.connect(gain); s.start(0); cur = s; log('play ' + src.split('/').pop() + ' (web audio)'); }
        else html(src, buf ? 'ctx ' + ctx.state : 'decode failed');
      });
    } else html(src, 'no web audio');
  }
  function html(src, why) {
    if (!el) el = new Audio(); el.src = src;
    el.play().then(() => log('play ' + src.split('/').pop() + ' (html, ' + why + ')')).catch(e => log('BLOCKED ' + src.split('/').pop() + ': ' + e.name + ' (' + why + ')'));
  }
  function tapeLine(canvas, i) { if (!canvas || canvas.dataset.voice !== '1') return; if (canvas._vl === i) return; canvas._vl = i; if (i >= 0) play('meera', i); }
  return { play, stop, tapeLine, unlock, set() { }, get on() { return true; } };
})();
