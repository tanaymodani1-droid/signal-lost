// Event name from config, applied everywhere.
(() => { const t = (window.SL_CONFIG || {}).title; if (!t) return; document.title = t; document.querySelectorAll('[data-title]').forEach(e => e.textContent = t); })();
// Flow: boot → login → opening broadcast → the station (game). /control (or #control) is the organisers' panel.
{
  const $ = id => document.getElementById(id);
  let station = 7, name = 'Team 07';
  window.BG.init($('bg'));

  addEventListener('hashchange', () => location.reload());
  const route = /^\/control\/?$/.test(location.pathname) ? 'control' : location.hash.slice(1);
  if (route === 'control') {
    $('boot').classList.remove('on');
    document.querySelectorAll('.boot-inner').forEach(e => e.remove());
    window.Control.start();
  } else {
    // ---------- boot ----------
    const BOOT = [
      'PULSE 24  //  NEWSROOM SYSTEMS',
      'Playout ........................... ok',
      'Studio A .......................... ok',
      'Transmitter ....................... NO SIGNAL',
      'Incident .......................... 21:07',
      'Missing ........................... MEERA KAPOOR',
      'People in the building ............ 5',
      'Status: CASE OPEN'
    ];
    (async () => {
      const log = $('bootlog');
      for (let i = 0; i < BOOT.length; i++) {
        const line = BOOT[i];
        for (let j = 0; j <= line.length; j += 6) { log.textContent = BOOT.slice(0, i).join('\n') + (i ? '\n' : '') + line.slice(0, j); await new Promise(r => setTimeout(r, 8)); }
        $('bootbar').style.width = ((i + 1) / BOOT.length * 100) + '%';
        await new Promise(r => setTimeout(r, 110 + Math.random() * 150));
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
      name = sn || `Team ${String(station).padStart(2, '0')}`;
      const scan = $('scan'); scan.classList.add('on');
      window.SFX.init(); window.SFX.scan();
      $('scantext').textContent = 'Checking credentials';
      setTimeout(() => { $('scantext').textContent = 'Team code ' + code; }, 900);
      setTimeout(() => {
        scan.classList.add('ok'); $('scantext').textContent = `Access granted · Team ${String(station).padStart(2, '0')}`;
        window.SFX.granted();
        document.querySelectorAll('.stname').forEach(el => el.textContent = name);
      }, 2000);
      setTimeout(() => { $('login').classList.add('out'); window.SFX.whooshBig(); }, 2900);
      setTimeout(() => { $('login').classList.remove('on'); window.BG.set(false); window.Intro.play(enter); }, 3700);
    });

    // ---------- into the station ----------
    function enter() {
      window.SFX.whooshBig();
      $('flash').classList.add('on');
      setTimeout(() => {
        $('game').classList.add('on');
        $('flash').classList.remove('on');
        window.Case.start(station, name);
      }, 450);
    }
  }
}
