// Network layer.
// Live: Supabase Realtime broadcast (settings in js/config.js). Two channels keep traffic low:
//   down = Mission Control -> everyone          (state, adjust, relog)
//   up   = teams / projector -> Mission Control  (team, feed, ping, hello)
// Team screens listen to "down" only and post to "up" over HTTP, so they never receive other teams' traffic.
// Mission Control and the projector listen to both.
// Demo (no settings, library missing, or ?demo in the URL): tabs on one device talk over BroadcastChannel.
window.NET = (() => {
  const handlers = {}, statusFns = [];
  const deliver = m => { if (!m || !m.type) return; (handlers[m.type] || []).forEach(f => { try { f(m.data); } catch (err) { console.error(err); } }); };
  const DOWN = { state: 1, adjust: 1, relog: 1 };
  const cfg = window.SL_CONFIG || {};
  const demo = /[?&]demo\b/.test(location.search);
  const hub = /^#(control|screen)/.test(location.hash) || /^\/control\/?$/.test(location.pathname);
  let status = 'offline';
  const setStatus = s => { if (s === status) return; status = s; statusFns.forEach(f => { try { f(s); } catch (e) { } }); };
  const api = (mode, send) => ({
    available: true, mode, send,
    get status() { return status; },
    onStatus(f) { statusFns.push(f); f(status); },
    on(type, fn) { if (mode === 'live' && !hub && !DOWN[type]) return; (handlers[type] = handlers[type] || []).push(fn); }
  });

  if (!demo && cfg.supabaseUrl && cfg.supabaseKey && window.supabase && window.supabase.createClient) {
    const sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, { auth: { persistSession: false }, realtime: { params: { eventsPerSecond: 20 } } });
    const room = cfg.room || 'signal-lost';
    const ch = {}, joined = {}, queue = { down: [], up: [] };
    const push = (name, m) => ch[name].send({ type: 'broadcast', event: 'm', payload: m });
    const join = (name, listen) => {
      if (ch[name]) return;
      ch[name] = sb.channel(`${room}-${name}`, { config: { broadcast: { self: false, ack: false } } });
      if (listen) ch[name].on('broadcast', { event: 'm' }, p => deliver(p.payload));
      ch[name].subscribe(st => {
        if (st === 'SUBSCRIBED') { joined[name] = true; queue[name].splice(0).forEach(m => push(name, m)); if (name === 'down' || hub) setStatus('live'); }
        else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') { joined[name] = false; setStatus('reconnecting'); }
      });
    };
    join('down', true);
    if (hub) join('up', true); else ch.up = sb.channel(`${room}-up`, { config: { broadcast: { self: false } } });
    let httpOk = !hub;
    window.addEventListener('beforeunload', () => { try { sb.removeAllChannels(); } catch (e) { } });
    return api('live', (type, data) => {
      const name = DOWN[type] ? 'down' : 'up', m = { type, data };
      if (name === 'up' && !hub && httpOk) {
        // team -> hub over HTTP; if that fails, join the channel and send over the socket instead
        ch.up.httpSend('m', m).catch(() => { httpOk = false; ch.up = null; join('up', false); queue.up.push(m); });
        return;
      }
      if (joined[name]) push(name, m); else queue[name].push(m);
    });
  }

  let bc = null;
  try { bc = new BroadcastChannel('signal-lost-net'); } catch (e) { }
  if (!bc) return { available: false, mode: 'off', status: 'offline', send() { }, on() { }, onStatus(f) { f('offline'); } };
  bc.onmessage = e => deliver(e.data);
  status = 'demo';
  return api('demo', (type, data) => { try { bc.postMessage({ type, data }); } catch (e) { } });
})();
