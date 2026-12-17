(() => {
  const C = window.NV_CONTENT, Cy = window.NVCycle, Store = window.NVStore;
  const METRICS = ['Energy', 'Mood', 'Focus', 'Capacity'];
  const PHASE_COLOR = { Menstrual: 'var(--menstrual)', Follicular: 'var(--follicular)', Ovulatory: 'var(--ovulatory)', Luteal: 'var(--luteal)', 'Week 1': 'var(--menstrual)', 'Week 2': 'var(--follicular)', 'Week 3': 'var(--ovulatory)', 'Week 4': 'var(--luteal)', 'Any phase': '#A89886' };
  const $ = s => document.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const screen = $('#screen'), tabs = $('#tabs'), sheet = $('#sheet'), sheetBody = $('#sheet-body');

  let S = null, tab = 'today', flash = '';
  const paid = () => S.plan !== 'seed';
  const persist = () => Store.save(S);
  const todayIso = () => Cy.today();

  // ---------- shared pieces ----------
  function garden(leaves) {
    const spots = [[42, 50, -1], [42, 42, 1], [42, 60, 1], [42, 34, -1], [42, 66, -1], [42, 28, 1], [42, 56, -1], [42, 46, 1], [42, 38, -1], [42, 64, 1], [42, 30, -1], [42, 52, 1]];
    const shown = spots.slice(0, Math.min(leaves, spots.length));
    const leaf = ([x, y, dir], i) => {
      const w = 13 + (i % 3) * 2;
      return `<path d="M${x} ${y}c${dir * w} -2 ${dir * (w + 4)} -10 ${dir * (w + 4)} -18c${-dir * 10} 0 ${-dir * (w + 3)} 7 ${-dir * (w + 4)} 18z" fill="${i % 2 ? '#C9D8C2' : '#A8BFA3'}"/>`;
    };
    const bloom = leaves >= 7 ? '<circle cx="42" cy="22" r="6" fill="#C4694A"/>' : '';
    return `<svg class="grow" width="84" height="84" viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="40" fill="#4E6B55"/><path d="M42 74V${leaves ? 24 : 58}" stroke="#E9DFC9" stroke-width="3" stroke-linecap="round"/>${shown.map(leaf).join('')}${bloom}</svg>`;
  }
  function bars(rows) {
    return rows.map(r => `<div class="row"><span style="width:92px;font-size:14px">${esc(r.name)}</span><div class="bar"><i style="width:${r.val ? r.val / 5 * 100 : 0}%;background:${PHASE_COLOR[r.name]}"></i></div><span style="width:30px;text-align:right;font-size:13px">${r.val ? r.val.toFixed(1) : '–'}</span></div>`).join('');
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
    const n = Cy.daysBetween(p.start, d), lab = Cy.label(p, d);
    const prompt = C.prompts[((n % C.prompts.length) + C.prompts.length) % C.prompts.length];
    const fact = C.facts[((n % C.facts.length) + C.facts.length) % C.facts.length];
    const ph = Cy.phase(p, d), pool = C.recipes.filter(r => p.mode === 'rhythm' || r.phase === ph || r.phase === 'Any phase');
    const recipe = pool[((n % pool.length) + pool.length) % pool.length];
    const days = Object.keys(S.checkins).sort(), leaves = days.length, last = days.filter(x => x < d).pop();
    const resting = leaves && !S.checkins[d] && last && Cy.daysBetween(last, d) > 1;
    const hour = new Date().getHours(), greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    const lens = C.lenses[prompt.lens];
    screen.innerHTML = `
      <div class="row" style="align-items:flex-start">
        <div><p class="label">${esc(Cy.parse(d).toLocaleDateString(undefined, { weekday: 'long' }))} · Day ${Cy.cycleDay(p, d)}</p>
        <h1>${greet}${p.name ? ', ' + esc(p.name) : ''}</h1></div>
        <span class="pill" style="background:${PHASE_COLOR[lab]}">${esc(lab)}</span>
      </div>
      <div class="hero">${garden(leaves)}
        <div><h2 style="font-size:16px">Rhythm Garden · ${leaves} ${leaves === 1 ? 'leaf' : 'leaves'}</h2>
        <p style="font-size:14px">${resting ? "Your garden rested while you were away. It picks up right where it left off." : leaves ? 'Each check-in grows a leaf. Missed days never take one away.' : 'Your first check-in plants the first leaf.'}</p></div>
      </div>
      <section class="card" aria-labelledby="ci">
        <div class="row"><h2 id="ci">60-second check-in</h2><span class="quiet">optional</span></div>
        ${METRICS.map(m => `<div class="row"><span class="metric">${m}</span><div class="dots" role="group" aria-label="${m}">${[1, 2, 3, 4, 5].map(v => `<button class="dot" data-m="${m}" data-v="${v}" aria-pressed="${ck[m] === v}" aria-label="${m} ${v} of 5">${v}</button>`).join('')}</div></div>`).join('')}
        <label>One line about today<textarea id="ci-note" maxlength="280" placeholder="Slept badly, but the walk helped.">${esc(ck.note || '')}</textarea></label>
        ${flash ? `<p class="note" role="status">${esc(flash)}</p>` : ''}
      </section>
      <section class="card">
        <div class="row" style="justify-content:flex-start"><span class="pill lens" style="background:${lens.color}">${esc(prompt.lens)}</span><span class="quiet">Today's lens</span></div>
        <h2>${esc(prompt.title)}</h2><p>${esc(prompt.body)}</p>
        <button class="recipe" data-recipe="${recipe.id}" style="padding:12px 0 0;border-top:1px solid var(--line);border-radius:0;background:transparent">
          <span class="chip" style="background:${PHASE_COLOR[recipe.phase]}"></span>
          <span><h3>${esc(recipe.name)}</h3><span class="quiet">${esc(recipe.phase)} · about ${recipe.cal} cal · ${recipe.mins} min</span></span>
        </button>
      </section>
      <section class="fact"><p class="label">Fact card · evidence: ${esc(fact.evidence)}</p><p>${esc(fact.text)}</p></section>
      <button class="ghost" data-support>When to seek support</button>`;
    flash = '';
    screen.querySelectorAll('.dot').forEach(b => b.addEventListener('click', () => {
      const entry = S.checkins[d] || (S.checkins[d] = {});
      const isNew = !Object.keys(entry).length;
      entry[b.dataset.m] = Number(b.dataset.v);
      persist(); flash = isNew ? 'Saved on this phone only. A new leaf grew.' : 'Saved on this phone only.';
      const y = screen.scrollTop; render(); screen.scrollTop = y;
    }));
    $('#ci-note').addEventListener('change', e => {
      const v = e.target.value.trim();
      if (!v && !S.checkins[d]) return;
      (S.checkins[d] || (S.checkins[d] = {})).note = v; persist();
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
      ${C.recipes.map(r => `<button class="recipe" data-recipe="${r.id}"><span class="chip" style="background:${PHASE_COLOR[r.phase]}"></span><span style="flex:1"><h3>${esc(r.name)}</h3><span class="quiet">${esc(r.phase)} · about ${r.cal} cal</span></span><span class="label">${made.has(r.id) ? 'Made' : 'Try'}</span></button>`).join('')}
      <h2 style="margin-top:8px">${paid() ? 'Coming to the full library' : 'In the full library'}</h2>
      ${C.lockedRecipes.map(r => `<button class="recipe" data-go="${paid() ? '' : 'plans'}" ${paid() ? 'disabled' : ''}><span class="chip" style="background:${PHASE_COLOR[r.phase]};opacity:.5"></span><span style="flex:1"><h3>${esc(r.name)}</h3><span class="quiet">${esc(r.phase)}</span></span><span class="label">${paid() ? 'Soon' : 'Flow'}</span></button>`).join('')}
      <p class="label">Calories are approximate. Recipes are general meal inspiration, not treatment.</p>`;
  }

  function recipeSheet(id) {
    const r = C.recipes.find(x => x.id === id); if (!r) return;
    const made = S.made.includes(id);
    openSheet(`<span class="pill" style="background:${PHASE_COLOR[r.phase]};align-self:flex-start">${esc(r.phase)}</span>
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
  const SCREENS = { today, map, pantry, plans, settings };
  function render() {
    if (!S.profile) return onboarding();
    tabs.hidden = false;
    tabs.querySelectorAll('button').forEach(b => b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    SCREENS[tab]();
  }
  function go(t) { tab = SCREENS[t] ? t : 'today'; render(); screen.scrollTop = 0; screen.focus({ preventScroll: true }); }

  tabs.addEventListener('click', e => { const b = e.target.closest('button[data-tab]'); if (b) go(b.dataset.tab); });
  document.addEventListener('click', async e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.go) { if (sheet.open) sheet.close(); go(t.dataset.go); }
    else if (t.dataset.recipe) recipeSheet(t.dataset.recipe);
    else if (t.dataset.made) {
      const id = t.dataset.made;
      S.made = S.made.includes(id) ? S.made.filter(x => x !== id) : [...S.made, id];
      persist(); sheet.close(); render();
    }
    else if (t.hasAttribute('data-close')) sheet.close();
    else if (t.hasAttribute('data-support')) openSheet(supportHtml());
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
