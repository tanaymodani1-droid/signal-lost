// Inside the Kestrel: six explorable 3D rooms. Drag to look around, scroll to zoom, click things to inspect.
// The UV torch (T) reveals hidden marks. Screens are live canvas textures drawn by CASE art functions.
window.Ship = (() => {
  const T = THREE, K = window.CASE;
  let renderer, scene, camera, composer, bloom, outline = null, grade = null, markers = [], lastHover = null, W = 1, H = 1, canvasEl, running = false, room = null, group = null;
  let yaw = 0, pitch = -0.05, fov = 60, tYaw = 0, tPitch = -0.05, tFov = 60;
  let drag = null, hover = null, uv = false, uvLight, uvHit = null, lastT = 0, mouse = new T.Vector2(-9, -9);
  const ray = new T.Raycaster();
  let hots = [], anims = [], uvDecals = [], screens = [], doorParts = null, cb = {}, S = {};
  const clockT = new T.Clock();

  // ---------- textures ----------
  const cache = {};
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(c, rep, srgb = true) { const t = new T.CanvasTexture(c); if (srgb) t.encoding = T.sRGBEncoding; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; }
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
  function mats(tint) {
    M.wall = new T.MeshStandardMaterial({ map: tex(panelTex('#2a3139', '#11151a', 3), [2.5, 1]), roughness: 0.7, metalness: 0.35 });
    M.wall2 = new T.MeshStandardMaterial({ map: tex(panelTex('#323942', '#14181d', 7), [1, 1]), roughness: 0.6, metalness: 0.45 });
    M.floor = new T.MeshStandardMaterial({ map: tex(floorTex(), [6, 5]), roughness: 0.6, metalness: 0.45 });
    M.ceil = new T.MeshStandardMaterial({ map: tex(panelTex('#1c2127', '#0b0d10', 5), [3, 2]), roughness: 0.8, metalness: 0.3 });
    M.metal = new T.MeshStandardMaterial({ color: 0x59636e, roughness: 0.35, metalness: 0.85 });
    M.dark = new T.MeshStandardMaterial({ color: 0x14181d, roughness: 0.5, metalness: 0.6 });
    M.trim = new T.MeshStandardMaterial({ color: 0x0c0f12, roughness: 0.4, metalness: 0.7 });
    M.orange = new T.MeshStandardMaterial({ color: 0xd8742e, roughness: 0.5, metalness: 0.3 });
    M.glass = new T.MeshPhysicalMaterial({ color: 0x9fd8ff, roughness: 0.05, metalness: 0, transmission: 0, transparent: true, opacity: 0.18 });
    M.strip = new T.MeshBasicMaterial({ color: new T.Color(tint).multiplyScalar(1.6), toneMapped: false });
    M.red = new T.MeshBasicMaterial({ color: new T.Color(0xff2a3a).multiplyScalar(2.5), toneMapped: false });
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
    const Wd = 10, D = 8, Hh = 3.4, z0 = -6, z1 = 2;
    const floor = new T.Mesh(new T.PlaneGeometry(Wd, D), M.floor); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, (z0 + z1) / 2); group.add(floor);
    const ceil = new T.Mesh(new T.PlaneGeometry(Wd, D), M.ceil); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, Hh, (z0 + z1) / 2); group.add(ceil);
    const wall = (w, x, z, ry, m = M.wall) => { const p = new T.Mesh(new T.PlaneGeometry(w, Hh), m); p.position.set(x, Hh / 2, z); p.rotation.y = ry; group.add(p); return p; };
    // back wall with door gap (door 2.2 wide)
    wall(3.9, -3.05, z0, 0); wall(3.9, 3.05, z0, 0);
    const lintel = new T.Mesh(new T.PlaneGeometry(2.2, Hh - 2.7), M.wall2); lintel.position.set(0, 2.7 + (Hh - 2.7) / 2, z0); group.add(lintel);
    wall(D, -Wd / 2, (z0 + z1) / 2, Math.PI / 2); wall(D, Wd / 2, (z0 + z1) / 2, -Math.PI / 2); wall(Wd, 0, z1, Math.PI);
    // ribs and light strips
    for (let z = z0 + 0.6; z < z1; z += 2.2) {
      box(0.18, Hh, 0.25, M.trim, -Wd / 2 + 0.09, Hh / 2, z); box(0.18, Hh, 0.25, M.trim, Wd / 2 - 0.09, Hh / 2, z);
      box(Wd, 0.16, 0.25, M.trim, 0, Hh - 0.08, z);
    }
        box(0.04, 0.05, D - 0.4, M.strip, -Wd / 2 + 0.03, 0.06, (z0 + z1) / 2); box(0.04, 0.05, D - 0.4, M.strip, Wd / 2 - 0.03, 0.06, (z0 + z1) / 2);
    // door frame + doors
    box(0.3, 2.8, 0.3, M.trim, -1.25, 1.4, z0 + 0.05); box(0.3, 2.8, 0.3, M.trim, 1.25, 1.4, z0 + 0.05); box(2.8, 0.3, 0.3, M.trim, 0, 2.8, z0 + 0.05);
    box(2.2, 0.03, 0.05, def.locked === false ? M.strip : M.red, 0, 2.62, z0 + 0.2);
    const dm = new T.MeshStandardMaterial({ map: tex(panelTex('#3a424c', '#15191e', 11), [0.5, 1]), roughness: 0.45, metalness: 0.7 });
    const dl = box(1.1, 2.6, 0.12, dm, -0.55, 1.3, z0 - 0.02), dr = box(1.1, 2.6, 0.12, dm, 0.55, 1.3, z0 - 0.02);
    [dl, dr].forEach(d => { box(0.9, 0.08, 0.02, M.orange, 0, 0.6, 0.07, d); box(0.9, 0.08, 0.02, M.orange, 0, -0.6, 0.07, d); });
    // corridor beyond
    const beyond = new T.Mesh(new T.PlaneGeometry(2.2, 2.6), new T.MeshBasicMaterial({ map: tex((() => { const c = canvas(256, 256), q = c.getContext('2d'); const gr = q.createRadialGradient(128, 110, 10, 128, 128, 180); gr.addColorStop(0, '#' + new T.Color(def.tint).multiplyScalar(0.35).getHexString()); gr.addColorStop(1, '#020305'); q.fillStyle = gr; q.fillRect(0, 0, 256, 256); q.fillStyle = 'rgba(255,255,255,.5)'; q.fillRect(118, 0, 20, 8); return c; })()) })); beyond.position.set(0, 1.3, z0 - 1.5); group.add(beyond);
    doorParts = { dl, dr, open: 0, target: 0, z0 };
    const hit = new T.Mesh(new T.PlaneGeometry(2.2, 2.6), new T.MeshBasicMaterial({ visible: false })); hit.position.set(0, 1.3, z0 + 0.15); hit.userData.hot = 'door'; group.add(hit); hots.push(hit);
    // conduits + cable trays along the side walls
    const pipeM = new T.MeshStandardMaterial({ color: 0x6b7680, roughness: 0.3, metalness: 0.9 });
    [-1, 1].forEach(sd => {
      [2.95, 3.08].forEach((y, i) => { const p = new T.Mesh(new T.CylinderGeometry(0.045 + i * 0.02, 0.045 + i * 0.02, D, 14), pipeM); p.rotation.x = Math.PI / 2; p.position.set(sd * (Wd / 2 - 0.18 - i * 0.14), y, (z0 + z1) / 2); group.add(p); });
      box(0.05, 0.12, D, M.trim, sd * (Wd / 2 - 0.06), 0.55, (z0 + z1) / 2);
      for (let z = z0 + 1.2; z < z1; z += 2.2) { const v = box(0.03, 0.34, 0.6, M.dark, sd * (Wd / 2 - 0.02), 0.42, z); for (let k = 0; k < 5; k++) box(0.035, 0.025, 0.52, M.trim, 0, -0.12 + k * 0.06, 0, v); }
    });
    // recessed ceiling lamps: real shadows + light shafts
    const lampM = new T.MeshBasicMaterial({ color: new T.Color(0xdff2ff).lerp(new T.Color(def.tint), 0.35).multiplyScalar(2.4), toneMapped: false });
    S.lamps = [];
    [[-2.2, -1.2], [2.2, -3.6]].forEach(([lx, lz], i) => {
      box(1.3, 0.08, 0.7, M.trim, lx, Hh - 0.03, lz); const pane = box(1.1, 0.02, 0.5, lampM.clone(), lx, Hh - 0.075, lz);
      const sp = new T.SpotLight(new T.Color(0xeef6ff).lerp(new T.Color(def.tint), 0.4), 7, 9, 0.95, 0.65, 1.6);
      sp.position.set(lx, Hh - 0.12, lz); sp.target.position.set(lx * 0.6, 0, lz + 0.2); group.add(sp, sp.target);
      sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -0.0004; sp.shadow.radius = 3; sp.shadow.camera.near = 0.2; sp.shadow.camera.far = 10;
      const shaft = new T.Mesh(new T.CylinderGeometry(0.45, 1.7, Hh - 0.1, 32, 1, true), shaftMat(def.tint)); shaft.position.set(lx, (Hh - 0.1) / 2, lz); group.add(shaft);
      S.lamps.push({ sp, pane, shaft, base: 7, flick: i === 1 });
    });
    anims.push(t => { const L = S.lamps[1]; if (!L) return; const k = (Math.sin(t * 1.3) > 0.985 || (t % 9) < 0.12) ? 0.15 + Math.random() * 0.4 : 1; L.sp.intensity = L.base * k; L.pane.material.color.copy(lampM.color).multiplyScalar(k); L.shaft.material.uniforms.k.value = k; });
    group.add(new T.HemisphereLight(0x9fb6cc, 0x0d0f13, 0.42));
    const fill = new T.PointLight(0xdfe8f0, 0.35, 7, 1.5); fill.position.set(0, 2.4, 1.4); group.add(fill);
    const wash = new T.SpotLight(def.tint, 3.2, 12, 0.75, 0.8, 1.2); wash.position.set(0, 3.2, 0.8); wash.target.position.set(0, 1.2, -6); group.add(wash, wash.target);
    const washL = new T.SpotLight(def.tint, 1.6, 10, 0.9, 0.9, 1.2); washL.position.set(0, 3.2, -2); washL.target.position.set(-5, 1.2, -2); group.add(washL, washL.target);
    const washR = washL.clone(); washR.target = new T.Object3D(); washR.target.position.set(5, 1.2, -2); group.add(washR, washR.target);
    const em = new T.PointLight(0xff2a3a, 0.0, 5, 2); em.position.set(0, 3.2, -5.6); group.add(em);
    anims.push(t => { em.intensity = 0.5 + Math.sin(t * 2.4) * 0.45; });
    const beacon = box(0.25, 0.12, 0.12, M.red, 0, 3.05, z0 + 0.2); anims.push(t => { beacon.material.color.setScalar(1).multiply(new T.Color(0xff2a3a)).multiplyScalar(1 + 2 * Math.max(0, Math.sin(t * 2.4))); });
    // quarantine tape across the near corner
    tape(-4.95, 0.95, 0.6, -2.6, 1.25, 1.95); tape(4.95, 1.1, 0.2, 2.9, 0.85, 1.95);
    // drifting dust in the light
    const n = 220, pos = new Float32Array(n * 3), sp0 = []; for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 9; pos[i * 3 + 1] = Math.random() * 3.2; pos[i * 3 + 2] = -6 + Math.random() * 8; sp0.push(Math.random()); }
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
    if (!cache.tape) { const c = canvas(1024, 64), g = c.getContext('2d'); g.fillStyle = '#f2c230'; g.fillRect(0, 0, 1024, 64); g.fillStyle = '#111'; g.font = '800 30px Arial'; for (let x = 0; x < 1024; x += 512) g.fillText('QUARANTINE · DO NOT CROSS', x + 40, 43); cache.tape = c; }
    const a = new T.Vector3(x1, y1, z1), b = new T.Vector3(x2, y2, z2), L = a.distanceTo(b);
    const t = tex(cache.tape, [Math.max(1, L / 2.6), 1]); const m = new T.Mesh(new T.PlaneGeometry(L, 0.09), new T.MeshStandardMaterial({ map: t, roughness: 0.6, side: T.DoubleSide }));
    m.position.copy(a).lerp(b, 0.5); m.lookAt(b); m.rotateY(Math.PI / 2); group.add(m); m.userData.noShadowCast = true;
  }
  function lockPanel(id, x, y, z, color = 0x7fe7ff) {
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
  function console_(x, z, ry, w = 1.6) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; group.add(g);
    box(w, 0.9, 0.7, M.dark, 0, 0.45, 0, g); box(w, 0.06, 0.8, M.metal, 0, 0.93, 0.02, g);
    for (let i = 0; i < 8; i++) { const k = box(0.06, 0.02, 0.04, new T.MeshBasicMaterial({ color: new T.Color([0x7fe7ff, 0xffb36b, 0x6dffb0][i % 3]).multiplyScalar(2), toneMapped: false }), -w / 2 + 0.2 + i * (w - 0.4) / 7, 0.97, 0.2, g); }
    return g;
  }
  function chair(x, z, ry) { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; group.add(g); box(0.06, 0.45, 0.06, M.metal, 0, 0.22, 0, g); box(0.55, 0.1, 0.55, M.dark, 0, 0.5, 0, g); box(0.55, 0.7, 0.1, M.dark, 0, 0.9, 0.25, g); box(0.6, 0.06, 0.6, M.orange, 0, 0.56, 0, g); return g; }
  function crate(x, y, z, s = 0.8, ry = 0) { const c = box(s, s, s, new T.MeshStandardMaterial({ map: tex(panelTex('#4d4a3e', '#2a281f', Math.floor(x * 10 + z))), roughness: 0.8, metalness: 0.2 }), x, y + s / 2, z); c.rotation.y = ry; box(s * 1.01, s * 0.12, s * 1.01, M.orange, 0, s * 0.3, 0, c); return c; }
  function pod(x, z, ry, c) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; group.add(g);
    box(0.9, 0.25, 2.1, M.dark, 0, 0.12, 0, g);
    const shellM = new T.MeshStandardMaterial({ color: 0x8f9ba4, roughness: 0.3, metalness: 0.7 });
    const body = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 1.9, 24, 1, false, 0, Math.PI), shellM); body.rotation.z = Math.PI / 2; body.rotation.y = Math.PI / 2; body.position.set(0, 0.45, 0); g.add(body);
    const lid = new T.Mesh(new T.CylinderGeometry(0.4, 0.4, 1.7, 24, 1, true, Math.PI, Math.PI), new T.MeshPhysicalMaterial({ color: 0xbfe9ff, roughness: 0.1, transparent: true, opacity: 0.35, metalness: 0.1 })); lid.rotation.z = Math.PI / 2; lid.rotation.y = Math.PI / 2; lid.position.set(0, 0.47, 0); g.add(lid);
    const frost = new T.Mesh(new T.CylinderGeometry(0.39, 0.39, 1.68, 24, 1, true, Math.PI, Math.PI), new T.MeshBasicMaterial({ color: new T.Color(0x9fe6ff).multiplyScalar(0.9), transparent: true, opacity: 0.18, toneMapped: false })); frost.rotation.copy(lid.rotation); frost.position.copy(lid.position); g.add(frost);
    const sleeper = new T.Mesh(new T.CylinderGeometry(0.18, 0.18, 1.4, 12), new T.MeshStandardMaterial({ color: new T.Color().setHSL(c.hue / 360, 0.25, 0.45), roughness: 0.7 }));
    sleeper.rotation.x = Math.PI / 2; sleeper.position.set(0, 0.45, 0.05); g.add(sleeper);
    const light = new T.Mesh(new T.CircleGeometry(0.06, 20), new T.MeshBasicMaterial({ color: new T.Color(0x6dffb0).multiplyScalar(2.5), toneMapped: false })); light.position.set(0.36, 0.3, 1.06); g.add(light);
    const plate = new T.Mesh(new T.PlaneGeometry(0.5, 0.16), new T.MeshBasicMaterial({ map: tex((() => { const cv = canvas(256, 80), q = cv.getContext('2d'); q.fillStyle = '#0a1016'; q.fillRect(0, 0, 256, 80); K.txt(q, `POD ${c.pod} · ${c.short.toUpperCase()}`, 128, 40, 30, '#bff4ff', K.F.h, 'center', 600); return cv; })()), toneMapped: false })); plate.position.set(-0.12, 0.3, 1.06); g.add(plate);
    return { g, light };
  }

  // ---------- per-room builds ----------
  const B = {
    airlock() {
      // suits on the right wall
      for (let i = 0; i < 3; i++) { const z = -4.2 + i * 1.3; const s = new T.Group(); s.position.set(4.55, 0, z); group.add(s);
        box(0.5, 0.8, 0.35, M.orange, 0, 1.25, 0, s); const helm = new T.Mesh(new T.SphereGeometry(0.2, 20, 16), new T.MeshStandardMaterial({ color: 0xe8e8e8, roughness: 0.3, metalness: 0.2 })); helm.position.set(0, 1.85, 0); s.add(helm);
        const visor = new T.Mesh(new T.SphereGeometry(0.15, 20, 16, -Math.PI / 2, Math.PI), new T.MeshStandardMaterial({ color: 0x2a2010, roughness: 0.05, metalness: 1 })); visor.position.set(-0.08, 1.86, 0); visor.rotation.y = -Math.PI / 2; s.add(visor);
        box(0.18, 0.75, 0.2, M.orange, 0, 0.55, 0.12, s); box(0.18, 0.75, 0.2, M.orange, 0, 0.55, -0.12, s); }
      box(0.5, 0.45, 2.6, M.dark, -4.5, 0.22, -2.4); // bench
      screen('clock', 1.5, 0.6, -3, 2.2, -5.96, 0, { hot: 'ev:clock', art: K.ev.clock.art, light: 0xff3b3b, k: 1.4 });
      decal((g, w, h) => drawLogo(g, w, h), 1.3, 1.3, -4.95, 1.9, -3.0, Math.PI / 2, { hot: 'clue:logo', k: 1.4 });
      decal((g, w, h) => { K.txt(g, 'AIRLOCK 1', w / 2, h / 2, h * 0.5, '#f0a868', K.F.h, 'center', 700); }, 1.4, 0.3, 3, 2.75, -5.95, 0, { k: 1.2 });
      lockPanel('airlock', 1.62, 1.3, -5.92);
    },
    cockpit() {
      // window on the left wall
      const win = new T.Mesh(new T.PlaneGeometry(4.6, 1.6), new T.MeshBasicMaterial({ map: tex(spaceCanvas()), toneMapped: false })); win.position.set(-4.97, 1.75, -2.2); win.rotation.y = Math.PI / 2; group.add(win);
      box(0.1, 0.12, 4.8, M.trim, -4.94, 0.92, -2.2); box(0.1, 0.12, 4.8, M.trim, -4.94, 2.58, -2.2);
      for (let i = 0; i < 4; i++) box(0.1, 1.7, 0.08, M.trim, -4.94, 1.75, -4.5 + i * 1.53);
      decal((g, w, h) => drawPattern(g, w, h), 0.9, 0.9, -4.93, 1.95, -1.1, Math.PI / 2, { uv: true, hot: 'clue:pattern', k: 1.6 });
      decal((g, w, h) => K.ev.heading.art(g, w, h, {}), 0.36, 0.3, -4.92, 1.35, -3.6, Math.PI / 2, { hot: 'ev:heading', k: 1.0 });
      console_(-4.2, -2.2, Math.PI / 2, 4.2);
      screen('order', 0.9, 0.55, -3.9, 1.3, -1.0, Math.PI / 2 - 0.5, { hot: 'ev:order', art: K.ev.order.art, uvKey: 'order', light: 0xc79bff });
      chair(-3.2, -3.4, Math.PI / 2); chair(-3.2, -1.6, Math.PI / 2);
      screen('roster', 2.0, 1.0, 4.96, 1.8, -2.4, -Math.PI / 2, { hot: 'ev:roster', art: K.ev.roster.art, light: 0x6fa8ff });
      screen('doorlog', 1.4, 0.9, -3, 1.8, -5.96, 0, { hot: 'ev:doorlog', art: K.ev.doorlog.art, light: 0x6fa8ff });
      lockPanel('cockpit', 1.62, 1.3, -5.92, 0x6fa8ff);
    },
    cryo() {
      const order = ['ito', 'okafor', 'sharma', 'rao', 'vasquez'];
      S.podLights = {};
      order.forEach((id, i) => { const c = K.C[id]; const p = i < 3 ? pod(4.0, -4.6 + i * 1.6, -Math.PI / 2, c) : pod(-4.0, -3.8 + (i - 3) * 1.7, Math.PI / 2, c); S.podLights[id] = p.light; hotify(p.g, id === 'vasquez' ? 'clue:podlight' : id === 'ito' ? 'ev:pods' : 'ev:pods'); });
      screen('pods', 1.5, 0.95, -3, 1.85, -5.96, 0, { hot: 'ev:pods', art: K.ev.pods.art, light: 0x8fe9ff });
      screen('podlog', 1.3, 0.85, 3.05, 2.05, -5.96, 0, { hot: 'ev:podlog', art: K.ev.podlog.art, light: 0x8fe9ff });
      // whiteboard on the front-left
      const wb = screen('wakeplan', 1.6, 0.95, -4.96, 1.6, -0.6, Math.PI / 2, { hot: 'ev:wakeplan', art: K.ev.wakeplan.art, k: 0.85, glow: false });
      // locker by the door
      const lk = new T.Group(); lk.position.set(2.2, 0, -5.6); group.add(lk);
      const body = box(0.7, 2.0, 0.5, new T.MeshStandardMaterial({ color: 0x5b6873, roughness: 0.5, metalness: 0.6 }), 0, 1.0, 0, lk);
      const doorM = new T.MeshStandardMaterial({ color: 0x7a8894, roughness: 0.4, metalness: 0.7 });
      const ld = box(0.66, 1.9, 0.04, doorM, 0, 1.0, 0.27, lk); for (let i = 0; i < 6; i++) box(0.4, 0.02, 0.01, M.trim, 0, 1.6 - i * 0.05, 0.02, ld);
      lk.add(decal((g, w, h) => { K.txt(g, 'L. VASQUEZ', w / 2, h / 2, h * 0.5, '#111', K.F.m, 'center', 700); }, 0.4, 0.08, 0, 1.75, 0.3, 0, {}));
      hotify(lk, 'lock:locker'); S.lockerDoor = ld;
      if (S.open && S.open.locker) { ld.rotation.y = -1.6; ld.position.x = -0.33; ld.position.z = 0.6; }
      lockPanel('cryo', 1.62, 1.3, -5.92, 0x8fe9ff);
    },
    lab() {
      const bench = new T.Group(); bench.position.set(-2.4, 0, -2.6); group.add(bench);
      box(3.2, 0.9, 1.0, M.wall2, 0, 0.45, 0, bench); box(3.3, 0.06, 1.1, new T.MeshStandardMaterial({ color: 0x9aa6ae, roughness: 0.3, metalness: 0.3 }), 0, 0.93, 0, bench);
      // microscope
      const ms = new T.Group(); ms.position.set(-0.7, 0.96, 0); bench.add(ms);
      box(0.3, 0.05, 0.35, M.dark, 0, 0.02, 0, ms); box(0.07, 0.45, 0.07, M.metal, 0, 0.25, -0.1, ms);
      const tube = new T.Mesh(new T.CylinderGeometry(0.045, 0.05, 0.3, 16), M.metal); tube.position.set(0, 0.42, 0); tube.rotation.x = 0.5; ms.add(tube);
      hotify(ms, 'ev:microscope');
      const mscr = screen('microscope', 0.55, 0.42, 0.3, 1.32, -0.2, 0.4, { hot: 'ev:microscope', art: K.ev.microscope.art, fps: 10, light: 0x9dff9d });
      bench.add(mscr);
      for (let i = 0; i < 6; i++) { const f = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.22, 12), new T.MeshPhysicalMaterial({ color: [0x9dff9d, 0x7fe7ff, 0xffb36b][i % 3], transparent: true, opacity: 0.6, roughness: 0.1 })); f.position.set(0.6 + i * 0.12, 1.07, 0.2); bench.add(f); }
      screen('biosensor', 1.4, 0.85, -3, 1.9, -5.96, 0, { hot: 'ev:biosensor', art: K.ev.biosensor.art, fps: 2, light: 0xff4466, k: 1.3 });
      screen('calib', 0.42, 0.28, -1.85, 1.75, -5.96, 0, { hot: 'ev:calib', art: K.ev.calib.art, uvKey: 'calib', glow: false, k: 0.9, res: 256 });
      // freezer on the right wall
      const fz = new T.Group(); fz.position.set(4.5, 0, -2.8); group.add(fz);
      box(0.9, 2.2, 1.4, new T.MeshStandardMaterial({ color: 0x8e9aa3, roughness: 0.35, metalness: 0.6 }), 0, 1.1, 0, fz);
      box(0.02, 1.9, 0.04, M.metal, -0.46, 1.1, 0.55, fz);
      hotify(fz, 'ev:freezer');
      screen('freezer', 0.8, 0.5, 4.04, 1.6, -2.8, -Math.PI / 2, { hot: 'ev:freezer', art: K.ev.freezer.art, light: 0x9dff9d });
      lockPanel('lab', 1.62, 1.3, -5.92, 0x9dff9d);
    },
    hold() {
      crate(2.5, 0, -2.0, 1.1, 0.3); crate(3.4, 0, -3.6, 0.9, -0.2); crate(3.4, 0.9, -3.6, 0.7, 0.4); crate(2.0, 0, 0.2, 0.8, 0.1); crate(-2.0, 0, 0.6, 0.9, -0.4);
      // pipe C-4 along the left wall, the shoved crate against it
      const pipeM = new T.MeshStandardMaterial({ color: 0xb7c3ca, roughness: 0.25, metalness: 0.9 });
      const pipe = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 7.8, 20), pipeM); pipe.rotation.x = Math.PI / 2; pipe.position.set(-4.7, 1.0, -2); group.add(pipe);
      for (let z = -5.5; z < 2; z += 1.2) box(0.2, 0.3, 0.06, M.trim, -4.82, 1.0, z);
      decal((g, w, h) => { g.fillStyle = '#ffcf33'; g.fillRect(0, 0, w, h); K.txt(g, 'C-4', w / 2, h / 2, h * 0.6, '#111', K.F.m, 'center', 700); }, 0.3, 0.14, -4.58, 1.0, -4.6, Math.PI / 2, { k: 0.9 });
      const shoved = crate(-4.15, 0, -2.6, 1.0, 0.15); hotify(shoved, 'ev:crack');
      const crackHit = new T.Mesh(new T.SphereGeometry(0.35, 12, 8), new T.MeshBasicMaterial({ visible: false })); crackHit.position.set(-4.65, 1.05, -2.6); crackHit.userData.hot = 'ev:crack'; group.add(crackHit); hots.push(crackHit);
      // frost spray particles
      const n = 160, pos = new Float32Array(n * 3), seeds = []; for (let i = 0; i < n; i++) seeds.push([Math.random(), Math.random(), Math.random()]);
      const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pos, 3));
      const spray = new T.Points(pg, new T.PointsMaterial({ size: 0.03, color: new T.Color(0xdff6ff).multiplyScalar(1.5), transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false })); group.add(spray);
      anims.push(t => { for (let i = 0; i < n; i++) { const s = seeds[i], k = (t * 0.6 + s[0]) % 1; pos[i * 3] = -4.6 + k * 0.9 * s[1]; pos[i * 3 + 1] = 1.08 + k * 0.5 - k * k * 0.9; pos[i * 3 + 2] = -2.6 + (s[2] - 0.5) * k * 0.8; } pg.attributes.position.needsUpdate = true; });
      // canister rack on the right
      const rack = new T.Group(); rack.position.set(4.4, 0, -0.6); group.add(rack);
      box(0.8, 0.06, 1.0, M.metal, 0, 0.8, 0, rack); box(0.06, 0.8, 0.06, M.metal, -0.35, 0.4, -0.45, rack); box(0.06, 0.8, 0.06, M.metal, -0.35, 0.4, 0.45, rack); box(0.06, 0.8, 0.06, M.metal, 0.35, 0.4, -0.45, rack); box(0.06, 0.8, 0.06, M.metal, 0.35, 0.4, 0.45, rack);
      const can = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 0.6, 24), new T.MeshStandardMaterial({ color: 0xdfe7ec, roughness: 0.25, metalness: 0.85 })); can.position.set(0, 1.13, 0); rack.add(can);
      const band = new T.Mesh(new T.CylinderGeometry(0.165, 0.165, 0.06, 24), new T.MeshBasicMaterial({ color: new T.Color(0x2bdc6b).multiplyScalar(1.8), toneMapped: false })); band.position.set(0, 1.13, 0); rack.add(band);
      hotify(rack, 'ev:canister');
      // wrench on the floor
      const wr = new T.Group(); wr.position.set(-3.2, 0.02, -1.3); wr.rotation.y = 0.9; group.add(wr);
      box(0.5, 0.03, 0.06, M.metal, 0, 0, 0, wr); box(0.18, 0.04, 0.07, M.orange, -0.18, 0, 0, wr); const head = new T.Mesh(new T.TorusGeometry(0.06, 0.025, 8, 16, 5), M.metal); head.rotation.x = Math.PI / 2; head.position.set(0.28, 0, 0); wr.add(head);
      const wrHit = new T.Mesh(new T.BoxGeometry(0.7, 0.2, 0.4), new T.MeshBasicMaterial({ visible: false })); wr.add(wrHit); hotify(wr, 'ev:wrench');
      screen('coolmap', 1.6, 0.95, -3, 1.9, -5.96, 0, { hot: 'ev:coolmap', art: K.ev.coolmap.art, light: 0xffb36b });
      lockPanel('hold', 1.62, 1.3, -5.92, 0xffb36b);
    },
    eng() {
      // engine core column
      const core = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 3.4, 32, 1, true), new T.MeshBasicMaterial({ color: new T.Color(0xff6b3a).multiplyScalar(0.8), toneMapped: false, transparent: true, opacity: 0.35 })); core.position.set(3.4, 1.7, -4.6); group.add(core);
      const inner = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 3.4, 16), new T.MeshBasicMaterial({ color: new T.Color(0xffa03a).multiplyScalar(2.2), toneMapped: false })); inner.position.copy(core.position); group.add(inner);
      for (let i = 0; i < 5; i++) { const r = new T.Mesh(new T.TorusGeometry(0.47, 0.045, 8, 32), M.metal); r.rotation.x = Math.PI / 2; r.position.set(3.4, 0.4 + i * 0.65, -4.6); group.add(r); }
      const cl = new T.PointLight(0xff8a3a, 1.2, 6, 2); cl.position.set(3.4, 1.7, -3.8); group.add(cl);
      anims.push(t => { inner.material.color.setRGB(2.2, 1.4 + Math.sin(t * 3) * 0.2, 0.5); cl.intensity = 1.1 + Math.sin(t * 3) * 0.2; });
      screen('engines', 1.4, 0.85, -3, 1.9, -5.96, 0, { hot: 'ev:engines', art: K.ev.engines.art, light: 0x6dffb0 });
      // workbench + tablet
      const wbn = new T.Group(); wbn.position.set(4.2, 0, -0.6); group.add(wbn);
      box(1.0, 0.9, 2.0, M.wall2, 0, 0.45, 0, wbn); box(1.1, 0.05, 2.1, M.metal, 0, 0.92, 0, wbn);
      const tab = screen('unsent', 0.5, 0.32, 3.95, 0.96, -0.4, -Math.PI / 2, { hot: 'ev:unsent', art: K.ev.unsent.art, light: 0xffb36b });
      tab.rotation.x = 0; tab.rotateX(-1.2);
      screen('wipe', 1.4, 0.9, 4.96, 2.1, -3.2, -Math.PI / 2, { hot: 'ev:wipe', art: K.ev.wipe.art, light: 0xff4466 });
      // CCTV terminal
      console_(-4.2, -0.6, Math.PI / 2, 1.8);
      screen('cctv', 1.2, 0.75, -4.6, 1.55, -0.6, Math.PI / 2, { hot: 'ev:cctv', draw: (g, w, h, t) => K.drawCCTV(g, w, h, (t * 0.06) % 1, 'real'), fps: 8, light: 0xbfffbf });
      // core cabinet (rings lock) on the left wall
      const cab = new T.Group(); cab.position.set(-4.5, 0, -4.0); cab.rotation.y = Math.PI / 2; group.add(cab);
      box(1.6, 2.4, 0.8, M.dark, 0, 1.2, 0, cab);
      const dm = new T.MeshStandardMaterial({ map: tex(panelTex('#2f363e', '#101317', 21), [0.5, 1]), roughness: 0.4, metalness: 0.8 });
      const cdl = box(0.78, 2.3, 0.05, dm, -0.39, 1.2, 0.42, cab), cdr = box(0.78, 2.3, 0.05, dm, 0.39, 1.2, 0.42, cab);
      const lg = decal((g, w, h) => drawLogo(g, w, h, true), 0.6, 0.6, 0, 1.5, 0.46, 0, { k: 1.2 }); cab.add(lg);
      hotify(cab, 'lock:cabinet'); S.cab = { cdl, cdr, logo: lg };
      // cores visible when open
      const coreA = box(0.5, 1.6, 0.4, new T.MeshBasicMaterial({ color: new T.Color(0x7fe7ff).multiplyScalar(0.6), toneMapped: false }), -0.38, 1.2, 0.05, cab);
      const coreB = box(0.5, 1.6, 0.4, new T.MeshBasicMaterial({ color: new T.Color(0xff4466).multiplyScalar(1.6), toneMapped: false }), 0.38, 1.2, 0.05, cab);
      coreA.visible = coreB.visible = false; S.cab.cores = [coreA, coreB];
      if (S.open && S.open.cabinet) openCabinet(true);
    }
  };

  function openCabinet(instant) {
    if (!S.cab) return;
    S.cab.cores.forEach(c => { c.visible = true; c.userData.hot = 'ev:beta'; hots.push(c); });
    const { cdl, cdr } = S.cab; if (S.cab.logo) S.cab.logo.visible = false;
    if (instant) { cdl.position.x = -1.1; cdr.position.x = 1.1; return; }
    const t0 = performance.now(); anims.push(() => { const k = Math.min(1, (performance.now() - t0) / 1400); cdl.position.x = -0.39 - k * 0.72; cdr.position.x = 0.39 + k * 0.72; });
  }
  function openLocker() {
    const ld = S.lockerDoor; if (!ld) return; const t0 = performance.now();
    anims.push(() => { const k = Math.min(1, (performance.now() - t0) / 900); ld.rotation.y = -1.6 * k; ld.position.x = -0.33 * k; ld.position.z = 0.27 + 0.33 * k; });
  }

  // ---------- drawn decals ----------
  function drawLogo(g, w, h, faint) {
    const cx = w / 2, cy = h / 2, rs = [w * 0.44, w * 0.32, w * 0.2];
    g.lineCap = 'round';
    rs.forEach((r, i) => { const gap = K.LOGO[i] * Math.PI / 4 - Math.PI / 2; g.strokeStyle = faint ? 'rgba(127,231,255,.55)' : '#7fe7ff'; g.lineWidth = w * 0.05;
      g.beginPath(); g.arc(cx, cy, r, gap + 0.45, gap + Math.PI * 2 - 0.45); g.stroke(); });
    g.fillStyle = faint ? 'rgba(127,231,255,.7)' : '#7fe7ff'; g.beginPath(); g.arc(cx, cy, w * 0.06, 0, 7); g.fill();
    if (!faint) K.txt(g, 'ARIA', cx, h * 0.97, h * 0.06, '#7fe7ff', K.F.h, 'center', 700);
  }
  function drawPattern(g, w, h) {
    const pts = i => [w * (0.2 + ((i - 1) % 3) * 0.3), h * (0.2 + Math.floor((i - 1) / 3) * 0.3)];
    g.strokeStyle = '#c86bff'; g.lineWidth = w * 0.035; g.lineCap = g.lineJoin = 'round'; g.shadowColor = '#c86bff'; g.shadowBlur = 20;
    g.beginPath(); K.PATTERN.forEach((p, i) => { const [x, y] = pts(p); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
    g.fillStyle = '#e0a8ff'; for (let i = 1; i <= 9; i++) { const [x, y] = pts(i); g.beginPath(); g.arc(x, y, w * 0.03, 0, 7); g.fill(); }
    const [sx, sy] = pts(K.PATTERN[0]); g.beginPath(); g.arc(sx, sy, w * 0.07, 0, 7); g.lineWidth = w * 0.02; g.stroke();
  }
  function spaceCanvas() {
    const c = canvas(2048, 720), g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, 720); bg.addColorStop(0, '#02040a'); bg.addColorStop(1, '#060c18'); g.fillStyle = bg; g.fillRect(0, 0, 2048, 720);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.9})`; const s = Math.random() < 0.05 ? 2.5 : 1.2; g.fillRect(Math.random() * 2048, Math.random() * 720, s, s); }
    const r = g.createRadialGradient(1500, 820, 100, 1500, 820, 620); r.addColorStop(0, '#d9c7a8'); r.addColorStop(0.55, '#b49372'); r.addColorStop(0.75, '#7a5a40'); r.addColorStop(1, 'rgba(60,40,30,0)');
    g.fillStyle = r; g.beginPath(); g.arc(1500, 820, 560, 0, 7); g.fill();
    g.strokeStyle = 'rgba(120,70,50,.35)'; g.lineWidth = 3; for (let i = 0; i < 30; i++) { g.beginPath(); g.moveTo(1100 + Math.random() * 800, 300 + Math.random() * 420); g.lineTo(1100 + Math.random() * 800, 300 + Math.random() * 420); g.stroke(); }
    return c;
  }

  const GRADE = {
    uniforms: { tDiffuse: { value: null }, time: { value: 0 }, res: { value: new T.Vector2(1, 1) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float time; uniform vec2 res; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec2 d=vUv-.5; float r=dot(d,d);
        vec2 o=d*r*0.012; vec3 c; c.r=texture2D(tDiffuse,vUv+o).r; c.g=texture2D(tDiffuse,vUv).g; c.b=texture2D(tDiffuse,vUv-o).b;
        c=pow(max(c,0.),vec3(1./2.2));
        float l=dot(c,vec3(.299,.587,.114)); c=mix(c, c*vec3(.86,1.,1.08), smoothstep(.5,0.,l)*.6); c=mix(c, c*vec3(1.06,1.,.92), smoothstep(.45,1.,l)*.4);
        c=(c-.5)*1.08+.5; c*=1.-smoothstep(.18,.75,r*1.6)*.75;
        c+= (h(vUv*res+fract(time)*91.)-.5)*.028; gl_FragColor=vec4(c,1.); }`
  };
  function envCanvas() {
    const c = canvas(1024, 512), g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#2a3440'); gr.addColorStop(0.5, '#0d1116'); gr.addColorStop(1, '#050608'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
    g.fillStyle = '#e8f4ff'; for (let x = 40; x < 1024; x += 170) g.fillRect(x, 60, 90, 16);
    g.fillStyle = '#ff3344'; g.fillRect(500, 200, 30, 10); g.fillStyle = '#7fe7ff'; g.fillRect(0, 300, 1024, 4);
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
    group = new T.Group(); scene.add(group); mats(def.tint);
    scene.fog = new T.FogExp2(0x05070a, 0.035);
    shell(Object.assign({}, def, { locked: !(S.unlocked && S.unlocked[K.doorOf[id]]) && id !== 'eng' }));
    B[id]();
    placeMarkers(); shadowize();
    if (id === 'eng') { doorParts.dl.position.x = -0.55; doorParts.dr.position.x = 0.55; }
    if (S.unlocked && S.unlocked[K.doorOf[id]]) setDoor(true, true);
    yaw = tYaw = 0; pitch = tPitch = -0.05; fov = tFov = 60;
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
    canvasEl.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, yaw: tYaw, pitch: tPitch, moved: 0 }; canvasEl.setPointerCapture(e.pointerId); });
    canvasEl.addEventListener('pointermove', e => {
      const r = canvasEl.getBoundingClientRect();
      mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved = Math.max(drag.moved, Math.abs(dx) + Math.abs(dy));
        tYaw = Math.max(-1.45, Math.min(1.45, drag.yaw + dx * 0.004 * (fov / 60))); tPitch = Math.max(-0.6, Math.min(0.45, drag.pitch + dy * 0.003 * (fov / 60))); }
      const p = pick(e.clientX, e.clientY); hover = p ? p.id : null; canvasEl.style.cursor = drag && drag.moved > 4 ? 'grabbing' : hover ? 'zoom-in' : 'grab';
      cb.hover && cb.hover(hover, e.clientX, e.clientY);
    });
    canvasEl.addEventListener('pointerup', e => { const d = drag; drag = null; if (d && d.moved < 6) { const p = pick(e.clientX, e.clientY); if (p && cb.pick) cb.pick(p.id); } });
    canvasEl.addEventListener('pointerleave', () => { hover = null; cb.hover && cb.hover(null); });
    canvasEl.addEventListener('wheel', e => { e.preventDefault(); tFov = Math.max(28, Math.min(70, tFov + e.deltaY * 0.03)); }, { passive: false });
    addEventListener('keydown', e => {
      if (!running || /INPUT|TEXTAREA|SELECT/.test(document.activeElement && document.activeElement.tagName)) return;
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
    camera.position.set(Math.sin(t * 0.4) * 0.01, 1.6 + Math.sin(t * 0.7) * 0.008, 1.2);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    if (doorParts) { doorParts.open += (doorParts.target - doorParts.open) * Math.min(1, dt * 3); doorParts.dl.position.x = -0.55 - doorParts.open * 1.05; doorParts.dr.position.x = 0.55 + doorParts.open * 1.05; }
    anims.forEach(f => f(t, dt));
    markers.forEach((m, i) => { const k = m.pop ? Math.min(1, (performance.now() - m.pop) / 500) : 1; m.sp.position.y = m.base + (m.done ? 0 : Math.sin(t * 2 + i) * 0.03); m.sp.scale.setScalar((m.done ? 0.18 : 0.26) * (m.pop && k < 1 ? 1 + Math.sin(k * Math.PI) * 0.8 : 1)); });
    if (outline && hover !== lastHover) { lastHover = hover; const sel = [];
      if (hover) { const pref = hover === 'door' ? null : hover; if (pref) hots.forEach(o => { if (o.userData.hot === pref && o.isMesh && o.material && o.material.visible !== false) sel.push(o); }); if (hover === 'door' && doorParts) sel.push(doorParts.dl, doorParts.dr); }
      outline.selectedObjects = sel; }
    if (grade) { grade.uniforms.time.value = t; grade.uniforms.res.value.set(W, H); }
    screens.forEach(sc => { if (sc.fps && (t - sc.last) > 1 / sc.fps) { sc.last = t; redraw(sc, t); } });
    // pod 5 light sequence
    if (room === 'cryo' && S.podLights) {
      const seq = K.PODSEQ, step = Math.floor(t / 0.7) % (seq.length + 3), on = (t % 0.7) < 0.45;
      const l = S.podLights.vasquez; if (l) l.material.color.set(step < seq.length && on ? seq[step] : '#111').multiplyScalar(step < seq.length && on ? 2.5 : 1);
    }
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

  return {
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
          if (T.OutlinePass) { outline = new T.OutlinePass(new T.Vector2(512, 512), scene, camera); Object.assign(outline, { edgeStrength: 4, edgeGlow: 0.6, edgeThickness: 1.6, pulsePeriod: 2.2 }); outline.visibleEdgeColor.set(0x9ff0ff); outline.hiddenEdgeColor.set(0x16323a); composer.addPass(outline); }
          bloom = new T.UnrealBloomPass(new T.Vector2(512, 512), 0.6, 0.5, 0.8); composer.addPass(bloom);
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
