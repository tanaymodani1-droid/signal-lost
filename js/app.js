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
    // straight to sign-in: no fake terminal
    $('boot').classList.remove('on'); $('login').classList.add('on'); setTimeout(() => $('teamcode').focus(), 50);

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
      $('scantext').textContent = 'Signing in…';
      setTimeout(() => {
        scan.classList.add('ok'); $('scantext').textContent = `Team ${String(station).padStart(2, '0')}`;
        window.SFX.granted();
        document.querySelectorAll('.stname').forEach(el => el.textContent = name);
      }, 700);
      setTimeout(() => { $('login').classList.add('out'); }, 1300);
      setTimeout(() => { $('login').classList.remove('on'); window.BG.set(false); window.Intro.play(enter); }, 1900);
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
