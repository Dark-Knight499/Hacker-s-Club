// The night over the chess castle, and every firework in it. Used by the New Year page.
// Scene(canvas) gives you: start(), stop(), burst(x, y), finale(year), still(). Everything is drawn by hand, no libraries.
window.Scene = (cv, { quiet = false } = {}) => {
  const LIME = "#d4ff3a", BLUE = "#1f3bff", PALE = "#f5ffd6", CORAL = "#ff5a36", SKY = "#8fa4ff", TAU = Math.PI * 2;
  const MIX = [[LIME, PALE], [SKY, "#fff"], [CORAL, "#ffd0a8"], [PALE, LIME], [BLUE, SKY], ["#ff7ac0", PALE]];
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches, ctx = cv.getContext("2d");
  const rnd = (a, b) => a + Math.random() * (b - a), any = a => a[Math.floor(Math.random() * a.length)];
  const make = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };
  let W = 0, H = 0, water = 0, unit = 1, back, dark, lit, front, fx, fc, bits = [], rockets = [], glow = 0, tint = LIME, on = false, raf = 0, last = 0, next = 1, plan = [], zoom = 1, clock = 0, slow = 0, writing = null, sound = null;

  // ---------- drawing the place ----------
  function sky(c) {
    let g = c.createLinearGradient(0, 0, 0, water); g.addColorStop(0, "#01030d"); g.addColorStop(.45, "#060d3a"); g.addColorStop(.8, "#13209a"); g.addColorStop(1, "#4d6bff");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < W * H / 2600; i++) { const y = Math.pow(Math.random(), 1.5) * water * .9; c.globalAlpha = rnd(.15, .9) * (1 - y / water); c.fillStyle = Math.random() < .12 ? LIME : "#fff"; const s = Math.random() < .06 ? 2.4 : rnd(.6, 1.5); c.fillRect(Math.random() * W, y, s, s); }
    c.globalAlpha = 1;
    // The black hole from the landing page, hanging where the moon would be
    const x = W / 2, y = water - unit * 700, R = unit * 205;
    g = c.createRadialGradient(x, y, R * .9, x, y, R * 3.1); g.addColorStop(0, "#5b78ffcc"); g.addColorStop(.25, "#1f3bff70"); g.addColorStop(1, "#1f3bff00"); c.fillStyle = g; c.fillRect(0, 0, W, water);
    c.save(); c.globalCompositeOperation = "lighter"; c.lineCap = "round";
    const disc = (from, to) => { for (let i = 0; i < 70; i++) { const k = i / 70, r = R * (1.35 + k * 1.35); c.strokeStyle = k < .22 ? "#fbffe6" : k < .55 ? LIME : "#5b78ff"; c.globalAlpha = (1 - k) * rnd(.08, .34); c.lineWidth = R * .022; c.beginPath(); c.ellipse(x, y, r, r * .14, -.12, from, to); c.stroke(); } };
    disc(Math.PI, TAU);
    for (let i = 0; i < 46; i++) { const k = i / 46; c.strokeStyle = k < .3 ? "#fbffe6" : k < .66 ? LIME : "#5b78ff"; c.globalAlpha = (1 - k) * .36; c.lineWidth = R * .018; c.beginPath(); c.arc(x, y, R * (1.03 + k * .42), 0, TAU); c.stroke(); }
    c.restore();
    c.fillStyle = "#000"; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill();
    c.save(); c.globalCompositeOperation = "lighter"; disc(0, Math.PI); c.restore();
  }
  // Chess pieces grown into towers. x is from the middle, everything in castle units.
  const T = [
    [-395, 62, 250, "rook", 0], [395, 62, 250, "rook", 0], [-300, 58, 390, "spire", 0], [300, 58, 390, "spire", 0], [-122, 66, 560, "spire", 0], [122, 66, 560, "spire", 0],
    [0, 128, 620, "king", 1], [-212, 84, 400, "bishop", 1], [212, 84, 400, "bishop", 1],
    [-318, 96, 236, "rook", 2], [318, 96, 236, "rook", 2], [-112, 92, 300, "rook", 2], [112, 92, 300, "rook", 2],
  ];
  function castle(c, bright) {
    const X = x => W / 2 + x * unit, Y = y => water - y * unit, u = unit;
    const wall = bright ? [["#5a74ff", "#2b45e8"], ["#4a63f5", "#1f38d8"], ["#3c55ec", "#1329b4"]] : [["#2a3db8", "#14206e"], ["#1c2b93", "#0d1657"], ["#121e70", "#070e3c"]];
    const edge = bright ? "#c6d2ff" : "#5b78ff";
    const round = (x, w, z) => { const g = c.createLinearGradient(X(x - w / 2), 0, X(x + w / 2), 0); g.addColorStop(0, wall[z][1]); g.addColorStop(.32, wall[z][0]); g.addColorStop(1, bright ? wall[z][1] : "#050a2c"); return g; };
    const poly = p => { c.beginPath(); p.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](X(x), Y(y))); c.closePath(); c.fill(); };
    const window_ = (x, y, w, h) => { c.save(); c.shadowColor = LIME; c.shadowBlur = 16 * u; c.fillStyle = bright ? "#fff" : LIME; c.beginPath(); c.moveTo(X(x - w / 2), Y(y)); c.lineTo(X(x - w / 2), Y(y + h)); c.arc(X(x), Y(y + h), w / 2 * u, Math.PI, 0); c.lineTo(X(x + w / 2), Y(y)); c.fill(); c.restore(); };
    const collar = (x, y, w, z) => { c.fillStyle = round(x, w, z); c.beginPath(); c.ellipse(X(x), Y(y), w / 2 * u, 7 * u, 0, 0, TAU); c.fill(); c.strokeStyle = edge; c.globalAlpha = .7; c.lineWidth = 1.6 * u; c.beginPath(); c.ellipse(X(x), Y(y), w / 2 * u, 7 * u, 0, Math.PI, TAU); c.stroke(); c.globalAlpha = 1; };
    const crown = (x, y, w, z) => { c.fillStyle = round(x, w * 1.34, z); poly([[x - w / 2, y - 24], [x - w * .67, y], [x - w * .67, y + 18], [x + w * .67, y + 18], [x + w * .67, y], [x + w / 2, y - 24]]); for (let i = 0; i < 4; i++) { const a = x - w * .67 + i * w * 1.34 / 3.5; poly([[a, y + 16], [a, y + 40], [a + w * .19, y + 40], [a + w * .19, y + 16]]); } c.fillStyle = edge; c.globalAlpha = .8; c.fillRect(X(x - w * .67), Y(y + 1), w * 1.34 * u, 1.6 * u); c.globalAlpha = 1; };
    const layer = z => { for (const [x, w, h, top, at] of T) if (at === z) {
      c.fillStyle = round(x, w, z); poly([[x - w * .56, 0], [x - w / 2, h], [x + w / 2, h], [x + w * .56, 0]]);
      c.strokeStyle = "#ffffff12"; c.lineWidth = u; for (let y = 40; y < h - 30; y += 30) { c.beginPath(); c.ellipse(X(x), Y(y), w / 2 * u, 4 * u, 0, 0, Math.PI); c.stroke(); }
      if (top === "rook") crown(x, h, w, z);
      if (top === "spire") { collar(x, h, w * 1.35, z); c.fillStyle = round(x, w * 1.3, z); poly([[x - w * .66, h], [x - w * .2, h + w * 1.5], [x, h + w * 2.9], [x + w * .2, h + w * 1.5], [x + w * .66, h]]); c.fillStyle = LIME; c.beginPath(); c.arc(X(x), Y(h + w * 2.9), 5 * u, 0, TAU); c.fill(); }
      if (top === "bishop") { collar(x, h, w * 1.45, z); c.fillStyle = round(x, w * 1.1, z); c.beginPath(); c.moveTo(X(x - w * .42), Y(h)); c.bezierCurveTo(X(x - w * .95), Y(h + w * .9), X(x - w * .3), Y(h + w * 1.35), X(x), Y(h + w * 1.75)); c.bezierCurveTo(X(x + w * .3), Y(h + w * 1.35), X(x + w * .95), Y(h + w * .9), X(x + w * .42), Y(h)); c.fill();
        c.strokeStyle = LIME; c.lineWidth = 6 * u; c.lineCap = "round"; c.beginPath(); c.moveTo(X(x + w * .1), Y(h + w * .75)); c.lineTo(X(x + w * .36), Y(h + w * 1.12)); c.stroke(); c.fillStyle = round(x, w * .3, z); c.beginPath(); c.arc(X(x), Y(h + w * 1.83), w * .13 * u, 0, TAU); c.fill(); }
      if (top === "king") { collar(x, h, w * 1.4, z); crown(x, h + 34, w * .84, z); c.fillStyle = round(x, w * .62, z); poly([[x - w * .3, h + 70], [x - w * .34, h + 150], [x + w * .34, h + 150], [x + w * .3, h + 70]]); collar(x, h + 150, w * .84, z); // the pawn, on top of everyone
        c.fillStyle = round(x, w * .5, z); poly([[x - w * .2, h + 150], [x - w * .1, h + 205], [x + w * .1, h + 205], [x + w * .2, h + 150]]); collar(x, h + 204, w * .42, z); const g = c.createRadialGradient(X(x - 9), Y(h + 252), 2 * u, X(x), Y(h + 240), 36 * u); g.addColorStop(0, "#fff"); g.addColorStop(.3, LIME); g.addColorStop(1, "#8fb800"); c.save(); c.shadowColor = LIME; c.shadowBlur = 40 * u; c.fillStyle = g; c.beginPath(); c.arc(X(x), Y(h + 238), 33 * u, 0, TAU); c.fill(); c.restore(); }
      for (let y = z === 1 && x === 0 ? 350 : 90, i = 0; y < h - 60; y += 78, i++) if (w > 70) { window_(x - w * .19, y, 9, 17); window_(x + w * .19, y, 9, 17); } else window_(x, y, 9, 18);
      if (top === "king") { c.save(); c.shadowColor = LIME; c.shadowBlur = 40 * u; c.fillStyle = PALE; c.beginPath(); c.arc(X(0), Y(550), 36 * u, 0, TAU); c.fill(); c.restore(); c.strokeStyle = "#0a1033"; c.lineWidth = 5 * u; c.lineCap = "round"; c.beginPath(); c.moveTo(X(0), Y(550)); c.lineTo(X(0), Y(578)); c.moveTo(X(0), Y(550)); c.lineTo(X(-3), Y(572)); c.stroke(); } // the clock, at midnight
    } };
    const curtain = (a, b, h, z) => { c.fillStyle = wall[z][1]; poly([[a, 0], [a, h], [b, h], [b, 0]]); c.fillStyle = wall[z][1]; for (let x = a; x < b - 8; x += 26) poly([[x, h], [x, h + 15], [x + 15, h + 15], [x + 15, h]]); c.fillStyle = edge; c.globalAlpha = .35; c.fillRect(X(a), Y(h), (b - a) * u, 1.5 * u); c.globalAlpha = 1; };
    layer(0); curtain(-400, 400, 170, 1); layer(1); curtain(-300, 300, 122, 2); layer(2);
    // Gatehouse
    c.fillStyle = round(0, 170, 2); poly([[-85, 0], [-85, 190], [85, 190], [85, 0]]); for (let x = -92; x < 84; x += 41) poly([[x, 186], [x, 216], [x + 24, 216], [x + 24, 186]]);
    c.save(); c.shadowColor = LIME; c.shadowBlur = 50 * u; const g = c.createLinearGradient(0, Y(140), 0, Y(0)); g.addColorStop(0, LIME); g.addColorStop(1, PALE); c.fillStyle = g; c.beginPath(); c.moveTo(X(-44), Y(0)); c.lineTo(X(-44), Y(84)); c.arc(X(0), Y(84), 44 * u, Math.PI, 0); c.lineTo(X(44), Y(0)); c.fill(); c.restore();
    c.fillStyle = "#0a1033"; c.beginPath(); c.arc(X(0), Y(62), 13 * u, 0, TAU); c.fill(); poly([[-8, 52], [-20, 4], [20, 4], [8, 52]]); // someone at the gate
    // Rocks
    c.fillStyle = bright ? "#1329b4" : "#050a2c"; const rock = [[-520, 0]]; for (let x = -500; x <= 500; x += 25) rock.push([x, (Math.abs(x) < 70 ? 2 : 26 + 22 * Math.sin(x * .07) + 14 * Math.sin(x * .19)) * Math.min(1, (520 - Math.abs(x)) / 130)]); rock.push([520, 0]); poly(rock);
  }
  // The chessboard path across the water
  function path(c) {
    const rows = 12, top = 48 * unit, wide = Math.max(W * .46, 330 * unit), at = k => water + (H - water) * k, half = k => top + (wide - top) * k;
    for (let r = 0; r < rows; r++) { const a = Math.pow(r / rows, 2.1), b = Math.pow((r + 1) / rows, 2.1); for (let i = 0; i < 8; i++) { const p = i / 4 - 1, q = (i + 1) / 4 - 1; c.fillStyle = (i + r) % 2 ? "#0a1033" : r < 2 ? LIME : PALE; c.globalAlpha = (i + r) % 2 ? .92 : .9 - b * .35; c.beginPath(); c.moveTo(W / 2 + p * half(a), at(a)); c.lineTo(W / 2 + q * half(a), at(a)); c.lineTo(W / 2 + q * half(b), at(b)); c.lineTo(W / 2 + p * half(b), at(b)); c.fill(); } }
    c.globalAlpha = 1; const g = c.createLinearGradient(0, water, 0, H); g.addColorStop(0, "#03061a00"); g.addColorStop(1, "#03061af2"); c.fillStyle = g; c.fillRect(0, water, W, H - water);
  }
  function size() {
    const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(r.width * d), h = Math.round(r.height * d); if (!w || !h || w === W && h === H) return;
    W = cv.width = w; H = cv.height = h; water = H * .84; unit = Math.min(W / 830, H * .46 / 900);
    back = make(W, H); sky(back.getContext("2d")); dark = make(W, H); castle(dark.getContext("2d"), false); lit = make(W, H); castle(lit.getContext("2d"), true); front = make(W, H); path(front.getContext("2d"));
    fx = make(W, H); fc = fx.getContext("2d"); bits = []; rockets = []; writing = null;
  }

  // ---------- fireworks ----------
  const S = () => Math.min(W, H * 1.1) / 900;
  function add(x, y, vx, vy, life, color, o = {}) { if (bits.length < (slow ? 1300 : 3200)) bits.push({ x, y, vx, vy, life, age: 0, color, size: o.size || 2.2, fall: o.fall ?? 95, drag: o.drag ?? 1.7, wink: o.wink || 0, split: o.split || 0 }); }
  function burst(x, y, kind, power = 1) {
    const s = S() * power, [a, b] = any(MIX), n = Math.round((slow ? 55 : 130) * Math.min(1.3, power)); kind ||= any(["ball", "ball", "ring", "willow", "crackle", "palm", "double"]); glow = Math.min(1, glow + .5 * power); tint = a; boom(x / W, power, kind === "crackle");
    if (kind === "ring") { const t = rnd(0, 3); for (let i = 0; i < n * .7; i++) { const q = i / (n * .7) * TAU, X = Math.cos(q) * 330 * s, Y = Math.sin(q) * 120 * s; add(x, y, X * Math.cos(t) - Y * Math.sin(t), X * Math.sin(t) + Y * Math.cos(t), rnd(1.3, 1.8), a, { size: 2.8 }); } for (let i = 0; i < n * .4; i++) { const q = rnd(0, TAU), v = rnd(40, 150) * s; add(x, y, Math.cos(q) * v, Math.sin(q) * v, rnd(.9, 1.5), b); } return; }
    if (kind === "palm") { for (let i = 0; i < 11; i++) { const q = i / 11 * TAU + rnd(-.1, .1); for (let k = 0; k < 12; k++) { const v = (330 - k * 13) * s; add(x, y, Math.cos(q) * v, Math.sin(q) * v - 40 * s, 2.2 - k * .06, k < 3 ? b : a, { size: 3.4 - k * .16, fall: 170 }); } } return; }
    for (let i = 0; i < n * (kind === "willow" ? 1.2 : 1); i++) { const q = rnd(0, TAU), z = rnd(-1, 1), v = Math.sqrt(1 - z * z) * rnd(.9, 1.06) * (kind === "willow" ? 270 : 390) * s;
      add(x, y, Math.cos(q) * v, Math.sin(q) * v, kind === "willow" ? rnd(2.4, 3.6) : rnd(1.2, 2), kind === "willow" ? any([PALE, "#ffe39a"]) : i % 4 ? a : b, { fall: kind === "willow" ? 130 : 90, drag: kind === "willow" ? 1.35 : 1.8, wink: kind === "willow" ? .5 : .15, split: kind === "crackle" && i % 3 === 0 ? 1 : 0, size: rnd(1.8, 3) });
      if (kind === "double" && i % 2) add(x, y, Math.cos(q) * v * .45, Math.sin(q) * v * .45, rnd(1, 1.5), CORAL); }
  }
  function rocket(x, y, kind, power, from = W / 2 + rnd(-380, 380) * unit) { const time = rnd(.85, 1.1), start = water - rnd(150, 380) * unit; rockets.push({ sx: from, sy: start, x, y, time, age: 0, kind, power }); hiss(x / W); }
  // The year, written in sparks
  function write(text) {
    const c = make(600, 190), g = c.getContext("2d"); g.font = '900 178px "Mona Sans Variable","Arial Black",sans-serif'; if ("fontStretch" in g) g.fontStretch = "expanded"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 300, 100, 590);
    const d = g.getImageData(0, 0, 600, 190).data, dots = [], gap = slow ? 11 : 8; for (let y = 0; y < 190; y += gap) for (let x = 0; x < 600; x += gap) if (d[(y * 600 + x) * 4 + 3] > 120) dots.push([x / 600 - .5, (y - 95) / 600]);
    const w = Math.min(W * .94, H * .86), cy = Math.max(H * .15, w * .2); writing = { age: 0, dots: dots.map(([x, y]) => ({ x: W / 2 + x * w, y: cy + y * w, d: rnd(0, .35), c: Math.random() < .25 ? "#fff" : LIME })), r: w / 600 * gap * .36, cy }; glow = 1; tint = LIME; boom(.5, 1.7, true);
  }

  // ---------- sound, made from noise so there's nothing to download ----------
  function listen() { if (quiet || sound) { sound && sound.a.resume().catch(() => {}); return; } try { const a = new (window.AudioContext || window.webkitAudioContext)(), n = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const out = a.createGain(); out.gain.value = 0; const press = a.createDynamicsCompressor(); out.connect(press); press.connect(a.destination); sound = { a, n, out }; } catch {} }
  function noise(type, freq, end, vol, len, pan, wait = 0) { if (!sound || sound.a.state !== "running" || !sound.out.gain.value) return; const { a, n, out } = sound, t = a.currentTime + wait, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = n; f.type = type; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(end, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f); f.connect(g); if (a.createStereoPanner) { const p = a.createStereoPanner(); p.pan.value = pan * 1.4 - .7; g.connect(p); p.connect(out); } else g.connect(out); s.start(t, Math.random()); s.stop(t + len); }
  const boom = (x, p, crackle) => { noise("lowpass", 420, 45, Math.min(1, .75 * p), 1.1, x, .08); if (crackle) for (let i = 0; i < 9; i++) noise("highpass", 3200, 2600, .12, .06, x, .5 + Math.random() * .9); };
  const hiss = x => noise("bandpass", 700, 2400, .05, .8, x);
  const hear = v => { listen(); if (sound) sound.out.gain.value = v; };

  // ---------- every frame ----------
  function step(dt) {
    clock += dt; glow = Math.max(0, glow - dt * 1.5);
    if (plan.length) while (plan.length && plan[0][0] <= clock) plan.shift()[1]();
    else if (clock > next) { next = clock + (rnd(...(live ? [.9, 1.9] : [3.2, 5.5]))); rocket(W * rnd(.12, .88), H * rnd(.2, .5), null, live ? rnd(.6, 1) : rnd(.35, .55)); }
    for (const r of rockets) { r.age += dt; const k = Math.min(1, r.age / r.time), e = 1 - Math.pow(1 - k, 2.2); r.px = r.sx + (r.x - r.sx) * e; r.py = r.sy + (r.y - r.sy) * e; if (Math.random() < .8) add(r.px + rnd(-1, 1), r.py, rnd(-14, 14), rnd(20, 60), rnd(.25, .5), PALE, { size: 1.7 }); if (k >= 1) { r.done = true; burst(r.x, r.y, r.kind, r.power); } }
    rockets = rockets.filter(r => !r.done);
    const s = S(); for (const p of bits) { p.age += dt; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy = p.vy * d + p.fall * s * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.split && p.age > p.life * .75) { p.split = 0; for (let i = 0; i < 5; i++) add(p.x, p.y, rnd(-90, 90) * s, rnd(-90, 90) * s, rnd(.2, .5), "#fff", { size: 1.6, wink: .6 }); } }
    bits = bits.filter(p => p.age < p.life && p.y < water);
    fc.globalCompositeOperation = "destination-out"; fc.globalAlpha = 1; fc.fillStyle = `rgba(0,0,0,${1 - Math.exp(-dt * 8.5)})`; fc.fillRect(0, 0, W, H); fc.globalCompositeOperation = "lighter";
    for (const p of bits) { const k = 1 - p.age / p.life; if (p.wink && Math.random() < p.wink * (1 - k)) continue; fc.globalAlpha = Math.min(1, k * 1.6); fc.fillStyle = p.color; const z = p.size * Math.max(.7, s) * (.5 + k * .5); fc.fillRect(p.x - z / 2, p.y - z / 2, z, z); }
    if (writing) { const w = writing; w.age += dt; if (w.age > 6) { for (const d of w.dots) add(d.x, d.y, rnd(-26, 26), rnd(-30, 20), rnd(.9, 2), d.c, { fall: 120, wink: .3, size: 2.6 }); writing = null; } }
  }
  function paint() {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; ctx.fillStyle = "#03061a"; ctx.fillRect(0, 0, W, H);
    const z = zoom; ctx.setTransform(z, 0, 0, z, W / 2 * (1 - z), water * (1 - z)); ctx.drawImage(back, 0, 0);
    ctx.globalCompositeOperation = "lighter"; ctx.drawImage(fx, 0, 0);
    if (glow > .02) { ctx.globalAlpha = glow * .16; ctx.fillStyle = tint; ctx.fillRect(0, 0, W, water); ctx.globalAlpha = 1; }
    ctx.globalCompositeOperation = "source-over"; ctx.drawImage(dark, 0, 0); if (glow > .02) { ctx.globalAlpha = Math.min(.85, glow); ctx.drawImage(lit, 0, 0); ctx.globalAlpha = 1; }
    // The water repeats the sky
    const h = H - water; ctx.save(); ctx.beginPath(); ctx.rect(0, water, W, h); ctx.clip(); ctx.fillStyle = "#050b30"; ctx.fillRect(0, water, W, h); ctx.translate(0, water * 2); ctx.scale(1, -1); ctx.globalAlpha = .62; for (const l of [back, dark]) ctx.drawImage(l, 0, water - h * 2.6, W, h * 2.6, 0, water - h, W, h); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = .8; ctx.drawImage(fx, 0, water - h * 5, W, h * 5, 0, water - h, W, h); ctx.restore();
    ctx.globalAlpha = .16; ctx.fillStyle = "#c6d2ff"; for (let i = 0; i < 26; i++) { const y = water + h * Math.pow(i / 26, 1.7), l = W * (.05 + .1 * ((i * 37 % 10) / 10)); ctx.fillRect((i * 263 % 100) / 100 * W + Math.sin(clock * .9 + i) * 14 - l / 2, y, l, 1 + i / 14); } ctx.globalAlpha = 1;
    ctx.drawImage(front, 0, 0); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = "lighter";
    if (writing) { const w = writing; for (const d of w.dots) { const k = Math.max(0, Math.min(1, (w.age - d.d) / .8)), e = 1 - Math.pow(1 - k, 3), a = w.age > 1.4 && Math.random() < .07 ? .35 : 1; if (!k) continue; const x = W / 2 + (d.x - W / 2) * e, y = w.cy + (d.y - w.cy) * e; ctx.globalAlpha = .2 * a; ctx.fillStyle = d.c; ctx.beginPath(); ctx.arc(x, y, w.r * 2.6, 0, TAU); ctx.fill(); ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(x, y, w.r, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
    ctx.globalCompositeOperation = "source-over";
  }
  let live = false, heavy = 0;
  function frame(t) {
    if (!on) return; raf = requestAnimationFrame(frame); const real = (t - last) / 1000 || 0, dt = Math.min(.05, real); last = t;
    heavy = heavy * .96 + (real > .034 ? .04 : 0); if (heavy > .6 && clock > 2) slow = 1; // easier on weak phones
    if (live && zoom > 1) zoom = Math.max(1, zoom - dt * .05 * (zoom - .9));
    step(dt); paint();
  }
  // One finished picture, for people who asked their device for less movement
  function still(year) { size(); if (!W) return; for (const [x, y, k] of [[.18, .32, "ball"], [.84, .28, "willow"], [.7, .56, "ring"], [.3, .6, "palm"]]) burst(W * x, H * y, k, .8); for (let i = 0; i < 26; i++) step(.025); glow = .5; paint(); }
  const api = {
    start() { size(); if (on || !W) return; if (calm) return still(); on = true; last = performance.now(); raf = requestAnimationFrame(frame); },
    stop() { on = false; live = false; cancelAnimationFrame(raf); plan = []; zoom = 1; bits = []; rockets = []; writing = null; if (sound) sound.out.gain.value = 0; },
    burst(x, y) { if (!W || calm) return; const r = cv.getBoundingClientRect(), k = W / r.width; rocket((x - r.left) * k, Math.min((y - r.top) * k, water * .8), null, rnd(.8, 1.1)); },
    finale(year) {
      api.stop(); size(); if (!W) return; if (calm) return still(year);
      live = true; clock = 0; zoom = 1.3; hear(.55); plan = [];
      const at = (t, f) => plan.push([t, f]), up = (t, x, y, k, p) => at(t, () => rocket(W * x, H * y, k, p));
      up(0, .5, .4, "ball", 1.5); up(.15, .2, .42, "willow", 1); up(.15, .8, .42, "willow", 1); at(1.35, () => write(String(year)));
      for (let i = 0; i < 9; i++) up(1.8 + i * .5, i % 2 ? .1 + i * .015 : .9 - i * .015, .3 + (i % 3) * .13, any(["ring", "palm", "double"]), .75);
      for (let i = 0; i < 7; i++) up(7 + i * .09, .08 + i * .14, .42 - Math.sin(i / 6 * Math.PI) * .2, "ball", .8); // a fan across the sky
      up(8.6, .5, .3, "crackle", 1.5); for (let i = 0; i < 12; i++) up(9.4 + i * .28, rnd(.08, .92), rnd(.16, .5), null, rnd(.7, 1.1)); up(13, .3, .28, "willow", 1.4); up(13.2, .7, .28, "willow", 1.4);
      plan.sort((a, b) => a[0] - b[0]); next = 15; on = true; last = performance.now(); raf = requestAnimationFrame(frame);
    },
    still, listen, mute() { if (sound) sound.out.gain.value = sound.out.gain.value ? 0 : .55; return Boolean(sound && sound.out.gain.value); },
    get loud() { return Boolean(sound && sound.a.state === "running"); },
  };
  new ResizeObserver(() => { const was = W; if (on) size(); else if (calm && was) still(); }).observe(cv);
  return api;
};
