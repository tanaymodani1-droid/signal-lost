// Case Control: the organiser panel. Owns the clock and the current act, messages teams,
// watches every team's progress and adjusts scores. Broadcasts state to all team laptops.
window.Control = (() => {
  const K = window.CASE, $ = id => document.getElementById(id);
  const KEY = 'nosignal-cc-v1', PIN = String((window.SL_CONFIG || {}).gmPin || '2087');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let S = null;
  const now = () => Date.now();

  function fresh() { return { v: 1, round: 0, paused: true, roundEnd: 0, left: K.acts[0].mins * 60000, msg: null, final: false, teams: {}, feed: [] }; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
  function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return s; } catch (e) { } return null; }
  function left() { return S.paused ? S.left : Math.max(0, S.roundEnd - now()); }
  function feed(text) { S.feed.push({ t: now(), text: String(text).slice(0, 140) }); if (S.feed.length > 80) S.feed.shift(); }

  function broadcast() {
    const teams = Object.values(S.teams).map(t => ({ station: t.station, score: t.score }));
    window.NET.send('state', { round: S.round, paused: S.paused, roundEnd: S.paused ? 0 : S.roundEnd, left: left(), msg: S.msg, final: S.final, teams });
  }
  function commit() { save(); broadcast(); render(); }

  const A = {
    start(n) { S.round = n; S.paused = false; S.final = false; S.left = K.acts[n - 1].mins * 60000; S.roundEnd = now() + S.left; feed(`Act ${n} · ${K.acts[n - 1].name} started`); },
    pause() { if (S.paused) { S.roundEnd = now() + S.left; S.paused = false; feed('Clock resumed'); } else { S.left = left(); S.paused = true; feed('Clock paused'); } },
    time(ms) { if (S.paused) S.left = Math.max(0, S.left + ms); else S.roundEnd = Math.max(now(), S.roundEnd + ms); },
    msg(text) { if (!text.trim()) return; S.msg = { id: now(), text: text.trim().slice(0, 120) }; feed('Message: ' + S.msg.text); },
    final() { S.final = true; S.paused = true; S.left = 0; feed('Game ended. Teams who haven’t found Meera get “No signal”.'); },
    reset() { S = fresh(); feed('Event reset'); }
  };

  const fmt = ms => `${String(Math.floor(ms / 60000)).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
  function render() {
    $('cc-acts').innerHTML = K.acts.map(a => `<button class="btn ${S.round === a.n ? 'on' : ''}" data-start="${a.n}">Act ${a.n} · ${esc(a.name)} <small>${a.mins}m</small></button>`).join('');
    $('cc-round').textContent = S.round ? `Act ${S.round} · ${K.acts[S.round - 1].name}` : 'Not started';
    $('cc-status').textContent = S.final ? 'Over' : S.paused ? 'Paused' : 'Running';
    $('cc-status').className = 'pill ' + (S.final ? '' : S.paused ? 'warn' : 'ok');
    $('cc-pause').textContent = S.paused ? 'Resume clock' : 'Pause clock';
    const teams = Object.values(S.teams).sort((a, b) => b.score - a.score);
    $('cc-count').textContent = `${teams.length} team${teams.length === 1 ? '' : 's'}`;
    $('cc-teams').innerHTML = teams.length ? teams.map((t, i) => {
      const online = now() - (t.seen || 0) < 15000, st = String(t.station).padStart(2, '0');
      return `<tr><td>${i + 1}</td><td><span class="on-dot ${online ? 'live' : ''}"></span>${st}</td><td>${esc(t.name)}</td><td class="num">${t.score}</td><td>${t.found}/${Object.keys(K.ev).length}</td><td>${t.locks}/7</td><td>${t.sus}/5</td><td>${t.busts}/6</td><td>${t.tl ? '✓' : '·'}</td><td>${t.acc}/4</td><td>${t.ended ? esc(K.endings[t.ended].title) : t.attempts + ' tries'}</td>
        <td class="acts"><input type="number" step="10" value="10" aria-label="Points" id="pts-${t.station}"><button class="chip" data-adj="${t.station}" data-sign="1">+</button><button class="chip" data-adj="${t.station}" data-sign="-1">−</button><button class="chip" data-relog="${t.station}">Reset login</button></td></tr>`;
    }).join('') : '<tr><td colspan="12" class="empty">No teams yet. Teams appear here once they log in.</td></tr>';
    $('cc-feed').innerHTML = S.feed.slice().reverse().map(f => `<li><time>${new Date(f.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time>${esc(f.text)}</li>`).join('');
  }
  function tick() {
    $('cc-clock').textContent = fmt(left());
    $('cc-clock').classList.toggle('low', left() < 120000 && !S.paused);
    if (!S.paused && left() === 0 && !S._warned) { S._warned = true; feed(`Act ${S.round} time is up`); render(); }
    if (left() > 0) S._warned = false;
  }

  function bindNet() {
    window.NET.on('team', t => {
      if (!t || typeof t.station !== 'number') return;
      const k = 'r' + t.station, prev = S.teams[k], n = v => Math.max(0, +v || 0);
      S.teams[k] = { station: t.station, name: String(t.name || '').slice(0, 24), score: +t.score || 0, found: n(t.found), locks: n(t.locks), sus: n(t.sus), busts: n(t.busts), tl: !!t.tl, acc: n(t.acc),
        attempts: t.attempts ?? 3, ended: K.endings[t.ended] ? t.ended : null, seen: now() };
      if (!prev) feed(`${S.teams[k].name} logged in`);
      if (prev && !prev.ended && S.teams[k].ended) feed(`${S.teams[k].name}: ${K.endings[S.teams[k].ended].title}`);
      save(); render();
    });
    window.NET.on('hello', () => broadcast());
  }
  function bind() {
    $('cc').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.start) A.start(+b.dataset.start);
      else if (b.id === 'cc-pause') A.pause();
      else if (b.dataset.time) A.time(+b.dataset.time * 60000);
      else if (b.id === 'cc-final') { if (!b.dataset.armed) { b.dataset.armed = 1; b.textContent = 'Click again to end'; setTimeout(() => { delete b.dataset.armed; b.textContent = 'End the game'; }, 3000); return; } A.final(); }
      else if (b.id === 'cc-reset') { if (!b.dataset.armed) { b.dataset.armed = 1; b.textContent = 'Click again to reset'; setTimeout(() => { delete b.dataset.armed; b.textContent = 'Reset event'; }, 3000); return; } A.reset(); }
      else if (b.dataset.adj) { const st = +b.dataset.adj, v = (+$('pts-' + st).value || 0) * +b.dataset.sign; window.NET.send('adjust', { station: st, delta: v, reason: 'Adjusted by organisers' }); feed(`Station ${String(st).padStart(2, '0')} adjusted ${v > 0 ? '+' : ''}${v}`); }
      else if (b.dataset.relog) { window.NET.send('relog', { station: +b.dataset.relog }); feed(`Login reset for Station ${String(b.dataset.relog).padStart(2, '0')}`); }
      else return;
      commit();
    });
    $('cc-msgform').addEventListener('submit', e => { e.preventDefault(); A.msg($('cc-msg').value); $('cc-msg').value = ''; commit(); });
  }

  return {
    start() {
      $('control').classList.add('on');
      const go = () => {
        $('cc-pinform').hidden = true; $('cc').hidden = false;
        S = load() || fresh();
        bind(); bindNet(); commit();
        window.NET.onStatus(st => { const e = $('cc-net'); e.textContent = ({ live: 'Online', reconnecting: 'Reconnecting…', demo: 'Demo · this device only', offline: 'Offline' })[st] || st; e.className = 'pill ' + (st === 'live' ? 'ok' : st === 'demo' ? '' : 'warn'); });
        setInterval(tick, 250); tick();
        setInterval(() => { broadcast(); render(); save(); }, 3000);
      };
      $('cc-pinform').addEventListener('submit', e => { e.preventDefault(); if ($('cc-pin').value === PIN) go(); else $('cc-pinerr').hidden = false; });
      $('cc-pin').focus();
    }
  };
})();
