/* Office3D — a small CSS-3D office scene with an animated (fictional) lending manager.
   No libraries, works offline. The manager walks in, goes to the desk, sits, and the laptop lights up.
   Usage: const o = Office3D.mount(container, { reduced, onDone }); o.skip(); await o.zoom(); */
(function () {
  "use strict";
  const px = (n) => n + "px";

  /* A face of a cuboid */
  function face(w, h, tf, bg, extra = "", inner = "") {
    return `<div class="f ${extra}" style="width:${px(w + 2)};height:${px(h + 2)};margin:-1px 0 0 -1px;transform:${tf};background:${bg}">${inner}</div>`;
  }
  /* A cuboid centred at (x, y, z). c = {front, side, top, back?, bottom?}. inner = HTML on front face. */
  function cub(w, h, d, x, y, z, c, cls = "", inner = "", rot = "") {
    const back = c.back || c.front, bottom = c.bottom || c.side;
    return `<div class="cub ${cls}" style="width:${px(w)};height:${px(h)};margin:${px(-h / 2)} 0 0 ${px(-w / 2)};transform:translate3d(${px(x)},${px(y)},${px(z)}) ${rot}">
      ${face(w, h, `translateZ(${px(d / 2)})`, c.front, "f-front", inner)}
      ${face(w, h, `rotateY(180deg) translateZ(${px(d / 2)})`, back, "f-back")}
      ${face(d, h, `rotateY(90deg) translateZ(${px(w / 2)})`, c.side, "", "").replace('class="f ', `style="left:${px((w - d) / 2)}" class="f `)}
      ${face(d, h, `rotateY(-90deg) translateZ(${px(w / 2)})`, c.side, "", "").replace('class="f ', `style="left:${px((w - d) / 2)}" class="f `)}
      ${face(w, d, `rotateX(90deg) translateZ(${px(h / 2)})`, c.top, "", "").replace('class="f ', `style="top:${px((h - d) / 2)}" class="f `)}
      ${face(w, d, `rotateX(-90deg) translateZ(${px(h / 2)})`, bottom, "", "").replace('class="f ', `style="top:${px((h - d) / 2)}" class="f `)}
    </div>`;
  }
  /* A flat plane centred at (x,y,z) with a rotation */
  function plane(w, h, x, y, z, rot, bg, cls = "", inner = "") {
    return `<div class="pl ${cls}" style="width:${px(w)};height:${px(h)};margin:${px(-h / 2)} 0 0 ${px(-w / 2)};transform:translate3d(${px(x)},${px(y)},${px(z)}) ${rot};background:${bg}">${inner}</div>`;
  }
  /* A round column made of n narrow panels, so it looks smooth from any angle.
     Centre (x, y, z), radius r, height h. keep(a) picks which panels to draw (a = degrees, 0 faces +z). */
  function cyl(r, h, x, y, z, color, keep = () => true, n = 18) {
    const w = 2 * r * Math.tan(Math.PI / n) + 0.9;
    let out = "";
    for (let i = 0; i < n; i++) {
      const a = (360 / n) * i;
      if (!keep(a)) continue;
      const shade = (0.82 + 0.18 * Math.cos(((a + 35) * Math.PI) / 180)).toFixed(3);
      out += `<div class="pl cylp" style="width:${px(w)};height:${px(h)};margin:${px(-h / 2)} 0 0 ${px(-w / 2)};transform:translate3d(${px(x)},${px(y)},${px(z)}) rotateY(${a}deg) translateZ(${px(r)});background:${color};filter:brightness(${shade})"></div>`;
    }
    return `<div class="cylg">${out}</div>`;
  }
  /* Shade a #rrggbb colour by factor f */
  const shadeHex = (hex, f) => "#" + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f))).toString(16).padStart(2, "0")).join("");
  /* Shade toward a warm tone (red keeps more light than blue), so fair skin doesn't turn grey in shadow */
  const warmShade = (hex, f) => "#" + [[1, 0.55], [3, 1], [5, 1.35]].map(([i, k]) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * Math.pow(f, k))))).map((v) => v.toString(16).padStart(2, "0")).join("");
  /* A rounded-box head: like a cube with soft, round corners (a "squircle" in both plan and profile).
     Centre (x, y, z); R = half-width, V = half-height. paint(band, angle) gives each panel's base colour. */
  function ball(R, V, x, y, z, paint, bands = 10, n = 24) {
    const P = 3.2; // squareness: 2 = round, higher = boxier
    const L = [-0.42, -0.55, 0.72]; // light from front, above, left
    const plan = (a) => { const c = Math.cos(a), s2 = Math.sin(a); const k = Math.pow(Math.pow(Math.abs(c), P) + Math.pow(Math.abs(s2), P), -1 / P); return [R * k * s2, R * k * c]; };
    const prof = (t) => [Math.pow(Math.abs(Math.cos(t)), 2 / P), -V * Math.sign(Math.sin(t)) * Math.pow(Math.abs(Math.sin(t)), 2 / P)];
    let out = "";
    for (let b = 0; b < bands; b++) {
      const t0 = Math.PI / 2 - (Math.PI * b) / bands, t1 = Math.PI / 2 - (Math.PI * (b + 1)) / bands;
      const [ft, yt] = prof(t0), [fb, yb] = prof(t1);
      const fc = (ft + fb) / 2, yc = (yt + yb) / 2;
      for (let i = 0; i < n; i++) {
        const a0 = (2 * Math.PI * i) / n, a1 = (2 * Math.PI * (i + 1)) / n;
        const p0 = plan(a0), p1 = plan(a1);
        const mx = (p0[0] + p1[0]) / 2, mz = (p0[1] + p1[1]) / 2;
        const dx = p1[0] - p0[0], dz = p1[1] - p0[1], chord = Math.hypot(dx, dz);
        const nx = -dz / chord, nz = dx / chord; // outward normal in plan
        const phi = (Math.atan2(nx, nz) * 180) / Math.PI;
        const out_ = (mx * nx + mz * nz); // distance of this facet from the axis
        const dr = (fb - ft) * out_, dy = yb - yt;
        const lean = (Math.atan2(dr, dy) * 180) / Math.PI, h = Math.hypot(dr, dy) + 0.5;
        const wide = Math.max(ft, fb), w = chord * wide + 0.7;
        const k = Math.min(ft, fb) / (wide || 1), cut = ((1 - k) / 2) * 100;
        const clip = ft < fb ? `polygon(${cut}% 0, ${100 - cut}% 0, 100% 100%, 0 100%)` : `polygon(0 0, 100% 0, ${100 - cut}% 100%, ${cut}% 100%)`;
        const tilt = (lean * Math.PI) / 180;
        const Nx = nx * Math.cos(tilt), Ny = -Math.sin(tilt), Nz = nz * Math.cos(tilt);
        const f = 0.86 + 0.18 * Math.max(0, Nx * L[0] + Ny * L[1] + Nz * L[2]);
        const ang = ((Math.atan2(mx, mz) * 180) / Math.PI + 360) % 360;
        out += `<div class="pl cylp" style="width:${px(w)};height:${px(h)};margin:${px(-h / 2)} 0 0 ${px(-w / 2)};clip-path:${clip};transform:translate3d(${px(x + mx * fc)},${px(y + yc)},${px(z + mz * fc)}) rotateY(${phi.toFixed(2)}deg) rotateX(${lean.toFixed(2)}deg);background:${warmShade(paint(b, ang), f)}"></div>`;
      }
    }
    return `<div class="cylg">${out}</div>`;
  }
  /* A flat round disc lying level (up = facing up, otherwise facing down) */
  const disc = (r, x, y, z, color, up = true) => plane(r * 2, r * 2, x, y, z, up ? "rotateX(90deg)" : "rotateX(-90deg)", color, "disc");
  /* A round stool: seat, post and foot */
  const stool = (x, z) => `${cyl(22, 8, x, -46, z, "#3e4a3c")}${disc(22, x, -50, z, "#55654f")}${cub(8, 42, 8, x, -21, z, C.deskLeg)}${cyl(19, 4, x, -2, z, "#3e4a3c")}${disc(19, x, -4, z, "#55654f")}`;

  /* Fix: faces built with replace() above get a duplicated style attribute; merge them. */
  function mergeStyles(html) {
    return html.replace(/<div style="([^"]*)" class="f ([^"]*)" style="([^"]*)"/g, '<div class="f $2" style="$1;$3"');
  }

  const C = {
    skin: { front: "#f6dcc8", side: "#e8c7ae", top: "#fae6d6" },
    hair: { front: "#4a3826", side: "#3c2d1e", top: "#5a4530" },
    jacket: { front: "#1f6b1b", side: "#175414", top: "#2a7d25" },
    trousers: { front: "#38413a", side: "#2b322d", top: "#46504a" },
    shoe: { front: "#2a211a", side: "#1f1813", top: "#3a2e24" },
    desk: { front: "#a8834f", side: "#8f6d3f", top: "#c49c62" },
    deskLeg: { front: "#7a5c34", side: "#664c2a", top: "#8a6a3e" },
    laptop: { front: "#2b322b", side: "#232823", top: "#3b443b" },
    stool: { front: "#3e4a3c", side: "#323c31", top: "#55654f" },
    pot: { front: "#b8693e", side: "#9e5732", top: "#c97a4b" },
    leaf: { front: "#4f9a3a", side: "#3f8030", top: "#64b04c" },
    mug: { front: "#f6efc0", side: "#e4dba6", top: "#3a2a1a" },
    shelf: { front: "#9c7a49", side: "#83653b", top: "#b48d57" },
    book1: { front: "#c0392b", side: "#9f2e23", top: "#d0483a" },
    book2: { front: "#1f731b", side: "#175a14", top: "#2b8a26" },
    book3: { front: "#e0a800", side: "#bf8f00", top: "#efbd2a" }
  };

  /* The manager. Origin = between the feet on the floor. Faces +z by default. */
  function person() {
    const leg = (side) => `
      <div class="pv hip hip-${side}">
        ${cub(14, 32, 15, 0, 16, 0, C.trousers)}
        <div class="pv knee">
          ${cub(13, 34, 14, 0, 17, 0, C.trousers)}
          ${cub(14, 7, 22, 0, 37, 3, C.shoe)}
        </div>
      </div>`;
    const arm = (side) => `
      <div class="pv sh sh-${side}">
        ${cub(11, 30, 12, 0, 15, 0, C.jacket, "limb")}
        <div class="pv elbow">
          ${cub(10, 22, 11, 0, 11, 0, C.jacket, "limb")}
          ${cub(9, 9, 9, 0, 26, 0, C.skin, "hand3d")}
        </div>
      </div>`;
    const eyes = `<i class="jaw"></i><i class="brow" style="left:5px"></i><i class="brow" style="right:5px"></i><i class="eye" style="left:6px"></i><i class="eye" style="right:6px"></i><i class="nose"></i><i class="smile"></i>`;
    const shirt = `<i class="shirt"></i><i class="lapel l"></i><i class="lapel r"></i><i class="jbtn" style="top:25px"></i><i class="jbtn" style="top:34px"></i><i class="idbadge"></i>`;
    return `<div class="person" id="mgr">
      <div class="body">
        ${leg("l")}${leg("r")}
        ${cub(36, 48, 21, 0, -96, 0, C.jacket, "torso", shirt)}
        ${arm("l")}${arm("r")}
        <div class="pv head">
          ${cub(10, 8, 10, 0, -124, 0, C.skin, "neck")}
          <div class="headbox" style="width:28px;height:30px;margin:-15px 0 0 -14px;transform:translate3d(0,-142px,0)">
            ${ball(13.5, 14.5, 14, 15, 0, (b, a) => {
              const c = Math.cos((a * Math.PI) / 180);
              const hair = b <= 1 || (b === 2 && c < 0.8) || (b === 3 && c < 0.5) || (b <= 5 && c < -0.5);
              return hair ? "#4a3826" : "#f6dcc8";
            })}
            ${plane(18, 18, 14, 17, 13.8, "", "transparent", "facedecal", eyes)}
            ${cub(3, 6, 5, 0.4, 16.5, -1, C.skin, "ear")}${cub(3, 6, 5, 27.6, 16.5, -1, C.skin, "ear")}
            ${cub(21, 6, 17, 15, 0.6, 1.5, C.hair, "quiff", "", "rotateZ(-5deg)")}
            ${cub(15, 4.5, 5, 17, 2.6, 9.6, C.hair, "quiff", "", "rotateZ(-12deg) rotateX(-18deg)")}
          </div>
        </div>
      </div>
      <div class="shadow"></div>
    </div>`;
  }

  function sceneHTML() {
    const window_ = `<div class="win-sky"></div><div class="win-hill"></div><div class="win-field"></div><div class="win-sun"></div><i class="win-bar v"></i><i class="win-bar h"></i>`;
    const cal = `<b>TUESDAY</b><span>9:00 Team huddle</span><span class="hl">10:30 Check-in: Sam</span><span>1:00 Dairy visit</span>`;
    const screen = `<div class="scr-bar"></div><div class="scr-row"><i class="g"></i></div><div class="scr-row"><i class="r"></i></div><div class="scr-row"><i class="y"></i></div><div class="scr-row"><i class="r"></i></div>`;
    return mergeStyles(`
      <div class="cam intro" id="cam"><div class="world">
        ${plane(1100, 900, 0, 0, 100, "rotateX(90deg)", "", "floor")}
        ${plane(1100, 430, 0, -215, -350, "", "", "wall")}
        ${plane(600, 430, -550, -215, -50, "rotateY(90deg)", "", "wall side")}
        ${plane(1100, 26, 0, -13, -349, "", "#d8cfae", "skirting")}
        ${plane(260, 160, 150, -250, -348, "", "#fff", "window", window_)}
        ${plane(110, 210, -250, -105, -348, "", "#5a4632", "door", `<i class="knob"></i>`)}
        ${plane(122, 222, -250, -111, -349, "", "#e9e1c4", "")}
        ${plane(120, 104, 380, -218, -348, "", "#fff", "calendar", cal)}
        ${plane(64, 64, -390, -300, -348, "", "", "clock", `<i class="hand h1"></i><i class="hand h2"></i>`)}
        ${plane(150, 110, -100, -270, -348, "", "#fff", "poster", `<b>Our farmers come first</b><i></i>`)}
        <!-- bookshelf -->
        ${cub(130, 150, 40, 400, -75, -320, C.shelf)}
        ${cub(18, 40, 26, 360, -128, -300, C.book1)}${cub(16, 36, 26, 380, -126, -300, C.book2)}${cub(20, 42, 26, 400, -129, -300, C.book3)}
        ${cub(18, 38, 26, 370, -60, -300, C.book2)}${cub(16, 40, 26, 392, -62, -300, C.book1)}
        <!-- plant -->
        ${cub(40, 44, 40, -470, -22, -250, C.pot)}
        ${cub(52, 46, 52, -470, -70, -250, C.leaf)}${cub(34, 34, 34, -466, -108, -246, C.leaf)}
        <!-- desk (long side along z), person sits on the -x side facing +x -->
        ${cub(96, 8, 220, 110, -74, -20, C.desk, "desktop")}
        ${cub(8, 70, 8, 68, -35, -122, C.deskLeg)}${cub(8, 70, 8, 152, -35, -122, C.deskLeg)}
        ${cub(8, 70, 8, 68, -35, 82, C.deskLeg)}${cub(8, 70, 8, 152, -35, 82, C.deskLeg)}
        ${cub(80, 40, 6, 110, -50, -128, C.deskLeg)}
        <!-- laptop -->
        ${cub(44, 4, 62, 102, -80, -20, C.laptop)}
        ${plane(62, 42, 126, -103, -20, "rotateY(-90deg) rotateX(-10deg)", "#22281f", "screen", `<div class="scr" id="scr">${screen}</div>`)}
        <!-- mug + papers -->
        ${cub(12, 14, 12, 100, -85, 50, C.mug)}
        ${plane(40, 52, 122, -78.5, 40, "rotateX(90deg) rotateZ(8deg)", "#fffdf3", "paper")}
        <!-- stool -->
        ${stool(40, -20)}
        ${person()}
      </div></div>`);
  }

  function mount(root, opts = {}) {
    const reduced = !!opts.reduced;
    root.classList.add("office");
    root.innerHTML = `
      <div class="vp" role="img" aria-label="3D scene: an agricultural lending manager walks into the office, sits at the desk and opens the laptop. All characters are fictional.">
        ${sceneHTML()}
      </div>
      <button type="button" class="btn btn-ghost skip3d" id="skip3d">Skip intro</button>`;
    const ov = opts.overlays;
    let layer = null;
    if (ov) {
      layer = document.createElement("div");
      layer.className = "ov-layer";
      layer.innerHTML = `
        <p class="ov-time"></p>
        <p class="ov-note"><b></b><span></span></p>
        <p class="ov-bubble" hidden></p>
        <button type="button" class="ov-hit" tabindex="-1" aria-hidden="true" hidden></button>
        <button type="button" class="btn btn-primary ov-action" hidden><span class="ov-action-txt"></span> <span class="arr" aria-hidden="true">→</span></button>`;
      layer.querySelector(".ov-time").textContent = ov.time;
      layer.querySelector(".ov-note b").textContent = ov.noteTime;
      layer.querySelector(".ov-note span").textContent = ov.note;
      layer.querySelector(".ov-bubble").textContent = ov.say;
      layer.querySelector(".ov-action-txt").textContent = ov.action;
      root.appendChild(layer);
      const act = () => { if (ov.onAction) ov.onAction(); };
      layer.querySelector(".ov-action").addEventListener("click", act);
      layer.querySelector(".ov-hit").addEventListener("click", act);
      /* hovering or focusing either the button or the laptop lights up both, so they read as one thing */
      const hot = (on) => root.classList.toggle("lap-hot", on);
      [".ov-action", ".ov-hit"].forEach((sel) => {
        const el = layer.querySelector(sel);
        el.addEventListener("pointerenter", () => hot(true)); el.addEventListener("pointerleave", () => hot(false));
        el.addEventListener("focus", () => hot(true)); el.addEventListener("blur", () => hot(false));
      });
    }
    const mgr = root.querySelector("#mgr");
    const cam = root.querySelector("#cam");
    const scr = root.querySelector("#scr");
    const timers = [];
    const at = (ms, fn) => timers.push(setTimeout(fn, ms));
    let finished = false;

    // Path: door (-250,-300) -> walk toward camera to (-250,-20), turn to +x, walk to (-14,-20), sit (slide to 4)
    const place = (x, z, ry, dur) => {
      mgr.style.transition = dur ? `transform ${dur}ms linear` : "none";
      mgr.style.transform = `translate3d(${x}px,0,${z}px) rotateY(${ry}deg)`;
    };
    /* ---- overlay placement: each label follows the object it belongs to ---- */
    const box = (el) => { const a = el.getBoundingClientRect(), b = root.getBoundingClientRect();
      return { l: a.left - b.left, t: a.top - b.top, r: a.right - b.left, b: a.bottom - b.top, cx: (a.left + a.right) / 2 - b.left, cy: (a.top + a.bottom) / 2 - b.top }; };
    const clampTo = (el, x, y) => {
      const W = root.clientWidth, H = root.querySelector(".vp").clientHeight, m = 12;
      el.style.left = Math.round(Math.max(m, Math.min(x, W - el.offsetWidth - m))) + "px";
      el.style.top = Math.round(Math.max(m, Math.min(y, H - el.offsetHeight - m))) + "px";
    };
    function placeOverlays() {
      if (!layer) return;
      const W = root.clientWidth;
      const cal = box(root.querySelector(".calendar"));
      const head = box(mgr.querySelector(".headbox"));
      const lap = box(root.querySelector(".screen"));
      const note = layer.querySelector(".ov-note");
      const bub = layer.querySelector(".ov-bubble");
      const actn = layer.querySelector(".ov-action");
      const hit = layer.querySelector(".ov-hit");
      // reminder sits just below the wall calendar
      note.classList.toggle("tail-up", true);
      clampTo(note, cal.cx - note.offsetWidth / 2, cal.b + 12);
      // speech bubble beside Jordan, on the side away from the laptop
      const lapRight = lap.cx >= head.cx;
      bub.classList.toggle("tail-right", lapRight);
      bub.classList.toggle("tail-left", !lapRight);
      clampTo(bub, lapRight ? head.l - bub.offsetWidth - 16 : head.r + 16, head.t - bub.offsetHeight * 0.55);
      // the action sits in the clear space beside the desk, away from Jordan
      const deskFaces = [...root.querySelectorAll(".desktop .f")].map(box);
      const desk = { l: Math.min(...deskFaces.map((f) => f.l)), r: Math.max(...deskFaces.map((f) => f.r)), t: Math.min(...deskFaces.map((f) => f.t)), b: Math.max(...deskFaces.map((f) => f.b)) };
      const gap = 40;
      clampTo(actn, lapRight ? Math.max(lap.r, desk.r) + gap : Math.min(lap.l, desk.l) - actn.offsetWidth - gap, desk.t + (desk.b - desk.t) * 0.35 - actn.offsetHeight / 2);
      // never let the button collide with the reminder: if they overlap, drop the button below it
      const rect = (el) => ({ l: el.offsetLeft, t: el.offsetTop, r: el.offsetLeft + el.offsetWidth, b: el.offsetTop + el.offsetHeight });
      const hits = (a, b, m = 10) => a.l < b.r + m && a.r > b.l - m && a.t < b.b + m && a.b > b.t - m;
      if (hits(rect(actn), rect(note))) clampTo(actn, actn.offsetLeft, rect(note).b + 16);
      if (hits(rect(bub), rect(note))) clampTo(bub, rect(note).l - bub.offsetWidth - 16, bub.offsetTop);
      const pad = 8;
      Object.assign(hit.style, { left: lap.l - pad + "px", top: lap.t - pad + "px", width: lap.r - lap.l + pad * 2 + "px", height: lap.b - lap.t + pad * 2 + "px" });
    }
    let trackUntil = 0, raf = 0;
    const track = () => { placeOverlays(); if (performance.now() < trackUntil) raf = requestAnimationFrame(track); };
    const follow = (ms) => { trackUntil = Math.max(trackUntil, performance.now() + ms); cancelAnimationFrame(raf); raf = requestAnimationFrame(track); };
    const reveal = () => { if (!layer) return; ["ov-bubble", "ov-action", "ov-hit"].forEach((c) => layer.querySelector("." + c).removeAttribute("hidden")); follow(reduced ? 0 : 1900); };
    const vpEl0 = root.querySelector(".vp");
    const fitCam = () => { if (opts.fit) cam.style.scale = Math.max(.62, Math.min(1.1, vpEl0.clientHeight / opts.fit)).toFixed(3); };
    fitCam();
    const ro = window.ResizeObserver ? new ResizeObserver(() => { fitCam(); placeOverlays(); }) : null;
    if (ro) ro.observe(root);

    function endState() {
      timers.forEach(clearTimeout);
      finished = true;
      mgr.classList.remove("walking");
      mgr.classList.add("sitting", "typing");
      place(22, -20, 90, 0);
      scr.classList.add("on");
      cam.classList.remove("intro"); cam.classList.add("close");
      const sk = root.querySelector("#skip3d"); if (sk) sk.hidden = true;
      reveal();
      if (opts.onDone) opts.onDone();
    }

    if (reduced) { endState(); }
    else {
      place(-250, -300, 0, 0);
      at(400, () => { mgr.classList.add("walking"); place(-250, -20, 0, 1700); });
      at(2150, () => { place(-250, -20, 90, 350); });
      at(2500, () => { place(-8, -20, 90, 1800); });
      at(4650, () => { mgr.classList.remove("walking"); });
      at(4750, () => { mgr.classList.add("sitting"); place(22, -20, 90, 600); });
      at(5500, () => { scr.classList.add("on"); mgr.classList.add("typing"); reveal(); });
      at(5900, () => { cam.classList.remove("intro"); cam.classList.add("close"); });
      at(7400, () => { if (!finished) endState(); });
    }
    root.querySelector("#skip3d").addEventListener("click", endState);
    if (layer) follow(reduced ? 0 : 7600);

    return {
      skip: endState,
      lock() { if (layer) layer.classList.add("locked"); },
      destroy() { timers.forEach(clearTimeout); cancelAnimationFrame(raf); if (ro) ro.disconnect(); },
      /* Fly the camera into the laptop screen */
      zoom() {
        if (reduced) return Promise.resolve();
        if (!finished) endState();
        if (layer) layer.classList.add("gone");
        const vp = root.querySelector(".vp").getBoundingClientRect();
        const s = root.querySelector(".screen").getBoundingClientRect();
        const ox = s.left + s.width / 2 - vp.left, oy = s.top + s.height / 2 - vp.top;
        const vpEl = root.querySelector(".vp");
        vpEl.style.transformOrigin = `${ox}px ${oy}px`;
        root.classList.add("diving"); vpEl.classList.add("dive");
        return new Promise((r) => setTimeout(r, 950));
      }
    };
  }

  /* ---------- Title-screen greeter: Jordan seated at a desk, facing the player ---------- */
  function greeterHTML() {
    const window_ = `<div class="win-sky"></div><div class="win-hill"></div><div class="win-field"></div><div class="win-sun"></div><i class="win-bar v"></i><i class="win-bar h"></i>`;
    const screen = { front: "#2b322b", side: "#232823", top: "#3b443b", back: "#e4f2e2" };
    return mergeStyles(`
      <div class="cam"><div class="world">
        ${plane(1800, 1400, 0, 0, 200, "rotateX(90deg)", "", "floor")}
        ${plane(1800, 600, 0, -300, -260, "", "", "wall")}
        ${plane(1800, 24, 0, -12, -259, "", "#d8cfae", "")}
        ${plane(100, 76, -135, -172, -258, "", "#fff", "window", window_)}
        <!-- bookshelf + plant -->
        ${cub(120, 150, 40, -340, -75, -230, C.shelf)}
        ${cub(18, 40, 26, -375, -128, -210, C.book1)}${cub(16, 36, 26, -355, -126, -210, C.book2)}${cub(20, 42, 26, -335, -129, -210, C.book3)}
        ${cub(18, 38, 26, -365, -60, -210, C.book2)}${cub(16, 40, 26, -343, -62, -210, C.book1)}
        ${cub(40, 44, 40, 330, -22, -200, C.pot)}
        ${cub(52, 46, 52, 330, -70, -200, C.leaf)}${cub(34, 34, 34, 334, -108, -196, C.leaf)}
        <!-- stool -->
        ${stool(0, -54)}
        ${person()}
        <!-- desk in front of Jordan, with a modesty panel -->
        ${cub(250, 8, 96, 0, -74, 8, C.desk)}
        ${cub(8, 70, 8, -115, -35, -32, C.deskLeg)}${cub(8, 70, 8, 115, -35, -32, C.deskLeg)}
        ${cub(8, 70, 8, -115, -35, 48, C.deskLeg)}${cub(8, 70, 8, 115, -35, 48, C.deskLeg)}
        ${cub(236, 44, 6, 0, -48, 52, C.deskLeg)}
        <!-- laptop: screen faces Jordan, lid back faces the player -->
        ${cub(60, 4, 42, -72, -80, 2, C.laptop)}
        ${cub(60, 40, 3, -72, -101, 24, screen, "lid", `<i class="lid-logo"></i>`, "rotateX(-12deg)")}
        <!-- mug + papers -->
        ${cub(12, 14, 12, 78, -85, 10, C.mug)}
        ${plane(40, 52, 44, -78.5, 18, "rotateX(90deg) rotateZ(-10deg)", "#fffdf3", "paper")}
      </div></div>`);
  }

  function mountGreeter(root, opts = {}) {
    const reduced = !!opts.reduced;
    root.classList.add("office", "greeter");
    if (reduced) root.classList.add("still");
    root.innerHTML = `
      <div class="vp">
        <div class="g3d" role="img" aria-label="Jordan, a fictional lending manager, sitting at an office desk with a laptop.">${greeterHTML()}</div>
        <p class="g-bubble" id="gBubble">${opts.say || ""}</p>
        <button type="button" class="g-hit" aria-label="${opts.bow ? "Jordan. Press to see Jordan bow." : "Jordan. Press to wave hello."}"></button>
      </div>`;
    const mgr = root.querySelector("#mgr");
    const vp = root.querySelector(".vp");
    const hit = root.querySelector(".g-hit");
    const bubble = root.querySelector(".g-bubble");
    mgr.classList.add("sitting");
    mgr.style.transform = "translate3d(0,0,-60px)";

    /* Keep the click target and the speech bubble lined up with Jordan as the layout changes */
    function layout() {
      const v = vp.getBoundingClientRect();
      const parts = [".headbox", ".torso", ".sh-r", ".sh-l"].map((s) => mgr.querySelector(s)).filter(Boolean).map((n) => n.getBoundingClientRect());
      if (!parts.length || !v.width) return;
      const l = Math.min(...parts.map((r) => r.left)), t = Math.min(...parts.map((r) => r.top));
      const r = Math.max(...parts.map((p) => p.right)), b = Math.max(...parts.map((p) => p.bottom));
      const pad = 10;
      Object.assign(hit.style, { left: `${l - v.left - pad}px`, top: `${t - v.top - pad}px`, width: `${r - l + pad * 2}px`, height: `${b - t + pad * 2}px` });
      const head = mgr.querySelector(".headbox").getBoundingClientRect();
      const bw = bubble.offsetWidth;
      const left = Math.min(Math.max(8, head.right - v.left + 14), v.width - bw - 8);
      bubble.style.left = `${left}px`;
      bubble.style.bottom = `${Math.max(8, v.bottom - head.top + 6)}px`;
      bubble.classList.toggle("tail-down", left < head.right - v.left);
    }

    let tm = 0;
    function wave() {
      if (!root.isConnected) { clearInterval(loop); return; }
      clearTimeout(tm);
      if (opts.bow) { // a seated thank-you bow instead of a wave
        mgr.classList.remove("bowing"); void mgr.offsetWidth; mgr.classList.add("bowing");
        tm = setTimeout(() => mgr.classList.remove("bowing"), 2000);
        return;
      }
      mgr.classList.remove("waving");
      void mgr.offsetWidth;
      mgr.classList.add("waving");
      tm = setTimeout(() => mgr.classList.remove("waving"), reduced ? 1400 : 1900);
    }
    /* wave again every 8 s; a click restarts the count so waves don't bunch up */
    let loop = 0, first = 0;
    const restartLoop = () => { clearInterval(loop); if (!reduced) loop = setInterval(wave, 8000); };
    hit.addEventListener("click", () => { wave(); restartLoop(); });
    const ro = window.ResizeObserver ? new ResizeObserver(layout) : null;
    if (ro) ro.observe(vp); else window.addEventListener("resize", layout);
    requestAnimationFrame(() => { layout(); if (!reduced) first = setTimeout(() => { wave(); restartLoop(); }, 650); });
    return { wave, layout, destroy() { clearTimeout(tm); clearTimeout(first); clearInterval(loop); if (ro) ro.disconnect(); } };
  }

  window.Office3D = { mount, mountGreeter };
})();
