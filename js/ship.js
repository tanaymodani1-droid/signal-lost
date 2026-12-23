// Pulse 24: six explorable 3D rooms of the TV station. Drag to look around, click things to inspect.
// The UV torch (T) reveals hidden marks. Screens are live canvas textures drawn by CASE art functions.
window.Ship = (() => {
  const T = THREE, K = window.CASE;
  let renderer, scene, camera, composer, bloom, outline = null, grade = null, markers = [], lastHover = null, W = 1, H = 1, canvasEl, running = false, room = null, group = null;
  let yaw = 0, pitch = -0.05, fov = 60, tYaw = 0, tPitch = -0.05, tFov = 60;
  // first-person walk mode: mouse look (pointer lock) + WASD
  let solids = []; const blocked = (x, z) => solids.some(b => x > b.min.x - 0.28 && x < b.max.x + 0.28 && z > b.min.z - 0.28 && z < b.max.z + 0.28 && b.min.y < 1.4);
  let walk = false; const pos = { x: 0, z: 1.2 }, keys = {}; let bob = 0;
  const locked = () => document.pointerLockElement === canvasEl;
  const BOUND = { x0: -4.45, x1: 4.45, z0: -5.35, z1: 1.75 };
  let drag = null, hover = null, uv = false, uvLight, uvHit = null, lastT = 0, mouse = new T.Vector2(-9, -9);
  const ray = new T.Raycaster();
  let hots = [], anims = [], uvDecals = [], screens = [], doorParts = null, cb = {}, S = {};
  const clockT = new T.Clock();

  // ---------- textures ----------
  const cache = {};
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(c, rep, srgb = true) { const t = new T.CanvasTexture(c); if (srgb) t.encoding = T.sRGBEncoding; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; }
  // photo-scanned surfaces (Poly Haven, CC0) in /tex
  const TL = new T.TextureLoader(), TX = {};
  function img(name, rep, srgb) { const k = name + rep.join('x'); if (TX[k]) return TX[k]; const t = TL.load('/tex/' + name + '.jpg'); if (srgb) t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return (TX[k] = t); }
  function pbr(name, rep, o = {}) {
    return new T.MeshStandardMaterial(Object.assign({ map: img(name + '_d', rep, true), normalMap: img(name + '_n', rep, false), roughnessMap: img(name + '_r', rep, false), roughness: 1, metalness: 0, color: 0xffffff, normalScale: new T.Vector2(o.ns || 1, o.ns || 1) }, o.m || {}));
  }
  function panelTex(base, seam, seed = 1) {
    const key = base + seam + seed; if (cache[key]) return cache[key];
    const c = canvas(1024, 1024), g = c.getContext('2d');
    g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
    let s = seed * 9301; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    for (let y = 0; y < 1024; y += 256) for (let x = 0; x < 1024; x += 256) {
      const sh = rnd() * 14 - 7; g.fillStyle = `rgba(${sh > 0 ? 255 : 0},${sh > 0 ? 255 : 0},${sh > 0 ? 255 : 0},${Math.abs(sh) / 200})`; g.fillRect(x + 4, y + 4, 248, 248);
      g.strokeStyle = seam; g.lineWidth = 6; g.strokeRect(x + 3, y + 3, 250, 250);
      g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 2; g.strokeRect(x + 9, y + 9, 238, 238);
      g.fillStyle = 'rgba(0,0,0,.45)'; [[18, 18], [238, 18], [18, 238], [238, 238]].forEach(([a, b]) => { g.beginPath(); g.arc(x + a, y + b, 5, 0, 7); g.fill(); });
      if (rnd() > 0.6) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 40, y + 120 + rnd() * 60, 176, 10); }
      if (rnd() > 0.8) { g.fillStyle = 'rgba(255,200,80,.12)'; for (let i = 0; i < 8; i++) g.fillRect(x + 30 + i * 24, y + 210, 12, 22); }
    }
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.08})`; g.fillRect(rnd() * 1024, rnd() * 1024, 2 + rnd() * 6, 2 + rnd() * 6); }
    const grad = g.createLinearGradient(0, 0, 0, 1024); grad.addColorStop(0, 'rgba(0,0,0,0)'); grad.addColorStop(1, 'rgba(0,0,0,.25)'); g.fillStyle = grad; g.fillRect(0, 0, 1024, 1024);
    return (cache[key] = c);
  }
  function floorTex() {
    if (cache.floor) return cache.floor;
    const c = canvas(512, 512), g = c.getContext('2d');
    g.fillStyle = '#15191e'; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 16) for (let x = 0; x < 512; x += 16) { g.fillStyle = (x + y) % 32 ? '#1c2127' : '#191d22'; g.fillRect(x + 1, y + 1, 14, 14); g.fillStyle = '#07090b'; g.fillRect(x + 5, y + 5, 6, 6); }
    g.fillStyle = 'rgba(240,168,104,.5)'; for (let x = 0; x < 512; x += 64) { g.save(); g.translate(x, 0); g.transform(1, 0, 0.6, 1, 0, 0); g.fillRect(0, 0, 20, 24); g.restore(); }
    return (cache.floor = c);
  }

  // ---------- materials ----------
  const M = {};
  // surfaces drawn on canvas: acoustic foam, plaster, wood, concrete, carpet, gloss
  function surf(kind, base, seed = 1) {
    const key = 's' + kind + base + seed; if (cache[key]) return cache[key];
    const c = canvas(1024, 1024), g = c.getContext('2d'); let sd = seed * 7919; const rnd = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
    g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
    if (kind === 'foam') { for (let y = 0; y < 1024; y += 64) for (let x = 0; x < 1024; x += 64) { const gr = g.createLinearGradient(x, y, x + 64, y + 64); gr.addColorStop(0, 'rgba(255,255,255,.07)'); gr.addColorStop(0.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x + 32, y + 2); g.lineTo(x + 62, y + 32); g.lineTo(x + 32, y + 62); g.lineTo(x + 2, y + 32); g.fill(); } }
    else if (kind === 'panel') { for (let x = 0; x < 1024; x += 256) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, 0, 4, 1024); g.fillStyle = 'rgba(255,255,255,.04)'; g.fillRect(x + 4, 0, 3, 1024); } g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 760, 1024, 6); }
    else if (kind === 'wood') { for (let y = 0; y < 1024; y += 64) { g.fillStyle = `rgba(0,0,0,${0.08 + rnd() * 0.12})`; g.fillRect(0, y, 1024, 64); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, y, 1024, 2); const off = rnd() * 1024; g.fillRect(off, y, 2, 64); for (let i = 0; i < 18; i++) { g.strokeStyle = `rgba(0,0,0,${rnd() * 0.12})`; g.lineWidth = 1 + rnd() * 2; g.beginPath(); const yy = y + rnd() * 64; g.moveTo(0, yy); g.bezierCurveTo(300, yy + rnd() * 10 - 5, 700, yy + rnd() * 10 - 5, 1024, yy); g.stroke(); } } }
    else if (kind === 'concrete') { for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? 255 : 0},${rnd() > 0.5 ? 255 : 0},${rnd() > 0.5 ? 255 : 0},${rnd() * 0.05})`; g.fillRect(rnd() * 1024, rnd() * 1024, 1 + rnd() * 5, 1 + rnd() * 5); } for (let y = 0; y < 1024; y += 512) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y, 1024, 3); } for (let i = 0; i < 6; i++) { const gr = g.createRadialGradient(rnd() * 1024, rnd() * 1024, 10, rnd() * 1024, rnd() * 1024, 300); gr.addColorStop(0, 'rgba(0,0,0,.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024); } }
    else if (kind === 'carpet') { for (let i = 0; i < 30000; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? 255 : 0},${rnd() > 0.5 ? 255 : 0},${rnd() > 0.5 ? 255 : 0},${rnd() * 0.06})`; g.fillRect(rnd() * 1024, rnd() * 1024, 2, 2); } for (let y = 0; y < 1024; y += 256) for (let x = 0; x < 1024; x += 256) { g.fillStyle = ((x + y) / 256) % 2 ? 'rgba(255,255,255,.025)' : 'rgba(0,0,0,.04)'; g.fillRect(x, y, 256, 256); } }
    else if (kind === 'tile') { for (let y = 0; y < 1024; y += 128) for (let x = 0; x < 1024; x += 128) { g.fillStyle = `rgba(255,255,255,${rnd() * 0.05})`; g.fillRect(x + 2, y + 2, 124, 124); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x, y, 128, 2); g.fillRect(x, y, 2, 128); } }
    else if (kind === 'gloss') { for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(255,255,255,${rnd() * 0.02})`; g.fillRect(rnd() * 1024, rnd() * 1024, 2, 2); } }
    else if (kind === 'ceilgrid') { for (let y = 0; y < 1024; y += 256) for (let x = 0; x < 1024; x += 256) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, y, 256, 6); g.fillRect(x, y, 6, 256); for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(x + rnd() * 256, y + rnd() * 256, 2, 2); } } }
    if (kind !== 'gloss') { const gr = g.createLinearGradient(0, 0, 0, 1024); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.18)'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024); }
    return (cache[key] = c);
  }
  const STYLE = {
    studio: { wall: ['foam', '#17181d', [6, 2]], floor: ['gloss', '#0b0c10', [4, 4], 0.22, 0.4], ceil: ['ceilgrid', '#0d0e12', [4, 3]], trim: 0x0a0b0e, lamps: 'truss', ribs: false },
    pcr: { wall: ['panel', '#2a2d33', [3, 1]], floor: ['carpet', '#24262b', [4, 4], 0.95, 0], ceil: ['ceilgrid', '#2b2d31', [4, 3]], trim: 0x111316, lamps: 'panel', ribs: false },
    makeup: { wall: ['panel', '#b8ab98', [3, 1]], floor: ['tile', '#8c7c66', [5, 4], 0.75, 0], ceil: ['ceilgrid', '#d9d3c8', [4, 3]], trim: 0x6d5f4e, lamps: 'panel', ribs: false },
    edit: { wall: ['foam', '#1d1c24', [6, 2]], floor: ['carpet', '#22212a', [4, 4], 0.95, 0], ceil: ['ceilgrid', '#18181d', [4, 3]], trim: 0x0d0d11, lamps: 'panel', ribs: false },
    office: { wall: ['wood', '#5b3c26', [2, 1]], floor: ['wood', '#4a3020', [3, 3], 0.5, 0], ceil: ['ceilgrid', '#d8d2c6', [4, 3]], trim: 0x2a1a10, lamps: 'panel', ribs: false },
    archive: { wall: ['concrete', '#5d5f61', [2, 1]], floor: ['concrete', '#434445', [3, 3], 0.8, 0], ceil: ['concrete', '#3c3d3e', [2, 2]], trim: 0x2b2c2d, lamps: 'tube', ribs: true }
  };
  const SURF = {
    studio: { wall: ['beige_wall', [3, 1], 0x232427, 0.4], floor: ['conc_floor', [3, 3], 0x4a4b4e, 0.55], ceil: null },
    pcr: { wall: ['beige_wall', [3, 1], 0x9a9ca2, 0.4], floor: ['carpet', [3, 3], 0x6c6f78], ceil: null },
    makeup: { wall: ['beige_wall', [3, 1], 0xffffff, 0.5], floor: ['tiles', [9, 7], 0xf2efe9, 0.7], ceil: null },
    edit: { wall: ['beige_wall', [3, 1], 0x6b6874, 0.4], floor: ['carpet', [3, 3], 0x5a5660], ceil: null },
    office: { wall: ['beige_wall', [3, 1], 0xe8ddd0, 0.5], floor: ['laminate', [3, 3], 0xffffff], ceil: null },
    archive: { wall: ['conc_wall', [2, 1], 0xffffff], floor: ['conc_floor', [2, 2], 0xffffff], ceil: ['conc_wall', [2, 2], 0x9a9a9a] }
  };
  function mats(tint, st, id) {
    const P = SURF[id];
    M.wall = pbr(P.wall[0], P.wall[1], { ns: P.wall[3] || 1, m: { color: P.wall[2] } });
    M.wall2 = M.wall;
    M.floor = pbr(P.floor[0], P.floor[1], { m: { color: P.floor[2], roughness: P.floor[3] || 1 } });
    M.ceil = P.ceil ? pbr(P.ceil[0], P.ceil[1], { m: { color: P.ceil[2] } }) : new T.MeshStandardMaterial({ map: tex(surf('ceilgrid', id === 'studio' ? '#1a1a1c' : '#d9d7d2', 7), [4, 3]), roughness: 0.95, metalness: 0 });
    M.metal = new T.MeshStandardMaterial({ color: 0x8a9099, roughness: 0.32, metalness: 0.85 });
    M.dark = new T.MeshStandardMaterial({ color: 0x15171b, roughness: 0.55, metalness: 0.3 });
    M.black = new T.MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.35, metalness: 0.2 });
    M.trim = new T.MeshStandardMaterial({ color: st.trim, roughness: 0.5, metalness: 0.4 });
    M.orange = new T.MeshStandardMaterial({ color: 0x2f6bff, roughness: 0.5, metalness: 0.2 });
    M.white = new T.MeshStandardMaterial({ color: 0xeeeae2, roughness: 0.6, metalness: 0 });
    M.wood = pbr('walnut', [1, 1], { m: { roughness: 0.8 } });
    M.fabric = new T.MeshStandardMaterial({ color: 0x15161a, roughness: 0.92, metalness: 0, envMapIntensity: 0.15 });
    M.leather = pbr('leather', [1, 1], { m: { color: 0x6a5a50, envMapIntensity: 0.35 } });
    M.glass = new T.MeshPhysicalMaterial({ color: 0xa8c8e0, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.16 });
    M.strip = new T.MeshBasicMaterial({ color: new T.Color(tint).multiplyScalar(1.4), toneMapped: false });
    M.red = new T.MeshBasicMaterial({ color: new T.Color(0xff2a3a).multiplyScalar(2.5), toneMapped: false });
    M.lamp = new T.MeshBasicMaterial({ color: new T.Color(0xfff3dd).multiplyScalar(2.2), toneMapped: false });
  }
  const box = (w, h, d, m, x, y, z, parent = group) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); parent.add(b); return b; };

  // ---------- screens ----------
  function screen(id, w, h, x, y, z, ry, opt = {}) {
    const res = opt.res || 512, c = canvas(Math.round(res * (w / h)), res);
    const t = tex(c); const mat = new T.MeshBasicMaterial({ map: t, toneMapped: false, color: new T.Color(1, 1, 1).multiplyScalar(opt.k || 1.15) });
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; group.add(g);
    if (!opt.bare) { const fr = box(w + 0.08, h + 0.08, 0.06, M.trim, 0, 0, -0.03, g); fr.userData.hot = opt.hot; }
    const m = new T.Mesh(new T.PlaneGeometry(w, h), mat); m.position.z = 0.002; g.add(m);
    m.userData.hot = opt.hot;
    const sc = { c, t, id, art: opt.art, draw: opt.draw, fps: opt.fps || 0, last: -1, mesh: m, uvKey: opt.uvKey };
    screens.push(sc); redraw(sc, 0);
    if (opt.hot) hots.push(m);
    if (opt.glow !== false) { const l = new T.PointLight(opt.light || 0x7fe7ff, 0.35, 3.2, 2); l.position.set(0, 0, 0.5); g.add(l); }
    return g;
  }
  function redraw(sc, t) {
    const g = sc.c.getContext('2d'), w = sc.c.width, h = sc.c.height;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    if (sc.draw) sc.draw(g, w, h, t); else if (sc.art) sc.art(g, w, h, { t, uv: sc.uvKey && S.uv && S.uv[sc.uvKey] });
    g.restore(); sc.t.needsUpdate = true;
  }

  // ---------- room shell ----------
  function shell(def) {
    const st = def.st, Wd = 10, D = 8, Hh = 3.4, z0 = -6, z1 = 2;
    const floor = new T.Mesh(new T.PlaneGeometry(Wd, D), M.floor); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, (z0 + z1) / 2); group.add(floor);
    const ceil = new T.Mesh(new T.PlaneGeometry(Wd, D), M.ceil); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, Hh, (z0 + z1) / 2); group.add(ceil);
    const wall = (w, x, z, ry, m = M.wall) => { const p = new T.Mesh(new T.PlaneGeometry(w, Hh), m); p.position.set(x, Hh / 2, z); p.rotation.y = ry; group.add(p); return p; };
    // back wall with door gap (door 2.2 wide)
    wall(3.9, -3.05, z0, 0); wall(3.9, 3.05, z0, 0);
    const lintel = new T.Mesh(new T.PlaneGeometry(2.2, Hh - 2.7), M.wall2); lintel.position.set(0, 2.7 + (Hh - 2.7) / 2, z0); group.add(lintel);
    wall(D, -Wd / 2, (z0 + z1) / 2, Math.PI / 2); wall(D, Wd / 2, (z0 + z1) / 2, -Math.PI / 2); wall(Wd, 0, z1, Math.PI);
    // ribs and light strips
    if (st.ribs) for (let z = z0 + 0.6; z < z1; z += 2.2) {
      box(0.18, Hh, 0.25, M.trim, -Wd / 2 + 0.09, Hh / 2, z); box(0.18, Hh, 0.25, M.trim, Wd / 2 - 0.09, Hh / 2, z);
      box(Wd, 0.16, 0.25, M.trim, 0, Hh - 0.08, z);
    }
    // skirting boards
    box(0.04, 0.12, D, M.trim, -Wd / 2 + 0.02, 0.06, (z0 + z1) / 2); box(0.04, 0.12, D, M.trim, Wd / 2 - 0.02, 0.06, (z0 + z1) / 2); box(3.9, 0.12, 0.04, M.trim, -3.05, 0.06, z0 + 0.02); box(3.9, 0.12, 0.04, M.trim, 3.05, 0.06, z0 + 0.02);
    // door frame + doors
    box(0.3, 2.8, 0.3, M.trim, -1.25, 1.4, z0 + 0.05); box(0.3, 2.8, 0.3, M.trim, 1.25, 1.4, z0 + 0.05); box(2.8, 0.3, 0.3, M.trim, 0, 2.8, z0 + 0.05);
    box(2.2, 0.03, 0.05, def.locked === false ? M.strip : M.red, 0, 2.62, z0 + 0.2);
    const dm = def.id === 'office' ? pbr('walnut', [1, 2], { m: { roughness: 0.7 } }) : pbr('metal', [1, 2], { m: { color: 0x9aa0a6, metalness: 0.6, roughness: 1 } });
    const dl = box(1.1, 2.6, 0.12, dm, -0.55, 1.3, z0 - 0.02), dr = box(1.1, 2.6, 0.12, dm, 0.55, 1.3, z0 - 0.02);
    [dl, dr].forEach((d, i) => { box(0.5, 0.9, 0.02, M.glass, 0, 0.45, 0.07, d); box(0.04, 0.3, 0.06, M.metal, i ? -0.45 : 0.45, -0.1, 0.09, d); });
    box(0.6, 0.16, 0.03, M.lamp, 0, 2.98, z0 + 0.2); // exit sign
    // corridor beyond
    const beyond = new T.Mesh(new T.PlaneGeometry(2.2, 2.6), new T.MeshBasicMaterial({ map: tex((() => { const c = canvas(256, 256), q = c.getContext('2d'); const gr = q.createRadialGradient(128, 110, 10, 128, 128, 180); gr.addColorStop(0, '#' + new T.Color(def.tint).multiplyScalar(0.35).getHexString()); gr.addColorStop(1, '#020305'); q.fillStyle = gr; q.fillRect(0, 0, 256, 256); q.fillStyle = 'rgba(255,255,255,.5)'; q.fillRect(118, 0, 20, 8); return c; })()) })); beyond.position.set(0, 1.3, z0 - 1.5); group.add(beyond);
    doorParts = { dl, dr, open: 0, target: 0, z0 };
    const hit = new T.Mesh(new T.PlaneGeometry(2.2, 2.6), new T.MeshBasicMaterial({ visible: false })); hit.position.set(0, 1.3, z0 + 0.15); hit.userData.hot = 'door'; group.add(hit); hots.push(hit);
    // conduits + cable trays along the side walls
    const pipeM = new T.MeshStandardMaterial({ color: 0x6b7680, roughness: 0.3, metalness: 0.9 });
    if (st.ribs) [-1, 1].forEach(sd => {
      [2.95, 3.08].forEach((y, i) => { const p = new T.Mesh(new T.CylinderGeometry(0.045 + i * 0.02, 0.045 + i * 0.02, D, 14), pipeM); p.rotation.x = Math.PI / 2; p.position.set(sd * (Wd / 2 - 0.18 - i * 0.14), y, (z0 + z1) / 2); group.add(p); });
      box(0.05, 0.12, D, M.trim, sd * (Wd / 2 - 0.06), 0.55, (z0 + z1) / 2);
      for (let z = z0 + 1.2; z < z1; z += 2.2) { const v = box(0.03, 0.34, 0.6, M.dark, sd * (Wd / 2 - 0.02), 0.42, z); for (let k = 0; k < 5; k++) box(0.035, 0.025, 0.52, M.trim, 0, -0.12 + k * 0.06, 0, v); }
    });
    // recessed ceiling lamps: real shadows + light shafts
    const lampM = new T.MeshBasicMaterial({ color: new T.Color(0xfff4e2).lerp(new T.Color(def.tint), 0.25).multiplyScalar(2.4), toneMapped: false });
    S.lamps = [];
    [[-2.2, -1.2], [2.2, -3.6]].forEach(([lx, lz], i) => {
      let pane;
      if (st.lamps === 'truss') { box(0.08, 0.08, 6, M.metal, lx, Hh - 0.35, -2); const can = new T.Mesh(new T.CylinderGeometry(0.14, 0.2, 0.36, 18), M.black); can.position.set(lx, Hh - 0.6, lz); can.rotation.x = 0.5; group.add(can); pane = new T.Mesh(new T.CircleGeometry(0.15, 18), lampM.clone()); pane.position.set(lx, Hh - 0.78, lz + 0.1); pane.rotation.x = Math.PI / 2 + 0.5; group.add(pane); }
      else if (st.lamps === 'tube') { box(0.25, 0.08, 1.6, M.trim, lx, Hh - 0.1, lz); pane = box(0.08, 0.05, 1.5, lampM.clone(), lx, Hh - 0.16, lz); }
      else { box(1.3, 0.06, 0.7, M.trim, lx, Hh - 0.03, lz); pane = box(1.1, 0.02, 0.5, lampM.clone(), lx, Hh - 0.065, lz); }
      const sp = new T.SpotLight(new T.Color(0xfff4e2).lerp(new T.Color(def.tint), 0.3), def.lampK || 7, 9, 0.95, 0.65, 1.6);
      sp.position.set(lx, Hh - 0.12, lz); sp.target.position.set(lx * 0.6, 0, lz + 0.2); group.add(sp, sp.target);
      sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -0.0004; sp.shadow.radius = 3; sp.shadow.camera.near = 0.2; sp.shadow.camera.far = 10;
      const shaft = null;
      S.lamps.push({ sp, pane, shaft, base: def.lampK || 7, flick: i === 1 });
    });
    anims.push(t => { const L = S.lamps[1]; if (!L || !def.flicker) return; const k = (Math.sin(t * 1.3) > 0.985 || (t % 9) < 0.12) ? 0.15 + Math.random() * 0.4 : 1; L.sp.intensity = L.base * k; L.pane.material.color.copy(lampM.color).multiplyScalar(k); });
    group.add(new T.HemisphereLight(0xdfe6ee, 0x15120e, def.hemi || 0.42));
    const fill = new T.PointLight(0xdfe8f0, 0.35, 7, 1.5); fill.position.set(0, 2.4, 1.4); group.add(fill);
    const wash = new T.SpotLight(def.tint, def.washK || 3.2, 12, 0.75, 0.8, 1.2); wash.position.set(0, 3.2, 0.8); wash.target.position.set(0, 1.2, -6); group.add(wash, wash.target);
    const washL = new T.SpotLight(def.tint, 1.6, 10, 0.9, 0.9, 1.2); washL.position.set(0, 3.2, -2); washL.target.position.set(-5, 1.2, -2); group.add(washL, washL.target);
    const washR = washL.clone(); washR.target = new T.Object3D(); washR.target.position.set(5, 1.2, -2); group.add(washR, washR.target);
    const em = new T.PointLight(0xff2a3a, 0.0, 5, 2); em.position.set(0, 3.2, -5.6); group.add(em);
    em.visible = false;
    
    // quarantine tape across the near corner
    if (def.tape) { tape(-4.95, 0.95, 0.6, -2.6, 1.25, 1.95); tape(4.95, 1.1, 0.2, 2.9, 0.85, 1.95); }
    // drifting dust in the light
    const n = def.dust || 0, pos = new Float32Array(n * 3), sp0 = []; for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 9; pos[i * 3 + 1] = Math.random() * 3.2; pos[i * 3 + 2] = -6 + Math.random() * 8; sp0.push(Math.random()); }
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pos, 3));
    const dust = new T.Points(pg, new T.PointsMaterial({ size: 0.035, map: softDot(), color: 0xcfe0f0, transparent: true, opacity: 0.32, depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: true })); group.add(dust);
    anims.push((t, dt) => { for (let i = 0; i < n; i++) { pos[i * 3 + 1] += dt * (0.02 + sp0[i] * 0.03); pos[i * 3] += Math.sin(t * 0.3 + i) * dt * 0.02; if (pos[i * 3 + 1] > 3.3) pos[i * 3 + 1] = 0.05; } pg.attributes.position.needsUpdate = true; });
  }
  function shaftMat(tint) {
    return new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
      uniforms: { c: { value: new T.Color(0xdff2ff).lerp(new T.Color(tint), 0.45) }, k: { value: 1 } },
      vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'uniform vec3 c; uniform float k; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float f=pow(abs(dot(vN,vV)),1.6); float a=f*pow(vUv.y,1.2)*0.16*k; gl_FragColor=vec4(c*a,a); }' });
  }
  function softDot() {
    if (cache.dotT) return cache.dotT; const c = canvas(64, 64), g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.4, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    const t = new T.CanvasTexture(c); t.__keep = true; return (cache.dotT = t);
  }
  function tape(x1, y1, z1, x2, y2, z2) {
    if (!cache.tape) { const c = canvas(1024, 64), g = c.getContext('2d'); g.fillStyle = '#f2c230'; g.fillRect(0, 0, 1024, 64); g.fillStyle = '#111'; g.font = '800 30px Arial'; for (let x = 0; x < 1024; x += 512) g.fillText('POLICE LINE · DO NOT CROSS', x + 40, 43); cache.tape = c; }
    const a = new T.Vector3(x1, y1, z1), b = new T.Vector3(x2, y2, z2), L = a.distanceTo(b);
    const t = tex(cache.tape, [Math.max(1, L / 2.6), 1]); const m = new T.Mesh(new T.PlaneGeometry(L, 0.09), new T.MeshStandardMaterial({ map: t, roughness: 0.6, side: T.DoubleSide }));
    m.position.copy(a).lerp(b, 0.5); m.lookAt(b); m.rotateY(Math.PI / 2); group.add(m); m.userData.noShadowCast = true;
  }
  function lockPanel(id, x, y, z, color = 0x2f6bff) {
    const g = new T.Group(); g.position.set(x, y, z); group.add(g);
    const b = box(0.36, 0.5, 0.08, M.dark, 0, 0, 0, g); b.userData.hot = 'lock:' + id;
    const s = new T.Mesh(new T.PlaneGeometry(0.26, 0.3), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(1.6), toneMapped: false })); s.position.set(0, 0.04, 0.045); s.userData.hot = 'lock:' + id; g.add(s);
    const led = new T.Mesh(new T.CircleGeometry(0.025, 16), M.red.clone()); led.position.set(0, -0.19, 0.045); g.add(led);
    hots.push(b, s); g.userData.led = led; g.userData.scr = s;
    return g;
  }
  function decal(drawFn, w, h, x, y, z, ry, opt = {}) {
    const c = canvas(512, Math.round(512 * h / w)); drawFn(c.getContext('2d'), c.width, c.height);
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex(c), transparent: true, toneMapped: false, depthWrite: false, opacity: opt.uv ? 0 : 1, color: new T.Color(1, 1, 1).multiplyScalar(opt.k || 1) }));
    m.position.set(x, y, z); m.rotation.y = ry; group.add(m);
    if (opt.hot) { m.userData.hot = opt.hot; hots.push(m); }
    if (opt.uv) uvDecals.push(m);
    return m;
  }
  const hotify = (obj, id) => { obj.traverse(o => { if (o.isMesh) { o.userData.hot = id; hots.push(o); } }); };

  // ---------- props ----------
  function desk(x, z, w, d, ry = 0, mat = M.wood, h = 0.76) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; group.add(g); g.userData.solid = true;
    box(w, 0.05, d, mat, 0, h, 0, g); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box(0.05, h, 0.05, M.metal, a * (w / 2 - 0.06), h / 2, b * (d / 2 - 0.06), g));
    box(w - 0.1, 0.4, 0.03, M.dark, 0, h - 0.25, -d / 2 + 0.05, g);
    return g;
  }
  function chair(x, z, ry, mat = M.fabric) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; group.add(g);
    for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; box(0.3, 0.03, 0.04, M.metal, Math.cos(a) * 0.15, 0.05, Math.sin(a) * 0.15, g).rotation.y = -a; }
    box(0.05, 0.42, 0.05, M.metal, 0, 0.26, 0, g);
    const seat = box(0.5, 0.08, 0.48, mat, 0, 0.48, 0, g); const back = box(0.48, 0.55, 0.06, mat, 0, 0.82, 0.23, g); back.rotation.x = -0.1;
    return g;
  }
  function monitor(id, w, h, x, y, z, ry, opt = {}) {
    const g = screen(id, w, h, x, y, z, ry, Object.assign({ glow: true }, opt));
    if (opt.stand) { box(0.05, opt.stand, 0.05, M.dark, 0, -h / 2 - opt.stand / 2, -0.06, g); box(0.25, 0.02, 0.18, M.dark, 0, -h / 2 - opt.stand, -0.06, g); }
    return g;
  }
  function paperOn(id, w, h, x, y, z, ry) { return screen(id, w, h, x, y, z, ry, { hot: 'ev:' + id, art: K.ev[id].art, glow: false, k: 0.95, res: 400 }); }
  function shelf(x, z, ry, len = 3, seed = 1) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; group.add(g); g.userData.solid = true;
    for (let i = 0; i < 5; i++) box(len, 0.03, 0.5, M.metal, 0, 0.15 + i * 0.5, 0, g);
    [-1, 1].forEach(a => [-1, 1].forEach(b => box(0.04, 2.4, 0.04, M.metal, a * len / 2, 1.2, b * 0.23, g)));
    let r = seed; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
    const cols = [0x1d1f24, 0x2a2622, 0x3a3428, 0x1f2a2c, 0x5a4a32];
    for (let i = 0; i < 4; i++) { let px = -len / 2 + 0.05; while (px < len / 2 - 0.2) { const bw = 0.09 + rnd() * 0.05; if (rnd() > 0.12) box(bw, 0.24 + rnd() * 0.08, 0.36, new T.MeshStandardMaterial({ color: cols[Math.floor(rnd() * 5)], roughness: 0.8 }), px + bw / 2, 0.3 + i * 0.5, 0, g); px += bw + 0.01; } }
    return g;
  }
  function plant(x, z, s = 1) { const g = new T.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); group.add(g); const pot = new T.Mesh(new T.CylinderGeometry(0.2, 0.15, 0.4, 16), M.dark); pot.position.y = 0.2; g.add(pot); const lm = new T.MeshStandardMaterial({ color: 0x2f5a32, roughness: 0.8 }); for (let i = 0; i < 9; i++) { const l = new T.Mesh(new T.SphereGeometry(0.16, 8, 6), lm); l.scale.set(0.6, 1.6, 0.25); l.position.set(Math.cos(i) * 0.12, 0.6 + (i % 3) * 0.12, Math.sin(i) * 0.12); l.rotation.set(Math.sin(i) * 0.6, i, Math.cos(i) * 0.5); g.add(l); } return g; }
  function sofa(x, z, ry, mat = M.leather) { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; group.add(g); g.userData.solid = true; box(2, 0.4, 0.85, mat, 0, 0.25, 0, g); box(2, 0.5, 0.2, mat, 0, 0.7, 0.33, g); box(0.2, 0.55, 0.85, mat, -0.95, 0.4, 0, g); box(0.2, 0.55, 0.85, mat, 0.95, 0.4, 0, g); return g; }
  function studioCam(x, z, ry) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; group.add(g); g.userData.solid = true;
    for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; const leg = box(0.04, 1.2, 0.04, M.metal, Math.cos(a) * 0.3, 0.55, Math.sin(a) * 0.3, g); leg.rotation.z = Math.cos(a) * 0.25; leg.rotation.x = -Math.sin(a) * 0.25; }
    box(0.08, 0.5, 0.08, M.metal, 0, 1.2, 0, g); const body = box(0.34, 0.32, 0.6, M.black, 0, 1.55, 0, g);
    const lens = new T.Mesh(new T.CylinderGeometry(0.09, 0.11, 0.3, 18), M.black); lens.rotation.x = Math.PI / 2; lens.position.set(0, 1.55, -0.42); g.add(lens);
    box(0.5, 0.38, 0.03, M.glass, 0, 1.55, -0.6, g); // teleprompter glass
    const tally = box(0.06, 0.04, 0.02, M.red, 0.12, 1.74, -0.29, g); tally.visible = false;
    return g;
  }
  function papersPile(x, y, z, ry) { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; group.add(g); for (let i = 0; i < 4; i++) box(0.22, 0.004, 0.3, M.white, (i % 2) * 0.02, i * 0.005, i * 0.01, g).rotation.y = i * 0.1; return g; }

  // ---------- the six rooms ----------
  const B = {
    studio() {
      // backdrop video wall behind the news desk
      screen('backdrop', 3.4, 1.9, -3.05, 1.75, -5.96, 0, { draw: (g, w, h, t) => K.drawStudioBg(g, w, h, 0.5), fps: 0, glow: true, light: 0x5f7bff, k: 1.0 });
      // curved news desk
      const dk = new T.Group(); dk.position.set(-3.0, 0, -4.1); group.add(dk); dk.userData.solid = true;
      const deskM = new T.MeshStandardMaterial({ color: 0x1d2340, roughness: 0.25, metalness: 0.4 });
      const front = new T.Mesh(new T.CylinderGeometry(1.6, 1.6, 0.95, 40, 1, true, -0.6, 1.2), deskM); front.rotation.y = 0; front.position.set(0, 0.475, -1.1); dk.add(front);
      const top = new T.Mesh(new T.CylinderGeometry(1.68, 1.68, 0.05, 40, 1, false, -0.62, 1.24), new T.MeshStandardMaterial({ color: 0xe9e6e0, roughness: 0.2, metalness: 0.1 })); top.position.set(0, 0.97, -1.1); dk.add(top);
      const strip = new T.Mesh(new T.CylinderGeometry(1.61, 1.61, 0.04, 40, 1, true, -0.55, 1.1), M.strip); strip.position.set(0, 0.62, -1.1); dk.add(strip);
      const chairG = chair(-3.0, -4.65, Math.PI, M.leather); chairG.scale.setScalar(1.1); hotify(chairG, 'ev:chair');
      const mic = box(0.03, 0.03, 0.12, M.black, -2.85, 0.98, -4.5); mic.rotation.z = 0.6;
      // coffee + notepad on the desk
      const cup = new T.Mesh(new T.CylinderGeometry(0.045, 0.038, 0.11, 16), M.white); cup.position.set(-2.45, 1.05, -3.25); group.add(cup); hotify(cup, 'ev:coffee');
      const pad = box(0.22, 0.012, 0.3, new T.MeshStandardMaterial({ color: 0xfbf7e9, roughness: 0.8 }), -3.15, 1.0, -3.2); pad.rotation.y = 0.15; hotify(pad, 'ev:notepad');
      const padHit = box(0.4, 0.15, 0.45, new T.MeshBasicMaterial({ visible: false }), -3.15, 1.04, -3.2); padHit.userData.hot = 'ev:notepad'; hots.push(padHit);
      // cameras facing the desk
      studioCam(-1.2, -1.0, 0.7); studioCam(3.6, -1.2, 1.9);
      const key = new T.SpotLight(0xfff1dc, 9, 9, 0.5, 0.6, 1.4); key.position.set(-1.2, 3.2, -1.2); key.target.position.set(-3.0, 0.9, -4.4); group.add(key, key.target);
      const back = new T.PointLight(0x5f7bff, 1.2, 6, 2); back.position.set(-3, 2.6, -5.4); group.add(back);
      // on-air monitor (right wall) + plaque + logo
      monitor('txmon', 1.5, 0.9, 4.95, 2.05, -3.2, -Math.PI / 2, { hot: 'ev:txmon', art: K.ev.txmon.art, light: 0xff4466, k: 1.1 });
      screen('plaque', 0.7, 0.55, 3.05, 1.75, -5.96, 0, { hot: 'ev:plaque', art: K.ev.plaque.art, glow: false, k: 1.0, res: 300 });
      decal((g, w, h) => drawLogo(g, w, h), 1.2, 1.2, 4.95, 1.8, -0.7, -Math.PI / 2, { hot: 'clue:logo', k: 1.3 });
      lockPanel('studio', 1.62, 1.3, -5.92);
    },
    pcr() {
      // monitor wall around the door
      const feeds = [(g, w, h, t) => K.drawStudioBg(g, w, h, 0.4), (g, w, h, t) => K.drawEmptyChair(g, w, h), (g, w, h) => { const b = ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0']; b.forEach((c, i) => { g.fillStyle = c; g.fillRect(i * w / 7, 0, w / 7 + 1, h); }); }, (g, w, h) => { g.fillStyle = '#05070a'; g.fillRect(0, 0, w, h); K.txt(g, 'VTR-2', w * 0.5, h * 0.5, h * 0.2, '#4fa3ff', K.F.m, 'center', 700); }];
      for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) screen('mw' + r + c, 1.0, 0.58, -4.3 + c * 1.07, 2.5 - r * 0.66, -5.96, 0, { draw: feeds[(r * 3 + c) % 4], glow: false, k: 0.9, res: 256 });
      monitor('playout', 1.7, 1.0, 3.4, 2.15, -5.96, 0, { hot: 'ev:playout', art: K.ev.playout.art, light: 0x4fa3ff });
      // console desk with four positions
      const con = new T.Group(); con.position.set(0, 0, -3.3); group.add(con); con.userData.solid = true;
      box(8.6, 0.78, 0.9, M.dark, 0, 0.39, 0, con); const slope = box(8.6, 0.05, 0.7, M.black, 0, 0.86, -0.05, con); slope.rotation.x = 0.25;
      for (let i = 0; i < 4; i++) { const x = -3.2 + i * 2.15; for (let k = 0; k < 14; k++) box(0.06, 0.02, 0.06, new T.MeshBasicMaterial({ color: new T.Color([0x2f6bff, 0x4fa3ff, 0x3ddc97, 0xff5468][(k + i) % 4]).multiplyScalar(1.6), toneMapped: false }), x - 0.6 + (k % 7) * 0.2, 0.9, -0.15 + Math.floor(k / 7) * 0.15, con);
        decal((g, w, h) => { g.fillStyle = '#2f6bff'; g.fillRect(0, 0, w, h); K.txt(g, 'DESK ' + (i + 1), w / 2, h / 2, h * 0.6, '#ffffff', K.F.m, 'center', 800); }, 0.4, 0.1, x, 0.6, -3.3 + 0.46, 0, { k: 0.9 }); chair(x, -2.4, 0); }
      // desk 2: sticky note + Kabir's keycard
      const sticky = box(0.12, 0.004, 0.12, new T.MeshStandardMaterial({ color: 0xffe873, roughness: 0.8 }), -1.25, 0.93, -3.15); hotify(sticky, 'ev:sticky');
      const stHit = box(0.3, 0.12, 0.3, new T.MeshBasicMaterial({ visible: false }), -1.25, 0.95, -3.15); stHit.userData.hot = 'ev:sticky'; hots.push(stHit);
      const ly = new T.Group(); ly.position.set(-0.75, 0.93, -3.05); group.add(ly); box(0.09, 0.004, 0.13, M.white, 0, 0.003, 0, ly); box(0.012, 0.003, 0.3, new T.MeshStandardMaterial({ color: 0xd7263d }), 0.03, 0.002, -0.18, ly).rotation.y = 0.4;
      const lyHit = box(0.3, 0.12, 0.4, new T.MeshBasicMaterial({ visible: false }), -0.75, 0.95, -3.1); lyHit.userData.hot = 'ev:lanyard'; hots.push(lyHit); hotify(ly, 'ev:lanyard');
      // window into the studio (left wall), UV marks on the glass
      const win = new T.Mesh(new T.PlaneGeometry(4.6, 1.4), new T.MeshBasicMaterial({ map: tex((() => { const c = canvas(1024, 312), g = c.getContext('2d'); K.drawStudioBg(g, 1024, 312, 0.5); g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, 1024, 312); return c; })()), toneMapped: false }));
      win.position.set(-4.97, 1.75, -1.6); win.rotation.y = Math.PI / 2; group.add(win);
      box(0.1, 0.1, 4.8, M.trim, -4.94, 1.02, -1.6); box(0.1, 0.1, 4.8, M.trim, -4.94, 2.48, -1.6);
      decal((g, w, h) => drawPattern(g, w, h), 0.9, 0.9, -4.93, 1.8, -0.6, Math.PI / 2, { uv: true, hot: 'clue:pattern', k: 1.6 });
      paperOn('seating', 1.3, 0.8, 4.96, 1.7, -2.6, -Math.PI / 2);
      paperOn('contacts', 0.9, 0.95, 4.96, 1.7, -0.7, -Math.PI / 2);
      lockPanel('pcr', 1.62, 1.3, -5.92);
    },
    makeup() {
      // two mirror stations on the left wall with bulb frames
      [-3.6, -1.6].forEach((z, k) => {
        const mir = new T.Mesh(new T.PlaneGeometry(1.2, 0.9), new T.MeshStandardMaterial({ color: 0x9aa4ad, roughness: 0.05, metalness: 1 })); mir.position.set(-4.96, 1.65, z); mir.rotation.y = Math.PI / 2; group.add(mir);
        for (let i = 0; i < 7; i++) { const b1 = new T.Mesh(new T.SphereGeometry(0.035, 10, 8), M.lamp); b1.position.set(-4.93, 2.15, z - 0.55 + i * 0.183); group.add(b1); }
        for (let i = 0; i < 4; i++) { [-0.65, 0.65].forEach(o => { const b2 = new T.Mesh(new T.SphereGeometry(0.035, 10, 8), M.lamp); b2.position.set(-4.93, 1.25 + i * 0.27, z + o); group.add(b2); }); }
        const l = new T.PointLight(0xffd9a8, 0.9, 3.5, 2); l.position.set(-4.4, 1.7, z); group.add(l);
        box(0.6, 0.06, 1.5, M.white, -4.7, 0.85, z); box(0.55, 0.8, 1.45, M.trim, -4.72, 0.42, z);
        chair(-3.8, z, -Math.PI / 2, M.leather);
        for (let i = 0; i < 6; i++) { const bt = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 0.1 + (i % 3) * 0.04, 10), new T.MeshStandardMaterial({ color: [0xc8102e, 0xff7aa8, 0xd4a64a, 0x6e2f8f, 0x222222, 0xeeeeee][i], roughness: 0.3 })); bt.position.set(-4.75, 0.93 + (i % 3) * 0.02, z - 0.5 + i * 0.12); group.add(bt); }
      });
      // Meera's phone on the counter, screen lit
      const ph = new T.Group(); ph.position.set(-4.62, 0.89, -1.15); ph.rotation.y = 0.3; group.add(ph); box(0.08, 0.01, 0.16, M.black, 0, 0, 0, ph);
      const scr = new T.Mesh(new T.PlaneGeometry(0.07, 0.14), new T.MeshBasicMaterial({ color: new T.Color(0xbfd6ff).multiplyScalar(1.4), toneMapped: false })); scr.rotation.x = -Math.PI / 2; scr.position.y = 0.006; ph.add(scr);
      const phHit = box(0.3, 0.12, 0.35, new T.MeshBasicMaterial({ visible: false }), -4.62, 0.92, -1.15); phHit.userData.hot = 'ev:phone'; hots.push(phHit); hotify(ph, 'ev:phone');
      // bin of wipes
      const bin = new T.Mesh(new T.CylinderGeometry(0.17, 0.14, 0.38, 18, 1, true), M.metal); bin.position.set(-3.9, 0.19, -0.5); group.add(bin);
      for (let i = 0; i < 5; i++) { const wp = new T.Mesh(new T.SphereGeometry(0.06, 8, 6), new T.MeshStandardMaterial({ color: i % 2 ? 0xf5f2ec : 0xe8c8c0, roughness: 0.9 })); wp.scale.set(1, 0.5, 1); wp.position.set(-3.9 + Math.cos(i * 2) * 0.07, 0.36, -0.5 + Math.sin(i * 2) * 0.07); group.add(wp); }
      hotify(bin, 'ev:wipes'); group.children.slice(-5).forEach(o => { o.userData.hot = 'ev:wipes'; hots.push(o); });
      paperOn('schedule', 1.3, 0.85, -3.0, 1.75, -5.96, 0);
      screen('chartc', 1.3, 0.8, 4.96, 1.75, -2.6, -Math.PI / 2, { hot: 'clue:chart', art: K.clues.chart.art, glow: false, k: 0.95, res: 400 });
      // Meera's locker (colour lock)
      const lk = new T.Group(); lk.position.set(3.4, 0, -5.6); group.add(lk); lk.userData.solid = true;
      box(0.7, 2.0, 0.5, new T.MeshStandardMaterial({ color: 0x6b7680, roughness: 0.5, metalness: 0.6 }), 0, 1.0, 0, lk);
      const ld = box(0.66, 1.9, 0.04, new T.MeshStandardMaterial({ color: 0x8a96a0, roughness: 0.4, metalness: 0.7 }), 0, 1.0, 0.27, lk); for (let i = 0; i < 6; i++) box(0.4, 0.02, 0.01, M.trim, 0, 1.6 - i * 0.05, 0.02, ld);
      lk.add(decal((g, w, h) => { K.txt(g, 'M. KAPOOR', w / 2, h / 2, h * 0.5, '#111', K.F.m, 'center', 700); }, 0.4, 0.08, 0, 1.75, 0.3, 0, {}));
      for (let i = 0; i < 4; i++) { const bt = new T.Mesh(new T.CircleGeometry(0.03, 14), new T.MeshBasicMaterial({ color: new T.Color(K.COLORS[i][1]).multiplyScalar(1.4), toneMapped: false })); bt.position.set(-0.12 + i * 0.08, 1.1, 0.3); lk.add(bt); }
      hotify(lk, 'lock:locker'); S.lockerDoor = ld;
      if (S.open && S.open.locker) { ld.rotation.y = -1.6; ld.position.x = -0.33; ld.position.z = 0.6; }
      lockPanel('makeup', 1.62, 1.3, -5.92);
    },
    edit() {
      desk(-4.4, -3.4, 0.9, 2.6, Math.PI / 2, M.dark); chair(-3.6, -3.9, -Math.PI / 2); chair(-3.6, -2.8, -Math.PI / 2);
      monitor('files', 0.95, 0.56, -4.75, 1.22, -4.0, Math.PI / 2, { hot: 'ev:files', art: K.ev.files.art, light: 0x8a7bff, stand: 0.12 });
      monitor('editlog', 0.95, 0.56, -4.75, 1.22, -2.8, Math.PI / 2, { hot: 'ev:editlog', art: K.ev.editlog.art, light: 0x8a7bff, stand: 0.12 });
      monitor('tape', 2.1, 1.2, -2.6, 1.85, -5.96, 0, { hot: 'ev:tape', draw: (g, w, h, t) => K.drawTape(g, w, h, (t * 0.04) % 1), fps: 10, light: 0x5f7bff });
      // server rack with blinking lights
      const rk = new T.Group(); rk.position.set(4.5, 0, -4.6); group.add(rk); rk.userData.solid = true; box(0.8, 2.1, 0.9, M.black, 0, 1.05, 0, rk);
      const leds = []; for (let i = 0; i < 24; i++) { const l = box(0.03, 0.02, 0.01, new T.MeshBasicMaterial({ color: new T.Color(i % 3 ? 0x3ddc97 : 0x2f6bff).multiplyScalar(2), toneMapped: false }), -0.5 + 0.08 * (i % 6) + 0.2, 0.4 + Math.floor(i / 6) * 0.45, 0.46, rk); leds.push(l); }
      anims.push(t => leds.forEach((l, i) => l.visible = Math.sin(t * (2 + i % 5) + i) > -0.3));
      sofa(4.2, -1.4, -Math.PI / 2, M.fabric); plant(4.4, 0.6, 1);
      lockPanel('edit', 1.62, 1.3, -5.92);
    },
    office() {
      // night skyline window
      const win = new T.Mesh(new T.PlaneGeometry(5, 2), new T.MeshBasicMaterial({ map: tex((() => { const c = canvas(1600, 640), g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 640); gr.addColorStop(0, '#0b1230'); gr.addColorStop(1, '#2a1a30'); g.fillStyle = gr; g.fillRect(0, 0, 1600, 640);
        for (let i = 0; i < 60; i++) { const bw = 30 + (i * 37) % 60, bh = 120 + (i * 91) % 360, x = (i * 53) % 1600; g.fillStyle = '#0a0d1c'; g.fillRect(x, 640 - bh, bw, bh); g.fillStyle = 'rgba(255,210,130,.7)'; for (let k = 0; k < bh / 12; k++) if ((i * 7 + k * 3) % 5 === 0) g.fillRect(x + 6 + (k % 3) * 8, 640 - bh + 8 + k * 12, 4, 5); } return c; })()), toneMapped: false }));
      win.position.set(-4.97, 1.7, -2.4); win.rotation.y = Math.PI / 2; group.add(win);
      for (let i = 0; i < 5; i++) box(0.08, 2.1, 0.06, M.trim, -4.94, 1.7, -4.9 + i * 1.25);
      const big = desk(0.8, -3.6, 2.2, 1.0, 0, M.wood); chair(0.8, -4.4, Math.PI, M.leather); chair(0.4, -2.6, 0.2, M.fabric); chair(1.4, -2.6, -0.2, M.fabric);
      const lap = new T.Group(); lap.position.set(0.5, 0.79, -3.7); group.add(lap); box(0.42, 0.02, 0.28, M.dark, 0, 0, 0, lap);
      const lsc = screen('email', 0.42, 0.27, 0.5, 0.93, -3.86, 0, { hot: 'ev:email', art: K.ev.email.art, light: 0xdfe6ee, k: 1.1 }); lsc.rotation.x = -0.25;
      const ct = box(0.24, 0.006, 0.32, M.white, 1.3, 0.8, -3.55); ct.rotation.y = -0.2; hotify(ct, 'ev:contract'); const ctHit = box(0.36, 0.1, 0.42, new T.MeshBasicMaterial({ visible: false }), 1.3, 0.83, -3.55); ctHit.userData.hot = 'ev:contract'; hots.push(ctHit);
      const di = box(0.2, 0.04, 0.28, new T.MeshStandardMaterial({ color: 0x7a1f2b, roughness: 0.6 }), 1.75, 0.81, -3.75); di.rotation.y = 0.3; hotify(di, 'ev:diary'); const diHit = box(0.32, 0.12, 0.38, new T.MeshBasicMaterial({ visible: false }), 1.75, 0.84, -3.75); diHit.userData.hot = 'ev:diary'; hots.push(diHit);
      shelf(-3.2, -5.7, 0, 2.6, 4); plant(-4.4, 0.8, 1.2); sofa(3.4, 0.6, Math.PI, M.leather);
      decal((g, w, h) => { g.fillStyle = '#d4a64a'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d1a14'; g.fillRect(w * 0.06, h * 0.06, w * 0.88, h * 0.88); K.txt(g, 'BEST NEWS CHANNEL', w / 2, h * 0.4, h * 0.09, '#d4a64a', K.F.h, 'center', 800); K.txt(g, 'PULSE 24 · 2019', w / 2, h * 0.6, h * 0.07, '#eee', K.F.m, 'center', 500); }, 0.9, 0.6, 3.1, 1.8, -5.96, 0, { k: 0.9 });
      // wall safe (rings lock)
      const cab = new T.Group(); cab.position.set(4.62, 0, -2.2); cab.rotation.y = -Math.PI / 2; group.add(cab);
      box(1.0, 1.0, 0.7, M.dark, 0, 1.3, 0, cab);
      const sm = new T.MeshStandardMaterial({ color: 0x3a3e44, roughness: 0.35, metalness: 0.85 });
      const cdl = box(0.49, 0.94, 0.05, sm, -0.245, 1.3, 0.36, cab), cdr = box(0.49, 0.94, 0.05, sm, 0.245, 1.3, 0.36, cab);
      const lg = decal((g, w, h) => drawLogo(g, w, h, true), 0.45, 0.45, 0, 1.3, 0.39, 0, { k: 1.2 }); cab.add(lg);
      hotify(cab, 'lock:safe'); S.cab = { cdl, cdr, logo: lg, w: 0.49 };
      const docA = box(0.3, 0.4, 0.02, M.white, 0, 1.3, 0.1, cab); docA.visible = false; S.cab.cores = [docA];
      if (S.open && S.open.safe) openCabinet(true);
      lockPanel('office', 1.62, 1.3, -5.92);
    },
    archive() {
      shelf(-3.6, -4.4, Math.PI / 2, 3, 2); shelf(-3.6, -0.6, Math.PI / 2, 3, 5); shelf(3.6, -1.2, Math.PI / 2, 4, 8);
      // the old vault door replaces the normal exit
      doorParts.dl.visible = doorParts.dr.visible = false;
      const vault = new T.Group(); vault.position.set(0, 1.3, -5.9); group.add(vault);
      const vm = new T.MeshStandardMaterial({ color: 0x6a6e72, roughness: 0.35, metalness: 0.9 });
      const disc = new T.Mesh(new T.CylinderGeometry(1.15, 1.15, 0.3, 48), vm); disc.rotation.x = Math.PI / 2; vault.add(disc);
      const ring = new T.Mesh(new T.TorusGeometry(1.15, 0.06, 10, 48), M.metal); vault.add(ring);
      const wheel = new T.Group(); wheel.position.z = 0.2; vault.add(wheel); for (let i = 0; i < 3; i++) { const sp = box(0.9, 0.05, 0.05, M.metal, 0, 0, 0, wheel); sp.rotation.z = i * Math.PI / 3; } const hub = new T.Mesh(new T.TorusGeometry(0.45, 0.04, 8, 32), M.metal); wheel.add(hub);
      for (let i = 0; i < 8; i++) { const bolt = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.08, 10), M.metal); const a = i * Math.PI / 4; bolt.position.set(Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0.17); bolt.rotation.x = Math.PI / 2; vault.add(bolt); }
      decal((g, w, h) => { g.fillStyle = '#2f6bff'; g.fillRect(0, 0, w, h); K.txt(g, 'VAULT B2 · SEALED', w / 2, h / 2, h * 0.45, '#ffffff', K.F.m, 'center', 800); }, 1.0, 0.18, 0, 2.75, -5.9, 0, { k: 0.9 });
      const kp = new T.Group(); kp.position.set(1.62, 1.3, -5.92); group.add(kp); box(0.3, 0.42, 0.06, M.dark, 0, 0, 0, kp); for (let i = 0; i < 12; i++) box(0.06, 0.05, 0.02, M.metal, -0.08 + (i % 3) * 0.08, 0.12 - Math.floor(i / 3) * 0.07, 0.04, kp);
      monitor('keylog', 1.2, 0.72, 4.96, 1.7, 0.6, -Math.PI / 2, { hot: 'ev:keylog', art: K.ev.keylog.art, light: 0xbfd6ff });
      desk(-4.3, 1.0, 0.8, 1.2, Math.PI / 2, M.dark);
      monitor('parkcam', 0.7, 0.44, -4.45, 1.1, 1.0, Math.PI / 2, { hot: 'ev:parkcam', draw: (g, w, h, t) => K.drawVideo(g, w, h, (t * 0.05) % 1, 'park'), fps: 8, light: 0xbfffbf, stand: 0.08 });
      // earring by the vault, catching the light
      const er = new T.Mesh(new T.TorusGeometry(0.035, 0.008, 8, 20), new T.MeshStandardMaterial({ color: 0xe6b84a, roughness: 0.2, metalness: 1, emissive: 0x3a2a08 })); er.rotation.x = Math.PI / 2; er.position.set(0.9, 0.012, -4.9); group.add(er);
      const glint = new T.PointLight(0xffd88a, 0.4, 1.2, 2); glint.position.set(0.9, 0.15, -4.85); group.add(glint);
      const erHit = box(0.3, 0.1, 0.3, new T.MeshBasicMaterial({ visible: false }), 0.9, 0.05, -4.9); erHit.userData.hot = 'ev:earring'; hots.push(erHit); hotify(er, 'ev:earring');
    }
  };
  const ROOMDEF = {
    studio: { lampK: 8, washK: 3.4, hemi: 0.5, tape: true, dust: 0 },
    pcr: { lampK: 4, washK: 2.0, hemi: 0.35, dust: 0 },
    makeup: { lampK: 4.5, washK: 1.2, hemi: 0.55, dust: 0 },
    edit: { lampK: 5, washK: 2.6, hemi: 0.42, dust: 0 },
    office: { lampK: 5, washK: 2.0, hemi: 0.5, dust: 0 },
    archive: { lampK: 7, washK: 1.4, hemi: 0.35, flicker: true, tape: true, dust: 50 }
  };

  function openCabinet(instant) {
    if (!S.cab) return;
    S.cab.cores.forEach(c => { c.visible = true; c.userData.hot = 'ev:' + K.containers.safe; hots.push(c); });
    const { cdl, cdr } = S.cab, ww = S.cab.w || 0.39; if (S.cab.logo) S.cab.logo.visible = false;
    if (instant) { cdl.position.x = -ww * 2.2; cdr.position.x = ww * 2.2; return; }
    const t0 = performance.now(); anims.push(() => { const k = Math.min(1, (performance.now() - t0) / 1400); cdl.position.x = -ww / 2 - k * ww * 1.7; cdr.position.x = ww / 2 + k * ww * 1.7; });
  }
  function openLocker() {
    const ld = S.lockerDoor; if (!ld) return; const t0 = performance.now();
    anims.push(() => { const k = Math.min(1, (performance.now() - t0) / 900); ld.rotation.y = -1.6 * k; ld.position.x = -0.33 * k; ld.position.z = 0.27 + 0.33 * k; });
  }

  // ---------- drawn decals ----------
  function drawLogo(g, w, h, faint) {
    const cx = w / 2, cy = h / 2, rs = [w * 0.44, w * 0.32, w * 0.2];
    g.lineCap = 'round';
    rs.forEach((r, i) => { const gap = K.LOGO[i] * Math.PI / 4 - Math.PI / 2; g.strokeStyle = faint ? 'rgba(47,107,255,.6)' : '#2f6bff'; g.lineWidth = w * 0.05;
      g.beginPath(); g.arc(cx, cy, r, gap + 0.45, gap + Math.PI * 2 - 0.45); g.stroke(); });
    g.fillStyle = faint ? 'rgba(47,107,255,.7)' : '#2f6bff'; g.beginPath(); g.arc(cx, cy, w * 0.06, 0, 7); g.fill();
    if (!faint) K.txt(g, 'PULSE 24', cx, h * 0.955, h * 0.055, '#2f6bff', K.F.h, 'center', 800);
  }
  function drawPattern(g, w, h) {
    const pts = i => [w * (0.2 + ((i - 1) % 3) * 0.3), h * (0.2 + Math.floor((i - 1) / 3) * 0.3)];
    g.strokeStyle = '#c86bff'; g.lineWidth = w * 0.035; g.lineCap = g.lineJoin = 'round'; g.shadowColor = '#c86bff'; g.shadowBlur = 20;
    g.beginPath(); K.PATTERN.forEach((p, i) => { const [x, y] = pts(p); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
    g.fillStyle = '#e0a8ff'; for (let i = 1; i <= 9; i++) { const [x, y] = pts(i); g.beginPath(); g.arc(x, y, w * 0.03, 0, 7); g.fill(); }
    const [sx, sy] = pts(K.PATTERN[0]); g.beginPath(); g.arc(sx, sy, w * 0.07, 0, 7); g.lineWidth = w * 0.02; g.stroke();
  }
  const GRADE = {
    uniforms: { tDiffuse: { value: null }, time: { value: 0 }, res: { value: new T.Vector2(1, 1) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float time; uniform vec2 res; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec2 d=vUv-.5; float r=dot(d,d);
        vec3 c=texture2D(tDiffuse,vUv).rgb;
        c=pow(max(c,0.),vec3(1./2.2));
        c=(c-.5)*1.04+.5; c*=1.-smoothstep(.25,.9,r*1.6)*.28;
        c+= (h(vUv*res+fract(time)*91.)-.5)*.012; gl_FragColor=vec4(c,1.); }`
  };
  function envCanvas() {
    const c = canvas(1024, 512), g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#3a3a38'); gr.addColorStop(0.5, '#1a1a19'); gr.addColorStop(1, '#0c0c0b'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
    g.fillStyle = '#f4f1ea'; for (let x = 40; x < 1024; x += 170) g.fillRect(x, 60, 90, 14);
    return c;
  }
  function markerTex(n, done) {
    const c = canvas(128, 128), g = c.getContext('2d');
    g.fillStyle = done ? 'rgba(60,220,140,.95)' : 'rgba(255,205,40,.96)'; g.beginPath(); g.moveTo(64, 120); g.lineTo(18, 30); g.lineTo(110, 30); g.closePath(); g.fill();
    g.strokeStyle = '#111'; g.lineWidth = 5; g.stroke();
    g.fillStyle = '#111'; g.font = '800 46px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(done ? '✓' : String(n), 64, 62);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
  }
  function placeMarkers() {
    markers = []; const ids = Object.keys(K.ev).filter(id => K.ev[id].room === room); let n = 0;
    const cam = new T.Vector3(0, 1.6, 1.2), bb = new T.Box3(), tmp = new T.Box3();
    ids.forEach(id => {
      const ms = hots.filter(m => m.userData.hot === 'ev:' + id); if (!ms.length) return; n++;
      const planes = ms.filter(m => m.geometry.type === 'PlaneGeometry' && m.material.visible !== false);
      const use = planes.length ? [planes.sort((x, y) => (y.geometry.parameters.width * y.geometry.parameters.height) - (x.geometry.parameters.width * x.geometry.parameters.height))[0]] : ms;
      bb.makeEmpty(); use.forEach(m => { m.updateWorldMatrix(true, false); if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); tmp.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld); bb.union(tmp); });
      const ctr = bb.getCenter(new T.Vector3()); const size = bb.getSize(new T.Vector3());
      const p = ctr.clone(); p.y = Math.min(3.1, bb.max.y + 0.16); p.add(cam.clone().sub(ctr).setY(0).normalize().multiplyScalar(Math.min(0.35, Math.max(size.x, size.z) * 0.3 + 0.05)));
      const done = !!(S.found && S.found[id]);
      const sp = new T.Sprite(new T.SpriteMaterial({ map: markerTex(n, done), toneMapped: false, depthTest: true, transparent: true, opacity: done ? 0.55 : 1 }));
      sp.position.copy(p); sp.scale.setScalar(0.26); sp.renderOrder = 5; sp.userData.hot = 'ev:' + id; group.add(sp); hots.push(sp);
      markers.push({ id, n, sp, done, base: p.y });
    });
  }
  function markFound(id) { const m = markers.find(x => x.id === id); if (!m || m.done) return; m.done = true; m.sp.material.map.dispose(); m.sp.material.map = markerTex(m.n, true); m.sp.material.opacity = 0.55; m.pop = performance.now(); }
  function shadowize() { group.traverse(o => { if (!o.isMesh) return; const std = o.material && (o.material.isMeshStandardMaterial); o.receiveShadow = !!std; o.castShadow = !!std && !o.userData.noShadowCast && !(o.material.transparent); }); }

  // ---------- room load ----------
  function clear() {
    if (!group) return;
    group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => { if (m.map && !m.map.__keep) m.map.dispose(); m.dispose(); }); } });
    scene.remove(group); group = null;
  }
  function load(id, state) {
    S = Object.assign(S, state || {});
    clear(); hots = []; anims = []; uvDecals = []; screens = []; S.cab = null; S.lockerDoor = null;
    const def = K.rooms.find(r => r.id === id); room = id;
    const st = STYLE[id]; group = new T.Group(); scene.add(group); mats(def.tint, st, id);
    scene.fog = new T.FogExp2(0x07070a, id === 'archive' ? 0.05 : 0.028);
    shell(Object.assign({}, def, ROOMDEF[id], { st, locked: !(S.unlocked && S.unlocked[K.doorOf[id]]) }));
    B[id]();
    placeMarkers(); shadowize();
    group.updateMatrixWorld(true); solids = group.children.filter(o => o.userData.solid).map(o => new T.Box3().setFromObject(o));
    if (S.unlocked && S.unlocked[K.doorOf[id]]) setDoor(true, true);
    yaw = tYaw = 0; pitch = tPitch = -0.05; fov = tFov = 60; pos.x = 0; pos.z = 1.2;
  }
  function setDoor(open, instant) {
    if (!doorParts) return;
    doorParts.target = open ? 1 : 0; if (instant) doorParts.open = doorParts.target;
  }

  // ---------- input ----------
  function pick(clientX, clientY) {
    const r = canvasEl.getBoundingClientRect();
    mouse.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, camera);
    const hit = ray.intersectObjects(hots, false)[0];
    return hit ? { id: hit.object.userData.hot, point: hit.point } : null;
  }
  function bind() {
    document.addEventListener('pointerlockchange', () => { cb.walk && cb.walk(walk, locked()); });
    document.addEventListener('mousemove', e => {
      if (!walk || !locked()) return;
      tYaw = yaw = yaw - e.movementX * 0.0022 * (fov / 60); tPitch = pitch = Math.max(-1.2, Math.min(1.1, pitch - e.movementY * 0.0022 * (fov / 60)));
      mouse.set(0, 0); const r = canvasEl.getBoundingClientRect(); const p = pick(r.left + r.width / 2, r.top + r.height / 2); hover = p ? p.id : null; cb.hover && cb.hover(hover, r.left + r.width / 2, r.top + r.height / 2);
    });
    canvasEl.addEventListener('mousedown', e => {
      if (!walk) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (!locked()) { canvasEl.requestPointerLock(); return; }
      const r = canvasEl.getBoundingClientRect(); const p = pick(r.left + r.width / 2, r.top + r.height / 2);
      if (p && cb.pick) { document.exitPointerLock(); cb.pick(p.id); }
    }, true);
    canvasEl.addEventListener('pointerdown', e => { if (walk) return; drag = { x: e.clientX, y: e.clientY, yaw: tYaw, pitch: tPitch, moved: 0 }; canvasEl.setPointerCapture(e.pointerId); });
    canvasEl.addEventListener('pointermove', e => {
      if (walk) return;
      const r = canvasEl.getBoundingClientRect();
      mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved = Math.max(drag.moved, Math.abs(dx) + Math.abs(dy));
        tYaw = Math.max(-1.45, Math.min(1.45, drag.yaw + dx * 0.004 * (fov / 60))); tPitch = Math.max(-0.6, Math.min(0.45, drag.pitch + dy * 0.003 * (fov / 60))); }
      const p = pick(e.clientX, e.clientY); hover = p ? p.id : null; canvasEl.style.cursor = drag && drag.moved > 4 ? 'grabbing' : hover ? 'zoom-in' : 'grab';
      cb.hover && cb.hover(hover, e.clientX, e.clientY);
    });
    canvasEl.addEventListener('pointerup', e => { if (walk) return; const d = drag; drag = null; if (d && d.moved < 6) { const p = pick(e.clientX, e.clientY); if (p && cb.pick) cb.pick(p.id); } });
    canvasEl.addEventListener('pointerleave', () => { hover = null; cb.hover && cb.hover(null); });
    canvasEl.addEventListener('wheel', e => { e.preventDefault(); tFov = Math.max(28, Math.min(70, tFov + e.deltaY * 0.03)); }, { passive: false });
    addEventListener('keyup', e => { keys[e.code] = false; });
    addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
    addEventListener('keydown', e => {
      if (!running || /INPUT|TEXTAREA|SELECT/.test(document.activeElement && document.activeElement.tagName)) return;
      if (walk && locked()) { keys[e.code] = true; if (/Arrow|Space/.test(e.code)) e.preventDefault(); return; }
      if (e.key === 'ArrowLeft') tYaw = Math.min(1.45, tYaw + 0.25); if (e.key === 'ArrowRight') tYaw = Math.max(-1.45, tYaw - 0.25);
      if (e.key === 'ArrowUp') tPitch = Math.min(0.45, tPitch + 0.15); if (e.key === 'ArrowDown') tPitch = Math.max(-0.6, tPitch - 0.15);
    });
  }

  // ---------- frame ----------
  const tmpDir = new T.Vector3(), tmpV = new T.Vector3();
  function frame() {
    requestAnimationFrame(frame);
    if (!running || !group) return;
    const dt = Math.min(0.05, clockT.getDelta()), t = clockT.elapsedTime;
    yaw += (tYaw - yaw) * Math.min(1, dt * 7); pitch += (tPitch - pitch) * Math.min(1, dt * 7); fov += (tFov - fov) * Math.min(1, dt * 7);
    camera.fov = fov; camera.updateProjectionMatrix();
    if (walk && locked()) {
      const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), sd = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
      const sp = (keys.ShiftLeft || keys.ShiftRight ? 3.2 : 1.9) * dt, mv = Math.hypot(f, sd);
      if (mv) { const nx = (-Math.sin(yaw) * f + Math.cos(yaw) * sd) / mv, nz = (-Math.cos(yaw) * f - Math.sin(yaw) * sd) / mv; const tx = Math.max(BOUND.x0, Math.min(BOUND.x1, pos.x + nx * sp)), tz = Math.max(BOUND.z0, Math.min(BOUND.z1, pos.z + nz * sp)); if (!blocked(tx, pos.z)) pos.x = tx; if (!blocked(pos.x, tz)) pos.z = tz; bob += dt * 9; }
    }
    camera.position.set(pos.x + Math.sin(t * 0.4) * 0.01, 1.6 + Math.sin(t * 0.7) * 0.008 + (walk ? Math.sin(bob) * 0.025 : 0), pos.z);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    if (doorParts) { doorParts.open += (doorParts.target - doorParts.open) * Math.min(1, dt * 3); doorParts.dl.position.x = -0.55 - doorParts.open * 1.05; doorParts.dr.position.x = 0.55 + doorParts.open * 1.05; }
    anims.forEach(f => f(t, dt));
    markers.forEach((m, i) => { const k = m.pop ? Math.min(1, (performance.now() - m.pop) / 500) : 1; m.sp.position.y = m.base + (m.done ? 0 : Math.sin(t * 2 + i) * 0.03); m.sp.scale.setScalar((m.done ? 0.18 : 0.26) * (m.pop && k < 1 ? 1 + Math.sin(k * Math.PI) * 0.8 : 1)); });
    if (outline && hover !== lastHover) { lastHover = hover; const sel = [];
      if (hover) { const pref = hover === 'door' ? null : hover; if (pref) hots.forEach(o => { if (o.userData.hot === pref && o.isMesh && o.material && o.material.visible !== false) sel.push(o); }); if (hover === 'door' && doorParts) sel.push(doorParts.dl, doorParts.dr); }
      outline.selectedObjects = sel; }
    if (grade) { grade.uniforms.time.value = t; grade.uniforms.res.value.set(W, H); }
    screens.forEach(sc => { if (sc.fps && (t - sc.last) > 1 / sc.fps) { sc.last = t; redraw(sc, t); } });
    // UV torch
    uvLight.visible = uv;
    if (uv) {
      ray.setFromCamera(mouse, camera); tmpDir.copy(ray.ray.direction);
      uvLight.position.copy(camera.position); uvLight.target.position.copy(camera.position).add(tmpDir.multiplyScalar(5)); uvLight.target.updateMatrixWorld();
      const hit = ray.intersectObjects(group.children, true)[0]; uvHit = hit ? hit.point : null;
      uvDecals.forEach(d => { d.getWorldPosition(tmpV); const near = uvHit ? Math.max(0, 1 - uvHit.distanceTo(tmpV) / 0.9) : 0; d.material.opacity += (near - d.material.opacity) * Math.min(1, dt * 6); });
      const h = hover; if (h && h.startsWith('ev:')) { const id = h.slice(3); if (K.ev[id] && K.ev[id].uv && !(S.uv && S.uv[id])) { S.uvHold = (S.uvHold || 0) + dt; if (S.uvHold > 0.35) { S.uv = S.uv || {}; S.uv[id] = true; screens.forEach(sc => { if (sc.uvKey === id) redraw(sc, t); }); cb.uv && cb.uv(id); } } }
      if (!h && S.uvHold) S.uvHold = 0;
      if (h === 'clue:pattern' && cb.uv) cb.uv('pattern');
    } else uvDecals.forEach(d => { d.material.opacity += (0 - d.material.opacity) * Math.min(1, dt * 6); });
    if (composer) composer.render(); else renderer.render(scene, camera);
  }

  function resize() {
    if (!renderer) return;
    W = canvasEl.clientWidth || innerWidth; H = canvasEl.clientHeight || innerHeight;
    renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
    if (composer) { composer.setSize(W, H); bloom.resolution.set(W, H); if (outline) outline.setSize(W, H); }
  }

  function setWalk(on) {
    walk = !!on; for (const k in keys) keys[k] = false;
    if (walk) { canvasEl.requestPointerLock(); }
    else { if (locked()) document.exitPointerLock(); pos.x = 0; pos.z = 1.2; tYaw = Math.max(-1.45, Math.min(1.45, Math.atan2(Math.sin(yaw), Math.cos(yaw)))); yaw = tYaw; tPitch = Math.max(-0.6, Math.min(0.45, pitch)); }
    cb.walk && cb.walk(walk, locked());
  }
  return {
    setWalk, walking: () => walk,
    init(el, callbacks) {
      if (renderer) return; canvasEl = el; cb = callbacks || {};
      renderer = new T.WebGLRenderer({ canvas: el, antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
      scene = new T.Scene(); scene.background = new T.Color(0x030507);
      try { const pm = new T.PMREMGenerator(renderer); const et = new T.CanvasTexture(envCanvas()); et.mapping = T.EquirectangularReflectionMapping; et.encoding = T.sRGBEncoding; scene.environment = pm.fromEquirectangular(et).texture; et.dispose(); pm.dispose(); } catch (e) { }
      camera = new T.PerspectiveCamera(60, 1, 0.05, 60); scene.add(camera);
      uvLight = new T.SpotLight(0xa04bff, 6, 9, 0.22, 0.6, 1.5); scene.add(uvLight); scene.add(uvLight.target); uvLight.visible = false;
      try {
        if (T.EffectComposer && T.UnrealBloomPass) {
          const rt = renderer.capabilities.isWebGL2 && T.WebGLMultisampleRenderTarget ? new T.WebGLMultisampleRenderTarget(256, 256, { format: T.RGBAFormat }) : undefined;
          composer = new T.EffectComposer(renderer, rt);
          composer.addPass(new T.RenderPass(scene, camera));
          if (T.OutlinePass) { outline = new T.OutlinePass(new T.Vector2(512, 512), scene, camera); Object.assign(outline, { edgeStrength: 2.2, edgeGlow: 0, edgeThickness: 1, pulsePeriod: 0 }); outline.visibleEdgeColor.set(0xffffff); outline.hiddenEdgeColor.set(0x222222); composer.addPass(outline); }
          bloom = new T.UnrealBloomPass(new T.Vector2(512, 512), 0.16, 0.3, 0.92); composer.addPass(bloom);
          grade = new T.ShaderPass(GRADE); composer.addPass(grade);
          renderer.toneMapping = T.ACESFilmicToneMapping;
        }
      } catch (e) { composer = null; }
      bind(); resize(); addEventListener('resize', resize); frame();
    },
    load, setDoor, openCabinet, openLocker, resize, markFound,
    start() { running = true; resize(); }, stop() { running = false; },
    setUV(v) { uv = !!v; if (!uv) S.uvHold = 0; }, get uv() { return uv; },
    get room() { return room; },
    state: () => S,
    drawLogo, drawPattern
  };
})();
