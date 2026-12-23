// Interview-room camera feed: a live, animated suspect on a CCTV monitor.
// Story-agnostic: every look comes from a small param set, derived from the suspect id when not given.
window.Feed = (() => {
  let req = null, st = null;
  const hashOf = s => { let x = 2166136261; for (const ch of String(s)) { x ^= ch.charCodeAt(0); x = Math.imul(x, 16777619) >>> 0; } return x; };
  const SKIN = ['#f1c9a5', '#e0ac7e', '#c68a5c', '#a0663f', '#7a4a2c', '#5a3520'];
  const HAIR = ['#14100d', '#2b1b12', '#4a2f1d', '#7a5230', '#b8b0a6', '#1d1d22'];
  function looks(id, p = {}) {
    const h = hashOf(id);
    return Object.assign({ skin: SKIN[h % 6], hair: HAIR[(h >>> 3) % 6], style: (h >>> 6) % 5, jaw: 0.9 + ((h >>> 9) % 5) * 0.04, glasses: ((h >>> 12) % 4) === 0, beard: ((h >>> 14) % 4) === 1, jacket: ['#1c2430', '#2a2a2e', '#30261c', '#1e2a24', '#2c1e24'][(h >>> 16) % 5] }, p);
  }
  function shade(hex, k) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; const f = c => Math.max(0, Math.min(255, Math.round(k > 0 ? c + (255 - c) * k : c * (1 + k)))); return `rgb(${f(r)},${f(g)},${f(b)})`; }

  function drawPerson(g, w, h, L, a) {
    const cx = (a.cx || 0.5) * w + a.sway * w * 0.01, cy = (a.cy || 0.5) * h + a.breath * h * 0.004, R = (a.r || 0.25) * h;
    // room
    if (!a.noBg) {
    const bg = g.createRadialGradient(w * 0.32, h * 0.18, 10, w * 0.5, h * 0.5, w * 0.8); bg.addColorStop(0, '#5b5a55'); bg.addColorStop(0.5, '#2a2a29'); bg.addColorStop(1, '#0b0b0b'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(0,0,0,.25)'; for (let x = 0; x < w; x += w / 8) g.fillRect(x, 0, 2, h * 0.72);
    g.fillStyle = '#121212'; g.fillRect(0, h * 0.82, w, h * 0.18); // table
    g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(0, h * 0.82, w, 3);
    }
    // body
    const bodyG = g.createLinearGradient(cx - R * 2, 0, cx + R * 2, 0); bodyG.addColorStop(0, shade(L.jacket, 0.18)); bodyG.addColorStop(1, shade(L.jacket, -0.55));
    g.fillStyle = bodyG; g.beginPath(); g.moveTo(cx - R * 2.3, h); g.bezierCurveTo(cx - R * 2.2, cy + R * 1.5, cx - R * 1.2, cy + R * 1.15, cx, cy + R * 1.12); g.bezierCurveTo(cx + R * 1.2, cy + R * 1.15, cx + R * 2.2, cy + R * 1.5, cx + R * 2.3, h); g.fill();
    // neck
    g.fillStyle = shade(L.skin, -0.25); g.beginPath(); g.moveTo(cx - R * 0.38, cy + R * 0.6); g.lineTo(cx - R * 0.42, cy + R * 1.2); g.quadraticCurveTo(cx, cy + R * (1.38 + a.swallow * 0.06), cx + R * 0.42, cy + R * 1.2); g.lineTo(cx + R * 0.38, cy + R * 0.6); g.fill();
    g.fillStyle = shade(L.jacket, -0.3); g.beginPath(); g.moveTo(cx - R * 0.6, cy + R * 1.12); g.lineTo(cx, cy + R * 1.55); g.lineTo(cx + R * 0.6, cy + R * 1.12); g.lineTo(cx + R * 0.35, cy + R * 1.1); g.lineTo(cx, cy + R * 1.35); g.lineTo(cx - R * 0.35, cy + R * 1.1); g.fill();
    // hair behind
    g.fillStyle = L.hair;
    if (L.style === 1) { g.beginPath(); g.ellipse(cx, cy + R * 0.35, R * 1.12, R * 1.35, 0, 0, 7); g.fill(); }
    if (L.style === 2) { g.beginPath(); g.arc(cx + R * 0.2, cy - R * 1.12, R * 0.38, 0, 7); g.fill(); }
    // ears
    g.fillStyle = shade(L.skin, -0.1); [-1, 1].forEach(sd => { g.beginPath(); g.ellipse(cx + sd * R * 0.86 * L.jaw, cy + R * 0.05, R * 0.13, R * 0.22, 0, 0, 7); g.fill(); });
    // head
    const hg = g.createRadialGradient(cx - R * 0.4, cy - R * 0.4, R * 0.1, cx, cy, R * 1.3); hg.addColorStop(0, shade(L.skin, 0.12)); hg.addColorStop(0.55, L.skin); hg.addColorStop(1, shade(L.skin, -0.5));
    g.fillStyle = hg; g.beginPath(); g.moveTo(cx, cy - R * 1.02);
    g.bezierCurveTo(cx + R * 0.95 * L.jaw, cy - R * 1.0, cx + R * 0.92 * L.jaw, cy + R * 0.35, cx + R * 0.55 * L.jaw, cy + R * 0.82);
    g.quadraticCurveTo(cx, cy + R * 1.12, cx - R * 0.55 * L.jaw, cy + R * 0.82);
    g.bezierCurveTo(cx - R * 0.92 * L.jaw, cy + R * 0.35, cx - R * 0.95 * L.jaw, cy - R * 1.0, cx, cy - R * 1.02); g.fill();
    if (L.beard) { g.fillStyle = shade(L.hair, 0.05); g.globalAlpha = 0.85; g.beginPath(); g.moveTo(cx - R * 0.7 * L.jaw, cy + R * 0.3); g.quadraticCurveTo(cx - R * 0.6, cy + R * 1.15, cx, cy + R * 1.14); g.quadraticCurveTo(cx + R * 0.6, cy + R * 1.15, cx + R * 0.7 * L.jaw, cy + R * 0.3); g.quadraticCurveTo(cx, cy + R * 0.7, cx - R * 0.7 * L.jaw, cy + R * 0.3); g.fill(); g.globalAlpha = 1; }
    // hair front
    g.fillStyle = L.hair; g.beginPath();
    if (L.style === 3) { g.ellipse(cx, cy - R * 0.72, R * 0.86 * L.jaw, R * 0.38, 0, Math.PI, 0); }
    else if (L.style === 4) { g.moveTo(cx - R * 0.95, cy - R * 0.15); g.bezierCurveTo(cx - R * 1.05, cy - R * 1.35, cx + R * 0.9, cy - R * 1.45, cx + R * 0.98, cy - R * 0.25); g.bezierCurveTo(cx + R * 0.6, cy - R * 0.95, cx - R * 0.2, cy - R * 0.55, cx - R * 0.95, cy - R * 0.15); }
    else { g.moveTo(cx - R * 0.98, cy - R * 0.05); g.bezierCurveTo(cx - R * 1.05, cy - R * 1.3, cx + R * 1.05, cy - R * 1.3, cx + R * 0.98, cy - R * 0.05); g.bezierCurveTo(cx + R * 0.75, cy - R * 0.75, cx - R * 0.1, cy - R * 0.9, cx - R * 0.98, cy - R * 0.05); }
    g.fill();
    // brows
    const ey = cy - R * 0.08, ex = R * 0.36, brow = a.stress * R * 0.05;
    g.strokeStyle = shade(L.hair, -0.1); g.lineWidth = R * 0.07; g.lineCap = 'round';
    [-1, 1].forEach(sd => { g.beginPath(); g.moveTo(cx + sd * ex - R * 0.16, ey - R * 0.2 - (sd < 0 ? brow : 0)); g.quadraticCurveTo(cx + sd * ex, ey - R * 0.27 - brow, cx + sd * ex + R * 0.16, ey - R * 0.2 - (sd > 0 ? brow : 0)); g.stroke(); });
    // eyes
    [-1, 1].forEach(sd => {
      const x = cx + sd * ex, open = Math.max(0.05, 1 - a.blink);
      g.save(); g.beginPath(); g.ellipse(x, ey, R * 0.15, R * 0.075 * open, 0, 0, 7); g.clip();
      g.fillStyle = '#d9d4cc'; g.fillRect(x - R * 0.2, ey - R * 0.1, R * 0.4, R * 0.2);
      const ix = x + a.gaze * R * 0.07, iy = ey + a.gazeY * R * 0.02;
      g.fillStyle = '#3a2a1e'; g.beginPath(); g.arc(ix, iy, R * 0.062, 0, 7); g.fill();
      g.fillStyle = '#050505'; g.beginPath(); g.arc(ix, iy, R * 0.03, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(ix - R * 0.02, iy - R * 0.02, R * 0.012, 0, 7); g.fill();
      g.restore();
      g.strokeStyle = shade(L.skin, -0.55); g.lineWidth = R * 0.025; g.beginPath(); g.ellipse(x, ey, R * 0.15, R * 0.075 * open, 0, Math.PI, 0); g.stroke();
    });
    if (L.glasses) { g.strokeStyle = '#111'; g.lineWidth = R * 0.03; [-1, 1].forEach(sd => { g.beginPath(); g.roundRect ? g.roundRect(cx + sd * ex - R * 0.22, ey - R * 0.14, R * 0.44, R * 0.28, R * 0.08) : g.rect(cx + sd * ex - R * 0.22, ey - R * 0.14, R * 0.44, R * 0.28); g.stroke(); }); g.beginPath(); g.moveTo(cx - R * 0.14, ey); g.lineTo(cx + R * 0.14, ey); g.stroke(); }
    // nose
    g.strokeStyle = shade(L.skin, -0.45); g.lineWidth = R * 0.035; g.beginPath(); g.moveTo(cx + R * 0.02, ey + R * 0.05); g.quadraticCurveTo(cx + R * 0.1, cy + R * 0.32, cx - R * 0.02, cy + R * 0.36); g.stroke();
    // mouth
    const my = cy + R * 0.6, mo = a.talk * R * 0.07, mw = R * (0.26 - a.stress * 0.04);
    g.fillStyle = '#2a1412'; g.beginPath(); g.ellipse(cx, my, mw, Math.max(R * 0.012, mo), 0, 0, 7); g.fill();
    g.strokeStyle = shade(L.skin, -0.5); g.lineWidth = R * 0.03; g.beginPath(); g.moveTo(cx - mw, my); g.quadraticCurveTo(cx, my + R * (0.04 - a.stress * 0.06), cx + mw, my); g.stroke();
    // sweat under stress
    if (a.sweat > 0.01) { g.fillStyle = `rgba(255,255,255,${0.55 * a.sweat})`; [[-0.5, -0.62], [0.42, -0.55], [0.62, 0.1], [-0.28, -0.7]].forEach(([dx, dy], i) => { const yy = cy + R * (dy + ((a.t * 0.05 + i * 0.3) % 1) * 0.25); g.beginPath(); g.ellipse(cx + R * dx, yy, R * 0.022, R * 0.035, 0, 0, 7); g.fill(); }); }
    // key light from the left, deep shadow on the right
    const sh = g.createLinearGradient(cx - R, 0, cx + R * 1.4, 0); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(0.55, 'rgba(0,0,0,.1)'); sh.addColorStop(1, 'rgba(0,0,0,.62)');
    g.fillStyle = sh; g.fillRect(cx - R * 2.4, 0, R * 4.8, a.noBg ? h : h * 0.82);
  }

  function drawAI(g, w, h, a) {
    g.fillStyle = '#0a0506'; g.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h * 0.46, R = h * 0.22;
    g.lineCap = 'round';
    [1, 0.72, 0.44].forEach((k, i) => { g.strokeStyle = `rgba(255,84,104,${0.5 + 0.5 * a.talk})`; g.lineWidth = R * 0.08; const s = a.t * (0.6 + i * 0.4) * (i % 2 ? -1 : 1); g.beginPath(); g.arc(cx, cy, R * k, s, s + 5.0); g.stroke(); });
    g.fillStyle = '#ff5468'; g.beginPath(); g.arc(cx + (Math.random() - 0.5) * a.glitch * 10, cy, R * (0.14 + a.talk * 0.05), 0, 7); g.fill();
  }

  // A cheap surveillance camera: low resolution, soft focus, harsh top light.
  let soft = null;
  function degrade(g, w, h, k) {
    const sw = Math.max(40, Math.round(w / k)), sh = Math.max(30, Math.round(h / k));
    if (!soft || soft.width !== sw || soft.height !== sh) { soft = document.createElement('canvas'); soft.width = sw; soft.height = sh; }
    const sg = soft.getContext('2d'); sg.imageSmoothingEnabled = true; sg.drawImage(g.canvas, 0, 0, w, h, 0, 0, sw, sh);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'low'; g.drawImage(soft, 0, 0, sw, sh, 0, 0, w, h);
    const top = g.createLinearGradient(0, 0, 0, h); top.addColorStop(0, 'rgba(255,250,235,.10)'); top.addColorStop(0.45, 'rgba(0,0,0,0)'); top.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = top; g.fillRect(0, 0, w, h);
  }
  function cctv(g, w, h, a, label) {
    degrade(g, w, h, 4);
    // monochrome grade, slightly green like an old DVR
    const img = g.getImageData(0, 0, w, h), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; const n = (Math.random() - 0.5) * 26; const c = 18 + l * 0.86 + n; d[i] = Math.min(255, c * 0.96); d[i + 1] = Math.min(255, c); d[i + 2] = Math.min(255, c * 0.9); }
    g.putImageData(img, 0, 0);
    g.fillStyle = 'rgba(0,0,0,.10)'; for (let y = 0; y < h; y += 2) g.fillRect(0, y, w, 1);
    if (a.glitch > 0.02) { const y = Math.random() * h; g.drawImage(g.canvas, 0, y, w, 18, (Math.random() - 0.5) * 30 * a.glitch, y, w, 18); }
    const v = g.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.85); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.7)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
    g.font = `500 ${Math.round(h * 0.036)}px "IBM Plex Mono", monospace`; g.textBaseline = 'top';
    g.fillStyle = 'rgba(238,240,243,.85)'; g.fillText(label, w * 0.03, h * 0.035);
    const ts = new Date(); g.textAlign = 'right'; g.fillText(`22-12-2026  ${String(ts.getHours()).padStart(2, '0')}:${String(ts.getMinutes()).padStart(2, '0')}:${String(ts.getSeconds()).padStart(2, '0')}`, w * 0.97, h * 0.035); g.textAlign = 'left';
    if (a.rec && (a.t % 1.2) < 0.8) { g.fillStyle = '#ff5468'; g.beginPath(); g.arc(w * 0.035, h * 0.11, h * 0.013, 0, 7); g.fill(); g.fillStyle = 'rgba(238,240,243,.85)'; g.fillText('PLAYBACK', w * 0.055, h * 0.095); }
  }

  function subtitle(g, w, h, text) {
    if (!text) return;
    g.font = `500 ${Math.round(h * 0.05)}px "Barlow", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const tw = g.measureText(text).width, pad = h * 0.03, y = h * 0.885;
    g.fillStyle = 'rgba(0,0,0,.72)'; g.fillRect(w / 2 - tw / 2 - pad, y - h * 0.04, tw + pad * 2, h * 0.08);
    g.fillStyle = '#f5f1e8'; g.fillText(text, w / 2, y); g.textAlign = 'left';
  }

  const M = id => (window.MEDIA && window.MEDIA[id]) || {};
  const imgs = {};
  function photo(src, cb) { if (imgs[src]) { if (imgs[src].complete) cb(imgs[src]); else imgs[src].addEventListener('load', () => cb(imgs[src])); return; } const im = new Image(); im.onload = () => cb(im); im.src = src; imgs[src] = im; }
  function cover(g, src, w, h) { const sw = src.videoWidth || src.naturalWidth || src.width, sh = src.videoHeight || src.naturalHeight || src.height; if (!sw || !sh) return false; const k = Math.max(w / sw, h / sh); g.drawImage(src, (w - sw * k) / 2, (h - sh * k) / 2, sw * k, sh * k); return true; }
  let vid = null;
  function start(canvas, opt) {
    stop();
    const media = M(opt.id); vid = null;
    if (media.video || (media.lines && media.lines.length)) { vid = document.createElement('video'); vid.muted = true; vid.loop = true; vid.playsInline = true; vid.src = media.video || media.lines[0]; vid.play().catch(() => {}); }
    const g = canvas.getContext('2d', { willReadFrequently: true }), w = canvas.width, h = canvas.height;
    const L = opt.ai ? null : looks(opt.id, opt.looks || (window.CASE && window.CASE.C[opt.id] && window.CASE.C[opt.id].looks));
    st = { id: opt.id, canvas, line: -1, text: '', shown: '', stress: 0, tStress: 0, talking: false, nextBlink: 1, blink: 0, gaze: 0, gazeY: 0, tGaze: 0, dart: 0, last: performance.now(), t0: performance.now() };
    const loop = now => {
      req = requestAnimationFrame(loop);
      if (!document.body.contains(canvas)) return stop();
      const dt = Math.min(0.05, (now - st.last) / 1000); st.last = now; const t = (now - st.t0) / 1000;
      st.stress += (st.tStress - st.stress) * Math.min(1, dt * 2.5);
      // blink: more often when stressed
      st.nextBlink -= dt; if (st.nextBlink <= 0) { st.blink = 1; st.nextBlink = st.stress > 0.5 ? 0.5 + Math.random() * 0.7 : 2.5 + Math.random() * 3; }
      st.blink = Math.max(0, st.blink - dt * 7);
      // gaze: steady toward camera, darting away under stress
      st.dart -= dt; if (st.dart <= 0) { st.tGaze = st.stress > 0.5 ? (Math.random() < 0.5 ? -1 : 1) * (0.6 + Math.random() * 0.4) : (Math.random() - 0.5) * 0.25; st.dart = st.stress > 0.5 ? 0.25 + Math.random() * 0.35 : 1.5 + Math.random() * 2; }
      st.gaze += (st.tGaze - st.gaze) * Math.min(1, dt * (st.stress > 0.5 ? 18 : 5));
      // typed subtitle
      if (st.shown.length < st.text.length) st.shown = st.text.slice(0, Math.min(st.text.length, st.shown.length + Math.max(1, Math.round(dt * 38))));
      const talking = st.talking && st.shown.length < st.text.length + 6;
      const a = { t, breath: Math.sin(t * (1.6 + st.stress * 1.4)), sway: Math.sin(t * 0.5) * (0.5 + st.stress * 1.5) + (st.stress > 0.5 ? (Math.random() - 0.5) * 0.6 : 0), blink: st.blink, gaze: st.gaze, gazeY: st.stress > 0.5 ? 0.6 : 0, stress: st.stress, sweat: Math.max(0, st.stress - 0.3) / 0.7, swallow: st.stress > 0.5 ? Math.max(0, Math.sin(t * 2.2)) : 0, talk: talking ? Math.abs(Math.sin(t * 15)) * (0.5 + Math.random() * 0.5) : 0, glitch: opt.ai ? (st.talking ? 0.5 : 0.1) : 0, rec: st.talking };
      if (vid && vid.readyState >= 2) { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); cover(g, vid, w, h); } else if (opt.ai) drawAI(g, w, h, a); else { a.cx = 0.52; a.cy = 0.5; a.r = 0.15; drawPerson(g, w, h, L, a); g.fillStyle = '#161616'; g.fillRect(0, h * 0.8, w, h * 0.2); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(0, h * 0.8, w, 2); }
      cctv(g, w, h, a, opt.label || 'INTERVIEW ROOM · CAM 2');
      subtitle(g, w, h, st.shown);
    };
    req = requestAnimationFrame(loop);
  }
  function stop() { cancelAnimationFrame(req); req = null; if (window.VOICE) window.VOICE.stop(); if (vid) { vid.pause(); vid.removeAttribute('src'); vid = null; } }
  function say(text, stress, idx) { if (window.VOICE) { if (text && st && idx != null) window.VOICE.play(st.id, idx); else if (!text) window.VOICE.stop(); } if (vid && st) { const ls = M(st.id).lines || []; if (idx != null && ls[idx]) { vid.src = ls[idx]; vid.play().catch(() => {}); } } if (!st) return; st.text = text || ''; st.shown = ''; st.talking = !!text; st.tStress = stress ? 1 : 0; }
  function still(canvas, id, ai, lk) {
    const g = canvas.getContext('2d', { willReadFrequently: true }), w = canvas.width, h = canvas.height;
    if (M(id).photo) { photo(M(id).photo, im => { cover(g, im, w, h); }); return; }
    const a = { t: 1, breath: 0, sway: 0, blink: 0, gaze: 0, gazeY: 0, stress: 0, sweat: 0, swallow: 0, talk: 0, glitch: 0, rec: false };
    g.save(); g.scale(1, 1);
    // frame the head: draw at 2x and crop
    const off = document.createElement('canvas'); off.width = w * 2; off.height = h * 1.5; const og = off.getContext('2d');
    if (ai) drawAI(og, off.width, off.height, a); else drawPerson(og, off.width, off.height, looks(id, lk || (window.CASE && window.CASE.C[id] && window.CASE.C[id].looks)), Object.assign(a, { noBg: true }));
    // backlit silhouette until a real photo is supplied
    og.globalCompositeOperation = 'source-atop'; og.fillStyle = '#121316'; og.fillRect(0, 0, off.width, off.height);
    const rim = og.createLinearGradient(off.width * 0.68, 0, off.width * 0.5, 0); rim.addColorStop(0, 'rgba(235,238,245,.55)'); rim.addColorStop(1, 'rgba(235,238,245,0)'); og.fillStyle = rim; og.fillRect(0, 0, off.width, off.height);
    og.globalCompositeOperation = 'source-over';
    const bgr = g.createRadialGradient(w * 0.5, h * 0.35, 4, w * 0.5, h * 0.45, w * 0.8); bgr.addColorStop(0, '#5a5d63'); bgr.addColorStop(1, '#23252a'); g.fillStyle = bgr; g.fillRect(0, 0, w, h);
    g.drawImage(off, off.width * 0.25, off.height * 0.12, off.width * 0.5, off.height * 0.62, 0, 0, w, h);
    degrade(g, w, h, Math.max(2, w / 80));
    const img = g.getImageData(0, 0, w, h), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11, n = (Math.random() - 0.5) * 22, c = 16 + l * 0.86 + n; d[i] = Math.min(255, c * 0.96); d[i + 1] = Math.min(255, c); d[i + 2] = Math.min(255, c * 0.9); }
    g.putImageData(img, 0, 0); g.restore();
  }
  return { start, stop, say, looks, still, drawPerson };
})();
