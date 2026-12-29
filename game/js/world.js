// ===== Sinh bản đồ: khoét vùng đi lại, nối ô địa hình, đặt cây cối và công trình =====
'use strict';
// Bảng tra 47 ô nối (N1 E2 S4 W8, NE16 SE32 SW64 NW128) -> vị trí trong tileset
const BLOB = { 38: [0, 0], 110: [1, 0], 76: [2, 0], 4: [3, 0], 6: [4, 0], 78: [5, 0], 46: [6, 0], 12: [7, 0], 14: [8, 0], 175: [9, 0], 55: [0, 1], 255: [1, 1], 205: [2, 1], 5: [3, 1], 23: [4, 1], 223: [5, 1], 191: [6, 1], 141: [7, 1], 159: [8, 1], 95: [9, 1], 19: [0, 2], 155: [1, 2], 137: [2, 2], 1: [3, 2], 39: [4, 2], 239: [5, 2], 127: [6, 2], 77: [7, 2], 111: [8, 2], 47: [9, 2], 79: [10, 2], 2: [0, 3], 10: [1, 3], 8: [2, 3], 0: [3, 3], 3: [4, 3], 139: [5, 3], 27: [6, 3], 9: [7, 3], 11: [8, 3], 31: [9, 3], 143: [10, 3], 7: [4, 4], 207: [5, 4], 63: [6, 4], 13: [7, 4], 15: [8, 4] };
const worldCache = {};

// Ô đất trồng được: tìm vùng đất trống đẹp nhất quanh mỏ neo của từng bản đồ nông nghiệp (xác định, cố định theo seed)
const FARM_ANCHORS = { village: [24, 28, 16, 9], forest: [23, 28, 15, 9], snow: [25, 22, 12, 7], desert: [25, 27, 15, 9], ruins: [25, 28, 15, 9], farm: [32, 11, 18, 10, 72] };
function farmSpots(W) {
  const A = FARM_ANCHORS[W.id]; if (!A) return [];
  const d = W.def, bad = [];
  if (d.shrine) bad.push(d.shrine);
  for (const k in d.spawn || {}) bad.push(d.spawn[k]);
  const ok = (x, y) => W.in(x, y) && W.walk[W.i(x, y)] && !W.water[W.i(x, y)] && !W.solid[W.i(x, y)] && !W.path[W.i(x, y)] && !bad.some(([bx, by]) => Math.abs(bx - x) <= 2 && Math.abs(by - y) <= 2);
  let best = null;
  for (let oy = -3; oy <= 3; oy++) for (let ox = -4; ox <= 4; ox++) {
    const cx = A[0] + ox, cy = A[1] + oy, w = A[2], h = A[3]; let score = 0;
    for (let y = cy - (h >> 1); y < cy - (h >> 1) + h; y++) for (let x = cx - (w >> 1); x < cx - (w >> 1) + w; x++) if (ok(x, y)) score++;
    if (!best || score > best.score) best = { score, cx, cy };
  }
  const countIn = (w, h) => { let n = 0; for (let y = best.cy - (h >> 1); y < best.cy - (h >> 1) + h; y++) for (let x = best.cx - (w >> 1); x < best.cx - (w >> 1) + w; x++) if (ok(x, y)) n++; return n; };
  let w = A[2], h = A[3];
  while (countIn(w, h) > (A[4] || 44) && (w > 4 || h > 4)) { if (w >= h && w > 4) w--; else if (h > 4) h--; else w--; }   // thu hẹp thành một thửa ruộng liền mạch
  let tiles = [];
  for (let y = best.cy - (h >> 1); y < best.cy - (h >> 1) + h; y++) for (let x = best.cx - (w >> 1); x < best.cx - (w >> 1) + w; x++) if (ok(x, y)) tiles.push([x, y]);
  return tiles.map(([x, y]) => ({ tx: x, ty: y, x: x * TILE + 8, y: y * TILE + 14, key: W.id + ':' + x + ',' + y }));
}

class World {
  constructor(id) {
    const d = this.def = MAPS[id]; this.id = id; this.w = d.w; this.h = d.h; const n = d.w * d.h;
    this.rng = seeded(d.seed);
    for (const k of ['walk', 'path', 'water', 'bridge', 'solid', 'used', 'keep', 'gate']) this[k] = new Uint8Array(n);
    this.objs = []; this.pots = []; this.nodes = []; this.chests = []; this.glows = []; this.wet = [];
    this.nat = d.nat || 'tile/nature'; this.floorTex = d.tex || 'tile/floor'; this.waterTex = (d.water && d.water[2]) || 'tile/water';
    this.carve(); this.place(); this.fill(); this.farmSpots = farmSpots(this); this.bake(); this.minimap();
  }
  // Tinh thể phát sáng theo cột màu trong tileset
  crystal(t, x, y) { if (t[0] === 'tile/nature' && t[2] >= 14 && t[2] <= 16 && t[1] < 4 && t[3] === 1) this.glows.push([(x + .5) * TILE, (y + .5) * TILE, 30, ['#ff8a4a', '#5cc8ff', '#e07ac8', '#a8e05a'][t[1]], .5]); if (t[0] === 'tile/nature' && t[1] === 7 && t[2] === 16) this.glows.push([(x + 1) * TILE, (y + 1) * TILE, 38, '#c08aff', .4]); }
  i(x, y) { return y * this.w + x; }
  in(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  disk(m, cx, cy, r, v = 1) { for (let y = Math.floor(cy - r); y <= cy + r; y++)for (let x = Math.floor(cx - r); x <= cx + r; x++)if (this.in(x, y) && Math.hypot(x - cx, y - cy) <= r) m[this.i(x, y)] = v; }
  noise(a) { return Math.sin(a * 3 + this.ns) * .5 + Math.sin(a * 5 + this.ns * 2.3) * .5; }
  ellipse(cx, cy, rx, ry, m, wob = .16) { this.ns = this.rng() * 9; for (let y = 1; y < this.h - 1; y++)for (let x = 1; x < this.w - 1; x++) { const dx = (x - cx) / rx, dy = (y - cy) / ry; if (Math.hypot(dx, dy) < 1 + wob * this.noise(Math.atan2(dy, dx))) m[this.i(x, y)] = 1; } }
  arenaV(px, py) { const b = this.def.boss; return b ? Math.hypot((px / TILE - .5 - b[1]) / b[3], (py / TILE - .5 - b[2]) / b[4]) : 9; }
  carve() {
    const d = this.def;
    for (const r of d.rooms) this.ellipse(...r, this.walk);
    if (d.boss) this.ellipse(d.boss[1], d.boss[2], d.boss[3], d.boss[4], this.walk, d.sky ? .06 : .04);
    for (const [x0, y0, x1, y1] of d.links) {     // đường mòn uốn lượn nhẹ
      const L = Math.hypot(x1 - x0, y1 - y0), px = -(y1 - y0) / L, py = (x1 - x0) / L, a = (this.rng() - .5) * Math.min(4, L * .22), fl = (x1 === 0 || y1 === 0 || x0 === 0 || y0 === 0 || x1 === d.w - 1 || y1 === d.h - 1 || x0 === d.w - 1 || y0 === d.h - 1) ? 0 : 1;
      for (let t = 0; t <= L * 2; t++) { const k = t / (L * 2), o = Math.sin(k * Math.PI * 2) * a * fl, x = Math.round(lerp(x0, x1, k) + px * o), y = Math.round(lerp(y0, y1, k) + py * o); this.disk(this.walk, x, y, 2.3); for (const [ox, oy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (this.in(x + ox, y + oy)) this.path[this.i(x + ox, y + oy)] = 1; }
    }
    if (d.river) for (let k = 0; k < d.river.length - 1; k++) { const [a, b] = [d.river[k], d.river[k + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) * 2; for (let t = 0; t <= L; t++) this.disk(this.water, Math.round(lerp(a[0], b[0], t / L)), Math.round(lerp(a[1], b[1], t / L)), 1.5); }
    for (const [cx, cy, rx, ry] of d.ponds || []) { if (d.ring) this.ellipse(cx, cy, rx + 2, ry + 2, this.path, .05); this.ellipse(cx, cy, rx + .55, ry + .55, this.water, 0); }
    if (d.ponds) for (let k = 0; k < this.water.length; k++) if (this.water[k]) { const n = this.water[k - 1] + this.water[k + 1] + this.water[k - this.w] + this.water[k + this.w]; if (n < 2) this.water[k] = 0; }
    for (const [x, y, w, h] of d.bridges || []) for (let j = y; j < y + h; j++)for (let i = x; i < x + w; i++)this.bridge[this.i(i, j)] = 1;
    for (let i = 0; i < this.walk.length; i++) { if (this.water[i]) { this.path[i] = d.ring ? 1 : 0; if (this.bridge[i]) this.walk[i] = 1; else this.solid[i] = 1; } if (this.path[i] && !this.walk[i] && !this.water[i]) this.path[i] = d.ring ? 1 : 0; if (!this.walk[i]) this.solid[i] = 1; }
    if (d.sky) this.path.set(this.walk);
  }
  addObj(t, x, y, o = {}) {        // x,y theo ô; vật cản ở phần chân
    this.crystal(t, x, y); const [im0, sx, sy, w, h] = t, img = im0 === 'tile/nature' ? this.nat : im0, foot = o.foot ?? (h >= 3 ? 2 : 1);
    this.objs.push({ img, sx: sx * TILE, sy: sy * TILE, w: w * TILE, h: h * TILE, x: x * TILE, y: y * TILE, base: (y + h) * TILE - 3 });
    if (o.h2) { const q = o.h2; this.objs.push({ img: q[0], sx: q[1] * TILE, sy: q[2] * TILE, w: q[3] * TILE, h: q[4] * TILE, x: x * TILE, y: (y + h) * TILE, base: (y + h + q[4]) * TILE - 3 }); this.objs[this.objs.length - 2].base = (y + h + q[4]) * TILE - 4; }
    const H2 = h + (o.h2 ? o.h2[4] : 0);
    for (let j = 0; j < H2; j++)for (let i = 0; i < w; i++) { if (!this.in(x + i, y + j)) continue; const k = this.i(x + i, y + j); this.used[k] = 1; const s = o.posts ? (j === H2 - 1 && i !== 1) : j >= H2 - (o.h2 ? 3 : foot); if (s) this.solid[k] = 1; }
  }
  free(x, y, w = 1, h = 1, pad = 0) { for (let j = y - pad; j < y + h + pad; j++)for (let i = x - pad; i < x + w + pad; i++) { if (!this.in(i, j)) return false; const k = this.i(i, j), core = i >= x && j >= y && i < x + w && j < y + h; if ((this.solid[k] && this.walk[k]) || this.used[k]) return false; if (core && (!this.walk[k] || this.path[k] || this.keep[k] || this.bridge[k])) return false; } return true; }
  place() {
    const d = this.def, R = this.rng;
    const key = [d.shrine, ...Object.values(d.spawn), ...(d.npcs || []).map(n => [n.x, n.y]), ...(d.animals || []).map(a => [a[1], a[2]]), ...(d.chests || []), d.cat].filter(Boolean);
    for (const [x, y] of key) this.disk(this.keep, x, y, 1.6);
    if (d.shrine) this.addObj(H(3, 19, 2, 2), d.shrine[0], d.shrine[1]);
    for (const b of d.build || []) this.addObj(b.t, b.x, b.y, b);
    for (const b of d.build || []) if (b.t[0] !== 'tile/element' && b.t[3] >= 3 && b.t[4] >= 3 && !b.posts) this.glows.push([(b.x + b.t[3] / 2) * TILE, (b.y + b.t[4] + (b.h2 ? b.h2[4] : 0) - .6) * TILE, 44, '#ffb35a', .5, true]);
    for (const [x, y] of d.lamps || []) this.glows.push([(x + .5) * TILE, (y + .5) * TILE, 40, '#ff9a4a', .6, true]);
    for (const [x, y] of d.pots || []) this.pots.push({ x: x * TILE + 8, y: y * TILE + 12, id: x + '_' + y });
    for (const [x, y, loot] of d.chests || []) { const s = this.nearFree(x, y); this.used[this.i(s[0], s[1])] = 1; this.solid[this.i(s[0], s[1])] = 1; this.chests.push({ x: s[0] * TILE + 8, y: s[1] * TILE + 14, loot, id: this.id + x + '_' + y }); }
    const scat = (n, f) => { for (let k = 0, t = 0; k < n && t < n * 40; t++) { const x = 2 + Math.floor(R() * (d.w - 4)), y = 2 + Math.floor(R() * (d.h - 4)); if (this.arenaV(x * TILE, y * TILE) < 1.25) continue; if (f(x, y)) k++; } };
    if (d.scatter) {
      scat(d.scatter, (x, y) => { const t = R() < .62 ? d.trees[Math.floor(R() * d.trees.length)] : d.rocks[Math.floor(R() * d.rocks.length)]; if (!this.free(x, y, t[3], t[4], 1)) return false; if (t[0] === 'bamboo') { for (let i = 0; i < t[3]; i++) { this.addObj(N(11, 8, 1, 3), x + i, y, { foot: 1 }); const o = this.objs[this.objs.length - 1]; o.y -= (i * 5 + x) % 9; o.h += 0; } return true; } this.addObj(t, x, y, { foot: 1 }); return true; });
      for (const [n, kind] of [[d.herbs || 0, 'herb'], [d.ores || 0, 'ore']]) scat(n, (x, y) => { if (!this.free(x, y, 1, 1, 1)) return false; this.used[this.i(x, y)] = 1; if (kind === 'ore') this.solid[this.i(x, y)] = 1; this.nodes.push({ kind, x: x * TILE + 8, y: y * TILE + 14, cx: x, cy: y, hp: 3, id: kind + x + '_' + y }); return true; });
      if (!d.npcs) scat(8, (x, y) => { if (!this.free(x, y, 1, 1, 1)) return false; this.pots.push({ x: x * TILE + 8, y: y * TILE + 12, id: x + '_' + y }); this.used[this.i(x, y)] = 1; return true; });
      this.deco = []; scat(d.w * d.h / 30, (x, y) => { if (!this.free(x, y)) return false; this.used[this.i(x, y)] = 1; this.deco.push([d.decor[Math.floor(R() * d.decor.length)], x, y]); return true; });
    } else this.deco = [];
  }
  nearFree(x, y) { for (let r = 0; r < 6; r++)for (let j = -r; j <= r; j++)for (let i = -r; i <= r; i++) { const X = x + i, Y = y + j; if (this.in(X, Y) && this.walk[this.i(X, Y)] && !this.solid[this.i(X, Y)] && !this.path[this.i(X, Y)]) return [X, Y]; } return [x, y]; }
  fill() {                      // lấp kín vùng không đi được bằng rừng cây / núi đá
    const d = this.def, R = this.rng, occ = new Uint8Array(this.w * this.h); this.filler = []; if (d.sky) return;
    const ok = (x, y, w, h) => { for (let j = 0; j < h; j++)for (let i = 0; i < w; i++) { if (x + i >= this.w || y + j >= this.h) return false; const k = this.i(x + i, y + j); if (this.walk[k] || this.water[k] || occ[k] || this.used[k]) return false; } return true; };
    const put = (t, x, y) => { for (let j = 0; j < t[4]; j++)for (let i = 0; i < t[3]; i++)occ[this.i(x + i, y + j)] = 1; this.filler.push([t, x, y]); };
    for (let y = 0; y < this.h; y++)for (let x = 0; x < this.w; x++) {
      if (!ok(x, y, 1, 1)) continue; const b = d.big[Math.floor(R() * d.big.length)], m = d.mid[Math.floor(R() * d.mid.length)];
      if (R() < .75 && ok(x, y, b[3], b[4])) put(b, x, y); else if (ok(x, y, 2, 2)) put(m, x, y); else put(d.small[Math.floor(R() * d.small.length)], x, y);
    }
  }
  mask(m, x, y) { const g = (a, b) => { const X = clamp(x + a, 0, this.w - 1), Y = clamp(y + b, 0, this.h - 1); return m[this.i(X, Y)]; }; const n = g(0, -1), e = g(1, 0), s = g(0, 1), w = g(-1, 0); return (n ? 1 : 0) | (e ? 2 : 0) | (s ? 4 : 0) | (w ? 8 : 0) | (n && e && g(1, -1) ? 16 : 0) | (s && e && g(1, 1) ? 32 : 0) | (s && w && g(-1, 1) ? 64 : 0) | (n && w && g(-1, -1) ? 128 : 0); }
  bake() {
    const d = this.def, c = this.ground = document.createElement('canvas'); c.width = this.w * TILE; c.height = this.h * TILE; const g = c.getContext('2d'), R = this.rng;
    const T = (img, sx, sy, x, y, w = 1, h = 1) => g.drawImage(IMG[img], sx * TILE, sy * TILE, w * TILE, h * TILE, x * TILE, y * TILE, w * TILE, h * TILE);
    if (d.sky) {
      const gr = g.createLinearGradient(0, 0, 0, c.height); gr.addColorStop(0, d.sky[0]); gr.addColorStop(.6, d.sky[1]); gr.addColorStop(1, d.sky[2]); g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = '#fff'; for (let i = 0; i < 160; i++) { g.globalAlpha = .2 + R() * .6; g.fillRect(R() * c.width | 0, R() * c.height | 0, 1, 1); } g.globalAlpha = .35;
      for (let i = 0; i < 26; i++)g.drawImage(IMG['fx/clouds'], R() * c.width - 60 | 0, R() * c.height | 0, 80 * (1 + i % 2), 36 * (1 + i % 2)); g.globalAlpha = 1;
    }
    for (let y = 0; y < this.h; y++)for (let x = 0; x < this.w; x++) {
      const k = this.i(x, y);
      if (d.sky) { if (this.walk[k]) { const b = BLOB[this.mask(this.walk, x, y)] || [1, 1]; T('tile/cloud', b[0], b[1], x, y); } continue; }
      const [fx, fy] = d.floor, FT = this.floorTex, WT = this.waterTex; T(FT, fx + (R() < .12 ? 1 + Math.floor(R() * 4) : 0), fy + 5, x, y);
      if (this.path[k]) { const q = this.mask(this.path, x, y), b = BLOB[q] || [1, 1]; T(FT, fx + b[0], fy + b[1], x, y); if (q === 255 && R() < .12 && !this.water[k]) T(FT, fx + (R() < .5 ? 0 : 1), fy + 4, x, y); }
      if (this.water[k]) { const b = BLOB[this.mask(this.water, x, y)] || [1, 1]; T(WT, d.water[0] + b[0], d.water[1] + b[1], x, y); if (!this.bridge[k]) this.wet.push([x, y, this.mask(this.water, x, y) === 255]); }
      if (this.bridge[k]) { const b = BLOB[this.mask(this.bridge, x, y)] || [1, 1]; T('tile/water', b[0], 12 + b[1], x, y); }
    }
    const NT = k => k === 'tile/nature' ? this.nat : k; for (const [t, x, y] of this.deco) T(NT(t[0]), t[1], t[2], x, y);
    for (const [t, x, y] of this.filler) if (t[0] === 'bamboo') { for (let i = 0; i < 3; i++) g.drawImage(IMG[this.nat], 176, 128, 16, 48, x * TILE + i * 16, y * TILE - [3, 8, 0][i], 16, 48); } else { this.crystal(t, x, y); T(NT(t[0]), t[1], t[2], x, y, t[3], t[4]); }
    this.shade(g);
    if (d.boss) {      // vòng ấn cổ ở đấu trường trùm
      const [, bx, by, rx, ry] = d.boss; g.save(); g.globalAlpha = .28; g.strokeStyle = d.sky || (d.floor[1] === 14 && d.floor[0] === 0) ? '#5b8fb8' : '#2a1c18'; for (const q of d.sky ? [.3, .34, .6, .66, .7] : [.55, .62]) for (let a = 0; a < 200; a++) { if (a % 8 > 5) continue; const X = (bx + .5 + Math.cos(a / 200 * TAU) * rx * q) * TILE | 0, Y = (by + .5 + Math.sin(a / 200 * TAU) * ry * q) * TILE | 0; g.fillStyle = g.strokeStyle; g.fillRect(X, Y, 2, 2); } g.restore();
    }
  }
  // Bóng mềm dọc chân rừng, giúp vùng đi lại nổi khối hơn
  shade(g) {
    g.fillStyle = 'rgba(8,16,36,.13)';
    for (let y = 1; y < this.h - 1; y++)for (let x = 1; x < this.w - 1; x++) { const k = this.i(x, y); if (!this.walk[k] || this.water[k]) continue; const up = !this.walk[k - this.w] && !this.water[k - this.w], le = !this.walk[k - 1] && !this.water[k - 1]; if (up) { g.fillRect(x * TILE, y * TILE, TILE, 7); g.fillRect(x * TILE, y * TILE, TILE, 3); } if (le) g.fillRect(x * TILE, y * TILE, 4, TILE); }
  }
  minimap() {
    const c = this.mini = document.createElement('canvas'); c.width = this.w; c.height = this.h; const g = c.getContext('2d'), d = this.def;
    for (let y = 0; y < this.h; y++)for (let x = 0; x < this.w; x++) { const k = this.i(x, y); g.fillStyle = this.water[k] && !this.bridge[k] ? (d.lava || (d.water && d.water[0] === 13 && d.water[1] === 6 ? '#a45fa0' : '#63c9e0')) : !this.walk[k] ? (d.sky ? '#39608f' : '#1c3a34') : this.solid[k] ? '#5a4334' : this.path[k] ? '#e8c48f' : d.mini; g.fillRect(x, y, 1, 1); }
  }
  blocked(px, py) { const x = Math.floor(px / TILE), y = Math.floor(py / TILE); if (!this.in(x, y)) return true; const k = this.i(x, y); return this.solid[k] || this.gate[k]; }
  hitBox(px, py, hw = 5, hh = 3) { return this.blocked(px - hw, py - hh) || this.blocked(px + hw, py - hh) || this.blocked(px - hw, py + hh) || this.blocked(px + hw, py + hh); }
  // Dịch chuyển có va chạm, tự trượt qua góc
  move(e, dx, dy, hw = 5, hh = 3) {
    let hit = false; const st = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 6)); dx /= st; dy /= st;
    for (let i = 0; i < st; i++) {
      if (dx && !this.hitBox(e.x + dx, e.y, hw, hh)) e.x += dx; else if (dx) { hit = true; if (Math.abs(dy) < .01) for (const s of [-1, 1]) if (!this.hitBox(e.x + dx, e.y + s * 6, hw, hh)) { if (!this.hitBox(e.x, e.y + s * Math.abs(dx), hw, hh)) e.y += s * Math.abs(dx); break; } }
      if (dy && !this.hitBox(e.x, e.y + dy, hw, hh)) e.y += dy; else if (dy) { hit = true; if (Math.abs(dx) < .01) for (const s of [-1, 1]) if (!this.hitBox(e.x + s * 6, e.y + dy, hw, hh)) { if (!this.hitBox(e.x + s * Math.abs(dy), e.y, hw, hh)) e.x += s * Math.abs(dy); break; } }
    }
    return hit;
  }
  setGate(on) { this.gate.fill(0); this.gates = []; if (!on || this.def.sky) return; for (let y = 0; y < this.h; y++)for (let x = 0; x < this.w; x++) { const k = this.i(x, y), v = this.arenaV(x * TILE + 8, y * TILE + 8); if (this.walk[k] && v > 1.06 && v < 1.36) { this.gate[k] = 1; this.gates.push([x, y]); } } }
  randIn(room) { for (let t = 0; t < 60; t++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * .85, x = (room[0] + .5 + Math.cos(a) * r * room[2]) * TILE, y = (room[1] + .5 + Math.sin(a) * r * room[3]) * TILE; if (!this.hitBox(x, y, 7, 5)) return [x, y]; } return [(room[0] + .5) * TILE, (room[1] + .5) * TILE]; }
}
const getWorld = id => worldCache[id] || (worldCache[id] = new World(id));
