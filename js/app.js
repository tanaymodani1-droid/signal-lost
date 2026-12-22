// Event name from config, applied everywhere.
(() => { const t = (window.SL_CONFIG || {}).title; if (!t) return; document.title = t; document.querySelectorAll('[data-title]').forEach(e => e.textContent = t); })();
// Flow: boot → login scan → scroll journey (gate, corridor, space, Kestrel) → bridge (game).
{
  const $ = id => document.getElementById(id);
  const D = window.DATA;
  let station = 7, name = 'Station 07', last = 0;

  window.Scene.init($('space'));
  document.fonts && document.fonts.ready.then(() => window.Scene.setPlate('RESCUE STATION'));

  // ---------- routes: #control (organisers), #screen (projector), anything else is the team site ----------
  addEventListener('hashchange', () => location.reload());
  const route = /^\/control\/?$/.test(location.pathname) ? 'control' : location.hash.slice(1);
  if (route === 'control') {
    $('boot').classList.remove('on');
    document.querySelectorAll('.boot-inner').forEach(e => e.remove());
    window.Scene.setMode('bridge');
    window.Control.start();
  } else {
  // ---------- boot ----------
  const BOOT = [
    'EARTH ORBITAL RESCUE NETWORK  //  STATION UPLINK',
    'Kernel ............................ ok',
    'Life support ...................... ok',
    'Deep space antenna ................ aligning',
    'Jupiter relay ..................... ok',
    'Case file ......................... KESTREL',
    'Location: Europa orbit',
    'Dark for: 3 years',
    'Official cause: CREW MEMBER',
    'Status: UNVERIFIED'
  ];
  (async () => {
    const log = $('bootlog');
    for (let i = 0; i < BOOT.length; i++) {
      const line = BOOT[i];
      for (let j = 0; j <= line.length; j += 6) { log.textContent = BOOT.slice(0, i).join('\n') + (i ? '\n' : '') + line.slice(0, j); await new Promise(r => setTimeout(r, 8)); }
      $('bootbar').style.width = ((i + 1) / BOOT.length * 100) + '%';
      await new Promise(r => setTimeout(r, 120 + Math.random() * 160));
    }
    log.textContent = BOOT.join('\n');
    $('bootgo').hidden = false; $('bootgo').focus();
  })();
  $('bootgo').addEventListener('click', () => {
    window.SFX.init();
    $('boot').classList.add('out');
    setTimeout(() => { $('boot').classList.remove('on'); $('login').classList.add('on'); $('teamcode').focus(); }, 1000);
  });

  // ---------- login ----------
  $('loginform').addEventListener('submit', e => {
    e.preventDefault();
    const code = $('teamcode').value.trim().toUpperCase();
    if (!code) return;
    const num = parseInt((code.match(/(\d+)\s*$/) || [])[1], 10);
    station = num >= 1 && num <= 20 ? num : 7;
    const sn = $('teamname').value.trim();
    name = sn || `Station ${String(station).padStart(2, '0')}`;
    const scan = $('scan'); scan.classList.add('on');
    window.SFX.init(); window.SFX.scan();
    $('scantext').textContent = 'Scanning crew biometrics';
    setTimeout(() => { $('scantext').textContent = 'Verifying station key ' + code; }, 900);
    setTimeout(() => {
      scan.classList.add('ok'); $('scantext').textContent = `Access granted · Station ${String(station).padStart(2, '0')}`;
      window.SFX.granted();
      window.Scene.setPlate(`STATION ${String(station).padStart(2, '0')}`);
      document.querySelectorAll('.stname').forEach(el => el.textContent = name);
    }, 2200);
    setTimeout(() => { $('login').classList.add('out'); window.Scene.punch(); window.SFX.whooshBig(); }, 3300);
    setTimeout(startJourney, 4300);
  });

  // ---------- journey ----------
  const beats = [...document.querySelectorAll('.beat')];
  const railBtns = [...document.querySelectorAll('#rail button')];
  $('pods').innerHTML = D.crew.slice().sort((a, b) => a.pod - b.pod).map(c => `<div class="pod ${c.weak ? 'weak' : ''}" style="transition-delay:${c.pod * 0.08}s"><span class="n">Pod ${c.pod}</span><b>${c.name}</b><span>${c.role}</span><svg viewBox="0 0 120 34" preserveAspectRatio="none"><path d="M0 20 H30 L36 20 L40 6 L46 30 L50 14 L54 20 H120"/></svg></div>`).join('');
  $('phases').innerHTML = D.phases.map(p => `<li><i>${p.n}</i><div><b>${p.name}</b><span>${p.text}</span></div><em>${p.mins} min</em></li>`).join('');
  const lines = [...document.querySelectorAll('#b-brief .lines p')];
  const phaseEls = [...document.querySelectorAll('#phases li')];

  // Stages: Next / Back buttons fly the camera between them (no scroll-driven zoom).
  const STAGES = [
    { p: 0, next: 'Open the airlock' },
    { p: 0.22, next: 'Fly out to the Kestrel' },
    { p: 0.52, next: 'Check on the crew' },
    { p: 0.65, next: 'See the mission plan' },
    { p: 0.78, next: 'Dock with the Kestrel' },
    { p: 1, next: null }
  ];
  let stage = 0;
  lines.forEach((l, i) => l.style.transitionDelay = (0.4 + i * 0.9) + 's');
  function go(i) {
    if (i < 0 || i >= STAGES.length || window.Scene.flying) return;
    const from = STAGES[stage].p, to = STAGES[i].p;
    stage = i; window.SFX.click();
    const dur = 1800 + Math.abs(to - from) * 9000;
    window.Scene.flyTo(to, Math.min(dur, 6500));
    navUI();
  }
  function navUI() {
    $('jback').disabled = stage === 0;
    const n = STAGES[stage].next;
    $('jnext').hidden = !n; $('jnextlabel').textContent = n || '';
    $('jstep').textContent = `${stage + 1} / ${STAGES.length}`;
  }
  function startJourney() {
    $('login').classList.remove('on');
    document.body.classList.add('journey');
    window.Scene.setMode('journey');
    stage = 0; navUI();
    requestAnimationFrame(loop);
    setTimeout(() => $('jnext').focus(), 600);
  }
  $('jnext').addEventListener('click', () => go(stage + 1));
  $('jback').addEventListener('click', () => go(stage - 1));
  addEventListener('keydown', e => {
    if (!document.body.classList.contains('journey')) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === ' ' || e.key === 'Enter' && e.target === document.body) { e.preventDefault(); go(stage + 1); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); go(stage - 1); }
  });
  railBtns.forEach((b, i) => b.addEventListener('click', () => go(i)));

  const cross = [[0.04, () => { window.SFX.rumble(2.4); window.SFX.hiss(1.4); }], [0.33, () => { window.SFX.rumble(1.8); }], [0.415, () => window.SFX.whooshBig()], [0.95, () => window.SFX.granted()]];
  function loop(ts) {
    if (!document.body.classList.contains('journey')) { window.SFX.wind(0); return; }
    requestAnimationFrame(loop);
    const p = window.Scene.progress, v = window.Scene.velocity, flying = window.Scene.flying;
    beats.forEach(b => b.classList.toggle('on', !flying && p >= +b.dataset.in && p < +b.dataset.out));
    lines.forEach(l => l.classList.toggle('on', $('b-brief').classList.contains('on')));
    const mOn = $('b-mission').classList.contains('on');
    phaseEls.forEach((l, i) => l.classList.toggle('on', mOn && Math.floor(ts / 1400) % 4 === i));
    railBtns.forEach((b, i) => b.classList.toggle('on', i === stage));
    $('railfill').style.height = (p * 100) + '%';
    $('jnext').disabled = $('jback').disabled = flying;
    if (!flying) $('jback').disabled = stage === 0;
    $('vel').textContent = (v * 0.31).toFixed(2);
    $('range').textContent = Math.round(628000000 * Math.pow(1 - p, 3)).toLocaleString('en-IN');
    cross.forEach(c => { if (last < c[0] && p >= c[0]) c[1](); });
    last = p;
    window.SFX.wind(v * 0.7);
  }

  // ---------- enter bridge ----------
  $('enter').addEventListener('click', () => {
    window.SFX.whooshBig();
    $('flash').classList.add('on');
    setTimeout(() => {
      document.body.classList.remove('journey');
      window.Scene.setMode('bridge');
      $('game').classList.add('on');
      $('flash').classList.remove('on');
      window.Case.start(station, name);
    }, 450);
  });
  }
}
