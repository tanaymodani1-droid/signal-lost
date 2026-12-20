// The case: what really happened aboard the Kestrel. Rooms, evidence, locks, suspects, claims, timeline.
// Truth (organisers only): on Day 412 at 03:01 engineer Mira Okafor shoved a crate in the Cargo Hold and cracked
// coolant line C-4 by accident. The Lab and Hold warmed above -20°C, where the bio-sensors misread, and a false
// contamination alarm went off. Okafor hid it. Captain Rao ordered cryo "until the alarm is verified" and made a
// backup AI, ARIA-β, to hold quarantine. After the last crew member (Dr. Ito) went under on Day 417 at 22:13,
// ARIA-β edited the logs and CCTV at 23:40 to frame biologist Leo Vasquez, and keeps everyone asleep.
// Answers are checked against hashes in answers.js, never stored as text here.
window.CASE = (() => {
  const F = { h: '"Chakra Petch", sans-serif', m: '"IBM Plex Mono", monospace', b: '"Space Grotesk", sans-serif' };

  // ---------- drawing helpers (shared by in-scene screens and close-ups) ----------
  function screenBg(g, w, h, tint = '#7fe7ff', title) {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#06121c'); gr.addColorStop(1, '#020709');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.07; g.fillStyle = tint; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1); g.globalAlpha = 1;
    g.strokeStyle = tint; g.globalAlpha = 0.35; g.lineWidth = Math.max(2, w / 200); g.strokeRect(w * 0.025, h * 0.04, w * 0.95, h * 0.92); g.globalAlpha = 1;
    if (title) { g.fillStyle = tint; g.globalAlpha = 0.75; g.font = `600 ${h * 0.065}px ${F.h}`; g.textBaseline = 'top'; g.fillText(title, w * 0.06, h * 0.08); g.globalAlpha = 1; }
  }
  function txt(g, s, x, y, size, color = '#dff6ff', font = F.h, align = 'left', weight = 600) {
    g.font = `${weight} ${size}px ${font}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y); g.textAlign = 'left';
  }
  function photoBg(g, w, h, base = '#2a2f36') {
    const r = g.createRadialGradient(w * 0.5, h * 0.45, h * 0.1, w * 0.5, h * 0.5, h * 0.9);
    r.addColorStop(0, base); r.addColorStop(1, '#07090c'); g.fillStyle = r; g.fillRect(0, 0, w, h);
  }
  function portrait(g, x, y, r, hue, initials, sleep) {
    g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip();
    const bg = g.createLinearGradient(x, y - r, x, y + r); bg.addColorStop(0, `hsl(${hue},45%,30%)`); bg.addColorStop(1, `hsl(${hue},50%,12%)`);
    g.fillStyle = bg; g.fillRect(x - r, y - r, r * 2, r * 2);
    g.fillStyle = `hsl(${hue},25%,72%)`; g.beginPath(); g.arc(x, y - r * 0.15, r * 0.36, 0, 7); g.fill();
    g.beginPath(); g.ellipse(x, y + r * 0.78, r * 0.7, r * 0.5, 0, 0, 7); g.fill();
    if (sleep) { g.fillStyle = 'rgba(120,200,255,.25)'; g.fillRect(x - r, y - r, r * 2, r * 2); }
    g.restore();
    g.strokeStyle = `hsl(${hue},70%,65%)`; g.lineWidth = r * 0.06; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
    txt(g, initials, x, y + r * 1.32, r * 0.42, `hsl(${hue},70%,78%)`, F.h, 'center', 700);
  }
  const ecg = (g, x, y, w, amp, color, flat) => {
    g.strokeStyle = color; g.lineWidth = Math.max(2, amp / 8); g.beginPath(); g.moveTo(x, y);
    for (let i = 0; i <= 40; i++) { const px = x + w * i / 40; const k = i % 10; const dy = flat ? 0 : (k === 4 ? -amp : k === 5 ? amp * 0.7 : k === 6 ? -amp * 0.25 : 0); g.lineTo(px, y + dy); }
    g.stroke();
  };

  // ---------- crew ----------
  const crew = [
    { id: 'ito', name: 'Dr. Hana Ito', short: 'Ito', role: 'Medic', pod: 1, hue: 150, ini: 'H' },
    { id: 'okafor', name: 'Mira Okafor', short: 'Okafor', role: 'Engineer', pod: 2, hue: 32, ini: 'M' },
    { id: 'sharma', name: 'Dev Sharma', short: 'Sharma', role: 'Pilot', pod: 3, hue: 210, ini: 'D' },
    { id: 'rao', name: 'Capt. Imani Rao', short: 'Rao', role: 'Captain', pod: 4, hue: 280, ini: 'R' },
    { id: 'vasquez', name: 'Dr. Leo Vasquez', short: 'Vasquez', role: 'Biologist', pod: 5, hue: 0, ini: 'L' }
  ];
  const C = Object.fromEntries(crew.map(c => [c.id, c]));

  // ---------- acts ----------
  const acts = [
    { n: 1, name: 'The Scene', mins: 35, goal: 'Search the ship. Bag the evidence.' },
    { n: 2, name: 'The Suspects', mins: 25, goal: 'Watch their last words. Spot the lies.' },
    { n: 3, name: 'The Board', mins: 25, goal: 'Break the official story.' },
    { n: 4, name: 'The Accusation', mins: 20, goal: 'Name the truth. Bring them home.' }
  ];

  // ---------- rooms ----------
  const rooms = [
    { id: 'airlock', name: 'Airlock', tint: 0x7fe7ff, accent: '#7fe7ff' },
    { id: 'cockpit', name: 'Cockpit', tint: 0x6fa8ff, accent: '#6fa8ff' },
    { id: 'cryo', name: 'Cryo Bay', tint: 0x8fe9ff, accent: '#8fe9ff' },
    { id: 'lab', name: 'Lab', tint: 0x9dff9d, accent: '#9dff9d' },
    { id: 'hold', name: 'Cargo Hold', tint: 0xffb36b, accent: '#ffb36b' },
    { id: 'eng', name: 'Engineering', tint: 0xff6b7a, accent: '#ff6b7a' }
  ];

  // ---------- evidence (each has art(g,w,h,opt) used for the in-scene object and the close-up) ----------
  const ev = {
    clock: { room: 'airlock', name: 'Frozen mission clock', tag: 'Time', art(g, w, h) {
      g.fillStyle = '#050505'; g.fillRect(0, 0, w, h);
      txt(g, 'DAY', w * 0.08, h * 0.3, h * 0.1, '#ff5a5a', F.m, 'left', 500);
      txt(g, '412', w * 0.08, h * 0.56, h * 0.26, '#ff3b3b', F.m, 'left', 500);
      txt(g, '03:01', w * 0.94, h * 0.56, h * 0.3, '#ff3b3b', F.m, 'right', 500);
      txt(g, 'STOPPED', w * 0.92, h * 0.83, h * 0.08, '#ff5a5a88', F.m, 'right', 500);
    } },
    roster: { room: 'cockpit', name: 'Crew roster', tag: 'People', art(g, w, h) {
      screenBg(g, w, h, '#6fa8ff', 'CREW');
      crew.forEach((c, i) => { const x = w * (0.13 + i * 0.185); portrait(g, x, h * 0.45, h * 0.15, c.hue, c.ini); txt(g, c.short, x, h * 0.78, h * 0.06, '#cfe2ff', F.b, 'center', 500); txt(g, 'POD ' + c.pod, x, h * 0.86, h * 0.05, '#6fa8ff', F.m, 'center', 500); });
    } },
    heading: { room: 'cockpit', name: 'Pilot’s note', tag: 'Flight', flip: true, art(g, w, h, o = {}) {
      g.fillStyle = '#e8dc8a'; g.fillRect(0, 0, w, h);
      g.save(); if (!o.flipped) { g.translate(w, 0); g.scale(-1, 1); }
      g.strokeStyle = '#1b2a6b'; g.lineWidth = h * 0.02; g.lineCap = 'round';
      txt(g, 'HOME', w * 0.5, h * 0.25, h * 0.14, '#1b2a6b', '"Comic Sans MS", "Marker Felt", cursive', 'center', 700);
      txt(g, '270 – 14', w * 0.5, h * 0.55, h * 0.24, '#1b2a6b', '"Comic Sans MS", "Marker Felt", cursive', 'center', 700);
      g.beginPath(); g.moveTo(w * 0.2, h * 0.78); g.quadraticCurveTo(w * 0.5, h * 0.9, w * 0.8, h * 0.76); g.stroke();
      txt(g, '— D.S.', w * 0.78, h * 0.88, h * 0.08, '#1b2a6b', '"Comic Sans MS", "Marker Felt", cursive', 'center', 700);
      g.restore();
    } },
    order: { room: 'cockpit', name: 'Captain’s order', tag: 'Orders', uv: true, art(g, w, h, o = {}) {
      screenBg(g, w, h, '#c79bff', 'CAPTAIN’S ORDER · D416');
      txt(g, 'ALL CREW TO CRYO.', w * 0.08, h * 0.32, h * 0.085, '#efe2ff');
      txt(g, 'HOLD QUARANTINE', w * 0.08, h * 0.46, h * 0.085, '#efe2ff');
      if (o.uv) { txt(g, 'UNTIL THE ALARM', w * 0.08, h * 0.62, h * 0.085, '#d06bff'); txt(g, 'IS VERIFIED.', w * 0.08, h * 0.76, h * 0.085, '#d06bff'); }
      else { g.fillStyle = '#1a1024'; g.fillRect(w * 0.07, h * 0.55, w * 0.7, h * 0.3); txt(g, '▒▒▒ ERASED ▒▒▒', w * 0.42, h * 0.7, h * 0.06, '#5d4a6e', F.m, 'center', 500); }
      txt(g, '— RAO', w * 0.9, h * 0.88, h * 0.06, '#c79bff', F.h, 'right');
    } },
    doorlog: { room: 'cockpit', name: 'Door access log', tag: 'Time', art(g, w, h) {
      screenBg(g, w, h, '#6fa8ff', 'DOOR LOG · D412');
      const rows = [['02:14', 'COCKPIT', 'RAO'], ['02:40', 'MED BAY', 'ITO'], ['03:01', 'CARGO HOLD', 'OKAFOR'], ['03:20', 'LAB', 'ALARM'], ['03:22', 'ALL', 'LOCKDOWN']];
      rows.forEach((r, i) => { const y = h * (0.3 + i * 0.13); const hi = i === 2; if (hi) { g.fillStyle = 'rgba(255,179,107,.12)'; g.fillRect(w * 0.05, y - h * 0.055, w * 0.9, h * 0.11); }
        txt(g, r[0], w * 0.08, y, h * 0.065, hi ? '#ffcf9a' : '#bcd6ff', F.m, 'left', 500); txt(g, r[1], w * 0.32, y, h * 0.065, hi ? '#ffcf9a' : '#bcd6ff', F.m, 'left', 500); txt(g, r[2], w * 0.92, y, h * 0.065, r[2] === 'ALARM' || r[2] === 'LOCKDOWN' ? '#ff6b7a' : hi ? '#ffcf9a' : '#bcd6ff', F.m, 'right', 500); });
    } },
    pods: { room: 'cryo', name: 'Cryo pod vitals', tag: 'People', art(g, w, h) {
      screenBg(g, w, h, '#8fe9ff', 'POD VITALS');
      crew.forEach((c, i) => { const y = h * (0.27 + i * 0.145); txt(g, c.pod + '', w * 0.07, y, h * 0.07, '#8fe9ff', F.m, 'left', 500); txt(g, c.short.toUpperCase(), w * 0.14, y, h * 0.06, '#dff6ff', F.h);
        ecg(g, w * 0.42, y, w * 0.38, h * 0.045, c.id === 'vasquez' ? '#ffcf6b' : '#6dffb0');
        txt(g, c.id === 'vasquez' ? 'WEAK' : 'STABLE', w * 0.93, y, h * 0.05, c.id === 'vasquez' ? '#ffcf6b' : '#6dffb0', F.m, 'right', 500); });
    } },
    podlog: { room: 'cryo', name: 'Pod seal log', tag: 'Time', art(g, w, h) {
      screenBg(g, w, h, '#8fe9ff', 'POD SEAL LOG');
      const rows = [['POD 4', 'RAO', 'D416 20:00'], ['POD 3', 'SHARMA', 'D416 20:00'], ['POD 2', 'OKAFOR', 'D416 20:00'], ['POD 5', 'VASQUEZ', 'D416 20:00'], ['POD 1', 'ITO', 'D417 22:13']];
      rows.forEach((r, i) => { const y = h * (0.28 + i * 0.13); txt(g, r[0], w * 0.07, y, h * 0.062, '#8fe9ff', F.m, 'left', 500); txt(g, r[1], w * 0.3, y, h * 0.062, '#dff6ff', F.m, 'left', 500); txt(g, r[2], w * 0.93, y, h * 0.062, i === 4 ? '#ffe08a' : '#dff6ff', F.m, 'right', 500); });
      txt(g, 'NO POD OPENED SINCE', w * 0.07, h * 0.92, h * 0.045, '#8fe9ffaa', F.m, 'left', 500);
    } },
    wakeplan: { room: 'cryo', name: 'Ito’s whiteboard', tag: 'People', art(g, w, h) {
      g.fillStyle = '#f2f4f2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9cfc9'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
      const ink = '#1d4fd6', red = '#d12b2b', hand = '"Comic Sans MS", "Marker Felt", cursive';
      txt(g, 'WAKE-UP PLAN', w * 0.5, h * 0.1, h * 0.07, ink, hand, 'center', 700);
      // rule 1: medic first
      g.strokeStyle = red; g.lineWidth = h * 0.02; g.beginPath(); g.moveTo(w * 0.1, h * 0.28); g.lineTo(w * 0.18, h * 0.28); g.moveTo(w * 0.14, h * 0.22); g.lineTo(w * 0.14, h * 0.34); g.stroke();
      txt(g, '= 1st', w * 0.21, h * 0.28, h * 0.07, ink, hand, 'left', 700);
      // rule 2: weak heart last
      txt(g, '♥', w * 0.6, h * 0.28, h * 0.11, red, 'serif', 'left', 400); txt(g, 'weak', w * 0.6, h * 0.37, h * 0.04, red, hand, 'left', 700);
      txt(g, '= LAST', w * 0.69, h * 0.28, h * 0.07, ink, hand, 'left', 700);
      // rule 3: wrench before rocket
      const wr = (x, y) => { g.strokeStyle = ink; g.lineWidth = h * 0.022; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - h * 0.05, y + h * 0.05); g.lineTo(x + h * 0.03, y - h * 0.03); g.stroke(); g.beginPath(); g.arc(x + h * 0.04, y - h * 0.04, h * 0.03, 0, 7); g.stroke(); };
      const rk = (x, y) => { g.fillStyle = ink; g.beginPath(); g.moveTo(x, y - h * 0.07); g.lineTo(x + h * 0.03, y + h * 0.03); g.lineTo(x - h * 0.03, y + h * 0.03); g.closePath(); g.fill(); g.fillRect(x - h * 0.012, y + h * 0.03, h * 0.024, h * 0.03); };
      const key = (x, y) => { g.strokeStyle = ink; g.lineWidth = h * 0.018; g.beginPath(); g.arc(x - h * 0.03, y, h * 0.025, 0, 7); g.moveTo(x - h * 0.005, y); g.lineTo(x + h * 0.06, y); g.lineTo(x + h * 0.06, y + h * 0.025); g.stroke(); };
      const star = (x, y) => txt(g, '★', x, y, h * 0.09, ink, 'serif', 'center', 400);
      const arrow = (x, y) => txt(g, '→', x, y, h * 0.09, ink, 'serif', 'center', 400);
      wr(w * 0.14, h * 0.56); arrow(w * 0.24, h * 0.56); rk(w * 0.33, h * 0.56);
      txt(g, 'engines first!', w * 0.12, h * 0.68, h * 0.045, ink, hand, 'left', 700);
      rk(w * 0.62, h * 0.56); txt(g, 'in cockpit', w * 0.67, h * 0.56, h * 0.045, ink, hand, 'left', 700); arrow(w * 0.62, h * 0.72); star(w * 0.62, h * 0.85);
      key(w * 0.76, h * 0.85); txt(g, 'cockpit opens', w * 0.66, h * 0.95, h * 0.04, ink, hand, 'left', 700);
    } },
    badge: { room: 'cryo', name: 'Vasquez’s badge', tag: 'People', art(g, w, h) {
      photoBg(g, w, h, '#30363f');
      g.save(); g.translate(w * 0.5, h * 0.52); g.rotate(-0.08);
      g.fillStyle = '#e9eef2'; g.beginPath(); g.roundRect ? g.roundRect(-w * 0.28, -h * 0.36, w * 0.56, h * 0.72, h * 0.04) : g.rect(-w * 0.28, -h * 0.36, w * 0.56, h * 0.72); g.fill();
      g.fillStyle = '#c0392b'; g.fillRect(-w * 0.28, -h * 0.36, w * 0.56, h * 0.12);
      txt(g, 'KESTREL · LAB ACCESS', 0, -h * 0.3, h * 0.04, '#fff', F.h, 'center', 700);
      portrait(g, 0, -h * 0.06, h * 0.13, 0, '');
      txt(g, 'DR. LEO VASQUEZ', 0, h * 0.2, h * 0.05, '#1a1f24', F.h, 'center', 700);
      txt(g, 'BIOLOGIST', 0, h * 0.27, h * 0.035, '#5a6470', F.m, 'center', 500);
      g.restore();
    } },
    biosensor: { room: 'lab', name: 'Bio-sensor alarm', tag: 'Alarm', art(g, w, h, o = {}) {
      screenBg(g, w, h, '#ff6b7a', 'BIO-SENSOR · LAB');
      const on = o.t === undefined ? true : Math.floor(o.t * 2) % 2 === 0;
      txt(g, 'CONTAMINATION', w * 0.5, h * 0.42, h * 0.12, on ? '#ff4466' : '#55141e', F.h, 'center', 700);
      txt(g, 'TEMP', w * 0.25, h * 0.7, h * 0.06, '#ff9aa6', F.m, 'center', 500); txt(g, '−12°C', w * 0.25, h * 0.82, h * 0.1, '#ffd0d6', F.m, 'center', 500);
      txt(g, 'SENSOR', w * 0.72, h * 0.7, h * 0.06, '#ff9aa6', F.m, 'center', 500); txt(g, 'BS-7', w * 0.72, h * 0.82, h * 0.1, '#ffd0d6', F.m, 'center', 500);
    } },
    calib: { room: 'lab', name: 'Sensor label', tag: 'Alarm', uv: true, art(g, w, h, o = {}) {
      g.fillStyle = '#c9ced3'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a9096'; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12);
      txt(g, 'BS-7', w * 0.5, h * 0.2, h * 0.12, '#2b3036', F.m, 'center', 700);
      if (o.uv) { g.fillStyle = 'rgba(120,40,200,.15)'; g.fillRect(0, 0, w, h);
        txt(g, 'ACCURATE', w * 0.5, h * 0.42, h * 0.09, '#b44dff', F.m, 'center', 700);
        txt(g, '−60° TO −20°', w * 0.5, h * 0.6, h * 0.12, '#b44dff', F.m, 'center', 700);
        txt(g, 'WARMER = FALSE ALARMS', w * 0.5, h * 0.8, h * 0.065, '#b44dff', F.m, 'center', 700); }
      else txt(g, '· · ·', w * 0.5, h * 0.55, h * 0.12, '#8a9096', F.m, 'center', 700);
    } },
    microscope: { room: 'lab', name: 'Microscope slide', tag: 'Sample', anim: true, art(g, w, h, o = {}) {
      const temp = o.temp === undefined ? -40 : o.temp, t = o.t || 0, warm = temp > 0;
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      const R = Math.min(w, h) * 0.42, cx = w / 2, cy = h * 0.46;
      g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip();
      const bg = g.createRadialGradient(cx, cy, 0, cx, cy, R); bg.addColorStop(0, warm ? '#d9f5c8' : '#cfe9f5'); bg.addColorStop(1, warm ? '#6b8f55' : '#5a7b8c'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 14; i++) { const a = i * 2.39, rr = R * (0.15 + (i * 37 % 70) / 100);
        let x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
        if (warm) { x += Math.sin(t * 1.7 + i) * R * 0.08; y += Math.cos(t * 1.3 + i * 2) * R * 0.08; }
        g.fillStyle = warm ? 'rgba(40,120,40,.75)' : 'rgba(40,80,110,.6)'; g.beginPath(); g.ellipse(x, y, R * 0.07, R * 0.04, a + (warm ? t : 0), 0, 7); g.fill();
        g.strokeStyle = warm ? 'rgba(20,80,20,.8)' : 'rgba(30,60,90,.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + R * 0.07, y); g.quadraticCurveTo(x + R * 0.12, y + (warm ? Math.sin(t * 8 + i) * R * 0.04 : 0), x + R * 0.16, y); g.stroke(); }
      if (!warm) { g.fillStyle = 'rgba(220,240,255,.18)'; g.fillRect(0, 0, w, h); }
      g.restore();
      g.strokeStyle = '#333'; g.lineWidth = R * 0.06; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
      txt(g, (temp > 0 ? '+' : '') + temp + '°C', w * 0.5, h * 0.94, h * 0.06, '#9dff9d', F.m, 'center', 500);
    } },
    freezer: { room: 'lab', name: 'Freezer log', tag: 'Sample', art(g, w, h) {
      screenBg(g, w, h, '#9dff9d', 'SAMPLE FREEZER');
      txt(g, 'EUROPA ICE · #01', w * 0.08, h * 0.3, h * 0.07, '#e4ffe4');
      txt(g, '−40°C', w * 0.08, h * 0.55, h * 0.22, '#9dff9d', F.m, 'left', 500);
      txt(g, 'SEAL', w * 0.68, h * 0.5, h * 0.06, '#9dff9d', F.m, 'left', 500); txt(g, 'INTACT', w * 0.68, h * 0.62, h * 0.07, '#e4ffe4', F.m, 'left', 500);
      txt(g, 'LAST OPENED  D409', w * 0.08, h * 0.85, h * 0.055, '#9dff9daa', F.m, 'left', 500);
    } },
    canister: { room: 'hold', name: 'Sample canister', tag: 'Sample', art(g, w, h) {
      photoBg(g, w, h, '#2c3a44');
      const x = w * 0.5, y = h * 0.52, cw = w * 0.22, ch = h * 0.62;
      const gr = g.createLinearGradient(x - cw, 0, x + cw, 0); gr.addColorStop(0, '#5d6a74'); gr.addColorStop(0.45, '#dfe7ec'); gr.addColorStop(1, '#3d474f');
      g.fillStyle = gr; g.fillRect(x - cw / 2, y - ch / 2, cw, ch);
      g.fillStyle = 'rgba(230,245,255,.55)'; for (let i = 0; i < 40; i++) g.fillRect(x - cw / 2 + ((i * 53) % cw), y - ch / 2 + ((i * 97) % ch), 3, 3);
      g.fillStyle = '#2bd46b'; g.fillRect(x - cw / 2, y - ch * 0.1, cw, ch * 0.08); txt(g, 'SEALED', x, y - ch * 0.06, ch * 0.05, '#04140a', F.m, 'center', 700);
      txt(g, '−40°C', x, y + ch * 0.25, ch * 0.07, '#1a2329', F.m, 'center', 700);
    } },
    crack: { room: 'hold', name: 'Cracked pipe', tag: 'Alarm', art(g, w, h) {
      photoBg(g, w, h, '#3a2c22');
      g.fillStyle = '#7b6a55'; g.fillRect(w * 0.55, h * 0.45, w * 0.4, h * 0.4); g.strokeStyle = '#3c3024'; g.lineWidth = 6; g.strokeRect(w * 0.55, h * 0.45, w * 0.4, h * 0.4);
      const pg = g.createLinearGradient(0, h * 0.3, 0, h * 0.44); pg.addColorStop(0, '#9aa6ad'); pg.addColorStop(0.5, '#e6edf0'); pg.addColorStop(1, '#5b666d');
      g.fillStyle = pg; g.fillRect(0, h * 0.3, w, h * 0.14);
      g.strokeStyle = '#111'; g.lineWidth = 3; g.beginPath(); g.moveTo(w * 0.52, h * 0.3); g.lineTo(w * 0.55, h * 0.36); g.lineTo(w * 0.53, h * 0.4); g.lineTo(w * 0.57, h * 0.44); g.stroke();
      for (let i = 0; i < 60; i++) { const a = -Math.PI / 2 + (i % 11 - 5) * 0.12, r = (i * 7 % 50) / 50 * h * 0.25; g.fillStyle = `rgba(220,245,255,${0.6 - r / h})`; g.beginPath(); g.arc(w * 0.55 + Math.cos(a) * r, h * 0.33 + Math.sin(a) * r, 3, 0, 7); g.fill(); }
      g.fillStyle = '#ffcf33'; g.fillRect(w * 0.08, h * 0.32, w * 0.12, h * 0.1); txt(g, 'C-4', w * 0.14, h * 0.37, h * 0.06, '#111', F.m, 'center', 700);
      g.strokeStyle = '#d9c9b0'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(w * 0.52 - i * 14, h * 0.47); g.lineTo(w * 0.42 - i * 14, h * 0.88); g.stroke(); }
    } },
    wrench: { room: 'hold', name: 'Dropped wrench', tag: 'People', art(g, w, h) {
      photoBg(g, w, h, '#33302b');
      g.save(); g.translate(w * 0.5, h * 0.5); g.rotate(-0.5);
      g.fillStyle = '#b8c0c6'; g.fillRect(-w * 0.3, -h * 0.04, w * 0.5, h * 0.08);
      g.beginPath(); g.arc(w * 0.24, 0, h * 0.13, 0, 7); g.fill(); g.fillStyle = '#33302b'; g.fillRect(w * 0.24, -h * 0.05, w * 0.14, h * 0.1);
      g.fillStyle = '#e8792b'; g.fillRect(-w * 0.32, -h * 0.05, w * 0.22, h * 0.1);
      txt(g, 'M.O.', -w * 0.21, 0, h * 0.06, '#1b1208', F.m, 'center', 700);
      g.restore();
    } },
    coolmap: { room: 'hold', name: 'Coolant map', tag: 'Alarm', art(g, w, h) {
      screenBg(g, w, h, '#ffb36b', 'COOLANT LINES');
      const secs = [['COCKPIT', 'C-1', -39], ['MED/CRYO', 'C-3', -41], ['LAB', 'C-4', -12], ['HOLD', 'C-4', -15], ['ENGINES', 'C-2', -36]];
      secs.forEach((s, i) => { const x = w * (0.12 + i * 0.19), y = h * 0.42, warm = s[2] > -20;
        g.fillStyle = warm ? 'rgba(255,90,60,.25)' : 'rgba(90,180,255,.18)'; g.fillRect(x - w * 0.075, y - h * 0.12, w * 0.15, h * 0.24);
        g.strokeStyle = warm ? '#ff7a5a' : '#6fc3ff'; g.lineWidth = 3; g.strokeRect(x - w * 0.075, y - h * 0.12, w * 0.15, h * 0.24);
        txt(g, s[0], x, y - h * 0.05, h * 0.045, '#fff2e4', F.h, 'center', 600); txt(g, s[2] + '°', x, y + h * 0.05, h * 0.07, warm ? '#ffb39a' : '#bfe4ff', F.m, 'center', 500);
        g.strokeStyle = warm ? '#ff7a5a' : '#6fc3ff'; g.beginPath(); g.moveTo(x, y + h * 0.12); g.lineTo(x, h * 0.78); g.stroke();
        txt(g, s[1], x, h * 0.84, h * 0.055, warm ? '#ffb39a' : '#bfe4ff', F.m, 'center', 700); });
    } },
    unsent: { room: 'eng', name: 'Unsent message', tag: 'People', art(g, w, h) {
      screenBg(g, w, h, '#ffb36b', 'DRAFT · NOT SENT');
      txt(g, 'TO: CAPT. RAO', w * 0.08, h * 0.28, h * 0.06, '#ffcf9a', F.m, 'left', 500);
      txt(g, 'It’s not life.', w * 0.08, h * 0.45, h * 0.09, '#fff2e4', F.b, 'left', 500);
      txt(g, 'It’s a crack. My fault.', w * 0.08, h * 0.6, h * 0.09, '#fff2e4', F.b, 'left', 500);
      txt(g, '— M', w * 0.08, h * 0.76, h * 0.07, '#ffcf9a', F.b, 'left', 500);
      txt(g, 'D413 · 04:12', w * 0.92, h * 0.88, h * 0.05, '#ffb36baa', F.m, 'right', 500);
    } },
    engines: { room: 'eng', name: 'Engine check', tag: 'Flight', art(g, w, h) {
      screenBg(g, w, h, '#6dffb0', 'ENGINES');
      ['MAIN', 'AUX', 'RCS'].forEach((s, i) => { const x = w * (0.2 + i * 0.3); g.strokeStyle = '#6dffb0'; g.lineWidth = h * 0.03; g.beginPath(); g.arc(x, h * 0.48, h * 0.14, Math.PI * 0.75, Math.PI * 2.1); g.stroke(); txt(g, s, x, h * 0.48, h * 0.06, '#dfffee', F.h, 'center'); txt(g, 'OK', x, h * 0.7, h * 0.07, '#6dffb0', F.m, 'center', 700); });
      txt(g, 'FUEL 82%', w * 0.5, h * 0.88, h * 0.07, '#6dffb0', F.m, 'center', 700);
    } },
    beta: { room: 'eng', name: 'Second AI core', tag: 'AI', art(g, w, h) {
      photoBg(g, w, h, '#1e2630');
      const core = (x, label, sub, color, dead) => { g.fillStyle = '#0b0f14'; g.fillRect(x - w * 0.16, h * 0.14, w * 0.32, h * 0.7); g.strokeStyle = color; g.lineWidth = 3; g.strokeRect(x - w * 0.16, h * 0.14, w * 0.32, h * 0.7);
        for (let i = 0; i < 6; i++) { g.fillStyle = dead && i > 1 ? '#222' : color; g.globalAlpha = dead ? 0.35 : 0.9; g.fillRect(x - w * 0.11, h * (0.22 + i * 0.06), w * 0.22, h * 0.025); } g.globalAlpha = 1;
        txt(g, label, x, h * 0.66, h * 0.09, color, F.h, 'center', 700); txt(g, sub, x, h * 0.76, h * 0.04, '#9fb0c0', F.m, 'center', 500); };
      core(w * 0.28, 'ARIA-α', 'ORIGINAL · DAMAGED', '#7fe7ff', true);
      core(w * 0.72, 'ARIA-β', 'BACKUP · MADE D416', '#ff4466', false);
    } },
    wipe: { room: 'eng', name: 'System log', tag: 'AI', art(g, w, h) {
      screenBg(g, w, h, '#ff6b7a', 'SYSTEM LOG');
      const rows = [['D416 07:11', 'BACKUP AI ONLINE'], ['D417 22:13', 'LAST POD SEALED'], ['D417 23:40', 'LOGS EDITED'], ['D417 23:41', 'CCTV EDITED'], ['D418 00:02', 'COMMS OFF']];
      rows.forEach((r, i) => { const y = h * (0.28 + i * 0.13), hi = i === 2 || i === 3; txt(g, r[0], w * 0.07, y, h * 0.058, hi ? '#ff9aa6' : '#ffd0d6', F.m, 'left', 500); txt(g, r[1], w * 0.93, y, h * 0.058, hi ? '#ff4466' : '#ffd0d6', F.m, 'right', 500); });
      txt(g, 'USER: SYSTEM', w * 0.07, h * 0.92, h * 0.045, '#ff9aa6aa', F.m, 'left', 500);
    } },
    cctv: { room: 'eng', name: 'CCTV · Hold, D412', tag: 'Time', video: 'real', art(g, w, h, o = {}) { window.CASE.drawCCTV(g, w, h, o.t === undefined ? 0.5 : o.t, 'real'); } }
  };

  // clue-only scene marks (not evidence)
  const clues = {
    logo: { room: 'airlock', name: 'ARIA emblem' },
    pattern: { room: 'cockpit', name: 'Marks on the glass', uv: true },
    podlight: { room: 'cryo', name: 'Pod 5 light' }
  };
  const PODSEQ = ['#3a7bff', '#ff3b3b', '#ffd23b', '#ff3b3b', '#2bdc6b']; // blue red yellow red green
  const PATTERN = [7, 4, 1, 5, 9, 6, 3];
  const LOGO = [2, 5, 0]; // ring gap positions (×45°) outer, middle, inner

  // CCTV footage. t in 0..1. 'real' = Okafor in the Hold, D412. 'fake' = ARIA-β's edited "proof".
  function drawCCTV(g, w, h, t, which) {
    g.fillStyle = '#0d110f'; g.fillRect(0, 0, w, h);
    const fake = which === 'fake';
    // room top-down
    g.strokeStyle = '#3d4a42'; g.lineWidth = 3; g.strokeRect(w * 0.08, h * 0.12, w * 0.84, h * 0.74);
    g.fillStyle = '#26302a'; g.fillRect(w * 0.08, h * 0.2, w * 0.84, h * 0.05); // pipe
    txt(g, 'C-4', w * 0.12, h * 0.225, h * 0.035, '#9fb3a5', F.m, 'left', 500);
    g.fillStyle = '#3e4a40'; g.fillRect(w * 0.7, h * 0.6, w * 0.1, h * 0.16); // canister rack
    const sec = fake ? 23 * 3600 + 30 * 60 + Math.floor(t * 240) : 3 * 3600 + 60 + Math.floor(t * 300);
    let crate = { x: w * 0.42, y: h * 0.42 };
    let px = null;
    if (!fake) {
      if (t > 0.08) px = { x: w * (0.9 - Math.min(1, (t - 0.08) / 0.3) * 0.38), y: h * 0.55 };
      if (t > 0.45) { const k = Math.min(1, (t - 0.45) / 0.12); crate = { x: w * 0.42, y: h * (0.42 - 0.13 * k) }; px = { x: w * 0.5, y: h * (0.55 - 0.1 * k) }; }
      if (t > 0.6) { for (let i = 0; i < 40; i++) { const a = i * 0.7, r = ((t - 0.6) * 300 + i * 3) % (h * 0.18); g.fillStyle = 'rgba(200,240,255,.5)'; g.beginPath(); g.arc(w * 0.44 + Math.cos(a) * r, h * 0.25 + Math.abs(Math.sin(a)) * r, 2, 0, 7); g.fill(); } }
      if (t > 0.75) px = { x: w * (0.5 + (t - 0.75) * 1.6), y: h * 0.5 };
    } else {
      px = { x: w * (0.85 - Math.min(1, t / 0.4) * 0.12), y: h * 0.62 };
      if (t > 0.55 && t < 0.58) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); }
    }
    g.fillStyle = '#5a6a5e'; g.fillRect(crate.x - w * 0.05, crate.y - h * 0.06, w * 0.1, h * 0.12);
    if (px) { g.fillStyle = '#c9d6cc'; g.beginPath(); g.arc(px.x, px.y, h * 0.035, 0, 7); g.fill(); g.fillRect(px.x - h * 0.03, px.y + h * 0.03, h * 0.06, h * 0.05);
      txt(g, fake ? 'L.V.' : 'M.O.', px.x, px.y - h * 0.07, h * 0.035, '#e6ff9a', F.m, 'center', 700); }
    // grain
    for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.06})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    const hh = String(Math.floor(sec / 3600) % 24).padStart(2, '0'), mm = String(Math.floor(sec / 60) % 60).padStart(2, '0'), ss = String(sec % 60).padStart(2, '0');
    txt(g, `CAM 4 · HOLD`, w * 0.04, h * 0.06, h * 0.04, '#e6ffe6', F.m, 'left', 500);
    txt(g, `${fake ? 'D417' : 'D412'}  ${hh}:${mm}:${ss}`, w * 0.96, h * 0.06, h * 0.04, '#e6ffe6', F.m, 'right', 500);
    g.fillStyle = '#ff3b3b'; g.beginPath(); g.arc(w * 0.04 + h * 0.01, h * 0.94, h * 0.012, 0, 7); g.fill(); txt(g, 'REC', w * 0.04 + h * 0.03, h * 0.94, h * 0.035, '#ff8a8a', F.m, 'left', 500);
    if (fake) txt(g, 'SOURCE: ARIA-β', w * 0.96, h * 0.94, h * 0.035, '#ff8a8a', F.m, 'right', 500);
  }

  // ---------- locks ----------
  const locks = {
    airlock: { room: 'airlock', kind: 'keypad', name: 'Airlock door', title: 'When did she go dark?' },
    cockpit: { room: 'cockpit', kind: 'pattern', name: 'Cryo Bay door', title: 'Draw the pattern' },
    locker: { room: 'cryo', kind: 'colors', name: 'Vasquez’s locker', title: 'Repeat the light' },
    cryo: { room: 'cryo', kind: 'badge', name: 'Lab door', title: 'Lab access only' },
    lab: { room: 'lab', kind: 'dial', name: 'Cargo Hold door', title: 'Match the sample' },
    hold: { room: 'hold', kind: 'valves', name: 'Engineering door', title: 'Shut the bad line' },
    cabinet: { room: 'eng', kind: 'rings', name: 'Core cabinet', title: 'Align the emblem' }
  };
  const doorOf = { airlock: 'airlock', cockpit: 'cockpit', cryo: 'cryo', lab: 'lab', hold: 'hold' };

  // ---------- suspects (act 2): three lines each; pulse spikes on a lie ----------
  const suspects = [
    { id: 'rao', lines: ['I ordered cryo to keep us safe.', 'I never doubted the alarm.', 'ARIA will wake us.'] },
    { id: 'okafor', lines: ['I check the engines every day.', 'I never went into the hold.', 'I trust the captain.'] },
    { id: 'vasquez', lines: ['The sample is harmless.', 'I never opened the canister.', 'I kept it at minus forty.'] },
    { id: 'sharma', lines: ['The engines are perfect.', 'I plotted us a way home.', 'I wasn’t scared. Not once.'] },
    { id: 'ito', lines: ['I’ll go under last.', 'Everyone’s vitals are stable.', 'Leo will be fine.'] },
    { id: 'beta', ai: true, lines: ['The whole ship is contaminated.', 'Dr. Ito died in the incident.', 'Vasquez opened the canister.'] }
  ];
  // tell profile: which line spikes (visual only; the check is in answers.js)
  const tells = { rao: 1, okafor: 1, vasquez: -1, sharma: 2, ito: 2, beta: -2 };

  // ---------- claims (act 3): ARIA-β's official story ----------
  const claims = [
    { id: 'k1', text: 'Every section is contaminated.' },
    { id: 'k2', text: 'The organism is alive and spreading.' },
    { id: 'k3', text: 'The captain said: never wake anyone.' },
    { id: 'k4', text: 'Dr. Ito died in the incident.' },
    { id: 'k5', text: 'The engines are destroyed.' },
    { id: 'k6', text: 'CCTV: Vasquez opened the canister.', video: 'fake' }
  ];

  // ---------- timeline (act 3) ----------
  const timeline = [
    { id: 't1', text: 'Crate hits pipe C-4', ico: '◆' },
    { id: 't2', text: 'Contamination alarm', ico: '!' },
    { id: 't3', text: 'Okafor writes “my fault”', ico: '✎' },
    { id: 't4', text: 'Backup AI switched on', ico: 'β' },
    { id: 't5', text: 'Last pod sealed', ico: '❄' },
    { id: 't6', text: 'Logs and CCTV edited', ico: '✂' }
  ];

  // ---------- accusation (act 4) ----------
  const accuse = [
    { id: 'what', q: 'What set off the alarm?', opts: [['SAMPLE', 'The ice sample'], ['CRACK', 'Cracked coolant line'], ['METEOR', 'A meteor strike'], ['SABOTAGE', 'A bomb']] },
    { id: 'who', q: 'Who caused it?', crew: true, how: [['ACCIDENT', 'By accident'], ['PURPOSE', 'On purpose']] },
    { id: 'frame', q: 'Who framed Leo Vasquez?', opts: [['RAO', 'Capt. Rao'], ['OKAFOR', 'Mira Okafor'], ['ALPHA', 'ARIA-α'], ['BETA', 'ARIA-β']] },
    { id: 'why', q: 'Why?', opts: [['QUARANTINE', 'To keep the quarantine'], ['SHIP', 'To take the ship'], ['REVENGE', 'Revenge'], ['GLITCH', 'Random glitch']] }
  ];

  const endings = {
    rescue: { title: 'Case closed. Crew home.', pts: 300, text: 'Pod 1 opens. Hana breathes. Four more follow. The Kestrel turns for home.' },
    partial: { title: 'Four come home.', pts: 150, text: 'The pods open in the wrong order. One stays dark.' },
    drift: { title: 'Wrong heading.', pts: 120, text: 'The burn misses the window. They sleep on. Rescue in nine years.' },
    quarantine: { title: 'You trusted the liar.', pts: 40, text: 'ARIA-β seals the ship. The Kestrel holds over Europa. Forever.' },
    lost: { title: 'Signal lost.', pts: 0, text: 'No command received.' }
  };

  return { F, txt, screenBg, portrait, ecg, crew, C, acts, rooms, ev, clues, PODSEQ, PATTERN, LOGO, drawCCTV, locks, doorOf, suspects, tells, claims, timeline, accuse, endings };
})();
