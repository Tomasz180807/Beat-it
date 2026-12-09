/* Flächen pro Stopp – kalibriert auf die RUHEBILDER app/img/rest_NN.jpg (= letzter Frame des Clips davor; Stopp 0: stop_00.jpg).
   Eckpunkte [x, y] in Pixeln der Bühne 1920×1080 (Ruhebild per cover-Logik formatfüllend, wie das Video),
   Reihenfolge: oben links, oben rechts, unten rechts, unten links.
   size = Breite/Höhe der Inhaltsfläche (gleiches Seitenverhältnis wie das Objekt; kleinere size = größere Schrift).
   mat  = Material, in dem der Inhalt erscheint: poster (Druck auf Papier), paper (geheftetes Blatt), chalk (Kreide),
          crt (Röhrenbild), display (leuchtendes Studio-Display), billboard (Druck auf beleuchteter Plakatfläche),
          glass (Neon/Schrift hinter Schaufensterglas), plate (dunkles Emailleschild), banner (bedruckte Plane),
          shutter (bemalte Blechjalousie: Schablonenschrift auf geriffeltem Blech, abgeblättert).
   group (optional): Flächen derselben Gruppe rahmt die Kamera immer gemeinsam.
   Nachjustieren: Taste K, Ecken ziehen, S lädt eine neue surfaces.js herunter → diese Datei ersetzen.
   fx (optional): { rain: false, steam: [[x, y], …], flicker: [[x, y, radius, "Farbe"], …] } */
window.SURFACES = {
  // Stopp 0 · Gasse (stop_00.jpg): leerer roter Neonrahmen → „BEAT IT“
  0: { neon: { size: [900, 343], pts: [[1185, 142], [1458, 142], [1458, 246], [1185, 246]] },
       fx: { steam: [[1250, 960]] } },
  // Stopp 1 · Plakatwand: großer verglaster Plakatrahmen; rechts Backsteinwand mit Graffiti für das angeheftete Blatt
  // ein einziges großes Plakat im Rahmen; size kleiner als die Fläche → Schrift ×1,25 (Hauptsatz ≥ 4 % Bildhöhe ohne Zoom)
  1: { poster: { mat: "poster", size: [1170, 768], pts: [[478, 178], [1414, 178], [1414, 790], [478, 792]] } },
  // Stopp 2 · Kiosk: Titelseite einer Zeitung über die Schaufenster des Kiosks geklebt
  // Stopp 2: je Fensteröffnung zwischen den Säulen ein eigener Rollladen (Vorbild design/referenz/Kiosk-Referenz.jpg),
  //           perspektivisch auf die Öffnung gemappt (vermessen per Raster auf rest_02.jpg); kioskR2 = schmales Fenster ohne Text
  2: { kioskL: { mat: "shutter", size: [140, 304], pts: [[610, 324], [750, 318], [750, 624], [610, 622]] },
       kioskC: { mat: "shutter", size: [321, 332], pts: [[805, 308], [1126, 308], [1126, 640], [805, 640]] },
       kioskR: { mat: "shutter", size: [169, 309], pts: [[1183, 316], [1352, 322], [1352, 622], [1183, 628]] },
       kioskR2: { mat: "shutter", size: [50, 282], pts: [[1402, 336], [1452, 344], [1452, 616], [1402, 620]] } },
  // Stopp 3 · Tonstudio: dunkle Fläche über dem Pult als großes Studio-Display (die Meterbrücke ist zu unruhig für Schrift)
  3: { display: { mat: "display", size: [1540, 370], pts: [[190, 30], [1730, 30], [1730, 400], [190, 400]] } },
  // Stopp 4 · Pub: große Kreidetafel rechts, kleiner Röhrenfernseher in der Mitte
  // group "pub": Kamera rahmt Tafel und Fernseher immer gemeinsam (Tafeltext wird nie angeschnitten);
  // credit = Quellenzeile als Etikett auf der Ablage unter dem Fernseher [x, y, Breite] in Bühnenpixeln
  4: { chalk: { mat: "chalk", group: "pub", size: [810, 518], pts: [[1104, 250], [1644, 240], [1648, 588], [1104, 594]] },
       tv: { mat: "crt", group: "pub", credit: [640, 603, 400], size: [576, 462], pts: [[702, 410], [894, 408], [896, 562], [702, 564]] },
       fx: { flicker: [[190, 40, 150], [470, 270, 110], [1145, 245, 110], [1710, 110, 150]] } },
  // Stopp 5 · Hit-Labor: dunkle Rückwand zwischen den Regalen als Projektions-Display
  // Stopp 5: an der dunklen Rückwand hängender Röhrenfernseher (im Ruhebild gibt es keinen – als Wand-TV ins Bild gesetzt), Text im Bildschirm
  5: { lab: { mat: "display", size: [990, 430], pts: [[575, 118], [1335, 124], [1333, 446], [577, 450]] } },
  // Stopp 6 · Garderobe: Glas des Glühbirnen-Spiegels; Zettel und Foto stecken am Spiegel
  6: { mirror: { mat: "mirror", size: [969, 770], pts: [[486, 152], [1455, 152], [1455, 922], [486, 922]] } },
  // Stopp 7 · Dach: leuchtende Plakatfläche des Billboards
  // v03 = die gesamte Bildfläche des Billboards: Standbild/Video füllen sie (cover); Auftrag, Antwortfrage und Fakten leuchten darauf (kein Banner mehr)
  7: { v03: { mat: "billboard", group: "bb", credit: [600, 632, 520], size: [1454, 660], pts: [[595, 292], [1322, 290], [1323, 620], [592, 622]] } },
  // Stopp 8 · Schaufenster: Glasfront (linkes Fenster, Tür, rechtes Fenster)
  8: { window: { mat: "glass", group: "shop", size: [1288, 496], pts: [[312, 176], [1600, 176], [1600, 672], [312, 672]] },
       // dunkle Fläche unter dem Schaufenster (Gehweg vor der Brüstung): Schild für den Hauptsatz
       sign: { mat: "plate", group: "shop", size: [1120, 250], pts: [[400, 752], [1520, 752], [1520, 1002], [400, 1002]] } },
  // Stopp 9 · Ausgang: Blatt auf der rechten Backsteinwand (leicht perspektivisch)
  9: { wall: { mat: "paper", size: [505, 640], pts: [[1395, 150], [1880, 100], [1880, 790], [1395, 730]] } }
};
