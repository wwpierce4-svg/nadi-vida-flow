(() => {
  const C = window.NV_CONTENT, Cy = window.NVCycle, Store = window.NVStore;
  const METRICS = ['Energy', 'Mood', 'Focus', 'Capacity'];
  const PHASE_COLOR = { Menstrual: 'var(--menstrual)', Follicular: 'var(--follicular)', Ovulatory: 'var(--ovulatory)', Luteal: 'var(--luteal)', 'Week 1': 'var(--menstrual)', 'Week 2': 'var(--follicular)', 'Week 3': 'var(--ovulatory)', 'Week 4': 'var(--luteal)', 'Any phase': '#A89886' };
  const $ = s => document.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const screen = $('#screen'), tabs = $('#tabs'), sheet = $('#sheet'), sheetBody = $('#sheet-body');

  let S = null, tab = 'today', flash = '', reveal = null, grewToday = false;
  const paid = () => S.plan !== 'seed';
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
      <text x="64" y="64" text-anchor="middle" font-family="Poppins,sans-serif" font-weight="600" font-size="28" fill="${ink}">${now}</text>
      <text x="64" y="82" text-anchor="middle" font-family="Lora,serif" font-size="12" fill="#5C5246">of ${len} days</text></svg>`;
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
    return `<svg viewBox="0 0 ${W} 150" width="100%" role="img" aria-label="Rhythm Garden with ${n} plants">
      <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F3E8D2"/><stop offset="1" stop-color="#E7EDDD"/></linearGradient></defs>
      <rect width="${W}" height="150" rx="18" fill="url(#sky)"/>
      <circle cx="292" cy="34" r="16" fill="#F1CB7E" fill-opacity=".75"/>
      <path d="M0 112Q90 92 170 108T340 100V150H0z" fill="#C9D6B8"/>
      <path d="M0 126Q110 112 200 124T340 120V150H0z" fill="#B3C49F"/>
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
      <circle cx="48" cy="48" r="20" fill="#2F5D62"/><circle cx="48" cy="48" r="8" fill="#F3D9A4"/></svg>
      <h2>${esc(title)}</h2>`;
  }
  function deckSheet() {
    const have = new Set(S.cards || []);
    openSheet(`<h2>Your Rhythm Cards</h2><p class="quiet">${have.size} of ${C.deck.length} collected. A new one appears with each day's first check-in, and you keep every one.</p>
      <div class="deck">${C.deck.map(c => have.has(c.id)
        ? `<div class="rcard"><span class="label">${esc(c.kind)}</span><p>${esc(c.text)}</p></div>`
        : '<div class="rcard back" aria-label="Not found yet"></div>').join('')}</div>`);
  }
  function bars(rows) {
    return rows.map(r => `<div class="row"><span style="width:92px;font-size:14px">${esc(r.name)}</span><div class="bar"><i data-w="${r.val ? r.val / 5 * 100 : 0}" style="width:0;background:${PHASE_COLOR[r.name]}"></i></div><span style="width:30px;text-align:right;font-size:13px">${r.val ? r.val.toFixed(1) : '–'}</span></div>`).join('');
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

  // ---------- onboarding ----------
  function onboarding() {
    tabs.hidden = true;
    const p = S.profile || { name: '', mode: 'cycle', start: todayIso(), length: 28 };
    screen.innerHTML = `
      <div><p class="label">Welcome to</p><h1>Nadi Vida Flow</h1></div>
      <p>You're not inconsistent. You're rhythmic. Check in for a minute a day and watch your own pattern take shape.</p>
      <form id="ob" class="card">
        <label>What should we call you? (optional)<input id="ob-name" value="${esc(p.name)}" autocomplete="given-name"></label>
        <fieldset style="border:0;padding:0;margin:0;display:flex;flex-direction:column;gap:8px">
          <legend class="label" style="margin-bottom:6px">How do you want to follow your rhythm?</legend>
          <label style="flex-direction:row;align-items:center"><input type="radio" name="mode" value="cycle" ${p.mode === 'cycle' ? 'checked' : ''}> By my menstrual cycle</label>
          <label style="flex-direction:row;align-items:center"><input type="radio" name="mode" value="rhythm" ${p.mode === 'rhythm' ? 'checked' : ''}> Rhythm mode, a 28-day loop (no period needed)</label>
        </fieldset>
        <label><span id="ob-start-label">First day of your last period</span><input id="ob-start" type="date" value="${esc(p.start)}" max="${todayIso()}" required></label>
        <label>Usual cycle length in days<input id="ob-len" type="number" min="20" max="45" value="${esc(p.length)}" required></label>
        <label style="flex-direction:row;align-items:flex-start"><input id="ob-age" type="checkbox" required ${S.profile ? 'checked' : ''} style="min-height:auto;margin-top:5px"> I am 18 or older</label>
        <p class="note">Your check-ins stay on this phone. We never see your cycle, moods or notes.</p>
        <button class="primary" type="submit">${S.profile ? 'Save changes' : 'Start my rhythm'}</button>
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
    const ph = Cy.phase(p, d), pool = C.recipes.filter(r => p.mode === 'rhythm' || r.phase === ph || r.phase === 'Any phase');
    const recipe = pool[((n % pool.length) + pool.length) % pool.length];
    const days = Object.keys(S.checkins).sort(), count = days.length, last = days.filter(x => x < d).pop();
    const resting = count && !S.checkins[d] && last && Cy.daysBetween(last, d) > 1;
    const next = C.milestones.find(m => m.at > count);
    const hour = new Date().getHours(), greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    const lens = C.lenses[prompt.lens], have = (S.cards || []).length;
    screen.innerHTML = `
      <header class="sky" style="background:linear-gradient(160deg,${g1},${g2});--ph:${PHASE_COLOR[lab]}">
        <div class="sky-text">
          <p class="sky-label">${esc(Cy.parse(d).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }))}</p>
          <h1>${greet}${p.name ? ',<br>' + esc(p.name) : ''}</h1>
          <span class="glass">${esc(lab)}${p.mode === 'rhythm' ? '' : ' phase'}</span>
        </div>
        ${cycleRing(p, d)}
      </header>
      <section class="card garden">
        ${gardenScene()}
        <div class="row"><h2>Rhythm Garden</h2><span class="quiet">${count} ${count === 1 ? 'plant' : 'plants'}${S.seeds ? ` · ${S.seeds} golden` : ''}</span></div>
        <p class="quiet">${resting ? 'Your garden rested while you were away. Nothing wilted.' : count ? `Each check-in grows a plant in today's colour.${next ? ` ${next.at - count} more until "${esc(next.title)}".` : ''}` : 'Your first check-in plants the first seed.'}</p>
      </section>
      <section class="card" aria-labelledby="ci">
        <div class="row"><h2 id="ci">60-second check-in</h2><span class="quiet">optional</span></div>
        ${METRICS.map(m => `<div class="row"><span class="metric">${m}</span><div class="dots" role="group" aria-label="${m}">${[1, 2, 3, 4, 5].map(v => `<button class="dot" data-m="${m}" data-v="${v}" aria-pressed="${ck[m] === v}" aria-label="${m} ${v} of 5" style="--ph:${PHASE_COLOR[lab]}">${v}</button>`).join('')}</div></div>`).join('')}
        <label>One line about today<textarea id="ci-note" maxlength="280" placeholder="Slept badly, but the walk helped.">${esc(ck.note || '')}</textarea></label>
        ${flash ? `<p class="note" role="status">${esc(flash)}</p>` : ''}
      </section>
      ${reveal ? `<section class="reveal"><div class="rcard big flip"><span class="label">New Rhythm Card · ${esc(reveal.kind)}</span><p>${esc(reveal.text)}</p></div></section>` : ''}
      <button class="deckbtn" data-deck><span class="minis">${[0, 1, 2].map(i => `<i style="background:${['#A94C47', '#A8BFA3', '#D8C3A5'][i]}"></i>`).join('')}</span><span><b>Your Rhythm Cards</b><br><span class="quiet">${have} of ${C.deck.length} collected</span></span></button>
      <section class="card lenscard" style="--lens:${lens.color}">
        <div class="row" style="justify-content:flex-start"><span class="pill lens" style="background:${lens.color}">${esc(prompt.lens)}</span><span class="quiet">Today's lens</span></div>
        <h2>${esc(prompt.title)}</h2><p>${esc(prompt.body)}</p>
        <button class="recipe inline" data-recipe="${recipe.id}">
          ${bowl(recipe.phase, 52)}
          <span><h3>${esc(recipe.name)}</h3><span class="quiet">${esc(recipe.phase)} · about ${recipe.cal} cal · ${recipe.mins} min</span></span>
        </button>
      </section>
      <section class="fact"><p class="label">Fact card · evidence: ${esc(fact.evidence)}</p><p>${esc(fact.text)}</p></section>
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
  function dayLog(d) { return S.puzzles[d] || (S.puzzles[d] = { daily: false, practice: 0 }); }
  function newGame(kind) {
    const d = todayIso(), log = dayLog(d), n = S.size || 5;
    const key = kind === 'daily' ? `daily-${d}-${n}` : `practice-${d}-${n}-${log.practice + 1}`;
    const g = G.generate(key, n);
    S.game = { key, kind, n, src: g.src, base: g.base, turns: g.turns, solved: false };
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
  function play() {
    const d = todayIso(), log = dayLog(d), lab = Cy.label(S.profile, d), col = PHASE_COLOR[lab];
    if (!S.game || (S.game.solved && S.game.kind === 'daily' && !log.daily) || !S.game.key.includes(d)) newGame(log.daily ? 'practice' : 'daily');
    const g = S.game, practiceLeft = paid() ? Infinity : Math.max(0, FREE_PRACTICE - log.practice);
    const title = g.kind === 'daily' ? "Today's puzzle" : `Practice puzzle ${log.practice + (g.solved ? 0 : 1)}`;
    screen.innerHTML = `
      <div><p class="label">Flow Puzzle</p><h1>${title}</h1></div>
      <p>Turn the tiles to send flow from the center to every flower. No timer, no score. Take it slowly.</p>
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
    const pause = log.practice > 0 && log.practice % 5 === 0 ? '<p class="note">Nice place to pause. Your garden will be here later.</p>' : '';
    return `<section class="reveal"><div class="rcard big flip"><span class="label">Solved · +1 Moon Seed</span><p>${g.kind === 'daily' ? "Today's flow is complete. A golden flower is growing in your garden." : 'Flow complete. Another golden flower for your garden.'}</p></div></section>${pause}${more}`;
  }
  function paint() {
    const g = S.game, masks = G.apply(g.base, g.turns), on = G.powered(masks, g.n, g.src);
    screen.querySelectorAll('.tile').forEach((t, i) => t.classList.toggle('on', on[i]));
  }
  function turnTile(i, el) {
    const g = S.game; if (!g || g.solved) return;
    g.turns[i] += 1; el.style.setProperty('--t', g.turns[i] * 90 + 'deg');
    paint();
    if (G.isSolved(G.apply(g.base, g.turns), g.n, g.src)) {
      g.solved = true; S.seeds = (S.seeds || 0) + 1;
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
      <section class="card"><h2>Energy</h2>${bars(averages('Energy', dates))}<p class="label">Average of your check-ins, 1 to 5, kept on this phone.</p></section>
      ${paid() ? ['Focus', 'Capacity', 'Mood'].map(m => `<section class="card"><h2>${m}</h2>${bars(averages(m, dates))}</section>`).join('') : lockedBlock('Focus, capacity and mood layers')}
      ${paid() ? `<section class="card"><h2>Pattern Letter</h2>${letter}</section>` : `<section class="card"><h2>Pattern Letter</h2><p>Every Sunday, Flow sums up your week in plain words and suggests one small experiment.</p><button class="ghost" data-go="plans">See Flow</button></section>`}`;
  }

  function pantry() {
    const made = new Set(S.made), luteal = C.recipes.filter(r => r.phase === 'Luteal' && made.has(r.id)).length;
    screen.innerHTML = `
      <h1>Recipe Pantry</h1>
      <p>You've made ${made.size} of ${C.recipes.length} starter recipes.${made.size ? ' Each one you make fills a jar on your shelf.' : ' Tap one to start.'}</p>
      ${made.size >= 3 ? `<p class="note">Badge earned: Three recipes in. ${luteal >= 2 ? 'And a Luteal comfort cook.' : ''}</p>` : ''}
      ${C.recipes.map(r => `<button class="recipe" data-recipe="${r.id}">${bowl(r.phase)}<span style="flex:1"><h3>${esc(r.name)}</h3><span class="quiet">${esc(r.phase)} · about ${r.cal} cal</span></span><span class="label">${made.has(r.id) ? 'Made' : 'Try'}</span></button>`).join('')}
      <h2 style="margin-top:8px">${paid() ? 'Coming to the full library' : 'In the full library'}</h2>
      ${C.lockedRecipes.map(r => `<button class="recipe" data-go="${paid() ? '' : 'plans'}" ${paid() ? 'disabled' : ''}><span style="opacity:.45;display:flex">${bowl(r.phase)}</span><span style="flex:1"><h3>${esc(r.name)}</h3><span class="quiet">${esc(r.phase)}</span></span><span class="label">${paid() ? 'Soon' : 'Flow'}</span></button>`).join('')}
      <p class="label">Calories are approximate. Recipes are general meal inspiration, not treatment.</p>`;
  }

  function recipeSheet(id) {
    const r = C.recipes.find(x => x.id === id); if (!r) return;
    const made = S.made.includes(id);
    openSheet(`<div class="row" style="justify-content:flex-start;gap:12px">${bowl(r.phase, 72)}<span class="pill" style="background:${PHASE_COLOR[r.phase]}">${esc(r.phase)}</span></div>
      <h2>${esc(r.name)}</h2><p class="quiet">About ${r.cal} cal per serving · ${r.mins} min</p>
      <h3>You need</h3><ul class="clean">${r.ingredients.map(i => `<li>${esc(i)}</li>`).join('')}</ul>
      <h3>Method</h3><ol style="margin:0;padding-left:20px">${r.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
      <h3>Optional add-ins</h3><ul class="clean">${r.addins.map(a => `<li>${esc(a.item)}: ${esc(a.why)}, about +${a.cal} cal</li>`).join('')}</ul>
      <p class="note">${esc(r.why)}</p>
      <button class="${made ? 'ghost' : 'primary'}" data-made="${r.id}">${made ? 'Remove from my pantry' : 'I made this'}</button>`);
  }

  function plans() {
    const y = S.yearly;
    screen.innerHTML = `
      <h1>Go deeper into your pattern</h1>
      <div class="toggle" role="group" aria-label="Billing"><button data-bill="year" aria-pressed="${y}">Yearly</button><button data-bill="month" aria-pressed="${!y}">Monthly</button></div>
      ${C.tiers.map(t => `<section class="card tier ${t.main ? 'main' : ''}"><div class="row"><h2>${esc(t.name)}</h2><span style="font-family:Poppins,sans-serif">${esc(y ? t.year : t.month)}</span></div><p>${esc(t.desc)}</p>${S.plan === t.id || (t.id === 'seed' && S.plan === 'seed') ? '<p class="label">Your plan</p>' : ''}</section>`).join('')}
      <section class="card"><h2>Founding member</h2><p>Flow at $39 a year, locked in for as long as you stay. Limited to the first 300 people from the Nadi Vida email list.</p></section>
      <button class="accent" data-join>Join the founding list</button>
      <p class="label" style="text-align:center">7-day free trial when payments open. A reminder 2 days before any charge. Cancel in two taps.</p>
      <section class="card"><h2>Pilot testing</h2><p class="quiet">Payments are not switched on yet. Testers can preview Flow features on this device.</p>
        <button class="ghost" data-preview>${paid() ? 'Stop previewing Flow' : 'Preview Flow on this device'}</button></section>`;
  }

  function settings() {
    const p = S.profile;
    screen.innerHTML = `
      <h1>You</h1>
      <section class="card"><div class="row"><h2>Your plan</h2><span class="quiet">${paid() ? 'Flow (preview)' : 'Seed, free'}</span></div><button class="primary" data-go="plans">See plans</button></section>
      <section class="card"><h2>Your rhythm</h2><p>${p.mode === 'rhythm' ? 'Rhythm mode, a 28-day loop' : `Cycle mode, about ${p.length} days`}, started ${esc(Cy.parse(p.start).toLocaleDateString())}.</p><button class="ghost" data-edit>Edit</button></section>
      <section class="card"><h2>Your data stays here</h2><p>Check-ins, notes and cycle dates are stored only on this device. Export a copy to move phones or keep a backup.</p>
        <button class="ghost" data-export>Export my data</button>
        <label>Import a backup<input type="file" id="import" accept="application/json,.json"></label>
        <button class="ghost" data-wipe style="color:var(--terra)">Delete everything</button></section>
      <section class="card">${supportHtml()}</section>
      <p class="label">Nadi Vida Flow pilot · Content is general wellness education, not medical advice.</p>`;
    $('#import').addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      try { S = Store.validate(JSON.parse(await f.text())); await persist(); flash = 'Backup imported.'; go('today'); }
      catch (err) { openSheet(`<h2>Couldn't import</h2><p>${esc(err.message)}</p>`); }
    });
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `nadi-vida-flow-${todayIso()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // ---------- routing ----------
  const SCREENS = { today, play, map, pantry, plans, settings };
  function render() {
    if (!S.profile) return onboarding();
    tabs.hidden = false;
    tabs.querySelectorAll('button').forEach(b => b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    screen.className = tab;
    SCREENS[tab]();
    const grow = () => screen.querySelectorAll('.bar i[data-w]').forEach((el, i) => { el.style.transitionDelay = calm() ? '0s' : i * 60 + 'ms'; el.style.width = el.dataset.w + '%'; });
    calm() ? grow() : requestAnimationFrame(() => requestAnimationFrame(grow));
  }
  function go(t) { tab = SCREENS[t] ? t : 'today'; render(); screen.scrollTop = 0; screen.focus({ preventScroll: true }); }

  tabs.addEventListener('click', e => { const b = e.target.closest('button[data-tab]'); if (b) go(b.dataset.tab); });
  document.addEventListener('click', async e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.go) { if (sheet.open) sheet.close(); go(t.dataset.go); }
    else if (t.dataset.recipe) recipeSheet(t.dataset.recipe);
    else if (t.dataset.made) {
      const id = t.dataset.made;
      if (!S.made.includes(id)) burst(t, PHASE_COLOR[(C.recipes.find(r => r.id === id) || {}).phase] || '#A94C47');
      S.made = S.made.includes(id) ? S.made.filter(x => x !== id) : [...S.made, id];
      persist(); sheet.close(); render();
    }
    else if (t.hasAttribute('data-close')) sheet.close();
    else if (t.hasAttribute('data-support')) openSheet(supportHtml());
    else if (t.hasAttribute('data-deck')) deckSheet();
    else if (t.dataset.tile) turnTile(Number(t.dataset.tile), t);
    else if (t.hasAttribute('data-practice')) { newGame('practice'); render(); }
    else if (t.dataset.size) {
      const n = Number(t.dataset.size);
      if (n === 6 && !paid()) { go('plans'); return; }
      S.size = n; const log = dayLog(todayIso());
      if (!S.game || !S.game.solved) newGame(log.daily ? 'practice' : 'daily'); persist(); render();
    }
    else if (t.dataset.bill) { S.yearly = t.dataset.bill === 'year'; persist(); render(); }
    else if (t.hasAttribute('data-preview')) { S.plan = paid() ? 'seed' : 'flow'; persist(); render(); }
    else if (t.hasAttribute('data-join')) openSheet('<h2>Thanks for your interest</h2><p>The founding list opens with the pilot. Sign up on nadivida.com to hear first. Nothing is charged here.</p>');
    else if (t.hasAttribute('data-edit')) onboarding();
    else if (t.hasAttribute('data-export')) exportData();
    else if (t.hasAttribute('data-wipe')) openSheet('<h2>Delete everything?</h2><p>This removes every check-in, note and setting from this device. It cannot be undone. Export first if you want a copy.</p><button class="accent" data-wipe-yes>Delete everything</button>');
    else if (t.hasAttribute('data-wipe-yes')) { await Store.wipe(); S = Store.blank(); sheet.close(); tab = 'today'; render(); }
  });
  sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });

  Store.load().then(s => { S = s; render(); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
