// Date and rhythm helpers. Dates are local calendar days as 'YYYY-MM-DD'.
window.NVCycle = (() => {
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const today = () => iso(new Date());
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);

  const PHASES = ['Menstrual', 'Follicular', 'Ovulatory', 'Luteal'];

  // Day of the current cycle (1-based) for a profile on a given date.
  function cycleDay(profile, date) {
    const len = profile.length || 28;
    const diff = daysBetween(profile.start, date);
    return ((diff % len) + len) % len + 1;
  }
  function cycleNumber(profile, date) {
    return Math.floor(daysBetween(profile.start, date) / (profile.length || 28)) + 1;
  }
  // Approximate phase boundaries, scaled to cycle length. These are lenses
  // for reflection, not medical predictions.
  function phase(profile, date) {
    const len = profile.length || 28, day = cycleDay(profile, date);
    const ovStart = Math.max(10, len - 15), ovEnd = ovStart + 2;
    if (day <= 5) return 'Menstrual';
    if (day < ovStart) return 'Follicular';
    if (day <= ovEnd) return 'Ovulatory';
    return 'Luteal';
  }
  // In rhythm mode the four "phases" are simply the four weeks of a 28-day loop.
  function rhythmWeek(profile, date) { return Math.min(4, Math.ceil(cycleDay(profile, date) / 7)); }

  function label(profile, date) {
    return profile.mode === 'rhythm' ? `Week ${rhythmWeek(profile, date)}` : phase(profile, date);
  }
  function bucket(profile, date) {
    return profile.mode === 'rhythm' ? `Week ${rhythmWeek(profile, date)}` : phase(profile, date);
  }
  function buckets(profile) {
    return profile.mode === 'rhythm' ? ['Week 1', 'Week 2', 'Week 3', 'Week 4'] : PHASES;
  }
  return { iso, parse, today, addDays, daysBetween, cycleDay, cycleNumber, phase, label, bucket, buckets, PHASES };
})();
