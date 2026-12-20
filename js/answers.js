// Answer checks: hashes only.
window.ANS = (() => {
  const norm = s => String(s || '').toUpperCase().replace(/[^A-Z0-9,]/g, '');
  const hash = s => { let x = 0x811c9dc5; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; } return x.toString(16).padStart(8, '0'); };
  const H = new Set(["0c55b6df","f42cece0","9ec461f4","e98da67f","144ff474","25c62f69","a79136ad","4179033b","ed8b30df","ab1bcaec","d4a1e5cc","d24b0e92","67e5d8f0","24778231","b3b23f16","33ee1e57","1e7a700d","ab8c9029","f2d0cd40","6b675073","372944b4","b59ae4a9","29859acb","da4867f9","4724ba39","6263deb4","9f4abb25","073c7e59","c1d6331e","d8a02a21","ab65a04b","db5e05b0","08364254"]);
  return { ok: (key, val) => H.has(hash(key + '|' + norm(val))) };
})();
