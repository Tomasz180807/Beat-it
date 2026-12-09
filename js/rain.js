/* Regen als Canvas-Partikel (960×540, hochskaliert) mit Leistungsstufen: 2 = voll, 1 = leicht, 0 = aus.
   Drei Tiefenebenen: fern (klein, langsam, blass) · mittel · nah (lang, schnell, breit und weich = „unscharf“).
   Windschräge mit leichten Böen, Längenvariation, Streifen mit hellem Kopf und auslaufendem Schweif,
   Wellenringe und kleine Spritzer auf dem nassen Boden. soft(true) = dezenter (Regen hinter Glas / unter dem Vordach).
   Sparsam: alle Tropfen einer Ebene in EINEM Pfad (6 Zeichenaufrufe pro Bild), kein Filter/kein shadowBlur.
   Fällt die Bildrate unter 30 fps (iPad/Touch: unter 45 fps), schaltet der Regen automatisch auf „leicht“ (nie ganz aus). Taste R: voll ↔ leicht. */
window.Rain = (function () {
  const cv = document.getElementById("rain"), cx = cv.getContext("2d");
  const W = cv.width, H = cv.height, GROUND = H * 0.8;
  // Ebenen: Anteil, Geschwindigkeit (px/16 ms), Länge, Strichbreite, Deckkraft
  const LAYERS = [
    { share: 0.5, v: [5, 7], len: [5, 10], w: 0.6, a: 0.16 },   // fern
    { share: 0.35, v: [9, 12], len: [12, 22], w: 1.0, a: 0.26 }, // mittel
    { share: 0.15, v: [15, 19], len: [26, 46], w: 2.2, a: 0.20 } // nah (breit + blass = weich)
  ];
  const COUNT = [0, 170, 460];
  const TOUCH = matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 1;
  let level = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 2;
  let groundOn = true, enabled = true, softMode = false, drops = [], ripples = [], last = 0, frames = 0, fpsT = 0, onAuto = null, t0 = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);

  function spawn(d, anyY) {
    const L = LAYERS[d.l];
    d.x = rnd(-60, W + 120); d.y = anyY ? rnd(-H * 0.2, H) : rnd(-80, -10);
    d.v = rnd(L.v[0], L.v[1]); d.len = rnd(L.len[0], L.len[1]);
    d.stop = d.l === 0 ? rnd(GROUND - 40, H) : rnd(GROUND, H + 20); // wo der Tropfen „aufschlägt“ (Bodenhöhe je nach Tiefe)
    return d;
  }
  function make() {
    const n = Math.round(COUNT[level] * (softMode ? 0.45 : 1));
    drops = []; ripples = [];
    LAYERS.forEach((L, l) => { for (let i = 0; i < Math.round(n * L.share); i++) drops.push(spawn({ l }, true)); });
  }
  function frame(t) {
    requestAnimationFrame(frame);
    const real = last ? t - last : 16, dt = Math.min(50, real || 16); last = t;
    frames++; fpsT += real; // Messung mit echter Zeit (die gekappte dt würde niedrige Bildraten zu spät erkennen)
    if (fpsT > 2000) {
      const fps = frames * 1000 / fpsT; frames = 0; fpsT = 0;
      // iPad/Touch-Geräte: schon unter 45 fps auf „leicht“ (dann ruckelt nichts); sonst unter 30 fps eine Stufe herunter
      // nur bis „leicht“ – aus/Notfall-Modus (keine Videos) bleibt Handarbeit (Taste E)
      if (fps < (TOUCH ? 45 : 30) && level === 2 && enabled && !document.hidden) { set(1); onAuto && onAuto(level, fps); }
    }
    cx.clearRect(0, 0, W, H);
    if (!enabled || level === 0) return;
    const k = dt / 16; t0 += dt;
    const wind = 0.16 + 0.06 * Math.sin(t0 / 2300) + 0.03 * Math.sin(t0 / 700); // Böen
    const fade = softMode ? 0.55 : 1;
    cx.lineCap = "round";
    for (let l = 0; l < LAYERS.length; l++) {
      const L = LAYERS[l];
      // Schweif (lang, blass) und Kopf (kurz, heller) je Ebene in einem Pfad
      const tail = new Path2D(), head = new Path2D();
      for (const d of drops) {
        if (d.l !== l) continue;
        d.y += d.v * k; d.x += d.v * wind * k;
        if (d.y > d.stop) {
          if (level === 2 && groundOn && d.l > 0 && ripples.length < 40 && d.stop > GROUND) ripples.push({ x: d.x, y: d.stop, r: 0.6, a: 0.32 * fade * (d.l === 2 ? 1.2 : 0.8), s: d.l === 2 });
          spawn(d, false); continue;
        }
        const dx = d.len * wind, hx = d.x - dx * 0.35, hy = d.y - d.len * 0.35;
        tail.moveTo(hx, hy); tail.lineTo(d.x - dx, d.y - d.len);
        head.moveTo(d.x, d.y); head.lineTo(hx, hy);
      }
      cx.lineWidth = L.w; cx.strokeStyle = `rgba(205,222,238,${L.a * 0.45 * fade})`; cx.stroke(tail);
      cx.lineWidth = L.w * (l === 2 ? 0.8 : 1); cx.strokeStyle = `rgba(215,230,245,${L.a * fade})`; cx.stroke(head);
    }
    // Wellenringe + kleine Spritzer auf dem nassen Boden (ein Pfad)
    if (ripples.length) {
      const rp = new Path2D(), sp = new Path2D(); let a = 0;
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i]; r.r += 0.32 * k; r.a -= 0.02 * k;
        if (r.a <= 0) { ripples.splice(i, 1); continue; }
        const persp = 0.25 + 0.2 * (r.y - GROUND) / (H - GROUND); // flacher in der Ferne
        rp.moveTo(r.x + r.r * 2.2, r.y); rp.ellipse(r.x, r.y, r.r * 2.2, r.r * 2.2 * persp, 0, 0, Math.PI * 2);
        if (r.s && r.r < 3) { sp.moveTo(r.x - 2, r.y - 1); sp.lineTo(r.x - 4, r.y - 4 - r.r); sp.moveTo(r.x + 2, r.y - 1); sp.lineTo(r.x + 4, r.y - 4 - r.r); }
        a = Math.max(a, r.a);
      }
      cx.lineWidth = 0.7; cx.strokeStyle = `rgba(200,220,235,${Math.min(0.28, a) * fade})`; cx.stroke(rp);
      cx.lineWidth = 0.8; cx.strokeStyle = `rgba(220,235,250,${0.35 * fade})`; cx.stroke(sp);
    }
  }
  function set(l) { level = (l + 3) % 3; make(); return level; }
  make(); requestAnimationFrame(frame);
  return {
    cycle() { return set(level === 0 ? 2 : level - 1); }, // E: voll → leicht → aus → voll
    toggleLight() { return set(level === 2 ? 1 : 2); },       // R: voll ↔ leicht
    get level() { return level; },
    enable(on) { enabled = on; },
    ground(on) { groundOn = on; if (!on) ripples = []; },              // Wellenringe nur, wo Boden zu sehen ist
    soft(on) { if (on !== softMode) { softMode = on; make(); } }, // Regen hinter Glas / unter dem Vordach
    onAutoDowngrade(fn) { onAuto = fn; }
  };
})();
