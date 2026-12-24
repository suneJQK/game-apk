/* Smoke test: chạy các script như thẻ classic script trong trình duyệt. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { JSDOM } = require('jsdom');
const root = path.resolve(__dirname, '..', 'game');
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, src) => '<script>' + fs.readFileSync(path.join(root, src), 'utf8') + '</script>');

const dom = new JSDOM(html, {
  url: 'https://game.test/', runScripts: 'dangerously', pretendToBeVisual: true,
  beforeParse(w) {
    w.__drawCalls = [];
    w.HTMLCanvasElement.prototype.getContext = function () {
      const c = { canvas: this };
      return new Proxy(c, {
        get(o, k) {
          if (k in o) return o[k];
          if (k === 'drawImage') return (...args) => w.__drawCalls.push(args);
          if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
          if (k === 'measureText') return () => ({ width: 10 });
          return () => {};
        },
        set(o, k, v) { o[k] = v; return true; }
      });
    };
    w.__missingImages = [];
    w.Image = class {
      get src() { return this._src; }
      set src(v) {
        this._src = v;
        const file = path.join(root, 'assets', v.replace(/^assets\//, ''));
        if (!fs.existsSync(file)) {
          w.__missingImages.push(v);
          setTimeout(() => this.onerror && this.onerror(), 0); return;
        }
        const data = fs.readFileSync(file);
        if (data.toString('ascii', 1, 4) === 'PNG' && data.length >= 24) {
          this.width = data.readUInt32BE(16); this.height = data.readUInt32BE(20);
        } else { this.width = 16; this.height = 16; }
        setTimeout(() => this.onload && this.onload(), 0);
      }
    };
    w.Audio = class { play() { return Promise.resolve(); } pause() {} };
    w.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {} });
    w.requestAnimationFrame = cb => { w.__raf = cb; return 1; };
    w.confirm = () => true;
    w.__errors = []; w.addEventListener('error', e => w.__errors.push(e.error || e.message));
  }
});
const w = dom.window;
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

function reachableTargets(g, id) {
  g.loadRegion(id); const world = g.world, T = 32;
  const start = [Math.floor(g.player.x / T), Math.floor(g.player.y / T)], seen = new Set([start.join(',')]), q = [start];
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, key = nx + ',' + ny;
      if (nx < 0 || ny < 0 || nx >= world.w || ny >= world.h || seen.has(key)) continue;
      if (world.blocked(nx * T + 16, ny * T + 16, 10)) continue;
      seen.add(key); q.push([nx, ny]);
    }
  }
  const targets = [
    ...world.portals.map(p => [p.x, p.y, 'portal ' + p.to]),
    ...world.npcs.map(n => [n.x, n.y, 'npc ' + n.id]),
    ...world.chests.filter(c => c.kind === 'cat').map(c => [Math.floor(c.x / T), Math.floor(c.y / T), 'cat'])
  ];
  for (const b of Object.values(w.DATA.bosses)) if (b.region === id) targets.push([b.x, b.y, 'boss ' + b.name]);
  for (const [x, y, label] of targets) assert(!world.blocked(x * T + 16, y * T + 16, 10), id + ' có ' + label + ' bị vật cản đúng vị trí');
  const bad = targets.filter(([x, y]) => {
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (seen.has((x + i) + ',' + (y + j))) return false;
    return true;
  });
  assert.deepEqual(bad, [], id + ' có mục tiêu không thể tiếp cận');
}

(async () => {
  await wait(100);
  const g = w.bhl;
  assert(g, 'Game chưa được khởi động');
  assert.equal(w.__errors.length, 0, 'Lỗi JavaScript khi nạp: ' + w.__errors.join('\n'));
  assert.deepEqual(w.__missingImages, [], 'Asset loader không tìm thấy: ' + w.__missingImages.join(', '));
  const assetPaths = new Set(['char/samurai', 'char/ninja', 'char/monk', 'char/pig', 'tile/tile_wall', 'tile/tile_water', 'tile/tile_lava', 'tile/tile_tree', 'tile/tile_rock', 'tile/tile_house', 'tile/tile_flower', 'title/village']);
  for (const h of w.DATA.heroes) { assetPaths.add('char/' + h.sprite); assetPaths.add(h.portrait); }
  for (const e of Object.values(w.DATA.enemies)) assetPaths.add('char/' + e.sprite);
  for (const b of Object.values(w.DATA.bosses)) assetPaths.add('char/' + b.sprite);
  for (const r of Object.values(w.DATA.regions)) {
    assetPaths.add('tile/' + r.ground); assetPaths.add('audio/music/' + r.music);
    for (let i = 1; i < 4; i++) assetPaths.add('tile/' + r.ground + '_' + i);
    for (const n of r.npcs || []) assetPaths.add('char/' + n.sprite);
  }
  for (const n of ['tile_wall_1', 'tile_wall_2', 'tile_wall_3', 'tile_water_1', 'tile_water_2', 'tile_water_3', 'tile_lava_1', 'tile_lava_2', 'tile_lava_3', 'tile_house_1', 'tile_house_2', 'tile_tree_1', 'tile_tree_2', 'tile_tree_3', 'tile_tree_snow']) assetPaths.add('tile/' + n);
  for (const i of Object.values(w.DATA.items)) assetPaths.add('icon/' + i.icon);
  for (const s of Object.values(w.DATA.skills)) assetPaths.add('icon/' + s.icon);
  for (const p of assetPaths) {
    const file = p.startsWith('audio/') ? p + '.wav' : p + '.png';
    assert(fs.existsSync(path.join(root, 'assets', file)), 'Thiếu asset ' + file);
  }
  const source = ['game.js', 'ui.js'].map(f => fs.readFileSync(path.join(root, 'js', f), 'utf8')).join('\n');
  for (const match of source.matchAll(/audio\.sfx\(['"]([^'"]+)['"]\)/g)) assert(fs.existsSync(path.join(root, 'assets/audio/sfx', match[1] + '.wav')), 'Thiếu SFX ' + match[1]);
  const runtimeText = [fs.readFileSync(path.join(root, 'index.html'), 'utf8'), fs.readFileSync(path.join(root, 'style.css'), 'utf8'), ...['data.js', 'game.js', 'ui.js', 'render.js'].map(f => fs.readFileSync(path.join(root, 'js', f), 'utf8'))].join('\n');
  assert(!/https?:\/\//i.test(runtimeText), 'Runtime game phải dùng asset offline, không có URL bên ngoài');
  console.log('✓ Asset PNG/WAV, reference nội bộ và offline');
  g.startGame('samurai');
  assert.equal(g.world.id, 'village'); assert(g.player.hp > 0); assert.equal(g.world.npcs.length, 7);
  g.update(.016); g.render(1);
  for (const h of w.DATA.heroes) {
    const im = g.img('char/' + h.sprite);
    assert(im && im.width === 64 && im.height === 112, 'Classic hero sheet phải là 64×112');
  }
  w.__drawCalls.length = 0;
  const drawHero = (facing, anim, moving = false) => {
    g.drawCharacter('samurai', 100, 100, 2.4, facing, anim, false, false, moving);
    return w.__drawCalls[w.__drawCalls.length - 1];
  };
  for (const [facing, col] of Object.entries({ down: 0, up: 1, left: 2, right: 3 })) {
    const call = drawHero(facing, 0);
    assert.equal(call[1], col * 16, 'Sai cột hướng ' + facing);
    assert.equal(call[2], 0); assert.equal(call[3], 16); assert.equal(call[4], 16);
    assert(Math.abs(call[7] - 38.4) < .001 && Math.abs(call[8] - 38.4) < .001, 'Sai kích thước hero');
  }
  for (let frame = 0; frame < 4; frame++) {
    const call = drawHero('down', frame + .2, true);
    assert.equal(call[2], frame * 16, 'Sai khung di chuyển ' + frame);
  }
  assert.equal(drawHero('down', 4.2, true)[2], 0, 'Không được lẫn khung tấn công/tử vong vào chạy');
  console.log('✓ Khởi động, vào thôn, update/render (sprite 4 hướng)');

  // NPC intro và toàn bộ quest chain, dùng chính event gameplay.
  g.near = { kind: 'npc', obj: g.world.npcs.find(n => n.id === 'elder') }; g.interact();
  assert(g.dialogOpen); g.dialogActions[g.dialogActions.length - 1].action(); assert.equal(g.state.quest, 1);
  let guard = 0;
  while (g.state.quest < w.DATA.quests.length && guard++ < 30) {
    const q = w.DATA.quests[g.state.quest];
    if (q.type === 'npc') {
      g.loadRegion(q.npc === 'lord' ? 'maple' : 'village');
      g.near = { kind: 'npc', obj: g.world.npcs.find(n => n.id === q.npc) };
      assert(g.near.obj, 'Thiếu NPC ' + q.npc); g.interact(); g.dialogActions[g.dialogActions.length - 1].action();
      if (q.npc === 'lord') assert(g.state.flags.lord, 'Đối thoại thành chủ phải mở cổng Hàn Băng Cốc');
    } else {
      const id = q.boss; g.loadRegion(w.DATA.bosses[id].region);
      const boss = g.enemies.find(e => e.boss && e.type === id); assert(boss, 'Thiếu boss ' + id);
      g.damageEnemy(boss, 999999); assert(g.state.flags['boss_' + id]);
    }
  }
  assert(g.state.flags.won, 'Chưa hoàn thành quest chain'); console.log('✓ Combat boss và 15 bước nhiệm vụ');

  // Trang bị, cường hoá, menu và lưu.
  g.addItem('sword_iron', 1); g.addItem('ore', 20); g.state.coins = 10000;
  const before = g.stats().atk; g.equipItem('sword_iron'); assert(g.stats().atk > before);
  g.enhanceItem('sword_iron'); assert.equal(g.state.enhancements.sword_iron, 1);
  g.openMenu('bag'); assert(g.menuOpen); g.closeMenu(); g.openMenu('map'); assert(g.menuOpen); g.closeMenu();
  g.saveGame(); assert(g.readSave()); console.log('✓ Trang bị, cường hoá, menu và lưu game');

  // Stress AI, projectiles, zones, every skill and death/respawn.
  g.loadRegion('forest'); g.player.hp = 99999; g.player.invuln = 999; g.state.level = 40; g.player.mp = 9999;
  for (const key of Object.keys(w.DATA.skills)) { g.state.slots = [key, null, null, null]; g.player.skillCd = {}; g.useSkill(0); }
  g.ultimate();
  for (let i = 0; i < 180; i++) { g.update(.016); if (i % 20 === 0) g.render(i); }
  assert.equal(w.__errors.length, 0, 'Lỗi khi stress combat');
  g.player.invuln = 0; g.player.dashTime = 0; g.player.shield = 0; g.player.hp = 1; g.damagePlayer(99999);
  assert(g.dialogOpen, 'Thua phải mở dialog'); g.dialogActions[0].action(); assert.equal(g.world.id, 'village'); assert(g.player.hp > 0);
  console.log('✓ Stress AI, toàn bộ kỹ năng và death/respawn');

  const saved = g.readSave();
  if (saved) { g.startGame(saved.heroId, saved); assert(g.player.hp > 0); assert.equal(g.world.id, saved.region); console.log('✓ Nạp tiến trình đã lưu'); }
  else console.log('✓ file:// không có localStorage; fallback lưu đã được kiểm tra');

  for (const id of Object.keys(w.DATA.regions)) reachableTargets(g, id);
  console.log('✓ Đường đi tới cổng/NPC/boss trên 12 vùng');
  assert.equal(w.__errors.length, 0, 'Lỗi JavaScript trong quá trình test');
  console.log('SMOKE TEST PASSED');
  w.close();
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; w.close(); });
