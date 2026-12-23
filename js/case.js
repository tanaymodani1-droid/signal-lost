// The case: NO SIGNAL · OFF AIR. Rooms, evidence, locks, suspects, claims, timeline.
// Truth (organisers only):
//   Pulse 24's star anchor Meera Kapoor was about to expose the Arkon Infra fraud. Producer Vikram Sethi had taken
//   ₹2 crore from an Arkon shell company to bury the story. At 5:30 pm he booked Studio A for a "rehearsal" and had
//   Meera record the whole 9 pm bulletin at 6:00 pm. Meera sensed it. At the very end of the recording she ad-libbed:
//   "If you're watching this, something has happened to me. It was—" She also wrote a warning on her notepad.
//   6:30 her make-up came off. 6:48 Vikram texted her from his phone (…4471): "found the Arkon tapes. Archive B2."
//   6:52 he opened the archive with cameraman Kabir Reddy's keycard (Kabir was outside smoking) and locked her in the
//   old tape vault. At 7:28 he asked editor Tanya to cut the last 20 seconds of the tape; the render failed.
//   9:00 he played the recording from VTR-2 as if it were live. At 9:06 Meera's warning went to air. He panicked and
//   cut the signal by hand from desk two at 9:07. At 9:11 the studio camera came back on an empty chair.
//   The owner, Vivek Malhotra, hated the story (he'd signed a ₹5 crore Arkon ad deal) but was in a board meeting from
//   6:30 to 7:30, and at 5 pm he had found the audit proving Vikram's bribe. The vault code is 2009, the year the
//   channel went on air. Meera is alive.
// Answers are checked against hashes in answers.js, never stored as text here.
window.CASE = (() => {
  const F = { h: '"Barlow Condensed", sans-serif', m: '"IBM Plex Mono", monospace', b: '"Barlow", sans-serif' };

  // ---------- drawing helpers ----------
  function txt(g, s, x, y, size, color = '#eef0f3', font = F.h, align = 'left', weight = 600) {
    g.font = `${weight} ${size}px ${font}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y); g.textAlign = 'left';
  }
  function screenBg(g, w, h, tint = '#2f6bff', title) {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#101317'); gr.addColorStop(1, '#07080a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.05; g.fillStyle = '#fff'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1); g.globalAlpha = 1;
    g.fillStyle = tint; g.fillRect(0, 0, w, h * 0.012);
    if (title) txt(g, title, w * 0.05, h * 0.1, h * 0.06, tint, F.m, 'left', 700);
  }
  function paper(g, w, h, tone = '#f3efe6') {
    g.fillStyle = '#1b1c1f'; g.fillRect(0, 0, w, h);
    g.save(); g.translate(w / 2, h / 2); g.rotate(-0.012); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(-w * 0.43 + 8, -h * 0.44 + 10, w * 0.86, h * 0.88);
    g.fillStyle = tone; g.fillRect(-w * 0.43, -h * 0.44, w * 0.86, h * 0.88); g.restore();
  }
  function rows(g, w, h, list, x0, y0, lh, size, color = '#d9dde3', hi = {}) {
    list.forEach((r, i) => { const y = y0 + i * lh; const c = hi[i] || color;
      if (hi[i]) { g.fillStyle = 'rgba(47,107,255,.14)'; g.fillRect(x0 - w * 0.015, y - lh * 0.42, w * 0.92 - x0 + w * 0.03, lh * 0.84); }
      r.forEach((cell, j) => txt(g, cell[0], x0 + cell[1] * w, y, size, c, F.m, cell[2] || 'left', 500)); });
  }
  function photoBg(g, w, h, a = '#3a3833', b = '#0c0c0d') { const r = g.createRadialGradient(w * 0.5, h * 0.42, h * 0.05, w * 0.5, h * 0.5, h * 0.9); r.addColorStop(0, a); r.addColorStop(1, b); g.fillStyle = r; g.fillRect(0, 0, w, h); }
  function hand(g, s, x, y, size, color = '#1d2a6b', align = 'left', rot = -0.03) { g.save(); g.translate(x, y); g.rotate(rot); txt(g, s, 0, 0, size, color, '"Segoe Print","Bradley Hand","Comic Sans MS",cursive', align, 600); g.restore(); }
  function portrait(g, x, y, r, hue) { // simple circle avatar (fallback only)
    g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.fillStyle = `hsl(${hue},25%,30%)`; g.fillRect(x - r, y - r, r * 2, r * 2);
    g.fillStyle = `hsl(${hue},20%,70%)`; g.beginPath(); g.arc(x, y - r * 0.15, r * 0.36, 0, 7); g.fill(); g.beginPath(); g.ellipse(x, y + r * 0.78, r * 0.7, r * 0.5, 0, 0, 7); g.fill(); g.restore();
  }

  // ---------- people ----------
  const meera = { id: 'meera', name: 'Meera Kapoor', short: 'Meera', role: 'Anchor', looks: { skin: '#d6a27a', hair: '#120c09', style: 1, jaw: 0.9, glasses: false, beard: false, jacket: '#8a2232' } };
  const crew = [
    { id: 'vikram', name: 'Vikram Sethi', short: 'Vikram', role: 'Producer', pod: 'Desk 2', hue: 30, ini: 'V', looks: { skin: '#c68a5c', hair: '#1a1410', style: 4, jaw: 1.02, glasses: true, beard: false, jacket: '#22262e' } },
    { id: 'vivek', name: 'Vivek Malhotra', short: 'Vivek', role: 'Channel owner', pod: 'Office', hue: 210, ini: 'M', looks: { skin: '#e0ac7e', hair: '#b8b0a6', style: 3, jaw: 1.06, glasses: false, beard: true, jacket: '#1c2430' } },
    { id: 'kabir', name: 'Kabir Reddy', short: 'Kabir', role: 'Cameraman', pod: 'Studio A', hue: 150, ini: 'K', looks: { skin: '#a0663f', hair: '#14100d', style: 0, jaw: 1.0, glasses: false, beard: true, jacket: '#2a2f26' } },
    { id: 'tanya', name: 'Tanya D’Souza', short: 'Tanya', role: 'Video editor', pod: 'Edit Suite', hue: 280, ini: 'T', looks: { skin: '#f1c9a5', hair: '#4a2f1d', style: 2, jaw: 0.9, glasses: true, beard: false, jacket: '#2c1e24' } },
    { id: 'sana', name: 'Sana Qureshi', short: 'Sana', role: 'Make-up artist', pod: 'Make-up', hue: 0, ini: 'S', looks: { skin: '#e0ac7e', hair: '#2b1b12', style: 1, jaw: 0.88, glasses: false, beard: false, jacket: '#30261c' } }
  ];
  const C = Object.fromEntries(crew.concat([meera]).map(c => [c.id, c]));

  // ---------- acts ----------
  const acts = [
    { n: 1, name: 'The Scene', mins: 35, goal: 'Search the building. Collect evidence.' },
    { n: 2, name: 'The Suspects', mins: 25, goal: 'Watch the interviews. Catch the lies.' },
    { n: 3, name: 'The Board', mins: 25, goal: 'Prove the official story wrong.' },
    { n: 4, name: 'The Accusation', mins: 20, goal: 'Name who did it. Find Meera.' }
  ];

  // ---------- rooms (walked in this order) ----------
  const rooms = [
    { id: 'studio', name: 'Studio A', tint: 0xdde4f5, accent: '#2f6bff' },
    { id: 'pcr', name: 'Control Room', tint: 0xd6e2f2, accent: '#2f6bff' },
    { id: 'makeup', name: 'Make-up Room', tint: 0xfff0dc, accent: '#2f6bff' },
    { id: 'edit', name: 'Edit Suite', tint: 0xdcdaf0, accent: '#2f6bff' },
    { id: 'office', name: 'Owner’s Office', tint: 0xffe9d2, accent: '#2f6bff' },
    { id: 'archive', name: 'Tape Archive · B2', tint: 0xe9eef3, accent: '#2f6bff' }
  ];

  // ---------- the broadcast tape (t: 0..1, about 25 s) ----------
  const TAPE_LINES = [
    [0.0, 0.233, 'Good evening. This is Pulse 24 at nine.'],
    [0.259, 0.44, 'Tonight: the Arkon Infra files.'],
    [0.466, 0.638, 'Two thousand crore. Gone.'],
    [0.741, 1.0, 'If you’re watching this, something has happened to me. It was—']
  ];
  function drawStudioBg(g, w, h, t) {
    g.drawImage(window.ANCHOR.set(w, h), 0, 0, w, h);
    window.ANCHOR.clock(g, w, h, 12 + t * 13); // wall clock stuck in the recording's real time: 6:12 → 6:25
  }
  function drawDesk(g, w, h, t, withCup = true) {
    const dg = g.createLinearGradient(0, h * 0.7, 0, h); dg.addColorStop(0, '#1d2340'); dg.addColorStop(1, '#0a0c16'); g.fillStyle = dg;
    g.beginPath(); g.moveTo(w * 0.12, h * 0.72); g.quadraticCurveTo(w * 0.5, h * 0.66, w * 0.88, h * 0.72); g.lineTo(w * 0.92, h); g.lineTo(w * 0.08, h); g.fill();
    g.fillStyle = '#2f6bff'; g.fillRect(w * 0.3, h * 0.82, w * 0.4, h * 0.012); txt(g, 'PULSE 24', w * 0.5, h * 0.88, h * 0.035, '#cfd6ff', F.h, 'center', 800);
    if (withCup) { // coffee: full, poured at 5:50
      g.fillStyle = '#f4f1ea'; g.fillRect(w * 0.7, h * 0.63, w * 0.035, h * 0.075); g.fillStyle = '#3b2416'; g.fillRect(w * 0.703, h * 0.635, w * 0.029, h * 0.012);
      g.fillStyle = '#c4242f'; g.fillRect(w * 0.712, h * 0.632, w * 0.01, h * 0.006);
    }
    g.fillStyle = '#efeae0'; g.save(); g.translate(w * 0.36, h * 0.69); g.rotate(-0.08); g.fillRect(-w * 0.05, -h * 0.025, w * 0.1, h * 0.05); g.restore(); // notepad
  }
  // Off-air recording look: soft, slightly smeared colour, faint tracking line.
  let vbuf = null;
  function vhs(g, w, h, t) {
    const sw = Math.round(w / 3), sh = Math.round(h / 3);
    if (!vbuf || vbuf.width !== sw) { vbuf = document.createElement('canvas'); vbuf.width = sw; vbuf.height = sh; }
    const v = vbuf.getContext('2d'); v.drawImage(g.canvas, 0, 0, g.canvas.width, g.canvas.height, 0, 0, sw, sh);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const W = g.canvas.width, H = g.canvas.height; g.restore();
    g.drawImage(vbuf, 0, 0, sw, sh, 0, 0, w, h);
    g.globalAlpha = 0.18; g.globalCompositeOperation = 'screen'; g.drawImage(vbuf, 0, 0, sw, sh, w * 0.004, 0, w, h); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.fillStyle = 'rgba(0,0,0,.08)'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
    const ty = ((t * 7.3) % 1) * h; g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(0, ty, w, h * 0.012);
  }
  // The 9 pm bulletin. o.cine = directed camera (opening); otherwise the locked-off wide shot kept on the tape.
  const SHOTS = [[0, 1.0, 1.06, 0.5, 0.5], [0.235, 1.24, 1.3, 0.46, 0.44], [0.455, 1.42, 1.48, 0.53, 0.42], [0.66, 1.12, 1.6, 0.5, 0.43]];
  function drawTape(g, w, h, t, o = {}) {
    const A = window.ANCHOR, line = TAPE_LINES.find(l => t >= l[0] && t < l[1]), sec = t * 16;
    const last = t > 0.7;
    if (window.VOICE && !(o.video && o.video.readyState >= 2)) window.VOICE.tapeLine(g.canvas, line ? TAPE_LINES.indexOf(line) : -1);
    let s = 1, fx = 0.5, fy = 0.5;
    if (o.cine) { const i = SHOTS.reduce((k, sh, j) => t >= sh[0] ? j : k, 0), sh = SHOTS[i], end = SHOTS[i + 1] ? SHOTS[i + 1][0] : 1, k = (t - sh[0]) / (end - sh[0]), e = i === 3 ? k * k * (3 - 2 * k) : k; s = sh[1] + (sh[2] - sh[1]) * e; fx = sh[3]; fy = sh[4] + (0.5 - sh[4]) * 0; }
    const vid = o.video && o.video.readyState >= 2 ? o.video : null;
    g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.translate(w / 2, h / 2); g.scale(s, s); g.translate(-fx * w, -fy * h);
    if (vid) { const k = Math.max(w / vid.videoWidth, h / vid.videoHeight); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(vid, (w - vid.videoWidth * k) / 2, (h - vid.videoHeight * k) / 2, vid.videoWidth * k, vid.videoHeight * k); }
    else {
    drawStudioBg(g, w, h, t);
    const syl = line ? Math.max(0, Math.sin(sec * 17) * 0.6 + Math.sin(sec * 7.3) * 0.5) : 0;
    A.anchor(g, w, h, { t: sec, talk: Math.min(1, syl), blink: (sec % 3.7) < 0.13 ? 1 : 0, nod: Math.sin(sec * 2.1) * (line ? 1 : 0.3), gaze: last ? 0 : Math.sin(sec * 0.6) * 0.3 });
    A.desk(g, w, h, true);
    }
    g.restore();
    if (o.cine && !vid) A.lens(g, w, h);
    A.graphics(g, w, h, t, o.cine ? (t > 0.24 && t < 0.46) : false);
    if (o.breaking) breaking(g, w, h, o.breaking);
    if (o.cine) window.ANCHOR.grain(g, w, h); else vhs(g, w, h, t);
    if (line) { const sy = o.cine ? h * 0.66 : h * 0.78; g.font = `500 ${h * 0.042}px ${F.b}`; const tw = g.measureText(line[2]).width; g.fillStyle = 'rgba(0,0,0,.72)'; g.fillRect(w / 2 - tw / 2 - 14, sy, tw + 28, h * 0.065); txt(g, line[2], w / 2, sy + h * 0.0325, h * 0.042, '#fff', F.b, 'center', 500); }
  }
  // Red BREAKING strap (used over the empty chair). k = 0..1 slide-in.
  function breaking(g, w, h, k, yy = 0.775) {
    const y = h * yy, e = Math.min(1, k); g.fillStyle = '#d7192d'; g.fillRect(0, y, w * 0.74 * e, h * 0.075);
    if (e > 0.6) { txt(g, 'BREAKING', w * 0.04, y + h * 0.0375, h * 0.044, '#fff', F.h, 'left', 800); g.fillStyle = '#fff'; g.fillRect(w * 0.17, y, w * 0.57, h * 0.075); txt(g, 'PULSE 24 ANCHOR MEERA KAPOOR MISSING', w * 0.185, y + h * 0.0375, h * 0.042, '#111', F.h, 'left', 800); }
  }
  // The anchor chair after the feed came back: k = camera push 0..1
  function drawEmptyChair(g, w, h, k = 0, raw) {
    const s = 1 + k * 0.18;
    g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.translate(w / 2, h / 2); g.scale(s, s); g.translate(-w / 2, -h * 0.47);
    drawStudioBg(g, w, h, 1);
    const cx = w * 0.53, top = h * 0.29, R = h * 0.15;
    g.save(); g.translate(cx, h * 0.6); g.rotate(0.07); g.translate(-cx, -h * 0.6);
    const back = new Path2D(); back.moveTo(cx - R * 1.12, top + R * 0.3); back.bezierCurveTo(cx - R * 1.15, top - R * 0.08, cx - R * 0.7, top - R * 0.12, cx, top - R * 0.12); back.bezierCurveTo(cx + R * 0.7, top - R * 0.12, cx + R * 1.15, top - R * 0.08, cx + R * 1.12, top + R * 0.3); back.bezierCurveTo(cx + R * 1.05, top + R * 1.2, cx + R * 0.85, h * 0.55, cx + R * 0.8, h * 0.76); back.lineTo(cx - R * 0.8, h * 0.76); back.bezierCurveTo(cx - R * 0.85, h * 0.55, cx - R * 1.05, top + R * 1.2, cx - R * 1.12, top + R * 0.3); back.closePath();
    const bg2 = g.createLinearGradient(cx - R, 0, cx + R, 0); bg2.addColorStop(0, '#070708'); bg2.addColorStop(0.3, '#1e1e22'); bg2.addColorStop(0.55, '#2b2b30'); bg2.addColorStop(1, '#0a0a0c'); g.fillStyle = bg2; g.fill(back);
    g.save(); g.clip(back);
    [-0.42, 0.42].forEach(dx => { g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = R * 0.03; g.beginPath(); g.moveTo(cx + dx * R, top - R * 0.05); g.quadraticCurveTo(cx + dx * R * 1.08, top + R * 1.2, cx + dx * R * 0.9, h * 0.62); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = R * 0.012; g.beginPath(); g.moveTo(cx + dx * R + R * 0.03, top - R * 0.03); g.quadraticCurveTo(cx + dx * R * 1.08 + R * 0.03, top + R * 1.2, cx + dx * R * 0.9 + R * 0.03, h * 0.62); g.stroke(); });
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(cx - R * 1.2, top + R * 0.5, R * 2.4, R * 0.05);
    const sp = g.createRadialGradient(cx - R * 0.3, top + R * 0.3, 0, cx - R * 0.3, top + R * 0.3, R * 1.2); sp.addColorStop(0, 'rgba(255,240,220,.16)'); sp.addColorStop(1, 'rgba(255,240,220,0)'); g.fillStyle = sp; g.fillRect(cx - R * 1.1, top - R * 0.1, R * 2.2, h);
    g.restore();
    g.strokeStyle = 'rgba(140,170,255,.3)'; g.lineWidth = R * 0.025; g.beginPath(); g.moveTo(cx + R * 0.5, top - R * 0.11); g.quadraticCurveTo(cx + R * 1.12, top - R * 0.06, cx + R * 1.1, top + R * 0.4); g.stroke();
    // armrests
    g.fillStyle = '#121215'; [-1, 1].forEach(sd => { g.beginPath(); g.roundRect ? g.roundRect(cx + sd * R * 1.12 - R * 0.22, h * 0.58, R * 0.44, R * 0.12, R * 0.05) : g.rect(cx + sd * R * 1.12 - R * 0.22, h * 0.58, R * 0.44, R * 0.12); g.fill(); });
    // her lapel mic, left hanging over the arm
    g.strokeStyle = '#050505'; g.lineWidth = Math.max(2, R * 0.018); g.beginPath(); g.moveTo(cx - R * 1.05, h * 0.585); g.bezierCurveTo(cx - R * 1.3, h * 0.62, cx - R * 1.1, h * 0.66, cx - R * 1.2, h * 0.69); g.stroke();
    g.fillStyle = '#0a0a0a'; g.beginPath(); g.ellipse(cx - R * 1.2, h * 0.695, R * 0.045, R * 0.07, 0.2, 0, 7); g.fill();
    g.restore();
    window.ANCHOR.desk(g, w, h, true, raw);
    g.restore();
    if (raw) { window.ANCHOR.lens(g, w, h); window.ANCHOR.grain(g, w, h); } else vhs(g, w, h, 0.3);
  }
  function drawParking(g, w, h, t) {
    g.fillStyle = '#0e100f'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d9d9c9'; g.globalAlpha = 0.35; g.lineWidth = 4; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(w * (0.1 + i * 0.15), h * 0.55); g.lineTo(w * (0.02 + i * 0.18), h); g.stroke(); } g.globalAlpha = 1;
    const lamp = g.createRadialGradient(w * 0.62, h * 0.35, 5, w * 0.62, h * 0.5, h * 0.55); lamp.addColorStop(0, 'rgba(255,220,150,.35)'); lamp.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = lamp; g.fillRect(0, 0, w, h);
    [[0.15, 0.62], [0.78, 0.66]].forEach(([x, y]) => { g.fillStyle = '#2a2d2c'; g.fillRect(w * x, h * y, w * 0.16, h * 0.14); g.fillStyle = '#3a3e3c'; g.fillRect(w * (x + 0.02), h * (y - 0.05), w * 0.12, h * 0.06); });
    g.fillStyle = '#2b2b2b'; g.fillRect(w * 0.55, h * 0.18, w * 0.02, h * 0.5); g.fillStyle = '#3c3a36'; g.fillRect(w * 0.47, h * 0.25, w * 0.08, h * 0.45); // wall + door
    txt(g, 'STAFF EXIT', w * 0.51, h * 0.22, h * 0.025, '#9fdc9f', F.m, 'center', 700);
    // Kabir: cap, cigarette glow, paces a little
    const x = w * (0.6 + Math.sin(t * 9) * 0.03), y = h * 0.5;
    g.fillStyle = '#9aa39b'; g.beginPath(); g.arc(x, y - h * 0.07, h * 0.03, 0, 7); g.fill(); g.fillStyle = '#4c5450'; g.fillRect(x - h * 0.035, y - h * 0.105, h * 0.07, h * 0.02);
    g.fillStyle = '#6b746d'; g.fillRect(x - h * 0.035, y - h * 0.04, h * 0.07, h * 0.12); g.fillRect(x - h * 0.03, y + h * 0.08, h * 0.025, h * 0.09); g.fillRect(x + h * 0.005, y + h * 0.08, h * 0.025, h * 0.09);
    const glowOn = (t * 40) % 6 < 2; g.fillStyle = glowOn ? '#ffb347' : '#a85a20'; g.beginPath(); g.arc(x + h * 0.035, y - h * 0.06, glowOn ? 5 : 3, 0, 7); g.fill();
    txt(g, 'K.R.', x, y - h * 0.15, h * 0.03, '#e6ff9a', F.m, 'center', 700);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.07})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    const sec = 18 * 3600 + 50 * 60 + Math.floor(t * 900); const hh = Math.floor(sec / 3600), mm = String(Math.floor(sec / 60) % 60).padStart(2, '0'), ss = String(sec % 60).padStart(2, '0');
    txt(g, 'CAM 7 · STAFF PARKING', w * 0.04, h * 0.06, h * 0.035, '#e6ffe6', F.m, 'left', 500);
    txt(g, `${hh}:${mm}:${ss}`, w * 0.96, h * 0.06, h * 0.035, '#e6ffe6', F.m, 'right', 500);
    g.fillStyle = '#ff3b3b'; g.beginPath(); g.arc(w * 0.045, h * 0.94, h * 0.012, 0, 7); g.fill(); txt(g, 'REC', w * 0.065, h * 0.94, h * 0.03, '#ff8a8a', F.m, 'left', 500);
  }
  function drawVideo(g, w, h, t, which) { if (which === 'park') drawParking(g, w, h, t); else drawTape(g, w, h, t); }

  // ---------- evidence ----------
  const ev = {
    // STUDIO A
    chair: { room: 'studio', name: 'Empty anchor chair', tag: 'Scene', art(g, w, h) { drawEmptyChair(g, w, h); txt(g, 'CAM 2 · 21:11:40', w * 0.05, h * 0.07, h * 0.04, '#fff', F.m, 'left', 600); } },
    coffee: { room: 'studio', name: 'Coffee cup', tag: 'Time', art(g, w, h) {
      photoBg(g, w, h, '#4a3e33');
      g.fillStyle = '#f4f1ea'; g.beginPath(); g.moveTo(w * 0.38, h * 0.25); g.lineTo(w * 0.62, h * 0.25); g.lineTo(w * 0.58, h * 0.82); g.lineTo(w * 0.42, h * 0.82); g.fill();
      g.fillStyle = '#2f1c10'; g.beginPath(); g.ellipse(w * 0.5, h * 0.27, w * 0.115, h * 0.035, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(210,190,160,.35)'; g.beginPath(); g.ellipse(w * 0.48, h * 0.268, w * 0.06, h * 0.012, 0.2, 0, 7); g.fill();
      g.fillStyle = '#c4242f'; g.beginPath(); g.ellipse(w * 0.43, h * 0.255, w * 0.025, h * 0.01, 0, 0, 7); g.fill();
      g.fillStyle = '#2f6bff'; g.fillRect(w * 0.41, h * 0.48, w * 0.18, h * 0.13); txt(g, 'MEERA', w * 0.5, h * 0.52, h * 0.04, '#ffffff', F.m, 'center', 700); txt(g, '5:50 PM', w * 0.5, h * 0.575, h * 0.035, '#ffffff', F.m, 'center', 700);
      txt(g, 'Full. Stone cold. A skin on top.', w * 0.5, h * 0.92, h * 0.04, '#eef0f3', F.b, 'center', 500); } },
    notepad: { room: 'studio', name: 'Meera’s notepad', tag: 'People', uv: true, art(g, w, h, o = {}) {
      paper(g, w, h, '#fbf7e9'); g.strokeStyle = 'rgba(80,120,200,.25)'; g.lineWidth = 2; for (let y = h * 0.18; y < h * 0.9; y += h * 0.065) { g.beginPath(); g.moveTo(w * 0.1, y); g.lineTo(w * 0.9, y); g.stroke(); }
      hand(g, 'ARKON — ₹2 Cr  →  "V" ??', w * 0.14, h * 0.24, h * 0.06);
      hand(g, 'Why record at SIX?', w * 0.14, h * 0.37, h * 0.06); g.strokeStyle = '#1d2a6b'; g.lineWidth = 3; g.beginPath(); g.moveTo(w * 0.14, h * 0.41); g.lineTo(w * 0.62, h * 0.41); g.stroke();
      hand(g, 'Don’t trust the tape', w * 0.14, h * 0.5, h * 0.055);
      if (o.uv) { g.save(); g.shadowColor = '#c86bff'; g.shadowBlur = 18; txt(g, 'IF I’M GONE —', w * 0.5, h * 0.66, h * 0.065, '#e2b5ff', F.h, 'center', 800); txt(g, 'WATCH THE END OF THE TAPE', w * 0.5, h * 0.76, h * 0.06, '#e2b5ff', F.h, 'center', 800); g.restore(); }
      else { g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(w * 0.15, h * 0.62, w * 0.7, h * 0.18); txt(g, '(pressed marks from the page above)', w * 0.5, h * 0.71, h * 0.035, '#9a968a', F.b, 'center', 500); } } },
    txmon: { room: 'studio', name: 'On-air monitor', tag: 'Time', art(g, w, h) {
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      const bars = ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0']; bars.forEach((c, i) => { g.fillStyle = c; g.fillRect(i * w / 7, 0, w / 7 + 1, h * 0.62); });
      g.fillStyle = '#000'; g.fillRect(w * 0.18, h * 0.22, w * 0.64, h * 0.2); txt(g, 'NO SIGNAL', w * 0.5, h * 0.32, h * 0.1, '#fff', F.h, 'center', 800);
      g.fillStyle = '#0b0d10'; g.fillRect(0, h * 0.62, w, h * 0.38);
      rows(g, w, h, [[['TX · PULSE 24', 0.06]], [['21:07:12', 0.06], ['SIGNAL LOST', 0.34]], [['21:11:40', 0.06], ['RESTORED · CAM 2', 0.34]]], w * 0.06, h * 0.7, h * 0.09, h * 0.05, '#d9dde3', { 1: '#ff6b7a' }); } },
    plaque: { room: 'studio', name: 'Channel plaque', tag: 'Code', art(g, w, h) {
      photoBg(g, w, h, '#2b2a28'); const gr = g.createLinearGradient(0, h * 0.2, 0, h * 0.8); gr.addColorStop(0, '#d9b45a'); gr.addColorStop(1, '#8a6a22'); g.fillStyle = gr; g.fillRect(w * 0.15, h * 0.2, w * 0.7, h * 0.6);
      g.strokeStyle = '#5a4512'; g.lineWidth = 6; g.strokeRect(w * 0.18, h * 0.24, w * 0.64, h * 0.52);
      txt(g, 'PULSE 24', w * 0.5, h * 0.38, h * 0.09, '#2a1d05', F.h, 'center', 800); txt(g, 'ON AIR SINCE', w * 0.5, h * 0.52, h * 0.05, '#2a1d05', F.m, 'center', 700); txt(g, '2009', w * 0.5, h * 0.64, h * 0.1, '#2a1d05', F.h, 'center', 800); } },
    // CONTROL ROOM
    playout: { room: 'pcr', name: 'Playout log', tag: 'Time', art(g, w, h) {
      screenBg(g, w, h, '#4fa3ff', 'PLAYOUT · TX LOG');
      rows(g, w, h, [[['20:59:50', 0.06], ['CUE', 0.27], ['VTR-2', 0.42], ['NEWS9_PKG_A', 0.6]], [['21:00:00', 0.06], ['PLAY', 0.27], ['VTR-2', 0.42], ['as LIVE', 0.6]], [['21:07:12', 0.06], ['CUT', 0.27], ['MANUAL', 0.42], ['DESK 2', 0.6]], [['21:11:40', 0.06], ['TAKE', 0.27], ['CAM 2', 0.42], ['studio', 0.6]]], w * 0.06, h * 0.3, h * 0.15, h * 0.055, '#d9dde3', { 2: '#ff6b7a' }); } },
    seating: { room: 'pcr', name: 'Desk chart', tag: 'People', art(g, w, h) {
      paper(g, w, h); txt(g, 'CONTROL ROOM · DESKS', w * 0.5, h * 0.17, h * 0.055, '#222', F.h, 'center', 800);
      [['1', 'Director', 'A. Rao'], ['2', 'Producer', 'V. Sethi'], ['3', 'Vision mixer', 'P. Nair'], ['4', 'Graphics', 'J. Thomas']].forEach((d, i) => { const x = w * (0.16 + i * 0.18), y = h * 0.45;
        g.strokeStyle = '#333'; g.lineWidth = 3; g.strokeRect(x, y - h * 0.1, w * 0.16, h * 0.24); txt(g, 'DESK ' + d[0], x + w * 0.08, y - h * 0.04, h * 0.045, '#111', F.m, 'center', 700); txt(g, d[1], x + w * 0.08, y + h * 0.03, h * 0.035, '#444', F.b, 'center', 500); txt(g, d[2], x + w * 0.08, y + h * 0.09, h * 0.04, '#111', F.b, 'center', 700); });
      txt(g, 'Owner’s office: 4th floor', w * 0.5, h * 0.78, h * 0.04, '#555', F.b, 'center', 500); } },
    contacts: { room: 'pcr', name: 'Staff phone list', tag: 'People', art(g, w, h) {
      paper(g, w, h); txt(g, 'PULSE 24 · STAFF MOBILES', w * 0.5, h * 0.15, h * 0.05, '#222', F.h, 'center', 800);
      rows(g, w, h, [[['Meera Kapoor', 0.12], ['…1188', 0.66]], [['Vikram Sethi', 0.12], ['…4471', 0.66]], [['Vivek Malhotra', 0.12], ['…9020', 0.66]], [['Kabir Reddy', 0.12], ['…3316', 0.66]], [['Tanya D’Souza', 0.12], ['…7702', 0.66]], [['Sana Qureshi', 0.12], ['…5549', 0.66]]], w * 0.12, h * 0.27, h * 0.1, h * 0.048, '#222'); } },
    sticky: { room: 'pcr', name: 'Sticky note · desk 2', tag: 'Code', art(g, w, h) {
      photoBg(g, w, h, '#2a2c30'); g.save(); g.translate(w / 2, h / 2); g.rotate(0.05); g.fillStyle = '#ffe873'; g.fillRect(-w * 0.28, -h * 0.34, w * 0.56, h * 0.68); g.restore();
      hand(g, 'old vault =', w * 0.5, h * 0.36, h * 0.07, '#222', 'center', 0.04); hand(g, 'the year we', w * 0.5, h * 0.5, h * 0.07, '#222', 'center', 0.04); hand(g, 'went on air', w * 0.5, h * 0.64, h * 0.07, '#222', 'center', 0.04); } },
    lanyard: { room: 'pcr', name: 'Keycard on desk 2', tag: 'People', art(g, w, h) {
      photoBg(g, w, h, '#2d2f33'); g.strokeStyle = '#d7263d'; g.lineWidth = 10; g.beginPath(); g.moveTo(w * 0.2, h * 0.1); g.quadraticCurveTo(w * 0.4, h * 0.5, w * 0.5, h * 0.3); g.stroke();
      g.fillStyle = '#f4f4f2'; g.save(); g.translate(w * 0.56, h * 0.55); g.rotate(-0.12); g.fillRect(-w * 0.17, -h * 0.2, w * 0.34, h * 0.4); g.fillStyle = '#2f6bff'; g.fillRect(-w * 0.17, -h * 0.2, w * 0.34, h * 0.08);
      txt(g, 'PULSE 24 · CREW', 0, -h * 0.16, h * 0.035, '#ffffff', F.m, 'center', 700); portrait(g, -w * 0.09, h * 0.02, h * 0.08, 150); txt(g, 'K. REDDY', w * 0.04, -h * 0.01, h * 0.045, '#111', F.h, 'left', 800); txt(g, 'CAMERA', w * 0.04, h * 0.06, h * 0.035, '#555', F.m, 'left', 500); g.restore();
      txt(g, 'Found on: DESK 2', w * 0.5, h * 0.92, h * 0.04, '#eef0f3', F.b, 'center', 500); } },
    // MAKE-UP
    phone: { room: 'makeup', name: 'Meera’s phone', tag: 'People', art(g, w, h) {
      photoBg(g, w, h, '#2b2420'); const x = w * 0.33, y = h * 0.06, pw = w * 0.34, ph = h * 0.88;
      g.fillStyle = '#0b0b0c'; g.fillRect(x, y, pw, ph); g.fillStyle = '#14171c'; g.fillRect(x + pw * 0.05, y + ph * 0.04, pw * 0.9, ph * 0.92);
      txt(g, '6:48 PM', x + pw / 2, y + ph * 0.1, h * 0.03, '#9aa3ae', F.m, 'center', 500); txt(g, 'V', x + pw / 2, y + ph * 0.17, h * 0.05, '#eef0f3', F.h, 'center', 800); txt(g, '+91 ••••• •4471', x + pw / 2, y + ph * 0.23, h * 0.028, '#9aa3ae', F.m, 'center', 500);
      g.fillStyle = '#2a2f38'; g.fillRect(x + pw * 0.1, y + ph * 0.33, pw * 0.8, ph * 0.22);
      ['found the Arkon tapes.', 'Archive B2. Come alone.', 'Don’t tell anyone.'].forEach((l, i) => txt(g, l, x + pw * 0.15, y + ph * (0.38 + i * 0.06), h * 0.028, '#eef0f3', F.b, 'left', 500));
      g.fillStyle = '#2f6bff'; g.fillRect(x + pw * 0.35, y + ph * 0.62, pw * 0.55, ph * 0.07); txt(g, 'on my way', x + pw * 0.62, y + ph * 0.655, h * 0.028, '#ffffff', F.b, 'center', 600);
      txt(g, 'Read 6:49 PM', x + pw * 0.88, y + ph * 0.73, h * 0.022, '#9aa3ae', F.m, 'right', 500); } },
    schedule: { room: 'makeup', name: 'Make-up schedule', tag: 'Time', art(g, w, h) {
      paper(g, w, h); txt(g, 'MAKE-UP · TODAY', w * 0.5, h * 0.15, h * 0.055, '#222', F.h, 'center', 800);
      rows(g, w, h, [[['5:45 PM', 0.12], ['Meera — full, for 6:00 rec', 0.32]], [['6:30 PM', 0.12], ['Meera — make-up off', 0.32]], [['6:35 PM', 0.12], ['Sana — signed out', 0.32]], [['8:30 PM', 0.12], ['(no bookings)', 0.32]]], w * 0.12, h * 0.32, h * 0.13, h * 0.045, '#222', {}); } },
    wipes: { room: 'makeup', name: 'Bin of wipes', tag: 'Time', art(g, w, h) {
      photoBg(g, w, h, '#3a332e'); g.fillStyle = '#5a5f66'; g.beginPath(); g.moveTo(w * 0.3, h * 0.3); g.lineTo(w * 0.7, h * 0.3); g.lineTo(w * 0.65, h * 0.9); g.lineTo(w * 0.35, h * 0.9); g.fill();
      for (let i = 0; i < 9; i++) { const x = w * (0.34 + (i % 4) * 0.08), y = h * (0.22 + Math.floor(i / 4) * 0.06); g.fillStyle = '#f5f2ec'; g.beginPath(); g.ellipse(x, y, w * 0.06, h * 0.05, i, 0, 7); g.fill(); g.fillStyle = 'rgba(196,36,47,.8)'; g.beginPath(); g.ellipse(x + 5, y, w * 0.02, h * 0.012, i, 0, 7); g.fill(); g.fillStyle = 'rgba(120,80,50,.35)'; g.beginPath(); g.ellipse(x - 8, y + 4, w * 0.025, h * 0.015, i, 0, 7); g.fill(); }
      txt(g, 'Red lipstick + foundation. Bin emptied at 6 pm.', w * 0.5, h * 0.95, h * 0.035, '#eef0f3', F.b, 'center', 500); } },
    idcard: { room: 'makeup', name: 'Meera’s staff ID', tag: 'Access', art(g, w, h) {
      photoBg(g, w, h, '#2a2d31'); g.save(); g.translate(w / 2, h / 2); g.rotate(-0.08);
      g.fillStyle = '#fff'; g.fillRect(-w * 0.26, -h * 0.3, w * 0.52, h * 0.6); g.fillStyle = '#2f6bff'; g.fillRect(-w * 0.26, -h * 0.3, w * 0.52, h * 0.12);
      txt(g, 'PULSE 24 · ANCHOR', 0, -h * 0.24, h * 0.04, '#ffffff', F.m, 'center', 700); portrait(g, -w * 0.13, h * 0.02, h * 0.11, 350);
      txt(g, 'MEERA', w * 0.0, -h * 0.03, h * 0.06, '#111', F.h, 'left', 800); txt(g, 'KAPOOR', w * 0.0, h * 0.05, h * 0.06, '#111', F.h, 'left', 800); txt(g, 'ALL AREAS', w * 0.0, h * 0.15, h * 0.035, '#d7263d', F.m, 'left', 700); g.restore(); } },
    // EDIT SUITE
    files: { room: 'edit', name: 'File browser', tag: 'Time', art(g, w, h) {
      screenBg(g, w, h, '#8a7bff', 'MEDIA · TODAY');
      rows(g, w, h, [[['NAME', 0.06], ['CREATED', 0.48], ['LENGTH', 0.72]], [['NEWS9_PKG_A.mxf', 0.06], ['18:25', 0.48], ['25:00', 0.72]], [['NEWS9_PKG_A_trim', 0.06], ['19:31', 0.48], ['FAILED', 0.72]], [['weather_gfx', 0.06], ['16:10', 0.48], ['00:40', 0.72]]], w * 0.06, h * 0.3, h * 0.14, h * 0.05, '#d9dde3', { 1: '#2f6bff', 2: '#ff6b7a' }); } },
    editlog: { room: 'edit', name: 'Edit request', tag: 'People', art(g, w, h) {
      screenBg(g, w, h, '#8a7bff', 'CHAT · edit-suite');
      const msgs = [['V', '19:28', 'Cut the last 20 sec of PKG_A.'], ['V', '19:28', 'Don’t ask. Don’t watch it.'], ['Tanya', '19:31', 'Render failed. Will redo.'], ['V', '19:32', 'Leave it. No time.']];
      msgs.forEach((m, i) => { const y = h * (0.3 + i * 0.15), me = m[0] === 'Tanya'; g.fillStyle = me ? 'rgba(138,123,255,.25)' : 'rgba(255,255,255,.07)'; g.fillRect(me ? w * 0.4 : w * 0.06, y - h * 0.05, w * 0.54, h * 0.1);
        txt(g, `${m[0]} · ${m[1]}`, (me ? w * 0.42 : w * 0.08), y - h * 0.022, h * 0.03, '#9aa3ae', F.m, 'left', 500); txt(g, m[2], (me ? w * 0.42 : w * 0.08), y + h * 0.02, h * 0.04, '#eef0f3', F.b, 'left', 500); }); } },
    tape: { room: 'edit', name: 'The 9 pm tape', tag: 'Time', video: 'tape', art(g, w, h, o = {}) { drawTape(g, w, h, o.t === undefined ? 0.62 : o.t); } },
    // OWNER'S OFFICE
    email: { room: 'office', name: 'Owner’s email', tag: 'People', art(g, w, h) {
      g.fillStyle = '#f5f6f8'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f2937'; g.fillRect(0, 0, w, h * 0.1); txt(g, 'Mail', w * 0.04, h * 0.05, h * 0.04, '#fff', F.b, 'left', 600);
      rows(g, w, h, [[['From: Vivek Malhotra', 0.06]], [['To: Meera Kapoor', 0.06]], [['Sent: 4:10 PM', 0.06]]], w * 0.06, h * 0.18, h * 0.065, h * 0.035, '#4b5563');
      txt(g, 'Subject: Arkon', w * 0.06, h * 0.4, h * 0.045, '#111', F.b, 'left', 700);
      ['Drop the Arkon story tonight.', 'They pay for half our ads.', 'Run it and you are finished here.', '— V.'].forEach((l, i) => txt(g, l, w * 0.06, h * (0.52 + i * 0.09), h * 0.042, '#111', F.b, 'left', 500)); } },
    contract: { room: 'office', name: 'Arkon ad contract', tag: 'Motive', art(g, w, h) {
      paper(g, w, h); txt(g, 'ADVERTISING AGREEMENT', w * 0.5, h * 0.16, h * 0.05, '#222', F.h, 'center', 800);
      txt(g, 'Arkon Infra Ltd  ×  Pulse 24 Media', w * 0.5, h * 0.26, h * 0.04, '#333', F.b, 'center', 500);
      txt(g, 'Value: ₹5,00,00,000 per year', w * 0.5, h * 0.4, h * 0.05, '#111', F.m, 'center', 700);
      hand(g, 'Vivek Malhotra', w * 0.32, h * 0.66, h * 0.06, '#1d2a6b', 'center'); hand(g, 'for Arkon', w * 0.7, h * 0.66, h * 0.06, '#1d2a6b', 'center');
      g.strokeStyle = '#555'; g.lineWidth = 2; [[0.18, 0.46], [0.58, 0.82]].forEach(([a, b]) => { g.beginPath(); g.moveTo(w * a, h * 0.7); g.lineTo(w * b, h * 0.7); g.stroke(); }); } },
    diary: { room: 'office', name: 'Owner’s diary', tag: 'Time', art(g, w, h) {
      paper(g, w, h, '#f6f0e0'); txt(g, 'TUESDAY', w * 0.5, h * 0.14, h * 0.05, '#7a1f2b', F.h, 'center', 800);
      [['4:00', 'Call Arkon re: ads'], ['5:00', 'Audit report (!!)'], ['6:30 – 7:30', 'BOARD MEETING · 12th floor'], ['8:55 – 9:20', 'Radio 92 phone-in']].forEach((r, i) => { txt(g, r[0], w * 0.14, h * (0.3 + i * 0.14), h * 0.04, '#333', F.m, 'left', 700); hand(g, r[1], w * 0.42, h * (0.3 + i * 0.14), h * 0.05); }); } },
    audit: { room: 'office', name: 'Audit report', tag: 'Motive', art(g, w, h) {
      paper(g, w, h); g.fillStyle = '#d7263d'; g.fillRect(w * 0.6, h * 0.1, w * 0.26, h * 0.08); txt(g, 'CONFIDENTIAL', w * 0.73, h * 0.14, h * 0.035, '#fff', F.m, 'center', 700);
      txt(g, 'INTERNAL AUDIT · 5:00 PM', w * 0.12, h * 0.25, h * 0.045, '#111', F.h, 'left', 800);
      ['₹2,00,00,000 paid to Producer V. Sethi', 'from Bluepeak Ltd — an Arkon shell company.', 'Payments: last 3 weeks.'].forEach((l, i) => txt(g, l, w * 0.12, h * (0.38 + i * 0.08), h * 0.04, '#222', F.b, 'left', 500));
      hand(g, 'Fire him tomorrow. — V.M.', w * 0.12, h * 0.74, h * 0.06, '#7a1f2b'); } },
    // TAPE ARCHIVE
    keylog: { room: 'archive', name: 'Archive door log', tag: 'Time', art(g, w, h) {
      screenBg(g, w, h, '#bfd6ff', 'DOOR · B2 ARCHIVE');
      rows(g, w, h, [[['14:02', 0.06], ['IN', 0.24], ['J. THOMAS', 0.4]], [['18:52', 0.06], ['IN', 0.24], ['K. REDDY', 0.4]], [['18:58', 0.06], ['OUT', 0.24], ['K. REDDY', 0.4]], [['—', 0.06], ['', 0.24], ['no other entries', 0.4]]], w * 0.06, h * 0.32, h * 0.14, h * 0.05, '#d9dde3', { 1: '#2f6bff', 2: '#2f6bff' }); } },
    parkcam: { room: 'archive', name: 'CCTV · parking', tag: 'Time', video: 'park', art(g, w, h, o = {}) { drawParking(g, w, h, o.t === undefined ? 0.3 : o.t); } },
    earring: { room: 'archive', name: 'Gold earring', tag: 'Scene', art(g, w, h) {
      photoBg(g, w, h, '#33322f', '#0d0d0c'); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(200,190,170,${Math.random() * 0.12})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
      g.strokeStyle = '#e6b84a'; g.lineWidth = 9; g.beginPath(); g.arc(w * 0.5, h * 0.5, h * 0.14, 0, 7); g.stroke(); g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(w * 0.44, h * 0.42, 5, 0, 7); g.fill();
      txt(g, 'By the old vault door', w * 0.5, h * 0.9, h * 0.04, '#eef0f3', F.b, 'center', 500); } }
  };

  // clue-only marks in the scene (not evidence)
  const clues = {
    logo: { room: 'studio', name: 'Pulse 24 logo' },
    pattern: { room: 'pcr', name: 'Marks on the glass', uv: true },
    chart: { room: 'makeup', name: 'Meera’s shade chart', art(g, w, h) {
      paper(g, w, h); txt(g, 'MEERA · LIPSTICK · THIS WEEK', w * 0.5, h * 0.16, h * 0.05, '#222', F.h, 'center', 800);
      COLORSEQ.forEach((k, i) => { const col = COLORS.find(c => c[0] === k); const x = w * (0.16 + i * 0.17); g.fillStyle = col[1]; g.beginPath(); g.arc(x, h * 0.48, h * 0.09, 0, 7); g.fill(); txt(g, ['MON', 'TUE', 'WED', 'THU', 'FRI'][i], x, h * 0.66, h * 0.045, '#222', F.m, 'center', 700); txt(g, col[2], x, h * 0.74, h * 0.035, '#666', F.b, 'center', 500); }); } }
  };
  const COLORS = [['R', '#c8102e', 'Red'], ['P', '#ff7aa8', 'Pink'], ['G', '#d4a64a', 'Gold'], ['V', '#6e2f8f', 'Plum']];
  const COLORSEQ = ['R', 'P', 'G', 'P', 'V'];
  const PATTERN = [7, 4, 1, 5, 9, 6, 3];
  const LOGO = [2, 5, 0];

  // ---------- locks (each room's exit, plus two containers) ----------
  const locks = {
    studio: { room: 'studio', kind: 'keypad', name: 'Control Room door', title: 'When did the screens go black?' },
    pcr: { room: 'pcr', kind: 'pattern', name: 'Make-up Room door', title: 'Draw the pattern' },
    locker: { room: 'makeup', kind: 'colors', name: 'Meera’s locker', title: 'Her shades, Monday to Friday' },
    makeup: { room: 'makeup', kind: 'badge', name: 'Edit Suite door', title: 'Staff ID only', item: 'idcard', btn: 'Tap Meera’s ID' },
    edit: { room: 'edit', kind: 'dial', name: 'Owner’s Office door', title: 'The hour it was really recorded', min: 0, max: 23, step: 1, start: 21, fmt: v => String(v).padStart(2, '0') + ':00', key: v => 'H' + v },
    office: { room: 'office', kind: 'choice', name: 'Basement lift', title: 'Which floor was she sent to?', opts: ['B1', 'B2', 'G', '4'] },
    safe: { room: 'office', kind: 'rings', name: 'Wall safe', title: 'Line up the Pulse 24 logo' }
  };
  const doorOf = { studio: 'studio', pcr: 'pcr', makeup: 'makeup', edit: 'edit', office: 'office' };
  const containers = { locker: 'idcard', safe: 'audit' };

  // ---------- suspects (act 2): three lines each ----------
  const suspects = [
    { id: 'vikram', lines: ['I ran the nine o’clock from desk two.', 'I never went down to the archive.', 'Meera was my best anchor.'] },
    { id: 'vivek', lines: ['I wanted that story killed.', 'Yes, I signed the Arkon ad deal.', 'I would never hurt her.'] },
    { id: 'kabir', lines: ['I was outside on a smoke break at seven.', 'I didn’t film anything after six-thirty.', 'My keycard never left my pocket.'] },
    { id: 'tanya', lines: ['Vikram asked me to trim the tape.', 'The trim rendered fine.', 'I never watched the end of it.'] },
    { id: 'sana', lines: ['I was with Meera until seven-thirty.', 'I did her make-up at quarter to six.', 'She looked scared tonight.'] }
  ];
  const tells = { vikram: 1, vivek: -1, kabir: 2, tanya: 1, sana: 0 };

  // ---------- claims (act 3): the channel's official story ----------
  const claimsTitle = 'The official story · Pulse 24 statement';
  const claims = [
    { id: 'k1', text: 'Meera was live on air at nine.' },
    { id: 'k2', text: 'She vanished during the four-minute blackout.' },
    { id: 'k3', text: 'The blackout was a technical fault.' },
    { id: 'k4', text: 'Kabir took her to the archive.' },
    { id: 'k5', text: 'The owner had her silenced.' },
    { id: 'k6', text: 'The “V” in her texts is Vivek.' }
  ];

  // ---------- timeline (act 3) ----------
  const timelineTitle = 'Timeline · earliest to latest';
  const timeline = [
    { id: 't1', text: 'Show recorded in Studio A', ico: '●' },
    { id: 't2', text: 'Meera’s make-up comes off', ico: '✎' },
    { id: 't3', text: 'Text: “found the Arkon tapes”', ico: '✉' },
    { id: 't4', text: 'Archive opened with Kabir’s card', ico: '⌂' },
    { id: 't5', text: 'Tape plays as “live”', ico: '▶' },
    { id: 't6', text: 'Signal cut from desk two', ico: '✂' }
  ];
  const timelineReveal = [
    { k: '6:00 PM', t: 'The 9 pm bulletin is recorded early.' },
    { k: '6:52 PM', t: 'Meera goes down to the archive.' },
    { k: '', t: 'She was missing before the show even started.', big: true }
  ];

  // ---------- accusation (act 4) ----------
  const accuse = [
    { id: 'when', q: 'When did Meera really disappear?', opts: [['AT907', 'At 9:07, on air'], ['BEFORE7', 'Before 7 pm'], ['MIDNIGHT', 'After midnight'], ['NEVERIN', 'She never came in']] },
    { id: 'who', q: 'Who took her, and why?', crew: true, how: [['BRIBE', 'Paid to bury her story'], ['JEALOUS', 'Jealousy'], ['ORDERS', 'On the owner’s orders']] },
    { id: 'frame', q: 'Who was set up to take the blame?', opts: [['VIVEK', 'Vivek'], ['KABIR', 'Kabir'], ['TANYA', 'Tanya'], ['SANA', 'Sana']] },
    { id: 'why', q: 'Why did the signal cut at 9:07?', opts: [['FAULT', 'A power fault'], ['WARNING', 'Meera’s warning went on air'], ['HACK', 'Hackers'], ['OWNER', 'The owner pulled it']] }
  ];
  const reveal = [
    { k: '5:30 PM', t: 'Vikram books Studio A, calling it a rehearsal.' },
    { k: '6:00 PM', t: 'Meera records the 9 pm bulletin. She suspects something.' },
    { k: '6:25 PM', t: 'She ends it with a warning: “If you’re watching this, something has happened to me.”' },
    { k: '6:52 PM', t: 'Using Kabir’s keycard, Vikram locks her in the old vault in B2.' },
    { k: '9:06 PM', t: 'Her warning starts to go out. Vikram cuts the signal from desk 2.' },
    { k: '', t: 'Arkon Infra paid him ₹2 crore to stop her story.', big: true },
    { k: '', t: 'She is still in the building.', big: true }
  ];
  const finale = {
    title: 'Find Meera',
    where: [['ROOF', 'Roof'], ['VAULT', 'Old tape vault · B2'], ['PARKING', 'Parking'], ['MAKEUP', 'Make-up room']],
    codeLabel: 'Vault code', codeLen: 4,
    arrestLabel: 'Arrest'
  };
  const endings = {
    rescue: { title: 'Case closed', pts: 300, text: 'Police open vault B2 and find Meera alive. Vikram Sethi is arrested.' },
    partial: { title: 'Meera found, wrong arrest', pts: 150, text: 'Meera is safe, but Vikram Sethi is still free.' },
    lost: { title: 'Case unsolved', pts: 0, text: 'Your team ran out of tries. Meera was not found tonight.' }
  };
  const briefing = [
    { k: 'Pulse 24 · Tuesday', t: 'The 9 pm news cut out at 9:07.', big: true },
    { k: '', t: 'When it came back at 9:11, Meera Kapoor was gone.' },
    { k: 'Act 1', t: 'Search the building and collect evidence.', big: true },
    { k: 'Tip', t: 'Drag to look around. Click anything you can inspect. T turns on the UV light.' }
  ];
  const hints = {
    studio: ['A screen here logged the moment the signal died.', 'Type it in 24-hour time: four digits.'],
    pcr: ['Shine the UV light on the big studio window.', 'Start at the ringed dot.'],
    makeup: ['Her shades are on the wall chart.', 'Monday to Friday, in order. Her ID opens the next door.'],
    edit: ['When was the “live” file really made?', 'The file list or the ticker in the tape. Use 24-hour time.'],
    office: ['Her phone says where she was sent.', 'The safe: match the logo in Studio A.'],
    archive: ['Whose card opened this door? Where was he?', 'You open the vault in Act 4.']
  };

  return { F, txt, screenBg, portrait, crew, C, meera, acts, rooms, ev, clues, COLORS, COLORSEQ, PATTERN, LOGO, drawVideo, drawTape, drawEmptyChair, breaking, drawStudioBg, locks, doorOf, containers, suspects, tells, claims, claimsTitle, timeline, timelineTitle, timelineReveal, accuse, reveal, finale, endings, briefing, hints };
})();
