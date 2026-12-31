// The first seconds of the New Year page: pick a scene, put it on the TV, wait together, and at 12 it plays itself.
// Room.draw(ctx, width, height, seconds) draws one moment, so the page and the promo video share the same drawing.
window.Room = (() => {
  const N = "#0a1033", K = "#03061a", L = "#d4ff3a", B = "#1f3bff", D = "#1329b8", C = "#f5ffd6", S = "#5b8cff", R = "#ff5a36";
  const LEN = 7.7, T1 = 2.05, T2 = 4, T3 = 5.7, T4 = 7.15;
  const p = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a))), out = x => 1 - (1 - x) ** 3, io = x => x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2, pop = x => x <= 0 ? 0 : 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2, mix = (a, b, x) => a + (b - a) * x;
  const O = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`, BASE = "M-52 0V-14Q-52 -26 -38 -30H38Q52 -26 52 -14V0Z";
  const MEN = {
    pawn: [BASE, "M-32 -24Q-14 -70 -13 -118H13Q14 -70 32 -24Z", "M-27 -128H27V-115H-27Z", O(0, -157, 31)],
    rook: [BASE, "M-34 -24L-26 -150H26L34 -24Z", "M-40 -148V-206H-22V-188H-9V-206H9V-188H22V-206H40V-148Z"],
    queen: [BASE, "M-34 -24Q-16 -90 -16 -170H16Q16 -90 34 -24Z", "M-31 -182H31V-169H-31Z", "M-26 -182L-46 -258L-22 -232L0 -272L22 -232L46 -258L26 -182Z", O(0, -280, 11), O(-47, -264, 8), O(47, -264, 8)],
    bishop: [BASE, "M-32 -24Q-14 -80 -13 -146H13Q14 -80 32 -24Z", "M-28 -158H28V-145H-28Z", "M0 -250C-46 -212 -40 -170 -22 -158H22C32 -165 38 -184 33 -204L4 -178L-6 -189L24 -222Q14 -238 0 -250Z", O(0, -256, 10)],
    knight: [BASE, "M-46 -38H46V-23H-46Z", "M40 -32C46 -74 62 -112 54 -158C48 -196 26 -222 0 -231L-7 -256L-25 -228C-41 -219 -51 -203 -57 -187L-86 -150C-95 -137 -90 -120 -77 -117C-67 -115 -58 -119 -50 -126C-38 -131 -25 -132 -13 -143C-14 -112 -44 -92 -44 -58C-44 -46 -42 -38 -38 -32Z"],
  };
  for (const k in MEN) MEN[k] = MEN[k].map(d => new Path2D(d));
  const HEART = new Path2D("M0 46C-62 4 -58 -46 -26 -46C-10 -46 0 -34 0 -24C0 -34 10 -46 26 -46C58 -46 62 4 0 46Z"), BOLT = new Path2D("M12 -56L-34 10H-4L-14 56L34 -12H4Z"), CUP = new Path2D("M-34 -46H34C34 -10 20 6 5 9V38H24V48H-24V38H-5V9C-20 6 -34 -10 -34 -46Z"), STAR = new Path2D("M0 -52L15 -17L52 -14L24 11L33 48L0 28L-33 48L-24 11L-52 -14L-15 -17Z");
  const PICKS = [[BOLT, S, N], [CUP, D, C], [HEART, C, R], [STAR, L, N]];
  let x;
  const box = (a, b, w, h, r, f) => { x.fillStyle = f; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };
  const card = (cx, cy, w, h, i, zoom = 1) => { const [icon, bg, ink] = PICKS[i], im = api.pic && api.pic(i, w > h); if (im) { const a = im.naturalWidth || im.width, b = im.naturalHeight || im.height, q = Math.max(w / a, h / b); return x.drawImage(im, a / 2 - w / q / 2, b / 2 - h / q / 2, w / q, h / q, cx - w / 2, cy - h / 2, w, h); } box(cx - w / 2, cy - h / 2, w, h, 0, bg); x.save(); x.translate(cx, cy); const k = Math.min(w, h) / 150 * zoom; x.scale(k, k); x.fillStyle = ink; x.fill(icon); x.restore(); };
  const man = (k, cx, y, s, f, tilt = 0) => { x.save(); x.translate(cx, y); x.rotate(tilt); x.scale(s, s); x.fillStyle = f; MEN[k].forEach(q => x.fill(q)); x.restore(); };
  const font = (size, w = 900, tight = .055) => { x.font = `${w} ${size}px "Mona Sans Variable","Mona Sans",M,"Arial Black",sans-serif`; try { x.fontStretch = "expanded"; x.letterSpacing = `${-size * tight}px`; } catch {} };
  const PEOPLE = [["rook", -270, 0], ["queen", -140, .12], ["pawn", 0, .24], ["knight", 140, .36], ["bishop", 270, .48]];

  function tv(t) {
    const on = p(t, 3.0, 3.12), at12 = t >= T3; x.save(); x.beginPath(); x.rect(-300, -640, 600, 338); x.clip(); box(-300, -640, 600, 338, 0, K);
    if (on && t < T2) card(0, -471, 600, 338, 2, .8 + .2 * pop(p(t, 3.0, 3.3)));
    if (t >= T2 && !at12) {
      const s = Math.min(2, Math.floor((t - T2) / ((T3 - T2) / 3))), u = (t - T2) - s * (T3 - T2) / 3; font(104, 900, .02); x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = L; x.save(); x.translate(0, -466); const k = 1 + .09 * (1 - out(p(u, 0, .22))); x.scale(k, k); x.fillText(`11:59:5${7 + s}`, 0, 0); x.restore();
      font(26, 700); x.fillStyle = C; x.fillText("31 December", 0, -572);
    }
    if (at12) {
      const u = t - T3; box(-300, -640, 600, 338, 0, L); x.save(); x.translate(0, -471); x.rotate(u * .5); x.fillStyle = C; for (let i = 0; i < 12; i++) { x.rotate(Math.PI / 6); x.beginPath(); x.moveTo(0, 0); x.lineTo(-52, -620); x.lineTo(52, -620); x.fill(); } x.restore();
      const real = api.pic && api.pic(2, true, u); if (real) { x.globalAlpha = p(u, .1, .3); card(0, -471, 600, 338, 2); x.globalAlpha = 1; } else { x.save(); x.translate(0, -466); const k = 2.5 * pop(p(u, 0, .35)) * (1 + .05 * Math.sin(u * 11)); x.scale(k, k); x.fillStyle = R; x.fill(HEART); x.restore(); }
    }
    x.restore();
  }

  function draw(ctx, w, h, t) {
    x = ctx; x.save(); x.textAlign = "left"; const wide = w > h * 1.15, dark = io(p(t, T2 - .15, T2 + .25)), hit = t >= T3 ? 1 : 0, u = t - T3;
    box(0, 0, w, h, 0, B); if (dark && !hit) { x.globalAlpha = dark; box(0, 0, w, h, 0, K); x.globalAlpha = 1; }
    const s = wide ? Math.min(w * .6 / 860, h * .84 / 700) : Math.min(w / 850, h * (h < w * 1.35 ? .66 : .62) / 700), ox = wide ? w * .68 : w / 2, oy = h * (wide ? .93 : h < w * 1.35 ? .97 : .8);
    // Fly into the TV at the end.
    const z = p(t, T4, LEN) ** 2.4, fill = Math.max(w / (560 * s), h / (300 * s)) * 1.1, k = Math.exp(Math.log(fill) * z), tx = ox, ty = oy - 471 * s;
    x.translate(mix(tx, w / 2, io(p(t, T4, LEN))), mix(ty, h / 2, io(p(t, T4, LEN)))); x.scale(k, k); x.translate(-tx, -ty);
    const room = out(p(t, T1 - .1, T1 + .5));
    if (room) { x.save(); x.beginPath(); x.rect(-w * 9, oy - 95 * s, w * 20, h * 9); x.fillStyle = dark && !hit ? "#070c2e" : D; x.globalAlpha = room; x.fill(); x.restore(); }
    x.translate(ox, oy); x.scale(s, s);
    if (hit) { x.save(); x.globalAlpha = .28; x.fillStyle = L; x.beginPath(); x.moveTo(-300, -302); x.lineTo(300, -302); x.lineTo(760, 40); x.lineTo(-760, 40); x.fill(); x.restore(); // sparks out of the TV
      for (let i = 0; i < 46; i++) { const a = i * 2.4, v = 260 + (i * 97 % 330), q = out(p(u, 0, 1.3)); x.save(); x.translate(Math.cos(a) * v * 1.25 * q, -471 + Math.sin(a) * v * .95 * q + 190 * u * u); x.rotate(i + u * 5); x.globalAlpha = 1 - p(u, .8, 1.4); box(-9, -5, 18, 10, 0, [L, C, R, S, "#fff"][i % 5]); x.restore(); } }
    if (room) { // TV, people, sofa
      x.save(); x.translate(0, -520 * (1 - pop(p(t, T1, T1 + .55)))); box(-318, -658, 636, 374, 14, N); box(-60, -286, 120, 16, 0, N); if (dark && !hit) { x.strokeStyle = "#2a3a8f"; x.lineWidth = 3; x.beginPath(); x.roundRect(-318, -658, 636, 374, 14); x.stroke(); } tv(t); x.restore();
      PEOPLE.forEach(([k, a, d], i) => { const q = p(t, 2.95 + d, 3.4 + d); if (!q) return; const y = -58 - 170 * Math.sin(Math.PI * q) * (1 - q * .4) - (hit ? Math.abs(Math.sin(u * 7.5 + i * .7)) * 64 * (1 - p(u, 1.1, 1.6)) : 0); man(k, a + (1 - out(q)) * (a < 0 ? -420 : 420), y, .84, k === "pawn" ? L : dark && !hit ? S : C, hit ? Math.sin(u * 9 + i) * .1 : dark ? Math.sin(t * 3 + i) * .012 : 0); });
      x.save(); x.translate(0, 330 * (1 - out(p(t, T1 + .15, T1 + .6)))); box(-392, -128, 784, 128, 26, N); box(-430, -158, 86, 158, 30, N); box(344, -158, 86, 158, 30, N); x.strokeStyle = "#2a3a8f"; x.lineWidth = 4; x.beginPath(); for (const a of [-118, 118]) { x.moveTo(a, -108); x.lineTo(a, -20); } x.stroke(); x.restore();
    }
    const g = io(p(t, T1 - .05, T1 + .5)), px = mix(0, 372, g), py = mix(-330, -196, g), ps = mix(1, .3, g);
    if (t < T2) { // the phone
      const rise = pop(p(t, 0, .45)); x.save(); x.globalAlpha = 1 - p(t, 3.4, 3.7); x.translate(px, py + 500 * (1 - rise)); x.scale(ps, ps); x.rotate(mix(-.05, .1, g)); box(-168, -330, 336, 660, 40, N); x.beginPath(); x.roundRect(-150, -312, 300, 624, 26); x.clip(); box(-150, -312, 300, 624, 0, K);
      const roll = io(p(t, .45, .8)) + io(p(t, .9, 1.25)), done = pop(p(t, 1.5, 1.75)); for (let i = 0; i < 4; i++) card(0, -20 + (i - roll) * 330, 270, 310, i, i === 2 ? 1 + .1 * done : 1);
      if (t >= 1.5) { x.save(); x.globalAlpha *= 1; box(-150, 196, 300, 116, 0, L); font(46); x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = N; x.fillText("Picked.", 0, 256); x.restore(); } else { box(-150, 196, 300, 116, 0, C); font(40); x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = N; x.fillText("Pick this", 0, 256); } x.restore();
      const f = p(t, 1.15, 1.45), q = 1 - .22 * Math.sin(Math.PI * p(t, 1.42, 1.62)); if (f && t < T1) { x.save(); x.globalAlpha = f * (1 - p(t, 1.8, 2)); x.translate(mix(300, 60, out(f)), mix(60, -62, out(f))); x.scale(q, q); x.fillStyle = "#fff"; x.strokeStyle = N; x.lineWidth = 7; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, 92); x.lineTo(24, 70); x.lineTo(42, 108); x.lineTo(62, 98); x.lineTo(45, 62); x.lineTo(76, 60); x.closePath(); x.stroke(); x.fill(); x.restore(); }
      const fly = io(p(t, 2.6, 3.02)); if (fly && fly < 1) { const a = mix(px, 0, fly), b = mix(py, -471, fly) - 150 * Math.sin(Math.PI * fly), e = mix(.28, 1, fly); x.save(); x.translate(a, b); x.rotate(.5 * Math.sin(Math.PI * fly)); card(0, 0, mix(270, 600, fly) * e, mix(310, 338, fly) * e, 2, .8); x.restore(); }
    }
    x.restore();
    // The words
    const say = t < T1 ? [0, ["Pick", "a scene."]] : t < T2 ? [T1 + .1, ["Put it", "on the TV."]] : t < T3 ? [T2, ["Leave it", "on."]] : [T3, ["At 12, it", "plays itself."]], q = out(p(t, say[0], say[0] + .22));
    x.save(); x.globalAlpha = (t < say[0] ? 0 : 1) * (1 - p(t, T4, T4 + .2)); const size = wide ? Math.min(w * .062, h * .13) : Math.min(w * .142, h * .09); font(size); x.textAlign = "left"; x.textBaseline = "alphabetic"; x.fillStyle = hit || t < T2 && t >= T1 ? L : "#fff"; const left = wide ? w * .055 : w * .065, top = wide ? h * .5 - size * .1 : h * (h < w * 1.35 ? .05 : .115) + size; say[1].forEach((l, i) => x.fillText(l, left, top + i * size * .98 + (1 - q) * size * .4)); x.restore();
  }
  const api = { LEN, draw, pic: null }; // pic(i, wide) gives a picture for card i, if there is one
  return api;
})();
