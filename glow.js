// Glow Portrait renderer. Draws a photo (or a soft silhouette) inside an instant-film frame
// with layered color light around it. Everything happens in a canvas on this device.
// The colors are passed in by the app; nothing here looks at the photo to choose them.
window.NVGlow = (() => {
  const W = 1080, H = 1350, PAD = 60, TOP = 60, BOTTOM = 250;
  const IW = W - PAD * 2, IH = H - TOP - BOTTOM;

  const rgba = (hex, a) => {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
  };

  // Seeded noise so the same portrait always gets the same grain.
  function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

  function silhouette(x, w, h, ink) {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#2E4A4E'); g.addColorStop(1, '#1C3236');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(16,30,33,.55)';
    x.beginPath(); x.ellipse(w / 2, h * .38, w * .17, h * .17, 0, 0, Math.PI * 2); x.fill();
    x.beginPath();
    x.moveTo(w * .14, h); x.bezierCurveTo(w * .16, h * .7, w * .32, h * .6, w / 2, h * .6);
    x.bezierCurveTo(w * .68, h * .6, w * .84, h * .7, w * .86, h); x.closePath(); x.fill();
  }

  function cover(x, img, w, h) {
    const r = Math.max(w / img.width, h / img.height), dw = img.width * r, dh = img.height * r;
    x.drawImage(img, (w - dw) / 2, (h - dh) / 3, dw, dh);
  }

  // One color layer: a large soft radial light, centered off the frame edge.
  function light(x, cx, cy, r, hex, a) {
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, rgba(hex, a)); g.addColorStop(.45, rgba(hex, a * .7)); g.addColorStop(1, rgba(hex, 0));
    x.fillStyle = g; x.fillRect(0, 0, IW, IH);
  }

  function picture(img, colors, seed) {
    const c = document.createElement('canvas'); c.width = IW; c.height = IH;
    const x = c.getContext('2d');
    if (img) { cover(x, img, IW, IH); x.fillStyle = 'rgba(247,241,230,.10)'; x.fillRect(0, 0, IW, IH); }
    else silhouette(x, IW, IH, '#3E342B');
    // The glow is built on its own layer, kept clearer over the middle so a face stays natural.
    const gl = document.createElement('canvas'); gl.width = IW; gl.height = IH;
    const y = gl.getContext('2d');
    const [crown, left, right] = colors;
    light(y, IW * .5, -IH * .02, IW * .9, crown, 1);
    light(y, -IW * .04, IH * .5, IW * .8, left, 1);
    light(y, IW * 1.04, IH * .5, IW * .8, right, 1);
    light(y, IW * .5, IH * 1.08, IW * .7, crown, .7);
    y.globalCompositeOperation = 'destination-out';
    const m = y.createRadialGradient(IW / 2, IH * .44, 0, IW / 2, IH * .44, IW * .42);
    m.addColorStop(0, 'rgba(0,0,0,.6)'); m.addColorStop(.6, 'rgba(0,0,0,.25)'); m.addColorStop(1, 'rgba(0,0,0,0)');
    y.fillStyle = m; y.fillRect(0, 0, IW, IH);
    x.globalAlpha = .38; x.drawImage(gl, 0, 0); x.globalAlpha = 1;
    x.globalCompositeOperation = 'screen'; x.drawImage(gl, 0, 0); x.globalAlpha = .45; x.drawImage(gl, 0, 0); x.globalAlpha = 1;
    x.globalCompositeOperation = 'soft-light'; x.globalAlpha = .55; x.drawImage(gl, 0, 0);
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    // A warm film edge and a little grain.
    const v = x.createRadialGradient(IW / 2, IH / 2, IW * .45, IW / 2, IH / 2, IW * .9);
    v.addColorStop(0, 'rgba(62,52,43,0)'); v.addColorStop(1, 'rgba(62,52,43,.22)');
    x.fillStyle = v; x.fillRect(0, 0, IW, IH);
    const r = rng(seed);
    for (let i = 0; i < 9000; i++) { x.fillStyle = r() < .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.05)'; x.fillRect(r() * IW, r() * IH, 2, 2); }
    return c;
  }

  // opts: { img, colors:[hex,hex,hex], names:[str,str,str], frame:'cream'|'gold'|'tint', tint:hex, date, phase, note, seed }
  async function compose(opts) {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const x = cv.getContext('2d');
    const paper = opts.frame === 'tint' ? '#F7F1E6' : '#FBF7EF';
    x.fillStyle = paper; x.fillRect(0, 0, W, H);
    if (opts.frame === 'tint') { x.fillStyle = rgba(opts.tint || '#3F6F68', .16); x.fillRect(0, 0, W, H); }
    x.drawImage(picture(opts.img, opts.colors, opts.seed || 7), PAD, TOP);
    x.strokeStyle = 'rgba(62,52,43,.12)'; x.lineWidth = 2; x.strokeRect(PAD, TOP, IW, IH);
    if (opts.frame === 'gold') {
      x.strokeStyle = '#C9A35E'; x.lineWidth = 3; x.strokeRect(22, 22, W - 44, H - 44);
      x.lineWidth = 1; x.strokeRect(32, 32, W - 64, H - 64);
    }
    // Bottom strip: three color dots with their names, then the date and an optional line.
    const by = TOP + IH + 70;
    x.textAlign = 'center';
    opts.colors.forEach((hex, i) => {
      const cx = W / 2 + (i - 1) * 250;
      x.fillStyle = hex; x.beginPath(); x.arc(cx - 70, by - 10, 16, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#3E342B'; x.font = '500 28px Montserrat, sans-serif'; x.textAlign = 'left';
      x.fillText(opts.names[i], cx - 44, by);
      x.textAlign = 'center';
    });
    x.fillStyle = '#6B5F52'; x.font = 'italic 34px Lora, Georgia, serif';
    const line = opts.note ? `“${opts.note}”` : `${opts.date}${opts.phase ? ' · ' + opts.phase : ''}`;
    x.fillText(line.length > 52 ? line.slice(0, 50) + '…”' : line, W / 2, by + 70);
    x.fillStyle = '#006878'; x.font = '500 22px Montserrat, sans-serif';
    if ('letterSpacing' in x) x.letterSpacing = '6px';
    x.fillText(opts.note ? `${opts.date.toUpperCase()}${opts.phase ? ' · ' + opts.phase.toUpperCase() : ''}` : 'NADI VIDA FLOW · GLOW PORTRAIT', W / 2, by + 128);
    if ('letterSpacing' in x) x.letterSpacing = '0px';
    return cv;
  }

  // Reads a chosen photo file into an image, shrunk so large phone photos stay quick.
  function fileToImage(file) {
    return new Promise(res => {
      const url = URL.createObjectURL(file), i = new Image();
      i.onload = () => {
        const s = Math.min(1, 1400 / Math.max(i.width, i.height));
        if (s === 1) return res(i);
        const c = document.createElement('canvas'); c.width = Math.round(i.width * s); c.height = Math.round(i.height * s);
        c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c);
      };
      i.onerror = () => { URL.revokeObjectURL(url); res(null); };
      i.src = url;
    });
  }

  return { compose, fileToImage, W, H };
})();
