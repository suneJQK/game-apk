/* Engine chính: thế giới, nhân vật, chiến đấu và tiến trình. */
'use strict';
var D = (typeof DATA !== 'undefined') ? DATA : (typeof require !== 'undefined' ? require('./data.js').DATA : null);
var U = {
  clamp: (v, a, b) => v < a ? a : v > b ? b : v,
  lerp: (a, b, t) => a + (b - a) * t,
  dist: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
  rand: (a, b) => a + Math.random() * (b - a),
  pick: a => a[Math.floor(Math.random() * a.length)],
  hash: s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; },
  rng: s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; },
  esc: s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
  fmt: n => Math.max(0, Math.round(n)).toLocaleString('vi-VN')
};
var TILE = 32;
var SAVE_KEY = 'bathoangluc.save.v1';

class AudioManager {
  constructor() { this.music = null; this.track = ''; this.enabled = true; this.sfxEnabled = true; this.unlocked = false; }
  unlock() { this.unlocked = true; if (this.track) this.play(this.track, true); }
  play(track, force = false) {
    if (!track) return;
    if (this.track === track && this.music && !force) return;
    this.track = track;
    if (!this.enabled) return;
    try {
      if (this.music) this.music.pause();
      this.music = new Audio('assets/audio/music/' + track + '.wav');
      this.music.loop = true; this.music.volume = .18;
      const p = this.music.play(); if (p && p.catch) p.catch(() => { });
    } catch (_) { /* Âm thanh không được chặn tiến trình game. */ }
  }
  sfx(name) {
    if (!this.sfxEnabled || !this.unlocked) return;
    try { const a = new Audio('assets/audio/sfx/' + name + '.wav'); a.volume = .22; const p = a.play(); if (p && p.catch) p.catch(() => { }); } catch (_) { }
  }
  toggleMusic() { this.enabled = !this.enabled; if (!this.enabled && this.music) this.music.pause(); else if (this.enabled) this.play(this.track, true); return this.enabled; }
  toggleSfx() { this.sfxEnabled = !this.sfxEnabled; return this.sfxEnabled; }
}

class World {
  constructor(game, id) {
    this.game = game; this.id = id; this.def = D.regions[id]; this.w = this.def.w; this.h = this.def.h;
    this.seed = U.hash(id + ':' + (game.state.stage || 0)); this.random = U.rng(this.seed);
    this.tiles = Array.from({ length: this.h }, () => Array(this.w).fill('ground'));
    this.decor = []; this.reserved = new Set(); this.portals = []; this.npcs = []; this.resources = []; this.chests = [];
    this.makeMap(); this.makeObjects();
  }
  key(x, y) { return x + ',' + y; }
  reserve(x, y, r = 2) { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) this.reserved.add(this.key(x + i, y + j)); }
  makeMap() {
    const d = this.def, r = this.random;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (x === 0 || y === 0 || x === this.w - 1 || y === this.h - 1) this.tiles[y][x] = 'wall';
    this.reserve(d.spawn[0], d.spawn[1], 3);
    for (const p of d.portals || []) { this.reserve(p.x, p.y, 3); this.portals.push({ ...p, px: p.x * TILE + 16, py: p.y * TILE + 16 }); }
    for (const n of d.npcs || []) this.reserve(n.x, n.y, 2);
    for (const b of Object.values(D.bosses)) if (b.region === this.id) this.reserve(b.x, b.y, 3);
    if (this.id === 'forest') this.reserve(8, 5, 2);
    // Những cụm vật cản nhỏ, luôn chừa đường trung tâm và các cổng.
    const attempts = Math.floor(this.w * this.h / 16);
    for (let i = 0; i < attempts; i++) {
      const x = 2 + Math.floor(r() * (this.w - 4)), y = 2 + Math.floor(r() * (this.h - 4));
      if (this.reserved.has(this.key(x, y)) || Math.abs(x - Math.floor(this.w / 2)) <= 2 || Math.abs(y - Math.floor(this.h / 2)) <= 2) continue;
      if (r() < .38) {
        const kind = d.theme === 'snow' || d.theme === 'cave' ? 'rock' : d.theme === 'desert' ? 'rock' : 'tree';
        this.addDecor(kind, x, y, true);
        if (r() < .22 && this.freeTile(x + 1, y)) this.addDecor(kind, x + 1, y, true);
      } else if (r() < .25) this.addDecor('flower', x, y, false);
    }
    // Một vài hồ nước/dung nham trang trí, không nằm trên đường chính.
    if (!d.safe) for (let i = 0; i < 3; i++) {
      const x = 4 + Math.floor(r() * (this.w - 8)), y = 4 + Math.floor(r() * (this.h - 8));
      if (this.reserved.has(this.key(x, y)) || Math.abs(x - this.w / 2) < 5 || Math.abs(y - this.h / 2) < 5) continue;
      for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) if (Math.abs(j) + Math.abs(k) < 2 && x + k > 0 && y + j > 0 && x + k < this.w - 1 && y + j < this.h - 1) this.tiles[y + j][x + k] = d.theme === 'volcano' ? 'lava' : 'water';
    }
    // Nhà cửa chỉ là điểm nhấn ở các khu an toàn.
    if (d.safe) {
      const spots = d.id === 'maple' ? [[7, 6], [27, 6], [8, 17], [27, 17]] : [[7, 6], [26, 6], [7, 17], [26, 17]];
      for (const p of spots) if (this.freeTile(p[0], p[1])) this.addDecor('house', p[0], p[1], true);
    }
    // Luôn khoét lối quanh điểm xuất hiện và cổng.
    for (const p of [[d.spawn[0], d.spawn[1]], ...(d.portals || []).map(p => [p.x, p.y])]) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const x = p[0] + i, y = p[1] + j; if (x > 0 && y > 0 && x < this.w - 1 && y < this.h - 1 && this.tiles[y][x] !== 'wall') this.tiles[y][x] = 'ground';
    }
  }
  addDecor(type, x, y, solid) {
    if (x <= 0 || y <= 0 || x >= this.w - 1 || y >= this.h - 1) return;
    this.decor.push({ type, x, y, px: x * TILE + 16, py: y * TILE + 16, solid: !!solid, seed: this.random() });
  }
  freeTile(x, y) {
    if (x <= 0 || y <= 0 || x >= this.w - 1 || y >= this.h - 1) return false;
    const t = this.tiles[y][x]; if (t === 'wall' || t === 'water' || t === 'lava') return false;
    return !this.decor.some(o => o.solid && o.x === x && o.y === y);
  }
  randomOpen(avoid = []) {
    for (let n = 0; n < 500; n++) {
      const x = 2 + Math.floor(this.random() * (this.w - 4)), y = 2 + Math.floor(this.random() * (this.h - 4));
      if (!this.freeTile(x, y) || this.reserved.has(this.key(x, y))) continue;
      const px = x * TILE + 16, py = y * TILE + 16;
      if (avoid.some(p => Math.hypot(px - p[0], py - p[1]) < 100)) continue;
      this.reserve(x, y, 1); return [px, py];
    }
    return [this.def.spawn[0] * TILE + 16, this.def.spawn[1] * TILE + 16];
  }
  makeObjects() {
    const d = this.def, s = this.game.state;
    for (const n of d.npcs || []) this.npcs.push({ ...n, px: n.x * TILE + 16, py: n.y * TILE + 16, homeX: n.x * TILE + 16, homeY: n.y * TILE + 16, anim: Math.random() * 5, dir: 'down' });
    for (let i = 0; i < (d.herbs || 0); i++) { const p = this.randomOpen(); this.resources.push({ kind: 'herb', key: this.id + ':herb:' + i, x: p[0], y: p[1], taken: !!s.taken[this.id + ':herb:' + i] }); }
    for (let i = 0; i < (d.ores || 0); i++) { const p = this.randomOpen(); this.resources.push({ kind: 'ore', key: this.id + ':ore:' + i, x: p[0], y: p[1], taken: !!s.taken[this.id + ':ore:' + i] }); }
    for (let i = 0; i < 3; i++) { const p = this.randomOpen(); const key = this.id + ':chest:' + i; this.chests.push({ kind: 'chest', key, x: p[0], y: p[1], opened: !!s.taken[key], level: d.level || 1 }); }
    if (this.id === 'forest' && !s.flags.cat) this.chests.push({ kind: 'cat', key: 'cat', x: 8 * TILE + 16, y: 5 * TILE + 16, opened: false });
    let made = 0; const count = d.enemyCount || 0, list = d.enemyList || [];
    for (let i = 0; i < count; i++) {
      const type = list[i % list.length]; if (!type) break;
      const p = this.randomOpen([[d.spawn[0] * TILE + 16, d.spawn[1] * TILE + 16]]);
      this.game.spawnEnemy(type, p[0], p[1]); made++;
    }
    const bossId = Object.keys(D.bosses).find(k => D.bosses[k].region === this.id);
    if (bossId && !s.flags['boss_' + bossId]) { const b = D.bosses[bossId]; this.game.spawnEnemy(bossId, b.x * TILE + 16, b.y * TILE + 16, true); }
  }
  solidTile(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h || ['wall', 'water', 'lava'].includes(this.tiles[y][x]); }
  blocked(x, y, r = 10) {
    const points = [[x - r, y - r * .45], [x + r, y - r * .45], [x - r, y + 2], [x + r, y + 2]];
    for (const p of points) if (this.solidTile(Math.floor(p[0] / TILE), Math.floor(p[1] / TILE))) return true;
    for (const o of this.decor) if (o.solid) {
      const rad = o.type === 'house' ? 32 : o.type === 'tree' ? 10 : 9;
      if (Math.abs(x - o.px) < rad + r * .5 && Math.abs(y - (o.py - 5)) < rad + r * .5) return true;
    }
    return false;
  }
  move(e, dx, dy) {
    const r = e.r || 10;
    if (dx && !this.blocked(e.x + dx, e.y, r)) e.x += dx;
    if (dy && !this.blocked(e.x, e.y + dy, r)) e.y += dy;
    e.x = U.clamp(e.x, TILE + r, (this.w - 1) * TILE - r); e.y = U.clamp(e.y, TILE + r, (this.h - 1) * TILE - r);
  }
  nearest(x, y, range = 62) {
    const list = [];
    for (const n of this.npcs) list.push({ kind: 'npc', obj: n, x: n.px, y: n.py, label: n.name });
    for (const p of this.portals) list.push({ kind: 'portal', obj: p, x: p.px, y: p.py, label: p.label });
    for (const c of this.chests) if (!c.opened) list.push({ kind: c.kind, obj: c, x: c.x, y: c.y, label: c.kind === 'cat' ? 'Mèo Mướp' : 'Rương báu' });
    let best = null, bd = range;
    for (const n of list) { const d = Math.hypot(x - n.x, y - n.y); if (d < bd) { bd = d; best = n; } }
    return best;
  }
}

class Player {
  constructor(game, x, y) {
    this.game = game; this.x = x; this.y = y; this.r = 10; this.facing = 'down'; this.anim = 0; this.moving = false;
    this.attackCd = 0; this.dashCd = 0; this.dashTime = 0; this.dashX = 0; this.dashY = 0; this.invuln = 0; this.shield = 0; this.dead = false; this.flash = 0;
    this.skillCd = {}; this.ultCd = 0; this.hitFlash = 0;
  }
}

class Enemy {
  constructor(game, type, x, y, boss = false) {
    this.game = game; this.type = type; this.boss = boss; this.x = x; this.y = y; this.r = boss ? 18 : 10;
    const d = boss ? D.bosses[type] : D.enemies[type]; this.def = d; this.name = d.name; this.sprite = d.sprite;
    this.maxHp = d.hp; this.hp = d.hp; this.atk = d.atk; this.speed = d.speed; this.scale = boss ? (d.scale || 2.4) : 1.35;
    this.ai = boss ? 'boss' : d.ai; this.dead = false; this.flash = 0; this.anim = Math.random() * 5; this.dir = 'down';
    this.cd = U.rand(.4, 1.4); this.special = U.rand(1.5, 3); this.state = ''; this.stateTime = 0; this.vx = 0; this.vy = 0; this.slow = 0; this.aggro = false;
  }
}

var Game = class Game {
  constructor() {
    this.canvas = document.getElementById('game'); this.ctx = this.canvas.getContext('2d'); this.ctx.imageSmoothingEnabled = false;
    this.images = {}; this.audio = new AudioManager(); this.mode = 'loading'; this.state = null; this.world = null; this.player = null;
    this.enemies = []; this.projectiles = []; this.particles = []; this.zones = []; this.texts = []; this.keys = {}; this.touch = { x: 0, y: 0 };
    this.camera = { x: 0, y: 0, shake: 0 }; this.time = 0; this.last = 0; this.saveTimer = 0; this.hudTimer = 0; this.dialogOpen = false; this.menuOpen = false; this.shopNpc = null;
    this.attackHeld = false; this.near = null; this.portalDwell = 0; this.lastPortal = ''; this.gamepad = null;
    this.bindUI(); this.loadAssets().then(() => this.showTitle());
    requestAnimationFrame(t => this.frame(t));
  }
  asset(path) { return 'assets/' + path + '.png'; }
  img(path) { return this.images[path]; }
  loadAssets() {
    const paths = new Set(['char/samurai', 'char/ninja', 'char/monk', 'char/pig', 'tile/tile_wall', 'tile/tile_water', 'tile/tile_lava', 'tile/tile_tree', 'tile/tile_rock', 'tile/tile_house', 'tile/tile_flower', 'tile/tile_pot', 'tile/tile_sign', 'tile/tile_shrine', 'tile/tile_house_1', 'tile/tile_house_2', 'tile/tile_tree_1', 'tile/tile_tree_2', 'tile/tile_tree_3', 'tile/tile_tree_snow', 'title/village']);
    for (const h of D.heroes) { paths.add('char/' + h.sprite); paths.add(h.portrait); }
    for (const e of Object.values(D.enemies)) paths.add('char/' + e.sprite);
    for (const b of Object.values(D.bosses)) paths.add('char/' + b.sprite);
    for (const r of Object.values(D.regions)) {
      paths.add('tile/' + r.ground);
      for (let i = 1; i < 4; i++) paths.add('tile/' + r.ground + '_' + i);
      for (const n of r.npcs || []) paths.add('char/' + n.sprite);
    }
    for (const n of ['tile_wall_1', 'tile_wall_2', 'tile_wall_3', 'tile_water_1', 'tile_water_2', 'tile_water_3', 'tile_lava_1', 'tile_lava_2', 'tile_lava_3']) paths.add('tile/' + n);
    for (const i of Object.values(D.items)) paths.add('icon/' + i.icon);
    for (const s of Object.values(D.skills)) paths.add('icon/' + s.icon);
    for (const n of ['coin', 'heart', 'star', 'bag', 'map', 'quest', 'ult']) paths.add('icon/' + n);
    let done = 0; const total = paths.size;
    return Promise.all([...paths].map(path => new Promise(resolve => {
      const im = new Image(); im.onload = () => { this.images[path] = im; done++; this.loadingProgress(done / total); resolve(); };
      im.onerror = () => { console.warn('Thiếu asset:', path); done++; this.loadingProgress(done / total); resolve(); }; im.src = this.asset(path);
    })));
  }
  loadingProgress(p) { const e = document.getElementById('loadFill'); if (e) e.style.width = Math.round(p * 100) + '%'; }
  freshState(heroId) {
    const hero = D.heroes.find(h => h.id === heroId) || D.heroes[0];
    return { version: 1, heroId: hero.id, level: 1, xp: 0, hp: hero.hp, mp: hero.mp, coins: 80, stage: 0,
      inv: { sword_wood: 1, potion_red: 3, potion_blue: 2, herb: 2 }, equipment: { weapon: 'sword_wood', armor: null, gem: null, outfit: null, back: null }, enhancements: {},
      slots: ['wave', null, null, null], flags: {}, quest: 0, side: {}, kills: {}, taken: {}, discovered: ['village'], settings: { music: true, sfx: true }, playTime: 0 };
  }
  showTitle() {
    this.mode = 'title'; document.getElementById('loading').classList.add('hidden'); document.getElementById('title').classList.remove('hidden'); document.getElementById('hud').classList.add('hidden');
    const save = this.readSave(); document.getElementById('continueGame').disabled = !save;
  }
  startNew() { document.getElementById('title').classList.add('hidden'); document.getElementById('heroSelect').classList.remove('hidden'); this.renderHeroCards(); }
  renderHeroCards() {
    const box = document.getElementById('heroCards'); box.innerHTML = D.heroes.map(h => `<button class="hero-card" data-hero="${h.id}"><img src="${this.asset(h.portrait)}" alt=""><span><b>${U.esc(h.name)}</b><small>${U.esc(h.title)}</small><p>${U.esc(h.desc)}</p><em>HP ${h.hp} · MP ${h.mp} · Công ${h.atk}</em></span></button>`).join('');
  }
  startGame(heroId, saved = null) {
    this.audio.unlock(); this.state = saved || this.freshState(heroId); this.state.settings = Object.assign({ music: true, sfx: true }, this.state.settings || {});
    this.audio.enabled = this.state.settings.music !== false; this.audio.sfxEnabled = this.state.settings.sfx !== false;
    this.player = null; this.mode = 'play'; this.dialogOpen = false; this.menuOpen = false;
    document.getElementById('title').classList.add('hidden'); document.getElementById('heroSelect').classList.add('hidden'); document.getElementById('hud').classList.remove('hidden');
    const region = saved && D.regions[saved.region] ? saved.region : 'village';
    this.loadRegion(region, saved && saved.spawn ? saved.spawn : null, saved && saved.position);
    this.toast(saved ? 'Đã tiếp tục hành trình.' : 'Chào mươi, hiệp khách! Hãy nói chuyện với Bạch Lão.', 'quest');
  }
  continueGame() { const s = this.readSave(); if (s) this.startGame(s.heroId, s); else this.toast('Chưa có tiến trình đã lưu.', 'warn'); }
  readSave() { try { const raw = localStorage.getItem(SAVE_KEY); return raw ? JSON.parse(raw) : null; } catch (_) { return null; } }
  saveGame() {
    if (!this.state || !this.player) return;
    this.state.hp = this.player.hp; this.state.mp = this.player.mp;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ ...this.state, region: this.world.id, position: { x: this.player.x, y: this.player.y } })); } catch (_) { }
  }
  loadRegion(id, spawn = null, position = null) {
    if (!D.regions[id]) id = 'village'; const def = D.regions[id];
    this.enemies = []; this.projectiles = []; this.zones = []; this.particles = []; this.texts = [];
    // World sinh quái qua game.spawnEnemy vào mảng của bản đồ mới.
    this.world = new World(this, id);
    if (!this.player) { const p = spawn || def.spawn; this.player = new Player(this, p[0] * TILE + 16, p[1] * TILE + 16); }
    else if (position) { this.player.x = position.x; this.player.y = position.y; }
    else { const p = spawn || def.spawn; this.player.x = p[0] * TILE + 16; this.player.y = p[1] * TILE + 16; }
    const initialStats = this.stats();
    if (this.player.hp == null) this.player.hp = this.state.hp != null ? this.state.hp : initialStats.maxHp;
    if (this.player.mp == null) this.player.mp = this.state.mp != null ? this.state.mp : initialStats.maxMp;
    this.player.hp = U.clamp(this.player.hp, 1, initialStats.maxHp); this.player.mp = U.clamp(this.player.mp, 0, initialStats.maxMp);
    this.player.dead = false; this.player.invuln = 1; this.player.dashTime = 0;
    if (this.world.blocked(this.player.x, this.player.y, this.player.r)) { const p = def.spawn; this.player.x = p[0] * TILE + 16; this.player.y = p[1] * TILE + 16; }
    if (!this.state.discovered.includes(id)) this.state.discovered.push(id);
    this.camera.x = this.player.x - this.canvas.width / 2; this.camera.y = this.player.y - this.canvas.height / 2;
    this.portalDwell = 0; this.lastPortal = ''; this.near = null;
    this.audio.play(def.music); this.updateHUD(); this.saveGame(); this.toast(def.name + ' — ' + def.subtitle, 'region');
  }
  spawnEnemy(type, x, y, boss = false) { const e = new Enemy(this, type, x, y, boss); this.enemies.push(e); return e; }
  stats() {
    const s = this.state, h = D.heroes.find(x => x.id === s.heroId) || D.heroes[0], l = s.level - 1, out = { maxHp: h.hp + l * 12, maxMp: h.mp + l * 5, atk: h.atk + l * 2, def: h.def + Math.floor(l / 3), crit: h.crit, speed: h.speed, mpRegen: 2, leech: 0, reach: 62, cd: .34 };
    for (const key of Object.values(s.equipment)) {
      if (!key || !D.items[key]) continue; const it = D.items[key];
      for (const k of ['hp', 'mp', 'atk', 'def', 'crit', 'speed', 'mpRegen', 'leech']) if (it[k]) out[k === 'hp' ? 'maxHp' : k === 'mp' ? 'maxMp' : k] += it[k];
      if (it.reach) out.reach = it.reach; if (it.cd) out.cd = it.cd;
    }
    const weapon = s.equipment.weapon, enh = s.enhancements[weapon] || 0; out.atk += enh * 3;
    return out;
  }
  syncStats() { if (!this.player || !this.state) return; const st = this.stats(); this.player.hp = U.clamp(this.player.hp == null ? st.maxHp : this.player.hp, 1, st.maxHp); this.player.mp = U.clamp(this.player.mp == null ? st.maxMp : this.player.mp, 0, st.maxMp); this.updateHUD(); }
  xpNeed() { return Math.round(55 * Math.pow(this.state.level, 1.35)); }
  gainXP(n) {
    const s = this.state; s.xp += n;
    while (s.level < 40 && s.xp >= this.xpNeed()) { s.xp -= this.xpNeed(); s.level++; const st = this.stats(); if (this.player) { this.player.hp = st.maxHp; this.player.mp = st.maxMp; } this.toast('Lên cấp ' + s.level + '! Công pháp mới có thể đã mở.', 'level'); this.audio.sfx('levelup'); this.unlockSkills(); }
    this.updateHUD();
  }
  unlockSkills() { const s = this.state; for (const [key, sk] of Object.entries(D.skills)) if (s.level >= sk.level && !s.slots.includes(key)) { const empty = s.slots.indexOf(null); if (empty >= 0) s.slots[empty] = key; } }
  blocking() { return this.mode !== 'play' || this.dialogOpen || this.menuOpen || !this.player || this.player.dead; }
  frame(t) {
    const dt = Math.min(.033, (t - (this.last || t)) / 1000); this.last = t; this.time += dt;
    if (this.mode === 'play' && !this.blocking()) this.update(dt);
    this.render(this.time); requestAnimationFrame(n => this.frame(n));
  }
  update(dt) {
    const p = this.player, s = this.state; s.playTime += dt; this.saveTimer += dt; this.hudTimer += dt;
    p.attackCd = Math.max(0, p.attackCd - dt); p.dashCd = Math.max(0, p.dashCd - dt); p.invuln = Math.max(0, p.invuln - dt); p.shield = Math.max(0, p.shield - dt); p.flash = Math.max(0, p.flash - dt); p.ultCd = Math.max(0, p.ultCd - dt);
    for (const k in p.skillCd) p.skillCd[k] = Math.max(0, p.skillCd[k] - dt);
    this.updatePlayer(dt); this.updateEnemies(dt); this.updateProjectiles(dt); this.updateZones(dt); this.updateEffects(dt); this.updatePickups();
    const st = this.stats(); p.mp = Math.min(st.maxMp, p.mp + st.mpRegen * dt); if (this.world.def.safe) p.hp = Math.min(st.maxHp, p.hp + 2 * dt);
    this.camera.x = U.lerp(this.camera.x, p.x - this.canvas.width / 2, .12); this.camera.y = U.lerp(this.camera.y, p.y - this.canvas.height / 2, .12);
    this.camera.x = U.clamp(this.camera.x, 0, Math.max(0, this.world.w * TILE - this.canvas.width)); this.camera.y = U.clamp(this.camera.y, 0, Math.max(0, this.world.h * TILE - this.canvas.height));
    this.camera.shake = Math.max(0, this.camera.shake - dt * 12);
    this.near = this.world.nearest(p.x, p.y); this.updatePrompt();
    if (this.near && this.near.kind === 'portal') {
      const portal = this.near.obj, locked = portal.require && !this.state.flags[portal.require];
      if (!locked) { if (this.lastPortal !== portal.to + portal.x) this.portalDwell = 0; this.portalDwell += dt; if (this.portalDwell > .8) { this.portalDwell = 0; this.lastPortal = portal.to + portal.x; this.tryPortal(portal); } }
      else this.portalDwell = 0;
    } else { this.portalDwell = 0; this.lastPortal = ''; }
    if (this.hudTimer > .12) { this.hudTimer = 0; this.updateHUD(); }
    if (this.saveTimer > 15) { this.saveTimer = 0; this.saveGame(); }
  }
  updatePlayer(dt) {
    const p = this.player; if (p.dead) return; let [x, y] = this.moveInput();
    if (p.dashTime > 0) { p.dashTime -= dt; this.world.move(p, p.dashX * 430 * dt, p.dashY * 430 * dt); p.anim += dt * 6; p.moving = true; if (Math.abs(p.dashX) > Math.abs(p.dashY)) p.facing = p.dashX < 0 ? 'left' : 'right'; else p.facing = p.dashY < 0 ? 'up' : 'down'; }
    else if (x || y) { const l = Math.hypot(x, y); x /= l; y /= l; const sp = this.stats().speed; this.world.move(p, x * sp * dt, y * sp * dt); p.anim += dt * 6; p.moving = true; if (Math.abs(x) > Math.abs(y)) p.facing = x < 0 ? 'left' : 'right'; else p.facing = y < 0 ? 'up' : 'down'; }
    else p.moving = false;
    if (this.attackHeld && p.attackCd <= 0) this.attack();
    this.pollGamepad();
  }
  moveInput() {
    const k = this.keys; let x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + this.touch.x, y = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0) + this.touch.y;
    if (this.gamepad) { x += this.gamepad.axes[0] || 0; y += this.gamepad.axes[1] || 0; }
    return [U.clamp(x, -1, 1), U.clamp(y, -1, 1)];
  }
  pollGamepad() {
    const gp = navigator.getGamepads && [...navigator.getGamepads()].find(g => g); this.gamepad = gp || null; if (!gp) return;
    const map = { 0: 'atk', 1: 'dash', 2: 'skill0', 3: 'interact', 4: 'skill1', 5: 'skill2', 6: 'potionRed', 7: 'skill3', 9: 'menu' };
    for (const i in map) { const down = gp.buttons[i] && gp.buttons[i].pressed; if (down && !this['pad' + i]) this.action(map[i]); this['pad' + i] = down; }
  }
  updateEnemies(dt) {
    const p = this.player;
    for (const e of this.enemies) {
      if (e.dead) continue; e.flash = Math.max(0, e.flash - dt); e.anim += dt * 5; e.cd -= dt; e.special -= dt; e.slow = Math.max(0, e.slow - dt);
      const d = U.dist(e, p), a = Math.atan2(p.y - e.y, p.x - e.x); if (d < 340) e.aggro = true; if (d > 520 && !e.boss) e.aggro = false;
      if (e.boss) this.updateBoss(e, dt, d, a); else this.updateEnemy(e, dt, d, a);
    }
    this.enemies = this.enemies.filter(e => !e.dead);
  }
  updateEnemy(e, dt, d, a) {
    const p = this.player, slow = e.slow > 0 ? .45 : 1;
    if (e.stateTime > 0) { e.stateTime -= dt; this.world.move(e, e.vx * dt, e.vy * dt); return; }
    if (!e.aggro) { if (Math.random() < .005) { e.vx = U.rand(-1, 1) * 15; e.vy = U.rand(-1, 1) * 15; } this.world.move(e, e.vx * dt, e.vy * dt); return; }
    e.dir = Math.abs(Math.cos(a)) > Math.abs(Math.sin(a)) ? (Math.cos(a) < 0 ? 'left' : 'right') : (Math.sin(a) < 0 ? 'up' : 'down');
    if (e.ai === 'shoot') {
      if (d > 180) this.world.move(e, Math.cos(a) * e.speed * slow * dt, Math.sin(a) * e.speed * slow * dt);
      else if (d < 110) this.world.move(e, -Math.cos(a) * e.speed * slow * dt, -Math.sin(a) * e.speed * slow * dt);
      if (e.cd <= 0 && d < 390) { this.shoot(e, a, e.atk * .7, 210, '#d98cff'); e.cd = 1.5; }
    } else if (e.ai === 'charge') {
      if (e.cd <= 0 && d < 270) { e.state = 'charge'; e.stateTime = .38; e.vx = Math.cos(a) * 280; e.vy = Math.sin(a) * 280; e.cd = 2.2; }
      else this.world.move(e, Math.cos(a) * e.speed * slow * dt, Math.sin(a) * e.speed * slow * dt);
    } else {
      const hop = e.ai === 'hop' ? .65 + Math.sin(e.anim * 2) * .35 : 1;
      if (d > 27) this.world.move(e, Math.cos(a) * e.speed * slow * hop * dt, Math.sin(a) * e.speed * slow * hop * dt);
      if (d < 38 && e.cd <= 0) { this.damagePlayer(e.atk); e.cd = 1.1; }
    }
    if (e.state === 'charge' && d < 35) { this.damagePlayer(e.atk * 1.2); e.state = ''; }
  }
  updateBoss(e, dt, d, a) {
    const p = this.player, phase = e.hp < e.maxHp * .5 ? 1.35 : 1;
    if (e.stateTime > 0) { e.stateTime -= dt; this.world.move(e, e.vx * dt, e.vy * dt); if (d < e.r + p.r + 8 && !e.hitDash) { this.damagePlayer(e.atk * 1.25); e.hitDash = true; } return; }
    e.hitDash = false; e.dir = Math.abs(Math.cos(a)) > Math.abs(Math.sin(a)) ? (Math.cos(a) < 0 ? 'left' : 'right') : (Math.sin(a) < 0 ? 'up' : 'down');
    if (d > 80) this.world.move(e, Math.cos(a) * e.speed * phase * dt, Math.sin(a) * e.speed * phase * dt);
    if (d < 65 && e.cd <= 0) { this.damagePlayer(e.atk); e.cd = 1.25 / phase; }
    if (e.special <= 0) { this.bossAttack(e, a); e.special = U.rand(1.7, 2.7) / phase; }
  }
  bossAttack(e, a) {
    const moves = e.def.moves || ['fan', 'charge'], move = U.pick(moves), p = this.player;
    this.audio.sfx('fire');
    if (move === 'charge' || move === 'rush' || move === 'pounce' || move === 'burnrush' || move === 'behind') { e.stateTime = .45; e.vx = Math.cos(a) * 330; e.vy = Math.sin(a) * 330; e.hitDash = false; }
    else if (move === 'fan' || move === 'bubbles' || move === 'ember' || move === 'feather' || move === 'breath' || move === 'coins' || move === 'gaze') {
      const n = move === 'breath' ? 9 : 5; for (let i = 0; i < n; i++) this.shoot(e, a + (i - (n - 1) / 2) * .18, e.atk * .65, 190, e.type === 'spirit' ? '#9deaff' : e.type === 'flame' ? '#ff9a3a' : '#e58cff');
    } else if (move === 'spikes' || move === 'ice' || move === 'pillars' || move === 'storm' || move === 'stomp' || move === 'boulders' || move === 'meteor') {
      for (let i = 0; i < 4; i++) { const x = p.x + U.rand(-110, 110), y = p.y + U.rand(-90, 90); this.zones.push({ x, y, r: 42, t: .75 + i * .12, max: .75 + i * .12, damage: e.atk * .8, owner: 'enemy', color: e.type === 'flame' ? '#ff7a3a' : '#9deaff' }); }
    } else if (move === 'leap' || move === 'blink') { e.x = U.clamp(p.x + U.rand(-80, 80), TILE, (this.world.w - 1) * TILE); e.y = U.clamp(p.y + U.rand(-80, 80), TILE, (this.world.h - 1) * TILE); this.burst(e.x, e.y, '#d8f6ff', 12); }
    else if (move === 'brood' || move === 'splitoff') { for (let i = 0; i < 2; i++) this.spawnEnemy('slime', e.x + U.rand(-35, 35), e.y + U.rand(-35, 35)); }
    else if (move === 'sweep' || move === 'rake') { this.zones.push({ x: e.x, y: e.y, r: 95, t: .45, max: .45, damage: e.atk, owner: 'enemy', color: '#ffb36a' }); }
    else if (move === 'cuts') { const n = 3; for (let i = 0; i < n; i++) this.shoot(e, a + (i - 1) * .3, e.atk * .75, 240, '#ffd0a0'); }
    else if (move === 'icewall') { for (let i = -2; i <= 2; i++) this.shoot(e, a + i * .25, e.atk * .6, 170, '#9deaff'); }
    else { this.shoot(e, a, e.atk * .7, 210, '#e58cff'); }
  }
  attack() {
    const p = this.player; if (!p || p.dead || p.attackCd > 0) return; const st = this.stats(); p.attackCd = st.cd; this.audio.sfx('slash');
    const a = { down: Math.PI / 2, up: -Math.PI / 2, left: Math.PI, right: 0 }[p.facing]; let hit = 0;
    for (const e of this.enemies) { if (e.dead) continue; const d = U.dist(p, e), ea = Math.atan2(e.y - p.y, e.x - p.x), diff = Math.abs(Math.atan2(Math.sin(ea - a), Math.cos(ea - a))); if (d < st.reach + e.r && diff < 1.05) { const crit = Math.random() < st.crit; this.damageEnemy(e, st.atk * U.rand(.85, 1.15) * (crit ? 1.8 : 1), crit); hit++; if (st.leech) p.hp = Math.min(st.maxHp, p.hp + st.atk * st.leech); } }
    this.particles.push({ kind: 'slash', x: p.x + Math.cos(a) * 25, y: p.y - 10 + Math.sin(a) * 25, a, life: .18, max: .18, color: st.crit ? '#fff0a0' : '#d8f6ff' }); if (hit) this.camera.shake = 3;
  }
  damageEnemy(e, amount, crit = false) {
    if (e.dead) return; amount = Math.max(1, Math.round(amount)); e.hp -= amount; e.flash = .12; e.aggro = true; this.texts.push({ x: e.x, y: e.y - 24 * e.scale, text: (crit ? '⚡ ' : '') + amount, color: crit ? '#ffe66a' : '#ffffff', life: .7, max: .7 }); this.burst(e.x, e.y - 8, crit ? '#ffe66a' : '#ffb0a0', crit ? 8 : 4); this.audio.sfx('hit');
    if (e.hp <= 0) this.killEnemy(e);
  }
  killEnemy(e) {
    if (e.dead) return; e.dead = true; const s = this.state; s.coins += e.def.coin || 0; s.kills[e.type] = (s.kills[e.type] || 0) + 1; this.gainXP(e.def.xp || 0); this.texts.push({ x: e.x, y: e.y - 30, text: '+' + (e.def.coin || 0) + ' vàng', color: '#ffe66a', life: 1, max: 1 }); this.burst(e.x, e.y, e.boss ? '#ffd36a' : '#b8f0d0', e.boss ? 35 : 12);
    if (e.boss) {
      s.flags['boss_' + e.type] = true; for (const [k, n] of Object.entries(e.def.drop || {})) this.addItem(k, n); this.toast('Đã hạ ' + e.def.name + '! Nhận phần thưởng.', 'boss'); this.audio.sfx('quest'); this.questEvent('boss', e.type); this.camera.shake = 10;
    } else if (e.def.drop && Math.random() < (e.def.dropChance || .1)) this.addItem(e.def.drop, 1);
    this.checkSideKills(e.type); this.saveGame();
  }
  damagePlayer(amount) {
    const p = this.player; if (!p || p.dead || p.invuln > 0 || p.dashTime > 0) return; const st = this.stats(); let dmg = Math.max(1, Math.round(amount - st.def * .45));
    if (p.shield > 0) { p.shield = 0; this.texts.push({ x: p.x, y: p.y - 35, text: 'CHẶN!', color: '#ffe66a', life: .8, max: .8 }); this.audio.sfx('hit'); return; }
    p.hp -= dmg; p.invuln = .65; p.flash = .15; this.camera.shake = 6; this.texts.push({ x: p.x, y: p.y - 35, text: '-' + dmg, color: '#ff8080', life: .8, max: .8 }); this.audio.sfx('hurt');
    if (p.hp <= 0) { p.hp = 0; p.dead = true; this.gameOver(); }
  }
  gameOver() { this.audio.sfx('hurt'); this.openDialog('Thất bại', 'Bát Hoang quá mạnh lần này. Hiệp khách có thể trở về thôn, mất một ít vàng nhưng không mất trang bị.', [{ label: 'Về Thanh Vân Thôn', action: () => this.respawn() }, { label: 'Thử lại tại đây', action: () => this.respawn(false) }]); }
  respawn(atVillage = true) {
    const s = this.state, st = this.stats(); s.coins = Math.max(0, Math.floor(s.coins * .9)); this.closeDialog(); if (this.player) { this.player.dead = false; this.player.hp = st.maxHp; this.player.mp = st.maxMp; } this.loadRegion(atVillage ? 'village' : this.world.id, atVillage ? null : this.world.def.spawn); this.mode = 'play';
  }
  shoot(source, angle, damage, speed = 220, color = '#d8f6ff', owner = null, opts = {}) {
    const fromPlayer = owner ? owner === 'player' : !source.boss && source === this.player;
    this.projectiles.push({ x: source.x + Math.cos(angle) * 18, y: source.y - 10 + Math.sin(angle) * 18, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, r: opts.r || 6, damage, color, life: opts.life || 2.2, owner: fromPlayer ? 'player' : 'enemy', pierce: opts.pierce || 0, kind: opts.kind || 'orb' });
  }
  updateProjectiles(dt) {
    const p = this.player;
    for (const q of this.projectiles) {
      q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt;
      if (q.owner === 'player') { for (const e of this.enemies) if (!e.dead && U.dist(q, e) < q.r + e.r) { this.damageEnemy(e, q.damage); if (q.pierce-- <= 0) q.life = 0; break; } }
      else if (U.dist(q, p) < q.r + p.r) { this.damagePlayer(q.damage); q.life = 0; }
      if (this.world.solidTile(Math.floor(q.x / TILE), Math.floor(q.y / TILE))) q.life = 0;
    }
    this.projectiles = this.projectiles.filter(q => q.life > 0);
  }
  updateZones(dt) {
    const p = this.player;
    for (const z of this.zones) { z.t -= dt; if (z.t <= 0 && !z.done) { z.done = true; if (z.owner === 'enemy' && U.dist(z, p) < z.r + p.r) this.damagePlayer(z.damage); if (z.owner === 'player') for (const e of this.enemies) if (!e.dead && U.dist(z, e) < z.r + e.r) this.damageEnemy(e, z.damage); this.burst(z.x, z.y, z.color, 18); this.camera.shake = 4; } }
    this.zones = this.zones.filter(z => !z.done || z.t > -.25);
  }
  updateEffects(dt) {
    for (const p of this.particles) { p.life -= dt; p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; if (p.vy != null) p.vy += 80 * dt; }
    this.particles = this.particles.filter(p => p.life > 0);
    for (const t of this.texts) { t.life -= dt; t.y -= 24 * dt; } this.texts = this.texts.filter(t => t.life > 0);
  }
  burst(x, y, color, n = 8) { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, sp = U.rand(25, 120); this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 20, life: U.rand(.25, .65), max: .65, color, size: U.rand(2, 5) }); } }
  updatePickups() {
    const p = this.player;
    for (const r of this.world.resources) if (!r.taken && Math.hypot(p.x - r.x, p.y - r.y) < 24) { r.taken = true; this.state.taken[r.key] = true; this.addItem(r.kind, 1); this.texts.push({ x: r.x, y: r.y - 15, text: '+ ' + D.items[r.kind].name, color: '#b8f0d0', life: .9, max: .9 }); this.audio.sfx('item'); }
  }
  addItem(key, n = 1) { if (!D.items[key] || n <= 0) return; this.state.inv[key] = (this.state.inv[key] || 0) + n; this.toast('Nhận ' + D.items[key].name + (n > 1 ? ' ×' + n : ''), 'item'); }
  useSkill(slot) {
    const p = this.player, key = this.state.slots[slot], sk = D.skills[key]; if (!key || !sk || this.state.level < sk.level) return this.toast('Ô chiêu này chưa mở.', 'warn');
    if ((p.skillCd[key] || 0) > 0) return; if (p.mp < sk.mp) return this.toast('Linh lực không đủ.', 'warn'); p.mp -= sk.mp; p.skillCd[key] = sk.cd; this.audio.sfx('magic');
    const st = this.stats(), a = { down: Math.PI / 2, up: -Math.PI / 2, left: Math.PI, right: 0 }[p.facing];
    if (key === 'wave') { for (let i = -1; i <= 1; i++) this.shoot(p, a + i * .13, st.atk * 1.35, 370, '#b8f0ff', 'player', { pierce: 2, r: 7 }); }
    else if (key === 'fire') { this.zones.push({ x: p.x, y: p.y, r: 105, t: .35, max: .35, damage: st.atk * 2.1, owner: 'player', color: '#ff8a3a' }); }
    else if (key === 'step') { p.dashTime = .32; p.dashX = Math.cos(a); p.dashY = Math.sin(a); p.invuln = .4; this.zones.push({ x: p.x + p.dashX * 65, y: p.y + p.dashY * 65, r: 65, t: .2, max: .2, damage: st.atk * 1.8, owner: 'player', color: '#b8f0d0' }); }
    else if (key === 'thunder') { const targets = this.enemies.filter(e => !e.dead && U.dist(p, e) < 380).sort((a, b) => U.dist(p, a) - U.dist(p, b)).slice(0, 6); for (const e of targets) { this.damageEnemy(e, st.atk * 2); this.particles.push({ kind: 'bolt', x: e.x, y: e.y - 50, life: .25, max: .25, color: '#fff0a0' }); } if (!targets.length) this.toast('Không có mục tiêu trong tầm.', 'warn'); }
    else if (key === 'ice') { for (const e of this.enemies) if (!e.dead && U.dist(p, e) < 230) { e.slow = 4; this.damageEnemy(e, st.atk * 1.3); } this.zones.push({ x: p.x, y: p.y, r: 150, t: .5, max: .5, damage: 0, owner: 'player', color: '#9deaff' }); }
    else if (key === 'guard') p.shield = 6;
    else if (key === 'dragon') this.shoot(p, a, st.atk * 3.2, 280, '#c8a0ff', 'player', { pierce: 8, r: 15, kind: 'dragon', life: 3 });
    else if (key === 'swords') { const targets = this.enemies.filter(e => !e.dead).sort((a, b) => U.dist(p, a) - U.dist(p, b)); for (let i = 0; i < 12; i++) { const e = targets[i % Math.max(1, targets.length)]; const ang = e ? Math.atan2(e.y - p.y, e.x - p.x) : i / 12 * Math.PI * 2; this.shoot(p, ang, st.atk * 1.1, 300 + i * 8, '#e8f6ff', 'player', { pierce: 1 }); } }
  }
  ultimate() { const p = this.player; if (this.state.level < 10) return this.toast('Tuyệt kỹ mở ở cấp 10.', 'warn'); if (p.ultCd > 0) return; if (p.mp < 35) return this.toast('Linh lực không đủ.', 'warn'); p.mp -= 35; p.ultCd = 18; const st = this.stats(); this.zones.push({ x: p.x, y: p.y, r: 260, t: .65, max: .65, damage: st.atk * 4, owner: 'player', color: '#ffe66a' }); p.hp = Math.min(st.maxHp, p.hp + st.maxHp * .2); this.burst(p.x, p.y, '#ffe66a', 40); this.audio.sfx('levelup'); }
  usePotion(kind) { const key = kind === 'red' ? 'potion_red' : 'potion_blue', s = this.state, st = this.stats(); if (!s.inv[key]) return this.toast('Không còn ' + D.items[key].name + '.', 'warn'); s.inv[key]--; if (key === 'potion_red') this.player.hp = Math.min(st.maxHp, this.player.hp + st.maxHp * D.items[key].heal); else this.player.mp = Math.min(st.maxMp, this.player.mp + st.maxMp * D.items[key].mana); this.audio.sfx('item'); this.updateHUD(); }
  interact() { if (!this.near) return; const n = this.near; if (n.kind === 'npc') this.talk(n.obj); else if (n.kind === 'portal') this.tryPortal(n.obj); else if (n.kind === 'chest') this.openChest(n.obj); else if (n.kind === 'cat') this.findCat(n.obj); }
  tryPortal(p) { if (p.require && !this.state.flags[p.require]) return this.toast('Cổng còn bị phong ấn. Hoàn thành nhiệm vụ trước.', 'warn'); this.loadRegion(p.to, p.spawn); }
  openChest(c) { if (c.opened) return; c.opened = true; this.state.taken[c.key] = true; const s = this.state, level = c.level || 1; s.coins += 30 + level * 15; this.addItem(level > 12 ? 'potion_gold' : 'potion_red', 1); if (level > 5) this.addItem('scroll', 1); if (level > 15) this.addItem('ore', 3); this.audio.sfx('item'); this.toast('Mở rương: vàng, đan dược và nguyên liệu!', 'item'); this.saveGame(); }
  findCat(c) { c.opened = true; this.state.flags.cat = true; this.addItem('herb', 2); this.toast('Tìm thấy Mèo Mướp! Nó kêu meo meo.', 'quest'); this.checkSideFlag('cat'); }
  talk(npc) {
    const s = this.state, q = D.quests[s.quest], main = q && q.type === 'npc' && q.npc === npc.id;
    let text = main ? q.desc : ({ elder: 'Bát Hoang đã loạn từ ba Linh Ấn bị đánh cắp. Ngươi hãy giúp thôn, ta sẽ chỉ đường.', smith: 'Đưa Huyền Thiết cho ta, ta sẽ rèn cho ngươi thanh kiếm tốt hơn.', herbal: 'Linh Thảo và yêu đan có thể luyện thành đan dược.', sage: 'Kiếm phổ thất truyền vẫn nằm trong những rương báu.', lord: 'Thành này còn đứng vững là nhờ những người như ngươi.', tailor: 'Ta cần tơ linh tằm để hoàn thành pháp y.', trade: 'Hàng Tây Vực đây, thiếu hiệp xem thử.', guard: 'Yêu quái ngoài đường ngày càng nhiều.', lien: 'Mẹ ta đang sốt, nếu tìm được Linh Thảo thì tốt quá.', child: 'Mèo Mướp của đệ đâu rồi?', captain: 'Kim Hồ ngoài rừng phong trộm sạch lương khô!', tower: 'Vạn Yêu Tháp không dành cho kẻ yếu.' }[npc.id] || 'Thiếu hiệp đã đến.');
    const options = [];
    if (D.shops[npc.id]) options.push({ label: 'Mua bán / Cường hoá', action: () => { this.closeDialog(); this.openShop(npc); } });
    const side = Object.entries(D.sideQuests).find(([, q]) => q.npc === npc.id);
    if (side) { const [id, sq] = side, status = s.side[id]; if (!status) options.push({ label: 'Nhận nhiệm vụ: ' + sq.title, action: () => { s.side[id] = 'active'; this.toast('Nhận nhiệm vụ phụ: ' + sq.title, 'quest'); this.closeDialog(); this.renderMenuIfOpen(); } }); else if (status === 'active') options.push({ label: this.sideReady(id, sq) ? 'Hoàn thành: ' + sq.title : 'Nhiệm vụ đang làm', action: () => { if (this.sideReady(id, sq)) this.completeSide(id); else this.toast(sq.text, 'quest'); } }); }
    options.push({ label: main ? 'Lắng nghe chỉ dạy' : 'Chào', action: () => { this.closeDialog(); if (main) this.questEvent('npc', npc.id); } });
    this.openDialog(npc.name + ' · ' + npc.role, text, options);
  }
  sideReady(id, q) { const s = this.state; if (q.type === 'kill') return (s.kills[q.target] || 0) >= q.n; if (q.type === 'item') return (s.inv[q.target] || 0) >= q.n; if (q.type === 'flag') return !!s.flags[q.target]; return false; }
  completeSide(id) { const q = D.sideQuests[id], s = this.state; if (!this.sideReady(id, q)) return; if (q.type === 'item') s.inv[q.target] -= q.n; s.side[id] = 'done'; s.coins += q.reward.coin || 0; for (const [k, n] of Object.entries(q.reward)) if (k !== 'coin' && n > 0) this.addItem(k, n); this.toast('Hoàn thành nhiệm vụ: ' + q.title, 'quest'); this.audio.sfx('quest'); this.saveGame(); }
  checkSideKills(type) { for (const [id, q] of Object.entries(D.sideQuests)) if (q.type === 'kill' && q.target === type && this.state.side[id] === 'active' && (this.state.kills[type] || 0) >= q.n) this.toast('Nhiệm vụ phụ đã đủ tiến độ: ' + q.title + ' — quay lại gặp NPC.', 'quest'); }
  checkSideFlag(flag) { for (const [id, q] of Object.entries(D.sideQuests)) if (q.type === 'flag' && q.target === flag && this.state.side[id] === 'active') this.toast('Nhiệm vụ phụ đã đủ tiến độ: ' + q.title, 'quest'); }
  questEvent(type, id) {
    const s = this.state; let guard = 0;
    while (guard++ < 20) { const q = D.quests[s.quest]; if (!q) break; const match = q.type === type && ((q.boss && q.boss === id) || (q.npc && q.npc === id)); if (!match) break; if (q.type === 'npc') s.flags[q.npc] = true; s.quest++; const next = D.quests[s.quest]; if (!next) { s.flags.won = true; this.toast('Bát Hoang bình định! Cảm ơn hiệp khách.', 'boss'); } else { this.toast('Nhiệm vụ: ' + next.title, 'quest'); if (next.type === 'boss' && s.flags['boss_' + next.boss]) continue; } break; }
    this.updateHUD(); this.saveGame();
  }
  action(name) {
    if (this.mode !== 'play') return; if (name === 'menu') return this.openMenu('bag'); if (this.blocking()) { if (name === 'interact' && this.dialogOpen) this.closeDialog(); return; }
    if (name === 'atk') this.attack(); else if (name === 'dash') this.dash(); else if (name === 'interact' || name === 'use') this.interact(); else if (name === 'skill0') this.useSkill(0); else if (name === 'skill1') this.useSkill(1); else if (name === 'skill2') this.useSkill(2); else if (name === 'skill3') this.useSkill(3); else if (name === 'potionRed') this.usePotion('red'); else if (name === 'potionBlue') this.usePotion('blue'); else if (name === 'ult') this.ultimate();
  }
  dash() { const p = this.player; if (p.dashCd > 0) return; const [x, y] = this.moveInput(), a = x || y ? Math.atan2(y, x) : { down: Math.PI / 2, up: -Math.PI / 2, left: Math.PI, right: 0 }[p.facing]; p.dashX = Math.cos(a); p.dashY = Math.sin(a); p.dashTime = .22; p.dashCd = 1.1; p.invuln = .28; this.audio.sfx('dash'); }
};
if (typeof module !== 'undefined') module.exports = { Game, World, Player, Enemy, D, U, TILE, SAVE_KEY };
