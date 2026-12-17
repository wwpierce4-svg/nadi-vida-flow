// Harvest Stack: an original falling-block puzzle. Pure game logic, no DOM.
window.NVStack = (() => {
  const W = 10, H = 18;
  // Seven four-cell shapes, each as its rotations (cells as [x, y] in a 4x4 box).
  const SHAPES = [
    [[[0, 1], [1, 1], [2, 1], [3, 1]], [[2, 0], [2, 1], [2, 2], [2, 3]], [[0, 2], [1, 2], [2, 2], [3, 2]], [[1, 0], [1, 1], [1, 2], [1, 3]]],
    [[[1, 0], [2, 0], [1, 1], [2, 1]]],
    [[[1, 0], [0, 1], [1, 1], [2, 1]], [[1, 0], [1, 1], [2, 1], [1, 2]], [[0, 1], [1, 1], [2, 1], [1, 2]], [[1, 0], [0, 1], [1, 1], [1, 2]]],
    [[[1, 0], [2, 0], [0, 1], [1, 1]], [[1, 0], [1, 1], [2, 1], [2, 2]], [[1, 1], [2, 1], [0, 2], [1, 2]], [[0, 0], [0, 1], [1, 1], [1, 2]]],
    [[[0, 0], [1, 0], [1, 1], [2, 1]], [[2, 0], [1, 1], [2, 1], [1, 2]], [[0, 1], [1, 1], [1, 2], [2, 2]], [[1, 0], [0, 1], [1, 1], [0, 2]]],
    [[[0, 0], [0, 1], [1, 1], [2, 1]], [[1, 0], [2, 0], [1, 1], [1, 2]], [[0, 1], [1, 1], [2, 1], [2, 2]], [[1, 0], [1, 1], [0, 2], [1, 2]]],
    [[[2, 0], [0, 1], [1, 1], [2, 1]], [[1, 0], [1, 1], [1, 2], [2, 2]], [[0, 1], [1, 1], [2, 1], [0, 2]], [[0, 0], [1, 0], [1, 1], [1, 2]]]
  ];
  const LINE_PTS = [0, 100, 300, 500, 800];

  function rng(seed) { let a = seed >>> 0 || 1; return () => { a ^= a << 13; a ^= a >>> 17; a ^= a << 5; return (a >>> 0) / 4294967296; }; }
  function bag(r) { const b = [0, 1, 2, 3, 4, 5, 6]; for (let i = 6; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }

  function cells(p) { const rs = SHAPES[p.t]; return rs[p.r % rs.length].map(([x, y]) => [x + p.x, y + p.y]); }
  function fits(st, p) { return cells(p).every(([x, y]) => x >= 0 && x < W && y < H && (y < 0 || !st.grid[y * W + x])); }

  function create(seed) {
    const r = rng(seed);
    const st = { grid: new Array(W * H).fill(0), queue: [...bag(r), ...bag(r)], r, cur: null, score: 0, lines: 0, level: 1, over: false, cleared: [] };
    spawn(st);
    return st;
  }
  function spawn(st) {
    const t = st.queue.shift(); if (st.queue.length < 7) st.queue.push(...bag(st.r));
    st.cur = { t, r: 0, x: 3, y: t === 0 ? -1 : 0 };
    if (!fits(st, st.cur)) st.over = true;
  }
  function move(st, dx) { if (st.over) return false; const p = { ...st.cur, x: st.cur.x + dx }; if (!fits(st, p)) return false; st.cur = p; return true; }
  function rotate(st, dir = 1) {
    if (st.over) return false;
    const n = SHAPES[st.cur.t].length, r = (st.cur.r + dir + n) % n;
    for (const dx of [0, -1, 1, -2, 2]) for (const dy of [0, -1]) { const p = { ...st.cur, r, x: st.cur.x + dx, y: st.cur.y + dy }; if (fits(st, p)) { st.cur = p; return true; } }
    return false;
  }
  function ghostY(st) { let y = st.cur.y; while (fits(st, { ...st.cur, y: y + 1 })) y++; return y; }
  function lock(st) {
    let topOut = false;
    cells(st.cur).forEach(([x, y]) => { if (y < 0) topOut = true; else st.grid[y * W + x] = st.cur.t + 1; });
    const full = [];
    for (let y = 0; y < H; y++) if (st.grid.slice(y * W, y * W + W).every(Boolean)) full.push(y);
    full.forEach(y => { st.grid.splice(y * W, W); st.grid.unshift(...new Array(W).fill(0)); });
    st.cleared = full;
    if (full.length) { st.score += LINE_PTS[full.length] * st.level; st.lines += full.length; st.level = 1 + Math.floor(st.lines / 10); }
    if (topOut) { st.over = true; return full.length; }
    spawn(st);
    return full.length;
  }
  // One gravity step: fall a row, or settle and return how many rows cleared.
  function tick(st) { if (st.over) return 0; if (fits(st, { ...st.cur, y: st.cur.y + 1 })) { st.cur.y++; st.cleared = []; return -1; } return lock(st); }
  function soft(st) { const r = tick(st); if (r === -1) st.score += 1; return r; }
  function hard(st) { if (st.over) return 0; const y = ghostY(st); st.score += 2 * (y - st.cur.y); st.cur.y = y; return lock(st); }
  const speed = level => Math.max(90, Math.round(800 * Math.pow(0.85, level - 1)));

  return { W, H, SHAPES, create, move, rotate, tick, soft, hard, ghostY, cells, fits, speed };
})();
