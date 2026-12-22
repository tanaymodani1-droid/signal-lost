// Answer checks: hashes only.
window.ANS = (() => {
  const norm = s => String(s || '').toUpperCase().replace(/[^A-Z0-9,]/g, '');
  const hash = s => { let x = 0x811c9dc5; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; } return x.toString(16).padStart(8, '0'); };
  const H = new Set(["716a8526","698024ec","5fd04764","cf6489a1","29a694e9","a8767b58","2965923c","ab338005","3ab2f821","d0bb279b","72856ca6","9e645075","fe9986b5","55376860","9ba42a56","83e68799","e573c04a","4b06988a","5e4e62ff","95669eef","50b900e3","4f912188","c2ee1c84","47ba077b","4724ba39","8042af20","129f5820","d588acac","4e57bade","72ee7aef","0b10ce1e","f73c3281"]);
  return { ok: (key, val) => H.has(hash(key + '|' + norm(val))) };
})();
