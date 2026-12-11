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
  const demoLayer = el("g", { "pointer-events": "none" }, svg);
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
    algos: [...document.querySelectorAll("button[data-algorithm]")],
    heurs: [...document.querySelectorAll("button[data-heuristic]")],
    statsText: document.getElementById("stats-text"),
    howto: document.getElementById("howto"),
    replayOpen: document.getElementById("replay-open"),
    tutorial: document.getElementById("tutorial"),
    tutPos: document.getElementById("tut-pos"),
    tutTitle: document.getElementById("tut-title"),
    tutText: document.getElementById("tut-text"),
    tutDots: document.getElementById("tut-dots"),
    tutBack: document.getElementById("tut-back"),
    tutNext: document.getElementById("tut-next"),
    tutSkip: document.getElementById("tut-skip"),
    replay: document.getElementById("replay"),
    rpPos: document.getElementById("rp-pos"),
    moves: document.getElementById("moves"),
    rpFirst: document.getElementById("rp-first"),
    rpPrev: document.getElementById("rp-prev"),
    rpPlay: document.getElementById("rp-play"),
    rpNext: document.getElementById("rp-next"),
    rpLast: document.getElementById("rp-last"),
    rpSpeed: document.getElementById("rp-speed"),
    rpExit: document.getElementById("rp-exit"),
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
  let mode = "play";        // "play" | "tutorial" | "replay"
  let liveState = null;     // the real game state, saved while a tutorial/replay is on screen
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
  const canPlay = () => state && mode === "play" && !busy && state.winner === null && state.turn === state.human;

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
    const last = state.last && state.last.kind === "wall" && (mode === "replay" || state.last.player !== state.human) ? key(state.last.value) : null;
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
    ui.algos.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.algorithm === state.algorithm)));
    ui.heurs.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.heuristic === state.heuristic)));
    if (state.stats) {
      const st = state.stats;
      const algo = st.algorithm === "minimax" ? "Minimax" : "Alpha-Beta";
      ui.statsText.textContent = `${algo} + ${st.heuristic.toUpperCase()} \u00b7 depth ${st.depth} \u00b7 ${st.nodes.toLocaleString()} nodes \u00b7 ${st.prunes.toLocaleString()} prunes \u00b7 ${st.ms} ms`;
    }
    ui.sound.textContent = Sound.on ? "Sound on" : "Sound off";
    ui.replayOpen.hidden = !(mode === "play" && state.winner !== null && state.history && state.history.length > 0);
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

  /* ====================================================================
     Modes: play · tutorial · replay
     Both tutorial and replay reuse the normal renderer by feeding it a
     synthetic state; the real game is kept in `liveState` and restored.
     ==================================================================== */

  const FILES = "abcdefghi";
  const cellName = ([r, c]) => FILES[c] + (SIZE - r);
  const describeMove = (m) => (m.kind === "move"
    ? cellName(m.value)
    : `wall ${cellName(m.value)}${m.value[2].toLowerCase()}`);

  function setMode(next) {
    mode = next;
    document.body.classList.toggle("mode-tutorial", next === "tutorial");
    document.body.classList.toggle("mode-replay", next === "replay");
    ui.tutorial.hidden = next !== "tutorial";
    ui.replay.hidden = next !== "replay";
    if (next !== "tutorial") demoLayer.replaceChildren();
  }

  async function resume() {
    if (!state || state.winner !== null || state.turn === state.human) return;
    busy = true;
    try { await engineTurn(); } finally { busy = false; }
  }

  /* ---------------------------- tutorial ---------------------------- */

  const TUTORIAL = [
    {
      title: "Reach the other side",
      text: "You are pawn I, the dark one at the bottom. Get it to any square on the highlighted top row before the engine (red) reaches the bottom row.",
      pawns: { 1: [8, 4], 2: [0, 4] },
      goal: [1],
      ring: [1],
    },
    {
      title: "Move one step",
      text: "On your turn you can step one square up, down, left or right. The dotted squares show where you can go \u2014 click one to move.",
      pawns: { 1: [8, 4], 2: [0, 4] },
      targets: [[7, 4], [8, 3], [8, 5]],
    },
    {
      title: "Or build a wall",
      text: "Instead of moving, you can drop a wall into the groove between squares. Each wall is two squares long and you start with 10. Hover over a groove to preview it, click to place it.",
      pawns: { 1: [8, 4], 2: [0, 4] },
      ghost: { wall: [0, 3, "H"], ok: true },
    },
    {
      title: "Walls block pawns",
      text: "Nobody can walk through a wall. Here the dark pawn can't step up, so it has to go around. Use walls to lengthen the engine's path \u2014 it will do the same to you.",
      pawns: { 1: [5, 4], 2: [1, 4] },
      walls: [[4, 3, "H"]],
      targets: [[5, 3], [5, 5], [6, 4]],
    },
    {
      title: "Jump your opponent",
      text: "When the pawns are face to face you may jump straight over the other pawn. If a wall is right behind it, you may step diagonally instead.",
      pawns: { 1: [5, 4], 2: [4, 4] },
      targets: [[3, 4], [5, 3], [5, 5], [6, 4]],
      ring: [2],
    },
    {
      title: "No sealing off",
      text: "A wall is never allowed to cut a pawn off completely \u2014 there must always be a path to the goal. Illegal walls show as a dashed red outline and can't be placed.",
      pawns: { 1: [8, 4], 2: [0, 0] },
      walls: [[0, 0, "V"]],
      ghost: { wall: [1, 0, "H"], ok: false },
    },
    {
      title: "Ready?",
      text: "First pawn to reach the opposite edge wins. Pick a difficulty level on the panel \u2014 Beginner, Intermediate or Expert. Good luck!",
      pawns: { 1: [8, 4], 2: [0, 4] },
      goal: [1, 2],
    },
  ];

  let tutStep = 0;
  for (let i = 0; i < TUTORIAL.length; i++) ui.tutDots.appendChild(document.createElement("i"));

  function renderDemo(step) {
    demoLayer.replaceChildren();
    for (const p of step.goal || []) {
      const r = p === 1 ? 0 : SIZE - 1;
      for (let c = 0; c < SIZE; c++) {
        const { x, y } = origin(r, c);
        el("rect", { x, y, width: CELL, height: CELL, class: `demo-goal g${p}` }, demoLayer);
      }
    }
    for (const [r, c] of step.targets || []) {
      const { x, y } = origin(r, c);
      const mid = center(r, c);
      const g = el("g", { class: "demo-target" }, demoLayer);
      el("rect", { x, y, width: CELL, height: CELL, class: "tint" }, g);
      el("circle", { cx: mid.x, cy: mid.y, r: CELL * 0.12, class: "dot" }, g);
      el("circle", { cx: mid.x, cy: mid.y, r: CELL * 0.27, class: "halo" }, g);
    }
    if (step.ghost) demoLayer.appendChild(makeWall(step.ghost.wall, `preview ${step.ghost.ok ? "ok" : "bad"}`));
    for (const p of step.ring || []) {
      const { x, y } = center(...step.pawns[p]);
      el("circle", { cx: x, cy: y, r: CELL * 0.46, class: "demo-ring" }, demoLayer);
    }
  }

  function showTutorialStep(i, { instant = false } = {}) {
    tutStep = Math.max(0, Math.min(TUTORIAL.length - 1, i));
    const step = TUTORIAL[tutStep];
    const last = tutStep === TUTORIAL.length - 1;
    apply({
      ...liveState,
      pawns: { 1: step.pawns[1].slice(), 2: step.pawns[2].slice() },
      walls: (step.walls || []).map((w) => w.slice()),
      wallsLeft: { 1: 10, 2: 10 },
      turn: liveState.human,
      winner: null,
      last: null,
      legal: null,
    }, { instant });
    renderDemo(step);
    ui.tutPos.textContent = `${tutStep + 1} / ${TUTORIAL.length}`;
    ui.tutTitle.textContent = step.title;
    ui.tutText.textContent = step.text;
    ui.tutDots.querySelectorAll("i").forEach((dot, n) => dot.classList.toggle("on", n <= tutStep));
    ui.tutBack.disabled = tutStep === 0;
    ui.tutNext.textContent = last ? "Start playing" : "Next";
    ui.tutSkip.hidden = last;
  }

  function startTutorial() {
    if (!state || busy || mode !== "play") return;
    liveState = state;
    clearHover();
    ui.verdict.hidden = true;
    setMode("tutorial");
    showTutorialStep(0, { instant: true });
    ui.tutNext.focus();
  }

  function endTutorial() {
    if (mode !== "tutorial") return;
    setMode("play");
    apply(liveState, { instant: true });
    resume();
  }

  function nextTutorial() {
    if (tutStep >= TUTORIAL.length - 1) endTutorial();
    else showTutorialStep(tutStep + 1);
  }

  /* ----------------------------- replay ----------------------------- */

  const SPEEDS = [
    { label: "1\u00d7", ms: 850 },
    { label: "2\u00d7", ms: 420 },
    { label: "0.5\u00d7", ms: 1600 },
  ];
  let rpHistory = [];
  let rpIndex = 0;
  let rpTimer = null;
  let rpSpeed = 0;

  // Rebuild the board as it was after the first `n` plies.
  function replayState(n) {
    const init = liveState.initial;
    const pawns = { 1: init.pawns[1].slice(), 2: init.pawns[2].slice() };
    const left = { 1: init.wallsLeft[1], 2: init.wallsLeft[2] };
    const walls = [];
    for (let i = 0; i < n; i++) {
      const m = rpHistory[i];
      if (m.kind === "move") {
        pawns[m.player] = m.value.slice();
      } else {
        walls.push(m.value.slice());
        left[m.player] -= 1;
      }
    }
    const last = n > 0 ? rpHistory[n - 1] : null;
    const turn = last ? (last.player === 1 ? 2 : 1) : (rpHistory[0] ? rpHistory[0].player : 1);
    const winner = n === rpHistory.length ? liveState.winner : null;
    return { ...liveState, pawns, walls, wallsLeft: left, turn, winner, last, legal: null };
  }

  function buildMoveList() {
    ui.moves.replaceChildren();
    const add = (index, who, label) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.i = String(index);
      const n = document.createElement("span");
      n.className = "n";
      n.textContent = index === 0 ? "\u2013" : String(index);
      const dot = document.createElement("span");
      dot.className = `who p${who}`;
      const text = document.createElement("span");
      text.textContent = label;
      button.append(n, dot, text);
      item.appendChild(button);
      ui.moves.appendChild(item);
    };
    add(0, 0, "Start position");
    rpHistory.forEach((m, i) => {
      const who = m.player === liveState.human ? "You" : "Engine";
      add(i + 1, m.player, `${who} \u00b7 ${describeMove(m)}`);
    });
  }

  function renderReplayBar() {
    const total = rpHistory.length;
    ui.rpPos.textContent = `${rpIndex} / ${total}`;
    ui.moves.querySelectorAll("button").forEach((button) => {
      const on = Number(button.dataset.i) === rpIndex;
      button.classList.toggle("on", on);
      if (on) button.scrollIntoView({ block: "nearest" });
    });
    ui.rpPlay.textContent = rpTimer !== null ? "Pause" : rpIndex >= total ? "Replay" : "Play";
    ui.rpFirst.disabled = rpIndex === 0;
    ui.rpPrev.disabled = rpIndex === 0;
    ui.rpNext.disabled = rpIndex === total;
    ui.rpLast.disabled = rpIndex === total;
    ui.rpSpeed.textContent = SPEEDS[rpSpeed].label;
  }

  function goReplay(i, { instant = false, sound = false } = {}) {
    rpIndex = Math.max(0, Math.min(rpHistory.length, i));
    apply(replayState(rpIndex), { instant });
    if (sound && rpIndex > 0) Sound.play(rpHistory[rpIndex - 1].kind === "wall" ? "wall" : "step");
    renderReplayBar();
  }

  function stopAutoplay() {
    clearTimeout(rpTimer);
    rpTimer = null;
    if (mode === "replay") renderReplayBar();
  }

  function scheduleStep() {
    rpTimer = setTimeout(() => {
      if (mode !== "replay") return;
      goReplay(rpIndex + 1, { sound: true });
      if (rpIndex < rpHistory.length) {
        scheduleStep();
      } else {
        rpTimer = null;
        renderReplayBar();
      }
    }, SPEEDS[rpSpeed].ms);
  }

  function startAutoplay() {
    clearTimeout(rpTimer);
    if (rpIndex >= rpHistory.length) goReplay(0, { instant: true });
    scheduleStep();
    renderReplayBar();
  }

  function manualGo(i) {
    stopAutoplay();
    const single = Math.abs(i - rpIndex) === 1;
    goReplay(i, { instant: !single, sound: single });
  }

  function enterReplay() {
    if (!state || busy || mode !== "play") return;
    if (!state.history || !state.history.length) { ui.verdict.hidden = true; return; }
    liveState = state;
    rpHistory = state.history;
    clearHover();
    ui.verdict.hidden = true;
    setMode("replay");
    buildMoveList();
    goReplay(0, { instant: true });
    startAutoplay();
    ui.rpPlay.focus();
  }

  function exitReplay() {
    if (mode !== "replay") return;
    stopAutoplay();
    setMode("play");
    apply(liveState, { instant: true });
    if (state.winner !== null) {
      ui.verdict.hidden = false;
      ui.again.focus();
    }
  }


  svg.addEventListener("pointermove", onPointerMove);
  svg.addEventListener("pointerleave", clearHover);
  svg.addEventListener("click", onBoardClick);
  document.addEventListener("pointerdown", () => Sound.prime(), { once: true });

  ui.again.addEventListener("click", () => { Sound.play("click"); newGame(); });
  ui.review.addEventListener("click", () => { Sound.play("click"); enterReplay(); });
  ui.replayOpen.addEventListener("click", () => { Sound.play("click"); enterReplay(); });
  ui.howto.addEventListener("click", () => { Sound.play("click"); startTutorial(); });

  ui.tutNext.addEventListener("click", () => { Sound.play("click"); nextTutorial(); });
  ui.tutBack.addEventListener("click", () => { Sound.play("click"); showTutorialStep(tutStep - 1); });
  ui.tutSkip.addEventListener("click", () => { Sound.play("click"); endTutorial(); });

  ui.rpFirst.addEventListener("click", () => { Sound.play("click"); manualGo(0); });
  ui.rpPrev.addEventListener("click", () => manualGo(rpIndex - 1));
  ui.rpNext.addEventListener("click", () => manualGo(rpIndex + 1));
  ui.rpLast.addEventListener("click", () => { Sound.play("click"); manualGo(rpHistory.length); });
  ui.rpPlay.addEventListener("click", () => {
    Sound.play("click");
    if (rpTimer !== null) stopAutoplay(); else startAutoplay();
  });
  ui.rpSpeed.addEventListener("click", () => {
    Sound.play("click");
    rpSpeed = (rpSpeed + 1) % SPEEDS.length;
    if (rpTimer !== null) { clearTimeout(rpTimer); scheduleStep(); }
    renderReplayBar();
  });
  ui.rpExit.addEventListener("click", () => { Sound.play("click"); exitReplay(); });
  ui.moves.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-i]");
    if (button) manualGo(Number(button.dataset.i));
  });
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
  const setEngine = async (algorithm, heuristic) => {
    Sound.play("click");
    const next = await api("/api/engine", { algorithm, heuristic });
    state = { ...state, algorithm: next.algorithm, heuristic: next.heuristic };
    renderPanel();
  };
  ui.algos.forEach((b) => b.addEventListener("click", () => setEngine(b.dataset.algorithm, state.heuristic)));
  ui.heurs.forEach((b) => b.addEventListener("click", () => setEngine(state.algorithm, b.dataset.heuristic)));
  document.addEventListener("keydown", (event) => {
    if (mode === "tutorial") {
      if (event.key === "Escape") endTutorial();
      else if (event.key === "ArrowRight") nextTutorial();
      else if (event.key === "ArrowLeft") showTutorialStep(tutStep - 1);
      return;
    }
    if (mode === "replay") {
      if (event.key === "Escape") exitReplay();
      else if (event.key === "ArrowRight") manualGo(rpIndex + 1);
      else if (event.key === "ArrowLeft") manualGo(rpIndex - 1);
      else if (event.key === "Home") manualGo(0);
      else if (event.key === "End") manualGo(rpHistory.length);
      else if (event.key === " " && !event.target.closest("button")) {
        event.preventDefault();
        if (rpTimer !== null) stopAutoplay(); else startAutoplay();
      }
      return;
    }
    if (event.key === "Escape" && !ui.verdict.hidden) ui.verdict.hidden = true;
  });

  (async () => {
    apply(await api("/api/state"), { instant: true });
    if (state.winner === null && state.plies === 0) startTutorial();
    else await resume();
  })().catch(console.error);
})();