// The investigation: four acts on one team laptop. Scene (3D rooms) → Suspects → Board → Accusation + rescue.
window.Case = (() => {
  const K = window.CASE, A = window.ANS, $ = id => document.getElementById(id);
  const KEY = 'nosignal-offair-v1';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const EVIDS = Object.keys(K.ev);
  const ROOM_ORDER = K.rooms.map(r => r.id);
  const NEXT = Object.fromEntries(ROOM_ORDER.slice(0, -1).map((id, i) => [id, ROOM_ORDER[i + 1]]));
  const HINTS = K.hints;
  let G = null, live = false, liveTimer = null, view = 'scene', selClaim = null, cine = null;

  function fresh(station, name) {
    return { v: 1, station, name, score: 0, act: 1, room: ROOM_ORDER[0], found: {}, uv: {}, unlocked: {}, open: {}, sus: {}, board: {}, tl: K.timeline.map(t => t.id).sort(() => Math.random() - 0.5), tlOk: false,
      acc: {}, accDone: false, res: { where: null, code: '', arrest: null }, attempts: 3, ended: null, hints: 0, granted: false, roundEnd: 0, paused: false, rank: null, of: null };
  }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(G)); } catch (e) { } };
  const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return s; } catch (e) { } return null; };

  // ---------- score + feedback ----------
  function add(n, why) {
    G.score += n; $('score').textContent = G.score;
    const p = document.createElement('div'); p.className = 'pts ' + (n >= 0 ? 'up' : 'down'); p.textContent = (n >= 0 ? '+' : '') + n; $('game').appendChild(p); setTimeout(() => p.remove(), 1400);
    if (why) toast(why, n >= 0 ? 'good' : 'bad');
    n >= 0 ? window.SFX.good() : window.SFX.bad();
    save(); report();
  }
  let toastT = null;
  function toast(html, kind = '') { const t = $('toast'); t.innerHTML = html; t.className = 'on ' + kind; clearTimeout(toastT); toastT = setTimeout(() => t.className = '', 2600); }

  // ---------- HUD ----------
  function hud() {
    const a = K.acts[G.act - 1];
    $('actname').textContent = `Act ${G.act} · ${a.name}`;
    $('score').textContent = G.score;
    $('rank').textContent = G.rank ? `#${G.rank} of ${G.of}` : '—';
    document.querySelectorAll('#acts button').forEach(b => { const n = +b.dataset.act; b.classList.toggle('locked', n > G.act); b.classList.toggle('on', b.dataset.view === view); });
    $('evcount').textContent = `${Object.keys(G.found).length}/${EVIDS.length}`;
  }
  function tick() {
    const left = Math.max(0, (G.roundEnd || 0) - Date.now());
    const m = Math.floor(left / 60000), s = Math.floor(left / 1000) % 60;
    $('clock').textContent = G.roundEnd ? `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : '--:--';
    $('clock').classList.toggle('low', G.roundEnd && left < 120000);
  }

  // ---------- views ----------
  function show(v) {
    const need = { scene: 1, suspects: 2, board: 3, accuse: 4 }[v];
    if (need > G.act) {
      if (live) { toast(`Opens in Act ${need}`); return; }
      // demo (no organiser panel connected): allow jumping ahead so the whole case can be previewed
      setAct(need, true);
    }
    view = v;
    document.querySelectorAll('#views > .view').forEach(e => e.classList.toggle('on', e.id === 'v-' + v));
    if (v === 'scene') { window.Ship.start(); } else { if (window.Ship.walking && window.Ship.walking()) window.Ship.setWalk(false); window.Ship.stop(); }
    ({ scene: renderScene, suspects: renderSuspects, board: renderBoard, accuse: renderAccuse })[v]();
    hud(); window.SFX.click();
  }

  // ================= ACT 1 · SCENE =================
  function enterRoom(id) {
    if (!roomOpen(id)) { toast('Locked'); return; }
    G.room = id; save();
    $('fade').classList.add('on');
    setTimeout(() => { window.Ship.load(id, { unlocked: G.unlocked, open: G.open, uv: G.uv, found: G.found }); renderScene(); $('fade').classList.remove('on'); }, 350);
    window.SFX.whoosh && window.SFX.whoosh();
  }
  function roomOpen(id) { const i = ROOM_ORDER.indexOf(id); return i === 0 || !!G.unlocked[ROOM_ORDER[i - 1]]; }
  function renderScene() {
    const r = K.rooms.find(x => x.id === G.room);
    $('roomname').innerHTML = `<span>${esc(r.name)}</span><b>${roomFound(G.room)}/${roomTotal(G.room)}</b>`;
    $('roomstrip').innerHTML = K.rooms.map((x, i) => `<button data-room="${x.id}" class="${x.id === G.room ? 'on' : ''} ${roomOpen(x.id) ? '' : 'locked'}" ><i>${i + 1}</i><span>${esc(x.name)}</span><em>${roomFound(x.id)}/${roomTotal(x.id)}</em></button>`).join('');
    $('uvbtn').classList.toggle('on', window.Ship.uv);
    hud();
  }
  const roomTotal = id => EVIDS.filter(e => K.ev[e].room === id).length;
  const roomFound = id => EVIDS.filter(e => K.ev[e].room === id && G.found[e]).length;

  function onPick(id) {
    if (!id) return;
    if (id === 'door') {
      const next = NEXT[G.room];
      if (!next) { toast('Sealed. You open it in Act 4.', 'bad'); window.SFX.bad(); return; }
      if (G.unlocked[G.room]) enterRoom(next); else { toast('Door locked. Find the lock panel.', 'bad'); window.SFX.bad(); }
      return;
    }
    const [kind, key] = id.split(':');
    if (kind === 'ev') inspect(key);
    else if (kind === 'lock') openLock(key);
    else if (kind === 'clue') clue(key);
  }
  function onHover(id, x, y) {
    const tip = $('hovertip');
    if (!id || view !== 'scene') { tip.hidden = true; return; }
    const [kind, key] = id.split(':');
    let label = '';
    if (kind === 'ev') label = G.found[key] ? K.ev[key].name : 'Inspect';
    else if (kind === 'lock') label = G.unlocked[key] || G.open[key] ? 'Open' : K.locks[key].name;
    else if (kind === 'clue') label = 'Look closer';
    else if (id === 'door') label = G.unlocked[G.room] ? 'Go through' : 'Locked';
    tip.textContent = label; tip.hidden = false; tip.style.left = (x + 16) + 'px'; tip.style.top = (y + 12) + 'px';
  }
  function onUV(id) {
    if (id === 'pattern') { if (!G.uv.pattern) { G.uv.pattern = true; save(); toast('Something glows on the glass.', 'good'); } return; }
    if (!G.uv[id]) { G.uv[id] = true; save(); toast('Hidden marks revealed.', 'good'); window.SFX.good(); }
  }

  // ---------- inspect modal ----------
  let animReq = null;
  function modal(html, cls = '') {
    cancelAnimationFrame(animReq); animReq = null;
    const m = $('modal'); m.className = 'modal ' + cls; m.querySelector('.modal-in').innerHTML = html; m.hidden = false;
    return m.querySelector('.modal-in');
  }
  function closeModal() { $('modal').hidden = true; cancelAnimationFrame(animReq); animReq = null; window.VOICE && window.VOICE.stop(); }
  function inspect(id, fromDrawer) {
    const e = K.ev[id];
    const first = !G.found[id];
    if (first) { G.found[id] = Date.now(); add(10, null); renderScene(); window.Ship.markFound && window.Ship.markFound(id); }
    const w = e.video ? 960 : 900, h = e.video ? 600 : 560;
    const el = modal(`<div class="insp"><div class="insp-art"><canvas id="inspc" width="${w}" height="${h}"></canvas>
      ${first ? '<div class="bagged">EVIDENCE BAGGED</div>' : ''}</div>
      <div class="insp-bar"><span class="chip tag">${esc(e.tag)}</span><b>${esc(e.name)}</b>
      <span class="insp-tools">${e.flip ? '<button class="btn ghost" id="flipbtn">⇋ Flip</button>' : ''}
      ${e.uv && !G.uv[id] ? '<span class="uvhint">◉ Hidden marks. Use UV.</span>' : ''}
      ${id === 'microscope' ? '<label class="slider">Temp <input type="range" id="tempr" min="-40" max="20" step="10" value="-40"></label>' : ''}
      ${e.video ? '<button class="btn ghost" id="playbtn">❚❚</button><input type="range" id="scrub" min="0" max="1000" value="0" class="scrub">' : ''}
      </span><button class="btn" data-close>Close</button></div></div>`, 'wide');
    const c = el.querySelector('#inspc'), g = c.getContext('2d'); c.dataset.voice = '1';
    const o = { flipped: false, uv: !!G.uv[id], temp: -40, t: 0 };
    let playing = true, t0 = performance.now();
    const draw = () => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); if (e.video) { K.drawVideo(g, w, h, o.t, e.video); } else e.art(g, w, h, o); };
    draw();
    if (e.flip) el.querySelector('#flipbtn').onclick = () => { o.flipped = !o.flipped; draw(); window.SFX.click(); };
    if (id === 'microscope') el.querySelector('#tempr').oninput = ev => { o.temp = +ev.target.value; };
    if (e.anim || e.video || id === 'biosensor') {
      const loop = now => { if (!c.isConnected || $('modal').hidden) return; animReq = requestAnimationFrame(loop);
        if (e.video) { if (playing) { o.t = ((now - t0) / 1000 / 22) % 1; el.querySelector('#scrub').value = Math.round(o.t * 1000); } }
        else o.t = now / 1000;
        draw(); };
      animReq = requestAnimationFrame(loop);
    }
    if (e.video) {
      el.querySelector('#playbtn').onclick = ev => { playing = !playing; ev.target.textContent = playing ? '❚❚' : '▶'; t0 = performance.now() - o.t * 22000; };
      el.querySelector('#scrub').oninput = ev => { playing = false; el.querySelector('#playbtn').textContent = '▶'; o.t = ev.target.value / 1000; };
    }
    if (first) window.SFX.granted();
  }
  function clue(key) {
    if (key === 'logo') {
      const el = modal(`<div class="insp"><div class="insp-art sq"><canvas id="inspc" width="600" height="600"></canvas></div><div class="insp-bar"><b>${esc(K.clues.logo.name)}</b><span class="insp-tools"></span><button class="btn" data-close>Close</button></div></div>`);
      const c = el.querySelector('#inspc'), g = c.getContext('2d'); c.dataset.voice = '1'; g.fillStyle = '#06121c'; g.fillRect(0, 0, 600, 600); window.Ship.drawLogo(g, 600, 600);
    } else if (key === 'pattern') {
      const seen = window.Ship.uv || G.uv.pattern;
      const el = modal(`<div class="insp"><div class="insp-art sq"><canvas id="inspc" width="600" height="600"></canvas></div><div class="insp-bar"><b>${esc(K.clues.pattern.name)}</b><span class="insp-tools">${seen ? '' : '<span class="uvhint">◉ Just smudges. Try UV.</span>'}</span><button class="btn" data-close>Close</button></div></div>`);
      const c = el.querySelector('#inspc'), g = c.getContext('2d'); c.dataset.voice = '1'; g.fillStyle = '#05070c'; g.fillRect(0, 0, 600, 600);
      for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(200,220,255,.05)'; g.beginPath(); g.arc(Math.random() * 600, Math.random() * 600, 10 + Math.random() * 40, 0, 7); g.fill(); }
      if (seen) { G.uv.pattern = true; save(); window.Ship.drawPattern(g, 600, 600); }
    } else if (K.clues[key] && K.clues[key].art) {
      const el = modal(`<div class="insp"><div class="insp-art"><canvas id="inspc" width="900" height="560"></canvas></div><div class="insp-bar"><b>${esc(K.clues[key].name)}</b><span class="insp-tools"></span><button class="btn" data-close>Close</button></div></div>`, 'wide');
      K.clues[key].art(el.querySelector('#inspc').getContext('2d'), 900, 560);
    }
  }

  // ---------- locks ----------
  function solveLock(id, ok) {
    if (!ok) { add(-5, null); shake(); return false; }
    G.unlocked[id] = true; G.open[id] = true; save();
    add(20, `${esc(K.locks[id].name)} unlocked`);
    closeModal(); window.SFX.granted();
    if (id === 'locker') { window.Ship.openLocker(); setTimeout(() => inspect(K.containers.locker), 900); }
    else if (id === 'safe') { window.Ship.openCabinet(); setTimeout(() => inspect(K.containers.safe), 1500); }
    else window.Ship.setDoor(true);
    renderScene();
    return true;
  }
  function shake() { const m = document.querySelector('#modal .modal-in'); if (!m) return; m.classList.remove('shake'); void m.offsetWidth; m.classList.add('shake'); }
  function openLock(id) {
    const L = K.locks[id];
    if (G.unlocked[id]) { if (K.containers[id]) inspect(K.containers[id]); else toast('Already open'); return; }
    const head = `<p class="tag">${esc(L.name)}</p><h3>${esc(L.title)}</h3>`;
    if (L.kind === 'keypad') {
      const el = modal(`${head}<div class="keypad"><div class="kp-disp" id="kpd">____</div>${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, '↵'].map(k => `<button data-k="${k}">${k}</button>`).join('')}</div><button class="btn ghost" data-close>Close</button>`, 'lock');
      let v = '';
      el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; window.SFX.click();
        if (k === 'C') v = ''; else if (k === '↵') { if (v.length === 4 && !solveLock(id, A.ok('lock:' + id, v))) v = ''; } else if (v.length < 4) v += k;
        const d = el.querySelector('#kpd'); if (d) d.textContent = (v + '____').slice(0, 4); });
    } else if (L.kind === 'pattern') {
      const el = modal(`${head}<div class="pattern" id="pat"><svg viewBox="0 0 300 300"><polyline id="patline" fill="none" stroke="#2f6bff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => `<i data-p="${i}" style="left:${16.6 + ((i - 1) % 3) * 33.3}%;top:${16.6 + Math.floor((i - 1) / 3) * 33.3}%"></i>`).join('')}</div><div class="row"><button class="btn ghost" id="patclr">Clear</button><button class="btn ghost" data-close>Close</button></div>`, 'lock');
      const pad = el.querySelector('#pat'); let path = [], down = false;
      const pt = i => [50 + ((i - 1) % 3) * 100, 50 + Math.floor((i - 1) / 3) * 100];
      const upd = () => { el.querySelector('#patline').setAttribute('points', path.map(i => pt(i).join(',')).join(' ')); pad.querySelectorAll('i').forEach(d => d.classList.toggle('on', path.includes(+d.dataset.p))); };
      const hitDot = (x, y) => { const r = pad.getBoundingClientRect(); const px = (x - r.left) / r.width * 300, py = (y - r.top) / r.height * 300; for (let i = 1; i <= 9; i++) { const [a, b] = pt(i); if (Math.hypot(px - a, py - b) < 34) return i; } return 0; };
      pad.onpointerdown = e => { down = true; path = []; pad.setPointerCapture(e.pointerId); const d = hitDot(e.clientX, e.clientY); if (d) { path.push(d); window.SFX.click(); } upd(); };
      pad.onpointermove = e => { if (!down) return; const d = hitDot(e.clientX, e.clientY); if (d && !path.includes(d)) { path.push(d); window.SFX.click(); upd(); } };
      pad.onpointerup = () => { down = false; if (path.length >= 4) { if (!solveLock(id, A.ok('lock:' + id, path.join(',')))) { path = []; setTimeout(upd, 300); } } };
      el.querySelector('#patclr').onclick = () => { path = []; upd(); };
    } else if (L.kind === 'colors') {
      const cols = K.COLORS;
      const el = modal(`${head}<div class="colors"><div class="col-seq" id="cseq"></div><div class="col-btns">${cols.map(c => `<button data-c="${c[0]}" style="--c:${c[1]}"></button>`).join('')}</div></div><div class="row"><button class="btn ghost" id="cclr">Clear</button><button class="btn ghost" data-close>Close</button></div>`, 'lock');
      let seq = [];
      const upd = () => el.querySelector('#cseq').innerHTML = [0, 1, 2, 3, 4].map(i => `<i style="background:${seq[i] ? cols.find(c => c[0] === seq[i])[1] : 'transparent'}"></i>`).join('');
      upd();
      el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { if (seq.length >= 5) return; seq.push(b.dataset.c); window.SFX.blip(); upd(); if (seq.length === 5 && !solveLock(id, A.ok('lock:' + id, seq.join(',')))) { seq = []; setTimeout(upd, 300); } });
      el.querySelector('#cclr').onclick = () => { seq = []; upd(); };
    } else if (L.kind === 'badge') {
      const has = !!G.found[L.item];
      const el = modal(`${head}<div class="badgelock"><div class="reader ${has ? 'ready' : ''}"><i></i><span>${has ? 'Card ready' : 'No card'}</span></div>${has ? `<button class="btn big" id="swipe">${esc(L.btn)}</button>` : '<p class="dim">You need a staff ID.</p>'}</div><button class="btn ghost" data-close>Close</button>`, 'lock');
      if (has) el.querySelector('#swipe').onclick = () => solveLock(id, true);
    } else if (L.kind === 'dial') {
      const el = modal(`${head}<div class="dial"><button class="btn ghost" data-d="-1">−</button><div class="dial-face"><b id="dialv"></b></div><button class="btn ghost" data-d="1">+</button></div><div class="row"><button class="btn" id="dialok">Set</button><button class="btn ghost" data-close>Close</button></div>`, 'lock');
      let v = L.start; const upd = () => el.querySelector('#dialv').textContent = L.fmt(v); upd();
      el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { v = v + (+b.dataset.d) * L.step; if (v > L.max) v = L.min; if (v < L.min) v = L.max; window.SFX.click(); upd(); });
      el.querySelector('#dialok').onclick = () => solveLock(id, A.ok('lock:' + id, L.key(v)));
    } else if (L.kind === 'choice') {
      const el = modal(`${head}<div class="valves">${L.opts.map(c => `<button data-v="${c}"><b>${c}</b></button>`).join('')}</div><p class="dim">Pick one floor.</p><button class="btn ghost" data-close>Close</button>`, 'lock');
      el.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { window.SFX.click(); solveLock(id, A.ok('lock:' + id, b.dataset.v)); });
    } else if (L.kind === 'rings') {
      const el = modal(`${head}<div class="rings" id="rings"><svg viewBox="0 0 300 300"></svg></div><p class="dim">Click a ring to turn it.</p><div class="row"><button class="btn" id="ringok">Engage</button><button class="btn ghost" data-close>Close</button></div>`, 'lock');
      const pos = [0, 3, 6];
      const svg = el.querySelector('svg'), R = [130, 95, 60];
      const arc = (r, gap) => { const a0 = (gap * 45 - 90) * Math.PI / 180 + 0.45, a1 = a0 + Math.PI * 2 - 0.9; const p = a => [150 + Math.cos(a) * r, 150 + Math.sin(a) * r]; const [x0, y0] = p(a0), [x1, y1] = p(a1); return `M${x0} ${y0} A${r} ${r} 0 1 1 ${x1} ${y1}`; };
      const draw = () => { svg.innerHTML = R.map((r, i) => `<path d="${arc(r, pos[i])}" data-r="${i}" fill="none" stroke="#2f6bff" stroke-width="14" stroke-linecap="round"/><circle cx="150" cy="150" r="${r}" data-r="${i}" fill="none" stroke="transparent" stroke-width="30"/>`).join('') + '<circle cx="150" cy="150" r="16" fill="#2f6bff"/>'; };
      draw();
      svg.onclick = e => { const r = e.target.dataset && e.target.dataset.r; if (r === undefined) return; pos[+r] = (pos[+r] + 1) % 8; window.SFX.click(); draw(); };
      el.querySelector('#ringok').onclick = () => solveLock(id, A.ok('lock:' + id, pos.join(',')));
    }
  }

  // ---------- evidence drawer ----------
  function drawer(open) {
    const d = $('evdrawer'); d.classList.toggle('on', open); if (open && document.pointerLockElement) document.exitPointerLock();
    if (!open) return;
    d.querySelector('.ev-grid').innerHTML = EVIDS.map(id => { const f = G.found[id]; return `<button class="evc ${f ? '' : 'missing'}" data-ev="${id}" ${f ? '' : 'disabled'}><canvas data-thumb="${id}" width="240" height="150"></canvas><span>${f ? esc(K.ev[id].name) : '?'}</span><em>${esc(K.rooms.find(r => r.id === K.ev[id].room).name)}</em></button>`; }).join('');
    d.querySelectorAll('[data-thumb]').forEach(c => { const id = c.dataset.thumb; if (!G.found[id]) return; thumb(c, id); });
  }
  function thumb(c, id) { const g = c.getContext('2d'), e = K.ev[id]; if (e.video) K.drawVideo(g, c.width, c.height, 0.62, e.video); else e.art(g, c.width, c.height, { uv: G.uv[id], flipped: true, temp: -40 }); }

  function hint() {
    const lines = HINTS[G.room]; if (!lines) return;
    const lvl = Math.min(lines.length - 1, (G.hintLvl && G.hintLvl[G.room]) || 0);
    G.hintLvl = G.hintLvl || {}; G.hintLvl[G.room] = lvl + 1;
    add(-15, null); G.hints++;
    modal(`<p class="tag">Hint · −15</p><h3 class="hinttxt">${esc(lines[lvl])}</h3><button class="btn" data-close>Got it</button>`, 'lock');
  }

  function onWalk(on, lockedNow) {
    $('walkbtn').classList.toggle('on', on);
    $('crosshair').hidden = !(on && lockedNow);
    const h = $('walkhelp'); h.hidden = !on;
    h.innerHTML = lockedNow ? '<b>W A S D</b> walk · <b>Shift</b> run · <b>Click</b> inspect · <b>Esc</b> free the mouse' : '<b>Click the room</b> to keep walking · <button class="chip" id="walkoff">Stop walking</button>';
    const off = h.querySelector('#walkoff'); if (off) off.onclick = () => window.Ship.setWalk(false);
  }
  // ================= ACT 2 · SUSPECTS =================
  let susSel = 'vikram', playT = null;
  function renderSuspects() {
    const v = $('v-suspects');
    const list = K.suspects;
    v.innerHTML = `<div class="sus-wrap"><div class="sus-list">${list.map(s => { const c = s.ai ? null : K.C[s.id]; const st = G.sus[s.id];
      return `<button class="sus-card ${susSel === s.id ? 'on' : ''} ${st ? (st.ok ? 'ok' : 'bad') : ''}" data-sus="${s.id}"><canvas width="160" height="160" data-por="${s.id}"></canvas><b>${esc(c.short)}</b><span>${esc(c.role)}</span>${st ? `<i>${st.ok ? '✓' : '✗'}</i>` : ''}</button>`; }).join('')}</div>
      <div class="sus-file glass" id="susfile"></div></div>`;
    v.querySelectorAll('[data-por]').forEach(c => drawPor(c, c.dataset.por));
    renderFile();
  }
  function drawPor(c, id) { const g = c.getContext('2d'), w = c.width; g.clearRect(0, 0, w, w);
    window.Feed.still(c, id); }
  function renderFile() {
    const s = K.suspects.find(x => x.id === susSel), f = $('susfile'); if (!f) return;
    const c = s.ai ? null : K.C[s.id], st = G.sus[s.id];
    f.innerHTML = `<div class="iv-grid"><div class="iv-feed"><canvas id="ivfeed" width="960" height="540"></canvas></div>
      <div class="iv-side"><p class="tag">${esc(c.pod)}</p><h2>${esc(c.name)}</h2><p class="dim">${esc(c.role)}</p>
        <div class="vitals"><canvas id="pulse" width="640" height="150"></canvas><div class="vrow"><span>${s.ai ? 'SIGNAL' : 'PULSE'} <b id="bpm">${s.ai ? '—' : '72'}</b></span><span>EYES <b id="eyes">${s.ai ? '—' : 'steady'}</b></span></div></div>
        <button class="btn big iv-play" id="playst">▶ Play interview</button></div></div>
      <ol class="lines" id="slines">${s.lines.map((l, i) => `<li data-line="${i}" class="${st && st.pick === String(i) ? 'picked' : ''}"><i>${i + 1}</i><span>“${esc(l)}”</span></li>`).join('')}</ol>
      <div class="row iv-foot">${s.ai ? '' : `<button class="chip ${st && st.pick === 'NONE' ? 'on' : ''}" id="nolie" ${st ? 'disabled' : ''}>No lie</button>`}
      <p class="small ${st ? (st.ok ? 'okc' : 'badc') : 'dim'}">${s.ai ? 'No pulse to read. Break its story on the Board.' : st ? (st.ok ? 'Read correctly. +25' : 'Wrong read. −10') : 'Watch the interview. Tap the line they lied on.'}</p></div>`;
    window.Feed.start(f.querySelector('#ivfeed'), { id: s.id, ai: !!s.ai, label: 'INTERVIEW · ' + c.short.toUpperCase() });
    pulseLoop(s, -1);
    f.querySelector('#playst').onclick = () => playStatement(s);
    if (!s.ai && !st) {
      f.querySelectorAll('[data-line]').forEach(li => li.onclick = () => lockSus(s.id, li.dataset.line));
      f.querySelector('#nolie').onclick = () => lockSus(s.id, 'NONE');
    }
  }
  function lockSus(id, pick) {
    if (G.sus[id]) return;
    const ok = A.ok('sus:' + id, pick); G.sus[id] = { pick, ok }; save();
    ok ? add(25, 'Good read.') : add(-10, 'Wrong read.');
    renderSuspects();
  }
  let pulseReq = null;
  function pulseLoop(s, active) {
    cancelAnimationFrame(pulseReq);
    const c = $('pulse'); if (!c) return; const g = c.getContext('2d'), w = c.width, h = c.height;
    const lie = K.tells[s.id];
    let x = 0, last = performance.now(), buf = new Array(w).fill(h / 2), phase = 0;
    const loop = now => { pulseReq = requestAnimationFrame(loop); if (!document.body.contains(c)) return cancelAnimationFrame(pulseReq);
      const dt = (now - last) / 1000; last = now; const cur = c.dataset.active === undefined ? -1 : +c.dataset.active;
      const stress = !s.ai && cur >= 0 && cur === lie;
      const bpm = s.ai ? 0 : stress ? 118 : 72; phase += dt * bpm / 60;
      const px = Math.max(1, Math.round(dt * 160));
      for (let i = 0; i < px; i++) { buf.shift(); const p = phase % 1; let y = h / 2;
        if (s.ai) y = h / 2 + (Math.random() - 0.5) * (cur >= 0 ? 40 : 6);
        else { if (p > 0.1 && p < 0.14) y = h / 2 - h * 0.36 * (stress ? 1.2 : 1); else if (p >= 0.14 && p < 0.18) y = h / 2 + h * 0.22; else if (p > 0.32 && p < 0.42) y = h / 2 - h * 0.08; y += (Math.random() - 0.5) * (stress ? 6 : 2); }
        buf.push(y); }
      g.fillStyle = '#03080c'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(127,231,255,.08)'; for (let gx = 0; gx < w; gx += 32) { g.beginPath(); g.moveTo(gx, 0); g.lineTo(gx, h); g.stroke(); }
      g.strokeStyle = s.ai ? '#ff4466' : stress ? '#ff6b7a' : '#6dffb0'; g.lineWidth = 2.5; g.beginPath(); buf.forEach((y, i) => i ? g.lineTo(i, y) : g.moveTo(i, y)); g.stroke();
      const b = $('bpm'), e = $('eyes'); if (b && !s.ai) { b.textContent = Math.round(bpm + Math.sin(now / 300) * 2); b.classList.toggle('hot', stress); } if (e && !s.ai) { e.textContent = stress ? 'darting' : 'steady'; e.classList.toggle('hot', stress); }
    };
    pulseReq = requestAnimationFrame(loop);
  }
  function playStatement(s) {
    clearTimeout(playT); const c = $('pulse'); const lis = [...document.querySelectorAll('#slines li')];
    let i = 0; const next = () => { lis.forEach((l, j) => l.classList.toggle('speaking', j === i)); if (c) c.dataset.active = i; if (i >= s.lines.length) { if (c) delete c.dataset.active; lis.forEach(l => l.classList.remove('speaking')); window.Feed.say('', false); return; } window.Feed.say(s.lines[i], !s.ai && K.tells[s.id] === i, i); i++; playT = setTimeout(next, 3900); };
    next(); window.SFX.blip();
  }

  // ================= ACT 3 · BOARD =================
  function renderBoard() {
    const v = $('v-board');
    const found = EVIDS.filter(id => G.found[id]);
    v.innerHTML = `<div class="board"><svg class="strings" id="strings"></svg>
      <div class="claims"><p class="tag">${esc(K.claimsTitle)}</p>${K.claims.map(c => { const st = G.board[c.id]; return `<div class="claim ${st ? 'busted' : ''} ${selClaim === c.id ? 'sel' : ''}" data-claim="${c.id}"><span>${esc(c.text)}</span>${c.video ? '<button class="chip" data-watch>▶ Watch</button>' : ''}${st ? '<i class="stamp">BUSTED</i>' : ''}</div>`; }).join('')}</div>
      <div class="pins">${found.map(id => `<button class="pin" data-pin="${id}"><canvas width="200" height="125" data-thumb="${id}"></canvas><span>${esc(K.ev[id].name)}</span></button>`).join('')}</div>
      <div class="tl ${G.tlOk ? 'done' : ''}"><p class="tag">${esc(K.timelineTitle)}</p><div class="tl-row" id="tlrow">${G.tl.map((id, i) => { const t = K.timeline.find(x => x.id === id); return `<button class="tlc" data-tl="${i}" ${G.tlOk ? 'disabled' : ''}><i>${t.ico}</i><span>${esc(t.text)}</span></button>`; }).join('<b class="arr">→</b>')}</div>${G.tlOk ? '<p class="ok">Timeline locked. +60</p>' : '<div class="row"><button class="btn" id="tlcheck">Lock timeline</button><span class="dim small">Click two cards to swap</span></div>'}</div>
      <p class="board-help dim">${selClaim ? 'Now pick the evidence that breaks it.' : 'Pick a claim, then the evidence that breaks it.'}</p></div>`;
    v.querySelectorAll('[data-thumb]').forEach(c => thumb(c, c.dataset.thumb));
    drawStrings();
  }
  function drawStrings() {
    const svg = $('strings'); if (!svg) return; const b = svg.getBoundingClientRect();
    svg.innerHTML = Object.entries(G.board).map(([cid, eid]) => { const a = document.querySelector(`[data-claim="${cid}"]`), p = document.querySelector(`[data-pin="${eid}"]`); if (!a || !p) return '';
      const r1 = a.getBoundingClientRect(), r2 = p.getBoundingClientRect(); const x1 = r1.right - b.left, y1 = r1.top + r1.height / 2 - b.top, x2 = r2.left + r2.width / 2 - b.left, y2 = r2.top + 8 - b.top;
      return `<path d="M${x1} ${y1} C ${x1 + 80} ${y1 + 40}, ${x2 - 80} ${y2 + 60}, ${x2} ${y2}" stroke="#e8233b" stroke-width="3" fill="none"/><circle cx="${x1}" cy="${y1}" r="6" fill="#e8233b"/><circle cx="${x2}" cy="${y2}" r="6" fill="#e8233b"/>`; }).join('');
  }
  let tlSel = null;
  function boardClick(e) {
    const w = e.target.closest('[data-watch]'); if (w) { e.stopPropagation(); watchFake(); return; }
    const c = e.target.closest('[data-claim]');
    if (c) { if (G.board[c.dataset.claim]) return; selClaim = selClaim === c.dataset.claim ? null : c.dataset.claim; window.SFX.click(); renderBoard(); return; }
    const p = e.target.closest('[data-pin]');
    if (p) {
      if (!selClaim) { inspect(p.dataset.pin); return; }
      const ok = A.ok('board:' + selClaim, p.dataset.pin);
      if (ok) { G.board[selClaim] = p.dataset.pin; add(30, 'Busted.'); }
      else { add(-10, 'That doesn’t break it.'); const r = p.getBoundingClientRect(); snap(r); }
      selClaim = null; save(); renderBoard(); return;
    }
    const t = e.target.closest('[data-tl]');
    if (t && !G.tlOk) { const i = +t.dataset.tl; if (tlSel === null) { tlSel = i; t.classList.add('sel'); } else { [G.tl[tlSel], G.tl[i]] = [G.tl[i], G.tl[tlSel]]; tlSel = null; save(); renderBoard(); } window.SFX.click(); return; }
    if (e.target.id === 'tlcheck') { if (A.ok('timeline', G.tl.join(','))) { G.tlOk = true; add(60, 'Timeline locked.'); renderBoard(); timelineReveal(); } else { add(-10, 'Not in order yet.'); } }
  }
  function snap(r) { const s = document.createElement('div'); s.className = 'snap'; s.style.left = (r.left + r.width / 2) + 'px'; s.style.top = r.top + 'px'; document.body.appendChild(s); setTimeout(() => s.remove(), 700); }
  function watchFake() {
    const el = modal(`<div class="insp"><div class="insp-art"><canvas id="inspc" width="960" height="600"></canvas></div><div class="insp-bar"><span class="chip tag">Footage</span><b>The 9 pm tape</b><span class="insp-tools"><button class="btn ghost" id="playbtn">❚❚</button><input type="range" id="scrub" min="0" max="1000" value="0" class="scrub"></span><button class="btn" data-close>Close</button></div></div>`, 'wide');
    const c = el.querySelector('#inspc'), g = c.getContext('2d'); c.dataset.voice = '1'; let t = 0, playing = true, t0 = performance.now();
    const loop = now => { if (!c.isConnected || $('modal').hidden) return; animReq = requestAnimationFrame(loop); if (playing) { t = ((now - t0) / 16000) % 1; el.querySelector('#scrub').value = t * 1000; } K.drawVideo(g, 960, 600, t, 'tape'); };
    animReq = requestAnimationFrame(loop);
    el.querySelector('#playbtn').onclick = ev => { playing = !playing; ev.target.textContent = playing ? '❚❚' : '▶'; t0 = performance.now() - t * 16000; };
    el.querySelector('#scrub').oninput = ev => { playing = false; el.querySelector('#playbtn').textContent = '▶'; t = ev.target.value / 1000; };
  }
  function timelineReveal() { cinematic(K.timelineReveal); }

  // ================= ACT 4 · ACCUSATION + RESCUE =================
  let accStep = 0;
  function renderAccuse() {
    const v = $('v-accuse');
    if (G.accDone) return renderRescue();
    accStep = K.accuse.findIndex(q => !G.acc[q.id]); if (accStep < 0) accStep = K.accuse.length;
    const q = K.accuse[accStep];
    v.innerHTML = `<div class="accuse"><div class="acc-steps">${K.accuse.map((x, i) => `<i class="${G.acc[x.id] ? (G.acc[x.id].ok ? 'ok' : 'bad') : i === accStep ? 'on' : ''}"></i>`).join('')}</div>
      <p class="tag">Question ${accStep + 1} of ${K.accuse.length} · one shot</p><h2 class="acc-q">${esc(q.q)}</h2>
      <div class="acc-opts">${q.crew ? K.crew.map(c => `<button class="acc-opt por" data-opt="${c.id.toUpperCase()}"><canvas width="140" height="140" data-por="${c.id}"></canvas><b>${esc(c.short)}</b></button>`).join('') : q.opts.map(o => `<button class="acc-opt" data-opt="${o[0]}"><b>${esc(o[1])}</b></button>`).join('')}</div>
      ${q.how ? `<div class="acc-how">${q.how.map(h => `<button class="chip" data-how="${h[0]}">${esc(h[1])}</button>`).join('')}</div>` : ''}
      <button class="btn big" id="acclock" disabled>Lock it in</button></div>`;
    v.querySelectorAll('[data-por]').forEach(c => drawPor(c, c.dataset.por));
    let pick = null, how = null;
    const upd = () => { v.querySelector('#acclock').disabled = !pick || (q.how && !how); };
    v.querySelectorAll('[data-opt]').forEach(b => b.onclick = () => { pick = b.dataset.opt; v.querySelectorAll('[data-opt]').forEach(x => x.classList.toggle('on', x === b)); window.SFX.click(); upd(); });
    v.querySelectorAll('[data-how]').forEach(b => b.onclick = () => { how = b.dataset.how; v.querySelectorAll('[data-how]').forEach(x => x.classList.toggle('on', x === b)); window.SFX.click(); upd(); });
    v.querySelector('#acclock').onclick = () => {
      const val = q.how ? pick + ',' + how : pick, ok = A.ok('acc:' + q.id, val);
      G.acc[q.id] = { val, ok }; ok ? add(50, null) : add(-10, null); save();
      if (Object.keys(G.acc).length >= K.accuse.length) { G.accDone = true; save(); reveal(); } else renderAccuse();
    };
  }
  function reveal() { cinematic(K.reveal, () => renderAccuse()); }
  function renderRescue() {
    const v = $('v-accuse'), R = G.res, Fz = K.finale;
    if (G.ended) { v.innerHTML = endingHTML(); v.querySelector('#replayend') && (v.querySelector('#replayend').onclick = () => showEnding()); return; }
    v.innerHTML = `<div class="rescue glass"><p class="tag">${esc(Fz.title)} · ${G.attempts} ${G.attempts === 1 ? 'try' : 'tries'} left</p>
      <div class="rs-row"><span class="rs-l">Where</span><div class="rs-opts">${Fz.where.map(o => `<button class="rs-chip ${R.where === o[0] ? 'on' : ''}" data-where="${o[0]}">${esc(o[1])}</button>`).join('')}</div></div>
      <div class="rs-row"><span class="rs-l">${esc(Fz.codeLabel)}</span><div class="rs-burn"><input id="fcode" maxlength="${Fz.codeLen}" inputmode="numeric" placeholder="${'0'.repeat(Fz.codeLen)}" value="${esc(R.code)}"></div></div>
      <div class="rs-row"><span class="rs-l">${esc(Fz.arrestLabel)}</span><div class="rs-opts">${K.crew.map(c => `<button class="rs-crew ${R.arrest === c.id ? 'on' : ''}" data-arrest="${c.id}"><canvas width="90" height="90" data-por="${c.id}"></canvas><b>${esc(c.short)}</b></button>`).join('')}</div></div>
      <button class="btn big" id="transmit">Send the police in</button><pre class="cmdout" id="cmdout">${esc((G.cmdLog || []).join('\n'))}</pre></div>`;
    v.querySelectorAll('[data-por]').forEach(c => drawPor(c, c.dataset.por));
    v.querySelectorAll('[data-where]').forEach(b => b.onclick = () => { R.where = b.dataset.where; save(); renderRescue(); });
    v.querySelectorAll('[data-arrest]').forEach(b => b.onclick = () => { R.arrest = b.dataset.arrest; save(); renderRescue(); });
    const fc = v.querySelector('#fcode'); fc.oninput = () => { R.code = fc.value.replace(/\D/g, ''); fc.value = R.code; save(); };
    v.querySelector('#transmit').onclick = transmit;
  }
  function transmit() {
    const R = G.res; if (G.attempts <= 0 || G.ended) return;
    if (!R.where || R.code.length < K.finale.codeLen || !R.arrest) { toast('Fill every line first.'); return; }
    G.attempts--; G.cmdLog = G.cmdLog || [];
    window.SFX.whooshBig();
    let err = null, end = null;
    if (!A.ok('fin:where', R.where)) err = 'Searched. Nobody there.';
    else if (!A.ok('fin:code', R.code)) err = 'Vault code rejected.';
    else end = A.ok('fin:arrest', R.arrest) ? 'rescue' : 'partial';
    if (err) { G.cmdLog.push(`> ${err}`); add(-40, err); if (G.attempts <= 0) finish('lost'); else renderRescue(); save(); return; }
    finish(end);
  }
  function finish(type) {
    if (G.ended) return;
    G.ended = type; const e = K.endings[type];
    G.score += e.pts; save(); report(); hud();
    if (view === 'accuse') renderRescue();
    showEnding();
  }
  function showEnding() {
    const e = K.endings[G.ended]; if (!e) return;
    const good = G.ended === 'rescue';
    cinematic([{ k: good ? 'CASE CLOSED' : 'CASE FILE', t: e.title, big: true }, { k: '', t: e.text }, { k: 'FINAL SCORE', t: String(G.score), big: true }], () => { if (view === 'accuse') renderRescue(); });
    window.Scene && window.Scene.ending && window.Scene.ending(G.ended);
  }
  function endingHTML() { const e = K.endings[G.ended]; return `<div class="endcard glass"><p class="tag">Case file closed</p><h2>${esc(e.title)}</h2><p>${esc(e.text)}</p><div class="endscore"><span>Final score</span><b>${G.score}</b></div><button class="btn ghost" id="replayend">Replay ending</button></div>`; }

  // ---------- cinematic captions (silent) ----------
  function cinematic(frames, done) {
    const el = $('cine'); let i = 0; el.hidden = false; el.innerHTML = '<div class="cine-in"></div><button class="chip cine-skip">Skip ▸</button>';
    const inner = el.querySelector('.cine-in');
    const nextF = () => { if (i >= frames.length) { el.classList.remove('on'); setTimeout(() => { el.hidden = true; done && done(); }, 500); return; }
      const f = frames[i++]; inner.innerHTML = `${f.k ? `<p class="cine-k">${esc(f.k)}</p>` : ''}<h2 class="${f.big ? 'big' : ''}">${esc(f.t)}</h2>`; inner.classList.remove('in'); void inner.offsetWidth; inner.classList.add('in'); el.classList.add('on'); cine = setTimeout(nextF, f.big ? 2800 : 3400); };
    el.querySelector('.cine-skip').onclick = () => { clearTimeout(cine); i = frames.length; nextF(); };
    el.onclick = e => { if (e.target.closest('.cine-skip')) return; clearTimeout(cine); nextF(); };
    nextF();
  }

  // ---------- acts ----------
  function setAct(n, silent) {
    if (n === G.act) return;
    const prev = G.act; G.act = n; save();
    if (n >= 2 && !G.granted) { const miss = EVIDS.filter(id => !G.found[id]); miss.forEach(id => G.found[id] = -1); ['locker', 'safe'].forEach(k => G.open[k] = true); G.granted = true; save(); if (miss.length && !silent) setTimeout(() => toast(`Case Control added ${miss.length} missed items to your file.`), 4000); }
    hud();
    if (!silent && n > prev) {
      const a = K.acts[n - 1];
      cinematic([{ k: `ACT ${n}`, t: a.name, big: true }, { k: '', t: a.goal }], () => show(['scene', 'suspects', 'board', 'accuse'][n - 1]));
    }
  }

  // ---------- live link ----------
  function report() {
    if (!G || !live) return;
    window.NET.send('team', { station: G.station, name: G.name, score: G.score, found: Object.values(G.found).filter(v => v > 0).length, locks: Object.keys(G.unlocked).length,
      sus: Object.values(G.sus).filter(s => s.ok).length, busts: Object.keys(G.board).length, tl: G.tlOk, acc: Object.values(G.acc).filter(a => a.ok).length, attempts: G.attempts, ended: G.ended });
  }
  function onState(s) {
    if (!G) return;
    const first = !live; live = true; $('gm').hidden = true; $('livebadge').hidden = false;
    clearTimeout(liveTimer); liveTimer = setTimeout(() => { live = false; $('gm').hidden = false; $('livebadge').hidden = true; }, 12000);
    if (first) report();
    if (s.round && s.round !== G.act) setAct(s.round);
    G.roundEnd = s.paused ? Date.now() + s.left : s.roundEnd; G.paused = s.paused;
    $('pausedbar').hidden = !(s.paused && s.round && !s.final);
    if (Array.isArray(s.teams)) { const sorted = s.teams.slice().sort((a, b) => b.score - a.score); const i = sorted.findIndex(t => t.station === G.station); G.rank = i >= 0 ? i + 1 : null; G.of = sorted.length; hud(); }
    if (s.msg && s.msg.id !== G.msgSeen) { const old = G.msgSeen === undefined && Date.now() - s.msg.id > 60000; G.msgSeen = s.msg.id; if (!old) toast('<b>Case Control:</b> ' + esc(s.msg.text)); }
    if (s.final && !G.ended) finish('lost');
    save();
  }
  window.NET.on('state', onState);
  window.NET.on('adjust', a => { if (G && a && a.station === G.station && typeof a.delta === 'number') add(a.delta, esc(String(a.reason || 'Case Control'))); });
  window.NET.on('relog', a => { if (G && a && a.station === G.station) { try { localStorage.removeItem(KEY); } catch (e) { } location.reload(); } });

  // ---------- bind ----------
  function bind() {
    $('acts').addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (b) show(b.dataset.view); });
    $('roomstrip').addEventListener('click', e => { const b = e.target.closest('[data-room]'); if (b && b.dataset.room !== G.room) enterRoom(b.dataset.room); });
    $('walkbtn').addEventListener('click', () => { window.Ship.setWalk(!window.Ship.walking()); window.SFX.click(); });
    $('uvbtn').addEventListener('click', () => { window.Ship.setUV(!window.Ship.uv); $('uvbtn').classList.toggle('on', window.Ship.uv); $('v-scene').classList.toggle('uvmode', window.Ship.uv); window.SFX.click(); });
    $('hintbtn').addEventListener('click', hint);
    $('evbtn').addEventListener('click', () => drawer(!$('evdrawer').classList.contains('on')));
    $('evdrawer').addEventListener('click', e => { const b = e.target.closest('[data-ev]'); if (b) inspect(b.dataset.ev, true); if (e.target.closest('[data-closedrawer]')) drawer(false); });
    $('modal').addEventListener('click', e => { if (e.target.closest('[data-close]') || e.target === $('modal')) closeModal(); });
    $('v-board').addEventListener('click', boardClick);
    $('v-suspects').addEventListener('click', e => { const b = e.target.closest('[data-sus]'); if (b) { susSel = b.dataset.sus; renderSuspects(); window.SFX.click(); } });
    addEventListener('keydown', e => {
      if (!G || /INPUT|TEXTAREA/.test(document.activeElement && document.activeElement.tagName)) return;
      if (e.key === 'Escape') { closeModal(); drawer(false); }
      if ((e.key === 't' || e.key === 'T') && view === 'scene') $('uvbtn').click();
      if ((e.key === 'v' || e.key === 'V') && view === 'scene') $('walkbtn').click();
      if ((e.key === 'e' || e.key === 'E')) $('evbtn').click();
    });
    addEventListener('resize', () => { if (view === 'board') drawStrings(); });
    $('gm').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) setAct(+b.dataset.act); if (e.target.id === 'gmreset') { const s = G.station, n = G.name; G = fresh(s, n); save(); location.reload(); } if (e.target.id === 'gmtoggle') $('gmbody').hidden = !$('gmbody').hidden; });
  }

  return {
    start(station, name) {
      const prev = load();
      G = prev && prev.station === station ? prev : fresh(station, name);
      G.name = name; save();
      setTimeout(() => window.Scene && window.Scene.pause && window.Scene.pause(true), 600);
      window.Ship.init($('shipcv'), { pick: onPick, hover: onHover, uv: onUV, walk: onWalk });
      window.Ship.load(G.room, { unlocked: G.unlocked, open: G.open, uv: G.uv, found: G.found });
      bind();
      show(['scene', 'suspects', 'board', 'accuse'][G.act - 1] || 'scene');
      setInterval(tick, 500); tick(); setInterval(report, 5000);
      window.NET.send('hello', {});
      if (!G.briefed) { G.briefed = true; save(); setTimeout(() => cinematic(K.briefing), 600); }
      if (G.ended && view === 'accuse') renderRescue();
    },
    get state() { return G; },
    debug: { pick: id => onPick(id), act: n => setAct(n, true), show: v => show(v), room: id => enterRoom(id) }
  };
})();
