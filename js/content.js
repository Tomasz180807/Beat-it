/* =========================================================================
   INHALT DER PRÄSENTATION  ·  Quelle: script/script.md (Agent 4, 29.11.2026)
   -------------------------------------------------------------------------
   Aufbau einer Raum-Definition:
     steps  : ein Eintrag pro Tastendruck. id = Nummer im Skript (z. B. "3.4"),
              label = Kurztitel, note = Sprechernotiz (Stichpunkte),
              play = Medien-ID, die bei diesem Schritt startet,
              optional = true → nicht im Zeitplan (z. B. „Eat It“), wird beim Blättern
              übersprungen, solange die Zusatzschritte aus sind (Taste X schaltet um).
              ✂ im label = Streichkandidat laut Skript; zum Streichen optional: true setzen.
     blocks : was auf der Bühne steht. at = ab welchem Schritt-Index (0 = sofort),
              until = bis zu welchem Schritt-Index, box = [x, y, Breite, Höhe] in %.
   Dramaturgie-Regel: Der Auftrag (type "task") steht IMMER mindestens einen
   Schritt VOR dem Schritt mit "play".
   Text in [ECKIGEN KLAMMERN] wird auf der Bühne gelb markiert = noch offen.
   OFFEN: [PERSÖNLICHER SATZ] in Raum 1, [ZAHL] „Beat it“ in Raum 3, eigene These Raum 5.
   ========================================================================= */

window.BEATIT = {
  meta: {
    title: "Beat It · Hitanalyse",
    leitfrage: "Was hat genau „Beat It“ zu einem Hit gemacht?",
    draft: false // true zeigt oben links „Entwurf · Platzhaltertexte“
  },

  /* Medien: Dateinamen fix laut BLUEPRINT Abschnitt 5, Zeitmarken laut Skript.
     start/end = Sekunden in der DATEI (data-start / data-end).
     yt       = YouTube-Ersatz, wenn die Datei in media/ fehlt (lokale Datei hat Vorrang): Video-ID, start/end in ganzen
                Sekunden im YouTube-Video, songAt wie unten (offizielles Audio kOn-HdEg6AQ = Albumzeit → songAt 0).
                Quelle: research/youtube-plan.md, Abschnitt 3.2 (Audio), 3.1 (v03), 3.3 (v02).
     songAt   = an welcher Stelle im Song (Albumversion 4:18) die Datei bei 0 s beginnt.
                Geschnittener Ausschnitt (Standard): songAt = Startzeit im Song, start = 0, end = null.
                Ganze Songdatei: songAt = 0, start/end = Zeit im Song in Sekunden. */
  /* Abschaltbare Aufgaben (Standard AN). false = Schritte entfallen ohne Lücke im Ablauf (Bild + Referentenansicht). */
  tasks: { snareClap: { enabled: true }, interjections: { enabled: true } },
  media: {
    a01: { src: "media/a01_intro.mp3", kind: "audio", start: 0, end: null, songAt: 0, yt: { id: "kOn-HdEg6AQ", start: 0, end: 8, songAt: 0 }, credit: "Michael Jackson: Beat It (1983), Albumversion, 0:00-0:08" },
    a02: { src: "media/a02_refrain.mp3", kind: "audio", start: 0, end: null, songAt: 65, yt: { id: "kOn-HdEg6AQ", start: 65, end: 87, songAt: 0 }, credit: "Beat It, Albumversion, 1:05-1:27" },
    a03: { src: "media/a03_groove.mp3", kind: "audio", start: 0, end: null, songAt: 38, yt: { id: "kOn-HdEg6AQ", start: 38, end: 48, songAt: 0 }, credit: "Beat It, Albumversion, 0:38-0:48" },
    a04: { src: "media/a04_vocals.mp3", kind: "audio", start: 0, end: null, songAt: 86, yt: { id: "kOn-HdEg6AQ", start: 86, end: 101, songAt: 0 }, credit: "Beat It, Albumversion, 1:26-1:41" },
    v01: { src: "media/v01_solo.mp4", kind: "video", start: 0, end: null, songAt: 163, yt: { id: "kOn-HdEg6AQ", start: 163, end: 185, songAt: 0 }, credit: "Beat It, Albumversion (Studio), 2:43-3:05" },
        // v02: Ausschnitt aus dem OFFIZIELLEN Musikvideo (statt Konzert), 3:42–4:02 – per Standbild geprüft (design/screens/korrektur-6/v02_stills2.png):
    //      Jackson in roter Lederjacke geht zwischen die Gruppen, danach Tanz; anders als der Billboard-Ausschnitt v03 (4:26–4:56)
    v02: { src: "media/v02_video.mp4", kind: "video", start: 0, end: null, yt: { id: "oRdxUFDoQe0", start: 222, end: 242, fit: 4 / 3 }, credit: "Michael Jackson – Beat It (Official Video), michaeljacksonVEVO / Sony Music · Ausschnitt 3:42–4:02" },
    // v03 füllt die ganze Billboard-Fläche „v03“ (app/js/surfaces.js, Stopp 7) – YouTube-Player (oder die lokale Datei, wenn vorhanden)
    v03: { src: "media/v03_video_dance.mp4", kind: "video", surface: { stop: 7, name: "v03", fit: "cover" }, start: 0, end: null, yt: { id: "oRdxUFDoQe0", start: 256, end: 285, fit: 4 / 3 /* Bild im Video ist 4:3 → füllend */ }, /* 4:16–4:45: Tanzszene bis zur gemeinsamen Gruppentotale; endet vor den YouTube-Endkarten (erste Karte bei ca. 4:46,5) – per Standbild geprüft, design/screens/korrektur-7/ */ credit: "Michael Jackson – Beat It (Official Video), michaeljacksonVEVO / Sony Music · Ausschnitt 4:16–4:45" },
    img_poster: { src: "media/img_poster.jpg", kind: "image", credit: "[QUELLE EINTRAGEN]" },
    img_mirror: { src: "media/img_mirror.jpg", kind: "image", credit: "Musikvideo „Beat It“, 1983, Regie: Bob Giraldi" },
    img_billboard: { src: "media/img_billboard.jpg", kind: "image", credit: "Musikvideo „Beat It“, 1983, Regie: Bob Giraldi" },
    atmo: { src: "media/atmo.mp3", kind: "audio", credit: "Atmo Regen (optional)" }
  },

  /* Film: Stopp-Bilder app/img/stop_00.png … stop_09.png, Übergänge app/motion/tr_00_01.mp4 … tr_08_09.mp4
     (Dateinamen fest, siehe app/js/film.js). Flächen für Inhalte im Bild: app/js/surfaces.js bzw. Taste K. */

  /* Film-Übergänge (ms). Ruhebild jedes Stopps = letzter Frame des Clips davor (app/img/rest_NN.jpg) → Clipende ohne Sprung.
     Am Clipstart verdeckt eine Überblendung (startFade) den kleinen Versatz zwischen Ruhebild und erstem Clip-Frame. */
  film: { startFade: 350, endFade: 120, backFade: 400, maxZoom: 1.75, clipEndFade: {} },

  /* Fernseher im Pub, nur falls in surfaces.js keine tv-Fläche für Stopp 4 steht (in % der Bühne) */
  tvRect: [46, 14, 50, 60],

  factors: [
    "Richtiger Moment", "Wiedererkennbarkeit", "Mitsingbarkeit", "Wiederholung",
    "Crossover", "Image des Videos", "Balance aus Vertrautem und Neuem", "Starkes Image",
    "Video & Medienpräsenz"
  ],

  /* Form-Zeitstrahl (Sekunden, Albumversion 4:18) laut Skript 3.3 · ⚠️ gegenhören */
  song: { length: 258, bpm: 139 },
  form: [
    { label: "Intro", from: 0, to: 38, kind: "intro" },
    { label: "Str.", from: 38, to: 52, kind: "verse" },
    { label: "Pre", from: 52, to: 65, kind: "pre" },
    { label: "Ref.", from: 65, to: 79, kind: "chorus" },
    { label: "", from: 79, to: 87, kind: "chorus" },          // Tag
    { label: "Str.", from: 87, to: 100, kind: "verse" },
    { label: "Pre", from: 100, to: 114, kind: "pre" },
    { label: "Refrain", from: 114, to: 141, kind: "chorus" },
    { label: "Rufe", from: 141, to: 165, kind: "bridge" },
    { label: "Solo", from: 165, to: 197, kind: "solo" },
    { label: "Schlussrefrains", from: 197, to: 253, kind: "chorus" },
    { label: "", from: 253, to: 258, kind: "outro" }
  ],

  /* Klatsch-Zählhilfe (3.10): Taktschläge laufen mit, während a03 spielt.
     beatOffset = Sekunden bis zum ersten „1“ in der Datei (nach Gehör einstellen). */
  groove: { media: "a03", beatOffset: 0 },

  /* Ambitus laut Skript 3.13 (offizielle Notenausgabe, klingend) */
  ambitus: { low: "Bb3", high: "Db5", range: "C3-C6" },

  /* Hit-Faktoren-Radar · EIGENE EINSCHÄTZUNG VON TOMASZ (Vorschlag aus dem Skript, 5.6) */
  radar: {
    title: "Meine Einschätzung (1-5)",
    axes: ["Sprache", "Emotionen", "Zeitgeist", "Signature", "Reim", "Akkorde", "Aufbau", "Instrumente",
           "Stimme", "Wiedererkennung", "Image", "Live", "Refrain", "Marketing", "Melodie"],
    values: [4, 4, 5, 5, 2, 4, 4, 5, 4, 5, 5, 3, 5, 5, 4]
  },

  /* Raum 9: Bildschirmtext laut Skript 9.1 (vollständige Liste im Anhang / script.md) */
  sources: [
    "Billboard", "Official Charts", "grammy.com", "Reagan Library", "Giraldi/DGA",
    "Guitar World", "AP", "Studien 2015-2017", "Prompt-Log + Faktencheck im Anhang"
  ],

  rooms: [
    /* ================= Raum 0 · Gasse ================= */
    {
      id: "gasse", title: "Die Gasse", place: "Titel & Hook", bg: "gasse", budget: 60, fixed: true,
      figure: { x: 80, side: "right", size: "l" },
      steps: [
        { id: "0.0", label: "Startbild", note: `• Leere Gasse, Regen (Bild vor dem ersten Tastendruck)\n• Ruhe herstellen, dann weiter` },
        { id: "0.1", label: "Hook – Auftrag", note: `ANSAGE: Hört genau hin: Woran erkennt ihr nach wenigen Sekunden, welcher Song das ist?\n• Kurz Blickkontakt, nichts weiter erklären\n• „Gleich nur acht Sekunden – Hand hoch, sobald ihr es wisst“` },
        { id: "0.2", label: "Hook – Beispiel", play: "a01", note: `▶ a01_intro.mp3 · 0:00-0:08\n• Während des Clips still sein, auf Hände achten` },
        { id: "0.3", label: "Hook – Antwort", note: `ERWARTET: „Beat It“ / Michael Jackson; „dieser Gong-Klang“; „die Gitarre“\n• 2-3 Meldungen sammeln, bestätigen: „Genau, der Klang ganz am Anfang“` },
        { id: "0.4", label: "Hook – Auflösung", note: `AUFLÖSUNG: Erkennungsmerkmal ist schon der allererste Klang.\n• Gong = Werksklang des Synclavier, gespielt von Tom Bahler\n• Tonfolge fast wie auf einer Hersteller-Demoplatte von 1981\n• Pointe: ausgerechnet ein Fertigklang wird zum Erkennungszeichen\nBEGRIFF Synclavier = ein sehr teurer Digital-Synthesizer der frühen 1980er.\nBEGRIFF Preset = ein fertiger Werksklang, den man per Knopfdruck aufruft.\nBEGRIFF Signature = ein unverwechselbares Erkennungsmerkmal eines Songs.` },
        // Stationen-Übersicht (früher 0.6 „Stadtplan der Gasse“) entfernt; ihre Überleitung steht jetzt bei der Leitfrage
        { id: "0.5", label: "Leitfrage", note: `• Leitfrage langsam vorlesen (einziger Satz zum Vorlesen)\n• „Am Ende habt ihr eine Antwort in drei Sätzen“\n• In jedem Raum sammeln wir einen Hit-Faktor → leuchtet am Ende im Schaufenster\n➜ ÜBERLEITUNG: Erste Station: die Plakatwand – warum habe ich ausgerechnet diesen Song gewählt?` }
      ],
      blocks: [
        { type: "task", at: 1, until: 2, box: [5, 40, 44, 26], text: "Hört genau hin: Woran erkennt ihr nach wenigen Sekunden, welcher Song das ist?" },
        { type: "media", at: 2, until: 2, media: "a01", frame: "audio", box: [5, 69, 44, 9] },
        { type: "line", at: 3, until: 3, box: [5, 44, 44, 14], text: "Woran habt ihr es erkannt?" },
        { type: "neon", at: 4, until: 5, text: "BEAT IT", box: [50, 10, 44, 26], size: 220 },
        { type: "title", at: 4, until: 5, box: [5, 10, 44, 56], text: "Michael Jackson", sub: "1983 · Der Gong: ein fertiger Werksklang des Synclavier" },
        { type: "leitfrage", at: 5, until: 5, box: [4, 78, 70, 17] }
      ]
    },

    /* ================= Raum 1 · Plakatwand ================= */
    {
      id: "plakat", title: "Die Plakatwand", place: "Warum dieser Song?", bg: "gasse", tint: "brick", budget: 60, fixed: true, rainGround: false,
      figure: { x: 9, side: "left", size: "m" },
      steps: [
        { id: "1.1", label: "Plakat: Erfolg in Zahlen", note: `HINWEIS: Thriller-Zahlen mündlich nennen, nicht auf der Folie – sie stehen nicht mehr auf dem Plakat.
• Thriller 1982, laut Guinness meistverkauftes Album der Welt\n• USA: 34-fach Platin – dort nur ein Best-of der Eagles knapp davor\n• → bewusst genau gesagt, „aller Zeiten“ stimmt nur weltweit laut Guinness\n• „Beat It“ 1984 als Record of the Year ausgezeichnet (Details im Kiosk)\nBEGRIFF Platin = Auszeichnung für eine bestimmte Zahl verkaufter Einheiten; „34-fach“ = 34-mal diese Menge.` },
        { id: "1.2", label: "Warum gerade dieser Song?", note: `• Bis heute weltbekannt\n• Genre-Grenzgänger: Popstar + Hardrock-Gitarre\n• Musik, Video, Image, Vermarktung → jedes Kriterium aus dem Unterricht an einem Beispiel` },
        { id: "1.3", label: "Persönlicher Satz", note: `• [PERSÖNLICHER SATZ – formuliert Tomasz mit dem Lern-Coach]\n• Zeitansatz: ca. 15-20 gesprochene Wörter (≈ 8 s)\n➜ ÜBERLEITUNG: Um zu verstehen, warum der Song 1983 so eingeschlagen hat, gehen wir zurück in diese Zeit – zum Zeitungskiosk.` }
      ],
      blocks: [
        /* Plakat im verglasten Rahmen (Fläche „poster“): Cover, Überschrift und 1.1 aufgedruckt */
        { type: "media", at: 0, media: "img_poster", frame: "poster", surface: "poster", box: [3, 26, 34, 68] },
        { type: "print", variant: "poster-title", surface: "poster", at: 0, box: [40, 24, 56, 20], text: "Warum dieser Song?" },
        /* Backsteinwand rechts (Fläche „wall“): angeheftetes Blatt, Zettel mit dem persönlichen Satz */
        { type: "print", variant: "poster-text", surface: "poster", at: 1, box: [40, 47, 57, 51], text: "Pop trifft Rock: sofort wiedererkennbar (Gong + Riff)\nerreicht Pop- und Rockpublikum" },
        { type: "print", variant: "note", surface: "poster", at: 2, box: [74, 74, 24, 23], rot: -3, text: "[PERSÖNLICHER SATZ – formuliert Tomasz mit dem Lern-Coach]" }
      ]
    },

    /* ================= Raum 2 · Kiosk ================= */
    {
      id: "kiosk", title: "Der Zeitungskiosk", place: "Kontext & Zeitgeist 1982/83", bg: "gasse", tint: "kiosk", budget: 120, fixed: true, rainSoft: true,
      figure: { x: 88, side: "right", size: "m" },
      steps: [
        { id: "2.1", label: "Zeitleiste: Veröffentlichung", note: `DIE DATEN AUF DER JALOUSIE – was sie bedeuten:
• 30.11.1982 · Album Thriller = an diesem Tag erschien das Album, auf dem „Beat It“ steht (Q 27, 28)
• Februar 1983 · „Beat It“ als dritte Single = der Song wird einzeln für Radio und Charts herausgebracht, nach „The Girl Is Mine“ und „Billie Jean“ – kein Tagesdatum nennen (Q 21, 22)
• Ende Februar · US-Charts = Einstieg in die Billboard Hot 100, also nur wenige Wochen nach der Veröffentlichung (Q 6)
WARUM IST TIMING EIN HIT-FAKTOR?
• „Beat It“ erschien, als „Billie Jean“ noch in den Charts war (Q 21, 22); beide wurden Nummer 1 (Q 21, 23)
• Deutung: Die Aufmerksamkeit für Jackson war schon da – die neue Single kam genau auf diese Welle, statt bei null anzufangen
• Deutung: Mit jeder neuen Single bleibt das Album weiter im Gespräch
BEGRIFF Single = ein einzeln veröffentlichter Song, der Radio und Charts erobern soll.` },
        { id: "2.2", label: "Zeitleiste: Charts", note: `• Ab 30. April 1983 drei Wochen Platz 1 der Billboard Hot 100\n• Großbritannien Platz 3 (12 Wochen in den Charts 1983), Deutschland Platz 2\n• Platz 1 u. a. in den Niederlanden und Spanien\n• Besonders: Platz 14 der Billboard-Rockcharts → Popsong eines Schwarzen R&B-Stars in den Rockcharts\n• Deutung: Der Song erreichte nicht nur Pop-, sondern auch Rockhörer\nBEGRIFF Billboard Hot 100 = die wichtigste Single-Hitparade der USA.\n✚ Backup: „Platz 1 der R&B-Charts“ NICHT sagen (nur Wikipedia)` },
        { id: "2.3", label: "Zeitgeist: MTV", note: `• MTV in den ersten Jahren: kaum Schwarze Künstler\n• Laut CBS-Chef Walter Yetnikoff: er musste MTV unter Druck setzen, damit „Billie Jean“ lief – MTV bestreitet das\n• März 1983 „Billie Jean“ auf MTV, Ende März das „Beat It“-Video\n• Deutung von Fachleuten (USC-Projekt, Stereogum): „Billie Jean“ öffnete die Tür, „Beat It“ festigte den Durchbruch\nBEGRIFF MTV = Fernsehsender für Musikvideos – damals neu.` },
        { id: "2.4", label: "Zeitleiste: Grammys", note: `• 26. Grammy Awards, 28. Februar 1984\n• Record of the Year (Produzenten Michael Jackson und Quincy Jones)\n• Best Rock Vocal Performance, Male → ein Rock-Preis für einen Popstar\n• Jackson an dem Abend 8 Grammys = Rekord\n• außerdem nominiert als Song of the Year\nBEGRIFF Record of the Year = Grammy für die beste Aufnahme eines Songs (geht an Künstler und Produzenten).` },
        { id: "2.5", label: "Zwischenfazit Kiosk", note: `HIT-FAKTOR: Richtiger Moment\n• Neues Medium MTV + Jackson schon Star durch „Billie Jean“ + Song für Pop und Rock\n• Sprache: Englisch = weltweite Popsprache, Titel aus zwei einfachen Wörtern (eigene Deutung)\n• Neonschild leuchtet im Schaufenster auf\n➜ ÜBERLEITUNG: Der richtige Moment allein macht aber noch keinen Hit. Also: hinter die Stahltür, ins Tonstudio – was steckt in der Musik?` }
      ],
      blocks: [
        /* Je Fenster ein Rollladen, ein Zeitabschnitt pro Rollladen (Datum · Ereignis wie im Zeitstrahl); Text ist Teil des Rollladens.
           „​“ = unsichtbare Trennstelle, damit lange Daten im schmalen Fenster umbrechen dürfen. */
        { type: "panel", at: 0, surface: "kioskL", cls: "events", bullets: true, box: [0, 0, 100, 100], items: [
          { at: 0, text: "30.11.​1982 · Album Thriller" }
        ] },
        { type: "panel", at: 0, surface: "kioskC", cls: "events", bullets: true, box: [0, 0, 100, 100], items: [
          { at: 0, text: "Februar 1983 · „Beat It“ als dritte Single" },
          { at: 0, text: "Ende Februar · US-Charts" },
          { at: 1, text: "ab 30.04.1983 · USA Platz 1" }
        ] },
        { type: "panel", at: 3, surface: "kioskR", cls: "events", bullets: true, box: [0, 0, 100, 100], items: [
          { at: 3, text: "28.02.​1984 · Grammys" }
        ] },
        { type: "panel", at: 0, surface: "kiosk", noteOnly: true, box: [3, 58, 94, 40], items: [
          { at: 0, until: 0, text: "30.11.1982 Album Thriller · Februar 1983 „Beat It“ als dritte Single · Ende Februar US-Charts" },
          { at: 1, until: 1, text: "USA: ab 30.04.1983 drei Wochen Platz 1 · UK Platz 3 · Deutschland Platz 2 · Billboard-Rockcharts Platz 14" },
          { at: 2, until: 2, text: "MTV: neuer Musikvideo-Sender, spielte anfangs kaum Schwarze Künstler · März 1983: „Billie Jean“ · Ende März: „Beat It“" },
          { at: 3, until: 3, text: "28.02.1984 · Grammys: Record of the Year + Best Rock Vocal Performance, Male · Jackson: acht Grammys an einem Abend" },
          { at: 4, text: "Hit-Faktor gesammelt: RICHTIGER MOMENT", cls: "factor" }
        ] },
        { type: "factor", at: 4, name: "Richtiger Moment" }
      ]
    },

    /* ================= Raum 3 · Tonstudio ================= */
    {
      id: "studio", indoor: true, title: "Im Tonstudio", place: "Musikalische Analyse", bg: "studio", budget: 240,
      figure: { x: 92, side: "right", size: "s", until: 1 },
      steps: [
        { id: "3.1", label: "Mischpult: Wer hat das gemacht?", note: `• Jackson schrieb den Song allein\n• Quincy Jones wollte einen Rocksong fürs Album\n• Jacksons Ziel: ein Rocksong, den er selbst kaufen würde\n• produziert von Jones und Jackson\n(Glossar bei Nachfrage) Produzent = die Person, die die Aufnahme künstlerisch leitet.` },
        { id: "3.2", label: "Werkdaten", note: `• Aufnahme klingt in es-Moll; offizielle Notenausgabe notiert e-Moll → beides nennen\n• Moll = ernst, angespannt → passt zum Thema Bedrohung (Deutung)\n• Tempo rund 139 BPM = schnell, treibend\n• Albumversion 4:18\nBEGRIFF Tonart = Heimatton und Tonleiter, auf denen ein Song aufbaut.\nBEGRIFF BPM = Schläge pro Minute, also wie schnell ein Song ist.\n(Glossar bei Nachfrage) 4/4-Takt = man zählt die Musik in Gruppen von vier gleich langen Schlägen: 1-2-3-4.` },
        { id: "3.3", label: "Form-Zeitstrahl", note: `• Dreimal dasselbe Paket: Strophe → Pre-Chorus → Refrain\n• dann Überraschung: Solo; danach nur noch Refrain\n• Auf dem Zeitstrahl sieht man: Refrain-Farbe nimmt viel Platz ein\n(Glossar) Strophe = erzählender Teil, Text wechselt jedes Mal.\n(Glossar) Pre-Chorus = kurzer Steigerungsteil direkt vor dem Refrain.\n(Glossar) Refrain = wiederkehrender Hauptteil mit gleichem Text.` },
        { id: "3.4", label: "🎯 Zähl-Auftrag – Auftrag", note: `ANSAGE: Zählt mit, wie oft ihr „Beat it“ hört – an den Fingern, ganz leise.\n• „Jede Stimme zählt“ (Tipp, ohne die Lösung zu verraten)` },
        { id: "3.5", label: "Zähl-Auftrag – Beispiel", play: "a02", note: `▶ a02_refrain.mp3 · 1:05-1:27 (ca. 21 s), Abspielkopf läuft mit\n• Selbst sichtbar mitzählen (Finger) → Vorbild` },
        { id: "3.6", label: "Zähl-Auftrag – Antwort", note: `ERWARTET: unterschiedliche Zahlen – kleinere (nur Hauptstimme) und größere (mit Echo)\n• 3 Zahlen abfragen, kleinste und größte nennen lassen` },
        { id: "3.7", label: "Zähl-Auftrag – Auflösung", note: `⚠️ AUFLÖSUNG: [ZAHL – Tomasz zählt vor dem Vortrag selbst]; wer weniger hat, hat nur die Hauptstimme gezählt, beide Zählungen sind erklärbar.\n• Hauptstimme ruft, Echo antwortet = Call & Response\n• Titel = Refrain = Hook → man kann ihn nach einmal Hören mitsingen\n• Hinweis auf Raum 5: Forschung zur Wiederholung kommt noch\nBEGRIFF Hook = die kurze Stelle, die sofort im Ohr hängen bleibt, hier der Ruf „Beat it“.\nBEGRIFF Repetition = Wiederholung desselben Bausteins, damit er sich einprägt.\nBEGRIFF Call & Response = eine Stimme ruft, eine andere antwortet oder wiederholt.` },
        { id: "3.8", label: "Gitarrenkoffer: Riff & Groove", note: `• Laut Gitarrist Steve Lukather stammt die Riff-Idee von Jackson\n• Lukather spielte Riff, Rhythmusgitarren und Bass; Jeff Porcaro Schlagzeug\n• Quincy Jones: erste Gitarrenversion zu hart für Pop- und R&B-Radio → zurückhaltender neu aufgenommen\n• → genau dosierter Rock, nicht zu viel (Brücke zu Raum 5)\n• Riff kommt immer wieder → Signature, man erkennt den Song sofort\nBEGRIFF Riff = kurze, immer wiederkehrende Instrumentalfigur, an der man den Song erkennt.` },
        { id: "3.9", flag: "snareClap", label: "🎯 Klatsch-Auftrag – Auftrag", note: `ANSAGE: Klatscht mit, aber nur auf den Schlägen, wo die Snare kommt – die helle, knallende Trommel.\nBEGRIFF Snare = die helle, knallende Trommel im Schlagzeug.\n• Hinweis: schnell! Wer unsicher ist, wartet zwei Sekunden und steigt ein` },
        { id: "3.10", flag: "snareClap", label: "Klatsch-Auftrag – Beispiel", play: "a03", note: `▶ a03_groove.mp3 · 0:38-0:48 (10 s), Zählhilfe läuft mit\n• selbst deutlich mitklatschen, Klasse mitziehen` },
        { id: "3.11", flag: "snareClap", label: "Klatsch-Auftrag – Antwort", note: `ERWARTET: „auf 2 und 4“ oder „jedes zweite Mal“\n• einmal laut zählen lassen: „1 – 2 – 3 – 4“` },
        { id: "3.12", flag: "snareClap", label: "Klatsch-Auftrag – Auflösung", note: `⚠️ AUFLÖSUNG: Backbeat: Snare auf 2 und 4 (nur so sagen, wenn selbst gehört).\n• Backbeat = typisch Rock → hier klatscht man automatisch mit\n• bei 139 BPM fast jede Sekunde ein Klatscher → Energie\n• Riff + Beat = Groove, der zum Bewegen bringt\nBEGRIFF Backbeat = die Betonung auf dem 2. und 4. Schlag eines Takts, meist durch die Snare.\nBEGRIFF Groove = das Gefühl, dass ein Rhythmus einen zum Mitbewegen bringt.` },
        { id: "3.13", label: "Gesangskabine: Ambitus", note: `• Laut offizieller Notenausgabe (klingend): tiefster Ton B♭3, höchster D♭5\n• Tonumfang (Ambitus): 15 Halbtöne = gut eine Oktave (B♭3 bis D♭5). Normaler Stimmumfang, deshalb mitsingbar. Refrain nur 1 Oktave.\n• mittlere Lage → gut mitsingbar, nicht zu hoch, nicht zu tief (Unterrichtskriterium)\nBEGRIFF Ambitus = Abstand zwischen tiefstem und höchstem Ton einer Melodie.\n(Glossar) Oktave = Abstand zum nächsthöheren Ton mit gleichem Namen (12 Halbtöne).\n(Glossar) kleine Terz = Abstand von drei Halbtönen.\n✚ Backup: Klaviatur ohne hohe Schreie; die gehören nicht zur Melodie` },
        { id: "3.14", flag: "interjections", label: "✂ 🎯 Stimm-Auftrag – Auftrag", note: `✂ Streichkandidat 2\nANSAGE: Achtet nicht auf den Text, sondern auf die kurzen Geräusche zwischen den Zeilen: Was macht Jackson außer Singen?` },
        { id: "3.15", flag: "interjections", label: "✂ Stimm-Auftrag – Beispiel", play: "a04", note: `▶ a04_vocals.mp3 · 1:26-1:41 (ca. 15 s) ⚠️ Stelle selbst gegenhören` },
        { id: "3.16", flag: "interjections", label: "✂ Stimm-Auftrag – Antwort", note: `ERWARTET: Atem- oder Schluckauf-Geräusche, kurze Schreie, „hee-hee“, Kiekser\n• 2 Meldungen, nachmachen lassen ist erlaubt (lockert auf)` },
        { id: "3.17", flag: "interjections", label: "✂ Stimm-Auftrag – Auflösung", note: `⚠️ AUFLÖSUNG: Das, was ihr gehört habt, sind perkussive Laute: Die Stimme spielt mit wie ein zusätzliches Schlagzeug (nur die Laute nennen, die selbst gehört).\n• Formulierung „was ihr gehört habt“ – Hörbefund, kein Quellenfakt\n• Strophe fast gesprochen, viele schnelle Silben → rhythmisch (Hörbefund)\nBEGRIFF perkussiv = schlagzeugartig, kurz und betont statt gesungen.\n(Glossar) Ad-lib = spontan eingeworfener Laut, der nicht zur festen Melodie gehört.` },
        { id: "3.18", label: "Notenständer: Harmonik & Instrumente", note: `• Laut Harmonie-Analysen (Hooktheory): Strophe und Refrain mit zwei Akkorden\n• am Klavier kurz vorspielen: es-Moll – Des-Dur – es-Moll (ca. 5 s, optional)\n• enge Akkordwelt → nach wenigen Sekunden vertraut; Riff und Stimme dürfen dafür markant sein\n• Instrumente: verzerrte E-Gitarren, Synthesizer (Synclavier-Intro), Bass, Schlagzeug\n• Rock-Zutaten + Pop-Produktion = Vorbereitung auf den Pub\nBEGRIFF Akkord = mehrere Töne, die gleichzeitig erklingen.\n(Glossar) Stufe i / VII = i ist der Heimat-Akkord (Tonika), VII liegt einen Ganzton darunter.` },
        { id: "3.19", label: "Textblatt", note: `• Inhalt (umschrieben, KEINE Textzeilen zeigen): jemand wird von einer Gang bedroht, Rat: weggehen statt kämpfen\n• „beat it“ = Slang „hau ab“ – doppeldeutig, weil beat auch „schlagen“ heißt (Deutung)\n• Befehlsformen → klingt wie dringender Rat\n• erst Erzählung über „ihn“, dann direkte Du-Ansprache → Hörer wird selbst zum Bedrohten\n• Alltagssprache, Slang → so reden Jugendliche\n• ⚠️ Reime einfach, mehrere Zeilen auf denselben Klang (eigene Auszählung – vorher im Text prüfen)\n(Glossar) Imperativ = Befehlsform eines Verbs („Lauf!“).\n(Glossar) Haufenreim = mehrere Zeilen hintereinander reimen sich auf denselben Klang.` },
        { id: "3.20", label: "Zwischenfazit Studio", note: `HIT-FAKTOREN: Wiedererkennbarkeit · Mitsingbarkeit · Wiederholung\n• Wiedererkennbar: Gong + Riff in Sekunden\n• Mitsingbar: Refrain in einer Oktave, Hook aus zwei Silben\n• Wiederholung: Titel = Refrain, Riff kehrt ständig wieder\n➜ ÜBERLEITUNG: Eine Stelle im Song fällt völlig aus diesem Muster – kurz vor dem Schluss klopft es. Durch die Seitentür in den Pub, da läuft gerade der Fernseher.` }
      ],
      blocks: [
        /* Großes Studio-Display über dem Pult (Fläche „display“), Meterbrücke als Laufschrift (Fläche „meter“) */
        { type: "panel", at: 0, until: 1, surface: "display", box: [2, 6, 96, 88], title: "Am Mischpult", items: [
          { at: 0, text: "Text und Musik: Michael Jackson · Produktion: Quincy Jones und Michael Jackson · Auftrag: ein Rocksong für Thriller" },
          { at: 1, text: "es-Moll (klingend) · rund 139 Schläge pro Minute · 4/4-Takt · 4:18 Minuten", cls: "def" }
        ] },
        { type: "formline", at: 2, until: 6, surface: "display", box: [0, 0, 66, 80] },
        { type: "line", at: 2, until: 2, surface: "display", box: [68, 0, 32, 100], text: "Intro · Strophe · Pre-Chorus · Refrain · Strophe · Pre-Chorus · Refrain · Rufe · Solo · Schlussrefrains" },
        { type: "task", at: 3, until: 6, surface: "display", box: [68, 0, 32, 58], text: "Zählt mit: Wie oft hört ihr „Beat it“ in diesem Ausschnitt?" },
        { type: "media", at: 4, until: 6, media: "a02", frame: "audio", surface: "display", box: [0, 82, 66, 18] },
        { type: "line", at: 5, until: 5, surface: "display", box: [68, 62, 32, 38], text: "Eure Zahl?" },
        { type: "panel", at: 6, until: 6, surface: "display", box: [68, 62, 32, 38], items: [
          { at: 6, text: "[ZAHL]-mal „Beat it“ in 21 Sekunden · Ruf und Echo · Der Titel ist der Hook" }
        ] },
        { type: "beatgrid", at: 7, until: 11, hiAt: 11, surface: "display", box: [0, 0, 66, 80] },
        { type: "panel", at: 7, until: 7, surface: "display", box: [68, 0, 32, 100], title: "Das Riff: Steve Lukather (Riff, Rhythmusgitarren, Bass)", items: [
          { at: 7, text: "Das Solo kommt später" }
        ] },
        { type: "task", at: 8, until: 11, surface: "display", box: [68, 0, 32, 58], text: "Klatscht mit – aber nur auf den Schlägen, wo die Snare knallt." },
        { type: "media", at: 9, until: 11, media: "a03", frame: "audio", surface: "display", box: [0, 82, 66, 18] },
        { type: "line", at: 10, until: 10, surface: "display", box: [68, 62, 32, 38], text: "Auf welchen Zahlen habt ihr geklatscht?" },
        { type: "line", at: 11, until: 11, surface: "display", box: [68, 62, 32, 38], text: "1 – 2 – 3 – 4 · Snare auf 2 und 4 = Backbeat" },
        { type: "keyboard", at: 12, until: 16, surface: "display", box: [0, 0, 66, 80] },
        { type: "panel", at: 12, until: 12, surface: "display", box: [68, 0, 32, 100], items: [
          { at: 12, text: "Tonumfang (Ambitus): 15 Halbtöne = gut eine Oktave (B♭3 bis D♭5). Normaler Stimmumfang, deshalb mitsingbar. Refrain nur 1 Oktave." }
        ] },
        { type: "task", at: 13, until: 16, surface: "display", box: [68, 0, 32, 58], text: "Achtet auf die kurzen Geräusche zwischen den Zeilen: Was macht Jackson außer Singen?" },
        { type: "media", at: 14, until: 16, media: "a04", frame: "audio", surface: "display", box: [0, 82, 66, 18] },
        { type: "line", at: 15, until: 15, surface: "display", box: [68, 62, 32, 38], text: "Was habt ihr gehört?" },
        { type: "panel", at: 16, until: 16, surface: "display", box: [68, 62, 32, 38], items: [
          { at: 16, text: "Stimme als Rhythmusinstrument · kurze Laute zwischen den Zeilen = stimmliche Signature" }
        ] },
        { type: "panel", at: 17, until: 17, surface: "display", box: [2, 6, 96, 88], title: "Am Notenständer", items: [
          { at: 17, text: "Strophe und Refrain: zwei Akkorde (Stufen i und VII) · E-Gitarren, Synthesizer, Bass, Schlagzeug · Rock-Sound trifft Pop-Produktion" }
        ] },
        { type: "panel", at: 18, until: 18, surface: "display", box: [2, 6, 96, 88], title: "Das Textblatt", items: [
          { at: 18, text: "„Beat it“ = Slang für „Hau ab!“ · Botschaft: Mut heißt, der Gewalt auszuweichen · Imperative · Du-Ansprache · Wiederholung" }
        ] },
        { type: "line", at: 19, surface: "display", box: [2, 20, 96, 60], text: "Hit-Faktoren gesammelt: WIEDERERKENNBARKEIT · MITSINGBARKEIT · WIEDERHOLUNG" },
        { type: "factor", at: 19, name: "Wiedererkennbarkeit" },
        { type: "factor", at: 19, name: "Mitsingbarkeit" },
        { type: "factor", at: 19, name: "Wiederholung" }
      ]
    },

    /* ================= Raum 4 · Pub ================= */
    {
      id: "pub", indoor: true, title: "Der Pub", place: "Gitarrensolo & Musikvideo", bg: "pub", budget: 120,
      figure: { x: 43, side: "left", size: "s" },
      steps: [
        { id: "4.1", label: "🎯 Gitarren-Quiz – Auftrag + Abstimmung", note: `ANSAGE: Wer spielt das SOLO (nicht das Riff) in der Studioaufnahme von 1983? Abstimmung per Hand – jetzt, bevor ihr es hört: A, B oder C?\nERWARTET: Mehrheit B; einige A (Jackson als Hauptperson) oder C\n• Abstimmung VOR dem Ausschnitt, Hände zählen grob („die Mehrheit sagt …“)\n• „Studioaufnahme“ betonen` },
        { id: "4.2", label: "Gitarren-Quiz – Beispiel", play: "v01", note: `▶ v01_solo.mp4 · Studio-Audio mit Standbild, Albumversion 2:43-3:05 (ca. 22 s)\n• still sein; beim Klopfen kurz auf den Fernseher zeigen` },
        { id: "4.3", label: "Gitarren-Quiz – Antwort", note: `ERWARTET: „B – klingt nach Hardrock“\n• eine Begründung aus der Klasse abholen: Woran hört man den Rockgitarristen?` },
        { id: "4.4", label: "Gitarren-Quiz – Auflösung", note: `AUFLÖSUNG: B, Eddie Van Halen. Lukather (C) spielte Riff, Rhythmusgitarren und Bass – nicht das Solo.\n• Van Halen hielt den Anruf von Jones zuerst für einen Scherz\n• spielte unbezahlt, als Gefallen\n• Solo ca. 20 s, zwei improvisierte Versuche, rund eine halbe Stunde\n• Klopfen davor: laut Stereogum und Album-Credits Jackson, der auf einen Schlagzeugkoffer schlägt\n✚ Backup: ließ für das Solo die Passage auf dem Tonband umschneiden → Lukather und Porcaro spielten ihre Spuren neu ein\n✚ Backup: brennender Lautsprecher = berühmte, aber umstrittene Legende\n✚ Backup: Slash bewusst nicht als Option (sein Live-Auftritt ist umstritten)\nBEGRIFF Gitarrensolo = Teil, in dem die Gitarre allein die Hauptrolle spielt, oft virtuos und improvisiert.` },
        { id: "4.5", label: "Crossover", note: `HIT-FAKTOR: Crossover\n• eigene Deutung, kein Messergebnis\n• Rückbezug Kiosk: Rockcharts Platz 14 + Rock-Grammy\n• Fällt der Video-Teil weg: den Hit-Faktor „Image des Videos“ in der Garderobe nennen\nBEGRIFF Crossover = Mischung zweier Stile (hier Pop/R&B und Hardrock), damit beide Publika den Song mögen.` },
        { id: "4.6", label: "✂ 🎯 Video – Auftrag", note: `✂ Streichkandidat 1 (≈ -45 s)\nANSAGE: Jetzt ein Ausschnitt aus dem offiziellen Musikvideo: Achtet auf Kostüm und Bewegung – was davon erkennt man sofort?\n✚ Backup: Live 1984: bei der Victory Tour kam Van Halen im Juli in Texas ohne Probe als Gast auf die Bühne (ein Satz, kein Tagesdatum)` },
        { id: "4.7", label: "✂ Video – Beispiel", play: "v02", note: `▶ v02 · offizielles Musikvideo (YouTube oRdxUFDoQe0) 3:42–4:02 (20 s): Jackson in der roten Lederjacke geht zwischen die Gruppen, dann Tanz\n• Quellenzeile vorlesen: Michael Jackson – Beat It (Official Video), michaeljacksonVEVO / Sony Music` },
        { id: "4.8", label: "✂ Video – Antwort & Auflösung", note: `HIT-FAKTOR: Image des Videos\nERWARTET: rote Lederjacke/Kostüm, Tanzschritte, Pose\nAUFLÖSUNG: Im Video wirkt der Song über das Bild – Kostüm und Tanz sind sofort erkennbar. Das ist Image → Garderobe.\n• Antworten sammeln, nicht kommentieren → „Warum erkennt man das so schnell? Gleich im Spiegel“\n✚ Backup: Super Bowl 1993 – dort sang er „Beat It“ nicht\n➜ ÜBERLEITUNG: Das Video wirkt sofort. Aber warum bleibt so etwas hängen? Schauen wir ins Hinterzimmer: Was sagt die Forschung?` }
      ],
      blocks: [
        { type: "media", at: 1, until: 1, media: "v01", frame: "tv" },
        { type: "media", at: 6, until: 6, media: "v02", frame: "tv" },
        /* Kreidetafel (Fläche „chalk“): Quiz mit anklickbaren Antworten, danach wird die Tafel neu beschrieben */
        { type: "task", at: 0, until: 2, variant: "chalk", surface: "chalk", box: [0, 0, 100, 80], text: "Wer spielt das SOLO (nicht das Riff)?",
          options: ["A) Michael Jackson", "B) Eddie Van Halen", "C) Steve Lukather"], correct: 1, solveAt: 3 },
        { type: "print", variant: "chalk", surface: "chalk", at: 2, until: 2, box: [0, 80, 100, 20], text: "Bleibt ihr bei eurer Antwort?" },
        { type: "print", variant: "chalk", surface: "chalk", at: 3, until: 3, box: [0, 0, 100, 100], title: "B) Eddie Van Halen", text: "unbezahlt, als Gefallen für Quincy Jones · rund 20 Sekunden Solo, aufgenommen in etwa einer halben Stunde" },
        { type: "print", variant: "chalk", surface: "chalk", at: 4, until: 4, box: [0, 0, 100, 100], title: "Crossover", text: "Hardrock-Star auf einem Popsong = Crossover · spricht Rock- und Pop-Publikum zugleich an" },
        { type: "task", at: 5, until: 7, variant: "chalk", surface: "chalk", box: [0, 0, 100, 56], text: "Achtet auf Kostüm und Bewegung: Was davon erkennt man sofort?" },
        { type: "print", variant: "chalk", surface: "chalk", at: 7, box: [0, 58, 100, 42], text: "Image des Videos: Kostüm, Tanz und Bewegung erkennt man auf den ersten Blick" },
        { type: "factor", at: 4, name: "Crossover" },
        { type: "factor", at: 7, name: "Image des Videos" }
      ]
    },

    /* ================= Raum 5 · Hit-Labor ================= */
    {
      id: "labor", indoor: true, title: "Das Hit-Labor", place: "Forschung", bg: "studio", tint: "lab", budget: 150,
      figure: { x: 90, side: "right", size: "s" },
      steps: [
        { id: "5.1", label: "🎯 Schätz-Auftrag", note: `ANSAGE: Schätzt, bevor ich die Forschung zeige: Welcher Faktor war am wichtigsten? Haltet 1 bis 5 Finger hoch.\nERWARTET: gemischt, vermutlich viele 2 (Riff/Sound) und 3 (Video)\n• Verteilung laut sagen: „Viele Zweien, einige Dreien …“ → merken für 5.6` },
        { id: "5.2", label: "Grundsatz", note: `• ehrlich sagen: Studien über viele Songs, nicht über diesen\n• deshalb „passt zu“, nicht „ist bewiesen“` },
        { id: "5.3", label: "Befund 1: Ohrwürmer", note: `STICHPUNKTE zur Studie Jakubowski et al. (2017) (Q 1) – auf der Folie steht nur die Kette:
• rund 3.000 Befragte nannten ihre Ohrwürmer
• 100 oft genannte Ohrwürmer wurden mit 100 ähnlichen Songs ohne Nennungen verglichen
• Ohrwürmer hatten im Schnitt ein schnelleres Tempo
• … eine typische Melodieform
• … und ungewöhnlichere Tonschritte
• dieselben Songs waren auch erfolgreicher in den Charts
• ⚠️ Das ist ein Zusammenhang, kein Beweis für Verursachung: Die Merkmale treten gemeinsam mit Ohrwurm und Chart-Erfolg auf – dass sie ihn auslösen, zeigt die Studie nicht.
• Bezug: rund 139 BPM, einfacher Refrain → passt (Deutung)
BEGRIFF Ohrwurm = ein Lied, das einem ungewollt immer wieder im Kopf abläuft.
BEGRIFF Intervall = der Abstand zwischen zwei Tönen.` },
        { id: "5.4", label: "Befund 2: Wiederholung", note: `SATZ 1: Forscher haben die Billboard-Charts von 1958 bis 2012 ausgewertet.\nSATZ 2: Jede zusätzliche Wiederholung des Refrains erhöhte die Chance, Platz 1 zu erreichen statt unten in der Liste zu bleiben, um rund 14,5 Prozent.\n• Bezug: Titel = Refrain, Zähl-Auftrag aus dem Studio\nBEGRIFF Mere-Exposure-Effekt = was wir öfter wahrnehmen, mögen wir eher (Zajonc, 1968).\n✚ Backup: Nummer-1-Hits mit mehr Wiederholung kamen schneller an die Spitze; Signifikanz p < .01` },
        { id: "5.5", label: "Befund 3: Vertraut, aber anders", note: `SATZ 1: Forscher haben fast 27.000 Songs der Billboard Hot 100 untersucht.\nSATZ 2: Songs, die zu ähnlich klingen wie andere Hits, haben schlechtere Chancen, ein gewisses Maß an Andersartigkeit hilft.\n• Bezug: vertrauter Jackson-Pop + neues Element Hardrock-Solo → genau dieses Maß\n✚ Backup: Chmiel & Schubert (2017) prüften 57 Studien aus 115 Jahren, 50 davon (87,7 %) passen zum umgekehrten U\nBEGRIFF umgekehrtes U = Gefallen steigt mit Neuheit erst an und fällt bei zu viel Neuheit wieder ab.` },
        { id: "5.6", label: "Hit-Faktoren-Radar + Auflösung", note: `HIT-FAKTOR: Balance aus Vertrautem und Neuem\nAUFLÖSUNG: Die Forschung kennt keinen Einzelfaktor – erfolgreich ist das Zusammenspiel.\nEIGENE THESE: [Tomasz wählt; Vorschlag: „Riff/Sound und Video zusammen waren am wichtigsten“]\n• klar sagen: meine eigene Einschätzung, nicht Forschung\n• 2-3 Spitzenwerte zeigen, 1 schwachen Wert (Reim) → wirkt ehrlich\n• Rückbezug: „Ihr habt mehrheitlich … gesagt – ich sehe es ähnlich/anders, weil …“\n➜ ÜBERLEITUNG: Wiedererkennbares steckt nicht nur im Klang, sondern auch im Auftreten: Kostüm, Pose, Tanz. Das ist Image – ab in die Garderobe, vor den Spiegel.` }
      ],
      blocks: [
        /* Projektion auf der dunklen Rückwand (Fläche „lab“) */
        { type: "task", at: 0, until: 0, surface: "lab", box: [6, 8, 88, 70], text: "Schätzt: Welcher Faktor war für „Beat It“ am wichtigsten? Finger hoch: 1 Melodie · 2 Riff/Sound · 3 Video · 4 Image · 5 Timing" },
        { type: "panel", at: 1, until: 1, surface: "lab", bullets: true, cls: "kern", box: [6, 14, 88, 62], items: [
          { at: 1, text: "Keine Studie zu „Beat It“ · Forschung = Muster · Song = Deutung" }
        ] },
        { type: "chain", at: 2, until: 2, surface: "lab", box: [4, 16, 92, 44], steps: ["Merkmale", "häufiger Ohrwurm", "Chart-Erfolg"], label: "Zusammenhang" }, // Folie ohne Fließtext; Studie in den Notizen (5.3)
        { type: "line", at: 2, until: 2, surface: "lab", cls: "notproof", box: [4, 62, 92, 14], text: "≠ Beweis" },
        { type: "tvsource", at: 2, until: 2, surface: "lab", text: "Jakubowski et al. 2017" },
        { type: "bignum", at: 3, until: 3, surface: "lab", box: [6, 8, 88, 76], num: "+14,5 %", lines: ["Chance auf Platz 1 pro zusätzlicher Refrain-Wiederholung", "Billboard 1958–2012"] },
        { type: "tvsource", at: 3, until: 3, surface: "lab", text: "Nunes et al. 2015" },
        { type: "bignum", at: 4, until: 4, surface: "lab", box: [6, 8, 88, 76], num: "27.000 Songs", lines: ["Zu ähnlich = schlechtere Chancen", "ein bisschen anders hilft"] },
        { type: "tvsource", at: 4, until: 4, surface: "lab", text: "Askin & Mauskapf 2017" },
        { type: "radar", at: 5, growAt: 5, surface: "lab", box: [0, 0, 62, 100] },
        { type: "panel", at: 5, surface: "lab", bullets: true, box: [63, 6, 37, 80], cls: "small kern", items: [
          { at: 5, text: "Meine Einschätzung (1–5) · keine Forschung · Top: Signature, Wiederholung, Image, Marketing, Zeitgeist" }
        ] },
        { type: "tvsource", at: 5, surface: "lab", text: "eigene Einschätzung" },
        { type: "factor", at: 5, name: "Balance aus Vertrautem und Neuem" }
      ]
    },

    /* ================= Raum 6 · Garderobe ================= */
    {
      id: "garderobe", indoor: true, title: "Die Garderobe", place: "Künstler & Image", bg: "studio", tint: "warm", budget: 120,
      figure: { x: 50, side: "back", size: "m" },
      steps: [
        { id: "6.1", label: "🎯 Ein-Wort-Auftrag", note: `ANSAGE: Ein Wort, einfach reinrufen: Was fällt euch zuerst ein, wenn ihr an Michael Jackson denkt?\nERWARTET: Moonwalk, Tanz, Hut, Handschuh, Jacke, Stimme\nAUFLÖSUNG: Fast niemand nennt zuerst einen Ton – sondern ein Bild. Genau das ist Image.\n• 4-5 Wörter sammeln, Hand an den Spiegel\n• kommt „Moonwalk“: erster TV-Moonwalk war bei „Billie Jean“, nicht bei „Beat It“ → 6.2\n• kommt „Handschuh“: gehört zum Gesamtbild, aber kein Beat-It-Markenzeichen` },
        { id: "6.2", label: "Medienbild 1983", note: `• TV-Show Motown 25: aufgezeichnet 25. März 1983, gesendet 16. Mai 1983 auf NBC\n• rund 47 Mio. Zuschauer\n• dort erstmals im Fernsehen der Moonwalk – beim Song „Billie Jean“\n• → 1983 ist Jackson überall: Charts, MTV, Fernsehen` },
        { id: "6.3", label: "Die Rolle im Video", note: `• Rolle: der, der zwei Gangs trennt und versöhnt\n• rote Lederjacke als Bild-Erkennungszeichen (keine Marke nennen)\n• Image und Text sagen dasselbe: Mut ≠ Gewalt → verstärken sich gegenseitig` },
        { id: "6.4", label: "Reagan 1984", note: `• Jackson stellte „Beat It“ der Kampagne gegen Alkohol am Steuer zur Verfügung\n• Reagan: man könne das Problem, in Michaels Worten, „beat it“\n• nannte ihn einen Beweis, was man ohne Alkohol und Drogen erreichen kann\n• → Image wird offiziell: Vorbild` },
        { id: "6.5", label: "Musikpsychologie", note: `• Image funktioniert wie das Riff: man erkennt den Star sofort\n• parasoziale Beziehung: Fans fühlen sich einem Star nah, obwohl er sie nicht kennt\n• Identifikation: Fans übernehmen Haltung und Stil (Jacke, Tanz) – eigene Deutung\n• Video auf MTV → man sieht ihn ständig → Bindung wächst (Deutung)\nBEGRIFF Image = das Bild, das die Öffentlichkeit von einem Künstler hat.\nBEGRIFF parasoziale Beziehung = einseitige, gefühlt persönliche Bindung eines Fans an einen Star.\nBEGRIFF Identifikation = man möchte so sein wie jemand und übernimmt dessen Haltung oder Stil.` },
        { id: "6.6", label: "Image ist nicht statisch", note: `HIT-FAKTOR: Starkes Image\n• ein sachlicher Satz: Später wurde sein Medienbild von Vorwürfen und Prozessen geprägt.\n• keine Jahreszahlen, nicht vertiefen\n• zurück zu 1983/84: da passte das Image genau zum Song (Deutung)\n➜ ÜBERLEITUNG: Dieses Image kam vor allem über ein Medium zu den Leuten: das Musikvideo. Rauf aufs Dach, zum Billboard – wie wurde aus Image Vermarktung?` }
      ],
      blocks: [
        /* Am Spiegel (Fläche „mirror“): Foto steckt im Rahmen, Texte als Zettel */
        { type: "media", at: 2, media: "img_mirror", frame: "mirror", surface: "mirror", box: [63, 6, 33, 50] },
        { type: "task", at: 0, until: 0, surface: "mirror", box: [5, 8, 56, 42], text: "Ein Wort: Was fällt euch zuerst ein, wenn ihr an Michael Jackson denkt?" },
        { type: "panel", at: 1, surface: "mirror", cls: "stickies", box: [5, 6, 56, 88], title: "Image", items: [
          { at: 1, text: "1983 im TV: Motown 25, rund 47 Mio. Zuschauer" },
          { at: 2, text: "Im Video: der Friedensstifter in roter Lederjacke" },
          { at: 3, text: "1984: Präsident Reagan ehrt ihn im Weißen Haus" },
          { at: 5, text: "Hit-Faktor gesammelt: STARKES IMAGE", cls: "factor" }
        ] },
        { type: "factor", at: 5, name: "Starkes Image" }
      ]
    },

    /* ================= Raum 7 · Dach ================= */
    {
      id: "dach", title: "Das Billboard-Dach", place: "Vermarktung", bg: "dach", budget: 120, fixed: true,
      figure: { x: 10, side: "left", size: "m" },
      steps: [
        { id: "7.1", label: "Das Video: wer, wo, wie", note: `HINTERGRUND ZUM VIDEO (nicht im Bild, frei erzählen):
• Regie: Bob Giraldi, ein Werbefilmer – „Beat It“ war sein erstes Musikvideo (Q 19, 21)
• Choreografie: Michael Peters; laut Giraldi choreografierte Jackson nicht selbst (Q 20)
✚ Backup: Peters und Vincent Paterson tanzten selbst die beiden Ganganführer (Q 20)
• Dreh: März 1983 in Los Angeles, u. a. in einem Lagerhaus, an zwei Nächten (Q 20) – unsere Gasse ist nur Kulisse, kein echter Drehort
• Geld: Die Plattenfirma wollte das Video nicht bezahlen, Jackson finanzierte es selbst – laut Billboard-Interview mit John Landis und John Branca (Q 25). Keine Summe nennen!
WARUM IST DAS EIN HIT-FAKTOR?
• Deutung: Ein Werbeprofi dreht keinen Bandauftritt, sondern einen kurzen Spielfilm – das Video fällt auf
• Deutung: Wer selbst zahlt, setzt bewusst auf das Video als Werbung für den Song
BEGRIFF Choreografie = die festgelegte Abfolge der Tanzschritte.` },
        { id: "7.2", label: "Echte Gangs", note: `• Jackson wollte echte Crips und Bloods im Video\n• Polizei (LAPD) am Set; nach Giraldis Erinnerung lief die Vermittlung über deren Gang-Einheit\n• keine Zahl nennen` },
        { id: "7.3", label: "🎯 Video-Auftrag – Auftrag", note: `ANSAGE: Achtet auf die zwei Gruppen – wie verhalten sie sich am Ende des Tanzes?` },
        { id: "7.4", label: "Video-Auftrag – Beispiel", play: "v03", note: `▶ v03 · offizielles Musikvideo (YouTube oRdxUFDoQe0) · 4:16–4:45 (29 s): Tanz, am Ende die Totale – beide Gruppen tanzen gemeinsam
• endet bewusst vor den YouTube-Endkarten (ab ca. 4:46 im Bild)` },
        { id: "7.5/7.6", label: "Video-Auftrag – Antwort + Auflösung", note: `ERWARTET: Jackson geht dazwischen; am Ende tanzen alle gemeinsam; kein Kampf
• 2 Meldungen; nachfragen: „Wer bringt die Gruppen auseinander?“
AUFLÖSUNG: Der Konflikt wird getanzt statt gekämpft – Botschaft „Tanz statt Gewalt“, genau wie im Text: ausweichen statt zuschlagen (Deutung).
• laut Giraldi am Set echte Spannungen, Polizisten wollten abbrechen (Q 20)
• er zog die Tanzszene vor – der gemeinsame Tanz beruhigte die Lage (Q 20)
• West Side Story: Das Video wird oft damit verglichen, Giraldi bestreitet aber, dass das Musical die Vorlage war (Q 20)
• Video = Kurzfilm mit Handlung, nicht nur Band auf der Bühne
• Szenenende (nach dem Ausschnitt): alle tanzen gemeinsam weiter, dann blendet das Video aus
WARUM IST DAS EIN HIT-FAKTOR? (Deutung)
• Bild und Text sagen dasselbe → die Botschaft versteht man auch ohne Englisch
• Der Tanz ist ein Bild, das man sich merkt und nachmacht – wie das Riff beim Hören` },
        { id: "7.7", label: "Vermarktungsstrategie", note: `HIT-FAKTOR: Video & Medienpräsenz
• MTV: neuer Sender nur für Musikvideos, spielte anfangs kaum Schwarze Künstler (Q 31, 62)
• „Billie Jean“ lief im März 1983 auf MTV, das „Beat It“-Video ab Ende März 1983 (Q 62)
• Deutung von Fachleuten: „Billie Jean“ öffnete die Tür, „Beat It“ festigte den Durchbruch (Q 21, 62)
• Album-Strategie: sieben Singles, alle in den US-Top-10, als erstes Album überhaupt; nur „Billie Jean“ und „Beat It“ wurden Nummer 1 (Q 21, 22, 23)
WARUM IST DAS EIN HIT-FAKTOR? (Deutung)
• Das Video lief im Fernsehen immer wieder → Song, Tanz und Jacke wurden ständig gesehen
• So greifen die drei Faktoren ineinander: das Video zeigt das Image, und es kam im richtigen Moment, direkt nach „Billie Jean“
✚ Backup: Radio-Crossover: Rockcharts Platz 14 (Kiosk) + Rock-Grammy
✚ Backup: Pepsi-Werbung nutzte „Billie Jean“, nicht „Beat It“
➜ ÜBERLEITUNG: Video, Image, Timing – eins hat das andere angeschoben. Jetzt haben wir alle Faktoren eingesammelt: Zeit, das Schaufenster einzuschalten.` },
        { id: "7.8", label: "✂ „Eat It“ (optional)", optional: true, note: `✂ Nicht im Zeitplan – nur wenn die Probe unter 18 min bleibt (+14 s)\n• Parodie = Beweis, dass jeder den Song kennt\n• Platz 12 der US-Charts, 1985 Grammy in der Comedy-Kategorie\n• Jackson hatte sie erlaubt\nBEGRIFF Parodie = eine humorvolle Nachahmung eines bekannten Werks.` }
      ],
      blocks: [
        /* Billboard: ganze Bildfläche „v03“ = Standbild/Video (cover); alle Texte als Leuchtschrift darauf, keine Kästen.
           Fakten erst NACH dem Video (7.6) als 3 Stichpunkte; der Rest nur in der Referentenansicht (noteOnly). */
        { type: "media", at: 0, until: 2, media: "img_billboard", frame: "billboard", surface: "v03", box: [0, 0, 100, 100] },
        { type: "media", at: 4, media: "img_billboard", frame: "billboard", surface: "v03", box: [0, 0, 100, 100] },
        { type: "media", at: 3, until: 3, media: "v03", frame: "billboard", surface: "v03", box: [0, 0, 100, 100] },
        { type: "panel", at: 0, until: 1, noteOnly: true, items: [
          { at: 0, until: 0, text: "Regie: Bob Giraldi (Werbefilmer) · Choreografie: Michael Peters · gedreht im März 1983 in Los Angeles · Jackson zahlte selbst" },
          { at: 1, until: 1, text: "Echte Mitglieder der verfeindeten Gangs Crips und Bloods · Polizei am Set" }
        ] },
        { type: "task", at: 2, until: 2, surface: "v03", variant: "glow", box: [4, 10, 92, 80], text: "Achtet auf die zwei Gruppen – wie verhalten sie sich am Ende des Tanzes?" },
        { type: "line", at: 3, until: 3, surface: "v03", cls: "glow afterplay", box: [4, 30, 92, 40], text: "Wie verhalten sich die zwei Gruppen am Ende des Tanzes?" }, // erst wenn das Video zu Ende ist
        { type: "panel", at: 4, until: 4, noteOnly: true, items: [
          { at: 4, until: 4, text: "Konflikt getanzt statt gekämpft · die Botschaft des Textes wird sichtbar · Song und Video verstärken sich" }
        ] },
        { type: "panel", at: 4, surface: "v03", cls: "glow", bullets: true, box: [4, 8, 92, 84], items: [
          { at: 4, until: 4, text: "Regie: Bob Giraldi (Werbefilmer) · Choreografie: Michael Peters · gedreht im März 1983 in Los Angeles" },
          { at: 5, until: 5, text: "Ende März 1983 auf MTV · alle sieben Thriller-Singles in den US-Top-10 – das schaffte vorher kein Album" },
          { at: 6, text: "Parodie „Eat It“ (Weird Al Yankovic, 1984): Platz 12 der US-Charts · Grammy 1985 · mit Jacksons Erlaubnis" }
        ] },
        { type: "factor", at: 5, name: "Video & Medienpräsenz" }
      ]
    },

    /* ================= Raum 8 · Schaufenster ================= */
    {
      id: "fazit", title: "Das Neon-Schaufenster", place: "Fazit", bg: "gasse", tint: "dawn", dawnAt: 1, rainUntil: 0, budget: 60, fixed: true, rainSoft: true,
      figure: { x: 93, side: "right", size: "m" },
      steps: [
        { id: "8.1", label: "Alle Faktoren leuchten", note: `• Schilder leuchten nacheinander auf, je ein Stichwort sagen (nicht erklären)\n• Kernsatz: nicht ein Faktor, sondern das Zusammenspiel` },
        { id: "8.2", label: "Antwort auf die Leitfrage", note: `ANTWORT IN 3 SÄTZEN (frei, sinngemäß):\n1. „Beat It“ wurde zum Hit, weil ein wiederholungsstarker, leicht mitsingbarer Popsong mit einem Rock-Riff und einem Gitarrensolo von Eddie Van Halen Pop- und Rockpublikum zugleich erreichte – Platz 1 in den USA und Platz 14 in den Rockcharts.\n2. Er kam im richtigen Moment, direkt nach „Billie Jean“ und gerade als MTV Jacksons Videos spielte, und das selbst finanzierte Video machte die Botschaft „Tanz statt Gewalt“ sichtbar.\n3. Getragen wurde alles von einem Star mit klarem Image, und die Hitforschung passt dazu: Erfolgreich ist, was vertraut und zugleich ein bisschen neu ist – genau diese Balance trifft „Beat It“.\n• Regen hört auf, Morgendämmerung\n➜ ÜBERLEITUNG: Und woher weiß ich das alles? Letzte Tür: der Ausgang.` }
      ],
      blocks: [
        /* Glasfront des Ladens (Fläche „window“): Hit-Faktoren als Neonröhren (einzige Faktoren-Anzeige hier); Antwort auf dem Schild darunter (Fläche „sign“) */
        { type: "showcase", at: 0, surface: "window", box: [0, 0, 100, 100] },
        { type: "panel", at: 1, surface: "sign", bullets: true, box: [0, 0, 100, 100], title: "Was hat „Beat It“ zum Hit gemacht?", items: [
          { at: 1, text: "Eingängiger Pop + Rock-Riff + Star-Solo. · Der richtige Moment mit MTV. · Ein Star mit klarem Image." }
        ] }
      ]
    },

    /* ================= Raum 9 · Ausgang ================= */
    {
      id: "ausgang", title: "Der Ausgang", place: "Quellen & KI-Dokumentation", bg: "gasse", tint: "dawn", rain: false, budget: 30,
      figure: { x: 93, side: "right", size: "m" },
      steps: [
        { id: "9.1", label: "Quellen & KI", note: `• Fakten nur aus Primärquellen, Fachliteratur und seriöser Presse\n• EIN SATZ ZUR KI (frei): Recherche, Analyse und dieses Skript habe ich mit KI-Agenten erarbeitet; jede Aussage wurde gegen eine zweite Quelle geprüft (research/factcheck.md), alle Prompts stehen in docs/prompt-log.md, und Zeitmarken und Zählungen habe ich selbst nachgehört.\n• Unbelegtes wurde gestrichen (z. B. Gang-Zahlen, Budgetsummen); Legenden als Legenden benannt (brennender Lautsprecher, West Side Story als Vorlage – bestreitet der Regisseur)` },
        { id: "9.2", label: "Danke", note: `• kurz lächeln, warten; Lehrer-Nachfragen → Lern-Paket (Agent 8)` }
      ],
      blocks: [
        { type: "sources", at: 0, until: 0, surface: "wall", box: [3, 3, 94, 94] },
        { type: "neon", at: 1, text: "Danke! Fragen?", box: [8, 24, 76, 40], size: 170 }
      ]
    }
  ]
};
