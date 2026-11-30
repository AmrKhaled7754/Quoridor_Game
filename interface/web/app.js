// (() => {
//   "use strict";
//
//   const SIZE = 9;
//   const TRAY = 1000;
//   const PAD = 44;
//   const RATIO = 0.2;
//   const CELL = (TRAY - 2 * PAD) / (SIZE + (SIZE - 1) * RATIO);
//   const GROOVE = CELL * RATIO;
//   const PITCH = CELL + GROOVE;
//   const GRID = SIZE * CELL + (SIZE - 1) * GROOVE;
//   const NS = "http://www.w3.org/2000/svg";
//
//   const svg = document.getElementById("board");
//   const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
//
//   const Sound = (() => {
//     let ctx = null;
//     let master = null;
//     let noiseBuffer = null;
//     let on = true;
//     try { on = localStorage.getItem("quoridor.sound") !== "off"; } catch (e) { on = true; }
//
//     const ensure = () => {
//       if (!ctx) {
//         const AC = window.AudioContext || window.webkitAudioContext;
//         if (!AC) return null;
//         ctx = new AC();
//         master = ctx.createGain();
//         master.gain.value = 0.85;
//         master.connect(ctx.destination);
//         noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.25, ctx.sampleRate);
//         const data = noiseBuffer.getChannelData(0);
//         for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
//       }
//       if (ctx.state === "suspended") ctx.resume();
//       return ctx;
//     };
//
//     const tone = (t, { f, to, type = "sine", dur = 0.1, gain = 0.2 }) => {
//       const osc = ctx.createOscillator();
//       const amp = ctx.createGain();
//       osc.type = type;
//       osc.frequency.setValueAtTime(f, t);
//       if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
//       amp.gain.setValueAtTime(0.0001, t);
//       amp.gain.exponentialRampToValueAtTime(gain, t + 0.003);
//       amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
//       osc.connect(amp).connect(master);
//       osc.start(t);
//       osc.stop(t + dur + 0.03);
//     };
//
//     const noise = (t, { dur = 0.03, gain = 0.2, freq = 2000, q = 1 }) => {
//       const src = ctx.createBufferSource();
//       const filter = ctx.createBiquadFilter();
//       const amp = ctx.createGain();
//       src.buffer = noiseBuffer;
//       filter.type = "bandpass";
//       filter.frequency.value = freq;
//       filter.Q.value = q;
//       amp.gain.setValueAtTime(gain, t);
//       amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
//       src.connect(filter).connect(amp).connect(master);
//       src.start(t);
//       src.stop(t + dur + 0.02);
//     };
//
//     const recipes = {
//       step(t) {
//         noise(t, { dur: 0.025, gain: 0.24, freq: 1700, q: 0.9 });
//         tone(t, { f: 430, to: 300, type: "triangle", dur: 0.09, gain: 0.26 });
//         tone(t, { f: 150, to: 90, dur: 0.13, gain: 0.32 });
//       },
//       wall(t) {
//         noise(t, { dur: 0.05, gain: 0.32, freq: 900, q: 0.8 });
//         tone(t, { f: 240, to: 150, type: "triangle", dur: 0.12, gain: 0.28 });
//         tone(t + 0.012, { f: 110, to: 58, dur: 0.24, gain: 0.42 });
//         noise(t + 0.075, { dur: 0.03, gain: 0.12, freq: 2500, q: 1.2 });
//       },
//       nope(t) {
//         tone(t, { f: 170, to: 120, dur: 0.14, gain: 0.14 });
//         tone(t + 0.11, { f: 150, to: 100, dur: 0.14, gain: 0.1 });
//       },
//       click(t) {
//         tone(t, { f: 900, to: 700, type: "triangle", dur: 0.04, gain: 0.1 });
//       },
//       win(t) {
//         [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
//           const last = i === 3;
//           tone(t + i * 0.13, { f, dur: last ? 1.5 : 0.8, gain: 0.17 });
//           tone(t + i * 0.13, { f: f * 2, type: "triangle", dur: last ? 0.9 : 0.4, gain: 0.05 });
//         });
//       },
//       lose(t) {
//         [233.08, 196, 164.81, 130.81].forEach((f, i) => {
//           const last = i === 3;
//           tone(t + i * 0.24, { f, type: "triangle", dur: last ? 1.3 : 0.5, gain: 0.17 });
//         });
//         tone(t + 0.72, { f: 65.4, dur: 1.2, gain: 0.2 });
//       },
//     };
//
//     return {
//       prime: ensure,
//       play(name) {
//         if (!on) return;
//         const c = ensure();
//         if (c) recipes[name](c.currentTime + 0.005);
//       },
//       toggle() {
//         on = !on;
//         try { localStorage.setItem("quoridor.sound", on ? "on" : "off"); } catch (e) { /* storage unavailable */ }
//         return on;
//       },
//       get on() { return on; },
//     };
//   })();
//
//   const el = (name, attrs = {}, parent = null) => {
//     const node = document.createElementNS(NS, name);
//     for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
//     if (parent) parent.appendChild(node);
//     return node;
//   };
//
//   const origin = (r, c) => ({ x: PAD + c * PITCH, y: PAD + r * PITCH });
//   const center = (r, c) => ({ x: PAD + c * PITCH + CELL / 2, y: PAD + r * PITCH + CELL / 2 });
//   const wallBox = ([r, c, o]) => {
//     const { x, y } = origin(r, c);
//     return o === "H"
//       ? { x, y: y + CELL, w: 2 * CELL + GROOVE, h: GROOVE }
//       : { x: x + CELL, y, w: GROOVE, h: 2 * CELL + GROOVE };
//   };
//
//   svg.innerHTML = `
//     <defs>
//       <filter id="grain" x="0" y="0" width="100%" height="100%">
//         <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/>
//         <feColorMatrix values="0 0 0 0 .12  0 0 0 0 .09  0 0 0 0 .04  0 0 0 .13 0"/>
//       </filter>
//       <filter id="wood" x="0" y="0" width="100%" height="100%">
//         <feTurbulence type="fractalNoise" baseFrequency=".004 .16" numOctaves="3" seed="11"/>
//         <feColorMatrix values="0 0 0 0 1  0 0 0 0 .86  0 0 0 0 .62  0 0 0 .5 -.12"/>
//       </filter>
//       <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.2"/></filter>
//       <radialGradient id="pawn1" cx=".36" cy=".3" r=".85">
//         <stop offset="0" stop-color="#56503f"/><stop offset="1" stop-color="#14120d"/>
//       </radialGradient>
//       <radialGradient id="pawn2" cx=".36" cy=".3" r=".85">
//         <stop offset="0" stop-color="#d9674a"/><stop offset="1" stop-color="#7f2517"/>
//       </radialGradient>
//     </defs>`;
//
//   el("rect", { x: 0, y: 0, width: TRAY, height: TRAY, rx: 3, fill: "#24201b" }, svg);
//   el("rect", { x: 0, y: 0, width: TRAY, height: TRAY, rx: 3, filter: "url(#wood)", opacity: 0.27, "pointer-events": "none" }, svg);
//   el("rect", { x: 14, y: 14, width: TRAY - 28, height: TRAY - 28, fill: "none", stroke: "rgba(255,236,200,.16)", "stroke-width": 1.2 }, svg);
//
//   const cellLayer = el("g", {}, svg);
//   for (let r = 0; r < SIZE; r++) {
//     for (let c = 0; c < SIZE; c++) {
//       const { x, y } = origin(r, c);
//       const goal = r === 0 ? " goal-1" : r === SIZE - 1 ? " goal-2" : "";
//       el("rect", { x, y, width: CELL, height: CELL, class: `cell${goal}` }, cellLayer);
//     }
//   }
//   el("rect", { x: PAD, y: PAD, width: GRID, height: GRID, filter: "url(#grain)", class: "tray-grain" }, svg);
//
//   for (let i = 0; i < SIZE; i++) {
//     const rank = el("text", { x: -22, y: center(i, 0).y + 6, "text-anchor": "middle", class: "glyph" }, svg);
//     rank.textContent = String(SIZE - i);
//     const file = el("text", { x: center(0, i).x, y: TRAY + 32, "text-anchor": "middle", class: "glyph" }, svg);
//     file.textContent = "abcdefghi"[i];
//   }
//
//   const wallLayer = el("g", {}, svg);
//   const targetLayer = el("g", {}, svg);
//   const previewLayer = el("g", {}, svg);
//   const pawnLayer = el("g", {}, svg);
//
//   const makeWall = (wall, cls) => {
//     const box = wallBox(wall);
//     const g = el("g", { class: `wall ${cls}`.trim() });
//     el("rect", { x: box.x, y: box.y, width: box.w, height: box.h, rx: 3, class: "body" }, g);
//     const hi = wall[2] === "H"
//       ? { x: box.x + 3, y: box.y + 1.5, width: box.w - 6, height: 1.6 }
//       : { x: box.x + 1.5, y: box.y + 3, width: 1.6, height: box.h - 6 };
//     el("rect", { ...hi, rx: 0.8, class: "hi" }, g);
//     return g;
//   };
//
//   const pawns = {};
//   for (const p of [1, 2]) {
//     const g = el("g", { class: `pawn p${p}` }, pawnLayer);
//     el("ellipse", { cx: 0, cy: CELL * 0.2, rx: CELL * 0.3, ry: CELL * 0.15, class: "shadow", filter: "url(#soft)" }, g);
//     el("circle", { r: CELL * 0.33, fill: `url(#pawn${p})` }, g);
//     el("circle", { r: CELL * 0.2, class: "ring" }, g);
//     el("ellipse", { cx: -CELL * 0.1, cy: -CELL * 0.13, rx: CELL * 0.1, ry: CELL * 0.055, class: "gloss" }, g);
//     pawns[p] = g;
//   }
//
//   const preview = makeWall([0, 0, "H"], "preview");
//   preview.style.display = "none";
//   previewLayer.appendChild(preview);
//
//   const ui = {
//     verdict: document.getElementById("verdict"),
//     numeral: document.getElementById("verdict-numeral"),
//     title: document.getElementById("verdict-title"),
//     detail: document.getElementById("verdict-detail"),
//     again: document.getElementById("again"),
//     review: document.getElementById("review"),
//     sound: document.getElementById("sound"),
//     restart: document.getElementById("restart"),
//     depth: [...document.querySelectorAll(".seg")],
//     players: { 1: document.getElementById("p1"), 2: document.getElementById("p2") },
//   };
//   for (const p of [1, 2]) {
//     const ticks = ui.players[p].querySelector(".ticks");
//     for (let i = 0; i < 10; i++) ticks.appendChild(Object.assign(document.createElement("span"), { className: "tick" }));
//   }
//
//   let state = null;
//   let busy = false;
//   let thinking = false;
//   let legalMoves = new Set();
//   let legalWalls = new Set();
//   const wallEls = new Map();
//   const targetEls = new Map();
//
//   const api = async (path, body) => {
//     const response = await fetch(path, body === undefined
//       ? undefined
//       : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
//     const data = await response.json();
//     if (!response.ok) throw new Error(data.error || response.statusText);
//     return data;
//   };
//
//   const key = (list) => list.join(",");
//   const canPlay = () => state && !busy && state.winner === null && state.turn === state.human;
//
//   function renderPawns() {
//     for (const p of [1, 2]) {
//       const [r, c] = state.pawns[p];
//       const { x, y } = center(r, c);
//       pawns[p].style.transform = `translate(${x}px, ${y}px)`;
//       pawns[p].classList.toggle("win", state.winner === p);
//     }
//   }
//
//   function renderWalls() {
//     const present = new Set(state.walls.map(key));
//     for (const [k, node] of wallEls) {
//       if (!present.has(k)) { node.remove(); wallEls.delete(k); }
//     }
//     const last = state.last && state.last.kind === "wall" && state.last.player !== state.human ? key(state.last.value) : null;
//     for (const wall of state.walls) {
//       const k = key(wall);
//       let node = wallEls.get(k);
//       if (!node) {
//         node = makeWall(wall, "fresh");
//         wallLayer.appendChild(node);
//         wallEls.set(k, node);
//       }
//       node.classList.toggle("last", k === last);
//     }
//   }
//
//   function renderTargets() {
//     targetLayer.replaceChildren();
//     targetEls.clear();
//     legalMoves = new Set();
//     legalWalls = new Set();
//     if (!state.legal) return;
//     legalMoves = new Set(state.legal.moves.map(key));
//     legalWalls = new Set(state.legal.walls.map(key));
//     for (const pos of state.legal.moves) {
//       const { x, y } = origin(pos[0], pos[1]);
//       const mid = center(pos[0], pos[1]);
//       const g = el("g", { class: "target" }, targetLayer);
//       el("rect", { x, y, width: CELL, height: CELL, class: "tint" }, g);
//       el("circle", { cx: mid.x, cy: mid.y, r: CELL * 0.12, class: "dot" }, g);
//       el("circle", { cx: mid.x, cy: mid.y, r: CELL * 0.27, class: "halo" }, g);
//       targetEls.set(key(pos), g);
//     }
//   }
//
//   function renderPanel() {
//     for (const p of [1, 2]) {
//       const box = ui.players[p];
//       const left = state.wallsLeft[p];
//       box.querySelector(".count").textContent = left;
//       box.querySelectorAll(".tick").forEach((tick, i) => tick.classList.toggle("used", i >= left));
//       box.classList.toggle("active", state.winner === null && state.turn === p);
//       box.classList.toggle("winner", state.winner === p);
//     }
//     ui.players[2].querySelector(".role").textContent = thinking ? "Thinking" : "Engine";
//     ui.depth.forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.depth) === state.depth)));
//     ui.sound.textContent = Sound.on ? "Sound on" : "Sound off";
//   }
//
//   function render() {
//     renderPawns();
//     renderWalls();
//     renderTargets();
//     renderPanel();
//     svg.classList.toggle("can-act", false);
//   }
//
//   function apply(next, { instant = false } = {}) {
//     state = next;
//     document.body.classList.toggle("instant", instant);
//     render();
//     if (instant) requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove("instant")));
//   }
//
//   function toBoard(event) {
//     const point = svg.createSVGPoint();
//     point.x = event.clientX;
//     point.y = event.clientY;
//     return point.matrixTransform(svg.getScreenCTM().inverse());
//   }
//
//   function wallAt({ x, y }) {
//     const x0 = PAD + CELL + GROOVE / 2;
//     const y0 = x0;
//     const tol = GROOVE / 2 + CELL * 0.16;
//     const c = Math.round((x - x0) / PITCH);
//     const r = Math.round((y - y0) / PITCH);
//     const dx = Math.abs(x - (x0 + c * PITCH));
//     const dy = Math.abs(y - (y0 + r * PITCH));
//     const insideX = x >= PAD - tol && x <= PAD + GRID + tol;
//     const insideY = y >= PAD - tol && y <= PAD + GRID + tol;
//     const nearV = insideY && c >= 0 && c <= SIZE - 2 && dx < tol;
//     const nearH = insideX && r >= 0 && r <= SIZE - 2 && dy < tol;
//     if (!nearV && !nearH) return null;
//     const vertical = nearV && (!nearH || dx <= dy);
//     const clamp = (v) => Math.min(Math.max(v, 0), SIZE - 2);
//     return [clamp(r), clamp(c), vertical ? "V" : "H"];
//   }
//
//   function cellAt({ x, y }) {
//     const c = Math.floor((x - PAD) / PITCH);
//     const r = Math.floor((y - PAD) / PITCH);
//     if (r < 0 || c < 0 || r >= SIZE || c >= SIZE) return null;
//     if ((x - PAD) - c * PITCH > CELL || (y - PAD) - r * PITCH > CELL) return null;
//     return [r, c];
//   }
//
//   function pick(point) {
//     const wall = wallAt(point);
//     if (wall && legalWalls.has(key(wall))) return { kind: "wall", value: wall };
//     const cell = cellAt(point);
//     if (cell && legalMoves.has(key(cell))) return { kind: "move", value: cell };
//     return null;
//   }
//
//   function clearHover() {
//     preview.style.display = "none";
//     for (const node of targetEls.values()) node.classList.remove("hot");
//     svg.classList.remove("can-act");
//   }
//
//   function showWall(wall, ok) {
//     const box = wallBox(wall);
//     const [body, hi] = preview.children;
//     body.setAttribute("x", box.x); body.setAttribute("y", box.y);
//     body.setAttribute("width", box.w); body.setAttribute("height", box.h);
//     if (wall[2] === "H") {
//       hi.setAttribute("x", box.x + 3); hi.setAttribute("y", box.y + 1.5);
//       hi.setAttribute("width", box.w - 6); hi.setAttribute("height", 1.6);
//     } else {
//       hi.setAttribute("x", box.x + 1.5); hi.setAttribute("y", box.y + 3);
//       hi.setAttribute("width", 1.6); hi.setAttribute("height", box.h - 6);
//     }
//     preview.setAttribute("class", `wall preview ${ok ? "ok" : "bad"}`);
//     preview.style.display = "";
//   }
//
//   function onPointerMove(event) {
//     clearHover();
//     if (!canPlay()) return;
//     const point = toBoard(event);
//     const action = pick(point);
//     if (action && action.kind === "wall") {
//       showWall(action.value, true);
//     } else if (action) {
//       targetEls.get(key(action.value)).classList.add("hot");
//     } else {
//       const candidate = wallAt(point);
//       if (candidate) showWall(candidate, false);
//     }
//     svg.classList.toggle("can-act", action !== null);
//   }
//
//   function onBoardClick(event) {
//     if (!canPlay()) return;
//     const point = toBoard(event);
//     const action = pick(point);
//     if (action) {
//       humanPlay(action);
//     } else if (wallAt(point) || cellAt(point)) {
//       Sound.play("nope");
//     }
//   }
//
//   function playFor(next) {
//     if (next.last) Sound.play(next.last.kind === "wall" ? "wall" : "step");
//   }
//
//   async function humanPlay(action) {
//     busy = true;
//     clearHover();
//     try {
//       const next = await api("/api/move", { move: [action.kind, action.value] });
//       apply(next);
//       playFor(next);
//       await sleep(100);
//       if (next.winner !== null) return finish();
//       await engineTurn();
//     } catch (error) {
//       console.error(error);
//     } finally {
//       busy = false;
//     }
//   }
//
//   async function engineTurn() {
//     thinking = true;
//     renderPanel();
//     const started = performance.now();
//     const next = await api("/api/ai", {});
//     await sleep(Math.max(0, 480 - (performance.now() - started)));
//     thinking = false;
//     apply(next);
//     playFor(next);
//     await sleep(100);
//     if (next.winner !== null) finish();
//   }
//
//   async function finish() {
//     await sleep(500);
//     const won = state.winner === state.human;
//     const mine = Math.ceil(state.plies / 2);
//     ui.verdict.dataset.result = won ? "win" : "lose";
//     ui.numeral.textContent = state.winner === 1 ? "I" : "II";
//     ui.title.textContent = won ? "You won" : "You lost";
//     const left = state.wallsLeft[state.human];
//     ui.detail.textContent = `${mine} ${mine === 1 ? "move" : "moves"} \u00b7 ${left} ${left === 1 ? "wall" : "walls"} left`;
//     ui.verdict.hidden = false;
//     ui.again.focus();
//     Sound.play(won ? "win" : "lose");
//   }
//
//   async function newGame() {
//     if (busy && thinking) return;
//     ui.verdict.hidden = true;
//     busy = true;
//     try {
//       const next = await api("/api/new", {});
//       apply(next, { instant: true });
//     } finally {
//       busy = false;
//     }
//   }
//
//   svg.addEventListener("pointermove", onPointerMove);
//   svg.addEventListener("pointerleave", clearHover);
//   svg.addEventListener("click", onBoardClick);
//   document.addEventListener("pointerdown", () => Sound.prime(), { once: true });
//
//   ui.again.addEventListener("click", () => { Sound.play("click"); newGame(); });
//   ui.review.addEventListener("click", () => { Sound.play("click"); ui.verdict.hidden = true; });
//   ui.restart.addEventListener("click", () => { Sound.play("click"); newGame(); });
//   ui.sound.addEventListener("click", () => {
//     Sound.toggle();
//     Sound.play("click");
//     renderPanel();
//   });
//   ui.depth.forEach((button) => button.addEventListener("click", async () => {
//     Sound.play("click");
//     const next = await api("/api/depth", { depth: Number(button.dataset.depth) });
//     state = { ...state, depth: next.depth };
//     renderPanel();
//   }));
//   document.addEventListener("keydown", (event) => {
//     if (event.key === "Escape" && !ui.verdict.hidden) ui.verdict.hidden = true;
//   });
//
//   (async () => {
//     apply(await api("/api/state"), { instant: true });
//     if (state.winner !== null) {
//       busy = false;
//     } else if (state.turn !== state.human) {
//       busy = true;
//       try { await engineTurn(); } finally { busy = false; }
//     }
//   })().catch(console.error);
// })();



(() => {
  "use strict";

  const SIZE = 9;
  const TRAY = 1000;
  const PAD = 44;
  const RATIO = 0.2;
  const CELL = (TRAY - 2 * PAD) / (SIZE + (SIZE - 1) * RATIO);
  const GROOVE = CELL * RATIO;
  const PITCH = CELL + GROOVE;
  const GRID = SIZE * CELL + (SIZE - 1) * GROOVE;
  const NS = "http://www.w3.org/2000/svg";

  const svg = document.getElementById("board");
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const Sound = (() => {
    let ctx = null;
    let master = null;
    let noiseBuffer = null;
    let on = true;
    try { on = localStorage.getItem("quoridor.sound") !== "off"; } catch (e) { on = true; }

    const ensure = () => {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.85;
        master.connect(ctx.destination);
        noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.25, ctx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    };

    const tone = (t, { f, to, type = "sine", dur = 0.1, gain = 0.2 }) => {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f, t);
      if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
      amp.gain.setValueAtTime(0.0001, t);
      amp.gain.exponentialRampToValueAtTime(gain, t + 0.003);
      amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(amp).connect(master);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    };

    const noise = (t, { dur = 0.03, gain = 0.2, freq = 2000, q = 1 }) => {
      const src = ctx.createBufferSource();
      const filter = ctx.createBiquadFilter();
      const amp = ctx.createGain();
      src.buffer = noiseBuffer;
      filter.type = "bandpass";
      filter.frequency.value = freq;
      filter.Q.value = q;
      amp.gain.setValueAtTime(gain, t);
      amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(filter).connect(amp).connect(master);
      src.start(t);
      src.stop(t + dur + 0.02);
    };

    const recipes = {
      step(t) {
        noise(t, { dur: 0.025, gain: 0.24, freq: 1700, q: 0.9 });
        tone(t, { f: 430, to: 300, type: "triangle", dur: 0.09, gain: 0.26 });
        tone(t, { f: 150, to: 90, dur: 0.13, gain: 0.32 });
      },
      wall(t) {
        noise(t, { dur: 0.05, gain: 0.32, freq: 900, q: 0.8 });
        tone(t, { f: 240, to: 150, type: "triangle", dur: 0.12, gain: 0.28 });
        tone(t + 0.012, { f: 110, to: 58, dur: 0.24, gain: 0.42 });
        noise(t + 0.075, { dur: 0.03, gain: 0.12, freq: 2500, q: 1.2 });
      },
      nope(t) {
        tone(t, { f: 170, to: 120, dur: 0.14, gain: 0.14 });
        tone(t + 0.11, { f: 150, to: 100, dur: 0.14, gain: 0.1 });
      },
      click(t) {
        tone(t, { f: 900, to: 700, type: "triangle", dur: 0.04, gain: 0.1 });
      },
      win(t) {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          const last = i === 3;
          tone(t + i * 0.13, { f, dur: last ? 1.5 : 0.8, gain: 0.17 });
          tone(t + i * 0.13, { f: f * 2, type: "triangle", dur: last ? 0.9 : 0.4, gain: 0.05 });
        });
      },
      lose(t) {
        [233.08, 196, 164.81, 130.81].forEach((f, i) => {
          const last = i === 3;
          tone(t + i * 0.24, { f, type: "triangle", dur: last ? 1.3 : 0.5, gain: 0.17 });
        });
        tone(t + 0.72, { f: 65.4, dur: 1.2, gain: 0.2 });
      },
    };

    return {
      prime: ensure,
      play(name) {
        if (!on) return;
        const c = ensure();
        if (c) recipes[name](c.currentTime + 0.005);
      },
      toggle() {
        on = !on;
        try { localStorage.setItem("quoridor.sound", on ? "on" : "off"); } catch (e) { /* storage unavailable */ }
        return on;
      },
      get on() { return on; },
    };
  })();

  const el = (name, attrs = {}, parent = null) => {
    const node = document.createElementNS(NS, name);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    if (parent) parent.appendChild(node);
    return node;
  };

  const origin = (r, c) => ({ x: PAD + c * PITCH, y: PAD + r * PITCH });
  const center = (r, c) => ({ x: PAD + c * PITCH + CELL / 2, y: PAD + r * PITCH + CELL / 2 });
  const wallBox = ([r, c, o]) => {
    const { x, y } = origin(r, c);
    return o === "H"
      ? { x, y: y + CELL, w: 2 * CELL + GROOVE, h: GROOVE }
      : { x: x + CELL, y, w: GROOVE, h: 2 * CELL + GROOVE };
  };

  svg.innerHTML = `
    <defs>
      <filter id="grain" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/>
        <feColorMatrix values="0 0 0 0 .12  0 0 0 0 .09  0 0 0 0 .04  0 0 0 .13 0"/>
      </filter>
      <filter id="wood" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".004 .16" numOctaves="3" seed="11"/>
        <feColorMatrix values="0 0 0 0 1  0 0 0 0 .86  0 0 0 0 .62  0 0 0 .5 -.12"/>
      </filter>
      <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.2"/></filter>
      <radialGradient id="pawn1" cx=".36" cy=".3" r=".85">
        <stop offset="0" stop-color="#56503f"/><stop offset="1" stop-color="#14120d"/>
      </radialGradient>
      <radialGradient id="pawn2" cx=".36" cy=".3" r=".85">
        <stop offset="0" stop-color="#d9674a"/><stop offset="1" stop-color="#7f2517"/>
      </radialGradient>
    </defs>`;

  el("rect", { x: 0, y: 0, width: TRAY, height: TRAY, rx: 3, fill: "#24201b" }, svg);
  el("rect", { x: 0, y: 0, width: TRAY, height: TRAY, rx: 3, filter: "url(#wood)", opacity: 0.27, "pointer-events": "none" }, svg);
  el("rect", { x: 14, y: 14, width: TRAY - 28, height: TRAY - 28, fill: "none", stroke: "rgba(255,236,200,.16)", "stroke-width": 1.2 }, svg);

  const cellLayer = el("g", {}, svg);
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const { x, y } = origin(r, c);
      const goal = r === 0 ? " goal-1" : r === SIZE - 1 ? " goal-2" : "";
      el("rect", { x, y, width: CELL, height: CELL, class: `cell${goal}` }, cellLayer);
    }
  }
  el("rect", { x: PAD, y: PAD, width: GRID, height: GRID, filter: "url(#grain)", class: "tray-grain" }, svg);

  for (let i = 0; i < SIZE; i++) {
    const rank = el("text", { x: -22, y: center(i, 0).y + 6, "text-anchor": "middle", class: "glyph" }, svg);
    rank.textContent = String(SIZE - i);
    const file = el("text", { x: center(0, i).x, y: TRAY + 32, "text-anchor": "middle", class: "glyph" }, svg);
    file.textContent = "abcdefghi"[i];
  }

  const wallLayer = el("g", {}, svg);
  const targetLayer = el("g", {}, svg);
  const previewLayer = el("g", {}, svg);
  const pawnLayer = el("g", {}, svg);

  const makeWall = (wall, cls) => {
    const box = wallBox(wall);
    const g = el("g", { class: `wall ${cls}`.trim() });
    el("rect", { x: box.x, y: box.y, width: box.w, height: box.h, rx: 3, class: "body" }, g);
    const hi = wall[2] === "H"
      ? { x: box.x + 3, y: box.y + 1.5, width: box.w - 6, height: 1.6 }
      : { x: box.x + 1.5, y: box.y + 3, width: 1.6, height: box.h - 6 };
    el("rect", { ...hi, rx: 0.8, class: "hi" }, g);
    return g;
  };

  const pawns = {};
  for (const p of [1, 2]) {
    const g = el("g", { class: `pawn p${p}` }, pawnLayer);
    el("ellipse", { cx: 0, cy: CELL * 0.2, rx: CELL * 0.3, ry: CELL * 0.15, class: "shadow", filter: "url(#soft)" }, g);
    el("circle", { r: CELL * 0.33, fill: `url(#pawn${p})` }, g);
    el("circle", { r: CELL * 0.2, class: "ring" }, g);
    el("ellipse", { cx: -CELL * 0.1, cy: -CELL * 0.13, rx: CELL * 0.1, ry: CELL * 0.055, class: "gloss" }, g);
    pawns[p] = g;
  }

  const preview = makeWall([0, 0, "H"], "preview");
  preview.style.display = "none";
  previewLayer.appendChild(preview);

  const ui = {
    verdict: document.getElementById("verdict"),
    numeral: document.getElementById("verdict-numeral"),
    title: document.getElementById("verdict-title"),
    detail: document.getElementById("verdict-detail"),
    again: document.getElementById("again"),
    review: document.getElementById("review"),
    sound: document.getElementById("sound"),
    restart: document.getElementById("restart"),
    depth: [...document.querySelectorAll(".seg")],
    players: { 1: document.getElementById("p1"), 2: document.getElementById("p2") },
  };
  for (const p of [1, 2]) {
    const ticks = ui.players[p].querySelector(".ticks");
    for (let i = 0; i < 10; i++) ticks.appendChild(Object.assign(document.createElement("span"), { className: "tick" }));
  }

  let state = null;
  let busy = false;
  let thinking = false;
  let legalMoves = new Set();
  let legalWalls = new Set();
  const wallEls = new Map();
  const targetEls = new Map();

  const api = async (path, body) => {
    const response = await fetch(path, body === undefined
      ? undefined
      : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || response.statusText);
    return data;
  };

  const key = (list) => list.join(",");
  const canPlay = () => state && !busy && state.winner === null && state.turn === state.human;

  function renderPawns() {
    for (const p of [1, 2]) {
      const [r, c] = state.pawns[p];
      const { x, y } = center(r, c);
      pawns[p].style.transform = `translate(${x}px, ${y}px)`;
      pawns[p].classList.toggle("win", state.winner === p);
    }
  }

  function renderWalls() {
    const present = new Set(state.walls.map(key));
    for (const [k, node] of wallEls) {
      if (!present.has(k)) { node.remove(); wallEls.delete(k); }
    }
    const last = state.last && state.last.kind === "wall" && state.last.player !== state.human ? key(state.last.value) : null;
    for (const wall of state.walls) {
      const k = key(wall);
      let node = wallEls.get(k);
      if (!node) {
        node = makeWall(wall, "fresh");
        wallLayer.appendChild(node);
        wallEls.set(k, node);
      }
      node.classList.toggle("last", k === last);
    }
  }

  function renderTargets() {
    targetLayer.replaceChildren();
    targetEls.clear();
    legalMoves = new Set();
    legalWalls = new Set();
    if (!state.legal) return;
    legalMoves = new Set(state.legal.moves.map(key));
    legalWalls = new Set(state.legal.walls.map(key));
    for (const pos of state.legal.moves) {
      const { x, y } = origin(pos[0], pos[1]);
      const mid = center(pos[0], pos[1]);
      const g = el("g", { class: "target" }, targetLayer);
      el("rect", { x, y, width: CELL, height: CELL, class: "tint" }, g);
      el("circle", { cx: mid.x, cy: mid.y, r: CELL * 0.12, class: "dot" }, g);
      el("circle", { cx: mid.x, cy: mid.y, r: CELL * 0.27, class: "halo" }, g);
      targetEls.set(key(pos), g);
    }
  }

  function renderPanel() {
    for (const p of [1, 2]) {
      const box = ui.players[p];
      const left = state.wallsLeft[p];
      box.querySelector(".count").textContent = left;
      box.querySelectorAll(".tick").forEach((tick, i) => tick.classList.toggle("used", i >= left));
      box.classList.toggle("active", state.winner === null && state.turn === p);
      box.classList.toggle("winner", state.winner === p);
    }
    ui.players[2].querySelector(".role").textContent = thinking ? "Thinking" : "Engine";
    ui.depth.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.level === state.level)));
    ui.sound.textContent = Sound.on ? "Sound on" : "Sound off";
  }

  function render() {
    renderPawns();
    renderWalls();
    renderTargets();
    renderPanel();
    svg.classList.toggle("can-act", false);
  }

  function apply(next, { instant = false } = {}) {
    state = next;
    document.body.classList.toggle("instant", instant);
    render();
    if (instant) requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove("instant")));
  }

  function toBoard(event) {
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    return point.matrixTransform(svg.getScreenCTM().inverse());
  }

  function wallAt({ x, y }) {
    const x0 = PAD + CELL + GROOVE / 2;
    const y0 = x0;
    const tol = GROOVE / 2 + CELL * 0.16;
    const c = Math.round((x - x0) / PITCH);
    const r = Math.round((y - y0) / PITCH);
    const dx = Math.abs(x - (x0 + c * PITCH));
    const dy = Math.abs(y - (y0 + r * PITCH));
    const insideX = x >= PAD - tol && x <= PAD + GRID + tol;
    const insideY = y >= PAD - tol && y <= PAD + GRID + tol;
    const nearV = insideY && c >= 0 && c <= SIZE - 2 && dx < tol;
    const nearH = insideX && r >= 0 && r <= SIZE - 2 && dy < tol;
    if (!nearV && !nearH) return null;
    const vertical = nearV && (!nearH || dx <= dy);
    const clamp = (v) => Math.min(Math.max(v, 0), SIZE - 2);
    return [clamp(r), clamp(c), vertical ? "V" : "H"];
  }

  function cellAt({ x, y }) {
    const c = Math.floor((x - PAD) / PITCH);
    const r = Math.floor((y - PAD) / PITCH);
    if (r < 0 || c < 0 || r >= SIZE || c >= SIZE) return null;
    if ((x - PAD) - c * PITCH > CELL || (y - PAD) - r * PITCH > CELL) return null;
    return [r, c];
  }

  function pick(point) {
    const wall = wallAt(point);
    if (wall && legalWalls.has(key(wall))) return { kind: "wall", value: wall };
    const cell = cellAt(point);
    if (cell && legalMoves.has(key(cell))) return { kind: "move", value: cell };
    return null;
  }

  function clearHover() {
    preview.style.display = "none";
    for (const node of targetEls.values()) node.classList.remove("hot");
    svg.classList.remove("can-act");
  }

  function showWall(wall, ok) {
    const box = wallBox(wall);
    const [body, hi] = preview.children;
    body.setAttribute("x", box.x); body.setAttribute("y", box.y);
    body.setAttribute("width", box.w); body.setAttribute("height", box.h);
    if (wall[2] === "H") {
      hi.setAttribute("x", box.x + 3); hi.setAttribute("y", box.y + 1.5);
      hi.setAttribute("width", box.w - 6); hi.setAttribute("height", 1.6);
    } else {
      hi.setAttribute("x", box.x + 1.5); hi.setAttribute("y", box.y + 3);
      hi.setAttribute("width", 1.6); hi.setAttribute("height", box.h - 6);
    }
    preview.setAttribute("class", `wall preview ${ok ? "ok" : "bad"}`);
    preview.style.display = "";
  }

  function onPointerMove(event) {
    clearHover();
    if (!canPlay()) return;
    const point = toBoard(event);
    const action = pick(point);
    if (action && action.kind === "wall") {
      showWall(action.value, true);
    } else if (action) {
      targetEls.get(key(action.value)).classList.add("hot");
    } else {
      const candidate = wallAt(point);
      if (candidate) showWall(candidate, false);
    }
    svg.classList.toggle("can-act", action !== null);
  }

  function onBoardClick(event) {
    if (!canPlay()) return;
    const point = toBoard(event);
    const action = pick(point);
    if (action) {
      humanPlay(action);
    } else if (wallAt(point) || cellAt(point)) {
      Sound.play("nope");
    }
  }

  function playFor(next) {
    if (next.last) Sound.play(next.last.kind === "wall" ? "wall" : "step");
  }

  async function humanPlay(action) {
    busy = true;
    clearHover();
    try {
      const next = await api("/api/move", { move: [action.kind, action.value] });
      apply(next);
      playFor(next);
      await sleep(100);
      if (next.winner !== null) return finish();
      await engineTurn();
    } catch (error) {
      console.error(error);
    } finally {
      busy = false;
    }
  }

  async function engineTurn() {
    thinking = true;
    renderPanel();
    const started = performance.now();
    const next = await api("/api/ai", {});
    await sleep(Math.max(0, 480 - (performance.now() - started)));
    thinking = false;
    apply(next);
    playFor(next);
    await sleep(100);
    if (next.winner !== null) finish();
  }

  async function finish() {
    await sleep(500);
    const won = state.winner === state.human;
    const mine = Math.ceil(state.plies / 2);
    ui.verdict.dataset.result = won ? "win" : "lose";
    ui.numeral.textContent = state.winner === 1 ? "I" : "II";
    ui.title.textContent = won ? "You won" : "You lost";
    const left = state.wallsLeft[state.human];
    ui.detail.textContent = `${mine} ${mine === 1 ? "move" : "moves"} \u00b7 ${left} ${left === 1 ? "wall" : "walls"} left`;
    ui.verdict.hidden = false;
    ui.again.focus();
    Sound.play(won ? "win" : "lose");
  }

  async function newGame() {
    if (busy && thinking) return;
    ui.verdict.hidden = true;
    busy = true;
    try {
      const next = await api("/api/new", {});
      apply(next, { instant: true });
    } finally {
      busy = false;
    }
  }

  svg.addEventListener("pointermove", onPointerMove);
  svg.addEventListener("pointerleave", clearHover);
  svg.addEventListener("click", onBoardClick);
  document.addEventListener("pointerdown", () => Sound.prime(), { once: true });

  ui.again.addEventListener("click", () => { Sound.play("click"); newGame(); });
  ui.review.addEventListener("click", () => { Sound.play("click"); ui.verdict.hidden = true; });
  ui.restart.addEventListener("click", () => { Sound.play("click"); newGame(); });
  ui.sound.addEventListener("click", () => {
    Sound.toggle();
    Sound.play("click");
    renderPanel();
  });
  ui.depth.forEach((button) => button.addEventListener("click", async () => {
    Sound.play("click");
    const next = await api("/api/level", { level: button.dataset.level });
    state = { ...state, level: next.level };
    renderPanel();
  }));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !ui.verdict.hidden) ui.verdict.hidden = true;
  });

  (async () => {
    apply(await api("/api/state"), { instant: true });
    if (state.winner !== null) {
      busy = false;
    } else if (state.turn !== state.human) {
      busy = true;
      try { await engineTurn(); } finally { busy = false; }
    }
  })().catch(console.error);
})();