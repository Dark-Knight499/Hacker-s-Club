// The ending: a castle rendered in Blender (see docs/castle), lit live by every firework in front of it.
// Scene(canvas) gives you: load(), finale(year, wish, gifts), stop(), burst(x, y), mute(). The castle is three pictures, WebGL puts them together.
window.Scene = cv => {
  const LIME = "#d4ff3a", BLUE = "#1f3bff", PALE = "#f5ffd6", CORAL = "#ff5a36", SKY = "#8fa4ff", TAU = Math.PI * 2;
  const MIX = [[LIME, PALE], [SKY, "#fff"], [CORAL, "#ffd0a8"], [PALE, LIME], ["#4d6bff", SKY], ["#ff7ac0", PALE]];
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const rnd = (a, b) => a + Math.random() * (b - a), any = a => a[Math.floor(Math.random() * a.length)], hex = c => [1, 3, 5].map(i => c.length > 4 ? parseInt(c.slice(i, i + 2), 16) / 255 : 1);
  const make = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };
  // W and H are the size of the fireworks layer, which is smaller than the screen and scaled up
  let W = 0, H = 0, fx = make(1, 1), fc = fx.getContext("2d"), bits = [], rockets = [], on = false, raf = 0, last = 0, next = 1, plan = [], clock = 0, slow = 0, heavy = 0, writing = null, sound = null, pull = 1;
  const lamps = [0, 0, 0].map(() => [0, 0, 0]), flash = { x: .5, y: .3, c: [0, 0, 0] };
  function shine(x, y, color, power) { const c = hex(color), near = [Math.max(0, 1 - x * 2.2), Math.max(0, 1 - Math.abs(x - .5) * 2.4), Math.max(0, x * 2.2 - 1.2)]; lamps.forEach((l, i) => { for (let k = 0; k < 3; k++) l[k] = Math.min(1.5, l[k] + c[k] * near[i] * power * .95); }); flash.x = x; flash.y = y; flash.c = c.map(v => v * Math.min(1, power * .6)); }

  // ---------- the castle ----------
  const gl = cv.getContext("webgl", { antialias: false, alpha: false, powerPreference: "high-performance" }), flat = gl ? null : cv.getContext("2d");
  let pics = null, tex = {}, prog, spot = {}, kept = null;
  const load = () => pics ||= (() => { const small = Math.max(innerWidth, innerHeight) * Math.min(2, devicePixelRatio || 1) < 1500, get = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; }); return Promise.all([get(small ? "/castle/castle-small.webp" : "/castle/castle.webp"), get("/castle/light.webp")]).then(([base, light]) => { kept = [base, light]; if (gl) { if (!gl.isContextLost()) setup(base, light); } else tex.base = base; return true; }).catch(() => false); })();
  const VERT = "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}";
  const FRAG = `precision highp float;varying vec2 v;uniform sampler2D base,light,fx;uniform vec2 px,o,s;uniform float t;uniform vec3 L,C,R,F;uniform vec2 fp;uniform float wl;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 sky(vec2 q){float d=length(vec2((q.x-.5)*px.x/px.y,(q.y-wl-1.5)));float k=1.5-d+.36; // distance above the horizon
 float y=clamp(q.y/wl,0.,1.);vec3 c=mix(vec3(.006,.012,.05),vec3(.03,.06,.34),smoothstep(.1,.85,y));c=mix(c,vec3(.12,.24,1.),smoothstep(.62,1.02,y)*.75);c=mix(c,vec3(.83,1.,.23),smoothstep(.9,1.02,y)*.62);
 vec2 g=floor(q*px/2.2);float st=step(.9986,h(g));c+=st*h(g+7.)*(1.-y)*.9*(.75+.25*sin(t*2.+h(g)*40.));
 vec2 e=(q-fp)*vec2(px.x/px.y,1.);c+=F*.34*exp(-dot(e,e)*7.);return c;}
vec3 boom(vec2 q){vec3 c=texture2D(fx,q).rgb;vec2 r=vec2(.0045,.0045*px.x/px.y);vec3 b=vec3(0.);for(int i=0;i<8;i++){float a=float(i)*.785;b+=texture2D(fx,q+vec2(cos(a),sin(a))*r).rgb+texture2D(fx,q+vec2(cos(a),sin(a))*r*2.6).rgb*.6;}return c*1.45+b*.11;}
vec4 wall(vec2 q){vec2 u=(q-o)/s;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return vec4(0.);vec4 b=texture2D(base,u);b.rgb=pow(b.rgb,vec3(1.22))*1.06;vec3 l=texture2D(light,u).rgb;vec3 c=b.rgb+(l.r*L+l.g*C+l.b*R)*vec3(.92,.96,1.08)*b.a;return vec4(c,b.a);}
void main(){vec2 q=v;vec3 c;
 if(q.y<wl){c=sky(q)+boom(q);}else{float d=(q.y-wl)/(1.-wl+.001);float w=sin(q.y*px.y*.32+t*1.7+sin(q.x*31.+t)*1.6)*.0035*(.25+d);vec2 m=vec2(q.x+w,2.*wl-q.y*1.+w*.6);m.y=wl-(q.y-wl)*1.25+w;vec3 r=sky(vec2(m.x,m.y))+boom(vec2(m.x,wl-(q.y-wl)*2.6+w));vec4 k=wall(m);r=mix(r,k.rgb,k.a);c=r*mix(.62,.2,d)+vec3(.004,.012,.05);}
 vec4 k=wall(q);float fade=1.-smoothstep(.93,1.,(q.y-o.y)/s.y);c=mix(c,k.rgb,k.a*fade);
 c=c/(1.+max(vec3(0.),c-.82)*.7);float n=h(q*px+fract(t))-.5;c+=n*.018;c*=1.-.28*pow(length((q-.5)*vec2(1.05,.95)),2.4)*2.;gl_FragColor=vec4(c,1.);}`;
  function setup(base, light) {
    const sh = (k, src) => { const x = gl.createShader(k); gl.shaderSource(x, src); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const p = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    ["base", "light", "fx"].forEach((n, i) => { gl.activeTexture(gl.TEXTURE0 + i); tex[n] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex[n]); for (const [k, val] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, val); if (n !== "fx") { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); const max = gl.getParameter(gl.MAX_TEXTURE_SIZE); let pic = n === "base" ? base : light; if (pic.width > max) { const c = make(max, pic.height * max / pic.width); c.getContext("2d").drawImage(pic, 0, 0, c.width, c.height); pic = c; } gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic); } gl.uniform1i(gl.getUniformLocation(prog, n), i); });
    for (const n of ["px", "o", "s", "t", "L", "C", "R", "F", "fp", "wl"]) spot[n] = gl.getUniformLocation(prog, n);
  }
  // Phones clear the graphics memory of pages that wait for hours. Then the finished picture stands in, and the live one comes back as soon as it can.
  const backup = () => { const src = innerWidth > innerHeight ? "/castle/tv.jpg" : "/castle/story.jpg"; new Image().src = src; cv.style.opacity = 0; cv.parentElement.style.background = `#03061a url(${src}) center/cover no-repeat fixed`; };
  if (gl) {
    cv.addEventListener("webglcontextlost", e => { e.preventDefault(); prog = null; backup(); });
    cv.addEventListener("webglcontextrestored", () => { if (kept) setup(...kept); gl.viewport(0, 0, cv.width, cv.height); cv.style.opacity = ""; cv.parentElement.style.background = ""; });
  }
  // Where the castle sits: close to the walls at first, then far enough to see all of it
  const ASPECT = 2600 / 2132, LINE = .914;
  function place() {
    const w = cv.width, h = cv.height, wide = w / h > 1, iw = wide ? h * .84 * ASPECT : w * 1.52, ih = iw / ASPECT, bottom = wide ? h * 1.02 : h * .93, z = 1 + (pull - 1), ax = w / 2, ay = bottom - ih * .42;
    const W2 = iw * z, H2 = ih * z, y = ay + (bottom - ih - ay) * z + (z - 1) * h * .06; return { x: ax - W2 / 2, y, w: W2, h: H2, line: Math.min(.995, (y + H2 * LINE) / h) };
  }
  function size() { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, slow ? 1 : 1.75), w = Math.round(r.width * d), h = Math.round(r.height * d); if (!w || !h) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; if (gl) gl.viewport(0, 0, w, h); } const k = Math.min(1, 1150 / Math.max(w, h)), a = Math.round(w * k), b = Math.round(h * k); if (a !== W || b !== H) { W = fx.width = a; H = fx.height = b; bits = []; rockets = []; writing = null; } }

  // ---------- fireworks ----------
  const S = () => Math.min(W, H * 1.1) / 900;
  function add(x, y, vx, vy, life, color, o = {}) { if (bits.length < (slow ? 1300 : 3200)) bits.push({ x, y, vx, vy, life, age: 0, color, size: o.size || 2.2, fall: o.fall ?? 95, drag: o.drag ?? 1.7, wink: o.wink || 0, split: o.split || 0 }); }
  function burst(x, y, kind, power = 1) {
    const s = S() * power * 1.18, [a, b] = any(MIX), n = Math.round((slow ? 55 : 130) * Math.min(1.3, power)); kind ||= any(["ball", "ball", "ring", "willow", "crackle", "palm", "double"]); shine(x / W, y / H, a, power); boom(x / W, power, kind === "crackle");
    if (kind === "ring") { const t = rnd(0, 3); for (let i = 0; i < n * .7; i++) { const q = i / (n * .7) * TAU, X = Math.cos(q) * 330 * s, Y = Math.sin(q) * 120 * s; add(x, y, X * Math.cos(t) - Y * Math.sin(t), X * Math.sin(t) + Y * Math.cos(t), rnd(1.3, 1.8), a, { size: 2.8 }); } for (let i = 0; i < n * .4; i++) { const q = rnd(0, TAU), v = rnd(40, 150) * s; add(x, y, Math.cos(q) * v, Math.sin(q) * v, rnd(.9, 1.5), b); } return; }
    if (kind === "palm") { for (let i = 0; i < 11; i++) { const q = i / 11 * TAU + rnd(-.1, .1); for (let k = 0; k < 12; k++) { const v = (330 - k * 13) * s; add(x, y, Math.cos(q) * v, Math.sin(q) * v - 40 * s, 2.2 - k * .06, k < 3 ? b : a, { size: 3.4 - k * .16, fall: 170 }); } } return; }
    for (let i = 0; i < n * (kind === "willow" ? 1.2 : 1); i++) { const q = rnd(0, TAU), z = rnd(-1, 1), v = Math.sqrt(1 - z * z) * rnd(.9, 1.06) * (kind === "willow" ? 270 : 390) * s;
      add(x, y, Math.cos(q) * v, Math.sin(q) * v, kind === "willow" ? rnd(2.4, 3.6) : rnd(1.2, 2), kind === "willow" ? any([PALE, "#ffe39a"]) : i % 4 ? a : b, { fall: kind === "willow" ? 130 : 90, drag: kind === "willow" ? 1.35 : 1.8, wink: kind === "willow" ? .5 : .15, split: kind === "crackle" && i % 3 === 0 ? 1 : 0, size: rnd(1.8, 3) });
      if (kind === "double" && i % 2) add(x, y, Math.cos(q) * v * .45, Math.sin(q) * v * .45, rnd(1, 1.5), CORAL); }
  }
  function rocket(x, y, kind, power, from = W * rnd(.2, .8)) { const time = rnd(.85, 1.1), start = H * rnd(.6, .75); rockets.push({ sx: from, sy: start, x, y, time, age: 0, kind, power }); hiss(x / W); }
  // The year, written in sparks
  function write(text) {
    const c = make(600, 190), g = c.getContext("2d"); g.font = '900 178px "Mona Sans Variable","Arial Black",sans-serif'; if ("fontStretch" in g) g.fontStretch = "expanded"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 300, 100, 590);
    const d = g.getImageData(0, 0, 600, 190).data, dots = [], gap = slow ? 11 : 8; for (let y = 0; y < 190; y += gap) for (let x = 0; x < 600; x += gap) if (d[(y * 600 + x) * 4 + 3] > 120) dots.push([x / 600 - .5, (y - 95) / 600]);
    const w = Math.min(W * .9, H * .82), cy = Math.max(H * .15, w * .24); writing = { age: 0, dots: dots.map(([x, y]) => ({ x: W / 2 + x * w, y: cy + y * w, d: rnd(0, .35), c: Math.random() < .25 ? "#fff" : LIME })), r: w / 600 * gap * .36, cy }; shine(.5, .2, LIME, 1.4); boom(.5, 1.7, true);
  }

  // ---------- sound, made from noise so there's nothing to download ----------
  function listen() {
    if (sound) { sound.a.resume().catch(() => {}); return; }
    try {
      const a = new (window.AudioContext || window.webkitAudioContext)(), n = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const out = a.createGain(), press = a.createDynamicsCompressor(); out.gain.value = 0; press.threshold.value = -16; press.ratio.value = 5; out.connect(press); press.connect(a.destination);
      // The echo of an open sky: every bang rolls off the walls for two seconds
      const room = a.createConvolver(), wet = a.createGain(), ir = a.createBuffer(2, a.sampleRate * 2.4, a.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2) * (i < a.sampleRate * .07 ? .15 : 1); } room.buffer = ir; wet.gain.value = 1.9; room.connect(wet); wet.connect(out);
      sound = { a, n, out, room };
    } catch {}
  }
  const alive = () => sound && sound.a.state === "running" && sound.out.gain.value;
  function voice(src, vol, len, pan, wait, rise, echo) { const { a, out, room } = sound, t = a.currentTime + wait, g = a.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + rise); g.gain.exponentialRampToValueAtTime(.0001, t + len); src.connect(g); let end = g; if (a.createStereoPanner) { end = a.createStereoPanner(); end.pan.value = Math.max(-.8, Math.min(.8, pan * 1.6 - .8)); g.connect(end); } end.connect(out); if (echo) end.connect(room); }
  function noise(type, freq, end, vol, len, pan, wait = 0, rise = .004, echo = false) { const { a, n } = sound, t = a.currentTime + wait, s = a.createBufferSource(), f = a.createBiquadFilter(); s.buffer = n; s.loop = true; f.type = type; f.Q.value = type === "bandpass" ? .8 : .5; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(end, t + len); s.connect(f); voice(f, vol, len, pan, wait, rise, echo); s.start(t, Math.random()); s.stop(t + len + .05); }
  function tone(from, to, vol, len, pan, wait = 0, rise = .006) { const { a } = sound, t = a.currentTime + wait, o = a.createOscillator(); o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len); voice(o, vol, len, pan, wait, rise, false); o.start(t); o.stop(t + len + .05); }
  // A burst has four parts: the crack you feel, the thump, the roar, and the sparks. The crack and roar carry on small phone speakers.
  function boom(x, p, crackle) { if (!alive()) return; const far = .06 + Math.random() * .07, v = Math.min(1.25, p); noise("bandpass", 2300, 900, 2.6 * v, .16, x, far, .002, true); tone(170, 48, .5 * v, .5, x, far); noise("bandpass", 1300, 320, 2.1 * v, 1.25, x, far + .01, .006, true); for (let i = 0, n = crackle ? 26 : 7; i < n; i++) noise("highpass", 2600 + Math.random() * 2600, 2400, (crackle ? .5 : .2) * v * (.4 + Math.random()), .035 + Math.random() * .03, Math.min(1, Math.max(0, x + (Math.random() - .5) * .3)), far + .35 + Math.random() * (crackle ? 1.3 : .7), .001); }
  function hiss(x) { if (!alive()) return; tone(520 + Math.random() * 160, 1500 + Math.random() * 500, .035, .85, x, 0, .2); noise("bandpass", 900, 3200, .07, .85, x, 0, .25); }
  const hear = v => { listen(); if (sound) sound.out.gain.value = v; };

  // ---------- every frame ----------
  function step(dt) {
    clock += dt; for (const l of lamps) for (let k = 0; k < 3; k++) l[k] *= Math.exp(-dt * 1.7); flash.c = flash.c.map(c => c * Math.exp(-dt * 2.4));
    if (plan.length) while (plan.length && plan[0][0] <= clock) plan.shift()[1]();
    else if (clock > next) { next = clock + rnd(.9, 1.9); rocket(W * rnd(.06, .94), H * rnd(.12, .42), null, rnd(.6, 1)); }
    fc.globalCompositeOperation = "destination-out"; fc.globalAlpha = 1; fc.fillStyle = `rgba(0,0,0,${1 - Math.exp(-dt * 8)})`; fc.fillRect(0, 0, W, H); fc.globalCompositeOperation = "lighter"; fc.lineCap = "round";
    for (const r of rockets) { r.age += dt; const k = Math.min(1, r.age / r.time), e = 1 - Math.pow(1 - k, 2.2); r.px = r.sx + (r.x - r.sx) * e; r.py = r.sy + (r.y - r.sy) * e; if (Math.random() < .8) add(r.px + rnd(-1, 1), r.py, rnd(-14, 14), rnd(20, 60), rnd(.25, .5), PALE, { size: 1.5 }); if (k >= 1) { r.done = true; burst(r.x, r.y, r.kind, r.power); } }
    rockets = rockets.filter(r => !r.done);
    const s = S(); for (const p of bits) { const ox = p.x, oy = p.y, d = Math.exp(-p.drag * dt); p.age += dt; p.vx *= d; p.vy = p.vy * d + p.fall * s * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.split && p.age > p.life * .75) { p.split = 0; for (let i = 0; i < 5; i++) add(p.x, p.y, rnd(-90, 90) * s, rnd(-90, 90) * s, rnd(.2, .5), "#fff", { size: 1.4, wink: .6 }); }
      const k = 1 - p.age / p.life; if (k <= 0 || p.wink && Math.random() < p.wink * (1 - k)) continue; fc.globalAlpha = Math.min(1, k * 1.6); fc.strokeStyle = p.color; fc.lineWidth = Math.max(.7, p.size * .9 * Math.max(.8, s * 1.1) * (.5 + k * .5)); fc.beginPath(); fc.moveTo(ox, oy); fc.lineTo(p.x + .1, p.y + .1); fc.stroke(); }
    bits = bits.filter(p => p.age < p.life && p.y < H * 1.05);
    if (writing) { const w = writing; w.age += dt; for (const d of w.dots) { const k = Math.max(0, Math.min(1, (w.age - d.d) / .8)), e = 1 - Math.pow(1 - k, 3); if (!k || w.age > 1.4 && Math.random() < .1) continue; fc.globalAlpha = .55; fc.fillStyle = d.c; fc.beginPath(); fc.arc(W / 2 + (d.x - W / 2) * e, w.cy + (d.y - w.cy) * e, w.r * .8, 0, TAU); fc.fill(); }
      if (w.age > 5) { for (const d of w.dots) add(d.x, d.y, rnd(-26, 26), rnd(-30, 20), rnd(.9, 2), d.c, { fall: 120, wink: .3, size: 2.4 }); writing = null; } }
  }
  function paint() {
    const b = place();
    if (!gl) { const g = flat.createLinearGradient(0, 0, 0, cv.height); g.addColorStop(0, "#01030d"); g.addColorStop(.8, "#1f3bff"); g.addColorStop(1, "#0a1033"); flat.fillStyle = g; flat.fillRect(0, 0, cv.width, cv.height); flat.globalCompositeOperation = "lighter"; flat.drawImage(fx, 0, 0, cv.width, cv.height); flat.globalCompositeOperation = "source-over"; if (tex.base) flat.drawImage(tex.base, b.x, b.y, b.w, b.h); return; }
    if (!prog) return; const w = cv.width, h = cv.height; gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tex.fx); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fx);
    gl.uniform2f(spot.px, w, h); gl.uniform2f(spot.o, b.x / w, b.y / h); gl.uniform2f(spot.s, b.w / w, b.h / h); gl.uniform1f(spot.t, clock % 600); gl.uniform1f(spot.wl, b.line); gl.uniform3fv(spot.L, lamps[0]); gl.uniform3fv(spot.C, lamps[1]); gl.uniform3fv(spot.R, lamps[2]); gl.uniform3fv(spot.F, flash.c); gl.uniform2f(spot.fp, flash.x, flash.y); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function frame(t) {
    if (!on) return; raf = requestAnimationFrame(frame); const real = (t - last) / 1000 || 0, dt = Math.min(.1, real); last = t;
    heavy = heavy * .96 + (real > .034 ? .04 : 0); if (heavy > .6 && clock > 1.5 && !slow) { slow = 1; size(); } // easier on weak phones
    if (clock > .9) { const k = Math.min(1, (clock - .9) / 6.2), e = k * k * (3 - 2 * k); pull = FAR + (CLOSE - FAR) * (1 - e); }
    step(dt); paint();
  }
  const CLOSE = 3.5, FAR = 1;
  function still() { size(); if (!W) return; pull = FAR; for (const [x, y, k] of [[.14, .3, "ball"], [.87, .26, "willow"], [.8, .5, "ring"], [.2, .55, "palm"]]) burst(W * x, H * y, k, .8); for (let i = 0; i < 22; i++) step(.025); paint(); }
  const api = {
    load, still,
    stop() { on = false; cancelAnimationFrame(raf); plan = []; bits = []; rockets = []; writing = null; fc.globalCompositeOperation = "source-over"; fc.clearRect(0, 0, W, H); lamps.forEach(l => l.fill(0)); if (sound) sound.out.gain.value = 0; },
    burst(x, y) { if (!W || calm || !on) return; const r = cv.getBoundingClientRect(), k = W / r.width; rocket((x - r.left) * k, Math.min((y - r.top) * k, H * .7), null, rnd(.8, 1.1)); },
    async finale(year, wish = () => {}, gifts = () => {}, rest = () => {}) {
      api.stop(); size(); if (!W) { wish(); gifts(); return; } const me = on = {}; await Promise.race([load(), new Promise(ok => setTimeout(ok, 4000))]); if (on !== me) return; if (calm) { on = false; still(); wish(); gifts(); return; }
      clock = 0; heavy = 0; pull = CLOSE; hear(.8); plan = [];
      const at = (t, f) => plan.push([t, f]), up = (t, x, y, k, p) => at(t, () => rocket(W * x, H * y, k, p));
      // Midnight: the greeting, three fireworks and the bang, all at once. Then the greeting makes room for the year, and comes back after it.
      wish(); at(4.6, rest); at(0, () => { burst(W * .5, H * .3, "ball", 1.05); burst(W * .16, H * .36, "ring", .9); burst(W * .84, H * .36, "palm", .9); });
      at(.12, () => shine(.2, .3, SKY, .9)); at(.75, () => { shine(.85, .3, LIME, 1.1); boom(.8, 1); }); at(1.5, () => { shine(.12, .2, CORAL, 1.1); boom(.2, 1); }); // close to the walls: you see the light before the fireworks
      up(1.5, .5, .2, "ball", 1.3); up(2.2, .16, .3, "willow", 1); up(2.5, .84, .3, "willow", 1); up(3.2, .3, .2, "double", .9); up(3.6, .72, .18, "ring", .9); at(5.4, () => write(String(year)));
      for (let i = 0; i < 8; i++) up(5.2 + i * .55, i % 2 ? .06 + i * .015 : .94 - i * .015, .34 + (i % 3) * .1, any(["ring", "palm", "double"]), .75);
      for (let i = 0; i < 7; i++) up(10.2 + i * .09, .06 + i * .147, .36 - Math.sin(i / 6 * Math.PI) * .2, "ball", .8); // a fan across the sky
      up(11.8, .5, .16, "crackle", 1.4); for (let i = 0; i < 12; i++) up(12.6 + i * .3, rnd(.04, .96), rnd(.1, .42), null, rnd(.7, 1.05)); up(16.4, .2, .2, "willow", 1.3); up(16.6, .8, .2, "willow", 1.3);
      at(11.1, wish); at(13.6, gifts); // the words wait until the year has fallen out of the sky
      plan.sort((a, b) => a[0] - b[0]); next = 18; last = performance.now(); raf = requestAnimationFrame(frame);
    },
    listen, mute() { if (sound) sound.out.gain.value = sound.out.gain.value ? 0 : .8; return Boolean(sound && sound.out.gain.value); },
    get loud() { return Boolean(sound && sound.a.state === "running"); },
  };
  new ResizeObserver(() => { if (on) size(); }).observe(cv);
  return api;
};
