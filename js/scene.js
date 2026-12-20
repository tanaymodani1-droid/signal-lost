// 3D world: rescue station (gate, corridor, bridge window), deep space, Jupiter, Europa and the Kestrel.
// Scroll progress p (0..1) drives one camera flight through all of it.
// Rendering: HDR scene -> bloom -> cinematic grade (ACES, chromatic aberration, vignette, grain).
window.Scene = (() => {
  const T = THREE;
  let renderer, scene, camera, clock, composer = null, bloom = null, grade = null, W = 1, H = 1;
  let target = 0, cur = 0, vel = 0, mode = 'login';
  let punchT = -1, endType = null, quality = 1, tween = null, maxAniso = 8;
  const U = { time: { value: 0 } };
  const SUN = new T.Vector3(1, 0.25, 0.55).normalize();
  const KPOS = new T.Vector3(95, 32, -622);
  const EUROPA = new T.Vector3(120, 20, -700);
  const JUP = new T.Vector3(-260, -90, -1700);
  const parts = { anim: [] };

  // ---------- helpers ----------
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const rnd = (a, b) => a + Math.random() * (b - a);
  function tex(c, repeat, srgb = true) {
    const tx = new T.CanvasTexture(c);
    if (srgb) tx.encoding = T.sRGBEncoding;
    if (repeat) { tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(repeat[0], repeat[1]); }
    tx.anisotropy = maxAniso;
    return tx;
  }
  function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
  function glowTex(col = '255,255,255', hard = 0.25) {
    return tex(canvas(128, 128, (g, w) => {
      const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      r.addColorStop(0, `rgba(${col},1)`); r.addColorStop(hard, `rgba(${col},.4)`); r.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = r; g.fillRect(0, 0, w, w);
    }));
  }
  function sprite(t, size, color, opacity = 1, hdr = 1) {
    const m = new T.SpriteMaterial({ map: t, color: new T.Color(color).multiplyScalar(hdr), transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false });
    const s = new T.Sprite(m); s.scale.set(size, size, 1); return s;
  }
  const glow = (hex, k) => new T.MeshBasicMaterial({ color: new T.Color(hex).multiplyScalar(k), toneMapped: false });

  // Panel set: albedo, emissive, normal and roughness maps from one procedural height field.
  function panels(rep, o = {}) {
    const S = o.size || 1024, base = o.base || [28, 34, 44], lights = [];
    const hgt = canvas(S, S, (g) => {
      g.fillStyle = '#808080'; g.fillRect(0, 0, S, S);
      const cell = (o.cell || 64) * S / 512;
      for (let y = 0; y < S; y += cell) for (let x = 0; x < S; x += cell * 2) {
        const ox = (y / cell) % 2 ? cell : 0, w = cell * 2, h = cell;
        g.fillStyle = `rgb(${120 + Math.random() * 40|0},${120 + Math.random() * 40|0},${120 + Math.random() * 40|0})`;
        g.fillRect(x + ox + 2, y + 2, w - 4, h - 4);
        g.fillStyle = '#202020'; g.fillRect(x + ox, y, w, 2); g.fillRect(x + ox, y, 2, h);
        if (Math.random() < 0.35) { g.fillStyle = '#d0d0d0'; g.fillRect(x + ox + 10, y + 10, w - 20, 6); }
        if (Math.random() < 0.25) { g.fillStyle = '#505050'; g.fillRect(x + ox + rnd(10, 60), y + rnd(20, 40), rnd(20, 50), rnd(6, 14)); }
        if (Math.random() < 0.3) for (let k = 0; k < 4; k++) { g.fillStyle = '#e0e0e0'; g.beginPath(); g.arc(x + ox + 6 + (k % 2) * (w - 12), y + 6 + (k > 1) * (h - 12), 2, 0, 7); g.fill(); }
        if (Math.random() < (o.lights ?? 0.16)) lights.push([x + ox + rnd(12, w - 30), y + rnd(12, h - 12), Math.random() < 0.75]);
      }
    });
    const hd = hgt.getContext('2d').getImageData(0, 0, S, S).data;
    const H = (x, y) => hd[(((y + S) % S) * S + ((x + S) % S)) * 4] / 255;
    const nrm = canvas(S, S, (g) => {
      const im = g.createImageData(S, S);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const dx = (H(x - 1, y) - H(x + 1, y)) * 3, dy = (H(x, y - 1) - H(x, y + 1)) * 3, l = Math.hypot(dx, dy, 1), i = (y * S + x) * 4;
        im.data[i] = (dx / l * 0.5 + 0.5) * 255; im.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; im.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; im.data[i + 3] = 255;
      }
      g.putImageData(im, 0, 0);
    });
    const alb = canvas(S, S, (g) => {
      const im = g.createImageData(S, S);
      for (let i = 0; i < S * S; i++) {
        const h = hd[i * 4] / 255, n = (Math.random() - 0.5) * 6, k = 0.75 + h * 0.5;
        im.data[i * 4] = base[0] * k + n; im.data[i * 4 + 1] = base[1] * k + n; im.data[i * 4 + 2] = base[2] * k + n; im.data[i * 4 + 3] = 255;
      }
      g.putImageData(im, 0, 0);
      if (o.decal) { g.fillStyle = 'rgba(227,179,43,.85)'; for (let k = 0; k < 6; k++) g.fillRect(rnd(0, S), rnd(0, S), rnd(20, 50), 5); }
      g.fillStyle = 'rgba(0,0,0,.18)'; for (let k = 0; k < 30; k++) g.fillRect(rnd(0, S), rnd(0, S), rnd(1, 3), rnd(10, 60));
    });
    const rough = canvas(S, S, (g) => {
      g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, S, S);
      for (let k = 0; k < 400; k++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? 255 : 40},0,0,.06)`; g.fillRect(rnd(0, S), rnd(0, S), rnd(10, 80), rnd(10, 80)); }
    });
    const emi = canvas(S, S, (g) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
      lights.forEach(([x, y, c]) => { g.fillStyle = c ? '#8ff0ff' : '#ffb070'; g.fillRect(x, y, 18 * S / 512, 4 * S / 512); });
      if (o.strip) { g.fillStyle = o.strip; g.fillRect(0, S / 2 - 3 * S / 512, S, 6 * S / 512); }
    });
    return { map: tex(alb, rep), emissiveMap: tex(emi, rep), normalMap: tex(nrm, rep, false), roughnessMap: tex(rough, rep, false) };
  }
  function metal(rep, o = {}) {
    const p = panels(rep, o);
    return new T.MeshStandardMaterial({ ...p, emissive: new T.Color(0xffffff).multiplyScalar(o.emi ?? 2.2), normalScale: new T.Vector2(0.8, 0.8),
      metalness: o.metal ?? 0.75, roughness: 1, envMapIntensity: o.env ?? 1.1, side: o.side || T.FrontSide });
  }

  // GLSL noise
  const NOISE = `
  float hash(vec3 p){p=fract(p*0.3183099+.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float noise(vec3 x){vec3 i=floor(x);vec3 f=fract(x);f=f*f*(3.0-2.0*f);
    return mix(mix(mix(hash(i+vec3(0,0,0)),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float fbm(vec3 p){float v=0.0;float a=0.5;for(int i=0;i<6;i++){v+=a*noise(p);p*=2.03;a*=0.5;}return v;}`;
  const SKYFRAG = NOISE + `varying vec3 vDir;uniform float time;
    void main(){vec3 d=normalize(vDir);float n=fbm(d*2.2+vec3(0.,0.,time*0.003));float m=fbm(d*4.5+n*1.6);
      vec3 c=vec3(0.004,0.007,0.018);
      c+=vec3(0.02,0.11,0.16)*pow(m,3.0)*1.8;
      c+=vec3(0.26,0.11,0.04)*pow(fbm(d*3.0-4.0),4.0)*1.6;
      float band=exp(-pow(d.y*2.6+n*0.9,2.0));c+=vec3(0.06,0.08,0.12)*band*m*1.3;
      c=pow(c,vec3(2.2))*3.0;
      c+=vec3(0.9,0.85,0.75)*pow(max(dot(d,normalize(vec3(1.0,0.25,0.55))),0.0),400.0)*20.0;
      gl_FragColor=vec4(c,1.0);}`;

  // ---------- post-processing ----------
  const GradeShader = {
    uniforms: { tDiffuse: { value: null }, time: { value: 0 }, exposure: { value: 1.15 }, ca: { value: 0.0 }, vig: { value: 0.8 }, warp: { value: 0 }, px: { value: new T.Vector2(1 / 1920, 1 / 1080) } },
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader: `uniform sampler2D tDiffuse;uniform float time,exposure,ca,vig,warp;uniform vec2 px;varying vec2 vUv;
      vec3 aces(vec3 x){const float a=2.51,b=0.03,c=2.43,d=0.59,e=0.14;return clamp((x*(a*x+b))/(x*(c*x+d)+e),0.0,1.0);}
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec2 uv=vUv;vec2 dc=uv-0.5;float r=length(dc);
        uv-=dc*warp*0.06*r;
        float k=(ca+warp*0.006)*r*2.0;
        vec3 col;col.r=texture2D(tDiffuse,uv+dc*k).r;col.g=texture2D(tDiffuse,uv).g;col.b=texture2D(tDiffuse,uv-dc*k).b;
        vec3 bl=(texture2D(tDiffuse,uv+vec2(px.x,0.0)).rgb+texture2D(tDiffuse,uv-vec2(px.x,0.0)).rgb+texture2D(tDiffuse,uv+vec2(0.0,px.y)).rgb+texture2D(tDiffuse,uv-vec2(0.0,px.y)).rgb)*0.25;
        col=max(col+(col-bl)*0.35,0.0);
        col=aces(col*exposure);
        col=pow(col,vec3(1.0/2.2));
        col=mix(col,col*vec3(0.95,1.0,1.06),0.5);
        col*=mix(1.0,smoothstep(0.95,0.25,r),0.55*vig);
        col+=(h(vUv/px+fract(time))-0.5)*0.01;
        gl_FragColor=vec4(col,1.0);}`
  };
  function setupPost() {
    if (!T.EffectComposer || !T.UnrealBloomPass || !T.ShaderPass) return;
    const opts = { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter };
    const rt = renderer.capabilities.isWebGL2 && T.WebGLMultisampleRenderTarget ? Object.assign(new T.WebGLMultisampleRenderTarget(W, H, opts), { samples: 4 }) : new T.WebGLRenderTarget(W, H, opts);
    composer = new T.EffectComposer(renderer, rt);
    composer.addPass(new T.RenderPass(scene, camera));
    bloom = new T.UnrealBloomPass(new T.Vector2(W / 2, H / 2), 0.75, 0.5, 1.0);
    composer.addPass(bloom);
    grade = new T.ShaderPass(GradeShader);
    composer.addPass(grade);
    renderer.toneMapping = T.NoToneMapping;
  }

  // ---------- builders ----------
  function buildSpace() {
    const sky = new T.Mesh(new T.SphereGeometry(4200, 64, 40), new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, uniforms: U,
      vertexShader: `varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragmentShader: SKYFRAG
    }));
    scene.add(sky);
    // environment for reflections
    const envScene = new T.Scene();
    if (false) envScene.add(new T.Mesh(new T.SphereGeometry(40, 32, 16), new T.ShaderMaterial({ side: T.BackSide, uniforms: { time: { value: 0 } },
      vertexShader: `varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`, fragmentShader: SKYFRAG })));
    const pl = (c, x, y, z, s) => { const m = new T.Mesh(new T.PlaneGeometry(s, s), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(2), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); envScene.add(m); };
    pl(0xffe2c0, 28, 8, 16, 16); pl(0x6fd8ff, -26, 10, -14, 12); pl(0xff9a5a, -8, -28, 10, 12); pl(0x34465f, 0, 30, 0, 30); pl(0x1a2333, 0, -30, 0, 40);
    const pm = new T.PMREMGenerator(renderer);
    const eq = tex(canvas(512, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#26324a'); gr.addColorStop(0.5, '#0c1220'); gr.addColorStop(1, '#05070c');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const blob = (x, y, r, c) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
      blob(90, 100, 60, 'rgba(255,236,210,1)'); blob(330, 90, 70, 'rgba(90,200,255,.55)'); blob(210, 200, 60, 'rgba(255,150,80,.45)'); blob(450, 140, 50, 'rgba(200,170,130,.4)');
    }));
    eq.mapping = T.EquirectangularReflectionMapping;
    try { scene.environment = pm.fromEquirectangular(eq).texture; } catch (e) { }

    // stars
    const N = 14000, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), sz = new Float32Array(N), ph = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      let v = new T.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize();
      if (i < N * 0.4) { v.y *= 0.18; v.normalize(); }
      v.multiplyScalar(rnd(1500, 3800));
      pos.set([v.x, v.y, v.z], i * 3);
      const k = Math.random(); const c = k < 0.12 ? [1, 0.78, 0.55] : k < 0.35 ? [0.65, 0.82, 1] : [1, 1, 1];
      col.set(c, i * 3); sz[i] = Math.pow(Math.random(), 8) * 7 + 0.8; ph[i] = Math.random() * 6.28;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3));
    g.setAttribute('size', new T.BufferAttribute(sz, 1)); g.setAttribute('phase', new T.BufferAttribute(ph, 1));
    const pr = Math.min(window.devicePixelRatio || 1, 2).toFixed(1);
    scene.add(new T.Points(g, new T.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexColors: true,
      vertexShader: `attribute float size;attribute float phase;varying vec3 vC;varying float vA;uniform float time;
        void main(){vC=color*(1.0+size*0.35);vA=0.65+0.35*sin(time*1.7+phase);gl_PointSize=size*${pr};gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragmentShader: `varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-0.5);float a=smoothstep(0.5,0.0,d);a=a*a;gl_FragColor=vec4(vC*vA,a);}`
    })));

    // warp streaks (camera-attached)
    const S = 600, sp = new Float32Array(S * 6), sc = new Float32Array(S * 6);
    for (let i = 0; i < S; i++) { const c = Math.random() < 0.3 ? [1.6, 1.1, 0.7] : [0.8, 1.6, 2.2]; sc.set([...c, 0, 0, 0], i * 6); }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3)); sg.setAttribute('color', new T.BufferAttribute(sc, 3));
    const streaks = new T.LineSegments(sg, new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }));
    streaks.userData.seed = Array.from({ length: S }, () => [rnd(-1, 1), rnd(-1, 1), rnd(-60, -2)]);
    streaks.frustumCulled = false;
    camera.add(streaks); parts.streaks = streaks;

    // sun + lens flare ghosts
    const sun = sprite(glowTex('255,240,220', 0.12), 700, 0xffffff, 1, 3); sun.position.copy(SUN).multiplyScalar(3500); scene.add(sun);
    const ring = tex(canvas(256, 256, (g) => { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; g.beginPath(); g.arc(128, 128, 110, 0, 7); g.stroke(); const r = g.createRadialGradient(128, 128, 60, 128, 128, 110); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(1, 'rgba(255,255,255,.15)'); g.fillStyle = r; g.fill(); }));
    const hex = tex(canvas(128, 128, (g) => { g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(64 + 56 * Math.cos(i * 1.047), 64 + 56 * Math.sin(i * 1.047)); g.fill(); }));
    parts.flares = [[ring, 0.25, 0.5, 0x9fdcff], [hex, 0.45, 0.12, 0xffc890], [hex, 0.7, 0.08, 0x9fffd8], [ring, 1.1, 0.3, 0xff9a6a], [hex, 1.4, 0.18, 0x8fb8ff]].map(([t, d, s, c]) => {
      const m = new T.SpriteMaterial({ map: t, color: c, transparent: true, blending: T.AdditiveBlending, depthTest: false, depthWrite: false, opacity: 0 });
      const sp2 = new T.Sprite(m); sp2.userData = { d, s }; sp2.renderOrder = 999; camera.add(sp2); return sp2;
    });
    parts.sunPos = sun.position.clone();
  }

  function buildPlanets() {
    const jm = new T.ShaderMaterial({
      uniforms: { time: U.time, sun: { value: SUN } },
      vertexShader: `varying vec3 vN;varying vec3 vP;varying vec3 vV;void main(){vN=normalize(mat3(modelMatrix)*normal);vP=position;vec4 w=modelMatrix*vec4(position,1.0);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: NOISE + `varying vec3 vN;varying vec3 vP;varying vec3 vV;uniform vec3 sun;uniform float time;
        void main(){vec3 p=normalize(vP);float lat=p.y;
          vec3 q=vec3(p.x*2.5,lat*14.0,p.z*2.5);
          float w1=fbm(q+vec3(time*0.008,0.,0.));float w2=fbm(q*2.0+w1*2.5);
          float b=sin(lat*24.0+w2*3.6)*0.5+0.5;float b2=sin(lat*57.0+w1*6.0)*0.5+0.5;float b3=sin(lat*120.0+w2*8.0)*0.5+0.5;
          vec3 c1=vec3(0.95,0.88,0.76),c2=vec3(0.76,0.53,0.33),c3=vec3(0.52,0.31,0.19),c4=vec3(0.99,0.95,0.88);
          vec3 c=mix(c1,c2,smoothstep(0.2,0.8,b));c=mix(c,c3,b2*0.38);c=mix(c,c4,smoothstep(0.55,0.95,w2)*0.45);c*=0.92+b3*0.08;
          vec2 spot=vec2(atan(p.z,p.x)-0.8,lat+0.33);float s=length(spot*vec2(1.0,2.2))+w2*0.05;
          c=mix(c,vec3(0.8,0.34,0.2),smoothstep(0.2,0.06,s)*0.9);c=mix(c,vec3(0.96,0.88,0.8),smoothstep(0.06,0.0,s)*0.5);
          c=mix(c,vec3(0.62,0.6,0.62),smoothstep(0.75,0.95,abs(lat))*0.6);
          vec3 n=normalize(vN);float l=dot(n,sun);float lit=smoothstep(-0.12,0.7,l);
          float limb=pow(max(dot(n,vV),0.0),0.35);
          vec3 o=c*lit*limb*1.2+c*0.012;gl_FragColor=vec4(pow(o,vec3(2.2))*1.15,1.0);}`
    });
    const jup = new T.Mesh(new T.SphereGeometry(520, 128, 96), jm);
    jup.position.copy(JUP); jup.rotation.z = 0.05; scene.add(jup); parts.jup = jup;
    const atm = (r, R, color, pow, k) => {
      const m = new T.Mesh(new T.SphereGeometry(R, 96, 64), new T.ShaderMaterial({
        side: T.BackSide, transparent: true, blending: T.AdditiveBlending, depthWrite: false, uniforms: { sun: { value: SUN }, col: { value: new T.Color(color) } },
        vertexShader: `varying vec3 vN;varying vec3 vV;void main(){vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.0);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,
        fragmentShader: `varying vec3 vN;varying vec3 vV;uniform vec3 sun;uniform vec3 col;void main(){float f=pow(1.0-abs(dot(vN,vV)),${pow.toFixed(1)});float l=smoothstep(-0.5,0.6,dot(-vN,sun));gl_FragColor=vec4(col*f*l*${k.toFixed(1)},f*l);}`
      }));
      return m;
    };
    const ja = atm(520, 548, 0xffc08a, 2.5, 2.2); ja.position.copy(JUP); scene.add(ja);

    const em = new T.ShaderMaterial({
      uniforms: { sun: { value: SUN } },
      vertexShader: `varying vec3 vN;varying vec3 vP;varying vec3 vV;void main(){vN=normalize(mat3(modelMatrix)*normal);vP=position;vec4 w=modelMatrix*vec4(position,1.0);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: NOISE + `varying vec3 vN;varying vec3 vP;varying vec3 vV;uniform vec3 sun;
        void main(){vec3 p=normalize(vP);float n=fbm(p*4.0);
          float cr=abs(noise(p*9.0+n*2.0)-0.5);float cr2=abs(noise(p*23.0+n)-0.5);float cr3=abs(noise(p*47.0)-0.5);
          float lines=smoothstep(0.03,0.0,cr)+smoothstep(0.018,0.0,cr2)*0.7+smoothstep(0.012,0.0,cr3)*0.4;
          vec3 ice=mix(vec3(0.84,0.89,0.93),vec3(0.95,0.9,0.82),n);
          vec3 c=mix(ice,vec3(0.56,0.29,0.18),clamp(lines,0.0,1.0)*0.85);
          c=mix(c,vec3(0.68,0.6,0.52),smoothstep(0.55,0.8,fbm(p*2.0+3.0))*0.55);
          vec3 N=normalize(vN);float l=smoothstep(-0.05,0.55,dot(N,sun));
          vec3 H=normalize(sun+vV);float spec=pow(max(dot(N,H),0.0),40.0)*0.35*(1.0-lines);
          vec3 o=c*l*1.15+spec+vec3(0.015,0.02,0.035);gl_FragColor=vec4(pow(o,vec3(2.2))*1.1,1.0);}`
    });
    const eur = new T.Mesh(new T.SphereGeometry(45, 128, 96), em);
    eur.position.copy(EUROPA); scene.add(eur); parts.eur = eur;
    const ea = atm(45, 47.5, 0xaad8ff, 3.0, 1.6); ea.position.copy(EUROPA); scene.add(ea);
  }

  function buildStation() {
    const st = new T.Group(); scene.add(st); parts.station = st;
    const hull = metal([3, 2], { emi: 2.5, base: [44, 50, 60], metal: 0.65 });
    const shell = metal([14, 2], { emi: 2.5, base: [38, 44, 54], metal: 0.65 });
    const dark = new T.MeshStandardMaterial({ color: 0x2a323e, metalness: 0.7, roughness: 0.4, envMapIntensity: 1.3 });
    const chrome = new T.MeshStandardMaterial({ color: 0xb8c4d2, metalness: 1, roughness: 0.18, envMapIntensity: 1.6 });
    const addBox = (w, h, d, x, y, z, m = hull, grp = st) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); grp.add(b); return b; };

    // front wall around a 11 x 10 opening, layered
    addBox(9.5, 24, 2, -10.25, 0, -1); addBox(9.5, 24, 2, 10.25, 0, -1);
    addBox(11, 7, 2, 0, 8.5, -1); addBox(11, 7, 2, 0, -8.5, -1);
    // bevelled gate frame
    [[0, 5.6, 13, 1.2, 1], [0, -5.6, 13, 1.2, 1], [-6.1, 0, 1.2, 12.4, 1], [6.1, 0, 1.2, 12.4, 1]].forEach(([x, y, w, h]) => addBox(w, h, 1.6, x, y, 0.4, dark));
    // light strips around the frame (bloom)
    [[0, 6.3, 12.6, 0.12], [0, -6.3, 12.6, 0.12], [-6.8, 0, 0.12, 12.6], [6.8, 0, 0.12, 12.6]].forEach(([x, y, w, h]) => { const m = addBox(w, h, 0.1, x, y, 1.25, glow(0x7fe7ff, 4)); parts.anim.push(t => m.material.color.setRGB(0.15, 0.7, 1).multiplyScalar(2 + Math.sin(t * 2) * 0.6)); });
    // shell
    addBox(30, 1.2, 130, 0, 12.4, -66, shell); addBox(30, 1.2, 130, 0, -12.4, -66, shell);
    addBox(1.2, 24, 130, -15.4, 0, -66, shell); addBox(1.2, 24, 130, 15.4, 0, -66, shell);
    // ribs along the shell
    for (let z = -6; z > -126; z -= 12) {
      addBox(32.6, 1.6, 1.4, 0, 13.4, z, dark); addBox(32.6, 1.6, 1.4, 0, -13.4, z, dark);
      addBox(1.6, 28, 1.4, -16.4, 0, z, dark); addBox(1.6, 28, 1.4, 16.4, 0, z, dark);
      const l = sprite(glowTex('255,160,100'), 1.2, 0xffa060, 1, 3); l.position.set(-17.3, 12.8, z); st.add(l);
      const r = sprite(glowTex('120,230,255'), 1.2, 0x7fe7ff, 1, 3); r.position.set(17.3, 12.8, z); st.add(r);
    }
    // greebles
    for (let i = 0; i < 40; i++) {
      const s = Math.random() < 0.5 ? -1 : 1;
      addBox(rnd(1, 3), rnd(1, 4), rnd(2, 9), s * rnd(16.5, 18), rnd(-10, 10), rnd(-10, -125), dark);
      addBox(rnd(2, 8), rnd(0.5, 1.8), rnd(2, 12), rnd(-12, 12), 13.6 + rnd(0, 1), rnd(-5, -125), Math.random() < 0.3 ? chrome : dark);
    }
    // pipes
    [-1, 1].forEach(s => { for (let k = 0; k < 3; k++) { const p = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 124, 10), chrome); p.rotation.x = Math.PI / 2; p.position.set(s * (16.9 + k * 0.6), -8 + k * 0.7, -64); st.add(p); } });
    // solar wings
    const solarTex = tex(canvas(512, 256, (g, w, h) => {
      g.fillStyle = '#071330'; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 32) for (let y = 0; y < h; y += 32) { const gr = g.createLinearGradient(x, y, x + 32, y + 32); gr.addColorStop(0, '#13306a'); gr.addColorStop(1, '#0a1a40'); g.fillStyle = gr; g.fillRect(x + 1, y + 1, 30, 30); }
      g.strokeStyle = '#8aa0c8'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2);
    }), [1, 1]);
    const solar = new T.MeshStandardMaterial({ map: solarTex, metalness: 0.9, roughness: 0.25, envMapIntensity: 2, side: T.DoubleSide });
    [-1, 1].forEach(s => {
      const arm = new T.Mesh(new T.CylinderGeometry(0.3, 0.3, 14, 8), chrome); arm.rotation.z = Math.PI / 2; arm.position.set(s * 23, 0, -40); st.add(arm);
      for (let k = 0; k < 3; k++) { const p = new T.Mesh(new T.BoxGeometry(10, 0.15, 7), solar); p.position.set(s * (36 + k * 0) , 0, -28 - k * 12); p.rotation.z = s * 0.15; st.add(p); }
      const truss = new T.Mesh(new T.BoxGeometry(0.4, 0.4, 36), dark); truss.position.set(s * 36, 0, -40); st.add(truss);
    });
    // antenna + dish
    addBox(0.4, 14, 0.4, 8, 20, -20, chrome);
    const dish = new T.Mesh(new T.SphereGeometry(4, 32, 16, 0, Math.PI * 2, 0, 1.1), new T.MeshStandardMaterial({ color: 0xd8e0ea, metalness: 0.8, roughness: 0.25, side: T.DoubleSide, envMapIntensity: 1.5 }));
    dish.position.set(8, 27, -20); dish.rotation.x = -1.2; st.add(dish); parts.dish = dish;
    // name plate
    const plateC = canvas(1024, 200, () => { });
    const plate = new T.Mesh(new T.PlaneGeometry(11, 2.2), new T.MeshBasicMaterial({ transparent: true, map: tex(plateC), color: new T.Color(1.6, 1.8, 2) }));
    plate.position.set(0, 7.6, 1.3); st.add(plate); parts.plate = plate; parts.plateC = plateC;
    // hazard bands
    const haz = tex(canvas(256, 32, (g, w, h) => { g.fillStyle = '#e3b32b'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; for (let x = -32; x < w; x += 32) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 16, 0); g.lineTo(x + 32, 0); g.lineTo(x + 16, h); g.fill(); } }), [4, 1]);
    const hazMat = new T.MeshStandardMaterial({ map: haz, roughness: 0.55, metalness: 0.2 });
    addBox(11.6, 0.45, 0.3, 0, 5.15, 1.25, hazMat); addBox(11.6, 0.45, 0.3, 0, -5.15, 1.25, hazMat);
    // gate doors
    const doorMat = metal([1, 1], { base: [46, 54, 66], emi: 0, lights: 0, cell: 32, metal: 0.85, size: 512 });
    const dl = new T.Group(), dr = new T.Group();
    const mkDoor = (grp, s) => {
      addBox(5.5, 10, 0.8, s * 2.75, 0, 0, doorMat, grp);
      addBox(0.22, 10, 0.86, s * 0.12, 0, 0, glow(0x2fc8ff, 2.5), grp);
      for (let k = 0; k < 5; k++) addBox(4.6, 0.12, 0.85, s * 2.9, -4 + k * 2, 0, dark, grp);
      const w = addBox(2.2, 0.35, 0.88, s * 3, 2.5, 0, glow(0xff4466, 4), grp); grp.userData.warn = w;
      grp.position.z = -0.3; st.add(grp);
    };
    mkDoor(dl, -1); mkDoor(dr, 1); parts.doorL = dl; parts.doorR = dr;
    const spill = sprite(glowTex('190,240,255', 0.1), 30, 0x8fdcff, 0, 1.2); spill.position.set(0, 0, -2); st.add(spill); parts.spill = spill;
    // docking approach lights (runway chevrons leading to the gate)
    parts.runway = [];
    for (let i = 0; i < 9; i++) {
      [-1, 1].forEach(s => { const l = sprite(glowTex('120,230,255'), 1.1, 0x7fe7ff, 1, 4); l.position.set(s * (7.5 + i * 0.6), -6.5 - i * 0.2, 4 + i * 4.5); st.add(l); parts.runway.push([l, i]); });
    }
    // vapour vented when the gate opens
    const vg = new T.BufferGeometry(), VN = 400, vp = new Float32Array(VN * 3);
    vg.setAttribute('position', new T.BufferAttribute(vp, 3));
    const vap = new T.Points(vg, new T.PointsMaterial({ map: glowTex('220,240,255', 0.05), size: 1.6, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, color: 0xcfefff }));
    vap.userData.v = Array.from({ length: VN }, () => [rnd(-5, 5), rnd(-5, 5), rnd(-1, 0), rnd(-1, 1) * 2, rnd(-0.3, 0.6), rnd(1, 6), Math.random()]);
    st.add(vap); parts.vapour = vap;
    // nav strobes
    parts.navs = [];
    [[-15.4, 12.4, 0.8, 0xff3355], [15.4, 12.4, 0.8, 0x33ff99], [-15.4, -12.4, 0.8, 0xff3355], [15.4, -12.4, 0.8, 0x33ff99], [8, 27.2, -20, 0xffffff], [-41, 0, -40, 0xff3355], [41, 0, -40, 0x33ff99]].forEach(([x, y, z, c], i) => {
      const s = sprite(glowTex('255,255,255', 0.1), 4, c, 1, 5); s.position.set(x, y, z); st.add(s); s.userData.ph = i * 0.7; parts.navs.push(s);
    });
    const fl = new T.SpotLight(0x9fdcff, 1.6, 120, 0.55, 0.6, 1.5); fl.position.set(-14, -18, 40); fl.target.position.set(0, 0, 0); st.add(fl, fl.target);
    const fl2 = new T.SpotLight(0xffc49a, 1.0, 120, 0.5, 0.7, 1.5); fl2.position.set(20, 14, 34); fl2.target.position.set(0, 2, 0); st.add(fl2, fl2.target);

    // ----- corridor -----
    const tube = new T.Mesh(new T.CylinderGeometry(5, 5, 120, 8, 1, true), metal([8, 20], { base: [52, 60, 74], emi: 2.5, strip: '#2fb8ff', side: T.BackSide, cell: 32, lights: 0.1, metal: 0.45, env: 1.4 }));
    tube.rotation.x = Math.PI / 2; tube.rotation.y = Math.PI / 8; tube.position.z = -60; st.add(tube);
    parts.rings = [];
    for (let z = -6, i = 0; z > -118; z -= 7, i++) {
      const r = new T.Mesh(new T.TorusGeometry(4.85, 0.07, 6, 8), glow(0x7fe7ff, 3));
      r.rotation.z = Math.PI / 8; r.position.z = z; st.add(r); parts.rings.push(r);
      const frame = new T.Mesh(new T.TorusGeometry(4.72, 0.42, 4, 8), dark);
      frame.rotation.z = Math.PI / 8; frame.position.z = z - 0.5; st.add(frame);
      // light shaft from each ceiling lamp
      const cone = new T.Mesh(new T.ConeGeometry(2.2, 8, 24, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
        vertexShader: `varying float vY;varying vec3 vN;varying vec3 vV;void main(){vY=uv.y;vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.0);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
        fragmentShader: `varying float vY;varying vec3 vN;varying vec3 vV;void main(){float f=pow(abs(dot(vN,vV)),2.0);gl_FragColor=vec4(vec3(0.5,0.85,1.0)*0.18*vY*f,1.0);}` }));
      cone.position.set(0, 0.6, z - 3.5); st.add(cone);
      const lamp = new T.Mesh(new T.BoxGeometry(1.6, 0.08, 0.5), glow(0x9fe8ff, 2.5)); lamp.position.set(0, 4.55, z - 3.5); st.add(lamp);
      if (i % 3 === 1) {
        // holo signs
        const sc = canvas(512, 128, (g, w, h) => { g.fillStyle = 'rgba(127,231,255,.08)'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(127,231,255,.8)'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8); g.font = '600 52px "Chakra Petch", sans-serif'; g.fillStyle = '#bff4ff'; g.textBaseline = 'middle'; g.fillText(['DECK 3 · BRIDGE ▸', 'AIRLOCK SEALED ✓', 'O2 98% · 21°C', 'UPLINK · KESTREL'][i % 4], 24, h / 2); });
        const sign = new T.Mesh(new T.PlaneGeometry(3.2, 0.8), new T.MeshBasicMaterial({ map: tex(sc), transparent: true, color: new T.Color(2, 2, 2), side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }));
        const sd = i % 2 ? 1 : -1; sign.position.set(sd * 3.9, 1.6, z - 3.5); sign.rotation.y = -sd * Math.PI / 2.6; st.add(sign);
      }
    }
    const strip = new T.Mesh(new T.BoxGeometry(0.4, 0.04, 116), glow(0xff7a2a, 1.8)); strip.position.set(0, -4.55, -60); st.add(strip);
    [-1.6, 1.6].forEach(x => { const s2 = new T.Mesh(new T.BoxGeometry(0.06, 0.03, 116), glow(0x2fc8ff, 2)); s2.position.set(x, -4.55, -60); st.add(s2); });
    [-20, -55, -90].forEach(z => { const L = new T.PointLight(0x8fe9ff, 1.4, 50, 1.5); L.position.set(0, 3, z); st.add(L); });
    // floating dust in the corridor
    const dg = new T.BufferGeometry(), DN = 900, dp = new Float32Array(DN * 3);
    for (let i = 0; i < DN; i++) dp.set([rnd(-4, 4), rnd(-4, 4), rnd(-118, 0)], i * 3);
    dg.setAttribute('position', new T.BufferAttribute(dp, 3));
    const dust = new T.Points(dg, new T.PointsMaterial({ map: glowTex('255,255,255', 0.05), size: 0.08, transparent: true, opacity: 0.7, depthWrite: false, blending: T.AdditiveBlending, color: new T.Color(1.5, 1.8, 2) }));
    st.add(dust); parts.dust = dust;

    // bridge bulkhead + shutters at z=-120
    const ring = new T.Mesh(new T.RingGeometry(3.4, 5.6, 8), dark);
    ring.rotation.z = Math.PI / 8; ring.position.z = -120; st.add(ring);
    const rim = new T.Mesh(new T.TorusGeometry(3.4, 0.06, 6, 64), glow(0xff7a2a, 2.5)); rim.position.z = -119.9; st.add(rim); parts.rim = rim;
    const shMat = metal([1, 1], { base: [46, 54, 66], emi: 0, lights: 0, cell: 32, side: T.DoubleSide, size: 512 });
    const shT = new T.Mesh(new T.CircleGeometry(3.45, 48, 0, Math.PI), shMat);
    const shB = new T.Mesh(new T.CircleGeometry(3.45, 48, Math.PI, Math.PI), shMat);
    shT.position.z = shB.position.z = -120.2; st.add(shT, shB); parts.shT = shT; parts.shB = shB;
    const seam = new T.Mesh(new T.BoxGeometry(6.9, 0.05, 0.05), glow(0xffffff, 6)); seam.position.z = -120.1; st.add(seam); parts.seam = seam;
  }

  function buildKestrel() {
    const k = new T.Group(); k.position.copy(KPOS); scene.add(k); parts.k = k;
    const white = metal([2, 1], { base: [205, 210, 218], emi: 2.5, metal: 0.4, cell: 32, size: 512 });
    const dark = new T.MeshStandardMaterial({ color: 0x3a424e, metalness: 0.7, roughness: 0.4 });
    const gold = new T.MeshStandardMaterial({ color: 0xd8a24a, metalness: 1, roughness: 0.3, envMapIntensity: 1.6 });
    const spine = new T.Mesh(new T.CylinderGeometry(0.55, 0.55, 14, 24), white); spine.rotation.x = Math.PI / 2; k.add(spine);
    const nose = new T.Mesh(new T.SphereGeometry(1.3, 32, 24), white); nose.scale.set(1, 0.9, 1.6); nose.position.z = 7.6; k.add(nose);
    const win = new T.Mesh(new T.SphereGeometry(0.9, 32, 16, 0, Math.PI * 2, 0, 0.9), new T.MeshStandardMaterial({ color: 0x0a1a24, metalness: 1, roughness: 0.05, emissive: new T.Color(0x3fc8ff).multiplyScalar(0.6), envMapIntensity: 2.5 }));
    win.position.set(0, 0.45, 8.5); win.rotation.x = 0.9; k.add(win);
    const hab = new T.Mesh(new T.TorusGeometry(3.2, 0.45, 16, 64), white); hab.position.z = 2; k.add(hab); parts.hab = hab;
    for (let i = 0; i < 4; i++) { const sp = new T.Mesh(new T.BoxGeometry(0.18, 6.4, 0.18), dark); sp.rotation.z = i * Math.PI / 4; hab.add(sp); }
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; const wl = new T.Mesh(new T.BoxGeometry(0.25, 0.1, 0.05), glow(i % 5 ? 0xffd9a0 : 0x7fe7ff, 4)); wl.position.set(Math.cos(a) * 3.2, Math.sin(a) * 3.2, 0.46); wl.rotation.z = a + Math.PI / 2; hab.add(wl); }
    const mod = new T.Mesh(new T.CylinderGeometry(1.1, 1.1, 3, 16), gold); mod.rotation.x = Math.PI / 2; mod.position.z = -2.5; k.add(mod);
    const drill = new T.Mesh(new T.ConeGeometry(0.9, 3.5, 16), dark); drill.rotation.x = -Math.PI / 2; drill.position.set(0, -1.6, -2.5); k.add(drill);
    const panelTex = tex(canvas(256, 128, (g, w, h) => { g.fillStyle = '#071330'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3b5fa8'; for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }));
    const pm = new T.MeshStandardMaterial({ map: panelTex, metalness: 0.9, roughness: 0.2, side: T.DoubleSide, envMapIntensity: 2 });
    [-1, 1].forEach(s => { const p = new T.Mesh(new T.BoxGeometry(7, 0.06, 2.4), pm); p.position.set(s * 4.6, 0, -4.8); k.add(p); const arm = new T.Mesh(new T.BoxGeometry(1.2, 0.12, 0.12), dark); arm.position.set(s * 0.9, 0, -4.8); k.add(arm); });
    parts.engines = [];
    [-0.7, 0.7].forEach(x => {
      const e = new T.Mesh(new T.ConeGeometry(0.6, 1.4, 24, 1, true), dark); e.rotation.x = Math.PI / 2; e.position.set(x, 0, -7.6); k.add(e);
      const core = new T.Mesh(new T.CircleGeometry(0.5, 24), glow(0x8fd8ff, 1)); core.position.set(x, 0, -8.25); core.rotation.y = Math.PI; k.add(core);
      const gl = sprite(glowTex('150,210,255', 0.1), 1.5, 0x9fdcff, 0.25, 4); gl.position.set(x, 0, -8.6); k.add(gl); parts.engines.push([gl, core]);
    });
    const airlock = new T.Mesh(new T.BoxGeometry(0.9, 0.9, 0.9), dark); airlock.position.set(-1.1, 0, 5.2); k.add(airlock);
    const al = sprite(glowTex('255,255,255', 0.1), 1.2, 0x55ff99, 1, 4); al.position.set(-1.6, 0, 5.2); k.add(al); parts.alight = al;
    const red = sprite(glowTex('255,255,255', 0.1), 2.4, 0xff3355, 1, 5); red.position.set(0, 1.4, 1); k.add(red); parts.redlight = red;
    k.rotation.set(0.15, -0.9, 0.08);
    const fg = new T.BufferGeometry(), fp = new Float32Array(500 * 3);
    for (let i = 0; i < 500; i++) fp.set([rnd(-16, 16), rnd(-9, 9), rnd(-16, 16)], i * 3);
    fg.setAttribute('position', new T.BufferAttribute(fp, 3));
    k.add(new T.Points(fg, new T.PointsMaterial({ map: glowTex('255,255,255', 0.05), size: 0.14, color: new T.Color(1.4, 1.7, 2), transparent: true, opacity: 0.7, depthWrite: false, blending: T.AdditiveBlending })));
  }

  // ---------- camera choreography ----------
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const KEYS = [
    [0.00, V(-24, 7, 46), V(0, 0, -12)],
    [0.05, V(0, 0.4, 20), V(0, 0, 0)],
    [0.13, V(0, 0, 1), V(0, 0, -40)],
    [0.24, V(0, 0, -50), V(0, 0, -120)],
    [0.34, V(0, 0, -108), V(0, 0, -200)],
    [0.42, V(0, 0, -127), V(0, -5, -400)],
    [0.50, V(8, 4, -220), V(20, -10, -900)],
    [0.60, V(55, 24, -470), V(118, 20, -700)],
    [0.70, V(78, 40, -588), V(95, 32, -622)],
    [0.80, V(120, 38, -604), V(95, 32, -622)],
    [0.90, V(108, 29, -642), V(95, 32, -622)],
    [0.97, V(98, 33, -628), V(94, 32, -621)],
    [1.00, V(96.8, 32.4, -625), V(94, 32, -620)]
  ];
  let posCurve, lookCurve;
  function buildPath() {
    const k = parts.k; k.updateMatrixWorld(true);
    const w = v => k.localToWorld(v.clone());
    KEYS[9] = [0.80, w(V(28, 12, -10)), KPOS.clone()];
    KEYS[10] = [0.90, w(V(-15, 4, 10)), w(V(0, 0, 2))];
    KEYS[11] = [0.97, w(V(-9, 2, 8)), w(V(-1.1, 0, 4.2))];
    KEYS[12] = [1.00, w(V(-6.5, 1.6, 7.5)), w(V(-1.1, 0, 4.2))];
    posCurve = new T.CatmullRomCurve3(KEYS.map(k => k[1]), false, 'centripetal');
    lookCurve = new T.CatmullRomCurve3(KEYS.map(k => k[2]), false, 'centripetal');
  }
  function pToU(p) {
    for (let i = 0; i < KEYS.length - 1; i++) { const a = KEYS[i][0], b = KEYS[i + 1][0]; if (p <= b) return (i + (p - a) / (b - a)) / (KEYS.length - 1); }
    return 1;
  }
  const tmpP = new T.Vector3(), tmpL = new T.Vector3(), tmpS = new T.Vector3();

  function updateStreaks(v, dt) {
    const s = parts.streaks, pos = s.geometry.attributes.position.array, seed = s.userData.seed, len = 0.5 + v * 45;
    for (let i = 0; i < seed.length; i++) {
      const q = seed[i]; q[2] += dt * (20 + v * 280);
      if (q[2] > -1) { q[0] = rnd(-1, 1); q[1] = rnd(-1, 1); q[2] = rnd(-80, -40); }
      const spread = 1 + (-q[2]) * 0.5, x = q[0] * spread * 1.2, y = q[1] * spread * 0.8;
      pos[i * 6] = x; pos[i * 6 + 1] = y; pos[i * 6 + 2] = q[2]; pos[i * 6 + 3] = x; pos[i * 6 + 4] = y; pos[i * 6 + 5] = q[2] - len;
    }
    s.geometry.attributes.position.needsUpdate = true;
    s.material.opacity = Math.min(0.6, v * 1.1);
  }
  function updateFlare() {
    tmpS.copy(parts.sunPos).project(camera);
    const vis = tmpS.z < 1 && Math.abs(tmpS.x) < 1.3 && Math.abs(tmpS.y) < 1.3 && cur > 0.4 || (mode !== 'journey' && mode !== 'login' && tmpS.z < 1);
    const a = vis ? Math.max(0, 1 - Math.hypot(tmpS.x, tmpS.y) * 0.6) : 0;
    const hfov = Math.tan(camera.fov * Math.PI / 360);
    parts.flares.forEach(f => {
      const d = f.userData.d, x = tmpS.x * (1 - d * 2), y = tmpS.y * (1 - d * 2);
      f.position.set(x * hfov * camera.aspect * 10, y * hfov * 10, -10);
      f.scale.setScalar(f.userData.s * 10 * hfov); f.material.opacity = a * 0.5;
    });
  }

  let paused = false;
  function frame() {
    requestAnimationFrame(frame);
    if (paused) return;
    const dt = Math.min(0.05, clock.getDelta());
    const t = (U.time.value += dt);
    const prev = cur;
    if (tween) {
      const k = Math.min(1, (performance.now() - tween.t0) / tween.dur), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      cur = tween.from + (tween.to - tween.from) * e; target = cur;
      if (k >= 1) { const cb = tween.done; tween = null; cb && cb(); }
    } else {
      cur += (target - cur) * Math.min(1, dt * 3.2);
      if (Math.abs(target - cur) < 0.00005) cur = target;
    }
    const rawV = Math.abs(cur - prev) / Math.max(dt, 0.001);
    vel += (Math.min(1, rawV * 6) - vel) * Math.min(1, dt * 5);

    let fovBase = 58;
    if (mode === 'bridge' || mode === 'ending') {
      const a = t * 0.03;
      camera.position.set(KPOS.x - 14 + Math.sin(a) * 3, KPOS.y + 5 + Math.sin(a * 0.7), KPOS.z + 16 + Math.cos(a) * 3);
      tmpL.set(EUROPA.x - 50, EUROPA.y - 10, EUROPA.z - 60); camera.lookAt(tmpL);
      vel *= 0.9;
    } else {
      const u = pToU(cur);
      posCurve.getPoint(u, tmpP); lookCurve.getPoint(u, tmpL);
      if (mode === 'login') { tmpP.x += Math.sin(t * 0.25) * 5; tmpP.y += Math.sin(t * 0.18) * 2.5 + 2; tmpP.z += Math.cos(t * 0.2) * 3; }
      else { tmpP.x += Math.sin(t * 0.7) * 0.08; tmpP.y += Math.sin(t * 0.9) * 0.08; }
      camera.position.copy(tmpP); camera.lookAt(tmpL);
      if (cur > 0.42) camera.rotateZ(Math.sin(cur * 12) * 0.05);
    }
    if (punchT >= 0) { punchT += dt; const k = Math.sin(Math.min(1, punchT / 1.2) * Math.PI); fovBase -= k * 18; if (punchT > 1.2) punchT = -1; }
    camera.fov = fovBase + vel * 12; camera.updateProjectionMatrix();

    // station
    const gate = smooth(0.035, 0.11, cur);
    parts.doorL.position.x = -gate * 6; parts.doorR.position.x = gate * 6;
    parts.spill.material.opacity = Math.min(1, gate * 3) * (1 - smooth(0.12, 0.16, cur));
    parts.spill.scale.setScalar(14 + gate * 16);
    const warnOn = Math.sin(t * 8) > 0 && gate > 0 && gate < 1;
    [parts.doorL, parts.doorR].forEach(d => d.userData.warn.material.color.setRGB(warnOn ? 4 : 0.3, warnOn ? 0.3 : 0.03, warnOn ? 0.5 : 0.05));
    // vapour burst while the gate opens
    const vp = parts.vapour, va = vp.geometry.attributes.position.array, burst = gate > 0.02 && gate < 0.98 ? 1 : 0;
    vp.material.opacity += ((burst ? 0.22 : 0) - vp.material.opacity) * Math.min(1, dt * 2);
    if (vp.material.opacity > 0.01) vp.userData.v.forEach((q, i) => {
      q[6] += dt / 2.5; if (q[6] > 1) { q[6] = 0; q[0] = rnd(-5.5, 5.5) * (gate * 0.9 + 0.1); q[1] = rnd(-5, 5); q[2] = -0.5; }
      va[i * 3] = q[0] + q[3] * q[6] * 3; va[i * 3 + 1] = q[1] + q[4] * q[6] * 4; va[i * 3 + 2] = q[2] + q[5] * q[6] * 3;
    });
    vp.geometry.attributes.position.needsUpdate = true;
    parts.runway.forEach(([l, i]) => { l.material.opacity = ((t * 6 - i) % 9 + 9) % 9 < 1.5 ? 1 : 0.15; });
    const sh = smooth(0.33, 0.405, cur);
    parts.shT.position.y = sh * 3.6; parts.shB.position.y = -sh * 3.6;
    parts.seam.visible = sh < 0.05; parts.seam.material.color.setRGB(3 + Math.sin(t * 6) * 2, 3 + Math.sin(t * 6) * 2, 3 + Math.sin(t * 6) * 2);
    parts.rings.forEach((r, i) => { const pulse = 0.5 + 0.5 * Math.sin(t * 3 - i * 0.6); r.material.color.setRGB(0.12, 0.65, 1).multiplyScalar(1.2 + pulse * 1.8); });
    parts.navs.forEach(n => { n.material.opacity = Math.sin(t * 2.5 + n.userData.ph) > 0.75 ? 1 : 0.06; });
    parts.anim.forEach(f => f(t));
    parts.dish.rotation.z = t * 0.2;
    parts.dust.rotation.z = t * 0.01; parts.dust.position.y = Math.sin(t * 0.3) * 0.3;
    parts.station.visible = cur < 0.62 || mode === 'login';

    // kestrel
    parts.hab.rotation.z = t * 0.15;
    parts.redlight.material.opacity = Math.sin(t * 3) > 0.7 ? 1 : 0.04;
    parts.alight.material.opacity = 0.5 + 0.5 * Math.sin(t * 4);
    const eng = endType === 'rescue' || endType === 'secret' ? 1 : endType === 'drift' ? 0.5 : 0.1;
    parts.engines.forEach(([e, core]) => { e.material.opacity = eng * (0.85 + Math.random() * 0.15); e.scale.setScalar(1.4 + eng * 7); core.material.color.setRGB(0.5, 0.85, 1).multiplyScalar(0.5 + eng * 8); });
    if (endType === 'rescue' || endType === 'secret') parts.k.rotation.y += dt * 0.08;
    parts.redlight.material.color.setRGB(endType === 'quarantine' ? 6 : 5, 0.2, endType === 'quarantine' ? 0.1 : 0.3);
    parts.jup.rotation.y = t * 0.004; parts.eur.rotation.y = t * 0.01;

    updateStreaks(mode === 'journey' ? vel : (punchT >= 0 ? 0.6 : 0), dt);
    updateFlare();
    if (composer) {
      grade.uniforms.time.value = t; grade.uniforms.warp.value = mode === 'journey' ? vel : (punchT >= 0 ? 0.5 : 0);
      composer.render();
    } else renderer.render(scene, camera);
  }

  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
    if (composer) { composer.setPixelRatio(quality); composer.setSize(W, H); bloom.resolution.set(W, H); grade.uniforms.px.value.set(1 / (W * quality), 1 / (H * quality)); }
  }

  return {
    init(canvasEl) {
      renderer = new T.WebGLRenderer({ canvas: canvasEl, antialias: true, powerPreference: 'high-performance' });
      quality = Math.min(window.devicePixelRatio || 1, innerWidth < 700 ? 2 : 2.5);
      maxAniso = renderer.capabilities.getMaxAnisotropy();
      renderer.setPixelRatio(quality);
      renderer.outputEncoding = T.sRGBEncoding;
      renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
      renderer.physicallyCorrectLights = false;
      scene = new T.Scene();
      camera = new T.PerspectiveCamera(58, 1, 0.1, 9000); scene.add(camera);
      clock = new T.Clock();
      scene.add(new T.AmbientLight(0x5a6f8c, 0.25));
      const sunL = new T.DirectionalLight(0xfff1e0, 2.4); sunL.position.copy(SUN).multiplyScalar(100); scene.add(sunL);
      const rim = new T.DirectionalLight(0x5fb8ff, 0.6); rim.position.set(-1, -0.5, -1); scene.add(rim);
      W = innerWidth; H = innerHeight;
      buildSpace(); buildPlanets(); buildStation(); buildKestrel(); buildPath();
      try { setupPost(); } catch (e) { composer = null; renderer.toneMapping = T.ACESFilmicToneMapping; }
      resize(); window.addEventListener('resize', resize);
      this.setPlate('RESCUE STATION');
      frame();
    },
    setTarget(p) { target = Math.max(0, Math.min(1, p)); },
    flyTo(p, dur, done) { tween = { from: cur, to: p, t0: performance.now(), dur, done }; },
    get flying() { return !!tween; },
    jump(p) { target = cur = p; },
    get progress() { return cur; },
    get velocity() { return vel; },
    setMode(m) { mode = m; },
    pause(v) { paused = !!v; if (!v) clock.getDelta(); },
    punch() { punchT = 0; },
    ending(type) { endType = type; },
    setPlate(txt) {
      const c = parts.plateC, g = c.getContext('2d');
      g.clearRect(0, 0, c.width, c.height);
      g.font = '600 92px "Chakra Petch", sans-serif'; g.fillStyle = '#e9f4ff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(txt, c.width / 2, c.height / 2);
      parts.plate.material.map.needsUpdate = true;
    }
  };
})();
