// ===== Người chơi, yêu quái, đạn, hiệu ứng =====
'use strict';
// Dải hoạt ảnh: [rộng khung, số khung, khung/giây]
const FX = { slash: [32, 4, 18], circ: [32, 4, 16], claw: [32, 4, 16], cut: [32, 5, 18], ring: [32, 4, 12], ringw: [32, 4, 12], thunder: [20, 8, 16], explosion: [40, 9, 18], flam: [25, 8, 16], ice: [32, 10, 16], iceb: [32, 9, 14], plant: [30, 8, 16], rockspike: [54, 10, 14], rock: [30, 14, 14], pillar: [30, 9, 13], aura: [25, 5, 12], spark: [30, 9, 14], smoke: [32, 6, 16], dust: [30, 8, 18], water: [40, 11, 18], shieldy: [24, 6, 14], shieldb: [24, 6, 14], clawd: [32, 4, 14], px_punch: [64, 8, 40], px_fox: [64, 8, 45], px_sword: [64, 8, 40], px_ground: [64, 10, 45], px_thunder: [64, 8, 35], px_star: [64, 8, 40], px_frost: [64, 8, 45], px_blood: [64, 6, 35], px_wave: [64, 8, 40], px_ember: [64, 8, 40], px_mist: [64, 8, 45], px_heal: [64, 8, 45], px_nova: [64, 9, 42], px_novaice: [64, 9, 42], px_vortex: [64, 10, 50], px_dragon: [160, 8, 14], px_lotus: [64, 10, 16], px_huolian: [64, 10, 16], px_palm: [64, 9, 20], px_streak: [64, 8, 18], px_starstreak: [64, 8, 18], px_foxfire: [64, 8, 45], px_goldburst: [64, 8, 42] , 'pfx_big-explosion': [38, 217, 30],'pfx_small-explosion': [40, 163, 30],'pfx_barrel-explosion': [40, 157, 30],'pfx_cartoon-pow': [41, 33, 30],'pfx_dirt-explosion': [35, 109, 30],'pfx_firework-burst': [31, 109, 30],'pfx_firework-rocket': [32, 115, 30],'pfx_implosion': [36, 51, 30],'pfx_plasma-explosion': [36, 52, 30],'pfx_smoke-bomb': [47, 151, 30],'pfx_grenade': [48, 127, 30],'pfx_nuke': [40, 271, 30],'pfx_fireball': [78, 36, 30],'pfx_flamethrower': [57, 48, 30],'pfx_fire-breath': [44, 45, 30],'pfx_flame-pillar': [23, 151, 30],'pfx_fire-ring': [56, 118, 30],'pfx_fire-tornado': [25, 60, 30],'pfx_torch': [19, 60, 30],'pfx_brazier': [24, 90, 30],'pfx_campfire': [32, 90, 30],'pfx_candle': [24, 120, 30],'pfx_spirit-flame': [21, 90, 30],'pfx_meteor': [38, 151, 30],'pfx_frost-nova': [48, 103, 30],'pfx_freeze': [44, 121, 30],'pfx_frost-breath': [57, 36, 30],'pfx_ice-lance': [88, 24, 30],'pfx_ice-crystal': [31, 90, 30],'pfx_blizzard-vortex': [35, 60, 30],'pfx_lightning-strike': [29, 91, 30],'pfx_ball-lightning': [42, 120, 30],'pfx_chain-lightning': [76, 55, 30],'pfx_charge-up': [47, 82, 30],'pfx_electrified': [38, 60, 30],'pfx_plasma-ball': [34, 90, 30],'pfx_sword-slash': [42, 24, 30],'pfx_double-slash': [49, 25, 30],'pfx_claw-swipe': [43, 28, 30],'pfx_hammer-smash': [59, 61, 30],'pfx_heavy-cleave': [57, 58, 30],'pfx_scythe-reap': [51, 64, 30],'pfx_spin-slash': [64, 25, 30],'pfx_uppercut': [33, 27, 30],'pfx_thrust': [83, 24, 30],'pfx_whip-crack': [77, 27, 30],'pfx_dagger-flurry': [46, 30, 30],'pfx_spear-sweep': [82, 46, 30],'pfx_blunt-hit': [47, 28, 30],'pfx_crit-hit': [51, 28, 30],'pfx_ground-slam': [44, 97, 30],'pfx_heavy-landing': [70, 49, 30],'pfx_hit-flash': [40, 16, 30],'pfx_hit-spark': [54, 16, 30],'pfx_impact-frame': [57, 10, 30],'pfx_shield-block': [46, 34, 30],'pfx_bullet-impact': [49, 43, 30],'pfx_parry': [57, 31, 30],'pfx_ricochet': [88, 34, 30],'pfx_arcane-beam': [84, 36, 30],'pfx_arcane-missiles': [66, 54, 30],'pfx_arcane-orb': [39, 72, 30],'pfx_magic-circle-cast': [29, 118, 30],'pfx_blink-in': [45, 43, 30],'pfx_blink-out': [45, 49, 30],'pfx_blessing': [20, 90, 30],'pfx_divine-shield': [34, 72, 30],'pfx_feather-burst': [32, 91, 30],'pfx_halo': [22, 60, 30],'pfx_heal': [25, 58, 30],'pfx_black-hole': [45, 120, 30],'pfx_curse': [29, 103, 30],'pfx_dark-explosion': [36, 115, 30],'pfx_eclipse': [36, 120, 30],'pfx_grasping-hands': [55, 94, 30],'pfx_hex-sigil': [42, 127, 30],'pfx_acid-splash': [51, 85, 30],'pfx_boulder': [70, 70, 30],'pfx_earth-spike': [58, 103, 30],'pfx_healing-bloom': [33, 100, 30],'pfx_leaf-storm': [34, 72, 30],'pfx_poison-cloud': [82, 120, 30],'pfx_bubbles': [30, 120, 30],'pfx_drip': [26, 48, 30],'pfx_fountain': [37, 60, 30],'pfx_geyser': [35, 151, 30],'pfx_rain-splash': [70, 72, 30],'pfx_ripples': [84, 60, 30],'pfx_arrow': [112, 18, 30],'pfx_energy-disc': [74, 15, 30],'pfx_homing-missile': [57, 115, 30],'pfx_coin-drop': [58, 91, 30],'pfx_disintegrate': [56, 103, 30],'pfx_dissolve-burn': [27, 109, 30],'pfx_poof': [39, 49, 30],'pfx_respawn-beam': [27, 76, 30],'pfx_burning': [29, 36, 30],'pfx_frozen': [36, 60, 30],'pfx_cursed': [24, 72, 30],'pfx_charmed': [25, 72, 30],'pfx_confused': [25, 72, 30],'pfx_bleeding': [34, 72, 30],'pfx_aurora': [57, 360, 30],'pfx_blizzard': [57, 240, 30],'pfx_cherry-blossoms': [57, 300, 30],'pfx_clouds': [57, 360, 30],'pfx_falling-leaves': [57, 300, 30],'pfx_fireflies': [57, 360, 30],'pfx_achievement': [98, 73, 30],'pfx_coin-collect': [49, 75, 30],'pfx_combo-counter': [67, 45, 30],'pfx_confetti': [46, 103, 30],'pfx_countdown': [36, 94, 30],'pfx_crit-number': [41, 46, 30],'pfx_chest-open': [50, 139, 30],'pfx_coin-spin': [32, 48, 30],'pfx_collect-burst': [33, 42, 30],'pfx_crystal-shard': [27, 96, 30],'pfx_gem-spin': [32, 72, 30],'pfx_heart-pickup': [30, 36, 30],'pfx_heal-aoe': [60, 88, 30],'pfx_cannonball': [57, 115, 30],'pfx_flare': [21, 151, 30] };
const FXC = {
  'fx/pfx_achievement': [16,0,81,29],
  'fx/pfx_acid-splash': [11,0,30,31],
  'fx/pfx_arcane-beam': [6,0,72,32],
  'fx/pfx_arcane-missiles': [6,0,59,29],
  'fx/pfx_arcane-orb': [8,0,23,32],
  'fx/pfx_arrow': [4,0,92,32],
  'fx/pfx_aurora': [0,0,57,32],
  'fx/pfx_ball-lightning': [2,0,36,32],
  'fx/pfx_barrel-explosion': [4,0,34,32],
  'fx/pfx_big-explosion': [3,0,32,30],
  'fx/pfx_black-hole': [3,0,41,32],
  'fx/pfx_bleeding': [10,0,13,32],
  'fx/pfx_blessing': [5,0,11,32],
  'fx/pfx_blink-in': [9,0,28,27],
  'fx/pfx_blink-out': [6,0,37,29],
  'fx/pfx_blizzard': [0,0,57,32],
  'fx/pfx_blizzard-vortex': [4,0,26,32],
  'fx/pfx_blunt-hit': [7,0,32,29],
  'fx/pfx_boulder': [7,0,59,31],
  'fx/pfx_brazier': [2,0,22,32],
  'fx/pfx_bubbles': [2,0,26,32],
  'fx/pfx_bullet-impact': [12,0,34,28],
  'fx/pfx_burning': [8,0,15,32],
  'fx/pfx_campfire': [5,0,23,32],
  'fx/pfx_candle': [3,0,19,32],
  'fx/pfx_cannonball': [7,0,49,28],
  'fx/pfx_cartoon-pow': [6,0,29,30],
  'fx/pfx_chain-lightning': [8,0,64,29],
  'fx/pfx_charge-up': [6,0,34,30],
  'fx/pfx_charmed': [3,0,20,32],
  'fx/pfx_cherry-blossoms': [0,0,57,32],
  'fx/pfx_chest-open': [1,0,48,30],
  'fx/pfx_claw-swipe': [12,1,21,24],
  'fx/pfx_clouds': [0,0,57,32],
  'fx/pfx_coin-collect': [7,0,41,28],
  'fx/pfx_coin-drop': [6,0,48,32],
  'fx/pfx_coin-spin': [7,0,20,32],
  'fx/pfx_collect-burst': [7,0,22,22],
  'fx/pfx_combo-counter': [2,0,64,30],
  'fx/pfx_confetti': [2,0,43,31],
  'fx/pfx_confused': [3,0,20,32],
  'fx/pfx_countdown': [3,0,31,31],
  'fx/pfx_crit-hit': [5,0,37,23],
  'fx/pfx_crit-number': [2,0,37,30],
  'fx/pfx_crystal-shard': [5,0,18,32],
  'fx/pfx_curse': [2,0,26,32],
  'fx/pfx_cursed': [4,0,17,32],
  'fx/pfx_dagger-flurry': [11,1,29,29],
  'fx/pfx_dark-explosion': [3,0,31,32],
  'fx/pfx_dirt-explosion': [1,0,33,30],
  'fx/pfx_disintegrate': [2,0,42,28],
  'fx/pfx_dissolve-burn': [3,0,22,31],
  'fx/pfx_divine-shield': [4,0,27,32],
  'fx/pfx_double-slash': [12,1,34,24],
  'fx/pfx_drip': [5,0,16,32],
  'fx/pfx_earth-spike': [5,0,52,30],
  'fx/pfx_eclipse': [4,0,27,32],
  'fx/pfx_electrified': [11,0,17,32],
  'fx/pfx_energy-disc': [17,0,53,32],
  'fx/pfx_falling-leaves': [0,0,57,32],
  'fx/pfx_feather-burst': [3,0,28,28],
  'fx/pfx_fire-breath': [1,0,40,32],
  'fx/pfx_fire-ring': [3,0,51,30],
  'fx/pfx_fire-tornado': [2,0,22,32],
  'fx/pfx_fireball': [11,0,65,32],
  'fx/pfx_fireflies': [0,0,57,32],
  'fx/pfx_firework-burst': [4,0,24,27],
  'fx/pfx_firework-rocket': [3,0,28,30],
  'fx/pfx_flame-pillar': [1,0,22,28],
  'fx/pfx_flamethrower': [1,0,54,32],
  'fx/pfx_flare': [4,0,16,32],
  'fx/pfx_fountain': [8,0,22,32],
  'fx/pfx_freeze': [5,0,31,32],
  'fx/pfx_frost-breath': [1,0,51,32],
  'fx/pfx_frost-nova': [3,0,42,31],
  'fx/pfx_frozen': [3,0,32,32],
  'fx/pfx_gem-spin': [8,0,17,32],
  'fx/pfx_geyser': [2,0,30,31],
  'fx/pfx_grasping-hands': [13,0,31,29],
  'fx/pfx_grenade': [3,0,45,30],
  'fx/pfx_ground-slam': [4,0,37,28],
  'fx/pfx_halo': [5,0,14,32],
  'fx/pfx_hammer-smash': [5,0,47,29],
  'fx/pfx_heal': [6,0,13,29],
  'fx/pfx_heal-aoe': [4,0,53,28],
  'fx/pfx_healing-bloom': [4,0,27,31],
  'fx/pfx_heart-pickup': [5,0,21,32],
  'fx/pfx_heavy-cleave': [6,0,42,30],
  'fx/pfx_heavy-landing': [8,0,54,29],
  'fx/pfx_hex-sigil': [2,1,39,29],
  'fx/pfx_hit-flash': [9,0,29,22],
  'fx/pfx_hit-spark': [8,0,45,28],
  'fx/pfx_homing-missile': [2,0,50,29],
  'fx/pfx_ice-crystal': [8,0,16,32],
  'fx/pfx_ice-lance': [10,0,69,32],
  'fx/pfx_impact-frame': [0,0,57,26],
  'fx/pfx_implosion': [4,0,28,29],
  'fx/pfx_leaf-storm': [4,0,29,32],
  'fx/pfx_lightning-strike': [1,0,28,31],
  'fx/pfx_magic-circle-cast': [3,0,24,29],
  'fx/pfx_meteor': [1,0,34,30],
  'fx/pfx_nuke': [1,0,39,30],
  'fx/pfx_parry': [8,0,46,25],
  'fx/pfx_plasma-ball': [8,0,19,32],
  'fx/pfx_plasma-explosion': [3,0,31,24],
  'fx/pfx_poison-cloud': [8,0,67,32],
  'fx/pfx_poof': [7,0,29,27],
  'fx/pfx_rain-splash': [0,0,70,32],
  'fx/pfx_respawn-beam': [2,0,25,29],
  'fx/pfx_ricochet': [4,0,76,29],
  'fx/pfx_ripples': [5,0,74,32],
  'fx/pfx_scythe-reap': [8,0,34,27],
  'fx/pfx_shield-block': [9,0,31,30],
  'fx/pfx_small-explosion': [8,0,27,19],
  'fx/pfx_smoke-bomb': [2,0,34,31],
  'fx/pfx_spear-sweep': [10,0,69,30],
  'fx/pfx_spin-slash': [8,0,54,28],
  'fx/pfx_spirit-flame': [2,0,18,32],
  'fx/pfx_sword-slash': [1,0,38,22],
  'fx/pfx_thrust': [11,0,62,25],
  'fx/pfx_torch': [1,0,18,32],
  'fx/pfx_uppercut': [4,1,25,19],
  'fx/pfx_whip-crack': [14,0,60,28],
};

const PART = { leaf: [12, 6], pink: [12, 6], snow: [8, 7], fire: [12, 8], grass: [12, 6], wood: [16, 6], vase: [14, 6], rock: [16, 5], spark: [10, 7], maple: [12, 6] };
const SHOT = { fireball: [16, 4], energy: [16, 4], bigenergy: [24, 4], icespike: [18, 8], plantspike: [24, 4], shuriken: [16, 2], canon: [16, 5], rockball: [16, 4] };
const SHOTCOL = { fireball: '#ff7a2a', energy: '#5cc8ff', bigenergy: '#5cc8ff', icespike: '#8fe0ff', plantspike: '#8fd04a', shuriken: '#ff8ad0', canon: '#a08a80', rockball: '#ff9a4a', dragon: '#4ad0ff' };
const dirOf = (x, y) => Math.abs(x) > Math.abs(y) ? (x < 0 ? 2 : 3) : (y < 0 ? 1 : 0);
const DIRV = [[0, 1], [0, -1], [-1, 0], [1, 0]];

function fxContent(key, fw, fh) {
  const c = FXC[key]; if (!c) return [0, 0, fw, fh];
  const cx = Math.min(c[0], fw - 1), cy = Math.min(c[1], fh - 1);
  return [cx, cy, Math.min(c[2], fw - cx), Math.min(c[3], fh - cy)];
}
function drawStrip(g, key, fw, f, x, y, o = {}) {
  const im = o.white ? whiteOf(key) : IMG[key], fh = o.fh || im.height, s = o.s || 1;
  const [cx, cy, cw, ch] = fxContent(key, fw, fh), ox = (cx + cw / 2) * s, oy = (cy + ch / 2) * s;
  if (o.rot || o.flip || o.a !== undefined) {
    g.save(); g.translate(Math.round(x), Math.round(y)); if (o.rot) g.rotate(o.rot); if (o.flip) g.scale(-1, 1); if (o.a !== undefined) g.globalAlpha = clamp(o.a, 0, 1);
    g.drawImage(im, f * fw, (o.row || 0) * fh, fw, fh, -ox, -oy, fw * s, fh * s); g.restore();
  } else g.drawImage(im, f * fw, (o.row || 0) * fh, fw, fh, Math.round(x - ox), Math.round(y - oy), fw * s, fh * s);
}
const shadow = (g, x, y, s = 1) => { g.globalAlpha = .45; g.drawImage(IMG['fx/shadow'], Math.round(x - 6 * s), Math.round(y - 3.5 * s), 12 * s, 7 * s); g.globalAlpha = 1; };

class Player {
  constructor(x, y) { this.x = x; this.y = y; this.dir = 0; this.ang = Math.PI / 2; this.t = 0; this.inv = 0; this.atkT = 0; this.atkCd = 0; this.combo = 0; this.comboT = 0; this.dashT = 0; this.dashCd = 0; this.cd = {}; this.kx = this.ky = 0; this.ghost = []; this.poseT = 0; this.moving = false; this.dead = false; this.burn = 0; }
  target(range, cone = null) { let best = null, bd = range; for (const m of G.foes()) { const d = dist(this, m) - (m.r || 8); if (d > bd) continue; if (cone !== null && Math.abs(angDiff(Math.atan2(m.y - this.y, m.x - this.x), cone)) > 1.25) continue; bd = d; best = m; } return best; }
  aim(range) {
    const [x, y] = Input.dir(); let a = this.ang;
    if (G.mouseAim > 0) a = G.mouseAng;
    else if (x || y) { a = Math.atan2(y, x); const t = this.target(range, a); if (t) a = Math.atan2(t.y - this.y, t.x - this.x); }
    else { const t = this.target(range); if (t) a = Math.atan2(t.y - this.y, t.x - this.x); }
    this.ang = a; this.dir = dirOf(Math.cos(a), Math.sin(a)); return a;
  }
  update(dt) {
    const st = G.st; this.t += dt; if (this.slow > 0) this.slow -= dt; if (this.shield) { this.shield.t -= dt; if (this.shield.t <= 0) shieldBreak(this); } if (G.comboT > 0 && (G.comboT -= dt) <= 0) G.combo = 0;
    for (const k of ['inv', 'atkT', 'atkCd', 'comboT', 'dashT', 'dashCd', 'poseT']) if (this[k] > 0) this[k] -= dt;
    for (const k in this.cd) if (this.cd[k] > 0) this.cd[k] -= dt;
    if (this.dead) return;
    G.S.mp = Math.min(st.mp, G.S.mp + (2.2 + st.regen + G.S.lvl * .12) * dt);
    if (!G.inFight()) G.S.hp = Math.min(st.hp, G.S.hp + st.hp * .012 * dt);
    while (Input.queue.length) this.act(Input.queue.shift());
    if ((Input.hold.atk || this.buf) && this.atkCd <= 0 && this.dashT <= 0) { this.buf = 0; this.attack(); }
    let [mx, my] = Input.dir(); this.moving = !!(mx || my);
    let sp = st.spd * (this.atkT > 0 ? .5 : 1) * (this.slow > 0 ? .62 : 1);
    if (this.dashT > 0) { mx = Math.cos(this.dashA); my = Math.sin(this.dashA); sp = 255; this.ghost.push({ x: this.x, y: this.y, t: .22, dir: this.dir }); }
    else if (this.moving && this.atkT <= 0) { this.ang = Math.atan2(my, mx); this.dir = dirOf(mx, my); }
    if (this.poseT > 0 && this.dashT <= 0) mx = my = 0;
    G.W.move(this, mx * sp * dt + this.kx * dt, my * sp * dt + this.ky * dt, 4, 3); this.kx *= Math.pow(.0008, dt); this.ky *= Math.pow(.0008, dt); if (Math.abs(this.kx) + Math.abs(this.ky) < 1) this.kx = this.ky = 0;
    for (const g of this.ghost) g.t -= dt; this.ghost = this.ghost.filter(g => g.t > 0);
    if (this.moving && this.dashT <= 0 && Math.floor(this.t * 5) !== this.stepN) { this.stepN = Math.floor(this.t * 5); if (this.stepN % 2) G.part('dustp', this.x, this.y + 1); this.stepFx(); }
  }
  act(a) {
    if (a === 'dash') this.dash(); else if (a === 'atk') { if (this.atkCd <= 0) this.attack(); else if (this.atkCd < .2) this.buf = 1; }
    else if (a === 'auto') G.toggleAuto(); else if (a === 'use') G.interact(); else if (a === 'hp') G.quickUse('hp'); else if (a === 'mp') G.quickUse('mp'); else if (a === 'ult') this.ult(); else if (/^s[0-7]$/.test(a)) { const k = G.S.slots[+a[1]]; if (k) this.skill(k); else UI.toast('Ô chiêu trống, gắn chiêu trong mục Công pháp'); } else if (SKILLS[a]) this.skill(a);
  }
  stepFx() { const b = G.S.eq.back && ITEMS[G.S.eq.back].fx; if (b === 'lotus') { const x = this.x, y = this.y + 1; Vfx.sprite('fx/v_lotus', x, y, .8, Object.assign((k, t) => ({ s: .17 * easeOut(Math.min(1, k * 4)), rot: t, sy: .62, a: 1 - k }), { ground: true })); } else if (b === 'phoenix' && Math.random() < .6) G.part('fire', this.x, this.y - 6); }
  dash() {
    if (this.dashCd > 0) return; const [x, y] = Input.dir(); this.dashA = (x || y) ? Math.atan2(y, x) : this.ang; this.dir = dirOf(Math.cos(this.dashA), Math.sin(this.dashA));
    this.dashT = .2; this.dashCd = .62; this.inv = Math.max(this.inv, .3); this.atkT = 0; Sound.sfx('dash', .7); G.fx('dust', this.x, this.y + 2, { ground: true }); Vfx.ring(this.x, this.y, 18, '#cfeaff', { w: 3, dur: .3 });
  }
  attack() {
    if (this.dashT > 0 || this.poseT > 0) return; const w = ITEMS[G.S.eq.weapon], a = this.aim(w.reach + 16); this.kx += Math.cos(a) * 42; this.ky += Math.sin(a) * 42;
    this.combo = this.comboT > 0 ? (this.combo + 1) % 3 : 0; const fin = this.combo === 2; this.atkCd = w.cd * (fin ? 1.45 : 1); this.atkT = this.atkDur = Math.min(.24, w.cd); this.comboT = w.cd + .5; this.atkA = a;
    Sound.sfx(['slash', 'slash2', 'slash3'][this.combo], .55, rand(.95, 1.05)); const R = w.reach * (fin ? 1.2 : 1), px = this.x, py = this.y - 5;
    const el = w.el || 'none'; Vfx.arc(this, a, R + 5, el, this.combo === 1, fin ? .3 : .22, fin); if (fin) Vfx.ring(this.x, this.y, R + 12, ELEM[el][0], { w: 4, dur: .3 });
    G.fx('pfx_sword-slash', px + Math.cos(a) * 10, py + Math.sin(a) * 8, { life: 0.8,  rot: a, s: fin ? 1.25 : 1, delay: .02});
    this.kx += Math.cos(a) * 70; this.ky += Math.sin(a) * 70; let hit = 0;
    for (const m of G.foes()) { const d = Math.hypot(m.x - this.x, (m.y - (m.cy || 4)) - py); if (d > R + (m.r || 7)) continue; if (!fin && d > 10 + (m.r || 7) * .5 && Math.abs(angDiff(Math.atan2(m.y - (m.cy || 4) - py, m.x - px), a)) > 1.25) continue; G.hit(m, fin ? 1.55 : 1, { kb: fin ? 190 : 90, ang: Math.atan2(m.y - this.y, m.x - this.x), el, melee: true }); hit++; }
    for (const p of G.W.pots) if (!p.broken && Math.hypot(p.x - px, p.y - 5 - py) < R + 5) { G.breakPot(p); }
    for (const n of G.W.nodes) if (!n.gone && Math.hypot(n.x - px, n.y - 5 - py) < R + 5) { G.hitNode(n); }
    if (hit) { G.stop = Math.max(G.stop, fin ? .06 : .03); G.S.mp = Math.min(G.st.mp, G.S.mp + 1.2 + (fin ? 1 : 0)); if (fin) G.shake(3); }
  }
  skill(k) {
    const s = SKILLS[k], l = G.S.skills[k] || 0; if (!l) { UI.toast(s.book ? 'Chưa học được chiêu này' : `${s.name} mở ở cấp ${s.lvl}`); return; }
    if (this.cd[k] > 0) return; if (G.S.mp < skillCost(s, G.S.lvl)) { UI.toast('Không đủ linh lực'); Sound.sfx('cancel', .5); this.cd[k] = .4; return; }
    G.S.mp -= skillCost(s, G.S.lvl); const cdv = s.cd * (1 - Math.min(.35, G.st.cdred || 0)); this.cd[k] = cdv; this.cdMax = this.cdMax || {}; this.cdMax[k] = cdv; this.castN = (this.castN || 0) + 1; const ec = ELEM[(ITEMS[G.S.eq.weapon].el || 'none')][0]; Vfx.burst(this.x, this.y - 7, ec, s.mp >= 30 ? 12 : 5, s.mp >= 30 ? 62 : 36); if (s.mp >= 30) { Vfx.ring(this.x, this.y - 4, 24, ec, { w: 4, dur: .35 }); G.flash = Math.max(G.flash || 0, .05); } CAST[k](this, s.mul(l) * (1 + (G.st.skillp || 0)), l);
  }
  ult() {
    const S = G.S; if (this.dead) return; if (S.lvl < ULT_LVL) { UI.toast(`Tuyệt kỹ mở ở cấp ${ULT_LVL}`); return; } if ((S.fury || 0) < 100) { UI.toast('Nộ khí chưa đầy, đánh trúng địch để tích'); Sound.sfx('cancel', .5); return; }
    S.fury = 0; this.inv = Math.max(this.inv, 1.5); G.stop = .85; UI.cutin(S.hero, ULTS[S.hero].name); Sound.sfx('power'); Sound.sfx('levelup', .5); G.later(.02, () => ULT[S.hero](this));
  }
  frame() { return this.poseT > 0 ? [1, 6] : this.atkT > 0 ? [this.dir, 4] : this.dashT > 0 ? [this.dir, 5] : [this.dir, this.moving ? Math.floor(this.t * 8) % 4 : 0]; }
  // Cánh, kiếm luân
  drawBack(g, front) {
    const b = G.S.eq.back && ITEMS[G.S.eq.back].fx; if (!b || b === 'lotus') return; const up = this.dir === 1; if (front !== up) return; const x = Math.round(this.x), y = Math.round(this.y - 5);
    if (b === 'swords') { const w = IMG['item/hand_' + ITEMS[G.S.eq.weapon].hand]; Vfx.glow(g, x, y - 5, 20, '#ffd36a', .35); for (let i = 0; i < 6; i++) { const a = this.t * 1.3 + i / 6 * TAU; g.save(); g.translate(x + Math.cos(a) * 14, y - 5 + Math.sin(a) * 12); g.rotate(a - Math.PI / 2); g.globalAlpha = .9; g.drawImage(w, -w.width >> 1, -w.height >> 1); g.restore(); } return; }
    const im = IMG['fx/wing_' + b], f = Math.sin(this.t * (this.moving ? 11 : 4)), col = { phoenix: '#ff7a2a', azure: '#8fd8ff', dark: '#9a5cf0' }[b]; Vfx.glow(g, x, y - 4, 20, col, .4 + f * .08);
    for (const s of this.dir === 2 ? [1] : this.dir === 3 ? [-1] : [-1, 1]) { g.save(); g.translate(x + s * (this.dir > 1 ? 2 : 3), y - 1); g.scale(s, 1); g.rotate(-f * .28 - .05); g.drawImage(im, 0, -10, 15, 14); g.restore(); }
  }
  draw(g) {
    const im = G.look(), H = 24; g.globalCompositeOperation = 'lighter'; for (const q of this.ghost) { g.globalAlpha = q.t * 2.4; g.drawImage(whiteOf(im), q.dir * 16, 5 * H, 16, H, Math.round(q.x - 8), Math.round(q.y - 22), 16, H); g.globalAlpha = q.t * 1.6; g.drawImage(Vfx.dot(ELEM[(ITEMS[G.S.eq.weapon].el || 'none')][0]), q.x - 12, q.y - 18, 24, 24); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    shadow(g, this.x, this.y); if (this.dead) { g.save(); g.translate(Math.round(this.x), Math.round(this.y - 6)); g.rotate(Math.PI / 2); g.drawImage(IMG[im], 0, 0, 16, H, -8, -16, 16, H); g.restore(); return; }
    if ((G.S.fury || 0) >= 100 && G.S.lvl >= ULT_LVL) { Vfx.glow(g, this.x, this.y - 6, 22 + Math.sin(this.t * 8) * 2, '#ffb52e', .45); drawStrip(g, 'fx/aura', 25, Math.floor(this.t * 10) % 5, this.x, this.y - 8, { a: .5 }); }
    if (this.inv > 0 && this.dashT <= 0 && this.poseT <= 0 && Math.floor(this.inv * 16) % 2) g.globalAlpha = .35; const ga = g.globalAlpha;
    const bob = (!this.moving && this.dashT <= 0 && this.atkT <= 0) ? Math.sin(this.t * 2.3) * .8 : 0, w0 = ITEMS[G.S.eq.weapon], en = G.S.enh[G.S.eq.weapon] || 0, [c, r] = this.frame(), dw = () => { if (this.atkT <= 0) return; const w = IMG['item/hand_' + w0.hand], p = 1 - this.atkT / this.atkDur, sw = (this.combo === 1 ? 1 : -1) * lerp(1.1, -1.1, clamp(p * 1.6, 0, 1)), a = this.atkA + sw, X = this.x + Math.cos(a) * 7, Y = this.y - 5 + Math.sin(a) * 6; if (en >= 4) Vfx.glow(g, X + Math.cos(a) * 6, Y + Math.sin(a) * 6, 9 + en, ELEM[w0.el || 'none'][0], .35 + en * .05); g.save(); g.translate(Math.round(X), Math.round(Y)); g.rotate(a - Math.PI / 2); g.drawImage(w, -w.width >> 1, -2); g.restore(); };
    if (w0.el && w0.el !== 'none') Vfx.glow(g, this.x, this.y - 4, 14 + Math.sin(this.t * 5) * 1.6, ELEM[w0.el][0], .16); this.drawBack(g, false); g.globalAlpha = ga; if (this.dir === 1) dw(); g.drawImage(IMG[im], c * 16, r * H, 16, H, Math.round(this.x - 8), Math.round(this.y - 22 + bob), 16, H); if (this.slow > 0) { g.globalAlpha = .35; g.globalCompositeOperation = 'lighter'; g.drawImage(Vfx.dot('#4ab0ff'), this.x - 12, this.y - 18, 24, 24); g.globalCompositeOperation = 'source-over'; } g.globalAlpha = 1; if (this.dir !== 1) dw(); this.drawBack(g, true);
    { const ri = realmIdx(G.S.lvl); if (ri >= 9) { const AC = ['#5ce0ff', '#c9a8ff', '#ffd36a', '#ff8ad0', '#7fe0ff', '#fff3c0', '#8affc8', '#ffffff', '#ffb36a', '#d9baff']; const ac = AC[Math.min(AC.length - 1, ri - 9)], n = Math.min(10, 2 + (ri - 8)); for (let i = 0; i < n; i++) { const a = this.t * 1.8 + i / n * TAU; Vfx.glow(g, this.x + Math.cos(a) * 13, this.y - 8 + Math.sin(a) * 6.5, 5, ac, .5); } } }
    const s = this.shield; if (s) { const k = s.hp / s.max, a = s.t < 1 && Math.floor(s.t * 10) % 2 ? .25 : .75; g.save(); g.translate(this.x, this.y - 7); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * .4; g.drawImage(Vfx.dot('#ffb52e'), -20, -20, 40, 40); g.globalAlpha = a; g.strokeStyle = '#ffd36a'; g.lineWidth = 1 + k * 1.6; g.beginPath(); g.arc(0, 0, 14, 0, TAU); g.stroke(); g.strokeStyle = '#fff6d0'; g.lineWidth = 1; for (let i = 0; i < 6; i++) { const q = this.t * 2 + i / 6 * TAU; g.beginPath(); g.arc(0, 0, 14, q, q + .35); g.stroke(); } g.restore(); }
  }
}

class Mob {
  constructor(type, lvl, room, elite, small) {
    const d = MOBS[type], s = mobStat(type, lvl); this.type = type; this.d = d; this.lvl = lvl; this.room = room; this.elite = elite; this.s = elite ? 1.5 : 1; this.hpMax = this.hp = Math.round(s.hp * (elite ? 2.6 : 1)); this.atk = s.atk * (elite ? 1.25 : 1); this.exp = s.exp * (elite ? 3 : 1); this.coin = s.coin * (elite ? 4 : 1);
    [this.x, this.y] = G.W.randIn(room); this.hx = this.x; this.hy = this.y; this.r = 7 * this.s; this.cy = 5; this.t = Math.random() * 9; this.st = 'idle'; this.tt = rand(.3, 2); this.a = 0; this.dir = 0; this.kx = this.ky = 0; this.flash = 0; this.stun = 0; this.cd = rand(.3, 1); this.z = 0; this.age = 0; this.slow = 0; this.open = 0;
    if (elite || (!small && lvl >= 10 && Math.random() < Math.min(.22, .06 + lvl * .004))) this.affix = pick(Object.keys(AFFIX));
    if (this.affix && !small) { if (this.affix === 'swift') this.fast = 1.45; if (this.affix === 'giant') { this.s = 1.35; this.r = 7 * this.s; this.hpMax = this.hp = Math.round(this.hpMax * 1.7); this.atk *= 1.2; } if (this.affix === 'blood') this.atk *= 1.25; if (this.affix === 'venom') this.atk *= 1.1; if (!elite) { this.exp *= 1.6; this.coin *= 2.5; } }
    if (small) { this.small = true; this.s = .7; this.r = 5; this.hpMax = this.hp = Math.round(s.hp * .35); this.exp *= .3; this.coin *= .3; this.atk *= .7; }
  }
  // Vụ nổ của quái cảm tử
  boom() { const e = ELEM[this.d.el || 'fire'][0]; this.dead = true; const i = G.mobs.indexOf(this); if (i >= 0) G.mobs.splice(i, 1); G.fx(this.d.el === 'ice' ? 'iceb' : this.d.el === 'wood' ? 'plant' : 'explosion', this.x, this.y - 8, { s: 1.7 * this.s }); Vfx.ring(this.x, this.y, 42 * this.s, e, { w: 9, fill: true }); Vfx.scorch(this.x, this.y, 22); Sound.sfx('boom', .55); G.shake(4); if (dist(this, G.P) < 36 * this.s) { if (G.hurt(this.atk * 1.5, this) && this.d.el === 'ice') G.P.slow = 2; } if (!this.summoned && !this.noRespawn) G.dead.push({ m: this, t: 45 }); G.onKill(this.type); if (this.d.drop && Math.random() < .5) G.drop(this.d.drop, this.x, this.y); }
  hop(k = 1) { return (this.fast || 1) * (this.slow > 0 ? .5 : 1) * k; }
  update(dt) {
    this.t += dt; this.age += dt; if (this.slow > 0) this.slow -= dt; if (this.open > 0) this.open -= dt; if (this.flash > 0) this.flash -= dt; if (this.cd > 0) this.cd -= dt;
    if (this.burn > 0) { const b = Math.floor(this.burn * 2); this.burn -= dt; if (Math.floor(this.burn * 2) !== b) { G.hit(this, .28, { dot: true }); G.part('fire', this.x, this.y - 8); if (this.dead) return; } }
    if (this.affix === 'flame' && this.mv && (this.ft = (this.ft || 0) - dt) < 0) { this.ft = .9; const x = this.x, y = this.y; G.zone({ x, y, r: 13, dur: .7, dmg: this.atk * .5, fx: 'flam', s: 1.1 }); }
    if (this.affix === 'regen' && this.st === 'chase' && this.hp < this.hpMax) this.hp = Math.min(this.hpMax, this.hp + this.hpMax * .015 * dt);
    G.W.move(this, this.kx * dt, this.ky * dt); this.kx *= Math.pow(.002, dt); this.ky *= Math.pow(.002, dt); if (Math.abs(this.kx) + Math.abs(this.ky) < 1) this.kx = this.ky = 0;
    if (this.stun > 0) { this.stun -= dt; if (this.stun <= 0) this.frozen = false; if (this.st !== 'idle') { this.st = 'chase'; this.z = 0; this.hid = false; } return; }
    const P = G.P, D = dist(this, P), home = Math.hypot(this.x - this.hx, this.y - this.hy), ai = this.d.ai, sp = this.d.spd * this.hop(); let vx = 0, vy = 0; this.tt -= dt;
    const toP = Math.atan2(P.y - this.y, P.x - this.x);
    if (this.st === 'idle') {
      if (this.tt <= 0) { this.tt = rand(.8, 2.4); this.walk = Math.random() < .55 && this.tt; this.a = home > 40 ? Math.atan2(this.hy - this.y, this.hx - this.x) : rand(0, TAU); }
      if (this.walk) { vx = Math.cos(this.a) * sp * .45; vy = Math.sin(this.a) * sp * .45; }
      if (!P.dead && (D < 88 || this.angry)) { this.st = 'chase'; this.tt = .3; G.emote(this, 'em_done'); }
    } else if (this.st === 'back') {
      vx = Math.cos(this.a) * sp * 1.4; vy = Math.sin(this.a) * sp * 1.4; this.a = Math.atan2(this.hy - this.y, this.hx - this.x); this.hp = Math.min(this.hpMax, this.hp + this.hpMax * .3 * dt); if (home < 14 || this.tt <= 0) { this.st = 'idle'; this.angry = false; this.tt = 1; }
    } else if (this.st === 'chase') {
      if (P.dead || D > 200 || home > 230) { this.st = 'back'; this.tt = 5; this.angry = false; }
      else {
        let a = toP, k = 1;
        if (ai === 'shoot' || ai === 'mage') { if (D < 62) a += Math.PI; else if (D < 105) { a += Math.PI / 2 * (this.hx > this.x ? 1 : -1); k = .5; } if (D < 135 && this.cd <= 0) this.wind(ai === 'mage' ? .7 : .5); }
        else if (ai === 'bomb') { k = 1.15; if (D < 24) { this.wind(.75); Sound.sfx('alert', .3, 1.5); } }
        else if (ai === 'burrow') { if (this.cd <= 0 && D < 150) { this.st = 'dig'; this.tt = 2.6; this.hid = true; G.fx('dust', this.x, this.y, { ground: true }); Sound.sfx('impact', .3, 1.3); return; } if (D < 40) a += Math.PI; k = .6; }
        else if (ai === 'charge') { if (D < 92 && this.cd <= 0) this.wind(.6); else if (this.cd > 0 && D < 50) { a += Math.PI * .6; k = .7; } }
        else if (ai === 'hop') { if (this.cd <= 0) this.wind(.28); k = 0; }
        else if (ai === 'fly') { a += Math.sin(this.t * 3) * 1.1; if (D < 60 && this.cd <= 0) this.wind(.35); }
        else if (D < 22 * this.s + 4 && this.cd <= 0) this.wind(.36); else if (D < 13) k = 0;
        vx = Math.cos(a) * sp * k; vy = Math.sin(a) * sp * k;
      }
    } else if (this.st === 'dig') {
      vx = Math.cos(toP) * sp * 2.1; vy = Math.sin(toP) * sp * 2.1; if (Math.random() < dt * 14) G.part('rock', this.x, this.y); if (D < 12 || this.tt <= 0) { this.wind(.5); G.zone({ x: this.x, y: this.y, r: 25, dur: .5, dmg: this.atk, fx: 'rockspike', s: .8, snd: 'impact', shake: 2 }); }
    } else if (this.st === 'wind') {
      if (ai !== 'charge' || this.tt > .15) this.a = toP;
      if (this.tt <= 0) {
        if (ai === 'bomb') { this.boom(); return; }
        if (ai === 'burrow') { this.hid = false; this.st = 'chase'; this.cd = rand(2, 3); this.stun = .5; }
        else if (ai === 'mage') { const el = this.d.el, n = this.elite ? 4 : 2, ice = el === 'ice'; Sound.sfx('magic', .4); for (let i = 0; i < n; i++) G.later(i * .28, () => { if (!this.dead) G.zone({ x: P.x + (i ? rand(-22, 22) : 0), y: P.y + (i ? rand(-18, 18) : 0), r: 21, dur: .8, dmg: this.atk * .9, fx: this.d.fx, s: this.d.fx === 'explosion' ? 1.2 : 1.4, snd: ice ? 'magic' : 'boom', slow: ice, col: ELEM[el][0] }); }); this.st = 'chase'; this.cd = rand(2.4, 3.2); }
        else if (ai === 'shoot') { const n = (this.d.n || 1) + (this.elite ? 2 : 0); for (let i = 0; i < n; i++) G.shot({ kind: this.d.shot, x: this.x, y: this.y - 5, a: this.a + (i - (n - 1) / 2) * .3, sp: 112, life: 1.7, r: 5, dmg: this.atk * (n > 2 ? .8 : 1), slow: this.d.shot === 'icespike' }); Sound.sfx(this.d.shot === 'fireball' ? 'fire' : 'launch', .35); this.st = 'chase'; this.cd = rand(1.7, 2.4); }
        else { this.st = 'strike'; this.tt = { melee: .2, charge: .55, hop: .42, fly: .4 }[ai]; this.v = { melee: 120, charge: 205, hop: 105, fly: 165 }[ai]; this.hitP = false; if (ai === 'charge') Sound.sfx('dash', .3); }
      }
    } else if (this.st === 'strike') {
      vx = Math.cos(this.a) * this.v; vy = Math.sin(this.a) * this.v; if (ai === 'hop') this.z = Math.sin((1 - this.tt / .42) * Math.PI) * 11;
      if (!this.hitP && D < 10 + this.r * .7) { this.hitP = true; G.hurt(this.atk, this); }
      if (this.tt <= 0) { this.z = 0; this.st = 'chase'; this.open = 1.3; this.cd = { melee: rand(.7, 1.1), charge: rand(1.3, 2), hop: rand(.5, 1), fly: rand(.8, 1.4) }[ai]; if (ai === 'hop' && this.elite) G.zone({ x: this.x, y: this.y, r: 24, dur: .01, dmg: this.atk * .8, fx: 'dust' }); }
    }
    for (const o of G.mobs) if (o !== this) { const dx = this.x - o.x, dy = this.y - o.y, d = Math.hypot(dx, dy) || 1; if (d < 13) { vx += dx / d * 30; vy += dy / d * 30; } }
    if (vx || vy) { const h = G.W.move(this, vx * dt, vy * dt, 5, 3); if (h && this.st === 'idle') this.tt = 0; if (h && this.st === 'strike' && ai === 'charge') { this.st = 'chase'; this.cd = 1.6; this.stun = .6; } this.dir = this.st === 'wind' ? dirOf(Math.cos(this.a), Math.sin(this.a)) : dirOf(vx, vy); }
    this.mv = !!(vx || vy);
  }
  wind(t) { this.st = 'wind'; this.tt = this.wt = t; }
  draw(g) {
    if (this.hid) { g.fillStyle = 'rgba(40,24,20,.55)'; g.beginPath(); g.ellipse(this.x, this.y, 8, 4, 0, 0, TAU); g.fill(); g.fillStyle = '#a07a5a'; for (let i = 0; i < 4; i++) g.fillRect(Math.round(this.x - 6 + i * 4), Math.round(this.y - 2 - Math.abs(Math.sin(this.t * 14 + i * 2)) * 4), 2, 2); return; }
    const im = (this.d.char ? 'char/' : 'mon/') + this.type, s = Math.round(16 * this.s), bomb = this.d.ai === 'bomb' && this.st === 'wind', f = this.mv || this.d.ai === 'fly' ? Math.floor(this.t * 7) % 4 : 0, row = this.d.char && this.st === 'strike' ? 4 : f, wob = this.st === 'wind' ? Math.round(Math.sin(this.t * 50)) : 0, y = this.y - this.z - (this.d.ai === 'fly' ? 7 + Math.sin(this.t * 5) * 2 : 0);
    shadow(g, this.x, this.y, this.s); if (this.affix) { const c = AFFIX[this.affix][1]; Vfx.glow(g, this.x, this.y - 9, 24 + Math.sin(this.t * 4) * 2, c, .5); g.globalAlpha = .55; drawStrip(g, 'fx/aura', 25, Math.floor(this.t * 10) % 5, this.x, this.y - 9, { s: 1.3 }); g.globalAlpha = 1; }
    if (bomb) Vfx.glow(g, this.x, y - 7, 14 + (1 - this.tt / this.wt) * 18, ELEM[this.d.el || 'fire'][0], .8);
    const pu = bomb ? 1 + (1 - this.tt / this.wt) * .4 : 1, sq = this.flash > 0 ? 1.14 : 1 + Math.sin(this.t * 6) * .025, w = s * pu * (this.flash > 0 ? .92 : 1), h = s * pu * sq, white = this.flash > 0 || (this.st === 'wind' && Math.floor(this.tt * 14) % 2);
    if (this.age < .5) g.globalAlpha = this.age * 2; g.drawImage(white ? whiteOf(im) : IMG[im], this.dir * 16, row * 16, 16, 16, Math.round(this.x - w / 2 + wob), Math.round(y - h + 3), Math.round(w), Math.round(h));
    if (this.frozen || this.slow > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = this.frozen ? .6 : .3; g.drawImage(Vfx.dot('#4ab8ff'), this.x - s * .75, y - s * 1.1, s * 1.5, s * 1.5); g.globalCompositeOperation = 'source-over'; if (this.frozen) { g.globalAlpha = .8; drawStrip(g, 'fx/iceb', 32, 5, this.x, y - 5, { s: .7 * this.s }); } } g.globalAlpha = 1;
    if (this.burn > 0 && Math.floor(this.t * 8) % 2 === 0) drawStrip(g, 'fx/pfx_burning', FX['pfx_burning'][0], Math.floor(this.t * 10) % FX['pfx_burning'][1], this.x, y - s * 1.2, { s: .75 * this.s, a: .85 });
    if (this.d.shell && this.open <= 0 && this.st !== 'strike' && this.st !== 'idle') { g.globalAlpha = .5 + Math.sin(this.t * 6) * .2; g.strokeStyle = '#d8ecff'; g.lineWidth = 1; g.beginPath(); g.arc(this.x, y - 5, s * .62, 0, TAU); g.stroke(); g.globalAlpha = 1; }
    if (this.stun > 0 && !this.frozen) drawStrip(g, 'fx/p_spark', 10, Math.floor(this.t * 9) % 7, this.x + Math.cos(this.t * 7) * 6, y - s + Math.sin(this.t * 7) * 2);
    if (this.hp < this.hpMax) { const w = this.elite ? 22 : 14, X = Math.round(this.x - w / 2), Y = Math.round(y - s - 1); this.hpv = Math.max(this.hp, (this.hpv ?? this.hpMax) - this.hpMax * .012); g.fillStyle = '#0b1a1f'; g.fillRect(X - 1, Y - 1, w + 2, 4); g.fillStyle = '#fff2c0'; g.fillRect(X, Y, Math.ceil(w * this.hpv / this.hpMax), 2); g.fillStyle = this.elite ? AFFIX[this.affix][1] : '#e8564a'; g.fillRect(X, Y, Math.ceil(w * this.hp / this.hpMax), 2); }
  }
}

class Shot {
  constructor(o) { Object.assign(this, { t: 0, r: 5, life: 1.5, hits: new Set() }, o); }
  color() { return this.good && this.el ? ELEM[this.el][0] : SHOTCOL[this.kind] || '#8fb8d8'; }
  update(dt) {
    this.t += dt; if (this.life <= 0) return; if (this.trail) { this.trail.unshift([this.x, this.y]); if (this.trail.length > 64) this.trail.pop(); if (this.rehit && (this.rt = (this.rt || 0) + dt) > this.rehit) { this.rt = 0; this.hits.clear(); } }
    if (this.orbit > 0) { this.orbit -= dt; const a = this.a + this.t * 5, R = Math.min(26, this.t * 90); this.x = G.P.x + Math.cos(a) * R; this.y = G.P.y - 10 + Math.sin(a) * R * .75; if (this.orbit <= 0) { const T = this.near(); this.a = T ? Math.atan2(T.y - 6 - this.y, T.x - this.x) : a; Sound.sfx('launch', .35, 1.2); } return; }
    this.life -= dt;
    if (this.home) { const T = this.good ? this.near() : G.P; if (T) { const d = angDiff(Math.atan2(T.y - 6 - this.y, T.x - this.x), this.a), m = (this.turn || 7) * dt; this.a += clamp(d, -m, m); } }
    if (this.acc) this.sp += this.acc * dt; if (this.spin) this.a += this.spin * dt;
    this.x += Math.cos(this.a) * this.sp * dt; this.y += Math.sin(this.a) * this.sp * dt; if (this.good && this.kind !== 'sword' && this.kind !== 'wave' && this.kind !== 'dragon' && Math.random() < dt * 36) Vfx.burst(this.x, this.y, this.color(), 1, 7);
    if (this.good) { for (const m of G.foes()) { if (this.hits.has(m)) continue; if (Math.hypot(m.x - this.x, m.y - (m.cy || 5) - this.y) < this.r + (m.r || 7)) { this.hits.add(m); G.hit(m, this.mul, { kb: this.kind === 'dragon' ? 20 : 80, ang: this.a, el: this.el || (this.kind === 'dragon' ? 'water' : undefined), burn: this.burn, slowHit: this.slowHit }); if (!this.pierce) this.life = 0; } } if (this.kind === 'wave') for (const p of G.W.pots) if (!p.broken && Math.hypot(p.x - this.x, p.y - this.y) < 16) G.breakPot(p); }
    else if (Math.hypot(G.P.x - this.x, G.P.y - 5 - this.y) < this.r + 4) { if (G.hurt(this.dmg, this)) { this.life = 0; if (this.slow) G.P.slow = 1.6; Vfx.burst(this.x, this.y, this.color(), 7, 14); } }
    if (!this.ghost && this.t > .12 && !G.W.def.sky && G.W.blocked(this.x, this.y + 4)) { if (this.kind !== 'sword') { this.life = 0; if (this.kind !== 'wave') Vfx.burst(this.x, this.y, this.color(), 5, 9); G.part('rock', this.x, this.y); } }
  }
  near() { let b = null, bd = 230; for (const m of G.foes()) { const d = dist(m, this); if (d < bd) { bd = d; b = m; } } return b; }
  draw(g) {
    const col = this.color();
    if (this.kind === 'wave') {
      const [c1, c2] = ELEM[this.el] || ELEM.none, s = (this.s || 1) * 1.25, al = Math.min(1, this.life * 5); g.save(); g.translate(this.x, this.y); g.rotate(this.a); g.globalCompositeOperation = 'lighter';
      for (let q = 3; q >= 0; q--) { g.globalAlpha = al * (q ? .22 : 1); const x = -q * 8, R = 17 * s; g.fillStyle = q ? c1 : c1; g.beginPath(); g.moveTo(x - 8, -R); g.quadraticCurveTo(x + 17 * s, 0, x - 8, R); g.quadraticCurveTo(x + 5 * s, 0, x - 8, -R); g.fill(); if (!q) { g.fillStyle = c2; g.beginPath(); g.moveTo(x - 5, -R * .8); g.quadraticCurveTo(x + 16 * s, 0, x - 5, R * .8); g.quadraticCurveTo(x + 9 * s, 0, x - 5, -R * .8); g.fill(); } } g.restore(); return;
    }
    if (this.kind === 'sword') { const k = 'item/hand_' + ITEMS[G.S.eq.weapon].hand, w = IMG[k], a = this.orbit > 0 ? this.a + this.t * 5 : this.a; g.save(); g.translate(Math.round(this.x), Math.round(this.y)); g.rotate(a - Math.PI / 2); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .55; g.fillStyle = col; g.beginPath(); g.moveTo(-3, 4); g.lineTo(0, this.orbit > 0 ? -12 : -30); g.lineTo(3, 4); g.fill(); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.drawImage(w, -w.width / 2 | 0, -6); g.restore(); return; }
    if (this.kind === 'dragon') {      // linh long Thanh Long Ngâm
      const T = this.trail, al = Math.min(1, this.life * 2, this.t * 5); for (let i = 6; i >= 1; i--) { const p = T[Math.min(T.length - 1, i * 6)]; if (!p) continue; Vfx.glow(g, p[0], p[1], 13 - i, '#3ac8ff', al * (.55 - i * .06)); } Vfx.glow(g, this.x, this.y, 30, '#7fe8ff', al * .75); const im = IMG['fx/px_dragon'], fr = Math.floor(this.t * 14) % 8; g.save(); g.translate(Math.round(this.x), Math.round(this.y)); g.rotate(this.a); g.globalAlpha = al; g.drawImage(im, fr * 160, 0, 160, 64, -118, -32, 160, 64); g.restore(); return;
    }
    const [fw, n] = SHOT[this.kind]; g.globalAlpha = .3; g.fillStyle = '#0b1a1f'; g.fillRect(Math.round(this.x - 3), Math.round(this.y + 7), 6, 2); g.globalAlpha = 1;
    g.globalCompositeOperation = 'lighter'; for (let i = 1; i < 5; i++) { g.globalAlpha = .34 - i * .06; const q = i * 5, r = (this.r + 3) * (1 - i * .14); g.drawImage(Vfx.dot(col), this.x - Math.cos(this.a) * q - r, this.y - Math.sin(this.a) * q - r, r * 2, r * 2); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    drawStrip(g, 'fx/' + this.kind, fw, Math.floor(this.t * 12) % n, this.x, this.y, { rot: ['icespike', 'plantspike', 'fireball'].includes(this.kind) ? this.a : this.kind === 'shuriken' ? this.t * 14 : .001, s: this.s || 1 });
  }
}
