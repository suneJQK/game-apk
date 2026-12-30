// ===== Hiệu ứng hình ảnh: ánh sáng cộng màu, vệt chém, sóng xung kích, tia sét, thời tiết =====
'use strict';
const rgba = (h, a) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`;
const easeOut = k => 1 - (1 - k) * (1 - k) * (1 - k);

const Vfx = {
  list: [], spr: {}, chain: 0,
  clear() { this.list = []; },
  // Đốm sáng tròn, vẽ sẵn theo màu
  dot(col) {
    if (this.spr[col]) return this.spr[col]; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 1, 32, 32, 32);
    q.addColorStop(0, rgba(col, 1)); q.addColorStop(.25, rgba(col, .55)); q.addColorStop(.6, rgba(col, .16)); q.addColorStop(1, rgba(col, 0)); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return this.spr[col] = c;
  },
  glow(g, x, y, r, col, a = 1) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = clamp(a, 0, 1); g.drawImage(this.dot(col), x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; },
  // draw(g, k 0..1, t). o: ground, delay, follow
  add(dur, draw, o = {}) { const v = { t: -(o.delay || 0), dur, draw, ground: !!o.ground }; this.list.push(v); if (this.list.length > 160) this.list.shift(); return v; },
  step(dt) { for (const v of this.list) v.t += dt; this.list = this.list.filter(v => v.t < v.dur && !v.off); },
  render(g, ground) { for (const v of this.list) if (v.ground === ground && v.t >= 0) { g.save(); v.draw(g, v.t / v.dur, v.t); g.restore(); } },

  ring(x, y, r, col, o = {}) {      // sóng xung kích
    this.add(o.dur || .45, (g, k) => { const e = easeOut(k), R = lerp(o.r0 || 4, r, e); g.globalCompositeOperation = 'lighter'; g.translate(Math.round(x), Math.round(y)); g.scale(1, .78); g.globalAlpha = (1 - k) * .9; g.strokeStyle = col; g.lineWidth = Math.max(1, (o.w || 7) * (1 - k)); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke(); g.globalAlpha = (1 - k) * .8; g.strokeStyle = '#fff'; g.lineWidth = Math.max(.6, (o.w || 7) * .3 * (1 - k)); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke(); if (o.fill) { g.globalAlpha = (1 - k) * .22; g.fillStyle = col; g.fill(); } }, { ground: o.ground !== false, delay: o.delay });
  },
  arc(e, a, R, el, flip, dur = .2, full) {      // vệt chém hình lưỡi liềm bám theo người chém
    const [c1, c2] = ELEM[el] || ELEM.none, sp = full ? Math.PI : 1.25;
    this.add(dur, (g, k) => {
      const head = easeOut(Math.min(1, k * 1.8)), tail = clamp(k * 1.7 - .45, 0, 1), s = flip ? -1 : 1, a0 = -sp + 2 * sp * tail, a1 = -sp + 2 * sp * head; if (a1 - a0 < .02) return;
      g.translate(e.x, e.y - 6); g.rotate(a); g.scale(1, s); g.globalCompositeOperation = 'lighter';
      for (const [w, c, al] of [[.52, c1, .42], [.34, c1, .75], [.17, c2, 1]]) { g.globalAlpha = al * (1 - k * k); g.fillStyle = c; g.beginPath(); const N = 14; for (let i = 0; i <= N; i++) { const q = lerp(a0, a1, i / N); g.lineTo(Math.cos(q) * R, Math.sin(q) * R); } for (let i = N; i >= 0; i--) { const f = i / N, q = lerp(a0, a1, f), r = R * (1 - w * Math.sin(Math.PI * clamp(f * .9 + .08, 0, 1))); g.lineTo(Math.cos(q) * r, Math.sin(q) * r); } g.closePath(); g.fill(); }
    });
  },
  burst(x, y, col, n = 6, len = 12, dir) {      // tia lửa khi trúng đòn
    const L = Array.from({ length: n }, (_, i) => [dir === undefined ? i / n * TAU + rand(-.3, .3) : dir + rand(-.8, .8), rand(.6, 1.2) * len]);
    this.add(.18, (g, k) => { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - k; g.translate(x, y); for (const [a, l] of L) { const r0 = l * easeOut(k) * .7, r1 = l * easeOut(Math.min(1, k * 1.6)); g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = .8; g.stroke(); } g.globalAlpha = (1 - k) * .8; const r = 9 * (1 - k); g.drawImage(Vfx.dot(col), -r, -r, r * 2, r * 2); });
  },
  slashLine(x, y, a, len, col, delay = 0) { this.add(.24, (g, k) => { g.globalCompositeOperation = 'lighter'; g.translate(x, y); g.rotate(a); const L = len * easeOut(Math.min(1, k * 2.4)), w = 5 * (1 - k); g.globalAlpha = 1 - k * k; g.fillStyle = col; g.beginPath(); g.moveTo(-L, 0); g.lineTo(0, -w); g.lineTo(L, 0); g.lineTo(0, w); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-L * .9, 0); g.lineTo(0, -w * .4); g.lineTo(L * .9, 0); g.lineTo(0, w * .4); g.fill(); }, { delay }); },
  zig(x0, y0, x1, y1, n, amp) { const P = [[x0, y0]]; for (let i = 1; i < n; i++) { const k = i / n; P.push([lerp(x0, x1, k) + rand(-amp, amp), lerp(y0, y1, k) + rand(-amp, amp) * .6]); } P.push([x1, y1]); return P; },
  lightning(x0, y0, x1, y1, col = '#8fb4ff', dur = .28, w = 5) {
    let P = this.zig(x0, y0, x1, y1, 9, 9), f = 0; const br = [this.zig(...P[4], P[4][0] + rand(-26, 26), P[4][1] + 30, 4, 5), this.zig(...P[6], P[6][0] + rand(-22, 22), P[6][1] + 22, 3, 4)];
    this.add(dur, (g, k, t) => { if (t > f + .06) { f = t; P = this.zig(x0, y0, x1, y1, 9, 8); } g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round'; const line = (Q, lw, c, a) => { g.globalAlpha = a * (1 - k); g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); Q.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); }; line(P, w * 1.9, col, .3); line(P, w, col, .8); line(P, w * .36, '#fff', 1); for (const b of br) { line(b, w * .6, col, .6); line(b, 1, '#fff', .9); } });
  },
  scorch(x, y, r, col = '#1a0f14') { this.add(3.2, (g, k) => { g.globalAlpha = .42 * (1 - k * k); g.fillStyle = col; g.translate(x, y); g.scale(1, .7); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.globalAlpha = .3 * (1 - k); g.beginPath(); g.arc(0, 0, r * .6, 0, TAU); g.fill(); }, { ground: true }); },
  rune(x, y, r, col, dur, follow) {      // pháp trận xoay dưới chân
    this.add(dur, (g, k, t) => { const X = follow ? follow.x : x, Y = follow ? follow.y : y, a = Math.min(1, k * 6, (1 - k) * 5); g.globalCompositeOperation = 'lighter'; g.translate(X, Y); g.scale(1, .62); g.rotate(t * 1.6); g.globalAlpha = a * .85; g.strokeStyle = col; g.lineWidth = 1.4; for (const q of [1, .82, .4]) { g.beginPath(); g.arc(0, 0, r * q, 0, TAU); g.stroke(); } for (const s of [0, 1]) { g.beginPath(); for (let i = 0; i <= 3; i++) { const q = i / 3 * TAU + s * Math.PI / 3; g.lineTo(Math.cos(q) * r * .82, Math.sin(q) * r * .82); } g.stroke(); } g.fillStyle = '#fff'; for (let i = 0; i < 8; i++) { const q = i / 8 * TAU - t * 3; g.fillRect(Math.cos(q) * r * .91 - 1, Math.sin(q) * r * .91 - 1, 2, 2); } }, { ground: true });
  },
  // Xác quái vỡ thành mảnh ảnh
  shatter(im, sx, sy, w, h, x, y, s, col, dir) {
    const n = 4, P = []; for (let j = 0; j < n; j++)for (let i = 0; i < n; i++) { const a = dir === undefined ? rand(0, TAU) : dir + rand(-1, 1), v = rand(20, 85); P.push([i, j, Math.cos(a) * v, Math.sin(a) * v - 45, rand(.5, 1)]); } const pw = w / n, ph = h / n;
    this.add(.62, (g, k, t) => { for (const [i, j, vx, vy, l] of P) { const a = 1 - k / l; if (a <= 0) continue; const X = x + (i * pw - w / 2) * s + vx * t, Y = y + (j * ph - h) * s + vy * t + 150 * t * t; g.globalAlpha = a; g.drawImage(im, sx + i * pw, sy + j * ph, pw, ph, X, Y, pw * s * (1 - k * .4), ph * s * (1 - k * .4)); } g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - k) * .55; const r = 18 * s * (.5 + k); g.drawImage(Vfx.dot(col), x - r, y - 8 * s - r, r * 2, r * 2); });
  },
  soul(x, y, col, n = 4) { for (let i = 0; i < n; i++) { const a = rand(0, TAU), v = rand(20, 45); this.add(.7 + i * .05, (g, k) => { const P = G.P, e = k * k, X = lerp(x + Math.cos(a) * v * easeOut(Math.min(1, k * 2)), P.x, e), Y = lerp(y - 8 + Math.sin(a) * v * .7 * easeOut(Math.min(1, k * 2)), P.y - 6, e); Vfx.glow(g, X, Y, 6, col, .9); g.fillStyle = '#fff'; g.fillRect(Math.round(X) - 1, Math.round(Y) - 1, 2, 2); }); } },
  sprite(key, x, y, dur, fn) { this.add(dur, (g, k, t) => { const o = fn(k, t), im = IMG[key], F = FX[key.replace(/^fx\//, '')]; g.globalCompositeOperation = o.opaque ? 'source-over' : 'lighter'; g.globalAlpha = clamp(o.a ?? 1, 0, 1); g.translate(o.x ?? x, o.y ?? y); if (o.sy) g.scale(1, o.sy); if (o.rot) g.rotate(o.rot); if (o.flip) g.scale(-1, 1); const s = o.s || 1; if (F) { const fr = o.fr !== undefined ? o.fr % F[1] : Math.floor(t * F[2]) % F[1]; { const cc = fxContent(key, F[0], im.height); g.drawImage(im, fr * F[0], 0, F[0], im.height, -(cc[0] + cc[2] / 2) * s, -(cc[1] + cc[3] / 2) * s, F[0] * s, im.height * s); } } else g.drawImage(im, -im.width * s / 2, -im.height * s / 2, im.width * s, im.height * s); }, { ground: !!fn.ground }); },
  beam(x, y, a, len, w, col) { return { x, y, a, len, w, col }; },
  drawBeam(g, b, T) { g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.globalCompositeOperation = 'lighter'; const p = 1 + Math.sin(T * 40) * .14; for (const [k, c, al] of [[1.9, b.col, .22], [1.15, b.col, .6], [.5, '#ffffff', .95]]) { g.globalAlpha = al; g.fillStyle = c; g.fillRect(0, -b.w * k * p / 2, b.len, b.w * k * p); } g.restore(); this.glow(g, b.x, b.y, b.w * 1.7, b.col, .9); },
};

// ----- Thời tiết: cap số hạt, vẽ trong toạ độ màn hình -----
const WEATHER = {
  leaf: { cap: 10, img: 'p_leaf', v: 20, sway: 14 }, pink: { cap: 9, img: 'p_pink', v: 20, sway: 14 }, maple: { cap: 15, img: 'p_maple', v: 22, sway: 16 }, snow: { cap: 50, img: 'p_snow', v: 30, sway: 14 },
  spark: { cap: 24, img: 'p_spark', v: 14, sway: 8 }, dust: { cap: 18 }, rain: { cap: 70 }, ember: { cap: 34 }, wisp: { cap: 22 }, mote: { cap: 26 }, fog: { cap: 0 },
  aurora: { cap: 5, pfx: 'pfx_aurora', v: 8, sway: 10 }, fireflies: { cap: 16, pfx: 'pfx_fireflies', v: 10, sway: 12 }, cherry: { cap: 14, pfx: 'pfx_cherry-blossoms', v: 20, sway: 16 }, leaves: { cap: 14, pfx: 'pfx_falling-leaves', v: 22, sway: 18 }, blizzard: { cap: 60, pfx: 'pfx_blizzard', v: 34, sway: 14 }, clouds: { cap: 4, pfx: 'pfx_clouds', v: 6, sway: 8 },
};
const Ambient = {
  night() { const d = G.W.def; if (!d.day) return 0; const m = ((G.S.clock != null ? G.S.clock : 480) % 1440) / 1440; return clamp((Math.cos((m - .02) * TAU) - .35) / .5, 0, 1); },      // theo đồng hồ nông trại: tối khoảng 20h–5h
  dark() { const d = G.W.def; return Math.max(d.dark || 0, this.night() * .52); },
  step(dt) {
    const d = G.W.def, k = (G.S && G.S.wx === 'rain' && !d.sky) ? 'rain' : d.weather, c = WEATHER[k] || {}, w = G.weather, vw = G.vw, vh = G.vh;
    if (w.length < (c.cap || 0) * (G.low() ? .4 : 1) && Math.random() < dt * c.cap * (k === 'rain' ? 5 : 1)) { const up = k === 'ember' || k === 'wisp'; w.push({ x: rand(-20, vw + 40), y: k === 'dust' || k === 'mote' ? rand(0, vh) : up ? vh + 6 : -8, s: rand(.6, 1.3), t: rand(0, 9), l: k === 'mote' ? 5 : 12, pfx: c.pfx || null }); }
    for (const p of w) {
      p.t += dt; p.l -= dt;
      if (k === 'dust') { p.x -= 90 * p.s * dt; p.y += Math.sin(p.t * 2) * 6 * dt; } else if (k === 'rain') { p.y += 330 * p.s * dt; p.x -= 60 * p.s * dt; } else if (k === 'ember') { p.y -= 34 * p.s * dt; p.x += Math.sin(p.t * 2.4) * 22 * dt; } else if (k === 'wisp') { p.y -= 15 * p.s * dt; p.x += Math.sin(p.t * 1.3) * 14 * dt; } else if (k === 'mote') { p.y += Math.sin(p.t) * 6 * dt; p.x += Math.cos(p.t * .7) * 6 * dt; }
      else { p.y += c.v * p.s * dt; p.x -= (k === 'spark' ? -Math.sin(p.t) * 8 : 10 + Math.sin(p.t * 2) * c.sway) * dt; }
    }
    G.weather = w.filter(p => p.l > 0 && p.y < vh + 10 && p.y > -20 && p.x > -30);
    if (k === 'rain') { if (Math.random() < dt * 26) { const x = G.cx + rand(0, vw), y = G.cy + rand(0, vh); Vfx.add(.24, (g, q) => { g.globalAlpha = .55 * (1 - q); g.strokeStyle = '#cfeaf0'; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, 1 + q * 4, .6 + q * 2, 0, 0, TAU); g.stroke(); }, { ground: true }); } if ((this.bolt = (this.bolt ?? 9) - dt) < 0) { this.bolt = rand(9, 20); G.flash = Math.max(G.flash, .09); Sound.sfx('boom2', .16, .6); } }
    const L = d.lava; if (L && Math.random() < dt * 9) { const c = G.W.wet[Math.floor(Math.random() * G.W.wet.length)]; if (c && c[2]) { const x = c[0] * TILE + rand(3, 13), y = c[1] * TILE + rand(3, 13); Vfx.add(.7, (g, q) => { const r = q < .75 ? q * 5 : 0; if (r) { g.fillStyle = '#fff2b0'; g.globalAlpha = .8; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = L; g.beginPath(); g.arc(x, y, r * .7, 0, TAU); g.fill(); } else Vfx.glow(g, x, y - (q - .75) * 40, 6, L, 1); }, { ground: true }); } }
  },
  // Mặt nước gợn sáng, dung nham phập phồng
  ground(g, cx, cy, vw, vh, T) {
    const W = G.W, L = W.def.lava;
    for (const [x, y, deep] of W.wet) { const X = x * TILE, Y = y * TILE; if (X < cx - 16 || Y < cy - 16 || X > cx + vw || Y > cy + vh) continue; const h = (x * 7 + y * 13) % 11; if (L) { if (deep && !G.low() && (x + y) % 2 === 0) Vfx.glow(g, X + 8, Y + 8, 20, L, .22 + Math.sin(T * 1.6 + h) * .1); } else { const f = (T * 5 + h * 3.7) % 40; if (deep && f < 4) g.drawImage(IMG['fx/ripple'], Math.floor(f) * 16, 0, 16, 16, X, Y, 16, 16); if (deep && Math.floor(T * 1.7 + h * 1.3) % 6 === 0) { g.globalAlpha = .5; g.fillStyle = '#fff'; g.fillRect(X + 3 + h % 7, Y + 4 + (h * 3) % 8, 3, 1); g.globalAlpha = 1; } } }
  },
  cloudTex() { if (this.ct) return this.ct; const c = this.ct = document.createElement('canvas'); c.width = 420; c.height = 300; const g = c.getContext('2d'), R = seeded(5); for (let i = 0; i < 5; i++) { const x = 60 + R() * 300, y = 50 + R() * 200; for (let j = 0; j < 7; j++) { const r = 24 + R() * 34, X = x + (R() - .5) * 100, Y = y + (R() - .5) * 46, q = g.createRadialGradient(X, Y, r * .2, X, Y, r); q.addColorStop(0, 'rgba(12,24,52,.30)'); q.addColorStop(1, 'rgba(12,24,52,0)'); g.fillStyle = q; g.fillRect(X - r, Y - r, r * 2, r * 2); } } return c; },
  // Lớp phủ màn hình: bóng mây, tia nắng, hạt, tối và đèn, phủ màu
  screen(g, cx, cy, vw, vh, T) {
    const W = G.W, d = W.def, k = (G.S && G.S.wx === 'rain' && !W.def.sky) ? 'rain' : d.weather, night = this.night(), P = G.P;
    const low = G.low(); if (d.day && night < .9 && !low) { const c = this.cloudTex(), ox = ((T * 7 - cx) % 420 + 420) % 420, oy = ((T * 2.4 - cy) % 300 + 300) % 300; g.globalAlpha = .55 * (1 - night); for (let x = ox - 420; x < vw; x += 420)for (let y = oy - 300; y < vh; y += 300)g.drawImage(c, Math.round(x), Math.round(y)); g.globalAlpha = 1; }
    if (d.grade && !low) { g.globalCompositeOperation = 'soft-light'; g.globalAlpha = Math.min(1, d.grade[1] * 2.6); g.fillStyle = d.grade[0]; g.fillRect(0, 0, vw, vh); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    // tối và nguồn sáng
    const dark = this.dark(), L = this.lights(T);
    if (dark > .02) {
      const q = G.dk.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; q.clearRect(0, 0, vw, vh); q.fillStyle = d.dark ? `rgba(14,14,44,${dark})` : `rgba(16,22,66,${dark})`; q.fillRect(0, 0, vw, vh); q.globalCompositeOperation = 'destination-out'; const S = this.hole(); for (const [x, y, r, , a] of L) { const X = x - cx, Y = y - cy, R = r * 1.5; if (X < -R || Y < -R || X > vw + R || Y > vh + R) continue; q.globalAlpha = Math.min(1, a * 1.5); q.drawImage(S, X - R, Y - R, R * 2, R * 2); } g.drawImage(G.dk, 0, 0);
    }
    if (!low) for (const [x, y, r, col, a, lamp] of L) { if (!col || (lamp && dark < .1)) continue; const X = x - cx, Y = y - cy; if (X < -r || Y < -r || X > vw + r || Y > vh + r) continue; this.lampA = lamp ? clamp(dark * 2, 0, 1) : 1; Vfx.glow(g, X, Y, r, col, a * .62 * this.lampA); }
    if (d.rays && night < .6 && !low) { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const x = ((i * 137 + 40 - cx * .35) % (vw + 160) + vw + 160) % (vw + 160) - 80, a = (.05 + Math.sin(T * .5 + i * 2) * .025) * (1 - night), w = 26 + i * 9; const q = g.createLinearGradient(0, 0, 0, vh); q.addColorStop(0, `rgba(255,244,190,${a * 1.8})`); q.addColorStop(1, 'rgba(255,244,190,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(x + 70, 0); g.lineTo(x + 70 + w, 0); g.lineTo(x - 50 + w, vh); g.lineTo(x - 50, vh); g.fill(); } g.globalCompositeOperation = 'source-over'; }
    if (d.flies || night > .4) { const c = d.flies || '#e8ff8a'; for (let i = 0; i < 16; i++) { const x = ((i * 97.3 + Math.sin(T * .5 + i) * 26 - cx) % (vw + 40) + vw + 40) % (vw + 40) - 20, y = ((i * 61.7 + Math.cos(T * .43 + i * 1.7) * 20 - cy) % (vh + 40) + vh + 40) % (vh + 40) - 20, a = Math.max(0, Math.sin(T * 1.5 + i * 2.1)); if (a > .05) { Vfx.glow(g, x, y, 7, c, a * .8); g.fillStyle = '#fff'; g.globalAlpha = a; g.fillRect(x | 0, y | 0, 1, 1); g.globalAlpha = 1; } } }
    const C = WEATHER[k] || {};
    for (const p of G.weather) {
      if (k === 'dust') { g.globalAlpha = .35; g.fillStyle = '#ffe2b0'; g.fillRect(p.x | 0, p.y | 0, 5 * p.s | 0, 1); } else if (k === 'rain') { g.globalAlpha = .34; g.strokeStyle = '#cfeaf5'; g.lineWidth = 1; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + 2.4 * p.s, p.y - 12 * p.s); g.stroke(); } else if (k === 'ember') { const a = Math.min(1, p.y / vh * 1.4); Vfx.glow(g, p.x, p.y, 5 * p.s, '#ff7a2a', a * .7); g.globalAlpha = a; g.fillStyle = '#ffe08a'; g.fillRect(p.x | 0, p.y | 0, 1, 1); } else if (k === 'wisp') { const a = Math.sin(p.t * 1.4) * .3 + .5; Vfx.glow(g, p.x, p.y, 8 * p.s, '#5ae0d0', a * .7); g.globalAlpha = a; g.fillStyle = '#e8fff8'; g.fillRect(p.x | 0, p.y | 0, 1, 2); } else if (k === 'mote') { g.globalAlpha = Math.max(0, Math.sin(p.t * 1.5)) * Math.min(1, p.l); g.fillStyle = '#e8fbff'; g.fillRect(p.x | 0, p.y | 0, 1, 1); }
      else if (p.pfx) drawStrip(g, 'fx/' + p.pfx, FX[p.pfx][0], Math.floor(p.t * 8) % FX[p.pfx][1], p.x, p.y, { a: .85, s: p.s * (p.pfx === 'pfx_aurora' || p.pfx === 'pfx_clouds' ? 3 : 1.8) });
      else if (C.img) drawStrip(g, 'fx/' + C.img, PART[C.img.slice(2)][0], Math.floor(p.t * 5) % PART[C.img.slice(2)][1], p.x, p.y, { a: .9 }); g.globalAlpha = 1;
    }
    const fog = (a, sp) => { g.globalAlpha = a; const o = (T * sp - cx * .3) % 320; for (let i = -2; i < vw / 320 + 2; i++) for (let j = 0; j < vh / 180 + 1; j++) g.drawImage(IMG['fx/fog'], Math.round(i * 320 + o), j * 180); g.globalAlpha = 1; };
    if (d.sky && !low) fog(.16, 9); if (d.dark && !low) fog(k === 'rain' ? .15 : .09, 6);
    if (!this.vg || this.vg.width !== vw || this.vg.height !== vh) { const c = this.vg = document.createElement('canvas'); c.width = vw; c.height = vh; const v = c.getContext('2d'), q = v.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * .48, vw / 2, vh / 2, Math.hypot(vw, vh) * .56); q.addColorStop(0, 'rgba(6,14,30,0)'); q.addColorStop(1, 'rgba(6,14,30,.36)'); v.fillStyle = q; v.fillRect(0, 0, vw, vh); } g.drawImage(this.vg, 0, 0);
  },
  hole() { if (this.hl) return this.hl; const c = this.hl = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 6, 64, 64, 64); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(.45, 'rgba(0,0,0,.72)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return c; },
  // [x, y, bán kính, màu, độ sáng, chỉ sáng ban đêm]
  lights(T) {
    const W = G.W, P = G.P, L = [[P.x, P.y - 6, 78 + Math.sin(T * 5) * 2, null, 1]]; for (const q of W.glows) L.push(q[5] ? [q[0], q[1], q[2] + Math.sin(T * 7 + q[0]) * 1.5, q[3], q[4], true] : q);
    const s = W.def.shrine; if (s) L.push([s[0] * 16 + 16, s[1] * 16 + 14, 40, '#7fd8ff', .45 + Math.sin(T * 2) * .1]); for (const p of G.portals) L.push([p.x, p.y - 4, 44, '#c08aff', .6]); if (G.boss && G.boss.alpha > .1) L.push([G.boss.x, G.boss.y - 14, 56, ELEM[G.boss.b.el || 'none'][0], .3]);
    if (W.def.lava) for (const [x, y, deep] of W.wet) if (deep && x % 3 === 0 && y % 2 === 0) L.push([x * 16 + 8, y * 16 + 8, 30, null, .8]);
    for (const q of G.shots) L.push([q.x, q.y, (q.r || 5) * 3.2 + 6, q.color(), .75]); const nf = Math.min(1, 4 / Math.max(1, G.fxs.length)); for (const f of G.fxs) { const c = { explosion: '#ff8a3a', flam: '#ff7a2a', thunder: '#a8c0ff', iceb: '#7fd8ff', ice: '#7fd8ff', pillar: '#7fd8ff', aura: '#e08ad0', water: '#6fd0e8' }[f.k]; if (c && f.t > 0) L.push([f.x, f.y, 26 * (f.s || 1), c, .12 + .4 * nf]); } for (const b of G.beams) for (let i = 0; i < 6; i++) L.push([b.x + Math.cos(b.a) * b.len * i / 6, b.y + Math.sin(b.a) * b.len * i / 6, 24, null, .8]);
    for (const m of G.mobs) if (m.burn > 0) L.push([m.x, m.y - 6, 18, '#ff7a2a', .6]); return L;
  },
};
