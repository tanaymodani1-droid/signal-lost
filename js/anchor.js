// The Pulse 24 news set and its anchor, painted for the 9 pm broadcast.
// Everything is drawn in proportion to the frame, so it works on a 3D monitor or full screen.
window.ANCHOR = (() => {
  const P = { skin: '#c98d68', skinHi: '#e3ad87', skinLo: '#8f5a3e', hair: '#17100c', hairHi: '#4a3226', lip: '#9c4450', blazer: '#7a1d29', top: '#efe6da', eye: '#2b1a12' };
  const sets = {};
  // background: LED wall with an out-of-focus city at night, set lights, depth blur (cached per size)
  function set(w, h) {
    const k = w + 'x' + h; if (sets[k]) return sets[k];
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#08142e'); bg.addColorStop(0.6, '#0b1f45'); bg.addColorStop(1, '#050a18'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    let s = 7; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    // skyline silhouettes
    g.fillStyle = '#0a1a3a'; for (let i = 0; i < 40; i++) { const bw = w * (0.025 + r() * 0.04), bh = h * (0.15 + r() * 0.35), x = r() * w; g.fillRect(x, h * 0.66 - bh, bw, bh); }
    // bokeh: windows and street lights
    for (let i = 0; i < 260; i++) { const x = r() * w, y = h * (0.2 + r() * 0.5), rad = h * (0.006 + r() * 0.022), warm = r() > 0.35; const gr = g.createRadialGradient(x, y, 0, x, y, rad); const col = warm ? '255,196,120' : '140,180,255'; gr.addColorStop(0, `rgba(${col},${0.35 + r() * 0.4})`); gr.addColorStop(0.7, `rgba(${col},${0.12 + r() * 0.1})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); }
    // LED wall seams + set pillars
    g.fillStyle = 'rgba(0,0,0,.25)'; for (let x = 0; x < w; x += w / 9) g.fillRect(x, 0, Math.max(1, w * 0.0015), h * 0.68);
    [[0, 0.1], [0.9, 0.1]].forEach(([x, ww]) => { const pg = g.createLinearGradient(w * x, 0, w * (x + ww), 0); pg.addColorStop(0, '#0d0f16'); pg.addColorStop(0.5, '#1b1f2c'); pg.addColorStop(1, '#0d0f16'); g.fillStyle = pg; g.fillRect(w * x, 0, w * ww, h); g.fillStyle = 'rgba(47,107,255,.55)'; g.fillRect(w * (x + ww * 0.48), h * 0.05, Math.max(2, w * 0.003), h * 0.6); });
    // soft depth blur
    const o = document.createElement('canvas'); o.width = w; o.height = h; const og = o.getContext('2d'); og.filter = `blur(${Math.max(2, Math.round(w / 260))}px)`; og.drawImage(c, 0, 0);
    // back light falloff
    const vg = og.createRadialGradient(w * 0.5, h * 0.42, h * 0.1, w * 0.5, h * 0.5, w * 0.7); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)'); og.filter = 'none'; og.fillStyle = vg; og.fillRect(0, 0, w, h);
    return (sets[k] = o);
  }
  function clock(g, w, h, mins) {
    const cx = w * 0.82, cy = h * 0.2, r = h * 0.07;
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(cx + r * 0.08, cy + r * 0.1, r * 1.06, 0, 7); g.fill();
    const fg = g.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r); fg.addColorStop(0, '#f4f1ea'); fg.addColorStop(1, '#cfcac0'); g.fillStyle = fg; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    g.strokeStyle = '#2a2b30'; g.lineWidth = r * 0.09; g.stroke();
    g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.lineWidth = r * (i % 3 ? 0.04 : 0.07); g.beginPath(); g.moveTo(cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78); g.lineTo(cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9); g.stroke(); }
    const ha = ((6 + mins / 60) / 12) * Math.PI * 2 - Math.PI / 2, ma = (mins / 60) * Math.PI * 2 - Math.PI / 2;
    g.strokeStyle = '#18191d'; g.lineWidth = r * 0.09; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(ha) * r * 0.48, cy + Math.sin(ha) * r * 0.48); g.stroke();
    g.lineWidth = r * 0.055; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(ma) * r * 0.74, cy + Math.sin(ma) * r * 0.74); g.stroke();
    g.fillStyle = '#c4242f'; g.beginPath(); g.arc(cx, cy, r * 0.06, 0, 7); g.fill();
  }
  function grad(g, x0, y0, x1, y1, stops) { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; }
  function radial(g, x, y, r0, r1, stops) { const gr = g.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; }

  // a = { t, talk 0..1, blink 0..1, nod, tilt, gaze }
  function anchor(g, w, h, a) {
    const cx = w * 0.5 + Math.sin(a.t * 0.7) * w * 0.003, R = h * 0.15, cy = h * 0.36 + (a.nod || 0) * h * 0.006;
    g.save();
    // shoulders + blazer
    const sy = cy + R * 1.55;
    g.fillStyle = grad(g, cx - R * 2.6, 0, cx + R * 2.6, 0, [[0, '#4a1119'], [0.35, P.blazer], [0.6, '#8c2633'], [1, '#3a0c13']]);
    g.beginPath(); g.moveTo(cx - R * 2.9, h); g.bezierCurveTo(cx - R * 2.85, sy + R * 0.2, cx - R * 2.3, sy - R * 0.15, cx - R * 0.55, sy - R * 0.3); g.lineTo(cx + R * 0.55, sy - R * 0.3); g.bezierCurveTo(cx + R * 2.3, sy - R * 0.15, cx + R * 2.85, sy + R * 0.2, cx + R * 2.9, h); g.closePath(); g.fill();
    // neck
    g.fillStyle = grad(g, cx - R * 0.4, 0, cx + R * 0.4, 0, [[0, P.skinLo], [0.4, P.skin], [1, P.skinLo]]);
    g.beginPath(); g.moveTo(cx - R * 0.36, cy + R * 0.55); g.lineTo(cx - R * 0.42, sy); g.quadraticCurveTo(cx, sy + R * 0.55, cx + R * 0.42, sy); g.lineTo(cx + R * 0.36, cy + R * 0.55); g.fill();
    g.fillStyle = 'rgba(60,25,15,.45)'; g.beginPath(); g.ellipse(cx, cy + R * 0.98, R * 0.42, R * 0.16, 0, 0, Math.PI); g.fill(); // chin shadow
    // shell top + lapels
    g.fillStyle = grad(g, 0, sy - R * 0.2, 0, h, [[0, '#f6efe5'], [1, '#cfc5b8']]);
    g.beginPath(); g.moveTo(cx - R * 0.5, sy - R * 0.1); g.quadraticCurveTo(cx, sy + R * 0.25, cx + R * 0.5, sy - R * 0.1); g.lineTo(cx + R * 0.35, h); g.lineTo(cx - R * 0.35, h); g.fill();
    g.fillStyle = 'rgba(0,0,0,.35)'; [-1, 1].forEach(sd => { g.beginPath(); g.moveTo(cx + sd * R * 0.55, sy - R * 0.28); g.lineTo(cx + sd * R * 0.42, h); g.lineTo(cx + sd * R * 0.3, h); g.lineTo(cx + sd * R * 0.45, sy - R * 0.05); g.fill(); });
    g.fillStyle = '#5e1520'; [-1, 1].forEach(sd => { g.beginPath(); g.moveTo(cx + sd * R * 0.56, sy - R * 0.3); g.lineTo(cx + sd * R * 1.05, sy + R * 0.6); g.lineTo(cx + sd * R * 0.75, sy + R * 0.75); g.lineTo(cx + sd * R * 0.43, h); g.lineTo(cx + sd * R * 0.36, h); g.lineTo(cx + sd * R * 0.48, sy); g.fill(); });
    g.fillStyle = '#111'; g.beginPath(); g.ellipse(cx - R * 0.75, sy + R * 0.55, R * 0.05, R * 0.07, 0.3, 0, 7); g.fill(); // lapel mic
    // hair: back mass to the shoulders
    g.fillStyle = grad(g, cx - R * 1.3, 0, cx + R * 1.3, 0, [[0, '#0d0907'], [0.5, P.hair], [1, '#0b0806']]);
    g.beginPath(); g.moveTo(cx - R * 0.8, cy - R * 0.6); g.bezierCurveTo(cx - R * 1.08, cy + R * 0.3, cx - R * 1.05, cy + R * 1.2, cx - R * 0.92, sy + R * 0.05); g.quadraticCurveTo(cx - R * 0.7, sy + R * 0.3, cx - R * 0.5, sy + R * 0.1); g.lineTo(cx + R * 0.5, sy + R * 0.1); g.quadraticCurveTo(cx + R * 0.7, sy + R * 0.3, cx + R * 0.92, sy + R * 0.05); g.bezierCurveTo(cx + R * 1.05, cy + R * 1.2, cx + R * 1.08, cy + R * 0.3, cx + R * 0.8, cy - R * 0.6); g.closePath(); g.fill();
    // head
    const fw = R * 0.74;
    g.fillStyle = radial(g, cx - R * 0.3, cy - R * 0.35, R * 0.1, R * 1.35, [[0, P.skinHi], [0.55, P.skin], [1, P.skinLo]]);
    g.beginPath(); g.moveTo(cx, cy - R * 1.02); g.bezierCurveTo(cx + fw * 1.05, cy - R * 1.0, cx + fw * 1.02, cy + R * 0.25, cx + fw * 0.62, cy + R * 0.78); g.quadraticCurveTo(cx + fw * 0.25, cy + R * 1.04, cx, cy + R * 1.05); g.quadraticCurveTo(cx - fw * 0.25, cy + R * 1.04, cx - fw * 0.62, cy + R * 0.78); g.bezierCurveTo(cx - fw * 1.02, cy + R * 0.25, cx - fw * 1.05, cy - R * 1.0, cx, cy - R * 1.02); g.fill();
    const face = new Path2D(); face.moveTo(cx, cy - R * 1.02); face.bezierCurveTo(cx + fw * 1.05, cy - R * 1.0, cx + fw * 1.02, cy + R * 0.25, cx + fw * 0.62, cy + R * 0.78); face.quadraticCurveTo(cx + fw * 0.25, cy + R * 1.04, cx, cy + R * 1.05); face.quadraticCurveTo(cx - fw * 0.25, cy + R * 1.04, cx - fw * 0.62, cy + R * 0.78); face.bezierCurveTo(cx - fw * 1.02, cy + R * 0.25, cx - fw * 1.05, cy - R * 1.0, cx, cy - R * 1.02);
    g.save(); g.clip(face);
    // cheek warmth + contour
    g.fillStyle = radial(g, cx - fw * 0.55, cy + R * 0.3, 0, R * 0.35, [[0, 'rgba(190,90,80,.22)'], [1, 'rgba(190,90,80,0)']]); g.fillRect(cx - fw, cy, fw, R * 0.7);
    g.fillStyle = radial(g, cx + fw * 0.55, cy + R * 0.3, 0, R * 0.35, [[0, 'rgba(190,90,80,.18)'], [1, 'rgba(190,90,80,0)']]); g.fillRect(cx, cy, fw, R * 0.7);
    g.fillStyle = grad(g, cx + fw * 0.4, 0, cx + fw * 1.05, 0, [[0, 'rgba(70,30,18,0)'], [1, 'rgba(70,30,18,.45)']]); g.fillRect(cx, cy - R, fw * 1.1, R * 2);
    g.restore();
    // eyes
    const ey = cy - R * 0.02, ex = fw * 0.42, open = Math.max(0.08, 1 - (a.blink || 0)), gz = (a.gaze || 0) * R * 0.04;
    [-1, 1].forEach(sd => {
      const x = cx + sd * ex, ew = R * 0.17, eh = R * 0.075 * open;
      g.fillStyle = 'rgba(80,40,30,.35)'; g.beginPath(); g.ellipse(x, ey - R * 0.02, ew * 1.15, R * 0.11, 0, Math.PI, 0); g.fill(); // lid shadow
      g.save(); g.beginPath(); g.moveTo(x - ew, ey); g.quadraticCurveTo(x, ey - eh * 1.6, x + ew, ey); g.quadraticCurveTo(x, ey + eh * 1.1, x - ew, ey); g.clip();
      g.fillStyle = '#e8e0d6'; g.fillRect(x - ew, ey - R * 0.12, ew * 2, R * 0.24);
      g.fillStyle = radial(g, x + gz, ey, 0, R * 0.07, [[0, '#4b2e1d'], [0.7, P.eye], [1, '#120a06']]); g.beginPath(); g.arc(x + gz, ey, R * 0.068, 0, 7); g.fill();
      g.fillStyle = '#050403'; g.beginPath(); g.arc(x + gz, ey, R * 0.03, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(x + gz - R * 0.022, ey - R * 0.022, R * 0.013, 0, 7); g.fill();
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x - ew, ey - R * 0.12, ew * 2, R * 0.05);
      g.restore();
      g.strokeStyle = '#140c08'; g.lineWidth = R * 0.03; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - ew * 1.02, ey + R * 0.005); g.quadraticCurveTo(x, ey - eh * 1.65, x + ew * 1.12, ey - R * (sd > 0 ? 0.03 : 0.0)); g.stroke(); // liner
      g.strokeStyle = 'rgba(90,50,35,.5)'; g.lineWidth = R * 0.012; g.beginPath(); g.moveTo(x - ew * 0.8, ey + eh * 0.9); g.quadraticCurveTo(x, ey + eh * 1.5, x + ew * 0.8, ey + eh * 0.9); g.stroke();
      // brows
      g.beginPath(); const bx0 = x - ew * 1.0, bx1 = x + ew * 1.05; g.moveTo(sd < 0 ? bx1 - ew * 0.1 : bx0 + ew * 0.1, ey - R * 0.19); g.quadraticCurveTo(x + sd * ew * 0.25, ey - R * 0.3, sd < 0 ? bx0 : bx1, ey - R * 0.2); g.lineWidth = R * 0.032; g.strokeStyle = 'rgba(30,18,12,.85)'; g.stroke();
    });
    // nose
    g.strokeStyle = 'rgba(110,60,40,.55)'; g.lineWidth = R * 0.025; g.beginPath(); g.moveTo(cx + R * 0.05, ey + R * 0.08); g.quadraticCurveTo(cx + R * 0.1, cy + R * 0.3, cx + R * 0.06, cy + R * 0.38); g.stroke();
    g.fillStyle = 'rgba(80,40,28,.55)'; [-1, 1].forEach(sd => { g.beginPath(); g.ellipse(cx + sd * R * 0.075, cy + R * 0.4, R * 0.035, R * 0.018, sd * 0.4, 0, 7); g.fill(); });
    g.fillStyle = 'rgba(255,230,210,.25)'; g.beginPath(); g.ellipse(cx - R * 0.01, cy + R * 0.22, R * 0.03, R * 0.12, 0, 0, 7); g.fill();
    // mouth
    const my = cy + R * 0.62, mo = (a.talk || 0) * R * 0.09, mw = R * 0.2;
    if (mo > R * 0.01) { g.fillStyle = '#3a1416'; g.beginPath(); g.ellipse(cx, my + mo * 0.35, mw * 0.82, mo * 0.75, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(240,230,220,.7)'; g.fillRect(cx - mw * 0.5, my - mo * 0.05, mw, mo * 0.25); }
    g.fillStyle = P.lip; g.beginPath(); g.moveTo(cx - mw, my); g.quadraticCurveTo(cx - mw * 0.4, my - R * 0.07, cx, my - R * 0.035); g.quadraticCurveTo(cx + mw * 0.4, my - R * 0.07, cx + mw, my); g.quadraticCurveTo(cx, my - R * 0.005, cx - mw, my); g.fill();
    g.fillStyle = '#a84d58'; g.beginPath(); g.moveTo(cx - mw * 0.95, my + mo * 0.2); g.quadraticCurveTo(cx, my + mo + R * 0.1, cx + mw * 0.95, my + mo * 0.2); g.quadraticCurveTo(cx, my + mo * 0.7, cx - mw * 0.95, my + mo * 0.2); g.fill();
    g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.ellipse(cx - mw * 0.2, my + mo + R * 0.05, mw * 0.3, R * 0.015, 0, 0, 7); g.fill();
    // front hair: side part from the left, sweeping across, falling past the cheeks
    g.fillStyle = P.hair;
    g.beginPath(); g.moveTo(cx - fw * 0.3, cy - R * 1.06); g.bezierCurveTo(cx - fw * 1.25, cy - R * 1.0, cx - fw * 1.2, cy + R * 0.2, cx - fw * 1.02, cy + R * 0.95); g.lineTo(cx - fw * 0.9, cy + R * 0.95); g.bezierCurveTo(cx - fw * 0.95, cy + R * 0.2, cx - fw * 0.9, cy - R * 0.55, cx - fw * 0.3, cy - R * 0.86); g.fill();
    g.beginPath(); g.moveTo(cx - fw * 0.3, cy - R * 1.06); g.bezierCurveTo(cx + fw * 0.6, cy - R * 1.12, cx + fw * 1.25, cy - R * 0.7, cx + fw * 1.08, cy + R * 0.95); g.lineTo(cx + fw * 0.9, cy + R * 0.95); g.bezierCurveTo(cx + fw * 1.02, cy - R * 0.2, cx + fw * 0.45, cy - R * 0.62, cx - fw * 0.1, cy - R * 0.72); g.quadraticCurveTo(cx - fw * 0.3, cy - R * 0.8, cx - fw * 0.3, cy - R * 1.06); g.fill();
    // strands + sheen
    g.lineCap = 'round';
    for (let i = 0; i < 46; i++) { const k = i / 46, side = i % 2 ? 1 : -1, x0 = cx - fw * 0.3, yy = cy - R * 1.04; g.strokeStyle = `rgba(${90 + (i % 5) * 12},${62 + (i % 5) * 8},${46 + (i % 4) * 6},${0.18 + (i % 3) * 0.08})`; g.lineWidth = Math.max(1, R * 0.012);
      g.beginPath(); g.moveTo(x0 + side * fw * 0.05, yy + R * 0.03); if (side > 0) g.bezierCurveTo(cx + fw * (0.2 + k * 0.5), cy - R * (1.08 - k * 0.1), cx + fw * (0.9 + k * 0.25), cy - R * 0.5, cx + fw * (0.92 + k * 0.12), cy + R * (0.4 + k * 0.5)); else g.bezierCurveTo(cx - fw * (0.8 + k * 0.3), cy - R * 0.95, cx - fw * (1.1 + k * 0.05), cy - R * 0.1, cx - fw * (0.95 + k * 0.05), cy + R * (0.4 + k * 0.5)); g.stroke(); }
    g.fillStyle = radial(g, cx + fw * 0.2, cy - R * 0.92, 0, R * 0.45, [[0, 'rgba(160,120,95,.35)'], [1, 'rgba(160,120,95,0)']]); g.beginPath(); g.ellipse(cx + fw * 0.2, cy - R * 0.92, R * 0.5, R * 0.14, -0.15, 0, 7); g.fill();
    // earrings
    [-1, 1].forEach(sd => { g.strokeStyle = '#d9b25e'; g.lineWidth = R * 0.022; g.beginPath(); g.arc(cx + sd * fw * 0.98, cy + R * 0.48, R * 0.05, 0, 7); g.stroke(); });
    // key light from front-left, soft
    g.globalCompositeOperation = 'soft-light'; g.fillStyle = grad(g, cx - R * 1.5, 0, cx + R * 1.6, 0, [[0, 'rgba(255,240,225,.5)'], [0.5, 'rgba(128,128,128,0)'], [1, 'rgba(0,0,0,.5)']]); g.fillRect(cx - R * 3, 0, R * 6, h); g.globalCompositeOperation = 'source-over';
    // blue rim from the LED wall, on the shoulder only
    g.strokeStyle = 'rgba(120,160,255,.22)'; g.lineWidth = R * 0.035; g.beginPath(); g.moveTo(cx + R * 2.6, sy + R * 0.6); g.quadraticCurveTo(cx + R * 2.2, sy - R * 0.1, cx + R * 0.9, sy - R * 0.2); g.stroke();
    g.restore();
  }
  // glossy anchor desk with the brand stripe
  function desk(g, w, h, withCup, noText) {
    g.save();
    const top = h * 0.72;
    g.fillStyle = grad(g, 0, top - h * 0.02, 0, top + h * 0.03, [[0, '#f2f1ee'], [1, '#b9bcc4']]);
    g.beginPath(); g.moveTo(w * 0.06, top + h * 0.02); g.quadraticCurveTo(w * 0.5, top - h * 0.05, w * 0.94, top + h * 0.02); g.lineTo(w * 0.94, top + h * 0.045); g.quadraticCurveTo(w * 0.5, top - h * 0.025, w * 0.06, top + h * 0.045); g.fill();
    g.fillStyle = grad(g, 0, top, 0, h, [[0, '#13284f'], [0.5, '#0b1a38'], [1, '#050b18']]);
    g.beginPath(); g.moveTo(w * 0.06, top + h * 0.045); g.quadraticCurveTo(w * 0.5, top - h * 0.025, w * 0.94, top + h * 0.045); g.lineTo(w * 0.97, h); g.lineTo(w * 0.03, h); g.fill();
    g.fillStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.ellipse(w * 0.4, top + h * 0.12, w * 0.3, h * 0.02, -0.03, 0, 7); g.fill();
    g.fillStyle = '#2f6bff'; g.fillRect(w * 0.22, top + h * 0.075, w * 0.56, h * 0.008);
    g.font = `800 ${h * 0.05}px "Barlow Condensed", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#e8ecf7'; if (!noText) g.fillText('PULSE 24', w * 0.5, top + h * 0.135);
    // papers, notepad, cup
    g.fillStyle = '#f3efe6'; g.save(); g.translate(w * 0.38, top + h * 0.008); g.rotate(-0.06); g.fillRect(-w * 0.06, -h * 0.012, w * 0.12, h * 0.02); g.restore();
    if (withCup) { g.fillStyle = grad(g, w * 0.69, 0, w * 0.73, 0, [[0, '#d9d6cf'], [0.4, '#fbfaf6'], [1, '#bcb8b0']]); g.fillRect(w * 0.69, top - h * 0.075, w * 0.034, h * 0.08); g.fillStyle = '#c4242f'; g.fillRect(w * 0.69, top - h * 0.045, w * 0.034, h * 0.012); g.fillStyle = '#2a170d'; g.beginPath(); g.ellipse(w * 0.707, top - h * 0.075, w * 0.016, h * 0.006, 0, 0, 7); g.fill(); }
    g.restore();
  }
  // news graphics: channel bug, LIVE, name strap, ticker with the time
  function graphics(g, w, h, t, strap) {
    const F = '"Barlow Condensed", sans-serif', M = '"IBM Plex Mono", monospace';
    const T = (s, x, y, sz, col, font, al = 'left', wt = 700) => { g.font = `${wt} ${sz}px ${font}`; g.fillStyle = col; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y); };
    g.fillStyle = '#2556e6'; g.fillRect(w * 0.035, h * 0.05, w * 0.105, h * 0.065); T('PULSE 24', w * 0.0875, h * 0.083, h * 0.042, '#fff', F, 'center', 800);
    g.fillStyle = '#d7192d'; g.fillRect(w * 0.142, h * 0.05, w * 0.055, h * 0.065); T('LIVE', w * 0.1695, h * 0.083, h * 0.036, '#fff', F, 'center', 800);
    if (strap) { const y = h * 0.775; g.fillStyle = '#ffffff'; g.fillRect(w * 0.08, y, w * 0.34, h * 0.06); g.fillStyle = '#2556e6'; g.fillRect(w * 0.08, y + h * 0.06, w * 0.34, h * 0.035); T('MEERA KAPOOR', w * 0.095, y + h * 0.031, h * 0.04, '#111', F, 'left', 800); T('PULSE 24 AT NINE', w * 0.095, y + h * 0.078, h * 0.024, '#fff', F, 'left', 600); }
    g.fillStyle = 'rgba(10,12,18,.94)'; g.fillRect(0, h * 0.925, w, h * 0.075);
    g.save(); g.beginPath(); g.rect(w * 0.17, h * 0.925, w * 0.83, h * 0.075); g.clip();
    T('MUMBAI 31°C   ·   SENSEX ▲ 212   ·   ARKON INFRA SHARES HALTED   ·   RAIN EXPECTED TONIGHT   ·   MUMBAI 31°C', w * 0.19 - ((t * 900) % (w * 0.62)), h * 0.9625, h * 0.03, '#e8eaf2', M, 'left', 500); g.restore();
    g.fillStyle = '#2556e6'; g.fillRect(0, h * 0.925, w * 0.16, h * 0.075);
    const mm = String(12 + Math.floor(t * 13)).padStart(2, '0'); T(`6:${mm} PM`, w * 0.08, h * 0.9625, h * 0.036, '#fff', M, 'center', 600);
  }
  // broadcast camera look: slight softness and highlight bloom
  let lb = null;
  function lens(g, w, h) {
    const sw = Math.round(w / 4), sh = Math.round(h / 4);
    if (!lb || lb.width !== sw) { lb = document.createElement('canvas'); lb.width = sw; lb.height = sh; }
    const q = lb.getContext('2d'); q.filter = 'blur(3px)'; q.clearRect(0, 0, sw, sh); q.drawImage(g.canvas, 0, 0, g.canvas.width, g.canvas.height, 0, 0, sw, sh); q.filter = 'none';
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.22; g.drawImage(lb, 0, 0, sw, sh, 0, 0, g.canvas.width, g.canvas.height); g.restore();
  }
  let nz = null;
  function grain(g, w, h, a = 0.06) {
    if (!nz) { nz = document.createElement('canvas'); nz.width = nz.height = 256; const q = nz.getContext('2d'), d = q.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } q.putImageData(d, 0, 0); }
    g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'overlay'; g.translate(-Math.random() * 256, -Math.random() * 256); g.fillStyle = g.createPattern(nz, 'repeat'); g.fillRect(0, 0, w + 256, h + 256); g.restore();
  }
  return { set, clock, anchor, desk, graphics, lens, grain };
})();
