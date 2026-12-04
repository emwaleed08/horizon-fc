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
  const labelOf = (list, id) => ((list.find((x) => x.id === id) || {}).label) || "";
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
    if (!S) return;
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
      nav.innerHTML = "<ol>" + NAV.map((k, i) => {
        const name = k === "reflect" ? "Reflect" : level(k).short;
        const dot = i < idx ? "✓" : k === "reflect" ? "✎" : level(k).n;
        const sr = k === "reflect" ? "" : `Level ${level(k).n}: `;
        const state = i < idx ? "done" : i === idx ? "now" : "next";
        return `<li class="${state}" ${i === idx ? 'aria-current="step"' : ""}><span class="step"><span class="dot" aria-hidden="true">${dot}</span><span class="lbl"><span class="live">${sr}</span>${esc(name)}${i < idx ? '<span class="live"> (done)</span>' : ""}</span></span></li>`;
      }).join("") + "</ol>";
    }
    $("#startOver").hidden = !S || scene === "title" || scene === "thanks";
    document.body.classList.toggle("on-title", scene === "title");
    document.documentElement.style.setProperty("--topbar-h", $(".topbar").offsetHeight + "px");
    $(".topbar").style.setProperty("--prog", idx < 0 ? (scene === "thanks" ? 1 : 0) : idx / (NAV.length - 1));
  }
  let busy = false;
  async function go(scene) {
    if (busy) return; busy = true;
    if (S) { S.lastScene = scene; save(); }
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
    s.innerHTML = `<div class="splash-card"><span>Level ${L.n}</span><b>${esc(L.short)}</b><i>${esc(L.stage)}</i></div>`;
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
  const stageGuide = () => `<div class="stage-guide"><span class="sg-label">Loan steps</span><ol>${STAGES.map((st, i) => `<li><i aria-hidden="true">${i + 1}</i>${esc(st)}</li>`).join("")}</ol></div>`;
  function stageTrack(step) {
    const at = STAGES.indexOf(step);
    return `<span class="stage-track"><span class="st-pips" aria-hidden="true">${STAGES.map((_, i) => `<i class="${i < at ? "past" : i === at ? "now" : ""}"></i>`).join("")}</span><span class="st-name"><span class="live">Step ${at + 1} of ${STAGES.length}: </span>${esc(step)}</span></span>`;
  }

  function levelHead(id, title, lede, task) {
    const L = level(id);
    return `<span class="level-tag">Level ${L.n} of 5 · ${esc(L.short)}</span>
      <h1>${esc(title)}</h1>${lede ? `<p class="lede">${lede}</p>` : ""}${task ? `<p class="task">${task}</p>` : ""}`;
  }
  function showReal(el, id, extra, nextLabel, nextScene, onNext) {
    const q = D.quotes[id]; const L = level(id);
    const box = document.createElement("div");
    box.className = "real";
    box.innerHTML = `<span class="kicker">What real managers told us</span>
      <blockquote>“${esc(q.text)}”<cite>${esc(q.who)}</cite></blockquote>
      ${extra || ""}
      <p><span class="wallpin">📍 On the wall: Journey map, stage ${L.n} · ${esc(L.stage)}</span></p>
      <div class="row-end"><button type="button" class="btn btn-primary btn-big" id="nextBtn">${esc(nextLabel)} <span class="arr" aria-hidden="true">→</span></button></div>`;
    el.appendChild(box);
    $("#nextBtn", box).addEventListener("click", async (e) => {
      e.currentTarget.disabled = true;
      if (onNext) await onNext();
      go(nextScene);
    });
    box.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "nearest" });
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
        <p class="recorded">Fictional loan data. Your choices and comments stay on this device for our team to review.</p>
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
      showReal(el, "prepare", `<p>All three managers we interviewed use the dashboard to get ready for coaching conversations.</p>`, "Zoom into the dashboard", "team", async () => {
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
    const names = [...D.others.slice(0, 20), D.myTeam[2], ...D.others.slice(20, 31), D.myTeam[0], D.myTeam[4], ...D.others.slice(31), D.myTeam[1], D.myTeam[3]];
    const pctFor = (n) => 40 + ((n.charCodeAt(0) * 7 + n.length * 13) % 60);
    const barCol = (p) => (p >= 90 ? "#2e8b3d" : p >= 75 ? "#e0a800" : "#c0392b");
    el.innerHTML = levelHead("team", "Find your team",
      "The dashboard opens on <strong>everyone in the company</strong>, not just your team.",
      "Click your 5 loan officers. Their names are on your sticky note.") +
      `<div class="l2">
        ${monitor(`
          <div class="app-bar"><span class="sim">Simulated · Loan dashboard</span><span id="viewing">Showing: <b>Whole company (48 loan officers)</b></span></div>
          <div class="app-body"><div class="og" id="og">${names.map((n, i) => {
            const p = pctFor(n);
            return `<button type="button" class="tile" data-name="${esc(n)}" style="animation-delay:${reduced ? 0 : 500 + i * 12}ms" aria-pressed="false">${esc(n)}<span class="bar" aria-hidden="true"><i style="width:${p}%;background:${barCol(p)}"></i></span></button>`;
          }).join("")}</div></div>`)}
        <div>
          <div class="sticky" aria-label="Sticky note: my team"><h2>My team</h2><ul id="note">${D.myTeam.map((n) => `<li data-n="${esc(n)}">${esc(n)}</li>`).join("")}</ul></div>
          <p class="toast" id="toast" aria-live="polite"></p>
          <button type="button" class="btn btn-ghost" id="hint">Need a hint?</button>
        </div>
      </div>`;
    monitor3d(el);
    const done = () => {
      $("#viewing", el).innerHTML = "Showing: <b>My team (5)</b>";
      $$(".tile", el).forEach((t) => { if (!t.classList.contains("found")) { t.classList.add("dim"); t.disabled = true; } });
      $("#hint", el).hidden = true;
      $("#toast", el).textContent = `Found all 5! (${S.team.wrong} wrong click${S.team.wrong === 1 ? "" : "s"})`;
      showReal(el, "team", `<p>Managers filter down to their own team every time they open it. One told us they'd like it to log in "as me" with their team already selected. <strong>Idea we're exploring:</strong> open on your own team automatically.</p>`, "Level 3", "spot");
    };
    $$(".tile", el).forEach((t) => t.addEventListener("click", () => {
      const n = t.dataset.name;
      if (t.classList.contains("found")) return;
      if (D.myTeam.includes(n)) {
        t.classList.add("found"); t.setAttribute("aria-pressed", "true");
        S.team.found.push(n); save();
        $(`#note li[data-n="${CSS.escape(n)}"]`, el).classList.add("got");
        $("#toast", el).textContent = `${n} found · ${S.team.found.length} of 5`;
        if (S.team.found.length === 5) done();
      } else {
        S.team.wrong++; save();
        t.classList.remove("nope"); void t.offsetWidth; t.classList.add("nope");
        $("#toast", el).textContent = `${n} isn't on your team. Keep looking.`;
      }
    }));
    $("#hint", el).addEventListener("click", () => {
      S.team.hint = true; save();
      $$(".tile", el).forEach((t) => { if (D.myTeam.includes(t.dataset.name) && !t.classList.contains("found")) t.style.outline = "3px dashed #1f731b"; });
      $("#toast", el).textContent = "Your team is outlined.";
    });
  };

  SCENES.spot = (el) => {
    el.innerHTML = levelHead("spot", "Sam's loans",
      "Sam has 8 loans in progress. Each one has a light: <strong>green</strong> on time, <strong>yellow</strong> close to late, <strong>red</strong> late. Sam's on-time score this month: <strong>50%</strong>.",
      "Which loans would you look into before the call? Click as many as you like.") +
      monitor(`
        <div class="app-bar"><span class="sim">Simulated · Loan dashboard</span><span>Loan officer: <b>Sam W.</b> · 8 loans</span></div>
        <div class="app-body">${stageGuide()}<div class="board">${D.loans.map((l, i) => `
          <button type="button" class="lc" data-id="${l.id}" aria-pressed="${S.picks.includes(l.id)}" style="animation-delay:${reduced ? 0 : i * 70}ms">
            ${l.rush ? `<span class="rushflag">RUSH</span>` : ""}
            <span class="farm">${esc(l.farm)}</span><span class="what">${esc(l.what)}</span>
            ${stageTrack(l.step)}
            <span class="light-wrap${reduced ? "" : " unlit"}">${lightHTML(l.light)}</span>
            <span class="days">${esc(l.days)}</span>
            <span class="pick">${S.picks.includes(l.id) ? "✓ Looking into it" : "Click to look into it"}</span>
          </button>`).join("")}</div></div>`) +
      `<div class="row-end"><span class="hint" id="pc"></span><button type="button" class="btn btn-primary btn-big" id="donePick" disabled>Done choosing</button></div>`;
    const sync = () => { $("#pc", el).textContent = `${S.picks.length} chosen`; $("#donePick", el).disabled = !S.picks.length; };
    $$(".lc", el).forEach((b) => b.addEventListener("click", () => {
      if (b.dataset.locked) return;
      const id = b.dataset.id; const on = !S.picks.includes(id);
      S.picks = on ? [...S.picks, id] : S.picks.filter((x) => x !== id);
      b.setAttribute("aria-pressed", String(on));
      $(".pick", b).textContent = on ? "✓ Looking into it" : "Click to look into it";
      save(); sync();
    }));
    sync();
    monitor3d(el);
    tilt($$(".lc", el), 6);
    if (!reduced) {
      $$(".light-wrap", el).forEach((w, i) => setTimeout(() => w.classList.remove("unlit"), 1200 + i * 160));
    }
    $("#donePick", el).addEventListener("click", (e) => {
      e.target.disabled = true; $$(".lc", el).forEach((b) => (b.dataset.locked = "1"));
      const reds = D.loans.filter((l) => l.light === "red").length;
      showReal(el, "spot", `<p>Managers scan for red first. ${reds} of Sam's 8 loans are red. But a score built on a handful of loans can look worse than it is.</p>`, "Level 4", "investigate");
    });
  };

  SCENES.investigate = (el) => {
    const reds = D.loans.filter((l) => l.light === "red");
    const skipped = reds.filter((l) => !S.picks.includes(l.id)).length;
    el.innerHTML = levelHead("investigate", "Open the case files",
      `Here are Sam's 4 red loans${skipped ? ` (including ${skipped} you didn't choose)` : ""}. In the real dashboard, one click opens a loan's full history.`,
      "Open each file. Decide: is this Sam's problem, or is there a good reason?") +
      monitor(`<div class="app-bar"><span class="sim">Simulated · Loan dashboard</span><span>Loan history: <b>Sam W.</b> · ${reds.length} red loans</span></div>
      <div class="app-body"><div class="cases">${reds.map((l) => {
        const c = D.cases[l.id];
        return `<div class="case" id="case-${l.id}"><div class="case-inner">
          <div class="face front">
            <span class="tab">CASE FILE</span>
            <div><h3>${esc(l.farm)}</h3><p class="small">${esc(l.what)} · ${esc(l.step)}</p>${lightHTML("red")} ${l.rush ? `<span class="rushflag" style="position:static">RUSH</span>` : ""}</div>
            <button type="button" class="btn btn-primary openbtn" data-open="${l.id}">Open the file</button>
          </div>
          <div class="face back" aria-hidden="true">
            <h3>${esc(l.farm)} · history</h3>
            <ol>${c.history.map((h) => `<li>${esc(h)}</li>`).join("")}</ol>
            <div class="verdict" id="v-${l.id}">
              <button type="button" class="btn btn-ghost" data-v="sam" data-id="${l.id}" tabindex="-1">Sam needs to act</button>
              <button type="button" class="btn btn-ghost" data-v="valid" data-id="${l.id}" tabindex="-1">There's a good reason</button>
            </div>
          </div>
        </div></div>`;
      }).join("")}</div></div>`);
    monitor3d(el);
    tilt($$(".case", el), 5);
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
      const box = $("#v-" + id, el);
      box.outerHTML = `<div class="stamp ${v}" tabindex="-1" id="stamp-${id}">${v === "sam" ? "You said: Sam needs to act" : "You said: good reason"}<small>What was really going on: ${esc(c.reveal)}</small></div>`;
      const st = $("#stamp-" + id, el); st.focus({ preventScroll: true });
      if (Object.keys(S.verdicts).length === reds.length) finish();
    }));
    function finish() {
      const valid = reds.filter((l) => D.cases[l.id].truth === "valid").length;
      const p = document.createElement("p"); p.className = "punch";
      p.innerHTML = `<span class="count">${reduced ? valid : 0}</span> of Sam's ${reds.length} red loans had a reason the light couldn't show.<br>A red light says a loan is late, not why.`;
      el.appendChild(p);
      if (!reduced) { const c = $(".count", p); let k = 0; const t = setInterval(() => { k++; c.textContent = k; c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump"); if (k >= valid) clearInterval(t); }, 320); }
      showReal(el, "investigate", `<p>Managers open the loan history or ask the loan officer to find out. They mentioned valid reasons like rushes, requests that aren't real loans yet, and waiting on permits. Our sequence model calls this: <em>"Red shows lateness, not the cause."</em></p>`, "Level 5", "checkin");
    }
  };

  SCENES.checkin = (el) => {
    el.innerHTML = levelHead("checkin", "The check-in with Sam", "It's 10:30. Sam joins the video call. Choose what you say.") +
      monitor(`<div class="chat">
        <div class="chat-head">${samFace}<div><strong>Sam W.</strong><br><span class="small" style="color:#d9e8d4">Loan officer · simulated conversation</span></div></div>
        <div class="msgs" id="msgs" aria-live="polite"></div>
        <div class="replies" id="replies" hidden></div>
      </div>`, "mon-narrow");
    monitor3d(el, 2);
    const msgs = $("#msgs", el), replies = $("#replies", el);
    const add = (cls, text) => { const m = document.createElement("div"); m.className = "msg " + cls; m.textContent = text; msgs.appendChild(m); return m; };
    const face = $(".sam-face", el);
    const mood = (m) => { face.dataset.mood = m || "neutral"; };
    async function samSays(text, m) {
      face.classList.add("talking");
      const t = document.createElement("div"); t.className = "typing"; t.setAttribute("aria-label", "Sam is typing"); t.innerHTML = "<i></i><i></i><i></i>";
      msgs.appendChild(t); await wait(900); t.remove(); add("sam", text);
      mood(m); await wait(500); face.classList.remove("talking");
    }
    async function turn(i) {
      if (i >= D.chat.length) {
        await wait(400); add("sys", "✓ Notes saved for next month's check-in");
        replies.hidden = true;
        showReal(el, "checkin", `<p>This is the stage we know least about. Our journey map marks it as needing more research, so your thoughts at the end really help.</p>`, "How did it feel?", "feelings");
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
    el.innerHTML = `<span class="level-tag">Reflect</span><h1>How did each level feel?</h1>
      <p class="lede">Pick a feeling for each level. Then compare with how real managers feel at the same stage on our journey map.</p>
      <table class="feel-table"><thead><tr><th scope="col">Level</th><th scope="col">You</th><th scope="col" id="realHead" hidden>Real managers (journey map)</th></tr></thead>
      <tbody>${D.levels.map((L) => `<tr>
        <td>${L.n}. ${esc(L.short)}<br><span class="small">${esc(L.stage)}</span></td>
        <td><fieldset style="margin:0"><legend class="live">Feeling for level ${L.n}</legend><div class="feel-opts">${D.feelings.map((f) => `
          <input type="radio" name="f-${L.id}" id="f-${L.id}-${f.id}" value="${f.id}" ${S.feelings[L.id] === f.id ? "checked" : ""}><label for="f-${L.id}-${f.id}"><span aria-hidden="true">${f.icon}</span> ${f.label}</label>`).join("")}</div></fieldset></td>
        <td class="real-cell" data-l="${L.id}" hidden></td></tr>`).join("")}</tbody></table>
      <div class="row-end"><button type="button" class="btn btn-primary btn-big" id="compare">Compare with real managers</button></div>`;
    D.levels.forEach((L) => $$(`input[name="f-${L.id}"]`, el).forEach((r) => r.addEventListener("change", () => { S.feelings[L.id] = r.value; save(); })));
    $("#compare", el).addEventListener("click", (e) => {
      $("#realHead", el).hidden = false;
      const same = { team: "frustrating", spot: "overwhelming" };
      $$(".real-cell", el).forEach((c, i) => {
        const id = c.dataset.l; const r = D.realFeelings[id];
        c.hidden = false;
        c.innerHTML = `<div class="realcol" style="animation-delay:${reduced ? 0 : i * 180}ms"><b>${esc(r.label)}${same[id] && S.feelings[id] === same[id] ? `<span class="match same">Same as you</span>` : ""}</b><span>${esc(r.note)}</span></div>`;
      });
      e.target.outerHTML = `<button type="button" class="btn btn-primary btn-big" id="toShare">Share your experience <span class="arr" aria-hidden="true">→</span></button>`;
      $("#toShare", el).addEventListener("click", () => go("share"));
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
    el.innerHTML = `<div class="thanks">
      <svg class="check" viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="38"/><path d="M26 43 l11 11 l21 -23"/></svg>
      <h1>Thanks for playing!</h1>
      <p class="lede" style="margin:0 auto 1rem">Your answers are saved on this laptop. Now look at our wall:</p>
      <div class="card" style="text-align:left">
        <ul class="summary">
          <li><b>Journey map:</b> the 5 levels you just played, with real managers' actions, quotes and feelings.</li>
          <li><b>Sequence model:</b> step by step, how managers prepare a check-in and chase a stuck loan.</li>
          <li><b>Affinity diagram:</b> the three needs behind it all.</li>
          <li><b>Persona:</b> who the agricultural lending manager is.</li>
        </ul>
      </div>
      <div class="row-end" style="justify-content:center"><button type="button" class="btn btn-primary btn-big" id="again">Next player</button></div>
    </div>`;
    $("#again", el).addEventListener("click", newPlayer);
  };

  function newPlayer() { if (S) save(); S = null; go("title"); }

  /* ---------- export ---------- */
  const COLS = ["session_id", "started_at", "last_updated", "completed", "perspective", "level", "journey_stage", "item", "response_kind", "response", "comment"];
  function rowsFor(s) {
    const base = { session_id: s.id, started_at: s.startedAt, last_updated: s.updatedAt, completed: s.completed ? "yes" : "no", perspective: labelOf(D.perspectives, s.perspective) || "Not given" };
    const rows = []; const add = (L, o) => rows.push(Object.assign({}, base, { level: L ? `${L.n} ${L.short}` : "Reflect", journey_stage: L ? L.stage : "", item: "", response_kind: "", response: "", comment: "" }, o));
    const t = s.team || {};
    if ((t.found || []).length || t.wrong) add(level("team"), { item: "Find your team", response_kind: "game_behaviour", response: `found ${(t.found || []).length} of 5; wrong clicks ${t.wrong || 0}; hint ${t.hint ? "used" : "not used"}` });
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
  $("#startOver").addEventListener("click", () => $("#confirmRestart").showModal());
  $("#confirmRestartBtn").addEventListener("click", () => { $("#confirmRestart").close(); newPlayer(); });
  document.addEventListener("keydown", (e) => { if (e.altKey && e.shiftKey && e.code === "KeyF") { e.preventDefault(); openFac(); } });
  const hash = () => { if (location.hash === "#facilitator") { openFac(); history.replaceState(null, "", location.pathname + location.search); } };
  window.addEventListener("hashchange", hash);
  window.addEventListener("pagehide", save);
  window.__WW_TEST__ = { loadStore };

  go("title");
  hash();
})();
