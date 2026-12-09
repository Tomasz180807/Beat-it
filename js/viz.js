/* Verständnishilfen: Führungsfigur, Form-Zeitstrahl, Backbeat, Klaviatur, Radar,
   Zeitleiste, Neon-Schaufenster, Stadtplan. Alle lesen ihre Daten aus BEATIT. */
window.Viz = (function () {
  const C = window.BEATIT;
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const mmss = s => Math.floor(s / 60) + ":" + String(Math.round(s % 60)).padStart(2, "0");

  // Leitsymbol: neutrale Neon-Achtelnote (keine Person, keine Silhouette)
  function figure() {
    return `<svg viewBox="0 0 120 160" aria-hidden="true">
      <g fill="none" stroke="#FF2E4D" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">
        <ellipse cx="40" cy="128" rx="24" ry="17" transform="rotate(-22 40 128)"/>
        <path d="M62 120 V18 Q86 30 98 52 Q104 66 96 82"/>
      </g>
    </svg>`;
  }

  /* Form-Zeitstrahl mit Abspielkopf */
  function formline() {
    const L = C.song.length, root = el("div", "viz form");
    root.innerHTML = `<h3>Form · Aufbau</h3><div class="track"></div>`;
    const tr = root.querySelector(".track"), gap = 0.25; // 2-px-Lücke zwischen Blöcken
    for (const f of C.form) {
      const s = el("div", "seg " + f.kind, `<span>${esc(f.label)}</span>`);
      s.style.left = `calc(${f.from / L * 100}% + 1px)`; s.style.width = `calc(${(f.to - f.from) / L * 100}% - 2px)`;
      s.title = `${f.label} ${mmss(f.from)}-${mmss(f.to)}`;
      tr.appendChild(s);
    }
    const ticks = el("div", "ticks");
    for (let t = 0; t <= L; t += 30) ticks.appendChild(Object.assign(el("span", null, mmss(t)), { style: `left:${t / L * 100}%` }));
    tr.appendChild(ticks);
    const head = el("div", "head"); tr.appendChild(head);
    root.setSongTime = t => { head.classList.toggle("on", t != null); if (t != null) head.style.left = Math.min(100, t / L * 100) + "%"; };
    return root;
  }

  /* Backbeat: zwei Takte 1-2-3-4, Schlag 2 und 4 als Snare */
  function beatgrid() {
    const root = el("div", "viz beat");
    const bar = () => `<div class="bar">${[1, 2, 3, 4].map(n => `<div class="b ${n % 2 ? "" : "back"}">${n}</div>`).join("")}</div>`;
    root.innerHTML = `<h3>Riff &amp; Groove · Takt</h3><div class="bars">${bar()}${bar()}</div>`;
    return root;
  }

  /* Ambitus-Klaviatur */
  const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = n => { const m = /^([A-G])(b|#)?(-?\d)$/.exec(n); return 12 * (+m[3] + 1) + NAMES[m[1]] + (m[2] === "b" ? -1 : m[2] === "#" ? 1 : 0); };
  const label = n => n.replace("b", "♭").replace("#", "♯");
  function keyboard() {
    const A = C.ambitus, [lo, hi] = A.range.split("-").map(midi), a = midi(A.low), b = midi(A.high);
    const root = el("div", "viz"); root.innerHTML = `<h3>Melodie · Ambitus</h3>`;
    const kb = el("div", "kb"); root.appendChild(kb);
    const whites = []; for (let m = lo; m <= hi; m++) if ([0, 2, 4, 5, 7, 9, 11].includes(m % 12)) whites.push(m);
    const ww = 100 / whites.length, pos = {};
    whites.forEach((m, i) => { pos[m] = i * ww; const k = el("div", "w"); k.style.left = i * ww + "%"; k.style.width = `calc(${ww}% - 2px)`; k.dataset.m = m; kb.appendChild(k); });
    for (let m = lo; m <= hi; m++) if (!whites.includes(m)) { const x = pos[m - 1] + ww * 0.68; pos[m] = x; const k = el("div", "k"); k.style.left = x + "%"; k.style.width = ww * 0.62 + "%"; k.dataset.m = m; kb.appendChild(k); }
    kb.querySelectorAll("[data-m]").forEach(k => { const m = +k.dataset.m; if (m === a || m === b) k.classList.add("mark"); else if (m > a && m < b) k.classList.add("in"); });
    const center = m => pos[m] + (whites.includes(m) ? ww / 2 : ww * 0.31);
    kb.insertAdjacentHTML("beforeend",
      `<div class="lbl" style="left:${center(a)}%">tiefster Ton <b>${label(A.low)}</b></div>` +
      `<div class="lbl" style="left:${center(b)}%">höchster Ton <b>${label(A.high)}</b></div>`);
    return root;
  }

  /* Hit-Faktoren-Radar (eine Reihe → keine Legende, der Titel benennt sie) */
  function radar() {
    const R = C.radar, n = R.axes.length, cx = 400, cy = 400, r = 270;
    const pt = (i, v) => { const ang = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(ang) * r * v / 5, cy + Math.sin(ang) * r * v / 5]; };
    let g = "";
    for (let ring = 1; ring <= 5; ring++) g += `<polygon class="grid" points="${R.axes.map((_, i) => pt(i, ring).join(",")).join(" ")}"/>`;
    R.axes.forEach((ax, i) => {
      const [x, y] = pt(i, 5), [lx, ly] = pt(i, 6.1);
      g += `<line class="axis" x1="${cx}" y1="${cy}" x2="${x}" y2="${y}"/>`;
      g += `<text x="${lx}" y="${ly}" text-anchor="${Math.abs(lx - cx) < 10 ? "middle" : lx > cx ? "start" : "end"}" dominant-baseline="middle">${esc(ax)}</text>`;
    });
    const area = R.values.map((v, i) => pt(i, v).join(",")).join(" ");
    const dots = R.values.map((v, i) => { const [x, y] = pt(i, v); return `<circle class="dot" r="8" cx="${x}" cy="${y}"><title>${esc(R.axes[i])}: ${v} von 5</title></circle>`; }).join("");
    const root = el("div", "viz radar");
    root.innerHTML = `<h3>${esc(R.title || "Hit-Faktoren")}</h3><svg viewBox="-300 -40 1400 880">${g}<polygon class="area" points="${area}"/>${dots}</svg>`;
    root.style.display = "flex"; root.style.flexDirection = "column";
    root.querySelector("svg").style.flex = "1"; root.querySelector("svg").style.minHeight = "0";
    return root;
  }

  /* Zeitleiste */
  function timeline(b) {
    const root = el("div", "tl"); root.appendChild(el("div", "line"));
    b.events.forEach((e, i) => {
      const ev = el("div", "ev item", `<div class="d">${esc(e.date)}</div><div class="dot"></div><div class="t">${esc(e.text)}</div>`);
      ev.style.left = (2 + i * (96 / b.events.length)) + "%"; ev.dataset.at = e.at; root.appendChild(ev);
    });
    return root;
  }

  /* Neon-Schaufenster */
  function showcase() {
    const root = el("div", "showcase");
    C.factors.forEach(f => root.appendChild(el("div", "sign", esc(f))));
    root.light = (collected, delay = 600) => {
      [...root.children].forEach((s, i) => {
        s.classList.remove("lit", "miss");
        setTimeout(() => { s.classList.add("lit"); if (!collected.includes(C.factors[i])) s.classList.add("miss"); }, 300 + i * delay);
      });
    };
    return root;
  }

  /* Stadtplan der Gasse: 10 Stationen auf einem gewundenen Weg */
  function map(cur, onPick) {
    const P = [[80, 640], [260, 470], [460, 600], [640, 400], [860, 560], [1040, 330], [1240, 480], [1400, 250], [1540, 420], [1560, 640]];
    const road = "M" + P.map(p => p.join(",")).join(" L");
    const sts = C.rooms.map((r, i) => {
      const [x, y] = P[i], below = i % 2 === 0;
      return `<g class="st ${i === cur ? "cur" : ""}" data-i="${i}"><circle cx="${x}" cy="${y}" r="34"/><text class="n" x="${x}" y="${y}">${i}</text>
        <text x="${x}" y="${below ? y + 78 : y - 56}" text-anchor="middle">${esc(r.title)}</text></g>`;
    }).join("");
    const root = el("div", "map");
    root.innerHTML = `<svg viewBox="0 0 1640 760"><path class="road" d="${road}"/>${sts}</svg>`;
    if (onPick) root.querySelectorAll(".st").forEach(g => g.addEventListener("click", () => onPick(+g.dataset.i)));
    return root;
  }

  function sources() {
    return el("div", "panel sources", `<h2>Quellen (Auswahl)</h2><ul>${C.sources.map(s => `<li>${esc(s)}</li>`).join("")}</ul>`);
  }

  return { el, esc, figure, formline, beatgrid, keyboard, radar, timeline, showcase, map, sources };
})();
