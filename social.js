// Together: gentle, anonymous sharing. Only preset choices are ever shared
// (an answer index, a note index, a "felt this"), never typed text, dates,
// cycle days or check-ins. The phase name is shared only if the member opts in.
//
// This pilot runs in PREVIEW mode: there is no server yet, so community
// numbers are clearly labelled samples generated on the device. Swap the
// preview adapter for a real one (see README) once a service is chosen.
window.NVSocial = (() => {
  const H = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const sample = (key, k) => 40 + (H(key + ':' + k) % 260);
  const preview = {
    mode: 'preview',
    async week(qid, answers) { return answers.map((_, k) => sample(qid, k)); },
    async felt(cardKey) { return sample(cardKey, 'felt'); },
    async sendNote(/* noteIndex, phase */) { return { ok: true }; },
    async inbox(seenKey, notes) { return [{ note: H(seenKey) % notes.length, phase: null, sample: true }]; },
    async answer(/* qid, idx, phase */) { return { ok: true }; },
    async shareScore(/* game, score, label, phase */) { return { ok: true }; },
    async scores(wk) {
      const ph = ['Menstrual', 'Follicular', 'Ovulatory', 'Luteal', null];
      return [0, 1, 2].map(k => { const h = H(wk + ':score:' + k), lvl = 2 + (h % 12);
        return h % 2 ? { label: `Garden Match · level ${lvl}`, score: 600 + (h % 1800), phase: ph[h % 5] } : { label: 'Flow Puzzle · today\'s puzzle', score: 500 + 20 * (h % 30), phase: ph[(h >> 3) % 5] }; });
    },
  };
  return { api: preview, weekKey: d => { const t = new Date(d + 'T12:00:00'); const day = (t.getDay() + 6) % 7; t.setDate(t.getDate() - day); return t.toISOString().slice(0, 10); } };
})();
