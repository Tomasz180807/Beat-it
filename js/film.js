/* Film-Engine: 10 Stopps als Standbilder, dazwischen Übergangsvideos, Kamera fährt über das Standbild.
   Stopp-Bild:  app/img/stop_00.jpg … stop_09.jpg (16:9)
   Übergang:    app/motion/tr_00_01.mp4 … tr_08_09.mp4 (Start = Stopp A, Ende = Stopp B)
   Inhalte liegen auf „Flächen“ im Bild (4 Eckpunkte → matrix3d), siehe app/js/surfaces.js und Taste K. */
window.Film = (function () {
  const C = window.BEATIT, V = window.Viz, $ = s => document.querySelector(s);
  const film = $("#film"), fade = $("#fade"), stage = $("#stage"), rainCv = $("#rain");
  const FC = Object.assign({ startFade: 350, endFade: 120, backFade: 400, maxZoom: 1.75, clipEndFade: {} }, C.film || {});
  const pad = n => String(n).padStart(2, "0");
  const stopImg = r => `img/stop_${pad(r)}.jpg`, restImg = r => r === 0 ? stopImg(0) : `img/rest_${pad(r)}.jpg` /* Ruhebild = letzter Frame des Clips davor */, trSrc = (a, b) => `motion/tr_${pad(a)}_${pad(b)}.mp4`, trName = (a, b) => `tr_${pad(a)}_${pad(b)}`;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const el = (t, c, h) => V.el(t, c, h);
  let simple = false;

  /* ---------- Flächen: Datei + lokale Kalibrierung (Taste K) ---------- */
  const LS = "beatit-surfaces";
  let local = {}; try { local = JSON.parse(localStorage.getItem(LS) || "{}"); } catch (e) { local = {}; }
  const defs = r => Object.assign({}, (window.SURFACES || {})[r] || {}, local[r] || {});

  /* Homographie: Rechteck w×h → Viereck p (oben links, oben rechts, unten rechts, unten links) */
  function homography(w, h, p) {
    const src = [[0, 0], [w, 0], [w, h], [0, h]], A = [], B = [];
    for (let i = 0; i < 4; i++) {
      const [x, y] = src[i], [X, Y] = p[i];
      A.push([x, y, 1, 0, 0, 0, -X * x, -X * y]); B.push(X);
      A.push([0, 0, 0, x, y, 1, -Y * x, -Y * y]); B.push(Y);
    }
    for (let c = 0; c < 8; c++) { // Gauß mit Pivotsuche
      let m = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[m][c])) m = r;
      [A[c], A[m]] = [A[m], A[c]]; [B[c], B[m]] = [B[m], B[c]];
      for (let r = 0; r < 8; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k < 8; k++) A[r][k] -= f * A[c][k]; B[r] -= f * B[c]; }
    }
    return B.map((b, i) => b / A[i][i]);
  }
  const m3d = s => `matrix3d(${s[0]},${s[3]},0,${s[6]},${s[1]},${s[4]},0,${s[7]},0,0,1,0,${s[2]},${s[5]},0,1)`;
  const project = (s, x, y) => { const d = s[6] * x + s[7] * y + 1; return [(s[0] * x + s[1] * y + s[2]) / d, (s[3] * x + s[4] * y + s[5]) / d]; };
  const MAIN = { size: [1920, 1080], pts: [[0, 0], [1920, 0], [1920, 1080], [0, 1080]] };

  /* Welche Bausteine auf welche Fläche gehören (wenn die Fläche für den Stopp definiert ist) */
  function surfaceName(b) {
    if (b.surface) return b.surface;
    if (b.type === "media" && ["tv", "poster", "mirror", "billboard"].includes(b.frame)) return b.frame;
    if (b.type === "task" && b.variant === "chalk") return "chalk";
    if (b.type === "showcase") return "window";
    if (b.type === "neon" && b.text === "BEAT IT") return "neon";
    return "main";
  }

  /* ---------- Einstellung (Shot) eines Stopps ---------- */
  function makeShot(r) {
    const room = C.rooms[r], sh = { r, room, surf: {}, H: {} };
    sh.el = el("div", "shot");
    sh.cam = el("div", "cam"); sh.el.appendChild(sh.cam);
    sh.plate = el("div", "plate", `<div class="ph"><b>Stopp ${pad(r)}</b><span>${V.esc(room.title)}</span><small>${stopImg(r)} fehlt</small></div>`);
    sh.cam.appendChild(sh.plate);
    const img = new Image(); img.alt = ""; img.decoding = "async";
    img.onload = () => { sh.plate.classList.add("has-img"); sh.blur.appendChild(img.cloneNode()); };
    img.onerror = () => { if (img.src.includes("rest_")) img.src = stopImg(r); else img.remove(); }; img.src = restImg(r); sh.plate.appendChild(img);
    sh.blur = el("div", "plateblur"); sh.cam.appendChild(sh.blur); // Tiefenunschärfe außerhalb des Fokus
    // Leitsymbol (Neon-Note, keine Person) steht im Bild, hinter allen Inhaltsflächen
    const F = room.figure;
    if (F) {
      sh.fig = el("div", `figure ${F.size} ${F.side === "right" ? "flip" : ""} ${F.x > 75 ? "edgeR" : F.x < 20 ? "edgeL" : ""}`, `<div class="bubble">${V.esc(room.title)}</div>${V.figure()}`);
      sh.fig.style.left = F.x + "%"; sh.cam.appendChild(sh.fig);
    }
    const D = defs(r), names = ["main", ...Object.keys(D).filter(n => n !== "main" && n !== "fx")];
    for (const n of names) {
      const d = n === "main" ? (D.main || MAIN) : D[n];
      const s = el("div", "surf surf-" + n + (d.mat ? " mat-" + d.mat : "")); s.dataset.name = n; s.dataset.group = d.group || n;
      s.style.width = d.size[0] + "px"; s.style.height = d.size[1] + "px";
      sh.surf[n] = s; sh.cam.appendChild(s); setQuad(sh, n, d);
      if (n !== "main") s.appendChild(el("div", "surflight")); // Licht der Szene + Körnung liegen ÜBER dem Inhalt
    }
    // Effekt-Ebene (Regen, Dampf, Lichtflackern) bewegt sich stärker als das Bild → Parallaxe
    sh.fx = el("div", "fx"); sh.el.appendChild(sh.fx);
    const FX = D.fx || {};
    if (!room.indoor && FX.rain !== false) sh.fx.appendChild(rainCv);
    (FX.steam || (r === 0 ? [[380, 1000], [1500, 1020]] : [])).forEach(([x, y]) => { const s = el("div", "steam", "<i></i><i></i>"); s.style.left = x + "px"; s.style.top = y + "px"; sh.fx.appendChild(s); });
    (FX.flicker || []).forEach(([x, y, rad, col]) => { const f = el("div", "flick"); Object.assign(f.style, { left: x + "px", top: y + "px", width: 2 * rad + "px", height: 2 * rad + "px", "--c": col || "rgba(255,200,87,.35)" }); sh.fx.appendChild(f); });
    sh.el.appendChild(el("div", "vig")); // Vordergrund-Vignette, bewegt sich nicht
    return sh;
  }
  function setQuad(sh, n, d) {
    const H = homography(d.size[0], d.size[1], d.pts);
    sh.H[n] = H; sh.surf[n].style.transform = m3d(H);
  }

  /* ---------- Kamera über dem Standbild ---------- */
  let cur = null, camS = { s: 1, x: 960, y: 540 }, tw = null;
  function framing(bb) {
    if (!bb) return { s: 1, x: 960, y: 540 };
    bb = { x: bb.x, y: bb.y, w: bb.w, h: bb.h + 50 }; // unten Platz für die Stationsleiste und die Faktor-Punkte
    const m = 50, s = clamp(Math.min(1920 / (bb.w + 2 * m), 1080 / (bb.h + 2 * m)), 1, FC.maxZoom), hw = 960 / s, hh = 540 / s;
    return { s, x: clamp(bb.x + bb.w / 2, hw, 1920 - hw), y: clamp(bb.y + bb.h / 2, hh, 1080 - hh) };
  }
  function render(now) {
    if (cur) {
      if (tw) {
        const t = clamp((now - tw.t0) / tw.dur, 0, 1), e = ease(t);
        for (const k of ["s", "x", "y"]) camS[k] = tw.a[k] + (tw.b[k] - tw.a[k]) * e;
        if (t >= 1) { const d = tw.done; tw = null; d && d(); }
      }
      // langsamer Push-in 1,00 → 1,04 über 12 s, damit zwischen den Clips nichts einfriert; startet erst nach dem Clip
      const dt = cur.t0 == null || simple || cur.room.fixed ? 0 : clamp((now - cur.t0) / 12000, 0, 1), drift = .04 * (1 - Math.pow(1 - dt, 2));
      const s = camS.s * (1 + drift), k = 1.22, se = 1 + (s - 1) * k;
      cur.cam.style.transform = `translate(960px,540px) scale(${s}) translate(${-camS.x}px,${-camS.y}px)`;
      cur.fx.style.transform = `translate(960px,540px) scale(${se}) translate(${-(960 + (camS.x - 960) * k)}px,${-(540 + (camS.y - 540) * k)}px)`;
    }
    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);
  function moveCam(to, dur, done) {
    if (simple || dur === 0) { camS = { ...to }; tw = null; done && done(); return; }
    tw = { a: { ...camS }, b: to, t0: performance.now(), dur, done };
  }
  function setFocus(sh, bb) { // Unschärfe außerhalb des Fokusbereichs
    const on = !!bb && !simple;
    sh.blur.classList.toggle("on", on);
    if (on) Object.assign(sh.blur.style, { "--fx": bb.x + bb.w / 2 + "px", "--fy": bb.y + bb.h / 2 + "px", "--fw": bb.w * .75 + 140 + "px", "--fh": bb.h * .75 + 140 + "px" });
  }

  /* ---------- Übergänge ---------- */
  /* Clips als <video preload> (kein fetch/Blob). Nur der Ausgangsclip des aktuellen Stopps lädt voll ("auto"),
     die übrigen nur Metadaten – sonst belegen 9 Videos gleichzeitig alle Verbindungen (Chrome: 6 pro Server) und der
     nächste Clip wartet endlos. warm(r) lädt beim Betreten eines Stopps dessen Ausgangsclip. */
  const clips = [];
  for (let a = 0; a + 1 < C.rooms.length; a++) {
    const v = document.createElement("video");
    Object.assign(v, { muted: true, playsInline: true, preload: "metadata", className: "clipv" });
    v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.src = trSrc(a, a + 1);
    clips[a] = v;
  }
  // Nach Gebrauch frisches <video> (gleiche Quelle, aus dem Cache): ein schon abgespieltes Element startet in WebKit nicht zuverlässig neu
  function renew(a) {
    const o = clips[a], v = document.createElement("video");
    Object.assign(v, { muted: true, playsInline: true, preload: "metadata", className: "clipv" });
    v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.src = o.getAttribute("src"); clips[a] = v;
  }
  function warm(r) {
    const v = clips[r]; if (!v || v.error || v.isConnected) return;
    if (v.preload !== "auto") { v.preload = "auto"; v.load(); } else if (v.readyState < 3) v.load();
  }
  /* Meldungen für die Referentenansicht (Clip startet nicht, hängt …) */
  const issue = msg => { console.warn("Beat It: " + msg); dispatchEvent(new CustomEvent("beatit-issue", { detail: msg })); };
  const ready = v => v && !v.error && v.readyState >= 2;
  const endFade = (a, b) => FC.clipEndFade[pad(a) + "_" + pad(b)] ?? FC.endFade;
  function attach(sh, before) { sh.el.classList.remove("waiting"); film.insertBefore(sh.el, before || null); }
  function rest(sh) { sh.t0 = performance.now(); } // ab jetzt läuft der Push-in

  let pending = null;
  return {
    /* Neue Einstellung für Stopp r (Engine baut die Inhalte hinein) */
    content(r) {
      warm(r);
      const sh = makeShot(r); pending = sh; sh.el._shot = sh;
      if (!cur) { attach(sh); cur = sh; rest(sh); pending = null; }
      else { sh.el.classList.add("waiting"); film.insertBefore(sh.el, film.firstChild); } // unsichtbar im DOM, damit sich die Inhalte vermessen lassen
      return sh.el;
    },
    host(shotEl, b) {
      const sh = shotEl._shot, n = surfaceName(b), s = sh.surf[n] ? n : "main";
      // automatisch zugeordnete Slots füllen die Fläche; ausdrücklich gesetzte Flächen (surface:) nutzen ihre box
      return { el: sh.surf[s], fill: s !== "main" && !b.surface, name: s, main: sh.surf.main };
    },
    /* Umriss einer Fläche im Bild (für Quellenzeilen unter Fernseher, Plakat …) */
    quadBox(shotEl, name) {
      const sh = shotEl._shot, s = sh.surf[name], w = parseFloat(s.style.width), h = parseFloat(s.style.height);
      const P = [[0, 0], [w, 0], [w, h], [0, h]].map(([x, y]) => project(sh.H[name], x, y));
      const xs = P.map(p => p[0]), ys = P.map(p => p[1]);
      return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
    },
    /* Sichtbarer Bereich (in Bildpixeln) aller eingeblendeten Bausteine */
    focusBox(shotEl, only) { // only = nur diese Bausteine (neu eingeblendete) rahmen
      const sh = shotEl._shot; let x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9;
      // Neue Bausteine rahmen – aber immer zusammen mit allem, was auf derselben Fläche (bzw. Flächengruppe) steht, damit nichts angeschnitten wird
      const groups = only && new Set(only.map(b => b.parentElement && b.parentElement.dataset.group));
      for (const [n, s] of Object.entries(sh.surf)) s.querySelectorAll(":scope > .blk.on").forEach(b => {
        if (groups && !groups.has(s.dataset.group)) return;
        const extra = b.classList.contains("slot") && !b.classList.contains("f-audio") ? 70 : 0;
        const L = b.offsetLeft, T = b.offsetTop, R = L + b.offsetWidth, Bt = T + b.offsetHeight + extra;
        for (const [px, py] of [[L, T], [R, T], [R, Bt], [L, Bt]]) {
          const [X, Y] = project(sh.H[n], px, py);
          x1 = Math.min(x1, X); y1 = Math.min(y1, Y); x2 = Math.max(x2, X); y2 = Math.max(y2, Y);
        }
      });
      return x2 < x1 ? null : { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
    },
    /* Schritt im Stopp: Push-in/Schwenk auf den sichtbaren Bereich */
    frame(r, bb, instant) {
      if (!cur) return;
      setFocus(cur, bb);
      const to = framing(bb);
      if (simple && !instant) { fade.classList.add("on"); setTimeout(() => { camS = to; fade.classList.remove("on"); }, 160); return; }
      moveCam(to, instant ? 0 : 1600);
    },
    /* Stoppwechsel. Vorwärts zum Nachbarn: Clip startet sofort und blendet in 150 ms über das alte Bild;
       am Clipende erscheinen die Inhalte sofort, der letzte Frame blendet auf das Standbild darunter.
       Rückwärts/Sprung/Video fehlt: weiche Überblendung, Kamera schiebt leicht zurück. Notfall-Modus: Überblendung. */
    travel(a, b, bb, done) {
      const prev = cur, next = pending || makeShot(b); pending = null;
      if (simple) {
        fade.classList.add("on");
        setTimeout(() => { attach(next); prev.el.remove(); cur = next; rest(next); camS = framing(bb); setFocus(next, bb); fade.classList.remove("on"); done && done(); }, 220);
        return;
      }
      const soft = ms => { // weiche Überblendung, Kamera 1,06 → Rahmung
        const to = framing(bb);
        next.el.style.setProperty("--xf", ms + "ms"); next.el.classList.add("xfade"); attach(next); cur = next; rest(next);
        camS = { ...to, s: to.s * 1.06 }; setFocus(next, bb);
        requestAnimationFrame(() => requestAnimationFrame(() => next.el.classList.add("in")));
        setTimeout(() => { prev.el.remove(); next.el.classList.remove("xfade", "in"); }, ms + 40);
        moveCam(to, ms + 900); done && done();
      };
      const v = b === a + 1 ? clips[a] : null;
      if (!v || v.error) { if (v) issue(`Clip ${trName(a, b)} fehlt/defekt → Überblendung`); return soft(b === a + 1 ? 300 : FC.backFade); }
      const camPrev = { ...camS };
      let state = "wait", finished = false, guard = 0, watch = 0;
      const cleanup = () => { clearTimeout(guard); clearInterval(watch); v.onplaying = v.onended = v.oncanplay = v.onprogress = null; };
      // Fehlerfall: Clip läuft nicht binnen 1,5 s → sofort auf das Ruhebild des nächsten Stopps, ohne zu hängen
      const fail = why => {
        if (finished) return; finished = true; cleanup(); issue(`Clip ${trName(a, b)} ${why} → Ruhebild`);
        try { v.pause(); } catch (e) {}
        v.classList.remove("on"); v.remove(); renew(a); next.el.classList.remove("clip"); prev.el.classList.remove("fadeout");
        soft(300);
      };
      // Ende (regulär oder nach Hänger während der Wiedergabe): Inhalte sofort, letzter Frame blendet ins Ruhebild
      const finish = () => {
        if (finished) return; finished = true; cleanup();
        next.el.classList.remove("clip");
        v.style.setProperty("--f", endFade(a, b) + "ms"); v.classList.remove("on");
        setTimeout(() => { v.pause(); v.remove(); renew(a); }, endFade(a, b) + 30);
        rest(next); setFocus(next, bb); moveCam(framing(bb), 1600); done && done();
      };
      // Fehler-Timeout nur, wenn der Clip WIRKLICH nicht lädt: nach 1,5 s ohne Daten/Fortschritt → Ruhebild;
      // kommen noch Daten an, wird bis höchstens 6 s nach dem Tastendruck weiter gewartet.
      const t0 = performance.now(); let lastProg = t0; v.onprogress = () => { lastProg = performance.now(); };
      const check = () => {
        if (finished || state === "play") return;
        const now = performance.now(), dead = v.error || v.networkState === 3 || (v.readyState < 2 && v.networkState !== 2 && now - lastProg >= 1500); // 2 = lädt gerade
        if (dead || now - t0 >= 6000) return fail(state === "wait" ? "lädt nicht" : "startet nicht");
        guard = setTimeout(check, 250);
      };
      guard = setTimeout(check, 1500);
      const start = () => {
        state = "start";
        // Clip über dem Ruhebild B (gleiche Box: 1920×1080, object-fit: cover, Mitte), unter Regen/Effekten
        next.el.classList.add("clip"); next.t0 = null;
        next.el.insertBefore(v, next.fx); v.style.setProperty("--f", FC.startFade + "ms");
        attach(next, prev.el); cur = next; camS = { s: 1, x: 960, y: 540 }; tw = null;
        try { v.currentTime = 0; } catch (e) {}
        v.onplaying = () => {
          if (finished || state === "play") return; state = "play"; clearTimeout(guard);
          v.onended = finish; // „ended“ zählt erst, wenn der Clip wirklich läuft
          v.classList.add("on");
          prev.el.style.setProperty("--f", FC.startFade + "ms"); prev.el.classList.add("fadeout"); // Ruhebild löst sich in den ersten Clip-Frame
          const pc = prev.cam, cs = { ...camPrev }; pc.style.transition = `transform ${FC.startFade}ms ease-out`; // Kamera schiebt leicht nach vorn
          pc.style.transform = `translate(960px,540px) scale(${cs.s * 1.05}) translate(${-cs.x}px,${-cs.y}px)`;
          setTimeout(() => prev.el.remove(), FC.startFade + 30);
          // Wiedergabe hängt (1,5 s ohne Fortschritt) oder läuft über die Länge hinaus → wie Ende behandeln
          let lastT = -1, lastMove = performance.now(); const tp = performance.now();
          watch = setInterval(() => {
            const now = performance.now();
            if (v.currentTime !== lastT) { lastT = v.currentTime; lastMove = now; }
            const over = isFinite(v.duration) && now - tp > v.duration * 1000 + 1500;
            if (now - lastMove > 1500 || over) { issue(`Clip ${trName(a, b)} hing während der Wiedergabe → Ruhebild`); finish(); }
          }, 250);
        };
        const kick = () => { const pr = v.play(); if (pr && pr.catch) pr.catch(() => fail("wurde vom Browser blockiert")); };
        kick();
      };
      // Sofort play() – noch im Tastendruck/Tipp: Safari/iPad lädt Videos erst bei play(), preload wird dort ignoriert.
      // Das alte Bild bleibt sichtbar, bis der Clip wirklich läuft (onplaying); sonst greift der Wächter oben.
      if (!ready(v) && (v.preload !== "auto" || v.networkState === 3)) v.preload = "auto";
      start();
    },
    snap(r, bb) { this.frame(r, bb, true); },
    near() {}, activate() {}, setFigure() {},
    get clips() { return clips; },
    _setQuad: setQuad,
    get current() { return cur; },
    setSimple(on) { simple = on; stage.classList.toggle("simple", on); },
    get simple() { return simple; },
    /* ---------- Kalibrier-Modus (K): Ecken der Flächen per Maus ziehen ---------- */
    calib: null
  };
})();

/* Kalibrier-Modus als eigener Block, damit die Engine oben übersichtlich bleibt */
(function () {
  const F = window.Film, C = window.BEATIT, stage = document.getElementById("stage");
  let on = false, box = null;
  const pad = n => String(n).padStart(2, "0");
  function shot() { return F.current; }
  function toggle() {
    on = !on; document.body.classList.toggle("calibrating", on);
    if (!on) { box && box.remove(); box = null; return; }
    F.frame(0, null, true); // Totale
    const sh = shot(); box = document.createElement("div"); box.id = "calib"; stage.appendChild(box);
    box.innerHTML = `<svg viewBox="0 0 1920 1080"></svg><div class="help">KALIBRIEREN · Stopp ${pad(sh.r)} · Ecken ziehen · S = surfaces.js speichern (Download) · Z = Stopp zurücksetzen · K = fertig</div>`;
    const svg = box.querySelector("svg");
    for (const [n, s] of Object.entries(sh.surf)) {
      const d = curDef(sh, n), poly = document.createElementNS("http://www.w3.org/2000/svg", "polygon"), label = document.createElementNS("http://www.w3.org/2000/svg", "text");
      poly.setAttribute("class", "q"); label.textContent = n; svg.append(poly, label);
      const handles = d.pts.map((p, i) => { const h = document.createElement("div"); h.className = "h"; h.title = n + " Ecke " + (i + 1); box.appendChild(h); return h; });
      const draw = () => {
        poly.setAttribute("points", d.pts.map(p => p.join(",")).join(" "));
        label.setAttribute("x", d.pts[0][0] + 10); label.setAttribute("y", d.pts[0][1] + 34);
        handles.forEach((h, i) => { h.style.left = d.pts[i][0] + "px"; h.style.top = d.pts[i][1] + "px"; });
      };
      draw();
      handles.forEach((h, i) => h.addEventListener("pointerdown", e => {
        e.preventDefault(); h.setPointerCapture(e.pointerId);
        const k = stage.getBoundingClientRect().width / 1920, R = stage.getBoundingClientRect();
        const mv = ev => {
          d.pts[i] = [Math.round((ev.clientX - R.left) / k), Math.round((ev.clientY - R.top) / k)];
          draw(); F._setQuad(sh, n, d); save(sh.r, n, d);
        };
        h.onpointermove = mv; h.onpointerup = () => { h.onpointermove = null; };
      }));
    }
  }
  function curDef(sh, n) {
    const s = sh.surf[n], H = sh.H[n], w = parseFloat(s.style.width), h = parseFloat(s.style.height);
    const P = (x, y) => { const dd = H[6] * x + H[7] * y + 1; return [Math.round((H[0] * x + H[1] * y + H[2]) / dd), Math.round((H[3] * x + H[4] * y + H[5]) / dd)]; };
    return { size: [w, h], pts: [P(0, 0), P(w, 0), P(w, h), P(0, h)] };
  }
  function save(r, n, d) {
    const all = JSON.parse(localStorage.getItem("beatit-surfaces") || "{}");
    all[r] = all[r] || {}; all[r][n] = { size: d.size, pts: d.pts.map(p => p.slice()) };
    localStorage.setItem("beatit-surfaces", JSON.stringify(all));
  }
  function download() {
    const merged = JSON.parse(JSON.stringify(window.SURFACES || {})), loc = JSON.parse(localStorage.getItem("beatit-surfaces") || "{}");
    for (const r of Object.keys(loc)) merged[r] = Object.assign(merged[r] || {}, loc[r]);
    const txt = "/* Flächen pro Stopp – mit Taste K kalibriert. Eckpunkte [x, y] in Pixeln des Standbilds (1920×1080),\n   Reihenfolge: oben links, oben rechts, unten rechts, unten links. size = Breite/Höhe der Inhaltsfläche. */\nwindow.SURFACES = " + JSON.stringify(merged, null, 1) + ";\n";
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([txt], { type: "text/javascript" })); a.download = "surfaces.js"; a.click();
  }
  addEventListener("keydown", e => {
    const k = e.key.toLowerCase();
    if (k === "k") { e.stopImmediatePropagation(); toggle(); return; }
    if (!on) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (k === "escape") toggle();
    if (k === "s") download();
    if (k === "z") { const all = JSON.parse(localStorage.getItem("beatit-surfaces") || "{}"); delete all[shot().r]; localStorage.setItem("beatit-surfaces", JSON.stringify(all)); location.reload(); }
  }, true);
})();
