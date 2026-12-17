// Flow Puzzle engine. A grid of channel tiles forms a tree that starts at the
// centre. The player turns tiles until flow reaches every flower with no
// loose ends. Every puzzle is generated from a seed, so the daily puzzle is
// the same for everyone on the same date, and always solvable.
window.NVGame = (() => {
  const N = 1, E = 2, S = 4, W = 8;
  const DIRS = [[N, -1, 0, S], [E, 0, 1, W], [S, 1, 0, N], [W, 0, -1, E]]; // bit, dRow, dCol, opposite bit
  const rot = m => ((m << 1) | (m >> 3)) & 15; // turn a tile 90 degrees clockwise

  function rng(seedStr) {
    let h = 2166136261;
    for (const ch of seedStr) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    let a = h >>> 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  function generate(seedStr, n) {
    const rand = rng(seedStr), sol = Array(n * n).fill(0), seen = Array(n * n).fill(false);
    const src = Math.floor(n / 2) * n + Math.floor(n / 2);
    const stack = [src]; seen[src] = true;
    while (stack.length) {
      // Pick from the end most of the time (long winding channels), sometimes from anywhere (branches).
      const at = rand() < 0.7 ? stack.length - 1 : Math.floor(rand() * stack.length);
      const cell = stack[at], r = Math.floor(cell / n), c = cell % n;
      const opts = DIRS.filter(([, dr, dc]) => { const rr = r + dr, cc = c + dc; return rr >= 0 && rr < n && cc >= 0 && cc < n && !seen[rr * n + cc]; });
      if (!opts.length) { stack.splice(at, 1); continue; }
      const [bit, dr, dc, opp] = opts[Math.floor(rand() * opts.length)];
      const next = (r + dr) * n + c + dc;
      sol[cell] |= bit; sol[next] |= opp; seen[next] = true; stack.push(next);
    }
    // Scramble every tile by a random number of turns; make sure it doesn't start solved.
    let turns;
    do { turns = sol.map(() => Math.floor(rand() * 4)); } while (isSolved(apply(sol, turns), n, src));
    return { n, src, base: sol, turns };
  }
  function current(m, t) { let x = m; for (let i = 0; i < (t % 4); i++) x = rot(x); return x; }
  function apply(base, turns) { return base.map((m, i) => current(m, turns[i])); }

  // Which tiles get flow from the source, following matching connections.
  function powered(masks, n, src) {
    const on = Array(n * n).fill(false), q = [src]; on[src] = true;
    while (q.length) {
      const cell = q.shift(), r = Math.floor(cell / n), c = cell % n;
      for (const [bit, dr, dc, opp] of DIRS) {
        const rr = r + dr, cc = c + dc, nb = rr * n + cc;
        if (!(masks[cell] & bit) || rr < 0 || rr >= n || cc < 0 || cc >= n || on[nb] || !(masks[nb] & opp)) continue;
        on[nb] = true; q.push(nb);
      }
    }
    return on;
  }
  function isSolved(masks, n, src) {
    if (!powered(masks, n, src).every(Boolean)) return false;
    return masks.every((m, cell) => {
      const r = Math.floor(cell / n), c = cell % n;
      return DIRS.every(([bit, dr, dc, opp]) => {
        if (!(m & bit)) return true;
        const rr = r + dr, cc = c + dc;
        return rr >= 0 && rr < n && cc >= 0 && cc < n && (masks[rr * n + cc] & opp);
      });
    });
  }
  return { generate, current, apply, powered, isSolved, N, E, S, W };
})();
