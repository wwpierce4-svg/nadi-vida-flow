// Garden Match: an original swap-and-match game for Nadi Vida Flow.
// Pure logic, no DOM. Tiles: {id, t, sp, from?, born?}. t = 0..types-1,
// t = -1 for a Bloom. sp = null | 'row' | 'col' | 'burst' | 'bloom'.
window.NVMatch = (() => {
  function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const xy = (i, n) => [i % n, (i / n) | 0];

  function create(key, n = 7, types = 5) {
    const st = { n, types, g: new Array(n * n).fill(null), r: rng(hash(key)), seq: 1 };
    fill(st);
    return st;
  }
  function tile(st, t, sp = null) { return { id: st.seq++, t, sp }; }
  function fill(st) {
    const { n, g } = st;
    let tries = 0;
    do {
      for (let i = 0; i < n * n; i++) {
        let t, guard = 0;
        do { t = Math.floor(st.r() * st.types); } while (makesRun(g, n, i, t) && ++guard < 20);
        g[i] = tile(st, t);
      }
    } while (!hasMove(st) && ++tries < 50);
  }
  function makesRun(g, n, i, t) {
    const [x, y] = xy(i, n);
    if (x >= 2 && g[i - 1] && g[i - 2] && g[i - 1].t === t && g[i - 2].t === t) return true;
    if (y >= 2 && g[i - n] && g[i - 2 * n] && g[i - n].t === t && g[i - 2 * n].t === t) return true;
    return false;
  }

  function runs(g, n) {
    const out = [];
    for (let y = 0; y < n; y++) {
      let x = 0;
      while (x < n) {
        const t = g[y * n + x] ? g[y * n + x].t : -9; let e = x + 1;
        while (e < n && t >= 0 && g[y * n + e] && g[y * n + e].t === t) e++;
        if (t >= 0 && e - x >= 3) out.push({ dir: 'h', t, cells: Array.from({ length: e - x }, (_, k) => y * n + x + k) });
        x = e;
      }
    }
    for (let x = 0; x < n; x++) {
      let y = 0;
      while (y < n) {
        const t = g[y * n + x] ? g[y * n + x].t : -9; let e = y + 1;
        while (e < n && t >= 0 && g[e * n + x] && g[e * n + x].t === t) e++;
        if (t >= 0 && e - y >= 3) out.push({ dir: 'v', t, cells: Array.from({ length: e - y }, (_, k) => (y + k) * n + x) });
        y = e;
      }
    }
    return out;
  }
  function clusters(rs) {
    const groups = [];
    rs.forEach(r => {
      const hit = groups.filter(gp => r.cells.some(c => gp.cells.has(c)));
      const merged = { runs: [r], cells: new Set(r.cells), t: r.t };
      hit.forEach(h => { h.runs.forEach(x => merged.runs.push(x)); h.cells.forEach(c => merged.cells.add(c)); groups.splice(groups.indexOf(h), 1); });
      groups.push(merged);
    });
    return groups;
  }
  function hasMove(st) {
    const { n, g } = st;
    if (g.some(c => c && c.sp === 'bloom')) return true;
    for (let i = 0; i < n * n; i++) {
      const [x, y] = xy(i, n);
      for (const j of [x < n - 1 ? i + 1 : -1, y < n - 1 ? i + n : -1]) {
        if (j < 0) continue;
        if (g[i] && g[j] && g[i].sp && g[j].sp) return true;
        [g[i], g[j]] = [g[j], g[i]];
        const ok = runs(g, n).length > 0;
        [g[i], g[j]] = [g[j], g[i]];
        if (ok) return true;
      }
    }
    return false;
  }
  function shuffle(st) {
    const { g } = st; let tries = 0;
    do {
      for (let i = g.length - 1; i > 0; i--) { const j = Math.floor(st.r() * (i + 1)); [g[i], g[j]] = [g[j], g[i]]; }
    } while ((runs(g, st.n).length || !hasMove(st)) && ++tries < 100);
    if (tries >= 100) fill(st);
  }

  // Clear a set of cells, setting off any specials inside it.
  function expand(st, set, bloomType) {
    const { n, g } = st, queue = [...set], seen = new Set();
    while (queue.length) {
      const i = queue.pop(); if (seen.has(i)) continue; seen.add(i); set.add(i);
      const c = g[i]; if (!c || !c.sp) continue;
      const [x, y] = xy(i, n), add = j => { if (!seen.has(j)) queue.push(j); };
      if (c.sp === 'row') for (let k = 0; k < n; k++) add(y * n + k);
      if (c.sp === 'col') for (let k = 0; k < n; k++) add(k * n + x);
      if (c.sp === 'burst') for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < n && b < n) add(b * n + a); }
      if (c.sp === 'bloom') {
        const t = bloomType != null ? bloomType : Math.floor(st.r() * st.types);
        g.forEach((d, j) => { if (d && d.t === t) add(j); });
      }
    }
    return set;
  }
  function remove(st, set, step) {
    set.forEach(i => { const c = st.g[i]; if (!c) return; if (c.t >= 0) step.counts[c.t] = (step.counts[c.t] || 0) + 1; step.cleared.push(c.id); st.g[i] = null; });
  }
  function gravity(st) {
    const { n, g } = st;
    for (let x = 0; x < n; x++) {
      const col = []; for (let y = n - 1; y >= 0; y--) if (g[y * n + x]) col.push(g[y * n + x]);
      const missing = n - col.length;
      for (let k = 0; k < missing; k++) { const t = tile(st, Math.floor(st.r() * st.types)); t.fresh = true; col.push(t); }
      // New tiles start above the board and fall the same distance as the gap.
      for (let y = n - 1, k = 0; y >= 0; y--, k++) { const c = col[k]; if (c.fresh) { c.from = y - missing; delete c.fresh; } g[y * n + x] = c; }
    }
  }
  const snap = g => g.map(c => c && { ...c });

  function cascade(st, prefer, steps) {
    const { n, g } = st;
    for (let guard = 0; guard < 40; guard++) {
      const rs = runs(g, n); if (!rs.length) break;
      const step = { cleared: [], counts: {}, combo: steps.length, made: [] };
      const set = new Set(), births = [];
      clusters(rs).forEach(cl => {
        cl.cells.forEach(c => set.add(c));
        const long = cl.runs.reduce((a, b) => (b.cells.length > a.cells.length ? b : a));
        let sp = null;
        if (long.cells.length >= 5) sp = 'bloom';
        else if (cl.runs.some(r => r.dir === 'h') && cl.runs.some(r => r.dir === 'v')) sp = 'burst';
        else if (long.cells.length === 4) sp = long.dir === 'h' ? 'row' : 'col';
        if (sp) {
          const at = prefer.find(p => cl.cells.has(p));
          births.push({ at: at != null ? at : long.cells[1], t: sp === 'bloom' ? -1 : cl.t, sp });
        }
      });
      expand(st, set);
      remove(st, set, step);
      births.forEach(b => { const c = tile(st, b.t, b.sp); c.born = true; g[b.at] = c; step.made.push(b.sp); });
      step.mid = snap(g);
      births.forEach(b => { if (g[b.at]) delete g[b.at].born; });
      gravity(st);
      step.after = snap(g);
      g.forEach(c => { if (c) delete c.from; });
      steps.push(step);
      prefer = [];
    }
    let shuffled = false;
    if (!hasMove(st)) { shuffle(st); shuffled = true; }
    return { steps, shuffled, grid: snap(g) };
  }

  function adjacent(n, a, b) { const [ax, ay] = xy(a, n), [bx, by] = xy(b, n); return Math.abs(ax - bx) + Math.abs(ay - by) === 1; }

  // Try a swap. Returns null if not allowed (not neighbours or no match).
  function swap(st, a, b) {
    const { n, g } = st;
    if (!adjacent(n, a, b) || !g[a] || !g[b]) return null;
    const A = g[a], B = g[b];
    const steps = [];
    if (A.sp === 'bloom' || B.sp === 'bloom' || (A.sp && B.sp)) {
      [g[a], g[b]] = [g[b], g[a]];
      const step = { cleared: [], counts: {}, combo: 0, made: [] };
      let set;
      if (A.sp === 'bloom' && B.sp === 'bloom') set = new Set(g.map((_, i) => i));
      else if (A.sp === 'bloom' || B.sp === 'bloom') {
        const other = A.sp === 'bloom' ? B : A, bloomAt = A.sp === 'bloom' ? b : a;
        set = new Set([bloomAt]);
        g.forEach((c, i) => { if (c && c.t === other.t) set.add(i); });
        g[bloomAt].sp = null; // the bloom is spent on the chosen colour
        if (other.sp) g.forEach((c, i) => { if (c && c.t === other.t && !c.sp && i !== bloomAt) c.sp = other.sp; });
      } else set = new Set([a, b]);
      expand(st, set);
      remove(st, set, step);
      step.mid = snap(g); gravity(st); step.after = snap(g); g.forEach(c => { if (c) delete c.from; });
      steps.push(step);
      return cascade(st, [], steps);
    }
    [g[a], g[b]] = [g[b], g[a]];
    if (!runs(g, n).length) { [g[a], g[b]] = [g[b], g[a]]; return null; }
    return cascade(st, [a, b], steps);
  }

  // Levels are generated, so the path never runs out.
  function level(L) {
    const types = L <= 20 ? 5 : 6;
    const kinds = L <= 8 ? 2 : 3;
    const per = types === 6 ? Math.min(30, 18 + Math.floor((L - 20) / 2)) : L <= 8 ? 14 + 2 * L : Math.min(34, 14 + L);
    const goals = {};
    for (let k = 0; k < kinds; k++) goals[(L * 7 + k) % types] = per;
    const moves = MOVES[L - 1] || 46;
    return { L, types, goals, moves, key: `garden-level-${L}` };
  }
  // Move targets per level, calibrated by a greedy bot over 30 boards each:
  // the bot's 75th-percentile moves plus a little slack.
  const MOVES = [15,19,19,19,21,23,23,28,23,23,24,24,24,25,28,26,27,28,27,29,30,32,30,34,30,33,34,36,36,36,33,35,37,34,36,41,37,40,41,40,43,44,44,44,45,46,39,45,41,42,43,45,43,41,48,46,43,44,45,45];

  // Every level ends: the move limit is the 3-star target plus a little room.
  const limit = lvl => lvl.moves + Math.max(6, Math.round(lvl.moves * 0.4));
  function stars(lvl, used) { return used <= lvl.moves ? 3 : used <= lvl.moves + Math.ceil((limit(lvl) - lvl.moves) / 2) ? 2 : 1; }

  return { create, swap, runs, hasMove, adjacent, level, stars, limit, hash, rng };
})();
