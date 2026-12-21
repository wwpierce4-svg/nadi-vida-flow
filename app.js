(() => {
  const C = window.NV_CONTENT, Cy = window.NVCycle, Store = window.NVStore;
  const METRICS = ['Energy', 'Mood', 'Focus', 'Capacity'];
  const PHASE_COLOR = { Menstrual: 'var(--menstrual)', Follicular: 'var(--follicular)', Ovulatory: 'var(--ovulatory)', Luteal: 'var(--luteal)', 'Week 1': 'var(--menstrual)', 'Week 2': 'var(--follicular)', 'Week 3': 'var(--ovulatory)', 'Week 4': 'var(--luteal)', 'Any phase': '#A89886' };
  const $ = s => document.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const screen = $('#screen'), tabs = $('#tabs'), sheet = $('#sheet'), sheetBody = $('#sheet-body');

  let lastView = '';
  let S = null, tab = 'today', flash = '', reveal = null, grewToday = false;
  const paid = () => S.plan !== 'seed';
  const circle = () => S.plan === 'circle';
  const RECIPES = !C.flags || C.flags.recipes !== false;
  const PLAN_NAME = { seed: 'Seed', flow: 'Flow', circle: 'Circle' };
  const persist = () => Store.save(S);
  const todayIso = () => Cy.today();
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hash = s => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };

  // Two neighbouring hues per phase, for the sky band behind the greeting.
  const PHASE_GRAD = { Menstrual: ['#F6D6CC', '#FCF0EA'], Follicular: ['#D8E9D2', '#F2F8EE'], Ovulatory: ['#F8DCC0', '#FDF1E4'], Luteal: ['#E4D6EE', '#F6F0F9'] };
  const WEEK_PHASE = { 'Week 1': 'Menstrual', 'Week 2': 'Follicular', 'Week 3': 'Ovulatory', 'Week 4': 'Luteal' };
  const gradFor = lab => PHASE_GRAD[WEEK_PHASE[lab] || lab] || PHASE_GRAD.Luteal;
  const colorOn = d => PHASE_COLOR[Cy.label(S.profile, d)];

  // ---------- shared pieces ----------
  // A ring of every day in the cycle, coloured by phase, with today glowing.
  function cycleRing(p, d) {
    const len = p.length || 28, now = Cy.cycleDay(p, d), R = 50, C0 = 64, ink = PHASE_COLOR[Cy.label(p, d)];
    const start = Cy.addDays(d, 1 - now);
    const dots = Array.from({ length: len }, (_, i) => {
      const a = (i / len) * Math.PI * 2 - Math.PI / 2, x = C0 + R * Math.cos(a), y = C0 + R * Math.sin(a);
      const day = Cy.addDays(start, i), on = i + 1 === now, past = i + 1 < now;
      return on
        ? `<circle class="pulse" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9" fill="${ink}" fill-opacity=".18"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5.5" fill="${ink}"/>`
        : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${past ? 3.6 : 3}" fill="${ink}" fill-opacity="${past ? 0.75 : 0.22}"/>`;
    }).join('');
    return `<svg class="ring" width="128" height="128" viewBox="0 0 128 128" role="img" aria-label="Day ${now} of ${len}">${dots}
      <text x="64" y="64" text-anchor="middle" font-family="Montserrat,sans-serif" font-weight="500" font-size="28" fill="#006878">${now}</text>
      <text x="64" y="82" text-anchor="middle" font-family="Lora,serif" font-size="12" fill="#6B5F52">of ${len} days</text></svg>`;
  }

  // Where today sits in the loop: proportional phase segments with a "now" marker.
  // Boundaries are calendar estimates for reflection, never predictions.
  function timingStrip(p, d) {
    const len = p.length || 28, now = Cy.cycleDay(p, d), start = Cy.addDays(d, 1 - now);
    const segs = [];
    for (let i = 0; i < len; i++) {
      const lab = Cy.label(p, Cy.addDays(start, i));
      if (segs.length && segs[segs.length - 1].lab === lab) segs[segs.length - 1].n++; else segs.push({ lab, n: 1, from: i + 1 });
    }
    const k = segs.findIndex(s => now >= s.from && now < s.from + s.n), cur = segs[k], nxt = segs[(k + 1) % segs.length];
    const left = cur.from + cur.n - now, inDay = now - cur.from + 1;
    const pct = ((now - 0.5) / len * 100).toFixed(2);
    return `<section class="timing" aria-label="Where today sits in your ${p.mode === 'rhythm' ? 'loop' : 'cycle'}">
      <div class="row"><p class="label">Your timing</p><span class="quiet">estimate</span></div>
      <div class="tl" style="--at:${pct}%">${segs.map((s, i) => `<i class="${i === k ? 'on' : ''}" style="flex:${s.n};--c:${PHASE_COLOR[s.lab]};--i:${i}" title="${esc(s.lab)}"></i>`).join('')}<b class="now" aria-hidden="true"></b></div>
      <div class="tl-text"><span><b>${esc(cur.lab)}</b> · day ${inDay} of about ${cur.n}</span><span class="quiet">${esc(nxt.lab)} in about ${left} ${left === 1 ? 'day' : 'days'}</span></div>
    </section>`;
  }

  // The Rhythm Garden: one plant per check-in day. Taller plants on higher-
  // energy days, flowers in the colour of that day's phase. Nothing ever wilts.
  function gardenScene() {
    const days = Object.keys(S.checkins).sort().slice(-24), d = todayIso();
    const n = days.length, W = 340;
    const plants = days.map((day, i) => {
      const h = hash(day), ck = S.checkins[day];
      const x = n === 1 ? W / 2 : 22 + (i / Math.max(1, n - 1)) * (W - 44) + ((h % 9) - 4);
      const tall = 34 + (ck.Energy || 3) * 11 + (h % 10);
      const base = 128 - (h % 6), top = base - tall, col = colorOn(day);
      const full = METRICS.filter(m => ck[m]).length >= 3 || ck.note;
      const lean = ((h >> 3) % 7) - 3, dir = h % 2 ? 1 : -1;
      const flower = full
        ? [0, 72, 144, 216, 288].map(a => `<ellipse cx="${x + lean}" cy="${top - 7}" rx="5" ry="8.5" fill="${col}" transform="rotate(${a + (h % 40)} ${x + lean} ${top})"/>`).join('') + `<circle cx="${x + lean}" cy="${top}" r="3.6" fill="#F3D9A4"/>`
        : `<ellipse cx="${x + lean}" cy="${top}" rx="4.5" ry="6.5" fill="${col}"/>`;
      return `<g class="${day === d && grewToday ? 'sprout' : ''}" style="transform-origin:${x}px ${base}px">
        <path d="M${x} ${base}Q${x + lean * 2} ${(base + top) / 2} ${x + lean} ${top}" stroke="#5E7B55" stroke-width="2.4" fill="none" stroke-linecap="round"/>
        <path d="M${x + lean * 0.6} ${base - tall * 0.42}c${dir * 12} -3 ${dir * 17} -11 ${dir * 17} -18c${-dir * 9} 0 ${-dir * 16} 7 ${-dir * 17} 18z" fill="#8FAE84"/>
        ${tall > 64 ? `<path d="M${x + lean * 0.8} ${base - tall * 0.66}c${-dir * 10} -2 ${-dir * 14} -9 ${-dir * 14} -15c${dir * 8} 0 ${dir * 13} 6 ${dir * 14} 15z" fill="#A8BFA3"/>` : ''}
        ${flower}</g>`;
    }).join('');
    const ms = Math.min(S.seeds || 0, 14);
    const moon = Array.from({ length: ms }, (_, i) => {
      const x = Math.round(28 + ((i * 0.618) % 1) * (W - 56)), y = 136 - (i % 3) * 3;
      return `<g class="moonf"><path d="M${x} ${y + 12}V${y}" stroke="#5E7B55" stroke-width="2"/>${[0, 60, 120, 180, 240, 300].map(a => `<ellipse cx="${x}" cy="${y - 6}" rx="4" ry="6.5" fill="#E9B949" transform="rotate(${a} ${x} ${y})"/>`).join('')}<circle cx="${x}" cy="${y}" r="3" fill="#FFF7E2"/></g>`;
    }).join('');
    const seed = n ? '' : `<ellipse cx="170" cy="122" rx="7" ry="5" fill="#8C6E4A"/><path d="M170 118q-2-10 6-14" stroke="#5E7B55" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
    return `<svg viewBox="0 0 ${W} 150" width="100%" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Rhythm Garden with ${n} plants">
      <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F3E8D2"/><stop offset="1" stop-color="#E7EDDD"/></linearGradient></defs>
      <rect width="${W}" height="150" rx="18" fill="url(#sky)"/>
      <image href="art/garden.webp" x="0" y="-41" width="${W}" height="191" preserveAspectRatio="xMidYMax slice"/>
      <path d="M0 132Q110 122 200 130T340 128V150H0z" fill="#9FB58A" fill-opacity=".35"/>
      ${seed}${plants}${moon}</svg>`;
  }

  // A small illustrated bowl in the recipe's phase colour.
  function bowl(phase, size = 44) {
    const c = PHASE_COLOR[phase] || '#A89886';
    return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true" style="flex:none">
      <circle cx="24" cy="24" r="23" fill="${c}" fill-opacity=".16"/>
      <ellipse cx="24" cy="22" rx="15" ry="6" fill="${c}"/>
      <circle cx="18" cy="20" r="3" fill="#F3D9A4"/><circle cx="27" cy="19" r="2.4" fill="#8FAE84"/><circle cx="31" cy="22" r="2" fill="#FFF8EC"/><circle cx="22" cy="23" r="1.6" fill="#FFF8EC"/>
      <path d="M8 23h32c0 9-7 15-16 15S8 32 8 23z" fill="#FFF8EC" stroke="${c}" stroke-width="1.6"/>
      <path d="M14 29q10 4 20 0" stroke="${c}" stroke-opacity=".5" stroke-width="1.4" fill="none"/></svg>`;
  }

  // A painted dish for a recipe, on a soft circle in its phase colour.
  const LOCKED_ART = { 'Cardamom tahini hot chocolate': 'lk-hotchoc', 'Roasted tomato white bean soup': 'lk-tomato', 'Herby green goddess grain bowl': 'lk-goddess', 'Chilled cucumber yoghurt soup': 'lk-cucumber' };
  function dish(r, size = 52) {
    const id = r.id || LOCKED_ART[r.name];
    if (!id) return bowl(r.phase, size);
    return `<span class="dish" style="--dish:${PHASE_COLOR[r.phase] || '#A89886'};width:${size}px;height:${size}px"><img src="art/recipes/${id}.webp" alt="" width="${size}" height="${size}" loading="lazy" decoding="async"></span>`;
  }
  const HEADER_ART = { Menstrual: 'menstrual', Follicular: 'follicular', Ovulatory: 'ovulatory', Luteal: 'luteal', 'Week 1': 'menstrual', 'Week 2': 'follicular', 'Week 3': 'ovulatory', 'Week 4': 'luteal' };

  // Petals that burst out of a tapped button. Off under reduced motion.
  function burst(el, color) {
    if (navigator.vibrate) try { navigator.vibrate(12); } catch { /* not supported */ }
    if (calm() || !el) return;
    const r = el.getBoundingClientRect(), box = document.createElement('div');
    box.className = 'burst'; box.style.left = r.left + r.width / 2 + 'px'; box.style.top = r.top + r.height / 2 + 'px';
    const cols = [color, '#F3D9A4', '#A8BFA3', color];
    box.innerHTML = Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2, dist = 34 + (i % 3) * 14;
      return `<i style="--dx:${(Math.cos(a) * dist).toFixed(0)}px;--dy:${(Math.sin(a) * dist).toFixed(0)}px;--r:${i * 37}deg;background:${cols[i % 4]}"></i>`;
    }).join('');
    document.body.appendChild(box); setTimeout(() => box.remove(), 900);
  }

  function badge(title) {
    return `<svg width="96" height="96" viewBox="0 0 96 96" aria-hidden="true" class="pop">
      ${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<ellipse cx="48" cy="22" rx="10" ry="18" fill="${a % 90 ? '#A8BFA3' : '#A94C47'}" fill-opacity=".85" transform="rotate(${a} 48 48)"/>`).join('')}
      <circle cx="48" cy="48" r="20" fill="#3F6F68"/><circle cx="48" cy="48" r="8" fill="#F3D9A4"/></svg>
      <h2>${esc(title)}</h2>`;
  }
  function deckSheet() {
    const have = new Set(S.cards || []);
    openSheet(`<h2>Your Rhythm Cards</h2><p class="quiet">${have.size} of ${C.deck.length} collected. A new one appears with each day's first check-in, and you keep every one.</p>
      <div class="deck">${C.deck.map(c => have.has(c.id)
        ? `<div class="rcard"><span class="label">${esc(c.kind)}</span><p>${esc(c.text)}</p><span class="acts">${saveBtn('c:' + c.id)}${shareBtn('c:' + c.id)}</span></div>`
        : '<div class="rcard back" aria-label="Not found yet"></div>').join('')}</div>`);
  }
  function bars(rows) {
    return rows.map(r => `<div class="row"><span style="width:92px;font-size:14px">${esc(r.name)}</span><div class="bar"><i data-w="${r.val ? r.val / 5 * 100 : 0}" style="width:0;background:${PHASE_COLOR[r.name]}"></i></div><span style="width:30px;text-align:right;font-size:13px">${r.val ? r.val.toFixed(1) : ''}</span></div>`).join('');
  }
  function averages(metric, dates) {
    return Cy.buckets(S.profile).map(name => {
      const vals = dates.filter(d => Cy.bucket(S.profile, d) === name).map(d => S.checkins[d][metric]).filter(Boolean);
      return { name, val: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0 };
    });
  }
  function lockedBlock(title) {
    return `<div class="locked"><div class="card blur" aria-hidden="true">${bars(Cy.buckets(S.profile).map((name, i) => ({ name, val: [2.4, 3.6, 4.1, 2.8][i] })))}</div>
      <div class="over"><h3>${esc(title)}</h3><button class="primary" data-go="plans">Unlock with Flow</button></div></div>`;
  }
  function openSheet(html) { sheetBody.innerHTML = html + '<button class="ghost" data-close>Close</button>'; sheet.showModal(); }
  function supportHtml() {
    return `<h2>When to seek support</h2><p>This app is for reflection and general wellness. It is not medical advice. Please talk to a doctor, nurse or other clinician if you notice:</p>
      <ul class="clean">${C.support.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
      <p>If you are in crisis or might be in danger, call your local emergency number. In the US you can call or text 988.</p>`;
  }


  // ---------- saving, collections and sharing (all on this device) ----------
  const ICON_SAVE = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h12a1 1 0 0 1 1 1V21l-7-4.2L5 21V4.5a1 1 0 0 1 1-1z" fill="currentColor" fill-opacity="var(--fill,0)" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  const ICON_SHARE = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.5M7.5 8 12 3.5 16.5 8M5 12.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-6.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const DEFAULT_COLS = ['Try next', 'Comfort food', 'Words I needed'];
  function sv() { if (!S.saved || !Array.isArray(S.saved.items)) S.saved = { cols: [...DEFAULT_COLS], items: [] }; return S.saved; }
  const isSaved = k => sv().items.some(x => x.k === k);
  function itemOf(k) {
    const [type, id] = k.split(':');
    if (type === 'r' && !RECIPES) return null;
    if (type === 'r') { const r = C.recipes.find(x => x.id === id) || C.lockedRecipes.find(x => x.id === id); return r && { type, r, title: r.name, sub: `${r.phase} · about ${r.cal} cal`, phase: r.phase }; }
    if (type === 'c') { const c = C.deck.find(x => x.id === id); return c && { type, title: c.text, sub: c.kind, label: 'Rhythm Card · ' + c.kind }; }
    if (type === 's') { const l = (S.scores && S.scores.last[id]) || null; return l && { type, title: `${fmt(l.score)} points`, sub: l.label, label: l.label, score: l.score }; }
    if (type === 'f') { const f = C.facts[Number(id)]; return f && { type, title: f.text, sub: 'Fact · evidence: ' + f.evidence, label: 'Fact card' }; }
    return null;
  }
  function saveBtn(k, extra = '') {
    const on = isSaved(k);
    return `<button class="iconbtn savebtn ${extra}" data-save="${k}" aria-pressed="${on}" aria-label="${on ? 'Saved. Change collection' : 'Save'}">${ICON_SAVE}</button>`;
  }
  const shareBtn = (k, extra = '') => `<button class="iconbtn sharebtn ${extra}" data-share="${k}" aria-label="Share as an image">${ICON_SHARE}</button>`;
  function saveSheet(k) {
    const S2 = sv(), cur = S2.items.find(x => x.k === k), it = itemOf(k); if (!it) return;
    openSheet(`<h2>Save to a collection</h2><p class="quiet">${esc(it.title.length > 80 ? it.title.slice(0, 78) + '…' : it.title)}</p>
      <div class="cols">${S2.cols.map(c => `<button class="colpick" data-save-to="${esc(c)}" data-k="${k}" aria-pressed="${cur && cur.col === c}">${esc(c)}<span class="quiet">${S2.items.filter(x => x.col === c).length}</span></button>`).join('')}</div>
      <form class="newcol" data-k="${k}"><label class="sr-only" for="newcol">New collection name</label><input id="newcol" maxlength="30" placeholder="New collection" autocomplete="off"><button class="primary" type="submit">Create</button></form>
      ${cur ? `<button class="ghost" data-unsave="${k}">Remove from ${esc(cur.col)}</button>` : ''}`);
  }
  function doSave(k, col, el) {
    const S2 = sv(); col = col.trim().slice(0, 30); if (!col) return;
    if (!S2.cols.includes(col)) S2.cols.push(col);
    S2.items = S2.items.filter(x => x.k !== k); S2.items.unshift({ k, col, at: Date.now() });
    persist(); burst(el, '#3F6F68'); sheet.close(); toast(`Saved to ${col}`); render();
  }
  function toast(msg) {
    let t = document.querySelector('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
    t.textContent = msg; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
    clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 2200);
  }
  function thumb(k) {
    const it = itemOf(k); if (!it) return '<i></i>';
    return it.type === 'r' ? `<i style="background:color-mix(in srgb,${PHASE_COLOR[it.phase]} 14%,#FFFCF7)"><img src="art/recipes/${it.r.id}.webp" alt=""></i>` : `<i class="tx ${it.type}"><span>${esc(it.title.slice(0, 48))}</span></i>`;
  }
  function collectionsHtml() {
    const S2 = { ...sv(), items: sv().items.filter(x => itemOf(x.k)) }, used = S2.cols.filter(c => S2.items.some(x => x.col === c));
    if (!S2.items.length) return `<section class="card"><h2>Your collections</h2><p class="quiet">Tap the save mark on ${RECIPES ? 'a recipe, ' : ''}a Rhythm Card or a fact to keep it here. Make your own collections, like "Luteal comfort" or "Try next week".</p></section>`;
    return `<section class="card"><div class="row"><h2>Your collections</h2><span class="quiet">${S2.items.length} saved</span></div>
      <div class="boards" data-snap>${used.map(c => { const its = S2.items.filter(x => x.col === c); return `<button class="board-tile" data-col="${esc(c)}"><span class="mosaic">${[0, 1, 2].map(i => its[i] ? thumb(its[i].k) : '<i></i>').join('')}</span><b>${esc(c)}</b><span class="quiet">${its.length} ${its.length === 1 ? 'item' : 'items'}</span></button>`; }).join('')}</div>${used.length > 2 ? `<div class="snapdots" aria-hidden="true">${used.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : ''}</section>`;
  }
  function colSheet(c) {
    const its = sv().items.filter(x => x.col === c).map(x => [x.k, itemOf(x.k)]).filter(x => x[1]);
    openSheet(`<h2>${esc(c)}</h2><p class="quiet">${its.length} saved on this phone</p>
      <div class="colitems">${its.map(([k, it]) => it.type === 'r'
        ? `<div class="ci"><button class="recipe" data-recipe="${it.r.id}">${dish(it.r, 52)}<span style="flex:1"><h3>${esc(it.title)}</h3><span class="quiet">${esc(it.sub)}</span></span></button>${shareBtn(k)}</div>`
        : `<div class="ci"><div class="rcard"><span class="label">${esc(it.label)}</span><p>${esc(it.title)}</p></div><div class="ci-acts">${saveBtn(k)}${shareBtn(k)}</div></div>`).join('')}</div>`);
  }

  // Draws a saved item as a 1080 x 1350 image and hands it to the phone's share sheet.
  const loadImg = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  function wrap(ctx, text, maxW) {
    const words = text.split(' '), lines = []; let line = '';
    for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
    if (line) lines.push(line); return lines;
  }
  async function shareCard(k) {
    const it = itemOf(k); if (!it) return;
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const x = cv.getContext('2d'), ink = '#0F5F66', teal = '#167377';
    const phase = it.phase || Cy.label(S.profile, todayIso()), head = HEADER_ART[phase] || 'follicular';
    x.fillStyle = '#F7F1E6'; x.fillRect(0, 0, W, H);
    const bg = await loadImg(`art/headers/${head}.webp`);
    if (bg) { const h = W * bg.height / bg.width; x.globalAlpha = .9; x.drawImage(bg, 0, 0, W, h); x.globalAlpha = 1; const g = x.createLinearGradient(0, h * .45, 0, h); g.addColorStop(0, 'rgba(247,241,230,0)'); g.addColorStop(1, '#F7F1E6'); x.fillStyle = g; x.fillRect(0, 0, W, h + 2); }
    x.textAlign = 'center';
    if (it.type === 'r') {
      const im = await loadImg(`art/recipes/${it.r.id}.webp`); if (im) { x.save(); x.beginPath(); x.roundRect(W / 2 - 320, 150, 640, 640, 24); x.clip(); x.drawImage(im, W / 2 - 320, 150, 640, 640); x.restore(); }
      x.fillStyle = ink; x.font = '500 66px Montserrat, sans-serif';
      wrap(x, it.title, 880).forEach((l, i) => x.fillText(l, W / 2, 890 + i * 90));
      x.fillStyle = '#6B5F52'; x.font = '40px Lora, Georgia, serif'; x.fillText(`${it.r.phase} · about ${it.r.cal} cal · ${it.r.mins} min`, W / 2, 1080);
    } else if (it.type === 's') {
      x.fillStyle = 'rgba(255,252,247,.94)'; x.beginPath(); x.roundRect(90, 300, 900, 760, 48); x.fill();
      x.fillStyle = teal; x.font = '500 30px Montserrat, sans-serif'; x.fillText(it.label.toUpperCase(), W / 2, 420);
      x.fillStyle = ink; x.font = '500 160px Montserrat, sans-serif'; x.fillText(fmt(it.score), W / 2, 700);
      x.fillStyle = '#6B5F52'; x.font = 'italic 40px Lora, Georgia, serif'; x.fillText('points, at my own pace', W / 2, 800);
    } else {
      x.fillStyle = 'rgba(255,252,247,.94)'; x.beginPath(); x.roundRect(90, 300, 900, 760, 48); x.fill();
      x.fillStyle = teal; x.font = '600 34px Montserrat, sans-serif'; x.fillText(it.label.toUpperCase(), W / 2, 400);
      x.fillStyle = ink; x.font = 'italic 56px Lora, Georgia, serif';
      const lines = wrap(x, it.title, 760), top = 680 - (lines.length - 1) * 42;
      lines.forEach((l, i) => x.fillText(l, W / 2, top + i * 84));
    }
    const mk = await loadImg('art/logo-mark.webp'); if (mk) x.drawImage(mk, W / 2 - 63, 1116, 126, 70);
    x.fillStyle = teal; x.font = '500 30px Montserrat, sans-serif'; if ('letterSpacing' in x) x.letterSpacing = '8px'; x.fillText('NADI VIDA FLOW', W / 2, 1220); if ('letterSpacing' in x) x.letterSpacing = '0px';
    x.fillStyle = '#6B5F52'; x.font = 'italic 32px Lora, Georgia, serif'; x.fillText('Whole food. Whole cycle. Whole self.', W / 2, 1272);
    const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
    const file = new File([blob], `nadi-vida-${k.replace(':', '-')}.png`, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Nadi Vida Flow' }); } catch { /* cancelled */ }
      return;
    }
    const url = URL.createObjectURL(blob);
    openSheet(`<h2>Share this</h2><img class="share-prev" src="${url}" alt="${esc(it.title)}"><p class="quiet">Your phone's share menu isn't available here. Save the image and post it anywhere.</p><a class="primary btnlink" href="${url}" download="${file.name}">Save image</a>`);
  }

  // ---------- onboarding ----------
  function onboarding() {
    tabs.hidden = true;
    const p = S.profile || { name: '', mode: 'cycle', start: todayIso(), length: 28 };
    screen.innerHTML = `
      <div class="arch-hero" aria-hidden="true">
        <img class="sprig l" src="art/deco/sprig.svg" alt=""><img class="sprig r" src="art/deco/sprig.svg" alt=""><img class="lotus-line" src="art/deco/lotus-line.svg" alt="">
        <div class="arch"><img src="art/welcome.webp" alt="" width="1000" height="750"></div>
      </div>
      <div class="logo-stage"><h1 class="sr-only">Welcome to Nadi Vida Flow</h1><span class="ripples" aria-hidden="true"><i></i><i></i><i></i></span><img class="brand-logo" src="art/logo.webp" alt="Nadi Vida, Flow of Life" width="640" height="514"></div>
      <section class="card ornate welcome-quote"><h2>You're not inconsistent. You're rhythmic.</h2><p>Check in for a minute a day and watch your own pattern take shape.</p></section>
      <form id="ob" class="card">
        <label>What should we call you? (optional)<input id="ob-name" class="pill-input" value="${esc(p.name)}" autocomplete="given-name" placeholder="Your name or nickname"></label>
        <div class="beads-preview" aria-hidden="true"><p class="label">Today · 1 minute check-in</p><div class="beads">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((dn, i) => `<span class="${i === (new Date().getDay() + 6) % 7 ? 'now' : ''}"><i></i>${dn}</span>`).join('')}</div><p class="quiet">One minute a day to find your rhythm</p></div>
        <fieldset style="border:0;padding:0;margin:0;display:flex;flex-direction:column;gap:8px">
          <legend class="label" style="margin-bottom:6px">How do you want to follow your rhythm?</legend>
          <label class="choice"><input type="radio" name="mode" value="cycle" ${p.mode === 'cycle' ? 'checked' : ''}> By my menstrual cycle</label>
          <label class="choice"><input type="radio" name="mode" value="rhythm" ${p.mode === 'rhythm' ? 'checked' : ''}> Rhythm mode, a 28-day loop (no period needed)</label>
        </fieldset>
        <label><span id="ob-start-label">First day of your last period</span><input id="ob-start" type="date" value="${esc(p.start)}" max="${todayIso()}" required></label>
        <label>Usual cycle length in days<input id="ob-len" type="number" min="20" max="45" value="${esc(p.length)}" required></label>
        <label class="choice"><input id="ob-age" type="checkbox" required ${S.profile ? 'checked' : ''}> I am 18 or older</label>
        <p class="note">Your check-ins stay on this phone. We never see your cycle, moods or notes.</p>
        <button class="primary" type="submit">${S.profile ? 'Save changes' : 'Begin your flow <span aria-hidden="true">→</span>'}</button>
      </form>`;
    const sync = () => {
      const rhythm = screen.querySelector('input[name=mode]:checked').value === 'rhythm';
      $('#ob-start-label').textContent = rhythm ? 'When should your loop start?' : 'First day of your last period';
    };
    screen.querySelectorAll('input[name=mode]').forEach(r => r.addEventListener('change', sync)); sync();
    $('#ob').addEventListener('submit', e => {
      e.preventDefault();
      const len = Math.min(45, Math.max(20, Number($('#ob-len').value) || 28));
      S.profile = { name: $('#ob-name').value.trim().slice(0, 40), mode: screen.querySelector('input[name=mode]:checked').value, start: $('#ob-start').value || todayIso(), length: len };
      persist(); go('today');
    });
  }

  // ---------- screens ----------
  function today() {
    const d = todayIso(), p = S.profile, ck = S.checkins[d] || {};
    const n = Cy.daysBetween(p.start, d), lab = Cy.label(p, d), [g1, g2] = gradFor(lab);
    const prompt = C.prompts[((n % C.prompts.length) + C.prompts.length) % C.prompts.length];
    const fact = C.facts[((n % C.facts.length) + C.facts.length) % C.facts.length];
    const ph = Cy.phase(p, d), pool = (paid() ? C.recipes.concat(C.lockedRecipes) : C.recipes).filter(r => p.mode === 'rhythm' || r.phase === ph || r.phase === 'Any phase');
    const recipe = pool[((n % pool.length) + pool.length) % pool.length];
    const days = Object.keys(S.checkins).sort(), count = days.length, last = days.filter(x => x < d).pop();
    const resting = count && !S.checkins[d] && last && Cy.daysBetween(last, d) > 1;
    const next = C.milestones.find(m => m.at > count);
    const hour = new Date().getHours(), greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    const lens = C.lenses[prompt.lens], have = (S.cards || []).length;
    screen.innerHTML = `
      <header class="sky" style="background:${HEADER_ART[lab] ? `url(art/headers/${HEADER_ART[lab]}.webp) right center/cover no-repeat,` : ''}linear-gradient(160deg,${g1},${g2});--ph:${PHASE_COLOR[lab]}">
        <div class="sky-text">
          <p class="sky-label">${esc(Cy.parse(d).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }))}</p>
          <h1>${greet}${p.name ? ',<br>' + esc(p.name) : ''}</h1>
          <span class="glass">${esc(lab)}${p.mode === 'rhythm' ? '' : ' phase'}</span>
        </div>
        ${cycleRing(p, d)}
      </header>
      ${timingStrip(p, d)}
      <section class="card" aria-labelledby="ci">
        <div class="row"><h2 id="ci">60-second check-in</h2><span class="quiet">optional</span></div>
        ${METRICS.map(m => `<div class="row"><span class="metric">${m}</span><div class="dots" role="group" aria-label="${m}">${[1, 2, 3, 4, 5].map(v => `<button class="dot" data-m="${m}" data-v="${v}" aria-pressed="${ck[m] === v}" aria-label="${m} ${v} of 5" style="--ph:${PHASE_COLOR[lab]}">${v}</button>`).join('')}</div></div>`).join('')}
        <label>One line about today<textarea id="ci-note" maxlength="280" placeholder="Slept badly, but the walk helped.">${esc(ck.note || '')}</textarea></label>
        ${flash ? `<p class="note" role="status">${esc(flash)}</p>` : ''}
      </section>
      <section class="card garden">
        ${gardenScene()}
        <div class="row"><h2>Rhythm Garden</h2><span class="quiet">${count} ${count === 1 ? 'plant' : 'plants'}${S.seeds ? ` · ${S.seeds} golden` : ''}</span></div>
        <p class="quiet">${resting ? 'Your garden rested while you were away. Nothing wilted.' : count ? `Each check-in grows a plant in today's colour.${next ? ` ${next.at - count} more until "${esc(next.title)}".` : ''}` : 'Your first check-in plants the first seed.'}</p>
      </section>
      ${reveal ? `<section class="reveal"><div class="rcard big flip"><span class="label">New Rhythm Card · ${esc(reveal.kind)}</span><p>${esc(reveal.text)}</p></div></section>` : ''}
      <button class="deckbtn" data-deck><span class="minis">${[0, 1, 2].map(i => `<i style="background:${['#A94C47', '#A8BFA3', '#D8C3A5'][i]}"></i>`).join('')}</span><span><b>Your Rhythm Cards</b><br><span class="quiet">${have} of ${C.deck.length} collected</span></span></button>
      <section class="card lenscard" style="--lens:${lens.color}">
        <div class="faces">
          <div class="face front">
            <div class="row" style="justify-content:flex-start"><span class="pill lens" style="background:${lens.color}">${esc(prompt.lens)}</span><span class="quiet">Today's lens</span><button class="why" data-turn aria-expanded="false">Why this lens</button></div>
            <h2>${esc(prompt.title)}</h2><p>${esc(prompt.body)}</p>
            ${RECIPES ? `<button class="recipe inline" data-recipe="${recipe.id}">
              ${dish(recipe, 60)}
              <span><h3>${esc(recipe.name)}</h3><span class="quiet">${esc(recipe.phase)} · about ${recipe.cal} cal · ${recipe.mins} min</span></span>
            </button>` : ''}
          </div>
          <div class="face back" aria-hidden="true">
            <p class="label">The ${esc(prompt.lens)} lens</p>
            <h2>${esc(lens.blurb)}</h2>
            <p>Nurture, Align, Design and Inspire are four ways to look at a day. Today's prompt comes from ${esc(prompt.lens)}. If another lens fits better, use that one. Your experience is the authority.</p>
            <button class="why" data-turn tabindex="-1">Back to today's prompt</button>
          </div>
        </div>
      </section>
      <section class="fact"><div class="row"><p class="label">Fact card · evidence: ${esc(fact.evidence)}</p><span class="acts">${saveBtn('f:' + C.facts.indexOf(fact))}${shareBtn('f:' + C.facts.indexOf(fact))}</span></div><p>${esc(fact.text)}</p></section>
      <button class="ghost" data-support>When to seek support</button>`;
    flash = ''; reveal = null; grewToday = false;
    screen.querySelectorAll('.dot').forEach(b => b.addEventListener('click', () => {
      const entry = S.checkins[d] || (S.checkins[d] = {});
      const isNew = !Object.keys(entry).length, before = Object.keys(S.checkins).length - (isNew ? 1 : 0);
      entry[b.dataset.m] = Number(b.dataset.v);
      burst(b, PHASE_COLOR[lab]);
      if (isNew) {
        grewToday = true;
        const owned = new Set(S.cards || []), left = C.deck.filter(c => !owned.has(c.id));
        if (left.length) { reveal = left[hash(d) % left.length]; S.cards = [...owned, reveal.id]; }
        flash = 'Saved on this phone only. A new plant is growing.';
        const ms = C.milestones.find(m => m.at === before + 1);
        if (ms) setTimeout(() => openSheet(`<div class="celebrate">${badge(ms.title)}<p>${esc(ms.text)}</p></div>`), calm() ? 0 : 700);
      } else flash = 'Saved on this phone only.';
      persist();
      const y = screen.scrollTop; render(); screen.scrollTop = y;
    }));
    $('#ci-note').addEventListener('change', e => {
      const v = e.target.value.trim();
      if (!v && !S.checkins[d]) return;
      (S.checkins[d] || (S.checkins[d] = {})).note = v; persist();
    });
  }

  // ---------- Flow Puzzle ----------
  const G = window.NVGame;
  const SIZES = [{ n: 4, name: 'Gentle' }, { n: 5, name: 'Steady' }, { n: 6, name: 'Deep', flow: true }];
  const FREE_PRACTICE = 3;
  // Win lines rotate, so none repeats until the whole set has been seen.
  const WIN_LINES = {
    match3: ['Within the move target. Beautifully done.', 'Three stars, and not a move wasted.', 'Every goal gathered with moves to spare.', 'A tidy harvest. Your basket is full.', 'That chain of matches did the work for you.', 'Clean and unhurried. Three stars.', 'You read that board well.'],
    match: ['Cleared. Replay any time for more stars.', 'Harvest gathered. The third star will wait if you want it.', 'Done. Some boards just take a few more turns.', 'Cleared. A different first move can change the whole board.', 'That one asked for patience, and you had it.', 'Level cleared. Come back for more stars whenever you like.', 'Gathered. The board was not in a hurry, and neither were you.'],
    stack: ['A tall harvest. Every row you cleared counted.', 'The pace built and you kept up for a good while.', 'Rows cleared, shapes settled. Play again whenever you like.', 'That stack had some beautiful moments in it.', 'Nicely played. The next one will fall differently.'],
    out: ['The basket is not full yet. A new board is one tap away.', 'Close. A different first move can change the whole board.', 'That board was stubborn. The next one will fall differently.', 'Moves are spent for this round. Try again whenever you like.', 'Not this time. Nothing is lost, and the level is still yours to clear.'],
    pause: ['Nice place to pause. Your garden will be here later.', 'A good stopping point, if you want one.', 'Five more levels behind you. Rest is part of the rhythm.', 'Step away whenever you like. Nothing here fades.'],
    daily: ["Today's flow is complete. A golden flower is growing in your garden.", "Today's puzzle is done. Another golden flower for the garden.", "Every path connected. Today's golden flower is planted.", "Solved. Your garden has a new golden flower for today."],
    flow: ['Flow complete. Another golden flower for your garden.', 'Every tile connected. A golden flower is on its way.', 'Solved. That one had a nice turn to it.', 'All lit. One more golden flower in the garden.', 'Neatly done. The garden grows a little gold.']
  };
  function line(key) {
    const pool = WIN_LINES[key], st = S.lines || (S.lines = {});
    const k = ((st[key] ?? (hash(key + S.profile.start) % pool.length) - 1) + 1) % pool.length;
    st[key] = k; return pool[k];
  }

  function dayLog(d) { return S.puzzles[d] || (S.puzzles[d] = { daily: false, practice: 0 }); }
  function newGame(kind) {
    const d = todayIso(), log = dayLog(d), n = S.size || 5;
    const key = kind === 'daily' ? `daily-${d}-${n}` : `practice-${d}-${n}-${log.practice + 1}`;
    const g = G.generate(key, n);
    const period = m => (m === 0 || m === 15 ? 1 : m === 5 || m === 10 ? 2 : 4);
    const par = g.base.reduce((a, m, i) => a + (period(m) - (g.turns[i] % period(m))) % period(m), 0);
    S.game = { key, kind, n, src: g.src, base: g.base, turns: g.turns, solved: false, taps: 0, par };
    persist();
  }
  function tileSvg(m, i, g) {
    const leaf = [1, 2, 4, 8].includes(m), src = i === g.src;
    const arms = [['M50 50V-8', 1], ['M50 50H108', 2], ['M50 50V108', 4], ['M50 50H-8', 8]].filter(([, b]) => m & b).map(([d]) => `<path d="${d}"/>`).join('');
    const center = src ? '<circle cx="50" cy="50" r="17" class="src"/><circle cx="50" cy="50" r="7" fill="#FFF"/>'
      : leaf ? `<g class="bud">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="50" cy="36" rx="8" ry="13" transform="rotate(${a} 50 50)"/>`).join('')}<circle cx="50" cy="50" r="6" fill="#F1CB7E"/></g>`
      : '<circle cx="50" cy="50" r="7"/>';
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><g class="arms">${arms}</g>${center}</svg>`;
  }
  function flowPuzzle() {
    const d = todayIso(), log = dayLog(d), lab = Cy.label(S.profile, d), col = PHASE_COLOR[lab];
    if (!S.game || (S.game.solved && S.game.kind === 'daily' && !log.daily) || !S.game.key.includes(d)) newGame(log.daily ? 'practice' : 'daily');
    const g = S.game, practiceLeft = paid() ? Infinity : Math.max(0, FREE_PRACTICE - log.practice);
    const title = g.kind === 'daily' ? "Today's puzzle" : `Practice puzzle ${log.practice + (g.solved ? 0 : 1)}`;
    screen.innerHTML = `
      <button class="back" data-view="hub">‹ Play</button>
      <div><p class="label">Flow Puzzle</p><h1>${title}</h1></div>
      <p>Turn the tiles to send flow from the center to every flower. No timer. Fewer turns earn a higher score.</p>
      <div class="scorebar"><span class="label">Turns</span><strong id="taps">${g.taps || 0}</strong><span class="label">Your Flow score</span><strong>${fmt(scst().flowTotal)}</strong></div>
      <div class="toggle" role="group" aria-label="Puzzle size">${SIZES.map(z => `<button data-size="${z.n}" aria-pressed="${(S.size || 5) === z.n}">${z.name}${z.flow && !paid() ? ' · Flow' : ''}</button>`).join('')}</div>
      <div class="board ${g.solved ? 'done' : ''}" id="board" style="--n:${g.n};--ph:${col}">
        ${g.base.map((m, i) => `<button class="tile" data-tile="${i}" aria-label="Tile ${Math.floor(i / g.n) + 1}, ${i % g.n + 1}. Tap to turn." style="--t:${g.turns[i] * 90}deg" ${g.solved ? 'disabled' : ''}>${tileSvg(m, i, g)}</button>`).join('')}
      </div>
      <div id="after">${afterHtml(log, practiceLeft)}</div>
      <section class="card"><div class="row"><h2>Moon Seeds</h2><span class="quiet" id="seed-count">${S.seeds || 0} earned</span></div>
        <p class="quiet">Every solved puzzle gives you a Moon Seed, which grows a golden flower in your Rhythm Garden.</p></section>`;
    paint();
  }
  function afterHtml(log, practiceLeft) {
    const g = S.game;
    if (!g.solved) return '';
    const more = practiceLeft > 0
      ? `<button class="primary" data-practice>Play a practice puzzle${Number.isFinite(practiceLeft) ? ` (${practiceLeft} left today)` : ''}</button>`
      : `<p class="quiet">That's all the practice puzzles for today. New ones arrive tomorrow.</p><button class="ghost" data-go="plans">Unlimited puzzles with Flow</button>`;
    const pause = log.practice > 0 && log.practice % 5 === 0 ? `<p class="note">${esc(g.pause || (g.pause = line('pause')))}</p>` : '';
    const pts = g.score ? `<div class="bigscore"><strong>${fmt(g.score)}</strong><span>points${g.kind === 'daily' ? ' · daily puzzle counts double' : ''} · ${g.taps} turns</span></div>` : '';
    return `<section class="reveal"><div class="rcard big flip">${pts}<span class="label">Solved · +1 Moon Seed</span><p>${esc(g.msg || (g.kind === 'daily' ? "Today's flow is complete. A golden flower is growing in your garden." : 'Flow complete. Another golden flower for your garden.'))}</p></div></section>${g.score ? scoreShareRow('flow') : ''}${pause}${more}`;
  }
  function paint() {
    const g = S.game, masks = G.apply(g.base, g.turns), on = G.powered(masks, g.n, g.src);
    screen.querySelectorAll('.tile').forEach((t, i) => t.classList.toggle('on', on[i]));
  }
  function turnTile(i, el) {
    const g = S.game; if (!g || g.solved) return;
    g.turns[i] += 1; g.taps = (g.taps || 0) + 1; el.style.setProperty('--t', g.turns[i] * 90 + 'deg');
    const tp = $('#taps'); if (tp) tp.textContent = g.taps;
    paint();
    if (G.isSolved(G.apply(g.base, g.turns), g.n, g.src)) {
      g.solved = true; S.seeds = (S.seeds || 0) + 1; g.msg = line(g.kind === 'daily' ? 'daily' : 'flow');
      const par = g.par || g.taps, base = g.n * g.n * 10, bonus = Math.max(0, 2 * par - g.taps) * 10;
      g.score = (base + bonus) * (g.kind === 'daily' ? 2 : 1);
      const sc0 = scst(); sc0.flowTotal += g.score; sc0.flowBest = Math.max(sc0.flowBest, g.score);
      sc0.last.flow = { score: g.score, label: g.kind === 'daily' ? "Flow Puzzle · today's puzzle" : 'Flow Puzzle · practice', at: Date.now() };
      const log = dayLog(todayIso());
      if (g.kind === 'daily') log.daily = true; else log.practice += 1;
      persist();
      const sc = $('#seed-count'); if (sc) sc.textContent = S.seeds + ' earned';
      const board = $('#board'); board.classList.add('done');
      board.querySelectorAll('.tile').forEach(t => { t.disabled = true; });
      burst(board, PHASE_COLOR[Cy.label(S.profile, todayIso())]);
      setTimeout(() => { $('#after').innerHTML = afterHtml(log, paid() ? Infinity : Math.max(0, FREE_PRACTICE - log.practice)); }, calm() ? 0 : 650);
    } else persist();
  }


  // ---------- Scores (kept on this phone; shared only when she taps Share) ----------
  const scst = () => (S.scores = S.scores || { match: {}, flowTotal: 0, flowBest: 0, last: {} });
  const fmt = n => Number(n || 0).toLocaleString('en-US');
  const matchTotal = () => Object.values(scst().match).reduce((a, b) => a + b, 0);
  // ---------- Harvest Stack ----------
  const SK = window.NVStack;
  const STACK_COL = ['#3F6F68', '#C4A46B', '#74507F', '#4A7750', '#A94C47', '#C97C5D', '#A8BFA3'];
  let stk = null, stkRaf = 0, stkLast = 0, stkAcc = 0, stkPaused = false, stkFlash = null;
  function stackArt() {
    const pts = [[0, 2, 0], [1, 2, 0], [2, 2, 1], [3, 2, 1], [0, 1, 2], [1, 1, 2], [3, 1, 3], [1, 0, 2], [3, 0, 3], [2, 1, 3]];
    return `<svg viewBox="0 0 76 76" width="76" height="76"><rect width="76" height="76" fill="#EFE4D2"/>${pts.map(([x, y, c]) => `<rect x="${10 + x * 14}" y="${24 + y * 14}" width="13" height="13" rx="2" fill="${STACK_COL[c]}"/>`).join('')}</svg>`;
  }
  function stackScreen() {
    const sc0 = scst();
    screen.innerHTML = `
      <button class="back" data-view="hub">‹ Play</button>
      <div class="mhead"><div><p class="label">Harvest Stack</p><h1>Level <span id="sk-level">${stk ? stk.level : 1}</span></h1></div>
        <div class="mstats"><div class="moves"><strong id="sk-lines">${stk ? stk.lines : 0}</strong><span>rows</span></div><div class="moves scorebox"><strong id="sk-score">${fmt(stk ? stk.score : 0)}</strong><span>score${sc0.stackBest ? ` · best ${fmt(sc0.stackBest)}` : ''}</span></div></div></div>
      <div class="sk-wrap"><canvas id="sk" class="sk" role="img" aria-label="Harvest Stack board"></canvas>
        <div class="sk-side"><p class="label">Next</p><canvas id="sk-next" class="sk-next" width="80" height="160" aria-hidden="true"></canvas>
          <button class="ghost sk-pause" data-stack="pause">${stkPaused ? 'Resume' : 'Pause'}</button></div></div>
      <div class="sk-pad" role="group" aria-label="Controls">
        <button data-stack="left" aria-label="Move left">${ICON_ARROW(180)}</button>
        <button data-stack="rot" aria-label="Turn">${ICON_TURN}</button>
        <button data-stack="right" aria-label="Move right">${ICON_ARROW(0)}</button>
        <button data-stack="soft" aria-label="Drop one row">${ICON_ARROW(90)}</button>
        <button data-stack="hard" aria-label="Drop to the bottom" class="sk-hard">Drop</button>
      </div>
      <p class="quiet sk-tip">Tap the board to turn. Swipe left or right to move, swipe down to drop.</p>
      <div id="skafter"></div>`;
    if (!stk || stk.over) { if (!stk) startStack(); }
    sizeStack(); drawStack();
    if (stk.over) $('#skafter').innerHTML = stackOverHtml();
    else if (!stkPaused) loopStack();
    bindStackGestures();
  }
  const ICON_ARROW = deg => `<svg width="22" height="22" viewBox="0 0 24 24" style="rotate:${deg}deg" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`;
  const ICON_TURN = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/></svg>';
  function startStack() { stk = SK.create(Date.now() & 0x7fffffff); stkPaused = false; stkAcc = 0; stkFlash = null; }
  function sizeStack() {
    const c = $('#sk'); if (!c) return;
    const cw = Math.min(c.parentElement.clientWidth - 92, 300), cell = Math.floor(cw / SK.W), dpr = devicePixelRatio || 1;
    c.style.width = cell * SK.W + 'px'; c.style.height = cell * SK.H + 'px';
    c.width = cell * SK.W * dpr; c.height = cell * SK.H * dpr; c.dataset.cell = cell;
  }
  function block(ctx, x, y, s, col, alpha = 1) {
    ctx.globalAlpha = alpha; ctx.fillStyle = col;
    const r = Math.max(2, s * 0.18), g = 1;
    ctx.beginPath(); ctx.roundRect(x + g, y + g, s - 2 * g, s - 2 * g, r); ctx.fill();
    ctx.globalAlpha = alpha * 0.28; ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.roundRect(x + g + s * 0.14, y + g + s * 0.1, s * 0.5, s * 0.16, s * 0.08); ctx.fill();
    ctx.globalAlpha = 1;
  }
  function drawStack() {
    const c = $('#sk'); if (!c || !stk) return;
    const dpr = devicePixelRatio || 1, cell = Number(c.dataset.cell), ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#FFFCF7'; ctx.fillRect(0, 0, cell * SK.W, cell * SK.H);
    ctx.strokeStyle = 'rgba(62,52,43,.06)'; ctx.lineWidth = 1;
    for (let x = 1; x < SK.W; x++) { ctx.beginPath(); ctx.moveTo(x * cell + .5, 0); ctx.lineTo(x * cell + .5, cell * SK.H); ctx.stroke(); }
    for (let y = 1; y < SK.H; y++) { ctx.beginPath(); ctx.moveTo(0, y * cell + .5); ctx.lineTo(cell * SK.W, y * cell + .5); ctx.stroke(); }
    stk.grid.forEach((v, i) => { if (v) block(ctx, (i % SK.W) * cell, Math.floor(i / SK.W) * cell, cell, STACK_COL[v - 1]); });
    if (!stk.over) {
      const gy = SK.ghostY(stk), col = STACK_COL[stk.cur.t];
      SK.cells({ ...stk.cur, y: gy }).forEach(([x, y]) => { if (y >= 0) { ctx.strokeStyle = col; ctx.globalAlpha = .45; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect(x * cell + 2.5, y * cell + 2.5, cell - 5, cell - 5, 4); ctx.stroke(); ctx.globalAlpha = 1; } });
      SK.cells(stk.cur).forEach(([x, y]) => { if (y >= 0) block(ctx, x * cell, y * cell, cell, col); });
    }
    if (stkFlash) { const k = 1 - (performance.now() - stkFlash.at) / 320; if (k > 0) { ctx.fillStyle = `rgba(232,206,150,${0.7 * k})`; stkFlash.rows.forEach(y => ctx.fillRect(0, y * cell, cell * SK.W, cell)); } else stkFlash = null; }
    const n = $('#sk-next');
    if (n) {
      const nc = n.getContext('2d'), s = 16; nc.clearRect(0, 0, n.width, n.height);
      stk.queue.slice(0, 3).forEach((t, k) => SK.SHAPES[t][0].forEach(([x, y]) => block(nc, 8 + x * s, 8 + k * 50 + y * s, s, STACK_COL[t], k ? 0.55 : 1)));
    }
    const set = (id, v) => { const e = $(id); if (e && e.textContent !== String(v)) e.textContent = v; };
    set('#sk-score', fmt(stk.score)); set('#sk-lines', stk.lines); set('#sk-level', stk.level);
  }
  function afterLock(n) {
    if (n > 0) {
      stkFlash = { rows: stk.cleared.map((y, i) => y + 0 * i), at: performance.now() };
      if (navigator.vibrate) try { navigator.vibrate(n >= 4 ? [20, 40, 20] : 12); } catch { /* not supported */ }
      const cb = $('#combo'); if (cb) cb.textContent = '';
    }
    if (stk.over) endStack();
  }
  function loopStack() {
    cancelAnimationFrame(stkRaf); stkLast = performance.now();
    const frame = now => {
      if (playView !== 'stack' || tab !== 'play' || !$('#sk')) { stkPaused = !stk.over; return; }
      if (stkPaused || stk.over) { drawStack(); return; }
      stkAcc += now - stkLast; stkLast = now;
      const sp = SK.speed(stk.level);
      while (stkAcc >= sp && !stk.over) { stkAcc -= sp; const r = SK.tick(stk); if (r >= 0) afterLock(r); }
      drawStack();
      if (!stk.over) stkRaf = requestAnimationFrame(frame);
    };
    stkRaf = requestAnimationFrame(frame);
  }
  function stackAct(a) {
    if (!stk) return;
    if (a === 'pause') { if (stk.over) return; stkPaused = !stkPaused; const b = screen.querySelector('[data-stack=pause]'); if (b) b.textContent = stkPaused ? 'Resume' : 'Pause'; if (!stkPaused) loopStack(); return; }
    if (a === 'again') { startStack(); $('#skafter').innerHTML = ''; loopStack(); return; }
    if (stk.over || stkPaused) return;
    if (a === 'left') SK.move(stk, -1); else if (a === 'right') SK.move(stk, 1); else if (a === 'rot') SK.rotate(stk, 1);
    else if (a === 'soft') { const r = SK.soft(stk); if (r >= 0) afterLock(r); stkAcc = 0; }
    else if (a === 'hard') { afterLock(SK.hard(stk)); stkAcc = 0; }
    drawStack();
  }
  function bindStackGestures() {
    const c = $('#sk'); if (!c) return;
    let sx = 0, sy = 0, st0 = 0, moved = false, stepX = 0;
    c.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; st0 = performance.now(); moved = false; stepX = 0; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', e => {
      if (!e.buttons && e.pointerType === 'mouse') return;
      const cell = Number(c.dataset.cell) || 24, dx = e.clientX - sx, k = Math.trunc(dx / cell);
      while (stepX < k) { stackAct('right'); stepX++; moved = true; }
      while (stepX > k) { stackAct('left'); stepX--; moved = true; }
    });
    c.addEventListener('pointerup', e => {
      const dy = e.clientY - sy, dx = e.clientX - sx, dt = performance.now() - st0;
      if (dy > 60 && Math.abs(dy) > Math.abs(dx) * 1.5) stackAct(dt < 260 ? 'hard' : 'soft');
      else if (!moved && Math.abs(dx) < 8 && Math.abs(dy) < 8) stackAct('rot');
    });
  }
  function endStack() {
    const sc0 = scst(), best = stk.score > (sc0.stackBest || 0);
    if (best) sc0.stackBest = stk.score;
    sc0.last.stack = { score: stk.score, label: `Harvest Stack · ${stk.lines} ${stk.lines === 1 ? 'row' : 'rows'} · level ${stk.level}`, at: Date.now() };
    stk.best = best; stk.msg = line('stack'); persist();
    const a = $('#skafter'); if (a) { a.innerHTML = stackOverHtml(); a.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); }
  }
  function stackOverHtml() {
    return `<section class="reveal"><div class="rcard big flip"><span class="label">The stack reached the top</span>
      <div class="bigscore"><strong>${fmt(stk.score)}</strong><span>points · ${stk.lines} rows · level ${stk.level}${stk.best ? ' · new best' : ''}</span></div>
      <p>${esc(stk.msg || '')}</p></div></section>
      ${stk.score ? scoreShareRow('stack') : ''}
      <button class="primary" data-stack="again">Play again</button>
      <button class="ghost" data-view="hub">Back to games</button>`;
  }
  document.addEventListener('keydown', e => {
    if (tab !== 'play' || playView !== 'stack' || !stk || sheet.open) return;
    const k = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'rot', ArrowDown: 'soft', ' ': 'hard', p: 'pause', Escape: 'pause' }[e.key];
    if (k) { e.preventDefault(); stackAct(k); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && stk && !stk.over && !stkPaused) stackAct('pause'); });

  function scoreShareRow(game) {
    return `<div class="share-row"><button class="primary" data-share-score="${game}">Share to Together</button>${shareBtn('s:' + game, 'boxed')}</div>`;
  }

  // ---------- Play hub + Garden Match ----------
  const MX = window.NVMatch, FREE_LEVELS = 15;
  const GEMS = [
    { name: 'Berry', col: '#74507F', svg: c => `<circle cx="15" cy="23" r="7" fill="${c}"/><circle cx="25" cy="23" r="7" fill="${c}"/><circle cx="20" cy="15" r="7" fill="${c}"/><circle cx="17" cy="13" r="2" fill="#fff" fill-opacity=".55"/><path d="M20 8q3-4 7-3" stroke="#4A7750" stroke-width="2.4" fill="none" stroke-linecap="round"/>` },
    { name: 'Leaf', col: '#4A7750', svg: c => `<path d="M8 31C8 16 18 8 32 8c0 15-9 24-24 23z" fill="${c}"/><path d="M10 29L27 13" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/>` },
    { name: 'Citrus', col: '#E0883A', svg: c => `<circle cx="20" cy="20" r="13" fill="${c}"/><circle cx="20" cy="20" r="9.5" fill="#FBD9A8"/>${[0, 60, 120].map(a => `<path d="M20 11V29" stroke="${c}" stroke-width="1.6" transform="rotate(${a} 20 20)"/>`).join('')}` },
    { name: 'Pom', col: '#A94C47', svg: c => `<path d="M20 6C20 6 32 19 32 25a12 12 0 0 1-24 0C8 19 20 6 20 6z" fill="${c}"/><ellipse cx="15.5" cy="23" rx="2.4" ry="4" fill="#fff" fill-opacity=".5"/>` },
    { name: 'Grain', col: '#D9A62E', svg: c => `<ellipse cx="20" cy="20" rx="8" ry="13" fill="${c}" transform="rotate(25 20 20)"/><path d="M15 11q5 9 10 18" stroke="#fff" stroke-opacity=".6" stroke-width="1.8" fill="none"/>` },
    { name: 'Dew', col: '#3F8C93', svg: c => `<path d="M20 5l5 10 10 5-10 5-5 10-5-10-10-5 10-5z" fill="${c}"/><circle cx="20" cy="20" r="3" fill="#fff" fill-opacity=".7"/>` },
  ];
  const BLOOM_SVG = `${[0, 72, 144, 216, 288].map((a, k) => `<ellipse cx="20" cy="11" rx="6" ry="9" fill="${GEMS[k].col}" transform="rotate(${a} 20 20)"/>`).join('')}<circle cx="20" cy="20" r="6" fill="#F7E2A6"/>`;
  const gemSrc = c => `art/${c.sp === 'bloom' ? 'bloom' : GEMS[c.t].name.toLowerCase()}.webp`;
  function place(el, x, y) { const t = `translate(${x * 100}%, ${y * 100}%)`; if (el.style.transform !== t) el.style.transform = t; }
  let gemsReady = null;
  function preloadGems() {
    return gemsReady || (gemsReady = Promise.all([...GEMS.map(g => g.name.toLowerCase()), 'bloom'].map(n => { const i = new Image(); i.src = `art/${n}.webp`; return i.decode ? i.decode().catch(() => {}) : Promise.resolve(); })));
  }
  function gemSvg(c) {
    const body = `<image href="art/${c.sp === 'bloom' ? 'bloom' : GEMS[c.t].name.toLowerCase()}.webp" x="3" y="3" width="34" height="34"/>`;
    const mark = c.sp === 'row' ? '<rect x="2" y="17.5" width="36" height="5" rx="2.5" fill="#fff" fill-opacity=".9"/>'
      : c.sp === 'col' ? '<rect x="17.5" y="2" width="5" height="36" rx="2.5" fill="#fff" fill-opacity=".9"/>'
      : c.sp === 'burst' ? '<circle cx="20" cy="20" r="17" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="4 3"/>' : '';
    return `<svg viewBox="0 0 40 40" aria-hidden="true">${body}${mark}</svg>`;
  }
  const mstate = () => (S.match = S.match || { unlocked: 1, stars: {}, cleared: {} });
  let playView = 'hub', run = null, busy = false, notesOpen = false;

  function play() {
    if (playView === 'flow') return flowPuzzle();
    if (playView === 'match' && run) return matchScreen();
    if (playView === 'path') return pathScreen();
    if (playView === 'stack') return stackScreen();
    if (playView === 'glow') return glowScreen();
    const m = mstate(), log = dayLog(todayIso()), total = Object.values(m.stars).reduce((a, b) => a + b, 0);
    screen.innerHTML = `
      <div><p class="label">Play</p><h1>Games</h1></div>
      <button class="gamecard glowcard" data-view="glow">
        <span class="gc-art">${glowArt()}</span>
        <span class="gc-text"><strong>Aura Flow</strong><span>Capture your aura portrait and see what your colors mean for you. ${gstate().items.length ? gstate().items.length + ' in your album' : 'New'}</span></span>
      </button>
      <button class="gamecard" data-view="path">
        <span class="gc-art photo"><img src="art/basket.webp" alt="" width="76" height="76"></span>
        <span class="gc-text"><strong>Garden Match</strong><span>Swap and match to fill the harvest basket. Level ${m.unlocked} · ${total} stars · ${fmt(matchTotal())} points</span></span>
      </button>
      <button class="gamecard" data-view="flow">
        <span class="gc-art photo"><img src="art/flow.webp" alt="" width="76" height="76"></span>
        <span class="gc-text"><strong>Flow Puzzle</strong><span>${log.daily ? "Today's puzzle is done. Practice is open." : "Today's puzzle is waiting."} · ${fmt(scst().flowTotal)} points</span></span>
      </button>
      <button class="gamecard" data-view="stack">
        <span class="gc-art stack-art" aria-hidden="true">${stackArt()}</span>
        <span class="gc-text"><strong>Harvest Stack</strong><span>Guide falling shapes into full rows. ${scst().stackBest ? `Best ${fmt(scst().stackBest)} points` : 'Clear rows, the pace builds.'}</span></span>
      </button>
      <section class="card"><div class="row"><h2>Moon Seeds</h2><span class="quiet" id="seed-count">${S.seeds || 0} earned</span></div>
        <p class="quiet">Each level you clear and each puzzle you solve grows a golden flower in your Rhythm Garden.</p></section>`;
  }


  // ---------- Aura Flow (all on this device) ----------
  const GW = C.glow, GL = window.NVGlow;
  const gcol = id => GW.colors.find(c => c.id === id) || GW.colors[0];
  const gstate = () => (S.glow = S.glow || { items: [], week: {} });
  let glowStep = 'home', gd = null; // gd: the portrait being made
  function glowLeft() {
    if (paid()) return Infinity;
    const wk = SOC.weekKey(todayIso()); return Math.max(0, GW.freePerWeek - (gstate().week[wk] || 0));
  }
  // Suggested colors: the phase sits around you; today's check-in suggests the sides.
  function glowSuggest() {
    const d = todayIso(), lab = Cy.label(S.profile, d), ck = S.checkins[d] || {};
    const crown = GW.phaseColor[lab] || 'pearl';
    const scored = METRICS.filter(m => ck[m]).sort((a, b) => ck[b] - ck[a]);
    let right = scored.length ? GW.high[scored[0]] : 'lagoon', left = scored.length ? GW.low[scored[scored.length - 1]] : 'pearl';
    if (right === crown) right = 'lagoon';
    if (left === crown || left === right) left = GW.colors.find(c => ![crown, right].includes(c.id)).id;
    return { picks: [crown, left, right], fromCheckin: scored.length > 0 };
  }
  const glowArt = () => `<span class="glow-art" aria-hidden="true"><i style="--c:#D98C86"></i><i style="--c:#5EAAA6"></i><i style="--c:#EDB95C"></i><b></b></span>`;
  function glowScreen() {
    if (glowStep === 'make' && gd) return glowMake();
    if (glowStep === 'settle' && gd) return glowSettle();
    if (glowStep === 'result' && gd && gd.url) return glowResult();
    glowStep = 'home';
    const st = gstate(), left = glowLeft();
    const byPhase = {};
    st.items.forEach(it => it.colors.forEach(c => { const k = it.phase || 'Any'; (byPhase[k] = byPhase[k] || {})[c] = (byPhase[k][c] || 0) + 1; }));
    screen.innerHTML = `
      <button class="back" data-view="hub">‹ Play</button>
      <div><p class="label">Aura Flow</p><h1>Your aura today</h1></div>
      <section class="card glow-intro">
        ${glowArt()}
        <p>Capture your aura portrait, watch it develop like instant film, and get a reading of what your aura colors mean for you today.</p>
        <button class="primary" data-glow="start" ${left ? '' : 'disabled'}>Capture my aura</button>
        <p class="quiet">${left === Infinity ? 'Unlimited with your plan.' : left ? `${left} of ${GW.freePerWeek} free aura portraits left this week.` : `You've made this week's ${GW.freePerWeek} free aura portraits. More open on Monday, or any time with Flow.`}</p>
        ${!left ? '<button class="ghost" data-go="plans">See Flow</button>' : ''}
      </section>
      <section class="card"><div class="row"><h2>Your album</h2><span class="quiet">${st.items.length} on this phone</span></div>
        ${st.items.length ? `<div class="glow-album">${st.items.map(it => `<button class="gthumb" data-glow-open="${it.id}" aria-label="Portrait from ${esc(it.date)}"><img data-gimg="${it.id}" alt=""><span>${esc(it.date)}</span></button>`).join('')}</div>` : '<p class="quiet">Your aura portraits will collect here, so you can see how your aura shifts across your cycle.</p>'}
      </section>
      ${Object.keys(byPhase).length ? `<section class="card"><h2>Your aura by phase</h2><p class="quiet">The aura colors you've had in each part of your rhythm.</p>
        ${Object.entries(byPhase).map(([ph, cs]) => `<div class="row gphase"><span class="metric">${esc(ph)}</span><span class="gdots">${Object.entries(cs).sort((a, b) => b[1] - a[1]).map(([c, n]) => `<i style="background:${gcol(c).hex}" title="${esc(gcol(c).name)} ${n}"></i>`.repeat(1)).join('')}</span></div>`).join('')}</section>` : ''}
      <button class="ghost" data-glow="guide">Aura color guide</button>
      <p class="note">${esc(GW.honest)} Photos never leave this phone unless you share one.</p>`;
    loadThumbs();
  }
  async function loadThumbs() {
    for (const im of screen.querySelectorAll('img[data-gimg]')) {
      const b = await Store.getImg(im.dataset.gimg); if (b) im.src = URL.createObjectURL(b);
    }
  }
  function swatches(slot, cur) {
    return `<div class="swatches" role="radiogroup" aria-label="${esc(GW.places[slot].name)}">${GW.colors.map(c => `<button class="swatch" role="radio" aria-checked="${c.id === cur}" data-gslot="${slot}" data-gc="${c.id}" style="--c:${c.hex}"><i></i><span>${esc(c.word)}</span></button>`).join('')}</div>`;
  }
  function glowMake() {
    const f = GW.frames;
    screen.innerHTML = `
      <button class="back" data-glow="home">‹ Aura Flow</button>
      <div><p class="label">Step 1 of 3</p><h1>Your aura colors</h1></div>
      <p class="quiet">${gd.fromCheckin ? "Read from today's check-in and your phase. If one doesn't feel like you, change it." : "Read from your phase. Check in on Today for a fuller read, or change any color that doesn't feel like you."}</p>
      ${GW.places.map((pl, i) => `<section class="card gslot"><div class="row"><h2>${esc(pl.name)}</h2><span class="gchip" style="--c:${gcol(gd.picks[i]).hex}">${esc(gcol(gd.picks[i]).name)}</span></div><p class="quiet">${esc(pl.line)}</p>${swatches(i, gd.picks[i])}</section>`).join('')}
      <section class="card"><h2>Frame</h2><div class="toggle" role="group" aria-label="Frame">${f.map(x => `<button data-gframe="${x.id}" aria-pressed="${gd.frame === x.id}">${esc(x.name)}${x.flow && !paid() ? ' · Flow' : ''}</button>`).join('')}</div></section>
      <section class="card"><div><p class="label">Step 2 of 3</p><h2>Your photo</h2></div>
        <label class="primary filebtn">Take a photo<input type="file" accept="image/*" capture="user" class="sr-only" data-gfile></label>
        <label class="ghost filebtn">Choose from my photos<input type="file" accept="image/*" class="sr-only" data-gfile></label>
        <button class="ghost" data-glow="nophoto">Aura only, no photo</button>
        <p class="note">Your aura portrait is made on this phone and kept here. Nothing is uploaded.</p></section>`;
    screen.querySelectorAll('[data-gfile]').forEach(inp => inp.addEventListener('change', async e => {
      const file = e.target.files[0]; if (!file) return;
      gd.img = await GL.fileToImage(file);
      if (!gd.img) { openSheet("<h2>Couldn't open that photo</h2><p>Try another photo, or make a glow without one.</p>"); return; }
      glowStep = 'settle'; render(); screen.scrollTop = 0;
    }));
  }
  let settleTimer = null;
  function glowSettle() {
    screen.innerHTML = `
      <button class="back" data-glow="make">‹ Colors</button>
      <div><p class="label">Step 3 of 3</p><h1>Center yourself</h1></div>
      <p>Rest a thumb on each circle and take three slow breaths. When you lift them, or after about ten seconds, your aura portrait starts to develop.</p>
      <div class="pads"><button class="pad" data-pad="0" aria-label="Left circle"><i></i></button><p class="breath" aria-live="polite">Hold when you're ready</p><button class="pad" data-pad="1" aria-label="Right circle"><i></i></button></div>
      <button class="ghost" data-glow="develop">Develop now</button>
      <p class="note">A centering pause before your portrait. The circles are not a sensor.</p>`;
    const pads = [...screen.querySelectorAll('.pad')], br = screen.querySelector('.breath');
    let held = new Set(), t0 = 0;
    const tick = () => {
      if (!held.size) return;
      const s = (Date.now() - t0) / 1000; br.textContent = s >= 10 ? 'Developing…' : (Math.floor(s / 1.7) % 2 ? 'Breathe out' : 'Breathe in');
      if (s >= 10) { clearInterval(settleTimer); glowDevelop(); }
    };
    pads.forEach(pd => {
      pd.addEventListener('pointerdown', e => { e.preventDefault(); try { pd.setPointerCapture(e.pointerId); } catch { /* ok */ } if (!held.size) { t0 = Date.now(); clearInterval(settleTimer); settleTimer = setInterval(tick, 200); } held.add(pd.dataset.pad); pd.classList.add('on'); tick(); });
      const up = () => { if (!held.has(pd.dataset.pad)) return; held.delete(pd.dataset.pad); pd.classList.remove('on'); if (!held.size && Date.now() - t0 > 2500) { clearInterval(settleTimer); glowDevelop(); } else if (!held.size) { clearInterval(settleTimer); br.textContent = 'Hold when you\u2019re ready'; } };
      pd.addEventListener('pointerup', up); pd.addEventListener('pointercancel', up);
    });
  }
  async function glowCanvas(note) {
    const d = todayIso(), lab = Cy.label(S.profile, d);
    return GL.compose({ img: gd.img, colors: gd.picks.map(c => gcol(c).hex), names: gd.picks.map(c => gcol(c).name), frame: gd.frame,
      tint: gcol(gd.picks[0]).hex, date: Cy.parse(d).toLocaleDateString(undefined, { month: 'long', day: 'numeric' }), phase: lab, note, seed: hash(gd.id) });
  }
  const toBlob = (cv, type = 'image/jpeg') => new Promise(r => cv.toBlob(r, type, .88));
  async function glowDevelop() {
    if (gd.busy) return; gd.busy = true;
    const cv = await glowCanvas(''); gd.blob = await toBlob(cv); gd.url = URL.createObjectURL(gd.blob);
    const st = gstate(), wk = SOC.weekKey(todayIso()), d = todayIso();
    st.week[wk] = (st.week[wk] || 0) + 1;
    await Store.putImg(gd.id, gd.blob);
    st.items.unshift({ id: gd.id, at: Date.now(), date: Cy.parse(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), phase: Cy.label(S.profile, d), colors: [...gd.picks], frame: gd.frame, note: '', photo: !!gd.img });
    persist(); gd.fresh = true; gd.busy = false; glowStep = 'result'; render(); screen.scrollTop = 0;
  }
  function readingHtml(picks, phase) {
    const cs = picks.map(gcol), name = S.profile && S.profile.name, ph = WEEK_PHASE[phase] || phase;
    const warm = cs.filter(c => ['rosewood', 'ember', 'honey'].includes(c.id)).length, cool = cs.filter(c => ['lagoon', 'tide', 'lavender', 'plum'].includes(c.id)).length;
    const tone = warm >= 2 ? 'Your aura leans warm today: heart-led and ready to connect.' : cool >= 2 ? 'Your aura leans cool today: thoughtful, inward and clear.' : 'Your aura is balanced today, with warm and cool colors side by side.';
    const summary = `<section class="card ornate aura-sum"><p class="label">Your aura reading</p>
      <h2>${name ? esc(name) + ', your' : 'Your'} aura glows ${esc(cs[0].name.toLowerCase())}</h2>
      <p>${esc(cs[0].name)} surrounds you, with ${esc(cs[1].name.toLowerCase())} on your left and ${esc(cs[2].name.toLowerCase())} on your right. ${esc(tone)}</p>
      ${GW.phaseNote[ph] ? `<p class="quiet">${esc(GW.phaseNote[ph])}</p>` : ''}</section>`;
    return summary + cs.map((c, i) => { const pl = GW.places[i]; return `<section class="card gread" style="--c:${c.hex}"><p class="label">${esc(pl.name)} · ${esc(pl.line)}</p><h2><i></i>${esc(c.name)} <span class="quiet">${esc(c.word)}</span></h2>
      <p>${esc(c.aura)}</p><p><b>What it means for you:</b> ${esc(c.gift)} ${esc(c.care)}</p><p class="ask">${esc(c.ask)}</p><p class="quiet">Try this: ${esc(c.option)}</p></section>`; }).join('');
  }
  function glowResult() {
    const it = gstate().items.find(x => x.id === gd.id) || {};
    screen.innerHTML = `
      <button class="back" data-glow="home">‹ Aura Flow</button>
      <div><p class="label">${esc(it.date || '')} · ${esc(it.phase || '')}</p><h1>Your aura</h1></div>
      <figure class="film ${gd.fresh && !calm() ? 'develop' : ''}"><img src="${gd.url}" alt="Aura portrait in ${gd.picks.map(c => gcol(c).name).join(', ')}" width="1080" height="1350"></figure>
      ${readingHtml(gd.picks, it.phase)}
      <section class="card"><label>One line to remember this by<input id="gnote" maxlength="60" value="${esc(it.note || '')}" placeholder="Quiet morning, big ideas."></label>
        <button class="primary" data-glow="savenote">Add to the portrait</button></section>
      <div class="row gacts"><button class="ghost" data-glow-share="${gd.id}">Share</button><button class="ghost" data-glow="start" ${glowLeft() ? '' : 'disabled'}>Make another</button></div>
      <p class="note">Saved in your album on this phone. ${esc(GW.honest)}</p>`;
    gd.fresh = false;
  }
  function glowGuide() {
    openSheet(`<h2>Aura color guide</h2><p class="quiet">The nine aura colors in Aura Flow and what each one means.</p>
      ${GW.colors.map(c => `<div class="gguide" style="--c:${c.hex}"><i></i><div><h3>${esc(c.name)} <span class="quiet">${esc(c.word)}</span></h3><p>${esc(c.aura)}</p><p class="quiet">Gift: ${esc(c.gift)}</p></div></div>`).join('')}
      <p class="note">${esc(GW.honest)}</p>`);
  }
  async function glowOpen(id) {
    const it = gstate().items.find(x => x.id === id); if (!it) return;
    const b = await Store.getImg(id), url = b ? URL.createObjectURL(b) : '';
    openSheet(`<p class="label">${esc(it.date)} · ${esc(it.phase)}</p>${url ? `<img class="share-prev" src="${url}" alt="Aura portrait">` : '<p class="quiet">The image for this portrait is not on this phone.</p>'}
      ${it.note ? `<p class="big">“${esc(it.note)}”</p>` : ''}${readingHtml(it.colors, it.phase)}
      <div class="row gacts"><button class="ghost" data-glow-share="${id}">Share</button><button class="ghost" data-glow-del="${id}" style="color:var(--terra)">Delete</button></div>`);
  }
  async function shareBlob(blob, name, alt) {
    const file = new File([blob], name, { type: blob.type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: 'Nadi Vida Flow' }); } catch { /* cancelled */ } return; }
    const url = URL.createObjectURL(blob);
    openSheet(`<h2>Share this</h2><img class="share-prev" src="${url}" alt="${esc(alt)}"><p class="quiet">Your phone's share menu isn't available here. Save the image and post it anywhere.</p><a class="primary btnlink" href="${url}" download="${name}">Save image</a>`);
  }
  async function glowAct(a, el) {
    if (a === 'start') {
      if (!glowLeft()) { go('plans'); return; }
      const sg = glowSuggest(); gd = { id: 'g' + Date.now().toString(36), picks: sg.picks, fromCheckin: sg.fromCheckin, frame: 'cream', img: null };
      glowStep = 'make'; playView = 'glow'; render(); screen.scrollTop = 0;
    } else if (a === 'home') { glowStep = 'home'; render(); screen.scrollTop = 0; }
    else if (a === 'make') { clearInterval(settleTimer); glowStep = 'make'; render(); }
    else if (a === 'nophoto') { gd.img = null; glowStep = 'settle'; render(); screen.scrollTop = 0; }
    else if (a === 'develop') { clearInterval(settleTimer); glowDevelop(); }
    else if (a === 'guide') glowGuide();
    else if (a === 'savenote') {
      const note = ($('#gnote').value || '').trim(), st = gstate(), it = st.items.find(x => x.id === gd.id); if (!it) return;
      it.note = note; const cv = await glowCanvas(note); gd.blob = await toBlob(cv);
      URL.revokeObjectURL(gd.url); gd.url = URL.createObjectURL(gd.blob); await Store.putImg(gd.id, gd.blob);
      persist(); burst(el, gcol(gd.picks[0]).hex); toast(note ? 'Added to your portrait' : 'Line removed'); render();
    }
  }

  function pathScreen() {
    const m = mstate(), top = Math.max(m.unlocked + 3, 8);
    const nodes = [];
    for (let L = 1; L <= top; L++) {
      const locked = L > m.unlocked, flowLock = L > FREE_LEVELS && !paid(), st = m.stars[L] || 0;
      const off = [0, 1, 2, 1][L % 4];
      nodes.push(`<li style="--off:${off}"><button class="lvl ${locked ? 'locked' : ''} ${L === m.unlocked ? 'current' : ''} ${flowLock ? 'flowlock' : ''}" data-level="${L}" ${locked ? 'disabled' : ''} aria-label="Level ${L}${locked ? ', locked' : `, ${st} stars`}${flowLock ? ', Flow' : ''}">
        <span>${L}</span><em>${'★'.repeat(st)}${'☆'.repeat(locked ? 0 : 3 - st)}</em>${flowLock ? '<b>Flow</b>' : ''}</button></li>`);
    }
    screen.innerHTML = `
      <button class="back" data-view="hub">‹ Play</button>
      <div><p class="label">Garden Match</p><h1>Harvest path</h1></div>
      <p class="quiet">Clear a level to open the next one. Stars come from finishing within the move target, and you can always keep playing past it.</p>
      <ol class="path">${nodes.join('')}</ol>
      ${!paid() ? `<p class="note">Levels 1 to ${FREE_LEVELS} are free. Flow opens every level after that, with new ones as you go.</p>` : ''}`;
    const cur = screen.querySelector('.lvl.current'); if (cur) cur.scrollIntoView({ block: 'center' });
  }

  async function startLevel(L) {
    await preloadGems();
    const m = mstate(); m.tries = m.tries || {}; const tryN = m.tries[L] = (m.tries[L] || 0) + 1;
    const lvl = MX.level(L), st = MX.create(lvl.key + '-' + (m.stars[L] || tryN > 1 ? Date.now() : 0), 7, lvl.types);
    run = { lvl, st, used: 0, left: { ...lvl.goals }, done: false, sel: null, score: 0 };
    playView = 'match'; render(); screen.scrollTop = 0;
  }
  function goalsHtml() {
    return Object.entries(run.left).map(([t, v]) => `<span class="goal ${v === 0 ? 'met' : ''}" data-goal="${t}"><i>${gemSvg({ t: Number(t) })}</i><b>${v === 0 ? '✓' : v}</b></span>`).join('');
  }
  function movesHtml() {
    const left = MX.limit(run.lvl) - run.used, r3 = run.lvl.moves - run.used;
    return `<strong>${left}</strong><span>${left === 1 ? 'move' : 'moves'} left${r3 > 0 ? ` · 3★ in ${r3}` : ''}</span>`;
  }
  function matchScreen() {
    const col = PHASE_COLOR[Cy.label(S.profile, todayIso())];
    screen.innerHTML = `
      <button class="back" data-view="path">‹ Path</button>
      <div class="mhead"><div><p class="label">Garden Match</p><h1>Level ${run.lvl.L}</h1></div><div class="mstats"><div class="moves" id="moves">${movesHtml()}</div><div class="moves scorebox"><strong id="mscore">${fmt(run.score)}</strong><span>score${mstate().stars[run.lvl.L] ? ` · best ${fmt(scst().match[run.lvl.L] || 0)}` : ''}</span></div></div></div>
      <div class="goals" id="goals" aria-label="Goals">${goalsHtml()}</div>
      <div class="mboard" id="mboard" style="--ph:${col}" role="grid" aria-label="Garden Match board. Tap a tile, then a neighbour, to swap."></div>
      <p class="combo" id="combo" aria-live="polite"></p>
      <div id="mafter"></div>`;
    drawBoard(run.st.g, true);
    if (run.done) $('#mafter').innerHTML = run.result.out ? outHtml() : winHtml(run.result);
    bindBoard();
  }
  function drawBoard(grid, instant) {
    const board = $('#mboard'); if (!board) return;
    const seen = new Set();
    grid.forEach((c, i) => {
      if (!c) return; seen.add(String(c.id));
      let el = board.querySelector(`[data-id="${c.id}"]`);
      const x = i % 7, y = (i / 7) | 0;
      if (!el) {
        el = document.createElement('button'); el.className = 'gem'; el.dataset.id = c.id;
        el.innerHTML = '<img class="gi" alt="" draggable="false"><i class="mk"></i>';
        place(el, x, c.from != null && !instant && !calm() ? c.from : y);
        if (c.born && !calm()) el.classList.add('born');
        board.appendChild(el);
        if (c.from != null && !instant && !calm()) { void el.offsetWidth; }
      }
      // Only touch the picture when it actually changes, so tiles never blink.
      const src = gemSrc(c), img = el.firstChild;
      if (img.getAttribute('src') !== src) img.setAttribute('src', src);
      if ((el.dataset.sp || '') !== (c.sp || '')) el.dataset.sp = c.sp || '';
      el.dataset.i = i;
      el.setAttribute('aria-label', `${c.sp === 'bloom' ? 'Bloom' : GEMS[c.t].name}${c.sp && c.sp !== 'bloom' ? ' special' : ''}, row ${y + 1}, column ${x + 1}`);
      place(el, x, y);
      el.classList.toggle('sel', run.sel === i);
    });
    board.querySelectorAll('.gem').forEach(el => {
      if (seen.has(el.dataset.id) || el.classList.contains('gone')) return;
      el.classList.add('gone'); el.disabled = true; setTimeout(() => el.remove(), calm() ? 0 : 230);
    });
  }
  const wait = ms => new Promise(r => setTimeout(r, calm() ? Math.min(ms, 40) : ms));
  const CHEERS = ['', 'Flowing', 'In rhythm', 'Blooming', 'Radiant', 'Full harvest'];
  async function trySwap(a, b) {
    if (busy || run.done || !MX.adjacent(7, a, b)) return;
    busy = true; run.sel = null;
    const board = $('#mboard'), ea = board.querySelector(`[data-i="${a}"]`), eb = board.querySelector(`[data-i="${b}"]`);
    const pos = i => [i % 7, (i / 7) | 0];
    const mv = (el, i) => { const [x, y] = pos(i); place(el, x, y); };
    mv(ea, b); mv(eb, a); await wait(170);
    const res = MX.swap(run.st, a, b);
    if (!res) { mv(ea, a); mv(eb, b); ea.classList.add('nope'); setTimeout(() => ea.classList.remove('nope'), 400); await wait(170); busy = false; drawBoard(run.st.g, true); return; }
    run.used += 1;
    for (const step of res.steps) {
      Object.entries(step.counts).forEach(([t, c]) => { if (run.left[t] != null) run.left[t] = Math.max(0, run.left[t] - c); });
      drawBoard(step.mid);
      if (step.made.length && navigator.vibrate) try { navigator.vibrate(15); } catch { /* not supported */ }
      const pts = step.cleared.length * 10 * (step.combo + 1) + step.made.length * 50;
      run.score += pts; const ms = $('#mscore'); if (ms) ms.textContent = fmt(run.score);
      { const cb = $('#combo'); cb.textContent = `${step.combo >= 1 ? CHEERS[Math.min(step.combo, 5)] + ' · ' : ''}+${pts}`; cb.classList.remove('show'); void cb.offsetWidth; cb.classList.add('show'); }
      $('#goals').innerHTML = goalsHtml();
      await wait(210);
      drawBoard(step.after);
      await wait(260);
    }
    drawBoard(res.grid);
    if (res.shuffled) { const cb = $('#combo'); cb.textContent = 'Fresh harvest, tiles reshuffled'; cb.classList.remove('show'); void cb.offsetWidth; cb.classList.add('show'); await wait(300); }
    $('#moves').innerHTML = movesHtml();
    if (Object.values(run.left).every(v => v === 0)) win();
    else if (run.used >= MX.limit(run.lvl)) outOfMoves();
    busy = false;
  }
  function win() {
    const m = mstate(), L = run.lvl.L, stars = MX.stars(run.lvl, run.used), first = !m.cleared[L];
    m.stars[L] = Math.max(m.stars[L] || 0, stars); m.cleared[L] = true;
    m.unlocked = Math.max(m.unlocked, L + 1);
    if (first) S.seeds = (S.seeds || 0) + 1;
    const bonus = Math.max(0, run.lvl.moves - run.used) * 30; run.score += bonus;
    const sc0 = scst(), best = run.score > (sc0.match[L] || 0); if (best) sc0.match[L] = run.score;
    sc0.last.match = { score: run.score, label: `Garden Match · level ${L} · ${'★'.repeat(stars)}`, at: Date.now() };
    persist();
    run.done = true; run.result = { stars, first, bonus, best, msg: line(stars === 3 ? 'match3' : 'match'), pause: L % 5 === 0 ? line('pause') : '' }; persist();
    burst($('#mboard'), PHASE_COLOR[Cy.label(S.profile, todayIso())]);
    $('#mafter').innerHTML = winHtml(run.result);
    $('#mafter').scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
  }
  // The level ends when the moves run out. No lives, no waiting: try again any time.
  function outOfMoves() {
    run.done = true; run.result = { out: true, msg: line('out') }; persist();
    $('#mafter').innerHTML = outHtml();
    $('#mafter').scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
  }
  function outHtml() {
    const goal = Object.values(run.lvl.goals).reduce((a, b) => a + b, 0), got = goal - Object.values(run.left).reduce((a, b) => a + b, 0);
    return `<section class="reveal"><div class="rcard big flip"><span class="label">Level ${run.lvl.L} · out of moves</span>
      <div class="bigscore"><strong>${got} of ${goal}</strong><span>gathered · ${fmt(run.score)} points</span></div>
      <p>${esc(run.result.msg)}</p></div></section>
      <button class="primary" data-level="${run.lvl.L}">Try again</button>
      <button class="ghost" data-view="path">Back to the path</button>`;
  }
  function winHtml(r) {
    const L = run.lvl.L, next = L + 1, nextLocked = next > FREE_LEVELS && !paid();
    return `<section class="reveal"><div class="rcard big flip winner">
      <div class="stars">${[1, 2, 3].map(k => `<span class="${k <= r.stars ? 'on' : ''}" style="--k:${k}">★</span>`).join('')}</div>
      <div class="bigscore"><strong>${fmt(run.score)}</strong><span>points${r.bonus ? ` · includes ${fmt(r.bonus)} for moves to spare` : ''}${r.best ? ' · new best' : ''}</span></div>
      <span class="label">Level ${L} cleared${r.first ? ' · +1 Moon Seed' : ''}</span>
      <p>${esc(r.msg)}${r.first ? ' A golden flower is growing in your garden.' : ''}</p></div></section>
      ${scoreShareRow('match')}
      ${nextLocked ? `<p class="quiet">You've cleared every free level. Flow opens the rest of the path.</p><button class="primary" data-go="plans">See Flow</button>` : `<button class="primary" data-level="${next}">Next level</button>`}
      <button class="ghost" data-view="path">Back to the path</button>
      ${r.pause ? `<p class="note">${esc(r.pause)}</p>` : ''}`;
  }
  function bindBoard() {
    const board = $('#mboard'); let start = null;
    board.addEventListener('pointerdown', e => {
      const el = e.target.closest('.gem'); if (!el || busy || run.done) return;
      start = { i: Number(el.dataset.i), x: e.clientX, y: e.clientY };
    });
    board.addEventListener('pointerup', e => {
      if (!start) return; const s = start; start = null;
      const dx = e.clientX - s.x, dy = e.clientY - s.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) > 18) {
        const [x, y] = [s.i % 7, (s.i / 7) | 0];
        const j = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? (x < 6 ? s.i + 1 : -1) : (x > 0 ? s.i - 1 : -1)) : (dy > 0 ? (y < 6 ? s.i + 7 : -1) : (y > 0 ? s.i - 7 : -1));
        if (j >= 0) trySwap(s.i, j);
        return;
      }
      tapGem(s.i);
    });
    board.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.gem')) { e.preventDefault(); tapGem(Number(e.target.closest('.gem').dataset.i)); } });
  }
  function tapGem(i) {
    if (busy || run.done) return;
    if (run.sel != null && MX.adjacent(7, run.sel, i)) return trySwap(run.sel, i);
    run.sel = run.sel === i ? null : i;
    $('#mboard').querySelectorAll('.gem').forEach(el => el.classList.toggle('sel', Number(el.dataset.i) === run.sel));
  }


  // ---------- Together: gentle, anonymous sharing ----------
  const SOC = window.NVSocial;
  const tstate = () => (S.together = S.together || { answers: {}, sharePhase: false, sent: {}, felt: {}, inbox: [] });
  function together() {
    const T = tstate(), d = todayIso(), wk = SOC.weekKey(d), TC = C.together;
    const qi = Math.floor(Cy.daysBetween('2026-01-05', wk) / 7), q = TC.questions[((qi % TC.questions.length) + TC.questions.length) % TC.questions.length];
    const mine = T.answers[wk + q.id], sentToday = T.sent[d] || 0, lab = Cy.label(S.profile, d);
    const card = C.deck[Math.abs(Cy.daysBetween('2026-01-01', d)) % C.deck.length];
    screen.innerHTML = `
      <div><p class="label">Together</p><h1>You're not the only one</h1></div>
      <p class="note">Preview mode: the community opens with the pilot. Numbers below are samples, not real members.</p>
      <section class="card">
        <p class="label">This week's circle question</p><h2>${esc(q.text)}</h2>
        <div class="answers" id="answers">${q.answers.map((a, k) => `<button class="answer ${mine === k ? 'picked' : ''}" data-answer="${k}" data-q="${q.id}" ${mine != null ? 'disabled' : ''}><span>${esc(a)}</span><i style="width:0%"></i><b></b></button>`).join('')}</div>
        <p class="quiet" id="ans-note">${mine != null ? 'Thanks for adding your answer. Here is how the circle answered.' : 'Tap one to add your answer and see how others answered.'}</p>
      </section>
      <section class="card">
        <div class="row"><h2>Send a kind note</h2><span class="quiet">${Math.max(0, TC.dailyNotes - sentToday)} left today</span></div>
        <p class="quiet">Pick a note and it goes to another member, anonymously. Notes are pre-written, so every one that arrives is kind.</p>
        <div class="notes ${notesOpen ? 'open' : ''}">${TC.notes.map((n, k) => `<button class="kind" data-note="${k}" ${sentToday >= TC.dailyNotes ? 'disabled' : ''}>${esc(n)}</button>`).join('')}</div>
        ${notesOpen ? '' : `<button class="ghost" data-more-notes>More notes (${TC.notes.length - 4})</button>`}
      </section>
      <section class="card">
        <div class="row"><h2>Notes for you</h2><span class="quiet">${T.inbox.length}</span></div>
        ${T.inbox.length ? T.inbox.slice(-5).reverse().map(x => `<blockquote class="got">${esc(TC.notes[x.note])}<cite>${x.sample ? 'Sample note' : 'From a member'}${x.phase ? ` in her ${esc(x.phase)} phase` : ''}</cite></blockquote>`).join('') : '<p class="quiet">Send a note and one will find its way back to you.</p>'}
      </section>
      <section class="card">
        <div class="row"><h2>Game scores this week</h2><span class="quiet">${(T.scores || []).filter(x => x.wk === wk).length} shared by you</span></div>
        <p class="quiet">Finish a Garden Match level or a Flow Puzzle, then tap Share to post your score here. Only the game, level and score are shared.</p>
        <ul class="scorefeed" id="scorefeed">${(T.scores || []).filter(x => x.wk === wk).slice().reverse().map(x => `<li><span><b>You</b>${x.phase ? ` · ${esc(x.phase)}` : ''}<br><span class="quiet">${esc(x.label)}</span></span><strong>${fmt(x.score)}</strong></li>`).join('')}</ul>
        <p class="label" id="sample-scores-label" hidden>Samples, not real members</p><ul class="scorefeed sample" id="sample-scores"></ul>
      </section>
      <section class="card">
        <p class="label">Today's Rhythm Card</p><p class="big">${esc(card.text)}</p>
        <button class="ghost felt ${T.felt[d] ? 'on' : ''}" data-felt ${T.felt[d] ? 'aria-pressed="true"' : 'aria-pressed="false"'}>${T.felt[d] ? 'You felt this' : 'I felt this'} <span id="felt-n"></span></button>
      </section>
      <section class="card">
        <label class="switch"><input type="checkbox" id="share-phase" ${T.sharePhase ? 'checked' : ''}> Show my phase name with what I share</label>
        <p class="quiet">Off by default. Only the name of the phase (${esc(lab)}) is shared, never dates, cycle days, check-ins or notes. Nothing you type ever leaves this phone.</p>
        <button class="ghost" data-support>When to seek support</button>
      </section>`;
    $('#share-phase').addEventListener('change', e => { T.sharePhase = e.target.checked; persist(); });
    SOC.api.felt(d).then(n => { const el = $('#felt-n'); if (el) el.textContent = `· ${n + (T.felt[d] ? 1 : 0)}`; });
    if (mine != null) showWeek(q, mine);
    SOC.api.scores(wk).then(list => { const el = $('#sample-scores'); if (!el || !list.length) return; $('#sample-scores-label').hidden = false;
      el.innerHTML = list.map(x => `<li><span><b>A member</b>${x.phase ? ` · ${esc(x.phase)}` : ''}<br><span class="quiet">${esc(x.label)}</span></span><strong>${fmt(x.score)}</strong></li>`).join(''); });
  }
  async function showWeek(q, mine) {
    const counts = await SOC.api.week(SOC.weekKey(todayIso()) + q.id, q.answers);
    counts[mine] += 1;
    const total = counts.reduce((a, b) => a + b, 0);
    const box = $('#answers'); if (!box) return;
    box.querySelectorAll('.answer').forEach((b, k) => {
      const pct = Math.round((counts[k] / total) * 100);
      b.querySelector('b').textContent = pct + '%';
      requestAnimationFrame(() => { b.querySelector('i').style.width = pct + '%'; });
    });
  }

  function map() {
    const p = S.profile, d = todayIso(), dates = Object.keys(S.checkins).filter(k => METRICS.some(m => S.checkins[k][m]));
    const cyc = Math.max(1, Cy.cycleNumber(p, d));
    const week = dates.filter(k => Cy.daysBetween(k, d) < 7 && Cy.daysBetween(k, d) >= 0);
    let letter = '';
    if (paid()) {
      if (week.length < 2) letter = '<p>Check in on two or more days this week and your Pattern Letter appears here on Sunday.</p>';
      else {
        const best = week.reduce((a, b) => ((S.checkins[b].Energy || 0) > (S.checkins[a].Energy || 0) ? b : a));
        const avgCap = week.map(k => S.checkins[k].Capacity).filter(Boolean);
        const cap = avgCap.length ? avgCap.reduce((a, b) => a + b, 0) / avgCap.length : 0;
        letter = `<p>You checked in ${week.length} of the last 7 days. Your highest energy was on ${esc(Cy.parse(best).toLocaleDateString(undefined, { weekday: 'long' }))}, in your ${esc(Cy.label(p, best))} days.</p>
          <p>${cap && cap < 3 ? 'Capacity ran a little low this week. Experiment: leave one evening next week completely unplanned.' : 'Capacity held up this week. Experiment: notice which day you naturally want to start new things.'}</p>
          <p class="quiet">That's your week. See you Sunday.</p>`;
      }
    }
    screen.innerHTML = `
      <h1>Your Cycle Map</h1>
      <p>${dates.length ? `You're in ${p.mode === 'rhythm' ? 'loop' : 'cycle'} ${cyc}. Your map gets clearer with each one.` : 'Your map fills in as you check in. After one full cycle you will see your first pattern.'}</p>
      <section class="card"><h2>Energy</h2>${dates.length ? '' : '<p class="quiet">No check-ins yet. Your first one starts this map.</p><button class="ghost" data-go="today">Check in today</button>'}${bars(averages('Energy', dates))}<p class="label">Average of your check-ins, 1 to 5, kept on this phone.</p></section>
      ${paid() ? ['Focus', 'Capacity', 'Mood'].map(m => `<section class="card"><h2>${m}</h2>${bars(averages(m, dates))}</section>`).join('') : lockedBlock('Focus, capacity and mood layers')}
      ${paid() ? `<section class="card"><h2>Pattern Letter</h2>${letter}</section>` : `<section class="card"><h2>Pattern Letter</h2><p>Every Sunday, Flow sums up your week in plain words and suggests one small experiment.</p><button class="ghost" data-go="plans">See Flow</button></section>`}`;
  }

  let pantryFilter = 'All';
  function pantry() {
    const made = new Set(S.made), luteal = C.recipes.filter(r => r.phase === 'Luteal' && made.has(r.id)).length;
    const chips = ['All', 'Menstrual', 'Follicular', 'Ovulatory', 'Luteal', 'Any phase'];
    const show = C.recipes.filter(r => pantryFilter === 'All' || r.phase === pantryFilter);
    const locked = C.lockedRecipes.filter(r => pantryFilter === 'All' || r.phase === pantryFilter);
    const tile = r => `<div class="ptile" style="--dish:${PHASE_COLOR[r.phase] || '#A89886'}"><button class="pt-open" data-recipe="${r.id}" aria-label="${esc(r.name)}, ${esc(r.phase)}, about ${r.cal} calories${made.has(r.id) ? ', made' : ''}"><span class="pt-img"><img src="art/recipes/${r.id}.webp" alt="" loading="lazy" decoding="async"></span><span class="pt-text"><h3>${esc(r.name)}</h3><span class="quiet">${esc(r.phase)} · ${r.cal} cal</span></span>${made.has(r.id) ? '<span class="madebadge">Made ✓</span>' : ''}</button>${saveBtn('r:' + r.id, 'on-img')}</div>`;
    const ltile = r => `<div class="ptile locked" style="--dish:${PHASE_COLOR[r.phase]}"><button class="pt-open" data-go="${paid() ? '' : 'plans'}" ${paid() ? 'disabled' : ''}><span class="pt-img">${dish(r, 120).replace(/^<span class="dish"[^>]*>/, '').replace(/<\/span>$/, '')}</span><span class="pt-text"><h3>${esc(r.name)}</h3><span class="quiet">${esc(r.phase)}</span></span><span class="madebadge lockb">${paid() ? 'Soon' : 'Flow'}</span></button></div>`;
    screen.innerHTML = `
      <h1>Recipe Pantry</h1>
      <p>You've made ${made.size} of ${C.recipes.length} starter recipes.${made.size ? ' Each one you make fills a jar on your shelf.' : ' Tap one to start.'}</p>
      ${made.size >= 3 ? `<p class="note">Badge earned: Three recipes in. ${luteal >= 2 ? 'And a Luteal comfort cook.' : ''}</p>` : ''}
      <div class="chips" role="group" aria-label="Filter by phase">${chips.map(c => `<button class="chip" data-filter="${c}" aria-pressed="${pantryFilter === c}" ${c !== 'All' && c !== 'Any phase' ? `style="--c:${PHASE_COLOR[c]}"` : ''}>${c}</button>`).join('')}</div>
      <div class="pgrid">${show.map(tile).join('')}${locked.map(paid() ? tile : ltile).join('')}</div>
      ${!show.length && !locked.length ? '<p class="quiet">No recipes for this phase yet.</p>' : ''}
      ${locked.length && !paid() ? '<p class="quiet">Recipes marked Flow open with the full library.</p>' : ''}
      <p class="label">Calories are approximate. Recipes are general meal inspiration, not treatment.</p>`;
  }

  function recipeSheet(id) {
    const r = C.recipes.find(x => x.id === id) || (paid() && C.lockedRecipes.find(x => x.id === id)); if (!r) return;
    const made = S.made.includes(id);
    openSheet(`<figure class="hero"><img src="art/recipes/${r.id}.webp" alt="" decoding="async"></figure>
      <div class="row" style="justify-content:flex-start;gap:12px"><span class="pill" style="background:${PHASE_COLOR[r.phase]}">${esc(r.phase)}</span><span class="acts" style="margin-left:auto">${saveBtn('r:' + r.id)}${shareBtn('r:' + r.id)}</span></div>
      <h2>${esc(r.name)}</h2><p class="quiet">About ${r.cal} cal per serving · ${r.mins} min</p>
      <h3>You need</h3><ul class="clean">${r.ingredients.map(i => `<li>${esc(i)}</li>`).join('')}</ul>
      <h3>Method</h3><ol style="margin:0;padding-left:20px">${r.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
      <h3>Optional add-ins</h3><ul class="clean">${r.addins.map(a => `<li>${esc(a.item)}: ${esc(a.why)}, about +${a.cal} cal</li>`).join('')}</ul>
      <p class="note">${esc(r.why)}</p>
      <button class="${made ? 'ghost' : 'primary'}" data-made="${r.id}">${made ? 'Remove from my pantry' : 'I made this'}</button>
      ${paid() ? `<button class="ghost" data-print="r:${r.id}">Print recipe card</button>` : ''}`);
  }

  function plans() {
    const y = S.yearly;
    screen.innerHTML = `
      <button class="back" data-go="settings">‹ You</button>
      <h1>Go deeper into your pattern</h1>
      <div class="toggle" role="group" aria-label="Billing"><button data-bill="year" aria-pressed="${y}">Yearly</button><button data-bill="month" aria-pressed="${!y}">Monthly</button></div>
      ${C.tiers.map(t => `<section class="card tier ${t.main ? 'main' : ''}"><div class="row"><h2>${esc(t.name)}</h2><span style="font-family:Montserrat,sans-serif">${esc(y ? t.year : t.month)}</span></div><p>${esc(RECIPES && t.descRecipes ? t.descRecipes : t.desc)}</p>${S.plan === t.id || (t.id === 'seed' && S.plan === 'seed') ? '<p class="label">Your plan</p>' : ''}</section>`).join('')}
      <section class="card"><h2>Founding member</h2><p>Flow at $39 a year, locked in for as long as you stay. Limited to the first 300 people from the Nadi Vida email list.</p></section>
      <div class="sticky-cta"><button class="accent" data-join>Join the founding list</button></div>
      <p class="label" style="text-align:center">7-day free trial when payments open. A reminder 2 days before any charge. Cancel in two taps.</p>
      <section class="card"><h2>Pilot testing</h2><p class="quiet">Payments are not switched on yet. Preview any plan on this device. Nothing is charged.</p>
        <div class="toggle" role="group" aria-label="Preview a plan">${['seed', 'flow', 'circle'].map(id => `<button data-preview-plan="${id}" aria-pressed="${S.plan === id}">${PLAN_NAME[id]}</button>`).join('')}</div></section>`;
  }

  function settings() {
    const p = S.profile;
    screen.innerHTML = `
      <h1>You</h1>
      ${collectionsHtml()}
      <section class="card"><div class="row"><h2>Your plan</h2><span class="quiet">${paid() ? PLAN_NAME[S.plan] + ' (preview)' : 'Seed, free'}</span></div><button class="primary" data-go="plans">${paid() ? 'Change preview plan' : 'See plans'}</button></section>
      ${circle() ? circleHtml() : ''}
      ${paid() ? `<section class="card"><h2>Printable pages</h2><p class="quiet">Print a page to keep beside your planner. It prints from this phone, so nothing leaves the device.</p><button class="ghost" data-print="week">Weekly check-in sheet</button><button class="ghost" data-print="map">This cycle's map summary</button></section>` : ''}
      <section class="card"><h2>Your rhythm</h2><p>${p.mode === 'rhythm' ? 'Rhythm mode, a 28-day loop' : `Cycle mode, about ${p.length} days`}, started ${esc(Cy.parse(p.start).toLocaleDateString())}.</p><button class="ghost" data-edit>Edit</button></section>
      <section class="card"><h2>Your data stays here</h2><p>Check-ins, notes and cycle dates are stored only on this device. Export a copy to move phones or keep a backup.</p>
        <button class="ghost" data-export>Export my data</button>
        <label class="ghost filebtn">Import a backup<input type="file" id="import" accept="application/json,.json" class="sr-only"></label>
        <button class="ghost" data-wipe style="color:var(--terra)">Delete everything</button></section>
      <section class="card">${supportHtml()}</section>
      ${installHint()}
      <img class="brandmark" src="art/logo-mark.webp" alt="" width="360" height="200">
      <p class="label" style="text-align:center">Nadi Vida Flow pilot · build ${BUILD} · Content is general wellness education, not medical advice.</p>`;
    $('#import').addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      try { S = Store.validate(JSON.parse(await f.text())); await persist(); flash = 'Backup imported.'; go('today'); }
      catch (err) { openSheet(`<h2>Couldn't import</h2><p>${esc(err.message)}</p>`); }
    });
  }

  const BUILD = '2026-12-21';
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  function installHint() {
    if (standalone()) return '';
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
    return `<section class="card"><h2>Put it on your home screen</h2><p>${ios ? 'In Safari, tap the Share button, then <b>Add to Home Screen</b>.' : 'In Chrome, open the menu (three dots), then <b>Add to Home screen</b> or <b>Install app</b>.'} It opens full screen like an app and works offline.</p></section>`;
  }

  // ---------- Circle ----------
  function circleHtml() {
    return `<section class="card circle-card"><p class="label">Circle</p><h2>Your Circle space</h2>
      <div class="cx"><h3>Monthly live workshop</h3><p class="quiet">Workshops are not scheduled yet. When they are, the date, topic and join link will appear here, with a reminder only if you turn one on.</p></div>
      <div class="cx"><h3>New collections, included</h3><ul class="clean">${C.circle.collections.map(c => `<li>${esc(c.name)} <span class="quiet">· ${esc(c.note)}</span></li>`).join('')}</ul><p class="quiet">Each one opens here at no extra cost when it is released.</p></div>
      <div class="cx"><h3>15% off printed journals</h3><p class="quiet">Your member code will appear here when the printed journals go on sale.</p></div>
    </section>`;
  }

  // ---------- printable pages ----------
  function printPage(kind) {
    const d = todayIso(), p = S.profile;
    let html = '';
    if (kind.startsWith('r:')) {
      const id = kind.slice(2), r = C.recipes.find(x => x.id === id) || C.lockedRecipes.find(x => x.id === id);
      html = `<p class="pl">Nadi Vida Flow · ${esc(r.phase)}</p><h1>${esc(r.name)}</h1><p>About ${r.cal} cal per serving · ${r.mins} min</p>
        <img src="art/recipes/${r.id}.webp" alt="">
        <h2>You need</h2><ul>${r.ingredients.map(i => `<li>${esc(i)}</li>`).join('')}</ul>
        <h2>Method</h2><ol>${r.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
        <h2>Optional add-ins</h2><ul>${r.addins.map(a => `<li>${esc(a.item)}: ${esc(a.why)}, about +${a.cal} cal</li>`).join('')}</ul>
        <p><i>${esc(r.why)}</i></p><p class="pl">Calories are approximate. General meal inspiration, not treatment.</p>`;
    } else if (kind === 'week') {
      const days = Array.from({ length: 7 }, (_, i) => Cy.addDays(d, i));
      html = `<p class="pl">Nadi Vida Flow</p><h1>Weekly check-in</h1><p>Circle a number from 1 to 5. Skip any day you like.</p>
        <table><tr><th></th>${days.map(x => `<th>${esc(Cy.parse(x).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' }))}<br><small>${esc(Cy.label(p, x))}</small></th>`).join('')}</tr>
        ${METRICS.map(m => `<tr><th>${m}</th>${days.map(() => '<td>1 2 3 4 5</td>').join('')}</tr>`).join('')}
        <tr><th>One line</th>${days.map(() => '<td class="ln"></td>').join('')}</tr></table>
        <p class="pl">You're not inconsistent. You're rhythmic.</p>`;
    } else {
      const dates = Object.keys(S.checkins);
      html = `<p class="pl">Nadi Vida Flow</p><h1>Cycle map summary</h1><p>${dates.length} check-ins so far. Averages by ${p.mode === 'rhythm' ? 'week' : 'phase'}, from your own notes.</p>
        ${METRICS.map(m => `<h2>${m}</h2><table>${averages(m, dates).map(r => `<tr><th>${esc(r.name)}</th><td>${r.val ? r.val.toFixed(1) + ' of 5' : 'No check-ins yet'}</td></tr>`).join('')}</table>`).join('')}
        <p class="pl">Patterns, not predictions. Your experience is the authority.</p>`;
    }
    let box = document.getElementById('print'); if (!box) { box = document.createElement('div'); box.id = 'print'; document.body.appendChild(box); }
    box.innerHTML = html;
    document.body.classList.add('printing');
    const done = () => document.body.classList.remove('printing');
    addEventListener('afterprint', done, { once: true });
    const img = box.querySelector('img');
    const go2 = () => { try { window.print(); } catch (e) { done(); } };
    img && !img.complete ? img.addEventListener('load', go2, { once: true }) : go2();
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `nadi-vida-flow-${todayIso()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // ---------- routing ----------
  const SCREENS = { today, play, together, map, pantry, plans, settings };
  function render() {
    if (!S.profile) return onboarding();
    if (tab === 'pantry' && !RECIPES) tab = 'today';
    tabs.hidden = false;
    const navTab = tab === 'plans' ? 'settings' : tab;
    tabs.querySelectorAll('button').forEach(b => b.dataset.tab === navTab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    screen.className = tab;
    SCREENS[tab]();
    // Stagger the screen's sections in when the view changes (not on every re-render).
    const viewKey = tab + (tab === 'play' ? ':' + playView : '');
    if (viewKey !== lastView && !calm()) {
      [...screen.children].forEach((el, i) => { el.style.setProperty('--i', Math.min(i, 8)); el.classList.add('rise'); });
      screen.classList.add('entering'); setTimeout(() => screen.classList.remove('entering'), 1400);
    }
    screen.querySelectorAll('[data-snap]').forEach(row => {
      const dots = row.nextElementSibling?.classList.contains('snapdots') ? [...row.nextElementSibling.children] : [];
      if (dots.length) row.addEventListener('scroll', () => {
        const w = row.firstElementChild?.getBoundingClientRect().width || 1, k = Math.round(row.scrollLeft / (w + 12));
        dots.forEach((d, i) => d.classList.toggle('on', i === Math.min(k, dots.length - 1)));
      }, { passive: true });
    });
    const tl = screen.querySelector('.tl');
    if (tl) calm() ? tl.classList.add('in') : requestAnimationFrame(() => requestAnimationFrame(() => tl.classList.add('in')));
    lastView = viewKey;
    const grow = () => screen.querySelectorAll('.bar i[data-w]').forEach((el, i) => { el.style.transitionDelay = calm() ? '0s' : i * 60 + 'ms'; el.style.width = el.dataset.w + '%'; });
    calm() ? grow() : requestAnimationFrame(() => requestAnimationFrame(grow));
  }
  const ORDER = ['today', 'play', 'together', 'map', 'pantry', 'settings', 'plans'];
  function go(t) {
    const next = SCREENS[t] ? t : 'today', from = ORDER.indexOf(tab), to = ORDER.indexOf(next);
    const swap = () => { tab = next; render(); screen.scrollTop = 0; screen.focus({ preventScroll: true }); };
    // A soft cross-fade between screens, drifting the way the tabs are laid out.
    if (document.startViewTransition && !calm() && next !== tab) {
      document.documentElement.dataset.dir = to < from ? 'back' : 'fwd';
      document.startViewTransition(swap);
    } else swap();
  }

  tabs.addEventListener('click', e => { const b = e.target.closest('button[data-tab]'); if (b) go(b.dataset.tab); });
  document.addEventListener('click', async e => {
    const turn = e.target.closest('[data-turn]');
    if (turn) {
      const card = turn.closest('.lenscard'), on = !card.classList.contains('turned');
      card.classList.toggle('turned', on);
      card.querySelector('.front').setAttribute('aria-hidden', on); card.querySelector('.back').setAttribute('aria-hidden', !on);
      card.querySelectorAll('.front button').forEach(b => b.tabIndex = on ? -1 : 0);
      card.querySelectorAll('.back button').forEach(b => b.tabIndex = on ? 0 : -1);
      card.querySelector('.front [data-turn]').setAttribute('aria-expanded', on);
      (on ? card.querySelector('.back [data-turn]') : card.querySelector('.front [data-turn]')).focus({ preventScroll: true });
      return;
    }
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.save) { saveSheet(t.dataset.save); return; }
    if (t.dataset.saveTo) { doSave(t.dataset.k, t.dataset.saveTo, t); return; }
    if (t.dataset.unsave) { const S2 = sv(); S2.items = S2.items.filter(x => x.k !== t.dataset.unsave); persist(); sheet.close(); toast('Removed'); render(); return; }
    if (t.dataset.share) { shareCard(t.dataset.share); return; }
    if (t.dataset.shareScore) {
      const l = scst().last[t.dataset.shareScore]; if (!l) return;
      const T = tstate(), d = todayIso(), wk = SOC.weekKey(d); T.scores = T.scores || [];
      if (T.scores.some(x => x.at === l.at)) { toast('Already shared'); return; }
      const phase = T.sharePhase ? Cy.label(S.profile, d) : null;
      T.scores.push({ wk, game: t.dataset.shareScore, label: l.label, score: l.score, phase, at: l.at });
      await SOC.api.shareScore(t.dataset.shareScore, l.score, l.label, phase);
      persist(); burst(t, '#3F6F68'); toast('Shared to Together'); t.disabled = true; t.textContent = 'Shared to Together'; return;
    }
    if (t.dataset.col) { colSheet(t.dataset.col); return; }
    if (t.dataset.glow) { glowAct(t.dataset.glow, t); return; }
    if (t.dataset.gslot) { gd.picks[Number(t.dataset.gslot)] = t.dataset.gc; const y = screen.scrollTop; render(); screen.scrollTop = y; return; }
    if (t.dataset.gframe) { const fr = GW.frames.find(x => x.id === t.dataset.gframe); if (fr.flow && !paid()) { go('plans'); return; } gd.frame = fr.id; const y = screen.scrollTop; render(); screen.scrollTop = y; return; }
    if (t.dataset.glowOpen) { glowOpen(t.dataset.glowOpen); return; }
    if (t.dataset.glowShare) { const b = t.dataset.glowShare === gd?.id && gd.blob ? gd.blob : await Store.getImg(t.dataset.glowShare); if (b) shareBlob(b, `nadi-vida-aura-${t.dataset.glowShare}.jpg`, 'Aura portrait'); return; }
    if (t.dataset.glowDel) { const st = gstate(); st.items = st.items.filter(x => x.id !== t.dataset.glowDel); await Store.delImg(t.dataset.glowDel); persist(); sheet.close(); toast('Portrait deleted'); render(); return; }
    if (t.dataset.filter) { pantryFilter = t.dataset.filter; render(); return; }
    if (t.dataset.go) { if (sheet.open) sheet.close(); go(t.dataset.go); }
    else if (t.dataset.recipe) { if (RECIPES) recipeSheet(t.dataset.recipe); }
    else if (t.dataset.made) {
      const id = t.dataset.made;
      if (!S.made.includes(id)) burst(t, PHASE_COLOR[(C.recipes.find(r => r.id === id) || C.lockedRecipes.find(r => r.id === id) || {}).phase] || '#A94C47');
      S.made = S.made.includes(id) ? S.made.filter(x => x !== id) : [...S.made, id];
      persist(); sheet.close(); render();
    }
    else if (t.hasAttribute('data-close')) sheet.close();
    else if (t.hasAttribute('data-support')) openSheet(supportHtml());
    else if (t.hasAttribute('data-deck')) deckSheet();
    else if (t.dataset.stack) stackAct(t.dataset.stack);
    else if (t.dataset.view) { if (t.dataset.view === 'glow') glowStep = 'home'; playView = t.dataset.view; if (t.dataset.view !== 'match') run = run && run.done ? null : run; render(); screen.scrollTop = 0; }
    else if (t.dataset.level) { const L = Number(t.dataset.level); if (L > FREE_LEVELS && !paid()) { go('plans'); return; } startLevel(L); }
    else if (t.dataset.answer) {
      const T = tstate(), wk = SOC.weekKey(todayIso()), k = Number(t.dataset.answer), q = C.together.questions.find(x => x.id === t.dataset.q);
      T.answers[wk + q.id] = k; persist();
      SOC.api.answer(q.id, k, T.sharePhase ? Cy.label(S.profile, todayIso()) : null);
      burst(t, PHASE_COLOR[Cy.label(S.profile, todayIso())]); render();
    }
    else if (t.dataset.note) {
      const T = tstate(), d = todayIso(); if ((T.sent[d] || 0) >= C.together.dailyNotes) return;
      await SOC.api.sendNote(Number(t.dataset.note), T.sharePhase ? Cy.label(S.profile, d) : null);
      T.sent[d] = (T.sent[d] || 0) + 1;
      if (!T.inbox.some(x => x.day === d)) (await SOC.api.inbox(d, C.together.notes)).forEach(x => T.inbox.push({ ...x, day: d }));
      persist(); burst(t, PHASE_COLOR[Cy.label(S.profile, d)]);
      openSheet(`<h2>Note sent</h2><p class="big">${esc(C.together.notes[Number(t.dataset.note)])}</p><p class="quiet">It will reach another member anonymously${tstate().sharePhase ? ', with your phase name' : ''}. In preview mode it stays on this phone.</p>`);
      render();
    }
    else if (t.hasAttribute('data-more-notes')) { notesOpen = true; render(); }
    else if (t.hasAttribute('data-felt')) { const T = tstate(), d = todayIso(); T.felt[d] = !T.felt[d]; if (T.felt[d]) burst(t, PHASE_COLOR[Cy.label(S.profile, d)]); persist(); render(); }
    else if (t.dataset.tile) turnTile(Number(t.dataset.tile), t);
    else if (t.hasAttribute('data-practice')) { newGame('practice'); render(); }
    else if (t.dataset.size) {
      const n = Number(t.dataset.size);
      if (n === 6 && !paid()) { go('plans'); return; }
      S.size = n; const log = dayLog(todayIso());
      if (!S.game || !S.game.solved) newGame(log.daily ? 'practice' : 'daily'); persist(); render();
    }
    else if (t.dataset.bill) { S.yearly = t.dataset.bill === 'year'; persist(); render(); }
    else if (t.dataset.previewPlan) { S.plan = t.dataset.previewPlan; persist(); toast(`Previewing ${PLAN_NAME[S.plan]}`); render(); }
    else if (t.dataset.print) printPage(t.dataset.print);
    else if (t.hasAttribute('data-join')) openSheet('<h2>Thanks for your interest</h2><p>The founding list opens with the pilot. Sign up on nadivida.com to hear first. Nothing is charged here.</p>');
    else if (t.hasAttribute('data-edit')) onboarding();
    else if (t.hasAttribute('data-export')) exportData();
    else if (t.hasAttribute('data-wipe')) openSheet('<h2>Delete everything?</h2><p>This removes every check-in, note and setting from this device. It cannot be undone. Export first if you want a copy.</p><button class="accent" data-wipe-yes>Delete everything</button>');
    else if (t.hasAttribute('data-wipe-yes')) { await Store.wipe(); S = Store.blank(); sheet.close(); tab = 'today'; render(); }
  });
  sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });
  sheet.addEventListener('submit', e => {
    const f = e.target.closest('form.newcol'); if (!f) return;
    e.preventDefault(); const name = f.querySelector('input').value; if (name.trim()) doSave(f.dataset.k, name, f.querySelector('button'));
  });

  if (!RECIPES) { const pb = tabs.querySelector('[data-tab=pantry]'); if (pb) pb.remove(); tabs.style.gridTemplateColumns = 'repeat(5,minmax(0,1fr))'; }
  Store.load().then(s => { S = s; render(); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
