/* A Morning as a Lending Manager — game logic. No dependencies, works offline. */
(function () {
  "use strict";
  const D = window.WW;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const stage = $("#stage");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));
  const esc = (v) => String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  const labelOf = (list, id) => ((list.find((x) => x.id === id) || {}).label) || id || ""; // older saves may hold retired ids
  const level = (id) => D.levels.find((l) => l.id === id);
  const announce = (m) => { const l = $("#live"); l.textContent = ""; setTimeout(() => (l.textContent = m), 40); };
  const LIGHT_TXT = { red: "Late", yellow: "Close to late", green: "On time" };
  const lightHTML = (c) => `<span class="light ${c}"><span class="dot" aria-hidden="true"></span>${LIGHT_TXT[c]}</span>`;

  /* ---------- storage ---------- */
  const KEY = D.storageKey;
  let storageOK = true;
  function loadStore() {
    try { const d = JSON.parse(localStorage.getItem(KEY) || "null"); return d && Array.isArray(d.sessions) ? d : { version: 1, sessions: [] }; }
    catch (e) { storageOK = false; return { version: 1, sessions: [] }; }
  }
  function writeStore(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); storageOK = true; } catch (e) { storageOK = false; } }
  function save() {
    if (!S || S.test) return; // ?level= test runs are never stored
    S.updatedAt = new Date().toISOString();
    const st = loadStore(); const i = st.sessions.findIndex((x) => x.id === S.id);
    const c = JSON.parse(JSON.stringify(S));
    if (i >= 0) st.sessions[i] = c; else st.sessions.push(c);
    writeStore(st);
  }

  /* ---------- session ---------- */
  let S = null;
  const fresh = () => ({
    id: "p-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    startedAt: new Date().toISOString(), updatedAt: null, completed: false, lastScene: "title",
    team: { found: [], wrong: 0, hint: false }, picks: [], verdicts: {}, chat: [],
    feelings: {}, hardest: "", differs: "", kind: null, perspective: null
  });

  /* ---------- navigation ---------- */
  const NAV = ["prepare", "team", "spot", "investigate", "checkin", "reflect"];
  function setNav(scene) {
    const nav = $("#levels");
    const key = scene === "feelings" || scene === "share" ? "reflect" : scene;
    const idx = NAV.indexOf(key);
    if (idx < 0) { nav.hidden = true; } else {
      nav.hidden = false;
      nav.innerHTML = `<ol>` + NAV.map((k, i) => {
        const name = k === "reflect" ? "Reflect" : level(k).short;
        const dot = i < idx ? "✓" : k === "reflect" ? "✎" : level(k).n;
        const sr = k === "reflect" ? "" : `Level ${level(k).n}: `;
        const state = i < idx ? "done" : i === idx ? "now" : "next";
        const inner = `<span class="dot" aria-hidden="true">${dot}</span><span class="lbl"><span class="live">${sr}</span>${esc(name)}${i < idx ? '<span class="live"> (done)</span>' : ""}</span>`;
        // any level already reached can be revisited with one click
        const canGo = S && i !== idx && i <= (S.reached || 0);
        const step = canGo ? `<button type="button" class="step" data-go="${k === "reflect" ? "feelings" : k}" title="Go to ${esc(name)}">${inner}</button>` : `<span class="step">${inner}</span>`;
        const tip = k === "reflect" ? "" : ` title="Journey map stage ${level(k).n}: ${esc(level(k).stage)}"`;
        return `<li class="${state}${canGo ? " can-go" : ""}"${tip} ${i === idx ? 'aria-current="step"' : ""}>${step}</li>`;
      }).join("") + "</ol>";
      nav.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => go(b.dataset.go)));
    }
    $("#startOver").hidden = !S || scene === "title" || scene === "thanks";
    document.body.classList.toggle("on-title", scene === "title");
    document.documentElement.style.setProperty("--topbar-h", $(".topbar").offsetHeight + "px");
    $(".topbar").style.setProperty("--prog", idx < 0 ? (scene === "thanks" ? 1 : 0) : idx / (NAV.length - 1));
  }
  let busy = false;
  let hasEntry = false;
  async function go(scene, fromHistory = false) {
    if (busy) return; busy = true;
    // record each screen in the browser history so its Back / Forward arrows move between levels
    if (!fromHistory) {
      if (hasEntry) history.pushState({ scene }, "", location.href);
      else history.replaceState({ scene }, "", location.href);
      hasEntry = true;
    }
    if (S) {
      S.lastScene = scene;
      const ni = NAV.indexOf(scene === "feelings" || scene === "share" ? "reflect" : scene);
      if (ni > (S.reached || 0)) S.reached = ni;
      save();
    }
    const old = $(".scene", stage);
    if (old && !reduced) { old.classList.add("leaving"); await wait(230); }
    setNav(scene);
    const L = level(scene);
    if (L) splash(L);
    stage.innerHTML = `<section class="scene"></section>`;
    const el = $(".scene", stage);
    SCENES[scene](el);
    window.scrollTo(0, 0);
    const h = $("h1", el);
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); announce(h.textContent); }
    busy = false;
  }

  /* Level splash: a short title card that plays over the new scene (does not block clicks) */
  function splash(L) {
    if (reduced) return;
    const s = document.createElement("div");
    s.className = "splash"; s.setAttribute("aria-hidden", "true");
    s.innerHTML = `<div class="splash-card"><span>Level ${L.n}</span><b>${esc(L.short)}</b><i>Journey map: ${esc(L.stage)}</i></div>`;
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 1500);
  }

  /* 3D tilt that follows the pointer */
  function tilt(nodes, max = 7) {
    if (reduced) return;
    nodes.forEach((n) => {
      n.classList.add("tilt");
      n.addEventListener("pointermove", (e) => {
        if (n.dataset.notilt) return;
        const r = n.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        n.style.transform = `rotateY(${(x * max * 2).toFixed(2)}deg) rotateX(${(-y * max * 2).toFixed(2)}deg) translateZ(6px)`;
        n.style.setProperty("--gx", `${(x + 0.5) * 100}%`); n.style.setProperty("--gy", `${(y + 0.5) * 100}%`);
      });
      n.addEventListener("pointerleave", () => { n.style.transform = ""; });
    });
  }

  /* 3D desk monitor used by levels 2–5: bezel with depth, stand, power-on, pointer tilt */
  const monitor = (inner, cls = "") => `<div class="mon3d ${cls}"><div class="mon-rig">
      <div class="mon-body">
        <i class="mon-edge t" aria-hidden="true"></i><i class="mon-edge b" aria-hidden="true"></i><i class="mon-edge l" aria-hidden="true"></i><i class="mon-edge r" aria-hidden="true"></i>
        <div class="mon-screen">${inner}<i class="mon-glare" aria-hidden="true"></i><i class="mon-power" aria-hidden="true"></i></div>
        <i class="mon-led" aria-hidden="true"></i>
      </div>
      <div class="mon-stand" aria-hidden="true"><i class="mon-neck"></i><i class="mon-base"></i></div>
    </div></div>`;
  function monitor3d(root, max = 3) {
    $$(".mon3d", root).forEach((m) => {
      if (reduced) { m.classList.add("still"); return; }
      const rig = $(".mon-rig", m);
      let raf = 0;
      m.addEventListener("pointermove", (e) => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          const r = m.getBoundingClientRect();
          const x = Math.max(-0.5, Math.min(0.5, (e.clientX - r.left) / r.width - 0.5));
          const y = Math.max(-0.5, Math.min(0.5, (e.clientY - r.top) / r.height - 0.5));
          rig.style.setProperty("--ry", `${(x * max * 2).toFixed(2)}deg`);
          rig.style.setProperty("--rx", `${(3 - y * max * 2).toFixed(2)}deg`);
          m.style.setProperty("--gx", `${(x + 0.5) * 100}%`); m.style.setProperty("--gy", `${(y + 0.5) * 100}%`);
        });
      });
      m.addEventListener("pointerleave", () => { rig.style.removeProperty("--ry"); rig.style.removeProperty("--rx"); });
    });
  }

  /* Loan stages: a small key above the board, and a 4-step track on each loan card */
  const STAGES = D.loanStages;
  const MARK = { green: "✓", yellow: "!", red: "✕" };
  // small folded-map icon: marks anything taken from our journey map
  const MAPI = `<svg class="map-ico" viewBox="0 0 22 18" aria-hidden="true"><path class="m1" d="M1 3l6-2v14l-6 2z"/><path class="m2" d="M7 1l7 2v14l-7-2z"/><path class="m3" d="M14 3l7-2v14l-7 2z"/></svg>`;
  function levelHead(id, title, lede, task) {
    const L = level(id);
    return `<span class="level-tag">Journey map level ${L.n} of 5: ${esc(L.stage)}</span>
      <h1>${esc(title)}</h1>${lede ? `<p class="lede">${lede}</p>` : ""}${task ? `<p class="task">${task}</p>` : ""}`;
  }
  /* A small copy of the journey map on our wall, with this level's stage marked */
  /* "On our wall": one item per level. The journey map shows its stage strip;
     other models get one plain line pointing to them. */
  const PIN = `<svg class="wm-pin" viewBox="0 0 16 20" aria-hidden="true"><path d="M8 19s6-6.2 6-11A6 6 0 0 0 2 8c0 4.8 6 11 6 11z"/><circle cx="8" cy="8" r="2.3"/></svg>`;
  /* Mini sketches of the wall models, with the exact spot to look at circled in red */
  const THUMB = {
    persona: `<div class="th th-persona"><i class="pa"></i><i class="ln a"></i><i class="ln b"></i><i class="ln c"></i><i class="panel hit"><b></b><b></b><b></b></i></div>`,
    affinity: `<div class="th th-aff"><i class="g"></i><span class="row"><i class="p"></i><i class="p hit"></i><i class="p"></i></span><span class="row"><i class="b"></i><i class="b"></i><i class="b"></i><i class="b"></i><i class="b"></i><i class="b"></i></span><span class="row"><i class="y"></i><i class="y"></i><i class="y"></i><i class="y"></i><i class="y"></i><i class="y"></i></span></div>`,
    sequence: `<div class="th th-seq"><span class="col"><i class="t"></i><i></i><i></i><i></i><i></i></span><span class="col bk"><i></i><i></i><i class="hit"></i><i></i></span></div>`
  };
  // the sequence sketch, circling the last step in the action column instead of a breakdown
  THUMB.sequenceStep = `<div class="th th-seq"><span class="col"><i class="t"></i><i></i><i></i><i class="hit"></i></span><span class="col bk"><i></i><i></i><i></i><i></i></span></div>`;
  // the same affinity sketch, but circling one yellow quote note (bottom row)
  THUMB.affinityQ = THUMB.affinity.replace(' hit"', '"').replace(/(<i class="y"><\/i>)(<\/span><\/div>)$/, '<i class="y hit"></i>$2');
  // where each sketch's circled spot is (x, y inside the 104×70 sketch), so the arrow lands on it
  /* Mini journey map: a stage column per level, coloured rows like the poster; one cell circled */
  const JM_ROWS = ["stages", "quotes", "pain", "emotions"];
  const JM_FR = [2, 3, 6, 3];
  const JM_GAP = 3;
  function jmThumb(row, stage) {
    const ri = JM_ROWS.indexOf(row);
    let cells = "";
    JM_ROWS.forEach((rw, i) => {
      for (let c = 1; c <= 5; c++) {
        const inner = rw === "pain" ? "<b></b><b></b>" : rw === "emotions" ? "<b></b>" : "";
        cells += `<i class="jc ${rw}${i === ri && c === stage ? " hit" : ""}">${inner}</i>`;
      }
    });
    return `<div class="th th-jm">${cells}</div>`;
  }
  function jmArrowTo(row, stage) { // inner box 92×58 at (6,6)
    const col = (92 - 4 * JM_GAP) / 5, x = 6 + (stage - 1) * (col + JM_GAP) + col + 1;
    const ri = JM_ROWS.indexOf(row), unit = (58 - 3 * JM_GAP) / JM_FR.reduce((a, b) => a + b, 0);
    const y = 6 + JM_FR.slice(0, ri).reduce((a, b) => a + b, 0) * unit + ri * JM_GAP + (JM_FR[ri] * unit) / 2;
    return [Math.round(x), Math.round(y)];
  }
  const ARROW_TO = { persona: [99, 35], affinity: [62, 25], affinityQ: [95, 53], sequence: [98, 47], sequenceStep: [57, 48] };
  function arrowSVG(k, at) {
    const [x, y] = at || ARROW_TO[k] || [100, 35], w = 104 - x + 44;
    return `<svg class="th-arrow" style="left:${x}px;width:${w}px" viewBox="0 0 ${w} 70" aria-hidden="true">
      <defs><marker id="ah-${k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#c0392b"/></marker></defs>
      <path d="M${w - 10} 35 C ${w * 0.45} 35, ${w * 0.5} ${y}, 5 ${y}" marker-end="url(#ah-${k})"/></svg>`;
  }
  /* One or more pointers per level: wallLinks / wallSections may hold an array */
  function wallMap(L) {
    const ks = [].concat((D.wallLinks || {})[L.id] || "journey"), secs = [].concat((D.wallSections || {})[L.id] || {});
    if (ks.length === 1) return wallOne(L, ks[0], secs[0] || {});
    return `<div class="wall-multi">${ks.map((k, i) => wallOne(L, k, secs[i] || {})).join("")}</div>`;
  }
  function wallOne(L, k, sec) {
    const name = D.wallModels[k];
    const said = `${sec.label ? esc(sec.label) : ""}${sec.note ? ` (${esc(sec.note)})` : ""}${sec.quote ? `: “${esc(sec.quote)}”` : ""}`;
    const what = `${sec.label ? `<b>${esc(sec.label)}</b>` : ""}${sec.note ? `<span class="ws-note">: ${esc(sec.note)}</span>` : ""}`;
    if (k === "journey" && sec.row) {
      return `<figure class="wall-spot" aria-label="See it on our wall: journey map. ${said}">
        <div class="th-wrap" aria-hidden="true">${jmThumb(sec.row, sec.stage)}${arrowSVG("jm" + sec.stage, jmArrowTo(sec.row, sec.stage))}</div>
        <figcaption><span class="ws-k">See it on our wall · ${esc(name)}</span><span class="ws-what">${what}</span>${sec.quote ? `<q>${esc(sec.quote)}</q>` : ""}</figcaption>
      </figure>`;
    }
    if (k !== "journey") {
      return `<figure class="wall-spot" aria-label="See it on our wall: ${esc(name)}. ${said}">
        <div class="th-wrap" aria-hidden="true">${THUMB[k] || ""}${arrowSVG(k)}</div>
        <figcaption><span class="ws-k">See it on our wall · ${esc(name)}</span>${sec.who
          ? `<q class="ws-big">${esc(sec.quote)}${sec.gloss ? ` <span class="q-gloss">[${esc(sec.gloss)}]</span>` : ""}</q><span class="ws-who">— ${esc(sec.who)}</span>`
          : `<span class="ws-what">${what}</span>${sec.quote ? `<q>${esc(sec.quote)}</q>` : ""}`}</figcaption>
      </figure>`;
    }
    return `<figure class="wall-map" aria-label="See it on our wall: journey map, stage ${L.n} of 5, ${esc(L.stage)}. ${said}">
      <figcaption><span>See it on our wall</span><b>${esc(name)}</b></figcaption>
      <div class="wm-row"><ol aria-hidden="true">${D.levels.map((s) => `<li class="${s.n < L.n ? "done" : s.n === L.n ? "now" : ""}">${s.n === L.n ? PIN : ""}<i>${s.n}</i><span>${esc(s.short)}</span></li>`).join("")}</ol>
      <p class="wm-now" aria-hidden="true"><span>You’re at stage ${L.n} of 5</span><b>${esc(L.stage)}</b>${sec.label ? `<em><span class="wm-arrow">↑</span> Look at its <b>${esc(sec.label)}</b> row${sec.note ? `: ${esc(sec.note)}` : ""}</em>` : ""}</p></div>
    </figure>`;
  }
  /* Slow, eased page scroll. Stops if the visitor scrolls or clicks themselves. */
  function glideTo(y, ms, delay = 0) {
    if (!ms) { window.scrollTo(0, y); return; }
    let stop = false; const cancel = () => { stop = true; };
    ["wheel", "touchstart", "keydown", "pointerdown"].forEach((ev) => window.addEventListener(ev, cancel, { once: true, passive: true }));
    setTimeout(() => {
      const y0 = window.scrollY, t0 = performance.now(), ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      const step = (now) => {
        if (stop) return;
        const t = Math.min(1, (now - t0) / ms);
        window.scrollTo(0, y0 + (y - y0) * ease(t));
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, delay);
  }
  function showReal(el, id, extra, nextLabel, nextScene, onNext) {
    const q = D.quotes[id]; const L = level(id);
    $$(".real", el).forEach((old) => old.remove()); // never show the same ending twice
    const box = document.createElement("div");
    box.className = "real";
    // ask how the level felt while it's fresh; real managers' feelings are only shown at the end
    const feel = `<div class="feel-now"><span class="fn-q" id="fnq-${id}">${esc((D.feelQuestions || {})[id] || "How did that feel?")}</span>
        <div class="feel-opts" role="radiogroup" aria-labelledby="fnq-${id}">${D.feelings.map((f) => `<input type="radio" name="fn-${id}" id="fn-${id}-${f.id}" value="${f.id}" ${S.feelings[id] === f.id ? "checked" : ""}><label for="fn-${id}-${f.id}"><span aria-hidden="true">${f.icon}</span> ${f.label}</label>`).join("")}</div>
        <span class="fn-opt">optional</span></div>`;
    box.innerHTML = `${feel}<span class="kicker">What real managers told us</span>
      <blockquote>“${q.red ? esc(q.text).replace(esc(q.red), `<span class="q-red">${esc(q.red)}</span>`) : esc(q.text)}${q.gloss ? ` <span class="q-gloss">[${esc(q.gloss)}]</span>` : ""}” <cite>— ${esc(q.who)}</cite></blockquote>
      ${extra || ""}
      <div class="real-foot">${wallMap(L)}
        <button type="button" class="btn btn-primary btn-big" id="nextBtn">${esc(nextLabel)} <span class="arr" aria-hidden="true">→</span></button></div>`;
    el.appendChild(box);
    $$(`input[name="fn-${id}"]`, box).forEach((r) => r.addEventListener("change", () => { S.feelings[id] = r.value; save(); }));
    $("#nextBtn", box).addEventListener("click", async (e) => {
      e.currentTarget.disabled = true;
      if (onNext) await onNext();
      go(nextScene);
    });
    // glide the page down to the card slowly (the browser's own smooth scroll felt like a jump)
    const target = Math.max(0, box.getBoundingClientRect().bottom + window.scrollY - window.innerHeight + 24);
    if (target > window.scrollY) glideTo(target, reduced ? 0 : 1100, reduced ? 0 : 250);
    $("#nextBtn", box).focus({ preventScroll: true });
  }

  /* ---------- illustrations ---------- */
  const laptopSVG = `<svg viewBox="0 0 420 300" role="img" aria-label="A laptop and coffee on a desk">
    <rect x="0" y="230" width="420" height="70" rx="10" fill="#c9b48a"/>
    <rect x="70" y="40" width="250" height="170" rx="12" fill="#22281f"/>
    <rect class="screen-glow" x="82" y="52" width="226" height="146" rx="6" fill="#e4f2e2"/>
    <rect x="96" y="66" width="110" height="10" rx="5" fill="#1f731b"/>
    <g>${[0, 1, 2, 3].map((i) => `<rect x="96" y="${88 + i * 24}" width="190" height="16" rx="4" fill="#fff"/><circle cx="274" cy="${96 + i * 24}" r="5" fill="${["#2e8b3d", "#c0392b", "#e0a800", "#c0392b"][i]}"/>`).join("")}</g>
    <path d="M40 210 H350 L372 232 H18Z" fill="#3a4235"/>
    <rect x="340" y="190" width="40" height="44" rx="6" fill="#fff"/><path d="M380 200 q16 0 16 12 q0 12 -16 12" stroke="#fff" stroke-width="6" fill="none"/>
    <path class="steam" d="M352 180 q-6 -10 0 -20 q6 -10 0 -20" stroke="#9aa596" stroke-width="3" fill="none"/>
    <path class="steam s2" d="M366 180 q-6 -10 0 -20 q6 -10 0 -20" stroke="#9aa596" stroke-width="3" fill="none"/>
    <g class="bubble-cal"><rect x="250" y="8" width="150" height="40" rx="10" fill="#1f731b"/><text x="325" y="33" text-anchor="middle" font-family="system-ui,sans-serif" font-size="14" font-weight="700" fill="#fff">10:30 · Check-in: Sam</text></g>
  </svg>`;

  /* Animated Sam: blinks, talks, and changes expression with the conversation */
  const samFace = `<svg class="sam-face" data-mood="neutral" viewBox="0 0 80 80" aria-hidden="true">
    <circle cx="40" cy="40" r="38" fill="#f6efc0"/>
    <path d="M14 34 Q16 10 40 9 Q64 10 66 34 Q60 22 40 21 Q22 22 14 34Z" fill="#6a5a3c"/>
    <circle cx="40" cy="44" r="24" fill="#e8b98f"/>
    <path class="hair" d="M17 38 Q18 18 40 17 Q62 18 63 38 Q56 26 40 26 Q24 26 17 38Z" fill="#6a5a3c"/>
    <g class="brows"><path d="M27 35 h9" stroke="#4a3b20" stroke-width="2.4" stroke-linecap="round"/><path d="M44 35 h9" stroke="#4a3b20" stroke-width="2.4" stroke-linecap="round"/></g>
    <g class="eyes"><ellipse cx="32" cy="42" rx="2.8" ry="3.2" fill="#22281f"/><ellipse cx="48" cy="42" rx="2.8" ry="3.2" fill="#22281f"/></g>
    <circle cx="27" cy="50" r="3" fill="#e79a86" opacity=".5"/><circle cx="53" cy="50" r="3" fill="#e79a86" opacity=".5"/>
    <path class="m m-neutral" d="M33 55 Q40 58 47 55" stroke="#7a3b2e" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path class="m m-happy" d="M31 53 Q40 62 49 53" stroke="#7a3b2e" stroke-width="2.6" fill="#fff" stroke-linecap="round"/>
    <path class="m m-sheepish" d="M33 57 q3.5 -3 7 0 q3.5 3 7 0" stroke="#7a3b2e" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <ellipse class="m m-open" cx="40" cy="56" rx="4.5" ry="3.6" fill="#7a3b2e"/>
    <rect x="22" y="68" width="36" height="12" rx="6" fill="#1f731b"/>
  </svg>`;

  /* ---------- scenes ---------- */
  const SCENES = {};

  SCENES.title = (el) => {
    el.innerHTML = `<div class="title-wrap">
      <div class="title-copy">
        <span class="level-tag">Horizon Farm Credit · Agricultural Lending</span>
        <h1>A Morning as a Lending Manager</h1>
        <p class="play-time"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5"/><path d="M8 4.5V8l2.5 1.5"/></svg>About 3 minutes</p>
        <button type="button" class="btn btn-primary btn-big" id="play">Let’s begin <span class="arr" aria-hidden="true">→</span></button>
        <p class="recorded">All names and data are fictional. To protect privacy, the dashboard shown is a simplified representation, not the actual system.</p>
      </div>
      <div class="title-stage" id="greeter"></div></div>`;
    const g = window.Office3D.mountGreeter($("#greeter", el), { reduced, say: "Hi, I’m Jordan. Help me get ready for my next lender check-in." });
    $("#play", el).addEventListener("click", () => { g.destroy(); S = fresh(); save(); go("prepare"); });
  };

  SCENES.prepare = (el) => {
    el.innerHTML = levelHead("prepare", "Get ready for your check-in",
      "You’re <strong>Jordan</strong>, an agricultural lending manager. Your check-in with Sam starts in 30 minutes.") +
      `<div class="scene-wide laptop-wrap" id="laptopWrap"></div>`;
    el.classList.add("fit-screen");
    let opened = false;
    const open = () => {
      if (opened) return; opened = true;
      office.skip(); office.lock();
      // make room for the findings card: the office scene eases down so everything stays on screen
      const vp = $(".vp", el);
      vp.style.height = vp.clientHeight + "px";
      el.classList.add("revealed");
      void vp.offsetHeight;
      if (!reduced) vp.style.transition = "height .45s cubic-bezier(.3,.7,.3,1)";
      vp.style.height = "clamp(190px, calc(100dvh - var(--topbar-h, 78px) - 440px), 460px)";
      showReal(el, "prepare", `<p>All three managers we interviewed open the dashboard before their check-ins with loan officers.</p>`, "Zoom into the dashboard", "team", async () => {
        if (reduced) return;
        const w = $("#laptopWrap", el);
        w.scrollIntoView({ behavior: "smooth", block: "center" });
        await wait(400);
        const z = office.zoom();
        await wait(450);
        const flash = document.createElement("div"); flash.className = "flash"; document.body.appendChild(flash);
        await z;
        setTimeout(() => flash.remove(), 700);
      });
    };
    const office = window.Office3D.mount($("#laptopWrap", el), { reduced, fit: 520, overlays: {
      time: "10:00 AM · Tuesday",
      noteTime: "10:30",
      note: "Check-in with Sam",
      say: "Let’s review Sam’s loans before our check-in.",
      action: "Open dashboard",
      onAction: open
    } });
  };

  SCENES.team = (el) => {
    const ME = D.me, SAM = "Sam W.";
    const others = D.managers.filter((m) => m !== ME);
    const mgrOf = {};
    D.others.forEach((n, i) => { mgrOf[n] = others[i % others.length]; });
    D.myTeam.forEach((n) => { mgrOf[n] = ME; });
    const all = [...D.others, ...D.myTeam].sort((a, b) => a.localeCompare(b));
    const pctFor = (n) => (n === SAM ? 50 : 40 + ((n.charCodeAt(0) * 7 + n.length * 13) % 60)); // Sam's 50% matches Levels 3 and 5
    const light = (p) => (p >= 90 ? "green" : p >= 75 ? "yellow" : "red");
    let mgr = null, lender = null, finished = false, round = 1, clicks = 0;
    S.team = Object.assign({ found: [], wrong: 0, hint: false }, S.team || {});

    el.innerHTML = levelHead("team", "Find your team") +
      `<div class="l2-top"><p class="lede">The dashboard shows <strong>everybody</strong>: ${all.length} loan officers. Find Sam, one of your 5.</p>
        <p class="live" id="task2" aria-live="polite">Find Sam W. under Lender. Optional: tick your name under Lending manager first to see just your team.</p>
        <button type="button" class="btn btn-ghost btn-sm" id="hint">Need a hint?</button></div>
      <div class="l2fit">${monitor(`
        <div class="app-bar"><span class="sim">Simulated · Loan dashboard</span><span id="viewing"></span><span class="who">Signed in as <b>${esc(ME)}</b></span></div>
        <div class="app-body l2app">
          <div class="kpi" role="region" aria-label="Loan officers" tabindex="0"><table>
            <thead><tr><th>Loan officer</th><th>Lending manager</th><th>On time</th></tr></thead>
            <tbody id="kpiRows"></tbody></table></div>
          <aside class="slicers" aria-label="Filters">
            <div class="slicer" role="group" aria-labelledby="mgrLbl"><p class="sl-h" id="mgrLbl">Lending manager</p><div class="sl-list" id="mgrList"></div></div>
            <div class="slicer grow" role="group" aria-labelledby="lenLbl"><p class="sl-h" id="lenLbl">Lender <span>(loan officer)</span></p><p class="sl-cue" aria-hidden="true">Tick Sam W.</p><div class="sl-list" id="lenList"></div></div>
          </aside>
        </div>
        <p class="scr-toast" id="toast" aria-live="polite"></p>`)}
      </div>`;
    el.classList.add("fit-screen");
    monitor3d(el);

    const box = (name, label, checked, extra = "") => `<label class="sl-item${checked ? " on" : ""}"${extra}><input type="checkbox" value="${esc(name)}"${checked ? " checked" : ""}${finished ? " disabled" : ""}><span>${label}</span></label>`;
    function render() {
      const team = (n) => !mgr || mgrOf[n] === mgr;
      $("#mgrList", el).innerHTML = box("*", "Select all", !mgr) + [...D.managers].sort((a, b) => a.localeCompare(b)).map((m) => box(m, esc(m) + (m === ME ? ' <i class="you">you</i>' : ""), mgr === m, ` data-m="${esc(m)}"`)).join("");
      $("#lenList", el).innerHTML = all.filter(team).map((n) => box(n, esc(n), lender === n, ` data-l="${esc(n)}"`)).join("");
      const rows = all.filter((n) => team(n) && (!lender || n === lender));
      $("#kpiRows", el).innerHTML = rows.map((n) => { const p = pctFor(n), c = light(p);
        return `<tr class="${n === lender ? "pick" : ""}"><td>${esc(n)}</td><td>${esc(mgrOf[n])}</td><td><span class="kbar"><i class="${c}" style="width:${p}%"></i></span><span class="kpct ${c}">${p}%</span></td></tr>`; }).join("");
      $("#viewing", el).innerHTML = lender ? `Showing: <b>${esc(lender)}</b>` : mgr ? `Showing: <b>${esc(mgr)}’s team · ${rows.length} loan officers</b>` : `Showing: <b>All loan officers · ${all.length}</b> <span class="yours">only 5 are yours</span>`;
      $$("input", el.querySelector(".slicers")).forEach((cb) => cb.addEventListener("change", onPick));
      // the instruction lives on the dashboard: the filter to use next is outlined and cued
      // first pass only: Sam is the goal; filtering by your own name is an optional shortcut
      const guide = !finished && round === 1;
      const lenSl = $$(".slicer", el)[1];
      lenSl.classList.toggle("cue-on", guide);
    }
    const say = (t) => { $("#toast", el).textContent = t; };
    function onPick(e) {
      const v = e.target.value, inMgr = !!e.target.closest("#mgrList");
      clicks++; S.team.clicks = clicks;
      if (inMgr) {
        if (v === "*" || mgr === v) { mgr = null; say("Back to everybody."); }
        else {
          mgr = v;
          if (v === ME) { S.team.method = S.team.method || "manager filter"; $("#task2", el).textContent = "Now tick Sam W. under Lender."; say("Now it’s just your 5 loan officers."); }
          else { S.team.wrong++; say(`That’s ${v}’s team, not yours.`); }
        }
        save(); render();
        const f = $(`#mgrList input[value="${CSS.escape(v)}"]`, el); if (f) f.focus();
        return;
      }
      if (v !== SAM) { S.team.wrong++; save(); say(`${v} isn’t who you’re meeting. Look for Sam W.`); e.target.checked = false; return; }
      lender = SAM; finished = true;
      if (mgr !== ME && round === 1) S.team.method = "scrolled the full list";
      S.team.found = D.myTeam.slice(); save(); render();
      const list = $("#lenList", el), pick = $(`#lenList [data-l="${CSS.escape(SAM)}"]`, el);
      if (pick) list.scrollTop = pick.offsetTop - list.offsetTop - list.clientHeight / 2;
      if (round === 1) {
        say("There’s Sam.");
        if (S.team.seenMonth) { setTimeout(() => finish(false), reduced ? 0 : 700); return; } // the month-later moment shows only once
        setTimeout(reopen, reduced ? 300 : 1100); return;
      }
      S.team.rounds = 2; save();
      $("#task2", el).textContent = "Done: you’re looking at Sam’s loans again.";
      say("Your 5, out of everybody. Again.");
      finish(true);
    }
    function finish(replayed) {
      $("#hint", el).hidden = true;
      const freeze = $(".l2fit", el); freeze.style.height = freeze.offsetHeight + "px";
      el.classList.add("revealed");
      showReal(el, "team", `<p class="tally">${replayed ? "Both times, you" : "You"} saw <strong>${all.length} loan officers</strong> <span class="sim-note">(simulated)</span>. You needed <strong>5</strong>.</p><p>The real one opens on the whole association too <span class="src">(P2-23, P3-21)</span>.</p><p class="idea"><strong>Our idea:</strong> open on your own team.</p>`, "Level 3", "spot");
    }
    /* A quick "next check-in" moment (simulation): the sliders reset, the dashboard is back to all
       loan officers. Repeating the filtering is optional. */
    function reopen() {
      S.team.seenMonth = true; save();
      const scr = $(".mon-screen", el);
      const ov = document.createElement("div");
      ov.className = "reopen month";
      ov.innerHTML = `<div class="reopen-card">
        <svg class="reset-ico" viewBox="0 0 120 84" aria-hidden="true">
          <path class="blob" d="M18 14C34 0 86 -2 104 12s14 46-4 60-66 14-84 0S2 28 18 14z"/>
          <g class="rails"><line x1="22" y1="22" x2="92" y2="22"/><line x1="22" y1="42" x2="92" y2="42"/><line x1="22" y1="62" x2="78" y2="62"/></g>
          <g class="knobs"><circle class="k1" cx="44" cy="22" r="6"/><circle class="k2" cx="80" cy="42" r="6"/><circle class="k3" cx="44" cy="62" r="6"/></g>
          <g class="spin"><path d="M90 56a12 12 0 0 1 20 2"/><path d="M110 70a12 12 0 0 1-20-2"/><path class="tip" d="M110 50v8h-8"/><path class="tip" d="M90 76v-8h8"/></g>
        </svg>
        <div class="rc-text"><span class="kicker">Next check-in <span class="sim">· simulated</span></span>
        <h2>The same steps. Every time.</h2>
        <p>Whenever you want to see Sam’s loans, you have to filter again.</p></div>
        <div class="reopen-btns"><button type="button" class="btn btn-ghost" id="skipAgain">Skip this step</button>
        <button type="button" class="btn btn-primary" id="again">Filter again <span class="arr" aria-hidden="true">→</span></button></div></div>`;
      scr.appendChild(ov);
      $("#task2", el).textContent = "Next check-in (simulated): the dashboard is back to all loan officers. Filter again, or skip this step.";
      say("");
      // after the page turns, the dashboard behind visibly resets to all loan officers
      setTimeout(() => {
        round = 2; mgr = null; lender = null; render();
        $("#lenList", el).scrollTop = 0; $("#mgrList", el).scrollTop = 0;
        const bar = $("#viewing", el); bar.classList.remove("reset-flash"); void bar.offsetWidth; bar.classList.add("reset-flash");
      }, reduced ? 0 : 750);
      const b = $("#again", ov); b.focus({ preventScroll: true });
      b.addEventListener("click", () => {
        S.team.replayed = true; save();
        finished = false; render();
        ov.remove();
        $("#task2", el).textContent = "Find your team again, then tick Sam W.";
        say("All loan officers again. Find your team.");
        const first = $("#mgrList input", el); if (first) first.focus({ preventScroll: true });
      });
      $("#skipAgain", ov).addEventListener("click", () => {
        ov.remove();
        S.team.rounds = 1; S.team.replayed = false; save();
        finish(false);
      });
    }
    render();
    $("#hint", el).addEventListener("click", () => {
      S.team.hint = true; save();
      const target = mgr === ME ? $(`#lenList [data-l="${CSS.escape(SAM)}"]`, el) : $(`#mgrList [data-m="${CSS.escape(ME)}"]`, el);
      if (!target) return;
      target.classList.add("hinted"); target.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
      say(mgr === ME ? "Sam W. is outlined in the Lender list." : "Your name is outlined under Lending manager.");
    });
  };

  SCENES.spot = (el) => {
    el.innerHTML = levelHead("spot", "Sam's loans") +
      `<div class="l2-top"><p class="lede">Sam’s on-time score this month: <span class="score-red">50%</span>. The dashboard flags it red.<br><strong>Which ones would you check before your call with Sam?</strong> Pick any.</p>
        <span class="hint" id="pc" aria-live="polite"></span><button type="button" class="btn btn-primary" id="donePick" disabled>Done choosing</button></div>
      <div class="l2fit">` +
      monitor(`
        <div class="app-bar"><span class="sim">Simulated · Loan tracker</span><span>Loan officer: <b>Sam W.</b> · 8 loans</span></div>
        <div class="app-body mx-body"><div class="mx" role="group" aria-label="Sam's loans: days in each step">
          <div class="mx-row mx-head" aria-hidden="true"><span></span><span>Customer</span>${STAGES.map((st) => `<span>${esc(st)}</span>`).join("")}<span>Elapsed</span><span>Rush</span></div>
          ${D.loans.map((l, i) => {
            const total = l.cells.reduce((a, c) => a + c[0], 0);
            const said = `${l.farm}. ${l.cells.map((c, k) => `${STAGES[k]}: ${c[0]} days, ${LIGHT_TXT[c[1]].toLowerCase()}`).join("; ")}. ${total} days in all${l.rush ? ". Rush" : ""}.`;
            return `<button type="button" class="mx-row pickrow" data-id="${l.id}" aria-pressed="${S.picks.includes(l.id)}" aria-label="${esc(said)}" style="animation-delay:${reduced ? 0 : i * 60}ms">
            <span class="mx-tick" aria-hidden="true"></span><span class="mx-farm">${esc(l.farm)}</span>
            ${STAGES.map((_, k) => { const c = l.cells[k]; return c ? `<span class="mx-c ${c[1]}${reduced ? "" : " unlit"}">${c[0]}<i>${MARK[c[1]]}</i></span>` : `<span class="mx-c"></span>`; }).join("")}
            <span class="mx-el">${total}</span><span class="mx-rush">${l.rush ? `<svg viewBox="0 0 12 14" aria-hidden="true"><path d="M2 1v12M2 1.5h8l-2 3 2 3H2"/></svg>` : ""}</span>
          </button>`; }).join("")}
        </div></div>`) + `</div>`;
    el.classList.add("fit-screen");
    const sync = () => { $("#pc", el).textContent = S.picks.length ? `${S.picks.length} chosen` : ""; $("#donePick", el).disabled = !S.picks.length; };
    $$(".pickrow", el).forEach((b) => b.addEventListener("click", () => {
      if (b.dataset.locked) return;
      const id = b.dataset.id; const on = !S.picks.includes(id);
      S.picks = on ? [...S.picks, id] : S.picks.filter((x) => x !== id);
      b.setAttribute("aria-pressed", String(on));
      save(); sync();
    }));
    sync();
    monitor3d(el);
    if (!reduced) {
      $$(".pickrow", el).forEach((row, i) => setTimeout(() => $$(".mx-c.unlit", row).forEach((c) => c.classList.remove("unlit")), 900 + i * 110));
    }
    $("#donePick", el).addEventListener("click", (e) => {
      e.target.disabled = true; $$(".pickrow", el).forEach((b) => (b.dataset.locked = "1"));
      const freeze = $(".l2fit", el); freeze.style.height = freeze.offsetHeight + "px";
      el.classList.add("revealed");
      const reds = D.loans.filter((l) => l.light === "red").length;
      showReal(el, "spot", `<p class="tally"><strong>${reds} of 8</strong> loans are red, so Sam scores <strong>50%</strong>: with so few loans, each red one costs about 12 points, even when there’s a good reason.</p>`, "Level 4", "investigate");
    });
  };

  SCENES.investigate = (el) => {
    const reds = D.loans.filter((l) => l.light === "red");
    const skipped = reds.filter((l) => !S.picks.includes(l.id)).length;
    const LINK = `<svg class="link-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M6.5 9.5l3-3M7 4.5l1-1a2.8 2.8 0 0 1 4 4l-1 1M9 11.5l-1 1a2.8 2.8 0 0 1-4-4l1-1"/></svg>`;
    el.innerHTML = levelHead("investigate", "Open the case files") +
      `<div class="l2-top"><p class="lede"><strong>Sam’s problem, or a good reason?</strong> Open each red loan’s history to decide.${skipped ? ` <span class="sim-note">(${skipped} you didn’t pick)</span>` : ""}</p></div>
      <div class="l2fit">` +
      monitor(`<div class="app-bar"><span class="sim">Simulated · Loan tracker</span><span>Loan officer: <b>Sam W.</b> · ${reds.length} red loans</span></div>
      <div class="app-body cs-body"><div class="cases">${reds.map((l) => {
        const c = D.cases[l.id], last = l.cells[l.cells.length - 1];
        return `<div class="case" id="case-${l.id}"><div class="case-inner">
          <div class="face front">
            <span class="tab">CASE FILE</span>
            <div><h3>${esc(l.farm)}</h3><p class="small">${esc(l.what)}</p>
              <p class="cs-stat"><span class="mx-c red">${last[0]}<i>✕</i></span> days in ${esc(l.step)}${l.rush ? ` <span class="rushflag" style="position:static">RUSH</span>` : ""}<span class="live"> (late)</span></p></div>
            <button type="button" class="btn btn-primary openbtn" data-open="${l.id}">${LINK} Open loan history</button>
          </div>
          <div class="face back" aria-hidden="true">
            <h3><span class="cs-k">Loan history</span>${esc(l.farm)}</h3>
            <ol class="tl">${c.history.map((h) => { const [day, ...rest] = h.split(" · "); const t = rest.join(" · "), k = t.indexOf(": "); return `<li><b>${esc(day)}</b><span>${k > 0 ? `<strong>${esc(t.slice(0, k))}:</strong> ${esc(t.slice(k + 2))}` : esc(t)}</span></li>`; }).join("")}</ol>
            <div class="verdict" id="v-${l.id}">
              <button type="button" class="btn btn-ghost" data-v="sam" data-id="${l.id}" tabindex="-1">Sam needs to act</button>
              <button type="button" class="btn btn-ghost" data-v="valid" data-id="${l.id}" tabindex="-1">There's a good reason</button>
            </div>
          </div>
        </div></div>`;
      }).join("")}</div></div>`) + `</div>`;
    el.classList.add("fit-screen");
    monitor3d(el);
    // clicking anywhere on a closed folder opens it (the button stays for keyboard users)
    $$(".case .front", el).forEach((f) => f.addEventListener("click", (e) => { if (!e.target.closest("[data-open]")) $("[data-open]", f).click(); }));
    // until it's answered, clicking the open history flips it back to the folder
    $$(".case .back", el).forEach((bk) => bk.addEventListener("click", (e) => {
      const card = bk.closest(".case"), id = card.id.slice(5);
      if (S.verdicts[id] || e.target.closest("button") || !card.classList.contains("open")) return;
      card.classList.remove("open");
      bk.setAttribute("aria-hidden", "true"); $$("[data-v]", bk).forEach((x) => (x.tabIndex = -1));
      const f = $(".front", card); f.removeAttribute("aria-hidden");
      const ob = $("[data-open]", f); ob.tabIndex = 0; ob.focus({ preventScroll: true });
    }));
    $$("[data-open]", el).forEach((b) => b.addEventListener("click", () => {
      const id = b.dataset.open; const card = $("#case-" + id, el);
      card.style.transform = "";
      card.classList.add("open");
      $(".front", card).setAttribute("aria-hidden", "true"); b.tabIndex = -1;
      $(".back", card).removeAttribute("aria-hidden");
      $$("[data-v]", card).forEach((x) => (x.tabIndex = 0));
      setTimeout(() => $("[data-v]", card).focus({ preventScroll: true }), reduced ? 0 : 450);
    }));
    $$("[data-v]", el).forEach((b) => b.addEventListener("click", () => {
      const id = b.dataset.id; const v = b.dataset.v; const c = D.cases[id];
      S.verdicts[id] = v; save();
      $("#case-" + id, el).classList.add("answered");
      const box = $("#v-" + id, el);
      box.outerHTML = `<div class="stamp ${v}" tabindex="-1" id="stamp-${id}">${v === "sam" ? "You said: Sam needs to act" : "You said: good reason"}<small>${esc(c.reveal)}</small></div>`;
      const st = $("#stamp-" + id, el); st.focus({ preventScroll: true });
      answered.add(id);
      if (answered.size === reds.length) finish();
    }));
    /* dashed arrows from the big number up to each card that had a good reason */
    function drawArrows() {
      if (!el.isConnected) { window.removeEventListener("resize", drawArrows); return; }
      const old = $(".good-arrows", el); if (old) old.remove();
      const num = $(".punch .count", el); if (!num) return;
      const base = el.getBoundingClientRect(), n = num.getBoundingClientRect();
      const x0 = n.left + n.width / 2 - base.left, y0 = n.top - base.top + 4;
      const paths = reds.filter((l) => D.cases[l.id].truth === "valid").map((l) => {
        const c = $("#case-" + l.id, el).getBoundingClientRect();
        const x1 = c.left + c.width / 2 - base.left, y1 = c.bottom - base.top + 6;
        const my = (y0 + y1) / 2;
        return `<path d="M${x0} ${y0} C ${x0} ${my}, ${x1} ${my + 30}, ${x1} ${y1}" marker-end="url(#gaHead)"/>`;
      }).join("");
      el.insertAdjacentHTML("beforeend", `<svg class="good-arrows" width="${base.width}" height="${base.height}" aria-hidden="true"><defs><marker id="gaHead" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#2f7a3a"/></marker></defs>${paths}</svg>`);
    }
    const answered = new Set(); let done = false; // count this visit's answers, so coming back doesn't repeat the ending
    function finish() {
      if (done) return; done = true;
      // point at the answer on each card: which had a good reason, which is on Sam
      reds.forEach((l) => {
        const ok = D.cases[l.id].truth === "valid", card = $("#case-" + l.id, el);
        card.classList.add(ok ? "truth-valid" : "truth-sam");
        $(".back .cs-k", card).insertAdjacentHTML("beforeend", ` <span class="truth-tag ${ok ? "valid" : "sam"}">${ok ? "✓ Good reason" : "✕ On Sam"}</span>`);
      });
      const valid = reds.filter((l) => D.cases[l.id].truth === "valid").length;
      const freeze = $(".l2fit", el); freeze.style.height = freeze.offsetHeight + "px";
      el.classList.add("revealed");
      const p = document.createElement("p"); p.className = "punch";
      p.innerHTML = `<span class="count">${reduced ? valid : 0}</span> of ${reds.length} had a good reason. Red says late, not why.`;
      el.appendChild(p);
      if (!reduced) { const c = $(".count", p); let k = 0; const t = setInterval(() => { k++; c.textContent = k; c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump"); if (k >= valid) clearInterval(t); }, 320); }
      p.classList.add("good");
      setTimeout(drawArrows, reduced ? 0 : valid * 320 + 200);
      window.addEventListener("resize", drawArrows);
      showReal(el, "investigate", `<p>To find out why, managers open the loan history, and they value the one-click link to it: “That has absolutely been a huge time savings for us.” <span class="src">(P3-40)</span></p>`, "Level 5", "checkin");
    }
  };

  SCENES.checkin = (el) => {
    el.innerHTML = levelHead("checkin", "The check-in with Sam", "It’s 10:30. Sam joins the video call. <strong>Choose what you say.</strong>") +
      `<div class="l2fit">` + monitor(`<div class="chat">
        <div class="chat-head">${samFace}<div><strong>Sam W.</strong><br><span class="small" style="color:#d9e8d4">Loan officer · simulated conversation</span></div></div>
        <div class="msgs" id="msgs" aria-live="polite"></div>
        <div class="replies" id="replies" hidden></div>
      </div>`, "mon-narrow") + `</div>`;
    el.classList.add("fit-screen");
    monitor3d(el, 2);
    const msgs = $("#msgs", el), replies = $("#replies", el);
    const add = (cls, text) => { const m = document.createElement("div"); m.className = "msg " + cls; m.textContent = text; msgs.appendChild(m); msgs.scrollTop = msgs.scrollHeight; return m; };
    const face = $(".sam-face", el);
    const mood = (m) => { face.dataset.mood = m || "neutral"; };
    async function samSays(text, m) {
      face.classList.add("talking");
      const t = document.createElement("div"); t.className = "typing"; t.setAttribute("aria-label", "Sam is typing"); t.innerHTML = "<i></i><i></i><i></i>";
      msgs.appendChild(t); msgs.scrollTop = msgs.scrollHeight; await wait(900); t.remove(); add("sam", text);
      mood(m); await wait(500); face.classList.remove("talking");
    }
    async function turn(i) {
      if (i >= D.chat.length) {
        await wait(400); add("sys", "✓ Notes saved for next month's check-in");
        replies.hidden = true;
        const freeze = $(".l2fit", el); freeze.style.height = freeze.offsetHeight + "px";
        el.classList.add("revealed");
        showReal(el, "checkin", `<p>This chat is our best guess: managers told us little about the check-in itself, and we didn’t talk to loan officers like Sam.</p>`, "How did it feel?", "feelings");
        return;
      }
      const T = D.chat[i];
      replies.hidden = false;
      replies.innerHTML = `<p>${esc(T.prompt)}</p><div class="reply-opts">${T.options.map((o) => `<button type="button" class="btn" data-o="${o.id}">${esc(o.say)}</button>`).join("")}</div>`;
      $("button", replies).focus({ preventScroll: true });
      $$("button", replies).forEach((b) => b.addEventListener("click", async () => {
        const o = T.options.find((x) => x.id === b.dataset.o);
        S.chat[i] = o.id; save();
        replies.innerHTML = ""; replies.hidden = true;
        add("me", o.say);
        mood("listening");
        await samSays(o.reply, o.mood);
        turn(i + 1);
      }));
    }
    (async () => { add("sys", "10:30 · Video call started"); await samSays("Hi Jordan! Ready when you are.", "happy"); turn(0); })();
  };

  SCENES.feelings = (el) => {
    el.innerHTML = `<span class="level-tag">Reflect</span><h1>How did each level feel? <span class="h1-opt">(optional)</span></h1>
      <div class="feel-wrap"><table class="feel-table"><thead><tr><th scope="col">Level</th><th scope="col">You</th><th scope="col" id="realHead" hidden>Real managers (journey map)</th></tr></thead>
      <tbody>${D.levels.map((L) => `<tr>
        <td>${L.n}. ${esc(L.short)}<br><span class="small">${esc((D.feelQuestions || {})[L.id] || L.stage)}</span></td>
        <td><fieldset style="margin:0"><legend class="live">Level ${L.n}: ${esc((D.feelQuestions || {})[L.id] || "feeling")}</legend><div class="feel-opts">${D.feelings.map((f) => `
          <input type="radio" name="f-${L.id}" id="f-${L.id}-${f.id}" value="${f.id}" ${S.feelings[L.id] === f.id ? "checked" : ""}><label for="f-${L.id}-${f.id}"><span aria-hidden="true">${f.icon}</span> ${f.label}</label>`).join("")}</div></fieldset></td>
        <td class="real-cell" data-l="${L.id}" hidden></td></tr>`).join("")}</tbody></table></div>
      <div class="row-end"><button type="button" class="btn btn-primary" id="compare">Compare with real managers <span class="arr" aria-hidden="true">→</span></button></div>`;
    D.levels.forEach((L) => $$(`input[name="f-${L.id}"]`, el).forEach((r) => r.addEventListener("change", () => { S.feelings[L.id] = r.value; save(); })));
    $("#compare", el).addEventListener("click", (e) => {
      // smooth reveal: keep the first two columns exactly where they are, lay the table out at its final
      // width straight away, and let the wrapper grow to uncover the new column
      const wrap = $(".feel-wrap", el), table = $(".feel-table", wrap), ths = $$("thead th", table);
      const w0 = wrap.offsetWidth, w1 = wrap.parentElement.clientWidth;
      ths[0].style.width = ths[0].offsetWidth + "px"; ths[1].style.width = ths[1].offsetWidth + "px";
      table.style.minWidth = w1 + "px";
      wrap.style.width = w0 + "px";
      $("#realHead", el).hidden = false;
      $$(".real-cell", el).forEach((c, i) => {
        const id = c.dataset.l; const r = D.realFeelings[id];
        c.hidden = false;
        c.innerHTML = `<div class="realcol" style="animation-delay:${reduced ? 0 : 450 + i * 160}ms"><b><span aria-hidden="true">${r.icon}</span> ${esc(r.label)}${r.id && S.feelings[id] === r.id ? `<span class="match same">Same as you</span>` : ""}</b><span>${esc(r.note)}</span></div>`;
      });
      void wrap.offsetWidth;
      wrap.style.width = w1 + "px";
      setTimeout(() => { wrap.classList.add("open"); wrap.style.width = ""; table.style.minWidth = ""; }, reduced ? 0 : 750);
      e.target.outerHTML = `<button type="button" class="btn btn-primary" id="toShare">Finish <span class="arr" aria-hidden="true">→</span></button>`;
      $("#toShare", el).addEventListener("click", () => { S.completed = true; S.completedAt = new Date().toISOString(); save(); go("thanks"); });
      $("#toShare", el).focus({ preventScroll: true });
      announce("Real managers' feelings are now shown beside yours.");
    });
  };

  SCENES.share = (el) => {
    el.innerHTML = `<span class="level-tag">Reflect</span><h1>Share your experience</h1>
      <p class="lede">Everything here is optional. Your answers help us design a better dashboard.</p>
      <div class="share">
        <div class="card">
          <label class="lbl" for="hardest">What was hardest, and what would have made it easier?</label>
          <textarea id="hardest" maxlength="1200">${esc(S.hardest)}</textarea>
          <label class="lbl" for="differs" style="margin-top:1rem">Does anything here differ from real lending work, or from your own experience?</label>
          <textarea id="differs" maxlength="1200">${esc(S.differs)}</textarea>
          <fieldset><legend>Your comments are mostly…</legend><div class="chips">${D.feedbackKinds.map((k) => `<input type="radio" name="kind" id="k-${k.id}" value="${k.id}" ${S.kind === k.id ? "checked" : ""}><label for="k-${k.id}">${esc(k.label)}</label>`).join("")}</div></fieldset>
          <fieldset><legend>I am a…</legend><div class="chips">${D.perspectives.map((p) => `<input type="radio" name="persp" id="p-${p.id}" value="${p.id}" ${S.perspective === p.id ? "checked" : ""}><label for="p-${p.id}">${esc(p.label)}</label>`).join("")}</div></fieldset>
          <div class="row-end"><span class="hint">Saved only on this laptop.</span><button type="button" class="btn btn-primary btn-big" id="finish">Save and finish</button></div>
        </div>
        <div class="card">
          <h2>What real managers experience</h2>
          <ul class="summary">${D.summary.map((s) => `<li><b>${esc(s.kind)}:</b> ${esc(s.text)}</li>`).join("")}</ul>
          <p class="small">From 3 interviews and a survey of 7 lending managers. Sam is imagined: we did not interview loan officers.</p>
        </div>
      </div>`;
    $("#hardest", el).addEventListener("input", (e) => (S.hardest = e.target.value));
    $("#differs", el).addEventListener("input", (e) => (S.differs = e.target.value));
    $$("textarea", el).forEach((t) => t.addEventListener("change", save));
    $$("input[name=kind]", el).forEach((r) => r.addEventListener("change", () => { S.kind = r.value; save(); }));
    $$("input[name=persp]", el).forEach((r) => r.addEventListener("change", () => { S.perspective = r.value; save(); }));
    $("#finish", el).addEventListener("click", () => {
      S.hardest = $("#hardest", el).value; S.differs = $("#differs", el).value;
      S.completed = true; S.completedAt = new Date().toISOString(); save(); go("thanks");
    });
  };

  SCENES.thanks = (el) => {
    // one specific spot to find on each model on the wall, in the order of the levels
    const spots = [
      { lv: 1, name: "Persona", sketch: THUMB.persona, look: "the yellow Dashboard habits panel", q: "Opens the dashboard before check-ins" },
      { lv: 2, name: "Affinity diagram", sketch: THUMB.affinity, look: "the pink Core issue note", q: "I need to reach my team’s loans without sorting through everyone else’s." },
      { lv: 3, name: "Journey map", sketch: jmThumb("pain", 3), look: "Stage 3, the Pain points row", q: "Percentages based on very few loans can make performance look more concerning than it is" },
      { lv: 4, name: "Sequence model", sketch: THUMB.sequence, look: "Breakdown 03", q: "Red shows lateness, not the cause" }
    ];
    el.innerHTML = `<div class="thanks">
      <h1 class="visually-hidden">Thanks for helping Jordan</h1>
      <div class="thanks-top"><div class="thanks-stage" id="bower"></div>
        <div class="thanks-say"><span class="kicker">Before you go</span><p class="thanks-go">Find it on our wall</p>
          <p class="lede">Everything you just played comes from our research. Each card shows one spot to look for.</p></div></div>
      <ol class="find-grid">${spots.map((w) => `<li class="find">
        <span class="find-lv">Level ${w.lv}</span>
        <div class="find-th" aria-hidden="true">${w.sketch}</div>
        <h2>${esc(w.name)}</h2>
        <p class="find-look">Find ${esc(w.look)}</p>
        <q>${esc(w.q)}</q>
      </li>`).join("")}</ol>
      <div class="thanks-end"><button type="button" class="btn btn-primary" id="again">Back to the start <span class="arr" aria-hidden="true">→</span></button></div>
    </div>`;
    const g = window.Office3D.mountGreeter($("#bower", el), { reduced, bow: true, say: "Thanks for helping me get ready for my check-in with Sam!" });
    $("#again", el).addEventListener("click", () => { g.destroy(); newPlayer(); });
  };

  function newPlayer() { if (S) save(); S = null; go("title"); }

  /* ---------- export ---------- */
  const COLS = ["session_id", "started_at", "last_updated", "completed", "perspective", "level", "journey_stage", "item", "response_kind", "response", "comment"];
  function rowsFor(s) {
    const base = { session_id: s.id, started_at: s.startedAt, last_updated: s.updatedAt, completed: s.completed ? "yes" : "no", perspective: labelOf(D.perspectives, s.perspective) || "Not given" };
    const rows = []; const add = (L, o) => rows.push(Object.assign({}, base, { level: L ? `${L.n} ${L.short}` : "Reflect", journey_stage: L ? L.stage : "", item: "", response_kind: "", response: "", comment: "" }, o));
    const t = s.team || {};
    if (t.method || (t.found || []).length || t.wrong) add(level("team"), { item: "Find your team", response_kind: "game_behaviour", response: `${t.method ? "found Sam by " + t.method : "found " + (t.found || []).length + " of 5"}; wrong clicks ${t.wrong || 0}; hint ${t.hint ? "used" : "not used"}${t.clicks ? `; filter clicks ${t.clicks}` : ""}${t.replayed === undefined ? "" : `; replayed next month ${t.replayed ? "yes" : "no (skipped)"}`}` });
    (s.picks || []).forEach((id) => { const l = D.loans.find((x) => x.id === id); add(level("spot"), { item: "Chose to look into", response_kind: "game_choice", response: `${l.farm} (${LIGHT_TXT[l.light]}${l.rush ? ", rush" : ""})` }); });
    Object.entries(s.verdicts || {}).forEach(([id, v]) => { const l = D.loans.find((x) => x.id === id); add(level("investigate"), { item: "Case: " + l.farm, response_kind: "game_choice", response: v === "sam" ? "Sam needs to act" : "There's a good reason", comment: "Story behind it: " + D.cases[id].reveal }); });
    (s.chat || []).forEach((oid, i) => { const o = D.chat[i].options.find((x) => x.id === oid); if (o) add(level("checkin"), { item: D.chat[i].prompt, response_kind: "game_choice", response: o.say }); });
    Object.entries(s.feelings || {}).forEach(([lid, f]) => add(level(lid), { item: "How did this level feel?", response_kind: "feeling", response: labelOf(D.feelings, f), comment: "Journey map feeling: " + D.realFeelings[lid].label }));
    const kind = s.kind || "unspecified";
    if ((s.hardest || "").trim()) add(null, { item: "What was hardest, and what would have made it easier?", response_kind: kind, comment: s.hardest.trim() });
    if ((s.differs || "").trim()) add(null, { item: "Does anything differ from real lending work / your experience?", response_kind: kind, comment: s.differs.trim() });
    if (!rows.length) add(null, { item: "Started, no answers yet", response_kind: "none", response: s.lastScene });
    return rows;
  }
  const cell = (v) => { let t = String(v == null ? "" : v); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
  const toCSV = (ss) => "﻿" + [COLS.join(","), ...ss.flatMap((s) => rowsFor(s).map((r) => COLS.map((c) => cell(r[c])).join(",")))].join("\r\n");
  function download(name, text, type) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  const stamp = () => { const d = new Date(), p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`; };

  function renderFac(msg) {
    const ss = loadStore().sessions; const done = ss.filter((s) => s.completed).length;
    const comments = ss.filter((s) => (s.hardest || "").trim() || (s.differs || "").trim()).length;
    const byP = {}; ss.forEach((s) => { const k = labelOf(D.perspectives, s.perspective) || "Not given"; byP[k] = (byP[k] || 0) + 1; });
    $("#facBody").innerHTML = `
      ${storageOK ? "" : `<p class="warn">This browser is not saving answers. Use a normal (not private) window.</p>`}
      ${msg ? `<p class="ok-msg" role="status">${esc(msg)}</p>` : ""}
      <div class="stats"><div class="stat">Players<b>${ss.length}</b></div><div class="stat">Finished<b>${done}</b></div><div class="stat">Unfinished<b>${ss.length - done}</b></div><div class="stat">Left comments<b>${comments}</b></div></div>
      <p><strong>By role:</strong> ${Object.entries(byP).map(([k, v]) => `${esc(k)} (${v})`).join(" · ") || "none yet"}</p>
      <div class="row-end" style="justify-content:flex-start">
        <button type="button" class="btn btn-primary" id="dlCsv" ${ss.length ? "" : "disabled"}>Download CSV</button>
        <button type="button" class="btn btn-ghost" id="dlJson" ${ss.length ? "" : "disabled"}>Download JSON backup</button>
      </div>
      <p class="small" style="margin-top:.8rem">One row per answer, tagged with level, journey-map stage, role and type (game choice, game behaviour, feeling, reaction or idea, firsthand example, question).
      Answers live only in this browser on this laptop. Starting a new player never deletes them. Export midway and at the end.</p>
      <h3>Delete all answers</h3><p class="small">Only after checking an export. Type DELETE to confirm.</p>
      <div style="display:flex;gap:.5rem;align-items:center"><label for="delC" class="small">Confirmation</label><input id="delC" class="txt" autocomplete="off"><button type="button" class="btn btn-ghost" id="delAll">Delete all</button></div>`;
    const c = $("#dlCsv"); if (c) c.addEventListener("click", () => download(`wallwalk-answers-${stamp()}.csv`, toCSV(loadStore().sessions), "text/csv;charset=utf-8"));
    const j = $("#dlJson"); if (j) j.addEventListener("click", () => download(`wallwalk-answers-${stamp()}.json`, JSON.stringify(loadStore(), null, 2), "application/json"));
    $("#delAll").addEventListener("click", () => {
      if ($("#delC").value.trim() !== "DELETE") { $("#delC").focus(); return; }
      writeStore({ version: 1, sessions: [] }); renderFac("All answers deleted from this browser.");
    });
  }
  function openFac() { renderFac(); const d = $("#facilitator"); if (!d.open) d.showModal(); }

  /* ---------- wiring ---------- */
  $$("dialog [data-close]").forEach((b) => b.addEventListener("click", () => b.closest("dialog").close()));
  $$("dialog").forEach((d) => d.addEventListener("click", (e) => { if (e.target === d) d.close(); }));
  // the focus ring is for keyboard users: hide it while someone is using a mouse or touch
  document.addEventListener("pointerdown", () => document.documentElement.classList.add("using-pointer"), true);
  document.addEventListener("keydown", (e) => { if (["Tab", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Enter", " "].includes(e.key)) document.documentElement.classList.remove("using-pointer"); }, true);
  $("#startOver").addEventListener("click", () => $("#confirmRestart").showModal());
  // the logo goes to the home page; mid-game it asks first, like Start over
  $("#homeBtn").addEventListener("click", () => {
    if (!S) { go("title"); return; }
    if (S.completed || S.test) newPlayer(); else $("#confirmRestart").showModal();
  });
  $("#confirmRestartBtn").addEventListener("click", () => { $("#confirmRestart").close(); newPlayer(); });
  document.addEventListener("keydown", (e) => { if (e.altKey && e.shiftKey && e.code === "KeyF") { e.preventDefault(); openFac(); } });
  const hash = () => { if (location.hash === "#facilitator") { openFac(); history.replaceState(history.state, "", location.pathname + location.search); } };
  // browser Back / Forward: revisit a screen, but never one from an earlier player's session
  window.addEventListener("popstate", (e) => {
    const sc = e.state && e.state.scene;
    if (!sc || !SCENES[sc]) return;
    const ni = NAV.indexOf(sc === "feelings" || sc === "share" ? "reflect" : sc);
    if (sc !== "title" && (!S || (ni >= 0 && ni > (S.reached || 0)))) { go("title"); return; }
    if (sc === "title" && S) { S = null; }
    go(sc, true);
  });
  window.addEventListener("hashchange", hash);
  window.addEventListener("pagehide", save);
  window.__WW_TEST__ = { loadStore };

  /* Testing shortcut: open any level directly, e.g. index.html?level=3 (1-5, or 6 for Reflect).
     These runs are marked as tests and never saved. */
  const jump = parseInt(new URLSearchParams(location.search).get("level"), 10);
  if (jump === NAV.length + 1) { S = fresh(); S.test = true; S.reached = NAV.length - 1; go("thanks"); } // ?level=7: thanks page
  else if (jump >= 1 && jump <= NAV.length) {
    S = fresh(); S.test = true; S.reached = NAV.length - 1;
    const k = NAV[jump - 1]; go(k === "reflect" ? "feelings" : k);
  } else go("title");
  hash();
})();
