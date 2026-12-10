/* Szenen-Engine: Räume, Fragment-Schritte, Steuerung, Medien, Referenten-Sync. */
(function () {
  const C = window.BEATIT, V = window.Viz, $ = s => document.querySelector(s);
  const W = window.Film, stage = $("#stage"), atmo = $("#atmo");
  let scene = null; // aktuelle Einstellung (Shot) des Films
  const LS = "beatit-collected";
  /* Platzhalter [ … ] erscheinen NIE im Bild: steht nur ein Platzhalter da, entfällt das Objekt; mitten im Satz wird er
     zur leeren Schreiblinie. Hinweise gibt es nur in der Referentenansicht (P) und in der Konsole. */
  const PH = /\[([^\]]+)\]/g, PH1 = /\[[^\]]+\]/; // PH1 ohne g-Flag für .test()
  const onlyPH = t => !!t && PH1.test(t) && t.replace(PH, "").replace(/[\s·–-]/g, "") === "";
  const fmt = t => V.esc(t || "").replace(PH, '<span class="blank" aria-label="Lücke"></span>');
  const missing = new Set(); // fehlende Mediendateien (für Referentenansicht)
  function noteMissing(M) { const f = M.src.replace("../", ""); if (!missing.has(f)) { missing.add(f); console.info("Beat It: Datei fehlt (im Bild ausgeblendet):", f); sync(); } }
  const st = { r: 0, s: 0, extras: localStorage.getItem("beatit-extras") === "1", collected: JSON.parse(localStorage.getItem(LS) || "[]"), muted: false, t0: null, busy: false, bgKey: null };
  let media = {}, playing = null, refs = {};

  /* ---------- Bühne skalieren ---------- */
  const fit = () => stage.style.setProperty("--k", Math.min(innerWidth / 1920, innerHeight / 1080));
  addEventListener("resize", fit); fit();

  stage.classList.add("svgbg"); // Spiegel-Glühbirnen liefert die Kulisse
    // Mediendateien liegen in app/media/ (online ausgeliefert). Lokal im Projekt dürfen sie auch noch in ../media/ liegen → zweiter Versuch.
  function altSrc(m, M) { if (m.dataset.alt || !/^media\//.test(M.src) || !/^(file|http:\/\/(localhost|127\.0\.0\.1))/.test(location.href)) return false; m.dataset.alt = "1"; m.src = "../" + M.src; return true; }
  /* ---------- Medien-Slot (data-src / data-start / data-end, Platzhalter bei fehlender Datei) ---------- */
  function slot(b) {
    const M = C.media[b.media], frame = b.frame, root = V.el("div", "slot f-" + frame);
    const file = M.src.split("/").pop();
    const ph = `<div class="ph"><b>${V.esc(file)}</b><span>${frame === "audio" ? "fehlt" : "Datei fehlt · in media/ ablegen"}</span></div>`;
    if (frame === "audio") {
      root.innerHTML = `<div class="ico"></div><div class="bar"><i></i></div><div class="credit">${fmt(M.credit)}</div>${ph}`;
    } else {
      root.innerHTML = `<div class="frame">${ph}</div>${frame === "mirror" ? '<div class="bulbs"></div>' : ""}<div class="credit">${fmt(M.credit)}</div>`;
    }
    let m;
    if (M.kind === "image") {
      m = new Image(); m.alt = M.credit; m.onerror = () => { if (altSrc(m, M)) return; root.classList.add("missing"); root._credit && (root._credit.hidden = true); noteMissing(M); }; m.src = M.src;
      root.querySelector(".frame").prepend(m);
    } else {
      // Lokale Datei in media/ hat Vorrang; fehlt sie und gibt es M.yt, übernimmt der YouTube-Player (IFrame-API)
      m = document.createElement(M.kind === "video" ? "video" : "audio");
      m.preload = "auto"; m.playsInline = true;
      m.dataset.src = M.src; m.dataset.start = M.start || 0; if (M.end != null) m.dataset.end = M.end;
      const x = media[b.media] = { el: m, root, def: M, mode: "local", status: "lädt" };
      m.addEventListener("error", () => {
        if (x.el !== m) return; // schon auf YouTube umgestellt
        if (altSrc(m, M)) return;
        if (M.yt) { m.remove(); x.el = null; useYT(x); sync(); return; }
        root.classList.add("missing"); root._credit && (root._credit.hidden = true); noteMissing(M);
      });
      m.addEventListener("loadedmetadata", () => { m.currentTime = +m.dataset.start; x.status = "bereit (lokal)"; sync(); });
      m.src = M.src;
      (root.querySelector(".frame") || root).prepend(m);
      root.addEventListener("click", e => { if (!e.target.closest(".ytfail, .tapstart")) { e.stopPropagation(); startTimer(); playing && playing.x === x ? stopMedia(true) : play(b.media); } }); // Klick startet das Beispiel, Klick während es läuft hält es an
    }
    return root;
  }

  /* ---------- YouTube (IFrame Player API) ----------
     Läuft nur über http(s) (start.bat → http://localhost:8080); unter file:// meldet YouTube „Fehler 153“.
     Start nur per Taste/Klick nach dem Auftrag, Ende per end + eigener Kontrolle, Atmo stumm während des Beispiels. */
  const ytWeb = /^https?:$/.test(location.protocol);
  let ytApi = null;
  function ytLoad() {
    if (!ytApi) ytApi = new Promise((res, rej) => {
      if (!ytWeb) return rej(new Error("file://"));
      if (window.YT && YT.Player) return res();
      window.onYouTubeIframeAPIReady = () => res();
      const sc = document.createElement("script"); sc.src = "https://www.youtube.com/iframe_api"; sc.onerror = () => rej(new Error("offline"));
      document.head.appendChild(sc);
    });
    return ytApi;
  }
  /* Ein Player = ein Datensatz { P, status, why, subs, yst }. status: lädt → bereit | Fehler (nach 5 s, Fehlercode, offline, file://);
     ein spätes „bereit“ hebt den Fehler wieder auf. yst = letzter YouTube-Zustand (-1 unstarted, 0 ended, 1 playing, 2 paused, 3 buffering, 5 cued). */
  function makePlayer(host, Y, vars) {
    const rec = { P: null, status: "lädt", why: null, subs: new Set(), yst: -1, t0: performance.now() };
    const note = () => rec.subs.forEach(f => f());
    const fail = why => { if (rec.status === "Fehler" || rec.status === "bereit") return; rec.status = "Fehler"; rec.why = why; console.warn("Beat It: YouTube " + Y.id + ": " + why); note(); };
    const t = setTimeout(() => rec.status === "lädt" && fail("nach 5 s nicht bereit"), 5000);
    ytLoad().then(() => {
      rec.P = new YT.Player(host, {
        videoId: Y.id, width: "100%", height: "100%",
        playerVars: Object.assign({ rel: 0, modestbranding: 1, iv_load_policy: 3, playsinline: 1, controls: 0, disablekb: 1, fs: 0, origin: location.origin }, vars),
        events: {
          onReady: () => { clearTimeout(t); rec.status = "bereit"; rec.why = null; rec.tReady = Math.round(performance.now() - rec.t0);
            try { const f = rec.P.getIframe(); if (!/autoplay/.test(f.getAttribute("allow") || "")) { f.setAttribute("allow", "autoplay; encrypted-media; picture-in-picture"); f.src = f.src; } } catch (e) {} // Autoplay-Freigabe sicherstellen
            note(); },
          onError: e => { clearTimeout(t); rec.status = "lädt"; fail("Fehler " + e.data); if (playing && playing.x.rec === rec) stopMedia(); },
          onStateChange: e => {
            rec.yst = e.data;
            if (e.data === 1) try { rec.P.unloadModule("captions"); rec.P.unloadModule("cc"); } catch (err) {} // keine YouTube-Untertitel im Bild
            rec.live = e.data === 1; note(); // Bild läuft wirklich → Abdeckung weg (vorher dunkel/Rauschen statt schwarzem Player)
            if (playing && playing.x.rec === rec) ytState(playing.x, e.data);
          }
        }
      });
    }).catch(err => { clearTimeout(t); fail(err.message === "file://" ? "nur über start.bat (localhost), nicht per Doppelklick" : "API lädt nicht (kein Internet?)"); });
    return rec;
  }
  /* Hörbeispiele: EIN gemeinsamer Player je Video-ID, einmal beim Start angelegt, außerhalb des Films (hinter dem Bild).
     Unsichtbare/kleine YouTube-Rahmen im Film werden vom Browser gebremst (bis ~10 s bis „bereit“), dieser nicht. */
  const audioYT = {};
  function audioPlayer(Y) {
    if (!audioYT[Y.id]) {
      let layer = $("#ytAudio"); if (!layer) { layer = V.el("div"); layer.id = "ytAudio"; stage.prepend(layer); }
      const holder = V.el("div"); layer.appendChild(holder);
      audioYT[Y.id] = makePlayer(holder, Y, {});
    }
    return audioYT[Y.id];
  }
  const ytUrl = Y => `https://www.youtube.com/watch?v=${Y.id}&t=${Y.start}s`;
  function useYT(x) {
    const Y = x.def.yt, root = x.root;
    x.mode = "yt"; x.status = "lädt"; root.classList.add("yt");
    const fb = V.el("div", "ytfail", `<span>YouTube nicht erreichbar</span><button type="button">Im Browser öffnen</button>`);
    fb.querySelector("button").addEventListener("click", e => { e.stopPropagation(); window.open(ytUrl(Y), "_blank", "noopener"); });
    root.appendChild(fb);
    const bind = rec => {
      x.rec = rec;
      const upd = () => {
        if (!root.isConnected) return rec.subs.delete(upd);
        if (x.status !== "läuft") { x.status = rec.status; x.why = rec.why; }
        root.classList.toggle("ytfailed", rec.status === "Fehler");
        root.classList.toggle("ytlive", !!rec.live && !!playing && playing.x === x);
        sync();
        if (rec.status === "bereit") { if (x.want) { x.want = false; ytStart(x); } else cueAhead(); }
      };
      rec.subs.add(upd); upd();
    };
    if (x.def.kind === "audio") return bind(audioPlayer(Y));
    // Videos (Fernseher, Billboard): eigener Player in der Fläche – erst wenn die Einstellung angekommen ist,
    // denn Verschieben im DOM lädt iframes neu und trennt den Player. Mit start/end angelegt = schon „cued“.
    const box = V.el("div", "ytbox"), holder = V.el("div"); box.appendChild(holder);
    (root.querySelector(".frame") || root).prepend(box);
    // Wie object-fit: cover – der 16:9-Player wird so groß, dass das eigentliche Bild (Y.fit, z. B. 4:3) die ganze Fläche füllt
    const cover = () => {
      const W = root.offsetWidth, H = root.offsetHeight; if (!W || !H) return;
      const a = Y.fit || 16 / 9, h = Math.max(H, W / a), w = h * 16 / 9;
      Object.assign(box.style, { inset: "auto", width: w + 8 + "px", height: h + 8 + "px", left: (W - w) / 2 - 4 + "px", top: (H - h) / 2 - 4 + "px" });
    };
    whenPlaced(cover);
    box.after(V.el("div", "ytcover")); // dunkles Bild/Rauschen vor dem Start und nach dem Ende (iframe bleibt „sichtbar“ → lädt schnell)
    whenPlaced(() => { if (root.isConnected) bind(x.own = makePlayer(holder, Y, { start: Y.start, end: Y.end })); });
  }
  // Hörbeispiele mit YouTube-Ersatz schon beim Start vorbereiten (nur über http)
  if (ytWeb) Object.values(C.media).forEach(M => M.kind === "audio" && M.yt && audioPlayer(M.yt));
  let placed = false, placeQ = [];
  const whenPlaced = fn => placed ? fn() : placeQ.push(fn);
  function setPlaced(on) { placed = on; if (on) { const q = placeQ; placeQ = []; q.forEach(f => f()); cueAhead(); } else placeQ = []; }

  /* ---------- Ablaufsteuerung je Ausschnitt (State-Machine) ----------
     cued → (Taste/Tipp: loadVideoById mit startSeconds/endSeconds) loading → playing → ended
     loading länger als 2 s (UNSTARTED/BUFFERING/CUED) → einmal automatisch neu laden → danach „▶ Tippen zum Starten“ auf der Spielfläche.
     Solange ein Ausschnitt lädt oder läuft, schaltet keine Taste weiter (S oder Tipp auf die Fläche = anhalten). */
  // Beim Betreten des Raums/Schritts: nächsten Hörausschnitt im gemeinsamen Player vorladen (cueVideoById)
  function cueAhead() {
    if (!C.rooms[st.r]) return;
    const steps = C.rooms[st.r].steps;
    for (let s = st.s + 1; s < steps.length; s++) {
      const id = steps[s].play; if (!id) continue;
      const x = media[id]; if (!x || x.mode !== "yt" || !x.rec || x.def.kind !== "audio") return;
      const rec = x.rec, Y = x.def.yt;
      if (rec.status !== "bereit" || rec.cue === id || (playing && playing.x.rec === rec)) return;
      try { rec.P.cueVideoById({ videoId: Y.id, startSeconds: Y.start, endSeconds: Y.end }); rec.cue = id; x.phase = "cued"; } catch (e) {}
      return;
    }
  }
  function ytStart(x) {
    const Y = x.def.yt; x.tLoad = performance.now(); x.rec.cue = null;
    try { x.rec.P.unMute(); x.rec.P.loadVideoById({ videoId: Y.id, startSeconds: Y.start, endSeconds: Y.end }); x.rec.P.playVideo(); } catch (e) {} // playVideo im selben Handler: manche Player bleiben nach loadVideoById sonst auf UNSTARTED
  }
  function ytState(x, s) {
    if (s === 1 && x.phase !== "playing") {
      x.phase = "playing"; tapHide(x);
      const ms = Math.round(performance.now() - x.tPlay); (window.__playLog = window.__playLog || []).push({ id: x.id, ms, retried: !!x.retried, tapped: !!x.tapped });
      console.info(`Beat It: ${x.id} läuft nach ${ms} ms${x.retried ? " (neu geladen)" : ""}`);
    } else if (s === 2 && x.phase === "playing") x.phase = "paused"; // z. B. direkt auf den Player getippt
    else if (s === 1 && x.phase === "paused") x.phase = "playing";
    else if (s === 0 && x.phase !== "loading") stopMedia(true); // Ende: nur anhalten, nie weiterschalten
    sync();
  }
  function watch(x) {
    clearInterval(x.wd);
    x.wd = setInterval(() => {
      if (!playing || playing.x !== x || x.phase !== "loading") return clearInterval(x.wd);
      if (performance.now() - (x.tLoad || x.tPlay) < 2000) return;
      if (!x.retried && x.rec && x.rec.status === "bereit") { x.retried = true; console.info("Beat It: " + x.id + " hängt > 2 s → neu laden"); ytStart(x); return; }
      clearInterval(x.wd); x.phase = "needtap"; tapShow(x); sync();
    }, 250);
  }
  /* großes „▶ Tippen zum Starten“ direkt auf der Spielfläche (Klick/Tipp = echte Geste) */
  function tapShow(x) {
    let b = x.root.querySelector(".tapstart");
    if (!b) {
      b = V.el("button", "tapstart", "▶ Tippen zum Starten"); b.type = "button"; x.root.appendChild(b);
      b.addEventListener("pointerdown", e => e.stopPropagation());
      b.addEventListener("click", e => {
        e.stopPropagation(); startTimer(); tapHide(x);
        if (!playing || playing.x !== x) return play(x.id);
        x.phase = "loading"; x.tapped = true;
        if (x.rec && x.rec.status === "bereit") ytStart(x); else { x.want = true; x.tLoad = performance.now(); }
        watch(x);
        setTimeout(() => { // letzte Rückfallebene (iPad/Safari): direkt auf den Player tippen
          if (!playing || playing.x !== x || x.phase === "playing") return;
          (x.def.kind === "audio" ? $("#ytAudio") : x.root).classList.add("needtap");
        }, 2500);
      });
    }
    b.hidden = false;
  }
  function tapHide(x) {
    const b = x.root.querySelector(".tapstart"); if (b) b.hidden = true;
    x.root.classList.remove("needtap"); const l = $("#ytAudio"); l && l.classList.remove("needtap");
  }
  /* Einheitliche Steuerung für lokale Datei und YouTube */
  function ctl(x) {
    if (x.mode === "yt") {
      const P = x.rec.P, Y = x.def.yt;
      return { start: Y.start, end: Y.end, songAt: Y.songAt, pause: () => { try { P.pauseVideo(); } catch (e) {} }, time: () => (P && P.getCurrentTime && P.getCurrentTime()) || Y.start };
    }
    const m = x.el, end = m.dataset.end != null ? +m.dataset.end : null;
    return { start: +m.dataset.start, end, dur: () => (end ?? m.duration) - +m.dataset.start, songAt: x.def.songAt, seek: t => { try { m.currentTime = t; } catch (e) {} },
      play: () => m.play().catch(() => toast("Wiedergabe blockiert: einmal in die Präsentation klicken")), pause: () => m.pause(), time: () => m.currentTime };
  }

  function play(id) {
    const x = media[id]; if (!x) return;
    stopMedia(); x.id = id; x.root.classList.remove("done");
    if (x.root.classList.contains("missing")) { toast("Datei fehlt: " + x.def.src.replace("../", "")); return; }
    // Lokale Datei hat (noch) keine Daten, YouTube-Ersatz vorhanden: sofort YouTube (Safari meldet fehlende Dateien spät)
    if (x.mode === "local" && x.def.yt && ytWeb && x.el && x.el.readyState === 0) { x.el.remove(); x.el = null; useYT(x); }
    if (x.mode === "yt" && x.status === "Fehler") { toast("YouTube nicht erreichbar – Knopf „Im Browser öffnen“, PDF-Link oder Referentenansicht"); return; }
    const c = x.mode === "yt" && !x.rec ? null : ctl(x);
    playing = { id, x, get c() { return x.mode === "yt" ? (x.rec && x.rec.P ? ctl(x) : null) : c; } };
    x.phase = "loading"; x.tPlay = performance.now(); x.tLoad = 0; x.retried = false; x.tapped = false;
    duck(true); x.status = "läuft"; sync();
    x.root.classList.add("playing");
    if (x.mode === "yt") { if (x.rec && x.rec.status === "bereit") ytStart(x); else x.want = true; watch(x); }
    else { x.phase = "playing"; c.seek(c.start); c.play(); x.el.onended = () => stopMedia(true); }
    let tLast = null, tMove = performance.now();
    const tick = () => {
      if (!playing || playing.x !== x) return;
      const cc = playing.c;
      if (cc && x.phase === "playing") {
        const t = cc.time(), dur = cc.dur ? cc.dur() : cc.end - cc.start;
        if (t !== tLast) { tLast = t; tMove = performance.now(); }
        if (x.mode === "yt" && performance.now() - tMove > 8000) { // läuft, aber 8 s ohne Fortschritt: Player hängt (Netz, Fehler)
          x.rec.status = "Fehler"; x.rec.why = "hängt"; x.rec.subs.forEach(f => f()); stopMedia(); return;
        }
        if (cc.end != null && t >= cc.end) { stopMedia(true); return; }
        const bar = x.root.querySelector(".bar i"); if (bar && dur > 0) bar.style.width = Math.min(100, Math.max(0, (t - cc.start) / dur * 100)) + "%";
        if (cc.songAt != null && refs.form) refs.form.setSongTime(cc.songAt + t); // Form-Zeitstrahl folgt der Abspielzeit (YouTube: getCurrentTime)
        if (refs.beat && C.groove && id === C.groove.media) {
          const beat = Math.floor((t - cc.start - (C.groove.beatOffset || 0)) * C.song.bpm / 60);
          refs.beat.querySelectorAll(".b").forEach((b, i) => b.classList.toggle("now", beat >= 0 && beat % 8 === i));
        }
      } else tMove = performance.now();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  function stopMedia(ended) {
    if (!playing) return;
    const { x } = playing, c = playing.c; playing = null;
    clearInterval(x.wd); x.want = false; x.phase = ended ? "ended" : "stopped";
    x.root.classList.toggle("done", !!ended); // Beispiel bis zum Ende gelaufen → z. B. Frage „Wie verhalten sich …?“ erscheint
    tapHide(x); c && c.pause(); x.root.classList.remove("playing", "ytlive"); x.status = x.rec ? x.rec.status : x.status === "Fehler" ? x.status : "bereit"; if (x.rec) x.why = x.rec.why;
    if (refs.form) refs.form.setSongTime(null);
    if (refs.beat) refs.beat.querySelectorAll(".b.now").forEach(b => b.classList.remove("now"));
    duck(false); sync();
  }
  /* Taste/Tipp „weiter“, solange ein Ausschnitt lädt oder läuft: nicht weiterschalten, nichts überspringen */
  function mediaHold() {
    if (!playing || playing.x.phase === "paused") return false;
    const ph = playing.x.phase;
    toast(ph === "playing" ? "Ausschnitt läuft – S (oder Tipp auf die Fläche) = anhalten" : ph === "needtap" ? "▶ auf der Fläche antippen – S = Ausschnitt überspringen" : "Ausschnitt lädt …");
    return true;
  }

  /* ---------- Selbsttest (index.html?selftest): je Ausschnitt Zeit bis „bereit“ und bis „läuft“ (stumm) ---------- */
  if (/[?&]selftest\b/.test(location.search) && ytWeb) {
    const res = window.__selftest = [], until = (f, ms) => new Promise(r => { const t0 = performance.now(), i = setInterval(() => { if (f() || performance.now() - t0 > ms) { clearInterval(i); r(); } }, 50); });
    const box = V.el("pre", null, "Selbsttest: erste Taste oder Tipp startet …"); box.id = "selftest"; document.body.appendChild(box);
    const run = async () => {
      removeEventListener("keydown", run, true); removeEventListener("pointerdown", run, true);
      for (const [id, M] of Object.entries(C.media)) {
        if (!M.yt) continue;
        const Y = M.yt, t0 = performance.now(), fresh = M.kind !== "audio";
        let rec = fresh ? null : audioPlayer(Y);
        if (fresh) { const h = V.el("div"); $("#ytAudio").appendChild(h); rec = makePlayer(h, Y, { start: Y.start, end: Y.end }); }
        await until(() => rec.status !== "lädt", 15000);
        const ready = fresh ? Math.round(performance.now() - t0) : rec.tReady;
        let live = null;
        if (rec.status === "bereit") {
          const t1 = performance.now(); rec.yst = -1;
          try { rec.P.mute(); rec.P.loadVideoById({ videoId: Y.id, startSeconds: Y.start, endSeconds: Y.end }); } catch (e) {}
          await until(() => rec.yst === 1, 15000); if (rec.yst === 1) live = Math.round(performance.now() - t1);
          try { rec.P.pauseVideo(); rec.P.unMute(); } catch (e) {}
        }
        const r = { id, video: Y.id, start: Y.start, end: Y.end, readyMs: ready, playingMs: live, status: rec.status, why: rec.why };
        res.push(r); console.info(`Selbsttest ${id}: bereit nach ${ready ?? "–"} ms, läuft nach ${live ?? "–"} ms (${rec.status}${rec.why ? ", " + rec.why : ""})`);
        box.textContent = "Selbsttest (stumm)\n" + res.map(q => `${q.id}  bereit ${q.readyMs ?? "–"} ms  läuft ${q.playingMs ?? "–"} ms  ${q.status}`).join("\n");
        if (fresh) try { rec.P.destroy(); } catch (e) {}
      }
      res.done = true; box.textContent += "\nfertig";
    };
    addEventListener("keydown", run, true); addEventListener("pointerdown", run, true);
  }
  /* Atmo-Ton: leise, stumm während Beispielen oder bei M */
  if (C.media.atmo) { atmo.src = C.media.atmo.src; atmo.volume = 0.08; atmo.onerror = () => { if (!altSrc(atmo, C.media.atmo)) atmo.removeAttribute("src"); }; }
  function duck(on) { atmo.muted = on || st.muted; }
  function setMuted(on) {
    st.muted = on; duck(!!playing);
    document.querySelectorAll(".content audio, .content video").forEach(m => { m.muted = on; });
    toast(on ? "Ton aus" : "Ton an");
  }

  /* ---------- Raum aufbauen ---------- */
  function build() {
    stopMedia(); Object.values(media).forEach(x => { try { x.own && x.own.P && x.own.P.destroy(); } catch (e) {} }); media = {}; refs = {}; setPlaced(false);
    const room = C.rooms[st.r];
    document.body.style.setProperty("--bd", `url("img/${st.r === 0 ? "stop_00" : "rest_" + String(st.r).padStart(2, "0")}.jpg")`);
    scene = W.content(st.r); // neue Einstellung; Inhalte kommen auf ihre Flächen im Bild

    for (const b of room.blocks) {
      if (b.noteOnly) continue; // nur Referentennotiz (Referentenansicht), nicht im Bild
      let n;
      if (["print", "line", "task"].includes(b.type) && onlyPH(b.text) && !b.title) continue;
      switch (b.type) {
        case "panel":
          n = V.el("div", "panel" + (b.cls ? " " + b.cls : ""), b.title ? `<h2>${V.esc(b.title)}</h2>` : "");
          b.items.forEach(it => { if (onlyPH(it.text)) return;
            // bullets: „ · “-Teile als eigene Zeilen (nur Satzspiegel, Wortlaut bleibt)
            const p = V.el("p", "item " + (it.cls || ""), b.bullets ? it.text.split(" · ").map(t => `<span class="bl">${fmt(t)}</span>`).join("") : fmt(it.text));
            p.dataset.at = it.at; if (it.until != null) p.dataset.until = it.until; n.appendChild(p); });
          break;
        case "task": {
          n = V.el("div", "task" + (b.variant ? " " + b.variant : ""), `<div class="k">AUFTRAG</div><div class="q">${fmt(b.text)}</div>`);
          if (b.options) {
            const ul = V.el("ul");
            b.options.forEach(o => { const li = V.el("li", null, fmt(o)); li.addEventListener("click", e => { e.stopPropagation(); ul.querySelectorAll("li").forEach(x => x.classList.toggle("picked", x === li && !li.classList.contains("picked"))); }); ul.appendChild(li); });
            n.appendChild(ul);
          }
          n._b = b; break;
        }
        case "neon": n = V.el("div", "neon", V.esc(b.text)); n.style.fontSize = b.size + "px"; break;
        case "title": n = V.el("div", "title", `<h1>${fmt(b.text)}</h1><p>${fmt(b.sub || "")}</p>`); break;
        case "line": n = V.el("div", "line " + (b.cls || ""), fmt(b.text)); break;
        case "print": n = V.el("div", "print v-" + (b.variant || "paper"), (b.title ? `<h3>${fmt(b.title)}</h3>` : "") + (b.text ? `<p>${fmt(b.text)}</p>` : "")); if (b.rot) n.style.setProperty("--rot", b.rot + "deg"); break;
        case "leitfrage": n = V.el("div", "leitfrage", V.esc(C.meta.leitfrage)); break;
        case "chain": // einfacher Pfeil: Merkmale → häufiger Ohrwurm → Chart-Erfolg, beschriftet mit „Zusammenhang“
          n = V.el("div", "chain", b.steps.map(t => `<span class="c">${fmt(t)}</span>`).join('<span class="ar">→</span>') + (b.label ? `<div class="lab">${fmt(b.label)}</div>` : "")); break;
        case "bignum": // Blickfang: große Zahl + kurze Zeilen darunter
          n = V.el("div", "bignum", `<div class="num">${fmt(b.num)}</div>` + b.lines.map((t, k) => `<div class="ln l${k}">${fmt(t)}</div>`).join("")); break;
        case "tvsource": n = V.el("div", "tvsource", fmt(b.text)); break; // Quelle klein in der TV-Ecke unten rechts
        case "media": n = slot(b); break;
        case "formline": n = refs.form = V.formline(); break;
        case "beatgrid": n = refs.beat = V.beatgrid(); n._b = b; break;
        case "keyboard": n = V.keyboard(); break;
        case "radar": n = V.radar(); n._b = b; break;
        case "timeline": n = V.timeline(b); break;
        case "showcase": n = refs.showcase = V.showcase(); break;
        case "map": n = V.map(st.r, i => go(i, 0)); break;
        case "sources": n = V.sources(); break;
        case "factor": continue; // erscheint als Pop-up (siehe stepActions)
      }
      n.classList.add("blk");
      n.dataset.at = b.at || 0; if (b.until != null) n.dataset.until = b.until;
      const host = W.host(scene, b); // Fläche im Standbild (tv, chalk, poster …) oder die Hauptfläche
      const box = host.fill ? null : b.frame === "tv" ? C.tvRect : b.box;
      if (box) {
        // Textflächen wachsen mit dem Inhalt (keine leeren Kästen); Medien und Grafiken behalten ihre Höhe
        const fitText = ["panel", "task", "line", "sources"].includes(b.type) && b.variant !== "chalk";
        Object.assign(n.style, { left: box[0] + "%", top: box[1] + "%", width: box[2] + "%", [fitText ? "maxHeight" : "height"]: box[3] + "%" });
      }
      n._type = b.type;
      if (host.fill) n.classList.add("fill");
      host.el.appendChild(n);
      // Quellenzeile eines Slots auf einer Fläche im Bild: als Etikett gerade und lesbar direkt darunter
      if (host.name !== "main" && n.classList.contains("slot")) {
        const ctext = C.media[b.media].credit;
        if (PH1.test(ctext)) continue; // keine echte Quellenzeile → kein Schild
        const q = W.quadBox(scene, host.name), cr = V.el("div", "blk credit-float", V.esc(ctext)); n._credit = cr; if (n.classList.contains("missing")) cr.hidden = true;
        cr.dataset.at = n.dataset.at; if (n.dataset.until != null) cr.dataset.until = n.dataset.until;
        const cp = ((window.SURFACES || {})[st.r] || {})[host.name] || {};
        if (cp.credit) { cr.classList.add("credit-shelf"); Object.assign(cr.style, { left: cp.credit[0] + "px", top: cp.credit[1] + "px", width: cp.credit[2] + "px" }); } // fester Platz (z. B. Ablage)
        else Object.assign(cr.style, { left: Math.min(q.x, 1920 - 560) + "px", top: Math.min(q.y + q.h + 12, 1080 - 50) + "px", width: Math.max(q.w, 540) + "px" });
        cr._type = "credit"; host.main.appendChild(cr);
      }
    }
    refs.figure = scene.querySelector(".figure"); // Leitsymbol (Neon-Note) steht im Bild
    if (st.muted) setMuted(true);
    hud();
  }

  /* ---------- Schritt anwenden ---------- */
  function apply(forward, camera = "move") {
    const room = C.rooms[st.r], s = st.s;
    const vis = n => s >= +n.dataset.at && (n.dataset.until == null || s <= +n.dataset.until);
    const fresh = []; // in diesem Schritt neu erschienene Objekte → Kamera fährt dorthin
    scene.querySelectorAll(".blk").forEach(n => {
      const was = n.classList.contains("on"), on = vis(n);
      if (on && !was) fresh.push(n);
      n.classList.toggle("on", on);
      n.querySelectorAll(".item").forEach(it => {
        const u = it.dataset.until; it.classList.toggle("on", s >= +it.dataset.at && (u == null || s <= +u));
        if (u != null) it.style.display = s >= +it.dataset.at && s <= +u ? "" : "none"; // einzeln gezeigte Zeilen lassen keine Lücke
      });
      if (on && !was && n._type === "neon" && forward) { n.classList.remove("flicker"); void n.offsetWidth; n.classList.add("flicker"); }
      if (n._type === "radar") n.classList.toggle("grow", s >= (n._b.growAt ?? 0));
      if (n._type === "beatgrid") n.classList.toggle("hi", s >= (n._b.hiAt ?? 99));
      if (n._type === "task" && n._b.options) n.querySelectorAll("li").forEach((li, i) => {
        const solved = s >= n._b.solveAt; li.classList.toggle("right", solved && i === n._b.correct); li.classList.toggle("wrong", solved && i !== n._b.correct);
      });
      if (n._type === "showcase" && on && !was) n.light(st.collected);
    });
    if (refs.figure) { refs.figure.querySelector(".bubble").classList.toggle("off", s > 0); refs.figure.classList.toggle("gone", room.figure.until != null && s > room.figure.until); }
    Rain.enable(!room.indoor && room.rain !== false && (room.rainUntil == null || s <= room.rainUntil));
    Rain.soft && Rain.soft(!!room.rainSoft); // dezenter hinter Glas / unter dem Vordach
    Rain.ground && Rain.ground(room.rainGround !== false); // Stopp 1: nur Wand, kein Boden
    $("#shade").classList.toggle("dawn", room.dawnAt != null && s >= room.dawnAt || room.tint === "dawn" && room.dawnAt == null);
    stopMedia();
    const step = room.steps[s];
    if (forward && step.play) play(step.play); else cueAhead();
    if (forward) room.blocks.filter(b => b.type === "factor" && b.at === s).forEach((b, i) => collect(b.name, i));
    if (camera) frameNow(camera === "instant", fresh);
    requestAnimationFrame(() => requestAnimationFrame(fitAll)); if (document.fonts) { document.fonts.ready.then(fitAll); document.fonts.load('48px "BI Marker"').then(fitAll, () => {}); }
    location.replace("#" + st.r + "-" + s);
    hud(); sync();
  }

  /* ---------- Auto-Fit: Text nie abgeschnitten (Haftnotizen u. a.) ----------
     Passt der Inhalt eines sichtbaren Text-Bausteins nicht in seine Höhe/Breite, werden alle Schriftgrößen darin schrittweise verkleinert. */
  function fitOne(el) {
    const all = [el, ...el.querySelectorAll("*")];
    all.forEach(e => { if (e.dataset.fs0) e.style.fontSize = ""; });
    el.classList.add("fit-measure"); // Drehungen (Haftnotizen) beim Messen aus – sie vergrößern sonst die Scrollfläche
    const over = () => el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2;
    if (el.clientHeight && over()) {
      all.forEach(e => { e.dataset.fs0 = parseFloat(getComputedStyle(e).fontSize); });
      for (let f = 0.94; f > 0.3 && over(); f -= 0.06) all.forEach(e => { e.style.fontSize = (e.dataset.fs0 * f).toFixed(1) + "px"; });
    }
    el.classList.remove("fit-measure");
  }
  function fitAll() {
    if (!scene) return;
    scene.querySelectorAll(".surf .blk.on").forEach(el => { if (["panel", "task", "line", "print", "bignum"].includes(el._type)) fitOne(el); });
  }
  /* Sichtbarer Bereich des Schritts (in Wandpixeln) → Kamera rahmt ihn */
  // Räume mit fixed: true (Stopp 1, 2): Szene bleibt als Ganzes, kein Heranzoomen
  const visibleBox = only => C.rooms[st.r].fixed ? null : W.focusBox(scene, only && only.length ? only : null); // in Bildpixeln, perspektivisch umgerechnet
  function frameNow(instant, fresh) { W.frame(st.r, visibleBox(fresh), instant); }

  function collect(name, i) {
    if (!st.collected.includes(name)) { st.collected.push(name); localStorage.setItem(LS, JSON.stringify(st.collected)); }
    const pop = V.el("div", "blk neon factorPop", `<small>Hit-Faktor gesammelt</small>${V.esc(name)}`);
    pop.style.top = (7 + i * 13) + "%";
    $("#hud").appendChild(pop);
    requestAnimationFrame(() => { pop.classList.add("on", "flicker"); });
    setTimeout(() => { pop.classList.remove("on"); hud(); setTimeout(() => pop.remove(), 600); }, 2600);
  }

  /* ---------- Navigation ---------- */
  // abgeschaltete Aufgaben (content.js → tasks.<flag>.enabled = false) entfallen ohne Lücke
  const flagOn = x => !x.flag || !C.tasks || !C.tasks[x.flag] || C.tasks[x.flag].enabled !== false;
  const usable = (r, s) => { const x = C.rooms[r].steps[s]; return x && (!x.optional || st.extras) && flagOn(x); };
  function next() {
    if (st.busy) return; startTimer(); // während einer Fahrt/eines Clips: Eingabe verwerfen (nichts wird nachgeholt)
    if (mediaHold()) return;             // Ausschnitt lädt/läuft: nicht weiterschalten, nichts überspringen
    let s = st.s + 1; while (s < C.rooms[st.r].steps.length && !usable(st.r, s)) s++;
    if (s < C.rooms[st.r].steps.length) { st.s = s; apply(true); }
    else if (st.r < C.rooms.length - 1) go(st.r + 1, 0, true);
  }
  /* Rollladen (Material „shutter“, Stopp 2): herunter, sobald der Stopp angekommen ist; hoch vor dem Verlassen rückwärts */
  const SHUT_MS = 900;
  function shutters(down) { // „settled“ (volle Graffiti-Filter) erst, wenn der Rollladen steht – während der Fahrt gilt die leichte Fassung (Ruckelfrei, auch auf dem iPad)
    scene && scene.querySelectorAll(".surf.mat-shutter").forEach(e => { e.classList.toggle("down", down); e.classList.remove("settled"); clearTimeout(e._settle); if (down) e._settle = setTimeout(() => e.classList.add("settled"), 1050); });
  }
  function prev() {
    if (st.busy) return;
    if (st.s === 0 && st.r > 0 && scene && scene.querySelector(".surf.mat-shutter.down")) { // erst hochfahren, dann zurück
      st.busy = true; st.busySince = performance.now(); shutters(false);
      setTimeout(() => { st.busy = false; prev2(); }, SHUT_MS);
      return;
    }
    prev2();
  }
  function prev2() {
    let s = st.s - 1; while (s >= 0 && !usable(st.r, s)) s--;
    if (s >= 0) { st.s = s; apply(false); }
    else if (st.r > 0) go(st.r - 1, C.rooms[st.r - 1].steps.length - 1, false);
  }
  function go(r, s = 0, forward = r > st.r) {
    r = Math.max(0, Math.min(C.rooms.length - 1, r));
    if (mapOn()) toggleMap();
    if (st.busy) return;
    st.busy = true; st.busySince = performance.now(); stopMedia();
    const from = st.r;
    st.r = r; st.s = Math.min(s, C.rooms[r].steps.length - 1);
    while (st.s > 0 && !usable(r, st.s)) st.s--;
    build(); apply(forward && s === 0, false);
    const bb = visibleBox();
    const arrive = () => {
      st.busy = false; setPlaced(true); shutters(true);
    };
    W.travel(from, r, bb, arrive); // Übergangsvideo tr_AA_BB.mp4 bzw. Kamerafahrt-Ersatz
  }
  /* ---------- HUD ---------- */
  function hud() {
    const room = C.rooms[st.r];
    $("#stations").innerHTML = C.rooms.map((_, i) => `<i class="${i === st.r ? "cur" : i < st.r ? "done" : ""}"></i>`).join("") +
      `<span>${st.r} · ${V.esc(room.title)}</span>`;
    // Faktoren als kleine Punkte unten rechts; Beschriftung nur beim Darüberfahren (volle Liste in der Referentenansicht)
    $("#collected").innerHTML = C.factors.map(f => `<b class="${st.collected.includes(f) ? "lit" : ""}" data-label="${V.esc(f)}"></b>`).join("");
    $("#stage").dataset.room = st.r;
    $("#draft").hidden = !C.meta.draft;
    $("#pdfs").hidden = !(st.r === 0 && st.s === 0); // kleine PDF-Links nur auf dem Startbild
  }
  let toastT;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), 1800); sync(); }

  /* ---------- Timer ---------- */
  function startTimer() { if (!st.t0) { st.t0 = Date.now(); atmo.play().catch(() => {}); } }
  setInterval(() => { if (st.t0) { const e = (Date.now() - st.t0) / 1000; $("#timer").textContent = String(Math.floor(e / 60)).padStart(2, "0") + ":" + String(Math.floor(e % 60)).padStart(2, "0"); } }, 500);

  /* ---------- Stadtplan (G) ---------- */
  /* Stadtplan (G): Übersicht aller Stopps, Klick springt hin */
  const mapO = $("#mapOverlay");
  const mapOn = () => !mapO.hidden;
  function toggleMap() {
    if (mapOn()) { mapO.hidden = true; return; }
    mapO.innerHTML = "<h2>Stadtplan der Gasse</h2>"; mapO.appendChild(V.map(st.r, i => { mapO.hidden = true; go(i, 0); })); mapO.hidden = false;
  }

  /* ---------- Eingabe-Tor: EIN Tastendruck/Klick = GENAU EIN Schritt ----------
     gedrückt gehaltene Taste (Wiederholung) zählt nicht, 400 ms Entprellung, während einer Fahrt/eines Clips wird nichts
     angenommen und nichts nachgeholt; hängt eine Fahrt länger als 6 s, wird sie freigegeben. */
  let lastInput = -1e9;
  function gate(e) {
    if (e && e.repeat) return false;
    const now = performance.now();
    if (st.busy && now - (st.busySince || 0) > 6000) st.busy = false; // Notbremse
    if (st.busy || now - lastInput < 400) return false;
    lastInput = now; return true;
  }
  /* ---------- Tastatur ---------- */
  addEventListener("keydown", e => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const k = e.key;
    if (["ArrowRight", "ArrowDown", "PageDown", " "].includes(k)) { e.preventDefault(); if (gate(e)) next(); }
    else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].includes(k)) { e.preventDefault(); if (gate(e)) prev(); }
    else if (/^[0-9]$/.test(k)) { if (gate(e)) go(+k, 0); }
    else if (k === "Enter") { const p = C.rooms[st.r].steps[st.s].play; if (p) play(p); }
    else if (k === "Escape") { if (mapOn()) toggleMap(); }
    else if (k === "Home") { st.collected = []; localStorage.removeItem(LS); st.t0 = null; $("#timer").textContent = "00:00"; go(0, 0); }
    else switch (k.toLowerCase()) {
      case "b": $("#black").hidden = !$("#black").hidden; if (!$("#black").hidden) stopMedia(); sync(); break;
      case "t": $("#timer").hidden = !$("#timer").hidden; break;
      case "m": setMuted(!st.muted); break;
      case "s": if (playing) { stopMedia(true); toast("Ausschnitt angehalten – nächste Taste: weiter"); } break;
      case "e": { const l = Rain.cycle(); W.setSimple(l === 0); toast(["Notfall-Modus: einfache Überblendungen, keine Videos, kein Regen", "Effekte leicht: weniger Regen", "Effekte voll"][l]); break; }
      case "r": { const l = Rain.toggleLight(); W.setSimple(false); toast(l === 1 ? "Regen leicht" : "Regen voll"); sync(); break; }
      case "g": toggleMap(); break;
      case "p": openPresenter(); break;
      case "x": st.extras = !st.extras; localStorage.setItem("beatit-extras", st.extras ? "1" : "0"); toast("Zusatzschritte (z. B. „Eat It“): " + (st.extras ? "an" : "aus")); break;
      case "f": document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); break;
    }
  });
  stage.addEventListener("click", () => startTimer());
  /* ---------- Touch (iPad): Tippen rechts = Weiter, linkes Drittel = Zurück, Wischen nach links/rechts ----------
     Gilt für Finger und Stift (nicht Maus). Antworten, Knöpfe und Medien behalten ihren eigenen Tipp. Erste Berührung schaltet Ton frei. */
  let pd = null, unlocked = false;
  function unlockAudio() {
    if (unlocked) return; unlocked = true; startTimer();
    Object.values(media).forEach(x => { if (x.el && x.el.play && !x.root.classList.contains("missing")) { const pr = x.el.play(); pr && pr.then(() => x.el.pause()).catch(() => {}); } });
  }
  stage.addEventListener("pointerdown", e => { unlockAudio(); if (e.pointerType !== "mouse") pd = { x: e.clientX, y: e.clientY, t: e.target }; });
  stage.addEventListener("pointerup", e => {
    const d = pd; pd = null; if (!d || e.pointerType === "mouse") return;
    if (d.t.closest && d.t.closest("li, button, a, input, .slot, #mapOverlay")) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 1.5 * Math.abs(dy)) { if (gate()) (dx < 0 ? next : prev)(); return; }       // Wischen
    if (Math.abs(dx) < 20 && Math.abs(dy) < 20 && gate()) (e.clientX < innerWidth / 3 ? prev : next)();               // Tippen
  });
  stage.addEventListener("pointercancel", () => { pd = null; });
  Rain.onAutoDowngrade(() => { toast("Ruckeln erkannt: Regen leicht (R = wieder voll)"); sync(); }); // Clips laufen weiter

  /* ---------- Referentenansicht (P): BroadcastChannel + postMessage als Reserve ---------- */
  let bc = null, pres = null, seen = new Set();
  try { bc = new BroadcastChannel("beatit"); bc.onmessage = e => onMsg(e.data); } catch (e) {}
  addEventListener("message", e => onMsg(e.data));
  function send(msg) {
    msg.id = Math.random().toString(36).slice(2);
    try { bc && bc.postMessage(msg); } catch (e) {}
    try { pres && !pres.closed && pres.postMessage(msg, "*"); } catch (e) {}
  }
  function sync() { send({ type: "state", r: st.r, s: st.s, t0: st.t0, black: !$("#black").hidden, muted: st.muted, rain: Rain.level, extras: st.extras, collected: st.collected, missing: [...missing], issues: issues.slice(-4),
    players: Object.entries(media).map(([id, x]) => ({ id, mode: x.mode, status: x.status, why: x.why, yt: x.def.yt, src: x.def.src.replace("../", "") })) }); }
  const issues = []; // Clip-Probleme der Film-Engine (nur Referentenansicht)
  addEventListener("beatit-issue", e => { issues.push(new Date().toLocaleTimeString().slice(0, 8) + " " + e.detail); sync(); });
  function onMsg(m) {
    if (!m || !m.id || seen.has(m.id) || m.type !== "cmd") return; seen.add(m.id);
    ({ next: () => gate() && next(), prev: () => gate() && prev(), hello: sync, black: () => { $("#black").hidden = !$("#black").hidden; sync(); },
       goto: () => gate() && go(m.r, m.s || 0), replay: () => { const p = C.rooms[st.r].steps[st.s].play; if (p) play(p); },
       resetTimer: () => { st.t0 = Date.now(); sync(); } }[m.cmd] || (() => {}))();
  }
  function openPresenter() { pres = window.open("presenter.html", "beatit-presenter", "width=1280,height=800"); setTimeout(sync, 800); }

  /* ---------- Start: Position aus der Adresszeile (#raum-schritt) ---------- */
  const h = /^#(\d+)-(\d+)$/.exec(location.hash);
  if (h) { st.r = Math.min(+h[1], C.rooms.length - 1); st.s = Math.min(+h[2], C.rooms[st.r].steps.length - 1); }
  build(); apply(false, "instant"); st.busy = false; setPlaced(true); setTimeout(() => shutters(true), 300);
  if (Rain.level === 0) W.setSimple(true);
  window.BeatIt = { go, next, prev, state: st, media: () => media, content: C }; // für QA-Tests (Agent 7)
})();
