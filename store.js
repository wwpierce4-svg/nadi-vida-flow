// Everything is stored on this device only (IndexedDB, with a localStorage
// fallback). Nothing about cycles, moods or notes is ever sent to a server.
window.NVStore = (() => {
  const DB = 'nadi-vida-flow', STORE = 'kv', KEY = 'state', VERSION = 1;
  const blank = () => ({ v: VERSION, profile: null, checkins: {}, made: [], cards: [], puzzles: {}, seeds: 0, game: null, match: null, together: null, size: 5, plan: 'seed', yearly: true });

  function openDb() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('no indexedDB'));
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function idb(mode, fn) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req && req.result);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function load() {
    let data = null;
    try { data = await idb('readonly', s => s.get(KEY)); }
    catch { try { data = JSON.parse(localStorage.getItem(DB) || 'null'); } catch { data = null; } }
    return Object.assign(blank(), data || {});
  }
  async function save(state) {
    try { await idb('readwrite', s => s.put(state, KEY)); }
    catch { try { localStorage.setItem(DB, JSON.stringify(state)); } catch { /* storage unavailable */ } }
  }
  // Glow portraits are kept as separate image records so the main state stays small.
  async function putImg(id, blob) { try { await idb('readwrite', s => s.put(blob, 'img:' + id)); return true; } catch { return false; } }
  async function getImg(id) { try { return await idb('readonly', s => s.get('img:' + id)); } catch { return null; } }
  async function delImg(id) { try { await idb('readwrite', s => s.delete('img:' + id)); } catch { /* ignore */ } }
  async function wipe() {
    try { await idb('readwrite', s => s.clear()); } catch { /* ignore */ }
    try { localStorage.removeItem(DB); } catch { /* ignore */ }
  }
  function validate(obj) {
    if (!obj || typeof obj !== 'object' || typeof obj.checkins !== 'object') throw new Error('This file is not a Nadi Vida Flow export.');
    return Object.assign(blank(), obj);
  }
  return { load, save, wipe, blank, validate, putImg, getImg, delImg };
})();
