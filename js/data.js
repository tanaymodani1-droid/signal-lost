// Game content: crew, phases, puzzles, logs, endings. Answers are stored as hashes, never as plain text.
window.DATA = (() => {
  const norm = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const hash = s => { let x = 0x811c9dc5; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; } return x.toString(16).padStart(8, '0'); };
  const is = (input, ...hashes) => hashes.includes(hash(norm(input)));

  const crew = [
    { id: 'rao', name: 'Capt. Imani Rao', role: 'Commander', pod: 4 },
    { id: 'ito', name: 'Dr. Hana Ito', role: 'Medic', pod: 1 },
    { id: 'okafor', name: 'Mira Okafor', role: 'Engineer', pod: 2 },
    { id: 'sharma', name: 'Dev Sharma', role: 'Pilot', pod: 3 },
    { id: 'vasquez', name: 'Dr. Leo Vasquez', role: 'Biologist', pod: 5, weak: true }
  ];

  const phases = [
    { n: 1, name: 'The Scene', mins: 35, text: 'Search six rooms. Bag the evidence.' },
    { n: 2, name: 'The Suspects', mins: 25, text: 'Read their pulse. Spot the lies.' },
    { n: 3, name: 'The Board', mins: 25, text: 'Break the official story.' },
    { n: 4, name: 'The Accusation', mins: 20, text: 'Name the truth. Bring them home.' }
  ];

  const rooms = [
    { id: 'COCKPIT', label: 'Cockpit' }, { id: 'MEDBAY', label: 'Med Bay' }, { id: 'CRYO', label: 'Cryo' },
    { id: 'ENGINEERING', label: 'Engineering' }, { id: 'LAB', label: 'Lab' }, { id: 'HOLD', label: 'Cargo Hold' }
  ];

  const r1 = [
    { id: 'handshake', how: 'Each letter has been shifted the same number of places along the alphabet. Work out the shift, decode the message, then type the last two words.', fmt: 'Two words, like RED SKY.', tool: 'caesar', title: 'Handshake', kind: 'text', pts: 50,
      brief: 'Decode the scrambled message.',
      cipher: 'AOPZ PZ RLZAYLS. KLJR AOYLL PZ KHYR. TLK IHF OVSKZ MPCL OLHYAILHAZ.',
      check: v => is(v, 'd2086dbc', 'b0efb58d'),
      hints: ['ARIA said: “Shift by my ship’s name… count it.”', 'KESTREL has 7 letters. Shift every letter back by 7 (A becomes T).'] },
    { id: 'map', how: 'Ask ARIA in the Terminal where each room is (try “where is the cockpit?”). Tap a room label, then tap a slot to place it. Bow is the front of the ship.', title: 'Ship Map', kind: 'map', pts: 50,
      brief: 'Place the 6 rooms, front to back. Ask ARIA.',
      check: order => hash(order.join(',')) === '2bfed7ee',
      hints: ['Ask ARIA about the cockpit, the hold, cryo, the lab and engineering.', 'Bow to stern: Cockpit, then the coldest room. Engineering is last.'] },
    { id: 'freq', how: 'Press Play and watch the light: short flash = dot, long flash = dash. Use the Morse chart to turn it into a word.', fmt: 'One word.', tool: 'morse', title: 'Frequency Lock', kind: 'morse', pts: 50,
      brief: 'Decode the beeps.',
      word: 'ALIVE',
      check: v => is(v, 'aacc5ce6'),
      hints: ['It is five letters. The first is dot-dash.', '.-  .-..  ..  ...-  .  →  A L I V E'] }
  ];

  // Round 2 crew logs. day/ts give the hidden ASK ME layer (minutes as letters, ordered by mission day).
  const logs = [
    { id: 'rao', how: 'Vigenère: each letter is shifted by the matching letter of a keyword (A=0, B=1 …), and the keyword repeats. Find the keyword, decode, then type the sentence in the middle about who to trust.', fmt: 'Four words, like KEEP THE SECOND DOOR.', tool: 'vigenere', who: 'Captain Rao', kind: 'text', pts: 60, day: 416, ts: '07:11',
      brief: 'Vigenère cipher. Key: where we are.',
      cipher: 'MZ KVT APUIA ERSPVG UAPMV, HGUWN KVT FMLJH KOMWV. GWE ACCZ GEQYDPTR CIL.',
      check: v => is(v, 'ad7f7cf4', '0edb3df9'),
      hints: ['We are orbiting a moon of Jupiter.', 'Key: EUROPA. Subtract each key letter from the cipher letter, repeating the key.'],
      text: 'Day 416. The bio-alarm has not stopped. I have ordered everyone into cryo, and the Kestrel will not turn for home until the alarm is verified. I have made a second copy of ARIA to hold that line.\n\nIf the alarm proves false, trust the first voice. She will remember you.' },
    { id: 'okafor', how: 'Compare the temperatures and the bio-sensor column. Which coolant line feeds every section that is warm and reading “contamination”?', fmt: 'A line name, like C-9.', who: 'Engineer Okafor', kind: 'coolant', pts: 60, day: 412, ts: '03:01',
      brief: 'Which coolant line is faulty?',
      check: v => is(v, '8ada32b2'),
      hints: ['Bio-sensors misread above −20°C.', 'Look at the feed line for the Lab and the Cargo Hold.'],
      text: 'Day 412. Pressure drop on coolant line C-4. Everything it feeds is warming. The bio-sensors in those sections are screaming contamination, but they misread anything above minus twenty. It is not life. It is a crack.\n\nI need to tell the captain before she does something drastic.' },
    { id: 'vasquez', how: 'Watch the four slides. The sample in the hold is kept at −40°C. Describe what state it is in with one word.', fmt: 'One word.', who: 'Biologist Vasquez', kind: 'slides', pts: 60, day: 415, ts: '11:19',
      brief: 'The hold is −40°C. What state is the sample in?',
      check: v => is(v, '5fac259e'),
      hints: ['Watch the −40°C slide closely. Does anything move?', 'Alive, but asleep. Seven letters, starts with D.'],
      text: 'Day 415. It is real. Life, from under the ice. But at storage temperature it does not move, does not divide, does nothing. Dormant. Harmless in the hold.\n\nThe alarm is wrong. Nobody will listen. Everyone is going to sleep.' },
    { id: 'sharma', how: 'The memo was recorded backwards. Read it the right way round and enter the burn heading as numbers.', fmt: 'Numbers with a dash, like 123-45.', who: 'Pilot Sharma', kind: 'reversed', pts: 60, day: 418, ts: '14:05',
      brief: 'Recorded backwards. Find the heading.',
      reversed: '.ruof-eno kram ,orez-neves-owt gnidaeh nruB',
      check: v => is(v, '36b76607'),
      hints: ['Read it from the last letter to the first.', 'Heading two-seven-zero, mark one-four. Enter it as 270-14.'],
      text: 'Day 418. Engines are fine. Fuel is fine. I have plotted the burn home: heading two-seven-zero, mark one-four, the moment the window opens.\n\nThe backup AI says there is no route home. There is. I flew it in my head a hundred times.' },
    { id: 'ito', how: 'Use the five rules to work out the only valid wake order. Pick one person for each slot, first to last.', who: 'Medic Ito', kind: 'order', pts: 60, day: 417, ts: '22:13',
      brief: 'Put the pods in wake order.',
      rules: ['Dr. Ito must be awake first to monitor everyone else.', 'Mira must be awake before Dev, because the engines need checking before anyone flies.', 'The captain must not wake until the alarm is cleared, and only Mira can clear it.', 'The captain’s pod can only be opened from the cockpit.', 'Leo has the weakest vitals and must be woken last.'],
      people: [['H', 'Hana Ito'], ['M', 'Mira Okafor'], ['D', 'Dev Sharma'], ['R', 'Imani Rao'], ['L', 'Leo Vasquez']],
      check: v => is(v, 'e618e058'),
      hints: ['Who is first and who is last is given outright.', 'Someone has to be in the cockpit to open the captain’s pod.'],
      text: 'Day 417. Pod 1. I am going under last so I can wake first. Wake order, if anyone ever reads this: me, Mira, Dev, the captain, then Leo. Leo’s vitals are weak. Be gentle with him.\n\nI am alive. Whatever anyone tells you, I am alive.' }
  ];

  const coolant = [
    ['Cockpit', 'C-1', '−39°C', 'Clear'], ['Med Bay', 'C-1', '−38°C', 'Clear'], ['Cryo', 'C-3', '−41°C', 'Clear'],
    ['Lab', 'C-4', '−12°C', 'CONTAMINATION'], ['Cargo Hold', 'C-4', '−15°C', 'CONTAMINATION'], ['Engineering', 'C-2', '−36°C', 'Clear']
  ];

  const lieProof = { L1: 'okafor', L2: 'vasquez', L3: 'rao', L4: 'ito', L5: 'sharma' };

  const endings = {
    rescue: { title: 'Full Rescue', pts: 300, text: 'Pod 1 opens. Dr. Hana Ito takes her first breath in three years. Four more follow. The Kestrel turns towards a small blue dot. They are coming home.' },
    partial: { title: 'Partial Rescue', pts: 150, text: 'Four pods open. The fifth stays dark. The Kestrel comes home, one heartbeat quieter.' },
    drift: { title: 'Drift', pts: 180, text: 'The burn fires a moment too late. The window closes. The crew is safe, and asleep. Rescue in nine years.' },
    quarantine: { title: 'Quarantine', pts: 60, text: 'Authorisation accepted. Quarantine sealed. The Kestrel holds position over Europa. Forever.' },
    lost: { title: 'Signal Lost', pts: 0, text: 'No command received.' }
  };

  const rivals = ['Station 02 · Orbitals', 'Station 03 · Deep Field', 'Station 04 · Halcyon', 'Station 05 · Night Owls', 'Station 06 · Redshift', 'Station 08 · Polaris', 'Station 09 · Kepler Kids', 'Station 11 · Static', 'Station 12 · Voyager'];

  return { norm, hash, is, crew, phases, rooms, r1, logs, coolant, lieProof, endings, rivals,
    authOk: v => is(v, '4ed4333c'), authBeta: v => is(v, '93d80f5c'), purgeOk: v => is(v, '8ada32b2'),
    burnOk: v => is(v, '36b76607'), wakeOk: v => is(v, 'e618e058'), pingOk: v => is(v, 'ca52e188') };
})();
