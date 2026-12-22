(function () {
  'use strict';

  const C = window.TU_TIEN_CONFIG;
  const ST = window.TU_TIEN_STORY;
  const TILE = C.TILE;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  const GRASS = 0, WATER = 1, MOUNTAIN = 2, FOREST = 3, HERB = 4, SAND = 5, PATH = 6;
  const STAGE_COUNT = C.STAGE_NAMES.length;
  const MAX_LEVEL = C.REALMS.length * STAGE_COUNT;
  const QUESTS = ST.QUESTS;
  const ITEM_BY_ID = {};
  for (const e of ST.EQUIPMENT) ITEM_BY_ID[e.id] = e;
  const CONS = ST.CONSUMABLES;
  const SLOTS = ['weapon', 'armor', 'charm'];
  const SLOT_NAMES = { weapon: 'Vũ khí', armor: 'Giáp', charm: 'Bùa' };
  const PAGE = C.BAG_PAGE;
  // Cây nào xuất hiện ở vùng nào (chỉ số trong C.TREE_SPRITES)
  const TREE_BY_ZONE = [[0, 1], [2, 1], [0], [3], [4], [3, 1]];
  const ROW_BY_FACING = [0, 3, 1, 2]; // hero.png: xuống, trái, phải, lên

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    ctx.imageSmoothingEnabled = false;
  }
  window.addEventListener('resize', resize);
  resize();

  // ---------- Hình ảnh ----------
  const images = {};
  const ATTACK_SHEET = 'assets/jade/actions.png';
  function loadImage(src) {
    if (!images[src]) {
      const img = new Image();
      img.src = src;
      images[src] = img;
    }
    return images[src];
  }
  function imageReady(src) {
    const img = images[src];
    return !!img && img.complete && img.naturalWidth > 0;
  }
  // Vẽ một khung của sprite sheet, đặt chân nhân vật tại (cx, baseY).
  function drawFrame(src, fw, fh, col, row, cx, baseY, dw, dh, flip) {
    ctx.save();
    if (flip) { ctx.translate(cx, 0); ctx.scale(-1, 1); ctx.translate(-cx, 0); }
    ctx.drawImage(images[src], col * fw, row * fh, fw, fh, cx - dw / 2, baseY - dh, dw, dh);
    ctx.restore();
  }
  for (const Z of C.ZONES) loadImage(Z.sprite.file);
  loadImage(C.PLAYER_SPRITE.file);
  for (const f of C.TREE_SPRITES) loadImage(f);
  loadImage(C.BOULDER_SPRITE);
  loadImage(ATTACK_SHEET);
  for (const e of ST.EQUIPMENT) loadImage(e.icon);
  for (const k of Object.keys(CONS)) loadImage(CONS[k].icon);
  loadImage(ST.BOSS.sprite);
  for (const n of ST.NPCS) if (n.sprite) loadImage(n.sprite);

  // ---------- Thế giới (sinh theo seed, không lưu) ----------
  function hash(x, y, s) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 982451653);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h = h ^ (h >>> 16);
    return (h >>> 0) / 4294967296;
  }
  function vnoise(x, y, s) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi, s), b = hash(xi + 1, yi, s);
    const c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function zoneOf(x, y) {
    return Math.min(C.ZONES.length - 1, Math.floor(Math.hypot(x, y) / C.ZONE_SIZE));
  }
  // Địa hình: làng ở giữa có đường chữ thập; ra xa thì hồ, núi, rừng dày hơn,
  // vùng 5 là hoang mạc cát với cây khô; mỗi vùng có màu nền riêng.
  function tileAt(x, y) {
    const S = C.SEED;
    const d = Math.hypot(x, y);
    if (d < C.SPAWN_SAFE_RADIUS + 9 && (Math.abs(x) < 1 || Math.abs(y) < 1)) return PATH;
    if (d < C.SPAWN_SAFE_RADIUS) return GRASS;
    const z = zoneOf(x, y);
    const e = vnoise(x * 0.07, y * 0.07, S) * 0.65 + vnoise(x * 0.19, y * 0.19, S + 1) * 0.35;
    if (e < 0.28 - z * 0.008) return WATER;
    if (e > 0.76 - z * 0.01) return MOUNTAIN;
    const f = vnoise(x * 0.09, y * 0.09, S + 7);
    if (z === 4) {
      if (f > 0.74) return FOREST;
      if (hash(x, y, S + 3) < 0.02) return HERB;
      return SAND;
    }
    if (f > 0.66 - z * 0.025) return FOREST;
    if (hash(x, y, S + 3) < 0.03 - z * 0.003) return HERB;
    return GRASS;
  }
  // Thảo dược đã hái sẽ mọc lại sau một khoảng thời gian.
  const gathered = new Map();
  function effectiveTile(tx, ty) {
    const t = tileAt(tx, ty);
    if (t === HERB && (gathered.get(tx + ',' + ty) || 0) > time) return zoneOf(tx, ty) === 4 ? SAND : GRASS;
    return t;
  }
  function blocked(x, y) {
    const t = tileAt(Math.floor(x), Math.floor(y));
    return t === WATER || t === MOUNTAIN;
  }
  function freeNear(x, y) {
    for (let r = 0; r <= 6; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          if (!blocked(x + dx, y + dy)) return { x: x + dx + 0.5, y: y + dy + 0.5 };
        }
      }
    }
    return { x: x + 0.5, y: y + 0.5 };
  }

  // ---------- Người chơi và lưu trữ ----------
  function newPlayer() {
    return {
      level: 1, qi: 0, hp: 0, stones: 0, herbs: 0,
      cons: { pill: 0, pill_big: 0, pill_qi: 0 },
      x: 0.5, y: 0.5, deaths: 0,
      quests: {}, progress: {}, bag: [],
      equip: { weapon: null, armor: null, charm: null },
      introSeen: false, bossKilledAt: 0, meditating: false
    };
  }
  let resetting = false;
  function save() {
    if (resetting) return;
    try { localStorage.setItem(C.SAVE_KEY, JSON.stringify({ v: 3, p })); } catch (e) { /* bỏ qua */ }
  }
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(C.SAVE_KEY));
      if (!s || !s.p) return null;
      const q = Object.assign(newPlayer(), s.p);
      // Di chuyển từ bản cũ: đan dược là số đếm 'pills'
      q.cons = Object.assign({ pill: 0, pill_big: 0, pill_qi: 0 }, q.cons || {});
      if (typeof s.p.pills === 'number') q.cons.pill += s.p.pills;
      delete q.pills;
      q.level = Math.max(1, Math.min(MAX_LEVEL, q.level | 0));
      q.equip = Object.assign({ weapon: null, armor: null, charm: null }, s.p.equip || {});
      for (const slot of SLOTS) if (!ITEM_BY_ID[q.equip[slot]]) q.equip[slot] = null;
      if (!Array.isArray(q.bag)) q.bag = [];
      q.bag = q.bag.filter(id => ITEM_BY_ID[id]).slice(0, C.BAG_SIZE);
      return q;
    } catch (e) { return null; }
  }

  function realmIndex(L) { return Math.floor((L - 1) / STAGE_COUNT); }
  function stageName(L) { return C.STAGE_NAMES[(L - 1) % STAGE_COUNT]; }
  function levelName(L) { return C.REALMS[realmIndex(L)] + ' ' + stageName(L); }
  function qiNeed(L) { return Math.round(C.QI_BASE * Math.pow(C.QI_GROWTH, L - 1)); }

  function stats() {
    const L = p.level;
    let atk = C.BASE_ATK + C.ATK_PER_LEVEL * (L - 1);
    let def = C.BASE_DEF + C.DEF_PER_LEVEL * (L - 1);
    let maxHp = C.BASE_HP + C.HP_PER_LEVEL * (L - 1);
    let qiRate = 0;
    for (const slot of SLOTS) {
      const it = ITEM_BY_ID[p.equip[slot]];
      if (it) {
        atk += it.atk || 0; def += it.def || 0; maxHp += it.hp || 0; qiRate += it.qiRate || 0;
      }
    }
    return { maxHp, atk, def, qiRate, speed: C.BASE_SPEED + C.SPEED_PER_LEVEL * (L - 1) };
  }

  let p = load() || newPlayer();
  if (typeof p.hp !== 'number' || p.hp <= 0) p.hp = stats().maxHp;

  let time = 0, inCombat = 0, atkCd = 0, spawnTimer = 0, saveTimer = 0;
  let facing = 0, walkT = 0, atkAnim = 0; // facing: 0 xuống, 1 trái, 2 phải, 3 lên
  const skillCd = [0, 0, 0];
  const effects = [];
  const ui = { mode: null, lines: [], idx: 0, onEnd: null, npc: null, page: 0, sel: 0, tab: 'buy', pending: null };

  // ---------- Nhật ký và hiệu ứng ----------
  const logs = [];
  const floats = [];
  function log(text) {
    logs.push(text);
    if (logs.length > 6) logs.shift();
  }
  function floatText(x, y, text, color) {
    floats.push({ x, y, text, color, age: 0 });
  }

  // ---------- Quái ----------
  let monsters = [];
  let mid = 0;

  function makeMonster(x, y) {
    const z = zoneOf(x, y);
    const Z = C.ZONES[z];
    const lvl = 1 + z * C.LEVELS_PER_ZONE + Math.floor(Math.random() * C.LEVELS_PER_ZONE);
    const hp = C.MON_HP_BASE + C.MON_HP_PER_LVL * lvl;
    return {
      id: ++mid, zone: z, lvl, x, y,
      name: Z.names[Math.floor(Math.random() * Z.names.length)],
      color: Z.color,
      hp, maxHp: hp,
      atk: C.MON_ATK_BASE + C.MON_ATK_PER_LVL * lvl,
      def: C.MON_DEF_BASE + C.MON_DEF_PER_LVL * lvl,
      qi: C.MON_QI_BASE + C.MON_QI_PER_LVL * lvl,
      cd: 0, wanderT: 0, wdx: 0, wdy: 0, flash: 0
    };
  }

  function bossAlive() {
    return !p.bossKilledAt || Date.now() - p.bossKilledAt > C.BOSS_RESPAWN_SEC * 1000;
  }
  function makeBoss() {
    const B = ST.BOSS;
    const pos = freeNear(B.x, B.y);
    return {
      id: ++mid, boss: true, zone: B.zone, lvl: B.lvl, name: B.name, color: '#6f8f5a',
      x: pos.x, y: pos.y,
      hp: B.hp, maxHp: B.hp, atk: B.atk, def: B.def, qi: B.qi,
      cd: 0, wanderT: 0, wdx: 0, wdy: 0, flash: 0
    };
  }

  function updateSpawns(dt) {
    spawnTimer -= dt;
    if (spawnTimer > 0) return;
    spawnTimer = C.SPAWN_INTERVAL;
    monsters = monsters.filter(m => m.boss || Math.hypot(m.x - p.x, m.y - p.y) < C.DESPAWN_DIST);
    if (bossAlive() && !monsters.some(m => m.boss)) monsters.push(makeBoss());
    for (let tries = 0; monsters.length < C.MAX_MONSTERS && tries < 6; tries++) {
      const ang = Math.random() * Math.PI * 2;
      const r = C.SPAWN_MIN_DIST + Math.random() * (C.SPAWN_MAX_DIST - C.SPAWN_MIN_DIST);
      const tx = Math.floor(p.x + Math.cos(ang) * r);
      const ty = Math.floor(p.y + Math.sin(ang) * r);
      const t = effectiveTile(tx, ty);
      if (t === WATER || t === MOUNTAIN || t === HERB || t === PATH) continue;
      if (Math.hypot(tx, ty) < C.SPAWN_SAFE_RADIUS) continue;
      monsters.push(makeMonster(tx + 0.5, ty + 0.5));
    }
  }

  function moveEntity(e, dx, dy) {
    if (!blocked(e.x + dx, e.y)) e.x += dx;
    if (!blocked(e.x, e.y + dy)) e.y += dy;
  }

  function calcDmg(atk, def) {
    return Math.max(1, atk - def * 0.5) * (0.85 + Math.random() * 0.3);
  }

  function updateMonsters(dt) {
    for (const m of monsters) {
      m.cd -= dt;
      if (m.flash > 0) m.flash -= dt;
      const d = Math.hypot(p.x - m.x, p.y - m.y);
      if (d < C.MON_AGGRO) {
        if (d > C.MON_ATTACK_RANGE * 0.9) {
          const sp = C.MON_SPEED * dt / d;
          moveEntity(m, (p.x - m.x) * sp, (p.y - m.y) * sp);
        } else if (m.cd <= 0) {
          m.cd = C.MON_ATTACK_CD;
          hurtPlayer(Math.round(calcDmg(m.atk, stats().def)), m);
        }
      } else {
        m.wanderT -= dt;
        if (m.wanderT <= 0) {
          m.wanderT = 1 + Math.random() * 3;
          const a = Math.random() < 0.4 ? -1 : Math.random() * Math.PI * 2;
          m.wdx = a < 0 ? 0 : Math.cos(a);
          m.wdy = a < 0 ? 0 : Math.sin(a);
        }
        moveEntity(m, m.wdx * C.MON_SPEED * 0.4 * dt, m.wdy * C.MON_SPEED * 0.4 * dt);
      }
    }
  }

  function hurtPlayer(dmg, m) {
    p.hp -= dmg;
    inCombat = C.COMBAT_LINGER;
    p.meditating = false;
    floatText(p.x, p.y - 0.4, '-' + dmg, '#ff7b7b');
    if (m) log(m.name + ' đánh bạn ' + dmg + ' sát thương');
  }

  function skillSetKey() {
    const w = ITEM_BY_ID[p.equip.weapon];
    return w ? w.skillSet : 'quyen';
  }
  function skillSet() { return ST.SKILL_SETS[skillSetKey()]; }
  function basicRange() {
    return skillSetKey() === 'cung' ? C.BASIC_RANGE_BOW : C.PLAYER_RANGE;
  }

  function hitMonster(m, dmg, color) {
    m.hp -= dmg;
    m.flash = 0.12;
    floatText(m.x, m.y - 0.5, '-' + Math.round(dmg), color);
    if (m.hp <= 0) killMonster(m);
  }

  // Đánh thường: một mục tiêu gần nhất trong tầm
  function tryAttack() {
    if (atkCd > 0) return;
    atkCd = C.PLAYER_ATTACK_CD;
    atkAnim = C.ATTACK_ANIM_TIME;
    let best = null, bd = Infinity;
    for (const m of monsters) {
      const d = Math.hypot(m.x - p.x, m.y - p.y);
      if (d <= basicRange() && d < bd) { best = m; bd = d; }
    }
    if (!best) return;
    inCombat = C.COMBAT_LINGER;
    p.meditating = false;
    hitMonster(best, calcDmg(stats().atk, best.def), '#ffe08a');
  }

  // Kỹ năng theo bộ vũ khí đang cầm
  function useSkill(i) {
    const sk = skillSet()[i];
    if (!sk) return;
    if (skillCd[i] > time) { log(sk.name + ' còn ' + (skillCd[i] - time).toFixed(1) + 's hồi chiêu'); return; }
    const range = sk.range || C.SKILL_RANGE;
    const reach = sk.type === 'aoe' ? sk.radius : range;
    const targets = monsters
      .filter(m => Math.hypot(m.x - p.x, m.y - p.y) <= reach)
      .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
    if (!targets.length) { log('Không có mục tiêu trong tầm ' + sk.name); return; }
    skillCd[i] = time + sk.cd;
    atkAnim = C.ATTACK_ANIM_TIME;
    inCombat = C.COMBAT_LINGER;
    p.meditating = false;
    const st = stats();
    const color = '#9fe3ff';
    effects.push({ x: p.x, y: p.y, r: reach, age: 0, life: 0.45, color });
    const hits = sk.type === 'multi' ? targets.slice(0, sk.hits)
      : sk.type === 'aoe' ? targets : targets.slice(0, 1);
    for (const m of hits) {
      if (!monsters.includes(m)) continue;
      hitMonster(m, calcDmg(st.atk * sk.mult, m.def), color);
    }
    if (sk.type === 'heal') {
      const heal = Math.round(st.maxHp * sk.heal);
      p.hp = Math.min(st.maxHp, p.hp + heal);
      floatText(p.x, p.y - 0.4, '+' + heal, '#8dff9a');
    }
    log(sk.name + ' trúng ' + hits.length + ' mục tiêu');
  }

  function killMonster(m) {
    monsters = monsters.filter(x => x !== m);
    p.qi = Math.min(qiNeed(p.level), p.qi + m.qi);
    if (m.boss) { killBoss(m); return; }
    let msg = 'Đánh bại ' + m.name + ' Lv' + m.lvl + ' (+' + Math.round(m.qi) + ' linh khí)';
    if (Math.random() < C.MON_STONE_CHANCE) {
      const n = 1 + Math.floor(m.lvl / 2);
      p.stones += n;
      msg += ', nhặt ' + n + ' linh thạch';
    }
    log(msg);
    onEvent('kill', m.zone, 1);
    if (Math.random() < C.EQUIP_DROP_CHANCE) {
      const pool = ST.DROP_POOLS[m.zone] || [];
      if (pool.length) addToBag(pool[Math.floor(Math.random() * pool.length)], 'Nhặt được ');
    }
  }

  function killBoss(m) {
    const B = ST.BOSS;
    p.bossKilledAt = Date.now();
    p.stones += B.stoneDrop;
    log('Đã hạ ' + B.name + '! Nhặt được ' + B.stoneDrop + ' linh thạch');
    addToBag(B.drops[Math.floor(Math.random() * B.drops.length)], 'Vật rơi: ');
    onEvent('boss', undefined, 1, B.id);
  }

  // ---------- Túi đồ và trang bị ----------
  function itemName(id) {
    if (ITEM_BY_ID[id]) return ITEM_BY_ID[id].name;
    if (CONS[id]) return CONS[id].name;
    return id;
  }
  function rarityColor(it) {
    const r = it && ST.RARITY[it.rarity];
    return r ? r.color : '#e6e6e6';
  }
  function addToBag(id, prefix) {
    if (p.bag.length >= C.BAG_SIZE) { log('Túi đồ đã đầy, không nhận được ' + itemName(id)); return false; }
    p.bag.push(id);
    log((prefix || 'Nhận được ') + itemName(id));
    return true;
  }

  function equipIdx(i) {
    const id = p.bag[i];
    if (!id) return;
    const eq = ITEM_BY_ID[id];
    const old = p.equip[eq.slot];
    p.equip[eq.slot] = id;
    p.bag.splice(i, 1);
    if (old) p.bag.push(old);
    const maxHp = stats().maxHp;
    if (p.hp > maxHp) p.hp = maxHp;
    log('Trang bị ' + eq.name);
  }
  function unequipSlot(slot) {
    const id = p.equip[slot];
    if (!id) { log('Ô ' + SLOT_NAMES[slot] + ' đang trống'); return; }
    if (p.bag.length >= C.BAG_SIZE) { log('Túi đồ đầy, không tháo được'); return; }
    p.equip[slot] = null;
    p.bag.push(id);
    const maxHp = stats().maxHp;
    if (p.hp > maxHp) p.hp = maxHp;
    log('Tháo ' + ITEM_BY_ID[id].name);
  }
  function sellPrice(id) {
    const info = itemInfo(id);
    return Math.max(1, Math.floor(info.price * C.SELL_RATIO));
  }
  function sellIdx(i) {
    const id = p.bag[i];
    if (!id) return;
    const price = sellPrice(id);
    p.bag.splice(i, 1);
    p.stones += price;
    log('Bán ' + itemName(id) + ' được ' + price + ' linh thạch');
  }

  function equipDesc(it) {
    const parts = [];
    if (it.atk) parts.push('ATK +' + it.atk);
    if (it.def) parts.push('DEF +' + it.def);
    if (it.hp) parts.push('HP +' + it.hp);
    if (it.qiRate) parts.push('Linh khí +' + Math.round(it.qiRate * 100) + '%');
    return parts.join(' ');
  }

  // ---------- Nhiệm vụ ----------
  function qStatus(q) { return p.quests[q.id] || 'locked'; }
  function qUnlocked(i) { return i === 0 || qStatus(QUESTS[i - 1]) === 'done'; }
  function qProgress(q) {
    if (q.goal.type === 'level') return p.level;
    return p.progress[q.id] || 0;
  }
  function qNeed(q) { return q.goal.type === 'level' ? q.goal.level : q.goal.count; }
  function qComplete(q) { return qProgress(q) >= qNeed(q); }
  function goalText(q) {
    const g = q.goal;
    if (g.type === 'kill') return 'Diệt ' + g.count + ' quái' + (g.zone !== undefined ? ' ở ' + C.ZONES[g.zone].name : '');
    if (g.type === 'gather') return 'Hái ' + g.count + ' thảo dược';
    if (g.type === 'craft') return 'Luyện ' + g.count + ' viên đan';
    if (g.type === 'boss') return 'Đánh bại ' + ST.BOSS.name;
    return 'Đạt cảnh giới ' + levelName(g.level);
  }
  function npcName(id) {
    const n = ST.NPCS.find(x => x.id === id);
    return n ? n.name : id;
  }

  function onEvent(type, zone, n, key) {
    for (const q of QUESTS) {
      if (qStatus(q) !== 'active' || q.goal.type !== type) continue;
      if (q.goal.zone !== undefined && q.goal.zone !== zone) continue;
      if (q.goal.boss !== undefined && q.goal.boss !== key) continue;
      p.progress[q.id] = (p.progress[q.id] || 0) + n;
      if (qComplete(q)) log('Nhiệm vụ "' + q.title + '" hoàn thành. Quay về gặp ' + npcName(q.giver) + '.');
      else log(q.title + ': ' + qProgress(q) + '/' + qNeed(q));
    }
  }

  function checkLevelQuests() {
    for (const q of QUESTS) {
      if (qStatus(q) === 'active' && q.goal.type === 'level' && qComplete(q)) {
        log('Nhiệm vụ "' + q.title + '" hoàn thành. Quay về gặp ' + npcName(q.giver) + '.');
      }
    }
  }

  function acceptQuest(q) {
    p.quests[q.id] = 'active';
    p.progress[q.id] = 0;
    log('Nhận nhiệm vụ: ' + q.title + ' — ' + goalText(q));
  }

  function completeQuest(q) {
    p.quests[q.id] = 'done';
    const r = q.reward || {};
    if (r.stones) p.stones += r.stones;
    if (r.qi) p.qi = Math.min(qiNeed(p.level), p.qi + r.qi);
    if (r.pills) p.cons.pill += r.pills;
    for (const id of r.items || []) addToBag(id, 'Thưởng: ');
    const parts = [];
    if (r.stones) parts.push(r.stones + ' linh thạch');
    if (r.qi) parts.push(r.qi + ' linh khí');
    if (r.pills) parts.push(r.pills + ' đan');
    log('Hoàn thành: ' + q.title + (parts.length ? ' (+' + parts.join(', ') + ')' : ''));
    floatText(p.x, p.y - 0.8, 'HOÀN THÀNH', '#ffd36b');
  }

  // ---------- NPC ----------
  const npcs = ST.NPCS.map(n => Object.assign({}, n, freeNear(n.x, n.y)));

  function nearestNPC(range) {
    let best = null, bd = range;
    for (const n of npcs) {
      const d = Math.hypot(n.x - p.x, n.y - p.y);
      if (d <= bd) { best = n; bd = d; }
    }
    return best;
  }
  function availableQuest(npcId) {
    for (let i = 0; i < QUESTS.length; i++) {
      const q = QUESTS[i];
      if (q.giver === npcId && qStatus(q) === 'locked' && qUnlocked(i)) return q;
    }
    return null;
  }
  function turnInQuest(npcId) {
    return QUESTS.find(q => q.giver === npcId && qStatus(q) === 'active' && qComplete(q)) || null;
  }
  function activeQuest(npcId) {
    return QUESTS.find(q => q.giver === npcId && qStatus(q) === 'active') || null;
  }
  function npcMarker(n) {
    if (turnInQuest(n.id)) return '?';
    if (availableQuest(n.id)) return '!';
    return null;
  }

  function talkNearest() {
    const n = nearestNPC(C.TALK_RANGE);
    if (!n) { log('Không có ai ở gần'); return; }
    talkTo(n);
  }

  function talkTo(n) {
    const turn = turnInQuest(n.id);
    if (turn) {
      openDialogue(turn.done, () => { completeQuest(turn); if (n.shop) openShop(n); }, n);
      return;
    }
    const offer = availableQuest(n.id);
    if (offer) {
      openDialogue(offer.offer, () => acceptQuest(offer), n);
      return;
    }
    const act = activeQuest(n.id);
    if (act) {
      openDialogue(act.progress, () => { if (n.shop) openShop(n); }, n);
      return;
    }
    openDialogue(n.idle, () => { if (n.shop) openShop(n); }, n);
  }

  // ---------- Giao diện: hội thoại, cửa hàng, túi đồ, nhiệm vụ ----------
  function openDialogue(lines, onEnd, npc) {
    ui.mode = 'dialogue';
    ui.lines = lines;
    ui.idx = 0;
    ui.onEnd = onEnd || null;
    ui.npc = npc || null;
  }
  function advanceDialogue() {
    ui.idx++;
    if (ui.idx >= ui.lines.length) finishDialogue();
  }
  function finishDialogue() {
    const cb = ui.onEnd;
    ui.mode = null;
    ui.onEnd = null;
    if (cb) cb();
  }
  function openShop(n) {
    ui.mode = 'shop';
    ui.npc = n;
    ui.tab = 'buy';
    ui.page = 0;
    ui.pending = null;
  }
  function openInventory() { ui.mode = 'inventory'; ui.page = 0; ui.sel = 0; ui.pending = null; }
  function openQuestLog() { ui.mode = 'quests'; }
  function closeUI() { ui.mode = null; ui.onEnd = null; ui.pending = null; }

  function itemInfo(id) {
    if (CONS[id]) {
      const c = CONS[id];
      return { name: c.name, desc: c.desc, price: c.price, icon: c.icon, color: '#e6e6e6', kind: 'Đan dược' };
    }
    const it = ITEM_BY_ID[id];
    let desc = equipDesc(it);
    if (it.slot === 'weapon') desc += ' · ' + ST.SKILL_SETS[it.skillSet].map(s => s.name).join(', ');
    return {
      name: it.name, desc, price: it.price, icon: it.icon, color: rarityColor(it),
      kind: ST.RARITY[it.rarity].name + ' · ' + SLOT_NAMES[it.slot]
    };
  }

  function buy(globalIdx) {
    const id = ui.npc.shop[globalIdx];
    if (!id) return;
    const info = itemInfo(id);
    if (p.stones < info.price) { log('Không đủ linh thạch (cần ' + info.price + ')'); return; }
    if (CONS[id]) {
      p.stones -= info.price;
      p.cons[id]++;
      log('Mua 1 ' + info.name);
      return;
    }
    if (p.bag.length >= C.BAG_SIZE) { log('Túi đồ đã đầy'); return; }
    p.stones -= info.price;
    addToBag(id, 'Mua ');
  }

  function openQuestsText(q) {
    if (qStatus(q) === 'done') return '✔ ' + q.title;
    if (qStatus(q) === 'active') return '▶ ' + q.title + ' — ' + goalText(q) + ' (' + qProgress(q) + '/' + qNeed(q) + ')';
    return null;
  }

  // ---------- Tu luyện và các hành động ----------
  function tryBreakthrough() {
    if (p.level >= MAX_LEVEL) { log('Đã đạt đỉnh cảnh giới hiện tại'); return; }
    const need = qiNeed(p.level);
    if (p.qi < need) { log('Cần ' + need + ' linh khí, hiện có ' + Math.floor(p.qi)); return; }
    if (p.level % STAGE_COUNT === 0) {
      // Lên cảnh giới mới phải vượt thiên kiếp.
      if (Math.random() > C.TRIBULATION_CHANCE[realmIndex(p.level)]) {
        p.qi = Math.floor(p.qi * C.TRIBULATION_FAIL_QI_KEEP);
        log('Thiên kiếp giáng xuống, đột phá thất bại!');
        return;
      }
      log('Vượt qua thiên kiếp!');
    }
    p.qi -= need;
    p.level++;
    p.hp = stats().maxHp;
    log('Đột phá: ' + levelName(p.level) + '!');
    floatText(p.x, p.y - 0.8, 'ĐỘT PHÁ', '#9fe3ff');
    checkLevelQuests();
  }

  function gatherHerb() {
    const tx = Math.floor(p.x), ty = Math.floor(p.y);
    if (effectiveTile(tx, ty) !== HERB) { log('Không có thảo dược ở đây'); return; }
    const n = 1 + Math.floor(Math.random() * 2);
    p.herbs += n;
    gathered.set(tx + ',' + ty, time + C.HERB_REGROW);
    log('Hái được ' + n + ' thảo dược');
    onEvent('gather', undefined, n);
  }

  function craftPill() {
    if (p.herbs < C.PILL_HERB_COST) { log('Cần ' + C.PILL_HERB_COST + ' thảo dược để luyện đan'); return; }
    p.herbs -= C.PILL_HERB_COST;
    p.cons.pill++;
    log('Luyện được 1 Hồi Linh Đan');
    onEvent('craft', undefined, 1);
  }

  function useHeal(kind) {
    const st = stats();
    const def = CONS[kind];
    if (p.cons[kind] <= 0) { log('Không có ' + def.name); return; }
    if (p.hp >= st.maxHp) { log('HP đã đầy'); return; }
    p.cons[kind]--;
    const frac = kind === 'pill_big' ? C.PILL_BIG_HEAL : C.PILL_HEAL;
    const heal = Math.round(st.maxHp * frac);
    p.hp = Math.min(st.maxHp, p.hp + heal);
    floatText(p.x, p.y - 0.4, '+' + heal, '#8dff9a');
    log('Dùng ' + def.name + ', hồi ' + heal + ' HP');
  }

  function useQiPill() {
    const need = qiNeed(p.level);
    if (p.cons.pill_qi <= 0) { log('Không có Tụ Linh Đan'); return; }
    if (p.level >= MAX_LEVEL) { log('Đã đạt đỉnh, không cần Tụ Linh Đan'); return; }
    p.cons.pill_qi--;
    p.qi = Math.min(need, p.qi + need * C.PILL_QI_GAIN);
    log('Dùng Tụ Linh Đan, linh khí tăng ' + Math.round(C.PILL_QI_GAIN * 100) + '%');
  }

  function die() {
    p.deaths++;
    p.qi = Math.floor(p.qi * (1 - C.DEATH_QI_LOSS));
    p.x = 0.5; p.y = 0.5;
    p.hp = stats().maxHp;
    p.meditating = false;
    inCombat = 0;
    log('Bạn đã gục ngã, hồn về làng và mất ' + Math.round(C.DEATH_QI_LOSS * 100) + '% linh khí');
  }

  function resetSave() {
    if (!confirm('Xóa toàn bộ tiến trình và bắt đầu lại?')) return;
    resetting = true;
    try { localStorage.removeItem(C.SAVE_KEY); } catch (e) { /* bỏ qua */ }
    location.reload();
  }

  // ---------- Điều khiển ----------
  const keys = new Set();
  const MOVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

  function isMoveHeld() {
    return keys.has('KeyW') || keys.has('KeyA') || keys.has('KeyS') || keys.has('KeyD') ||
      keys.has('ArrowUp') || keys.has('ArrowDown') || keys.has('ArrowLeft') || keys.has('ArrowRight');
  }

  // Số trang và danh sách hiện tại của cửa hàng / túi đồ
  function currentList() {
    if (ui.mode === 'shop') return ui.tab === 'buy' ? ui.npc.shop : p.bag;
    return p.bag;
  }
  function pageCount(len) { return Math.max(1, Math.ceil(len / PAGE)); }
  function turnPage(delta) {
    const n = pageCount(currentList().length);
    ui.page = (ui.page + delta + n) % n;
    ui.sel = 0;
  }

  function handleUIKey(code) {
    if (code === 'Escape') {
      if (ui.mode === 'dialogue') finishDialogue();
      else closeUI();
      return;
    }
    if (ui.mode === 'dialogue') {
      if (code === 'KeyF' || code === 'Enter' || code === 'Space') advanceDialogue();
      return;
    }
    const digit = /^Digit([1-9])$/.exec(code);
    const idx = digit ? parseInt(digit[1], 10) - 1 : -1;
    if (code === 'BracketLeft') { turnPage(-1); return; }
    if (code === 'BracketRight') { turnPage(1); return; }
    if (ui.mode === 'shop') {
      if (code === 'KeyB') { ui.tab = ui.tab === 'buy' ? 'sell' : 'buy'; ui.page = 0; return; }
      if (idx >= 0) {
        const g = ui.page * PAGE + idx;
        if (ui.tab === 'buy') { if (g < ui.npc.shop.length) buy(g); }
        else if (g < p.bag.length) sellIdx(g);
      }
      return;
    }
    if (ui.mode === 'inventory') {
      if (code === 'KeyU') { ui.pending = ui.pending ? null : 'unequip'; return; }
      if (idx >= 0) {
        if (ui.pending === 'unequip') {
          if (idx < SLOTS.length) unequipSlot(SLOTS[idx]);
          ui.pending = null;
        } else {
          ui.sel = idx;
        }
        return;
      }
      if (code === 'KeyR') {
        const g = ui.page * PAGE + ui.sel;
        if (p.bag[g]) equipIdx(g);
        return;
      }
    }
    if (code === 'KeyI') { if (ui.mode === 'inventory') closeUI(); else openInventory(); }
    else if (code === 'KeyQ') { if (ui.mode === 'quests') closeUI(); else openQuestLog(); }
  }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || MOVE_KEYS.includes(e.code) || e.code === 'BracketLeft' || e.code === 'BracketRight') e.preventDefault();
    keys.add(e.code);
    if (e.repeat) return;
    if (ui.mode) { handleUIKey(e.code); return; }
    switch (e.code) {
      case 'Digit1': useSkill(0); break;
      case 'Digit2': useSkill(1); break;
      case 'Digit3': useSkill(2); break;
      case 'KeyE': gatherHerb(); break;
      case 'KeyF': talkNearest(); break;
      case 'KeyI': openInventory(); break;
      case 'KeyQ': openQuestLog(); break;
      case 'KeyM':
        if (p.meditating) { p.meditating = false; log('Dừng tu luyện'); }
        else if (inCombat > 0) log('Đang chiến đấu, chưa thể tu luyện');
        else { p.meditating = true; log('Bắt đầu tu luyện'); }
        break;
      case 'KeyT': tryBreakthrough(); break;
      case 'KeyG': craftPill(); break;
      case 'KeyH': useHeal('pill'); break;
      case 'KeyJ': useHeal('pill_big'); break;
      case 'KeyK': useQiPill(); break;
      case 'KeyX': resetSave(); break;
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  // ---------- Cập nhật ----------
  function update(dt) {
    if (!ui.mode) {
      let dx = 0, dy = 0;
      if (keys.has('KeyW') || keys.has('ArrowUp')) dy -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) dy += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) dx -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) dx += 1;
      if (dx || dy) {
        p.meditating = false;
        walkT += dt;
        if (Math.abs(dx) > Math.abs(dy)) facing = dx < 0 ? 1 : 2;
        else facing = dy < 0 ? 3 : 0;
        const len = Math.hypot(dx, dy);
        const sp = stats().speed * dt / len;
        moveEntity(p, dx * sp, dy * sp);
      }
      atkCd -= dt;
      if (keys.has('Space')) tryAttack();
    }
    atkAnim -= dt;

    const need = qiNeed(p.level);
    if (p.meditating && !ui.mode) {
      const bonus = (1 + C.MEDITATE_REALM_BONUS * realmIndex(p.level)) * (1 + stats().qiRate);
      p.qi = Math.min(need, p.qi + C.MEDITATE_QI_PER_SEC * bonus * dt);
    }

    inCombat -= dt;
    const st = stats();
    if (p.hp > st.maxHp) p.hp = st.maxHp;
    if (inCombat <= 0 && p.hp < st.maxHp) {
      p.hp = Math.min(st.maxHp, p.hp + st.maxHp * C.REGEN_PER_SEC * dt);
    }

    if (!ui.mode) {
      updateSpawns(dt);
      updateMonsters(dt);
    }
    if (p.hp <= 0) die();

    for (const f of floats) f.age += dt;
    while (floats.length && floats[0].age > 0.9) floats.shift();
    for (const e of effects) e.age += dt;
    while (effects.length && effects[0].age > effects[0].life) effects.shift();

    saveTimer += dt;
    if (saveTimer > 5) { saveTimer = 0; save(); }
  }

  // ---------- Vẽ thế giới ----------
  function drawTile(t, tx, ty, sx, sy) {
    const h = hash(tx, ty, 99);
    const z = zoneOf(tx, ty);
    if (t === WATER) {
      ctx.fillStyle = '#2d6e8e';
      ctx.fillRect(sx, sy, TILE, TILE);
      if (Math.sin(time * 2 + tx * 0.7 + ty * 0.5) > 0.3) {
        ctx.fillStyle = 'rgba(180,230,255,0.28)';
        ctx.fillRect(sx + 6 + (h * 12 | 0), sy + 10 + (h * 9 | 0), 10, 2);
      }
      return;
    }
    // Nền theo vùng
    if (t === SAND) ctx.fillStyle = '#c9b27c';
    else if (t === PATH) ctx.fillStyle = '#a88b5c';
    else ctx.fillStyle = C.ZONES[z].ground;
    ctx.fillRect(sx, sy, TILE, TILE);
    ctx.fillStyle = 'rgba(0,0,0,0.07)';
    if (h < 0.3) ctx.fillRect(sx + (h * 90 | 0) % 24 + 4, sy + (h * 70 | 0) % 24 + 4, 3, 3);

    if (t === MOUNTAIN) {
      ctx.fillStyle = '#5b5f68';
      ctx.fillRect(sx, sy, TILE, TILE);
      ctx.fillStyle = '#7b808a';
      ctx.fillRect(sx + 4, sy + 4, 12, 6);
      ctx.fillStyle = '#3d4048';
      ctx.fillRect(sx, sy + TILE - 8, TILE, 8);
      if (imageReady(C.BOULDER_SPRITE)) {
        const d = 30;
        ctx.drawImage(images[C.BOULDER_SPRITE], 0, 0, 64, 64, sx + (TILE - d) / 2, sy + TILE - d + 4, d, d);
      }
      return;
    }
    if (t === FOREST) {
      const opts = TREE_BY_ZONE[z];
      const src = C.TREE_SPRITES[opts[h < 0.5 ? 0 : opts.length - 1]];
      if (imageReady(src)) {
        const d = 40;
        ctx.drawImage(images[src], 0, 0, 96, 96, sx + (TILE - d) / 2, sy + TILE - d + 6, d, d);
      } else {
        ctx.fillStyle = '#2f6b3d';
        ctx.beginPath(); ctx.arc(sx + 16, sy + 14, 12, 0, Math.PI * 2); ctx.fill();
      }
    } else if (t === HERB) {
      ctx.fillStyle = '#7fd46a';
      ctx.fillRect(sx + 10, sy + 16, 3, 8);
      ctx.fillRect(sx + 16, sy + 12, 3, 12);
      ctx.fillRect(sx + 21, sy + 18, 3, 6);
      ctx.fillStyle = '#c69bff';
      ctx.fillRect(sx + 15, sy + 9, 4, 4);
    }
  }

  function drawPlayer(sx, sy) {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(sx, sy + 12, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
    if (p.meditating) {
      ctx.strokeStyle = 'rgba(120,220,255,' + (0.4 + 0.3 * Math.sin(time * 4)).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(sx, sy, 20 + Math.sin(time * 3) * 2, 0, Math.PI * 2); ctx.stroke();
    }
    const P = C.PLAYER_SPRITE;
    if (imageReady(P.file)) {
      const d = P.frame * P.scale;
      const left = facing === 1;
      if (atkAnim > 0 && imageReady(ATTACK_SHEET)) {
        // Chuỗi chém 4 khung ở hàng 0 của actions.png, lật khi quay trái
        const col = Math.min(3, Math.floor((1 - atkAnim / C.ATTACK_ANIM_TIME) * 4));
        const ad = C.ATTACK_SHEET_FRAME * P.scale;
        drawFrame(ATTACK_SHEET, C.ATTACK_SHEET_FRAME, C.ATTACK_SHEET_FRAME, col, 0, sx, sy + 14, ad, ad, left);
      } else {
        const col = isMoveHeld() && !p.meditating ? Math.floor(walkT * 8) % 4 : 0;
        drawFrame(P.file, P.frame, P.frame, col, ROW_BY_FACING[facing], sx, sy + 14, d, d, false);
      }
      return;
    }
    ctx.fillStyle = p.meditating ? '#3b5b9a' : '#2f4f8a';
    ctx.fillRect(sx - 8, sy - 4, 16, 16);
    ctx.fillStyle = '#f0c8a0';
    ctx.fillRect(sx - 5, sy - 14, 10, 10);
  }

  function drawMonster(m, sx, sy) {
    const sp = m.boss
      ? { file: ST.BOSS.sprite, frame: ST.BOSS.frame, frames: ST.BOSS.frames, scale: ST.BOSS.scale }
      : C.ZONES[m.zone].sprite;
    const barY = m.boss ? sy - 40 : sy - 26;
    if (imageReady(sp.file)) {
      const frame = Math.floor(time * 6 + m.id) % sp.frames;
      const d = sp.frame * sp.scale;
      drawFrame(sp.file, sp.frame, sp.frame, frame, 0, sx, sy + 14, d, d, m.x < p.x);
    } else {
      ctx.fillStyle = m.flash > 0 ? '#ffffff' : m.color;
      ctx.fillRect(sx - 9, sy - 9, 18, 16);
    }
    ctx.fillStyle = '#000';
    ctx.fillRect(sx - 12, barY, 24, 4);
    ctx.fillStyle = '#e04848';
    ctx.fillRect(sx - 12, barY, 24 * Math.max(0, m.hp / m.maxHp), 4);
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.fillText(m.name + ' Lv' + m.lvl, sx, barY - 4);
  }

  function drawNPC(n, sx, sy) {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(sx, sy + 12, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
    if (n.sprite && imageReady(n.sprite)) {
      const d = 48 * C.NPC_SCALE;
      ctx.drawImage(images[n.sprite], 0, 0, 48, 48, sx - d / 2, sy + 14 - d, d, d);
    } else {
      ctx.fillStyle = n.robe;
      ctx.fillRect(sx - 8, sy - 4, 16, 16);
    }
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(n.name, sx, sy - 26);
    const mk = npcMarker(n);
    if (mk) {
      ctx.font = 'bold 16px sans-serif';
      ctx.fillStyle = mk === '!' ? '#ffd13b' : '#7fe0ff';
      ctx.fillText(mk, sx, sy - 40 + Math.sin(time * 4) * 2);
    }
  }

  function drawEffects(camX, camY) {
    for (const e of effects) {
      const t = e.age / e.life;
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(e.x * TILE - camX, e.y * TILE - camY, e.r * TILE * (0.3 + 0.7 * t), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1;
  }

  function bar(x, y, w, h, ratio, color, label) {
    ctx.fillStyle = '#222';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w * Math.max(0, Math.min(1, ratio)), h);
    ctx.fillStyle = '#fff';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 4, y + h - 2);
  }

  function drawHUD() {
    const st = stats();
    const need = qiNeed(p.level);
    const x = 12, y = 12, w = 300;
    ctx.fillStyle = 'rgba(10,12,16,0.75)';
    ctx.fillRect(x, y, w, 236);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e8d9a8';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(levelName(p.level) + '  (' + p.level + '/' + MAX_LEVEL + ')', x + 10, y + 22);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#bfc7d1';
    ctx.fillText(C.ZONES[zoneOf(p.x, p.y)].name, x + 10, y + 38);
    bar(x + 10, y + 46, w - 20, 12, p.qi / need, '#4b8fd6', 'Linh khí ' + Math.floor(p.qi) + '/' + need);
    bar(x + 10, y + 64, w - 20, 12, p.hp / st.maxHp, '#c94b4b', 'HP ' + Math.ceil(p.hp) + '/' + st.maxHp);
    ctx.fillStyle = '#e6e6e6';
    ctx.fillText('ATK ' + st.atk.toFixed(0) + '   DEF ' + st.def.toFixed(1) + '   Tốc ' + st.speed.toFixed(2), x + 10, y + 96);
    ctx.fillText('Linh thạch ' + p.stones + '   Thảo dược ' + p.herbs, x + 10, y + 114);
    ctx.fillText('Đan: nhỏ ' + p.cons.pill + ' · đại ' + p.cons.pill_big + ' · tụ linh ' + p.cons.pill_qi, x + 10, y + 132);
    const wpn = ITEM_BY_ID[p.equip.weapon];
    ctx.fillText('Vũ khí: ' + (wpn ? wpn.name : 'Tay không') + '   Tử vong ' + p.deaths, x + 10, y + 150);
    let status = '';
    if (p.meditating) status += '[Tu luyện] ';
    if (inCombat > 0) status += '[Chiến đấu] ';
    ctx.fillStyle = '#9fe3ff';
    ctx.fillText(status, x + 10, y + 168);
    if (p.qi >= need && p.level < MAX_LEVEL) {
      ctx.fillStyle = '#ffd36b';
      ctx.fillText('Đủ linh khí — nhấn T để đột phá', x + 10, y + 186);
    }
    ctx.fillStyle = '#9aa3ad';
    ctx.font = '11px sans-serif';
    ctx.fillText('WASD đi · Space đánh · 1-3 kỹ năng · E hái · M tu luyện · T đột phá', x + 10, y + 206);
    ctx.fillText('G luyện đan · H/J/K dùng đan · F nói · I túi · Q nhiệm vụ · X xóa', x + 10, y + 222);
  }

  function drawSkillBar() {
    const set = skillSet();
    const W = canvas.width;
    const w = 130, h = 46, gap = 6;
    const x0 = W - 12 - (3 * w + 2 * gap), y0 = 12;
    for (let i = 0; i < 3; i++) {
      const sk = set[i];
      const x = x0 + i * (w + gap);
      ctx.fillStyle = 'rgba(10,12,16,0.75)';
      ctx.fillRect(x, y0, w, h);
      ctx.textAlign = 'left';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillStyle = '#ffd36b';
      ctx.fillText('[' + (i + 1) + '] ' + sk.name, x + 6, y0 + 16);
      ctx.font = '10px sans-serif';
      ctx.fillStyle = '#bfc7d1';
      ctx.fillText(sk.type === 'aoe' ? 'Diện rộng' : sk.type === 'multi' ? 'Nhiều mục tiêu' : sk.type === 'heal' ? 'Đánh + hút máu' : 'Đơn mục tiêu', x + 6, y0 + 30);
      const rem = skillCd[i] - time;
      if (rem > 0) {
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(x, y0, w * (rem / sk.cd), h);
        ctx.fillStyle = '#fff';
        ctx.fillText(rem.toFixed(1) + 's', x + w - 34, y0 + 16);
      }
    }
  }

  function drawLog() {
    const x = canvas.width / 2, y = canvas.height - 18;
    ctx.textAlign = 'center';
    ctx.font = '13px sans-serif';
    for (let i = 0; i < logs.length; i++) {
      const alpha = 0.35 + 0.65 * (i + 1) / logs.length;
      ctx.fillStyle = 'rgba(255,255,255,' + alpha.toFixed(2) + ')';
      ctx.fillText(logs[i], x, y - (logs.length - 1 - i) * 18);
    }
  }

  function drawIcon(src, x, y, size) {
    if (imageReady(src)) ctx.drawImage(images[src], 0, 0, 32, 32, x, y, size, size);
  }

  // ---------- Giao diện modal ----------
  function wrapText(text, maxW) {
    const words = text.split(' ');
    const lines = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? cur + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; }
      else cur = test;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(12,14,18,0.92)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#c9a85c';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    ctx.lineWidth = 1;
  }

  function drawDialogue() {
    const W = canvas.width;
    ctx.font = '15px sans-serif';
    const w = Math.min(680, W - 40), x = (W - w) / 2, y = 40;
    const text = ui.lines[ui.idx] || '';
    const wrapped = wrapText(text, w - 32);
    const h = 70 + wrapped.length * 22 + 26;
    panel(x, y, w, h);
    ctx.textAlign = 'left';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = '#ffd36b';
    ctx.fillText(ui.npc ? ui.npc.name + ' · ' + ui.npc.title : 'Lời mở đầu', x + 16, y + 26);
    ctx.font = '15px sans-serif';
    ctx.fillStyle = '#f2f2f2';
    wrapped.forEach((ln, i) => ctx.fillText(ln, x + 16, y + 56 + i * 22));
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#9aa3ad';
    ctx.fillText('[F] tiếp  (' + (ui.idx + 1) + '/' + ui.lines.length + ')   [Esc] bỏ qua', x + 16, y + h - 14);
  }

  // Dòng vật phẩm dùng chung cho cửa hàng và túi đồ
  function drawItemRow(id, i, x, y, w, sellMode) {
    const info = itemInfo(id);
    drawIcon(info.icon, x, y - 18, 24);
    ctx.textAlign = 'left';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillStyle = info.color;
    const price = sellMode ? sellPrice(id) : info.price;
    const afford = sellMode || p.stones >= price;
    ctx.fillText((i + 1) + '. ' + info.name, x + 32, y);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = afford ? '#cfd6de' : '#7a7f87';
    ctx.fillText(info.kind + ' · ' + info.desc, x + 32, y + 14);
    ctx.textAlign = 'right';
    ctx.fillStyle = afford ? '#ffd36b' : '#7a7f87';
    ctx.fillText((sellMode ? 'Bán ' : '') + price + ' LT', x + w - 8, y);
    ctx.textAlign = 'left';
  }

  function drawShop() {
    const W = canvas.width, H = canvas.height;
    const w = Math.min(640, W - 40), x = (W - w) / 2, y = 30;
    const list = currentList();
    const rowH = 36;
    const h = 96 + PAGE * rowH + 34;
    panel(x, y, w, Math.min(h, H - 60));
    ctx.textAlign = 'left';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = '#ffd36b';
    const tabName = ui.tab === 'buy' ? 'Mua' : 'Bán';
    ctx.fillText('Cửa hàng · ' + ui.npc.name + ' — ' + tabName, x + 16, y + 26);
    ctx.font = '13px sans-serif';
    ctx.fillStyle = '#e6e6e6';
    ctx.fillText('Linh thạch: ' + p.stones + '   Trang ' + (ui.page + 1) + '/' + pageCount(list.length), x + 16, y + 48);
    if (list.length === 0) {
      ctx.fillStyle = '#9aa3ad';
      ctx.fillText(ui.tab === 'sell' ? 'Túi đồ trống.' : 'Hết hàng.', x + 16, y + 80);
    }
    const start = ui.page * PAGE;
    for (let i = 0; i < PAGE && start + i < list.length; i++) {
      drawItemRow(list[start + i], i, x + 16, y + 80 + i * rowH, w - 32, ui.tab === 'sell');
    }
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#9aa3ad';
    ctx.textAlign = 'left';
    ctx.fillText('Số: ' + (ui.tab === 'buy' ? 'mua' : 'bán') + ' · [B] đổi Mua/Bán · [ ] đổi trang · [Esc] đóng', x + 16, y + h - 14);
  }

  function drawInventory() {
    const W = canvas.width, H = canvas.height;
    const w = Math.min(640, W - 40), x = (W - w) / 2, y = 30;
    const rowH = 30;
    const h = 130 + PAGE * rowH + 150;
    panel(x, y, w, Math.min(h, H - 60));
    ctx.textAlign = 'left';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = '#ffd36b';
    ctx.fillText('Túi đồ (' + p.bag.length + '/' + C.BAG_SIZE + ')   Trang ' + (ui.page + 1) + '/' + pageCount(p.bag.length), x + 16, y + 26);

    // Ô trang bị
    ctx.font = '13px sans-serif';
    SLOTS.forEach((slot, i) => {
      const it = ITEM_BY_ID[p.equip[slot]];
      const by = y + 58 + i * 26;
      ctx.fillStyle = '#9aa3ad';
      ctx.fillText((i + 1) + '. ' + SLOT_NAMES[slot] + ':', x + 16, by);
      if (it) {
        drawIcon(it.icon, x + 120, by - 16, 22);
        ctx.fillStyle = rarityColor(it);
        ctx.fillText(it.name + '  ' + equipDesc(it), x + 150, by);
      } else {
        ctx.fillStyle = '#5f6670';
        ctx.fillText('— trống —', x + 150, by);
      }
    });

    // Danh sách túi đồ theo trang
    const listY = y + 150;
    const start = ui.page * PAGE;
    if (p.bag.length === 0) {
      ctx.fillStyle = '#9aa3ad';
      ctx.fillText('Túi trống.', x + 16, listY);
    }
    for (let i = 0; i < PAGE && start + i < p.bag.length; i++) {
      const id = p.bag[start + i];
      const it = ITEM_BY_ID[id];
      const by = listY + i * rowH;
      if (i === ui.sel) {
        ctx.fillStyle = 'rgba(201,168,92,0.18)';
        ctx.fillRect(x + 10, by - 18, w - 20, rowH - 2);
      }
      drawIcon(it.icon, x + 16, by - 17, 22);
      ctx.fillStyle = rarityColor(it);
      ctx.fillText((i + 1) + '. ' + it.name, x + 44, by);
      ctx.fillStyle = '#cfd6de';
      ctx.fillText(equipDesc(it), x + 290, by);
    }

    // Chi tiết món đang chọn + so sánh với ô đang mặc
    const detY = y + 150 + PAGE * rowH + 4;
    const cur = start + ui.sel;
    const sel = p.bag[cur] ? ITEM_BY_ID[p.bag[cur]] : null;
    if (sel) {
      const old = ITEM_BY_ID[p.equip[sel.slot]];
      ctx.fillStyle = '#e6e6e6';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText(sel.name + ' · ' + ST.RARITY[sel.rarity].name + ' · ' + SLOT_NAMES[sel.slot], x + 16, detY + 14);
      ctx.font = '12px sans-serif';
      ctx.fillStyle = '#cfd6de';
      let desc = equipDesc(sel);
      if (sel.slot === 'weapon') desc += ' · Kỹ năng: ' + ST.SKILL_SETS[sel.skillSet].map(s => s.name).join(', ');
      ctx.fillText(desc, x + 16, detY + 32);
      ctx.fillStyle = '#9aa3ad';
      ctx.fillText('So với đang mặc: ' + (old ? old.name + ' (' + equipDesc(old) + ')' : 'trống'), x + 16, detY + 50);
    } else {
      ctx.font = '12px sans-serif';
      ctx.fillStyle = '#9aa3ad';
      ctx.fillText('Nhấn số để chọn món đồ.', x + 16, detY + 14);
    }
    ctx.font = '12px sans-serif';
    ctx.fillStyle = ui.pending === 'unequip' ? '#ffd36b' : '#9aa3ad';
    const hint = ui.pending === 'unequip'
      ? 'Chọn ô để tháo: 1 Vũ khí, 2 Giáp, 3 Bùa (nhấn U để hủy)'
      : 'Số: chọn · [R] trang bị món đang chọn · [U] tháo trang bị · [ ] đổi trang · [I]/[Esc] đóng';
    ctx.fillText(hint, x + 16, y + Math.min(h, H - 60) - 14);
  }

  function drawQuestLog() {
    const W = canvas.width;
    const w = Math.min(560, W - 40), x = (W - w) / 2, y = 40;
    const lines = [];
    QUESTS.forEach((q, i) => {
      if (qStatus(q) === 'done' || qStatus(q) === 'active') lines.push({ text: openQuestsText(q), color: qStatus(q) === 'done' ? '#7fd49a' : '#f2f2f2' });
      else if (qUnlocked(i)) lines.push({ text: '… ' + q.title + ' (chưa nhận, gặp ' + npcName(q.giver) + ')', color: '#9aa3ad' });
    });
    if (lines.length === 0) lines.push({ text: 'Chưa có nhiệm vụ nào.', color: '#9aa3ad' });
    const h = 70 + lines.length * 24 + 30;
    panel(x, y, w, h);
    ctx.textAlign = 'left';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = '#ffd36b';
    ctx.fillText('Nhật ký nhiệm vụ', x + 16, y + 26);
    ctx.font = '14px sans-serif';
    lines.forEach((ln, i) => { ctx.fillStyle = ln.color; ctx.fillText(ln.text, x + 16, y + 56 + i * 24); });
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#9aa3ad';
    ctx.fillText('[Q] hoặc [Esc] đóng', x + 16, y + h - 14);
  }

  function drawUI() {
    if (ui.mode === 'dialogue') drawDialogue();
    else if (ui.mode === 'shop') drawShop();
    else if (ui.mode === 'inventory') drawInventory();
    else if (ui.mode === 'quests') drawQuestLog();
  }

  function draw() {
    const W = canvas.width, H = canvas.height;
    const camX = p.x * TILE - W / 2, camY = p.y * TILE - H / 2;
    ctx.fillStyle = '#0b0c0f';
    ctx.fillRect(0, 0, W, H);

    const x0 = Math.floor(camX / TILE) - 1, y0 = Math.floor(camY / TILE) - 1;
    const x1 = Math.ceil((camX + W) / TILE) + 1, y1 = Math.ceil((camY + H) / TILE) + 1;
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        drawTile(effectiveTile(tx, ty), tx, ty, tx * TILE - camX, ty * TILE - camY);
      }
    }

    for (const m of monsters) drawMonster(m, m.x * TILE - camX, m.y * TILE - camY);
    for (const n of npcs) drawNPC(n, n.x * TILE - camX, n.y * TILE - camY);
    drawPlayer(W / 2, H / 2);
    drawEffects(camX, camY);

    ctx.textAlign = 'center';
    ctx.font = 'bold 13px sans-serif';
    for (const f of floats) {
      ctx.fillStyle = f.color;
      ctx.globalAlpha = Math.max(0, 1 - f.age / 0.9);
      ctx.fillText(f.text, f.x * TILE - camX, f.y * TILE - camY - f.age * 30);
    }
    ctx.globalAlpha = 1;

    if (!ui.mode) {
      const near = nearestNPC(C.TALK_RANGE);
      if (near) {
        ctx.textAlign = 'center';
        ctx.font = '12px sans-serif';
        ctx.fillStyle = '#ffd36b';
        ctx.fillText('[F] Nói chuyện với ' + near.name, W / 2, H / 2 - 56);
      }
    }

    drawHUD();
    drawSkillBar();
    drawLog();
    drawUI();
  }

  // ---------- Vòng lặp chính ----------
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  window.addEventListener('beforeunload', save);
  if (!p.introSeen) {
    p.introSeen = true;
    openDialogue(ST.INTRO, null, null);
  }
  log('Chào mừng đến Tu Tiên Giới. Hãy tìm Trần Bá ở phía đông bắc làng.');
  requestAnimationFrame(frame);
})();
