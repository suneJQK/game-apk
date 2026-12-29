// ===== Tiện ích, nạp ảnh, âm thanh, điều khiển =====
'use strict';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)], TAU = Math.PI * 2;
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
function seeded(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const $ = s => document.querySelector(s);

const IMG = {}, WHITE = {};
function loadImages(onProgress) {
  let done = 0;
  return Promise.all(MANIFEST.map(k => new Promise((ok, no) => {
    const im = new Image();
    im.onload = () => { IMG[k] = im; onProgress(++done / MANIFEST.length); ok(); };
    im.onerror = () => no(new Error('Không tải được ảnh ' + k));
    im.src = 'assets/' + k + '.png';
  })));
}
// Bóng trắng của sprite, dùng khi trúng đòn
function whiteOf(key) {
  if (WHITE[key]) return WHITE[key];
  const im = IMG[key], c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
  const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  return WHITE[key] = c;
}

// ----- Âm thanh -----
const Sound = {
  ctx: null, buf: {}, music: null, track: '', want: '', vol: { music: .5, sfx: .7 }, last: {},
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.ctx = new AC();
    for (const n of ['slash', 'slash2', 'slash3', 'dash', 'launch', 'hit', 'hit2', 'hurt', 'impact', 'boom', 'boom2', 'fire', 'grass', 'water', 'coin', 'gold', 'item', 'power', 'heal', 'magic', 'magic2', 'spirit', 'ok', 'ok2', 'cancel', 'move', 'voice', 'voice2', 'alert', 'levelup', 'over', 'secret', 'success'])
      new Promise((o, x) => { const q = new XMLHttpRequest(); q.open('GET', 'assets/audio/' + n + '.mp3'); q.responseType = 'arraybuffer'; q.onload = () => q.response && q.response.byteLength ? o(q.response) : x(); q.onerror = x; q.send(); }).then(b => new Promise((o, x) => this.ctx.decodeAudioData(b, o, x))).then(b => { this.buf[n] = b; }).catch(() => { this.buf[n] = null; });
    if (this.want) this.play(this.want);
  },
  sfx(n, v = 1, rate = 1) {
    if (!this.ctx || this.vol.sfx <= 0) return;
    const now = performance.now(); if (now - (this.last[n] || 0) < 45) return; this.last[n] = now;
    const b = this.buf[n];
    if (b === null) { const a = new Audio('assets/audio/' + n + '.mp3'); a.volume = clamp(v * this.vol.sfx, 0, 1); a.play().catch(() => { }); return; }  // mở trực tiếp bằng file://
    if (!b) return;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = v * this.vol.sfx; s.connect(g).connect(this.ctx.destination); s.start();
  },
  play(n) {
    if (!n) { if (this.music) this.music.pause(); this.track = ''; return; }
    this.want = n; if (!this.ctx || this.track === n) return; this.track = n;
    const old = this.music; if (old) { const t = setInterval(() => { old.volume = Math.max(0, old.volume - .05); if (old.volume <= 0) { old.pause(); clearInterval(t); } }, 40); }
    const a = this.music = new Audio('assets/audio/m_' + n + '.mp3'); a.loop = true; a.volume = this.vol.music * .7; a.play().catch(() => { this.track = ''; });
  },
  apply() { if (this.music) { this.music.volume = this.vol.music * .7; } },
  hush(h) { if (this.music) h ? this.music.pause() : this.music.play().catch(() => { }); if (this.ctx) h ? this.ctx.suspend() : this.ctx.resume(); },
};

// ----- Điều khiển: bàn phím, chuột, cảm ứng, tay cầm -----
const Input = {
  keys: {}, jx: 0, jy: 0, hold: {}, queue: [], touch: matchMedia('(pointer: coarse)').matches,
  map: { KeyJ: 'atk', KeyK: 'dash', ShiftLeft: 'dash', Digit1: 's0', Digit2: 's1', Digit3: 's2', Digit4: 's3', Digit5: 's4', Digit6: 's5', Digit7: 's6', Digit8: 's7', KeyU: 's0', KeyI: 's1', KeyO: 's2', KeyP: 's3', KeyZ: 's4', KeyX: 's5', KeyC: 's6', KeyV: 's7', KeyF: 'ult', KeyE: 'use', KeyQ: 'hp', KeyR: 'mp', KeyG: 'auto' },
  init() {
    addEventListener('keydown', e => {
      Sound.init(); if (e.target.tagName === 'INPUT') return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
      if (e.repeat) return; this.keys[e.code] = 1;
      if (UI.key(e.code)) return;
      const a = this.map[e.code]; if (a) this.press(a);
      if (e.code === 'Space' || e.code === 'Enter') this.press(G.near ? 'use' : 'atk');
    });
    addEventListener('keyup', e => { this.keys[e.code] = 0; const a = this.map[e.code]; if (a) this.hold[a] = 0; if (e.code === 'Space') this.hold.atk = 0; });
    addEventListener('blur', () => this.reset());
    addEventListener('pointerdown', e => { Sound.init(); if (e.pointerType === 'touch' && !this.touch) { this.touch = true; UI.touchMode(); } }, true);
    const cv = $('#game'); cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && G.playing()) { G.aimAt(e.clientX, e.clientY); this.press('atk'); } });
    addEventListener('pointerup', e => { if (e.pointerType === 'mouse') this.hold.atk = 0; });
    this.stick();
    for (const b of document.querySelectorAll('[data-act]')) {
      const a = b.dataset.act;
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.classList.add('on'); this.press(a); });
      for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => { b.classList.remove('on'); this.hold[a] = 0; });
    }
  },
  press(a) { this.hold[a] = 1; this.queue.push(a); },
  reset() { this.keys = {}; this.hold = {}; this.jx = this.jy = 0; this.queue.length = 0; },
  stick() {
    const z = $('#stickzone'), base = $('#stick'), nub = $('#nub'); let id = null, ox = 0, oy = 0;
    z.addEventListener('pointerdown', e => { if (id !== null) return; e.preventDefault(); id = e.pointerId; try { z.setPointerCapture(id); } catch (_) { } ox = e.clientX; oy = e.clientY; const r = z.getBoundingClientRect(); base.style.left = ox - r.left + 'px'; base.style.top = oy - r.top + 'px'; base.classList.add('on'); });
    z.addEventListener('pointermove', e => { if (e.pointerId !== id) return; let dx = e.clientX - ox, dy = e.clientY - oy; const l = Math.hypot(dx, dy), m = 46; if (l > m) { dx *= m / l; dy *= m / l; } nub.style.transform = `translate(${dx}px,${dy}px)`; const k = l < 9 ? 0 : 1; this.jx = k * dx / m; this.jy = k * dy / m; });
    const end = e => { if (e.pointerId !== id) return; id = null; this.jx = this.jy = 0; nub.style.transform = ''; base.classList.remove('on'); base.style.left = base.style.top = ''; };
    z.addEventListener('pointerup', end); z.addEventListener('pointercancel', end);
  },
  pads: {},
  poll() {
    const gp = navigator.getGamepads && [...navigator.getGamepads()].find(p => p); this.gx = this.gy = 0; if (!gp) return;
    const [x, y] = gp.axes; if (Math.hypot(x, y) > .25) { this.gx = x; this.gy = y; }
    if (gp.buttons[14]?.pressed) this.gx = -1; if (gp.buttons[15]?.pressed) this.gx = 1; if (gp.buttons[12]?.pressed) this.gy = -1; if (gp.buttons[13]?.pressed) this.gy = 1;
    const m = { 0: 'atk', 1: 'dash', 2: 's0', 3: 'use', 4: 's1', 5: 's2', 6: 'hp', 7: 's3', 8: 'mp', 11: 'ult', 9: 'menu', 10: 'auto' };
    if (UI.open || G.mode === 'title') { const v = this.gy > .5 || this.gx > .5 ? 1 : this.gy < -.5 || this.gx < -.5 ? -1 : 0; if (v && v !== this.pv) UI.move(v); this.pv = v; }
    for (const i in m) { const d = gp.buttons[i]?.pressed; if (d && !this.pads[i]) { Sound.init(); if (!UI.pad(m[i])) this.press(m[i]); } if (!d && this.pads[i]) this.hold[m[i]] = 0; this.pads[i] = d; }
  },
  dir() {
    const k = this.keys; let x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + this.jx + (this.gx || 0), y = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0) + this.jy + (this.gy || 0);
    if (!x && !y && typeof G !== 'undefined' && G.autoOn && G.autoVec && (G.autoVec[0] || G.autoVec[1])) return G.autoVec;
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } return [x, y];
  },
};
