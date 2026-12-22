// Background (dim TV static) and the opening broadcast: the 9 pm bulletin, NO SIGNAL, the empty chair.
window.BG = (() => {
  let c, g, img, on = true, last = 0, level = 0.11;
  function init(el) {
    c = el; g = c.getContext('2d'); c.width = 320; c.height = 180; img = g.createImageData(320, 180);
    requestAnimationFrame(loop);
  }
  function loop(now) {
    requestAnimationFrame(loop);
    if (!on || now - last < 80) return; last = now;
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255 * level; d[i] = v; d[i + 1] = v * 0.98; d[i + 2] = v * 0.94; d[i + 3] = 255; }
    g.putImageData(img, 0, 0);
    const gr = g.createRadialGradient(160, 80, 10, 160, 90, 200); gr.addColorStop(0, 'rgba(40,32,18,.0)'); gr.addColorStop(1, 'rgba(0,0,0,.75)'); g.fillStyle = gr; g.fillRect(0, 0, 320, 180);
  }
  return { init, set(v) { on = !!v; }, level(v) { level = v; } };
})();

window.Intro = (() => {
  const K = window.CASE, $ = id => document.getElementById(id);
  let c, g, t0 = 0, req = null, done = null, castShown = false;
  const T = { title: 2.4, sting: 4.6, tape: 20.6, glitch: 22.0, nosig: 26.0, chair: 27.2 };
  const caps = [[T.chair, 99, 'Meera Kapoor has not been seen since.']];

  function size() { const r = window.devicePixelRatio > 1 ? 1.5 : 1; c.width = Math.round(innerWidth * r); c.height = Math.round(innerHeight * r); }
  function crt(w, h) {
    g.fillStyle = 'rgba(0,0,0,.16)'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
    const v = g.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, h * 0.95); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.8)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
  }
  function frame(now) {
    req = requestAnimationFrame(frame);
    const t = (now - t0) / 1000, w = c.width, h = c.height;
    // draw the broadcast in a 16:9 box, letterboxed
    const bw = Math.min(w, h * 16 / 9), bh = bw * 9 / 16, bx = (w - bw) / 2, by = (h - bh) / 2;
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    g.save(); g.translate(bx, by);
    if (t < T.title) {
      const s = 'PULSE 24  ·  TUESDAY  ·  9:00 PM'; const n = Math.floor(Math.min(1, t / 1.6) * s.length);
      K.txt(g, s.slice(0, n), bw / 2, bh / 2, bh * 0.035, '#eef0f3', K.F.m, 'center', 500);
    } else if (t < T.sting) {
      const k = (t - T.title) / (T.sting - T.title);
      g.fillStyle = '#07080b'; g.fillRect(0, 0, bw, bh);
      g.fillStyle = '#f2b544'; g.fillRect(0, bh * 0.42, bw * Math.min(1, k * 2.5), bh * 0.16);
      if (k > 0.3) { K.txt(g, 'PULSE 24', bw / 2, bh * 0.5, bh * 0.08, '#160f02', K.F.h, 'center', 800); K.txt(g, 'NEWS AT NINE', bw / 2, bh * 0.66, bh * 0.035, '#eef0f3', K.F.m, 'center', 700); }
    } else if (t < T.tape) {
      K.drawTape(g, bw, bh, Math.min(0.999, (t - T.sting) / (T.tape - T.sting)));
    } else if (t < T.glitch) {
      K.drawTape(g, bw, bh, 0.999);
      for (let i = 0; i < 14; i++) { const y = Math.random() * bh, hh = 6 + Math.random() * 40; g.drawImage(c, bx, by + y, bw, hh, (Math.random() - 0.5) * 120, y, bw, hh); }
      g.fillStyle = `rgba(255,255,255,${Math.random() * 0.25})`; g.fillRect(0, 0, bw, bh);
    } else if (t < T.nosig) {
      const bars = ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0']; bars.forEach((col, i) => { g.fillStyle = col; g.fillRect(i * bw / 7, 0, bw / 7 + 1, bh); });
      g.fillStyle = '#000'; g.fillRect(bw * 0.25, bh * 0.4, bw * 0.5, bh * 0.2); K.txt(g, 'NO SIGNAL', bw / 2, bh * 0.5, bh * 0.08, '#fff', K.F.h, 'center', 800);
      const sec = 7 * 60 + 12 + Math.floor((t - T.glitch) * 60); K.txt(g, `21:${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`, bw * 0.96, bh * 0.94, bh * 0.035, '#fff', K.F.m, 'right', 700);
    } else {
      K.drawEmptyChair(g, bw, bh);
      g.fillStyle = '#f2b544'; g.fillRect(bw * 0.04, bh * 0.05, bw * 0.12, bh * 0.06); K.txt(g, 'PULSE 24', bw * 0.1, bh * 0.08, bh * 0.034, '#160f02', K.F.h, 'center', 800);
      g.fillStyle = '#d7263d'; g.fillRect(bw * 0.17, bh * 0.05, bw * 0.07, bh * 0.06); K.txt(g, 'LIVE', bw * 0.205, bh * 0.08, bh * 0.034, '#fff', K.F.h, 'center', 800);
      K.txt(g, '21:11', bw * 0.96, bh * 0.08, bh * 0.035, '#fff', K.F.m, 'right', 700);
      if (t > T.chair + 3.2 && !castShown) showCast();
    }
    g.restore();
    crt(w, h);
    const cap = caps.find(x => t >= x[0] && t < x[1]); $('introcap').textContent = cap ? cap[2] : ''; $('introcap').classList.toggle('on', !!cap && !castShown);
  }
  function showCast() {
    castShown = true; $('introskip').hidden = true; $('introcast').hidden = false;
    requestAnimationFrame(() => $('introcast').classList.add('on'));
  }
  function buildCast() {
    $('cast').innerHTML = K.crew.map(p => `<div class="castc"><canvas width="200" height="200" data-cast="${p.id}"></canvas><b>${p.short}</b><span>${p.role}</span></div>`).join('');
    document.querySelectorAll('[data-cast]').forEach(cv => window.Feed.still(cv, cv.dataset.cast));
    $('phases').innerHTML = K.acts.map(a => `<li><i>${a.n}</i><div><b>${a.name}</b><span>${a.goal}</span></div><em>${a.mins} min</em></li>`).join('');
  }
  return {
    play(cb) {
      done = cb; c = $('introcv'); g = c.getContext('2d'); size(); addEventListener('resize', size);
      buildCast(); $('intro').classList.add('on'); t0 = performance.now(); req = requestAnimationFrame(frame);
      $('introskip').onclick = () => { t0 = performance.now() - T.chair * 1000; showCast(); };
      $('enter').onclick = () => { cancelAnimationFrame(req); $('intro').classList.remove('on'); done && done(); };
    }
  };
})();
