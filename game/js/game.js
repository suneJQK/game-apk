// ===== Trạng thái, luật chơi, vòng lặp và dựng hình =====
'use strict';
const SAVE_KEY = 'bat-hoang-luc-1', SET_KEY = 'bat-hoang-luc-set';
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } }, del(k) { try { localStorage.removeItem(k); } catch (_) { } } };

const STOCK = {   // chăn nuôi: need = số ngày cho ăn để trưởng thành và có sản phẩm
  chicken: { name: 'Gà', prod: 'egg', n: [2, 3], need: 2 },
  cow: { name: 'Bò sữa', prod: 'milk', n: [1, 2], need: 3 },
  sheep: { name: 'Cừu', prod: 'wool', n: [1, 2], need: 3 },
  pig: { name: 'Heo', prod: 'pork', n: [1, 2], need: 3 },
};
const G = {
  mode: 'title', S: null, st: null, W: null, P: null, mobs: [], boss: null, shots: [], fxs: [], parts: [], drops: [], zones: [], texts: [], npcs: [], pets: [], timers: [], dead: [], emotes: [], weather: [],
  time: 0, stop: 0, shk: 0, flash: 0, mouseAim: 0, mouseAng: 0, near: null, fade: 0, busy: false, portals: [], beams: [], combo: 0, comboT: 0,
  get portal() { return this.portals[0] || null; },
  free() { return this.S.main >= STEP.free; }, reached(id) { return !id || this.S.main >= STEP[id]; },
  look() { const o = this.S.eq.outfit; return 'char/' + this.S.hero + (o && IMG['char/' + this.S.hero + '_' + ITEMS[o].look] ? '_' + ITEMS[o].look : ''); },
  faceKey() { return this.look().slice(5); },
  low() { const g = UI.set.gfx || 'auto'; return g === 'low' || (g === 'auto' && this.slowGpu); },
  playing() { return this.mode === 'play' && !UI.open && !this.busy; },
  foes() { return this.boss && this.boss.awake && this.boss.alpha > .2 && !this.boss.dead ? [...this.mobs.filter(m => !m.hid), this.boss] : this.mobs.filter(m => !m.hid); },
  inFight() { return !!(this.boss && this.boss.awake) || this.mobs.some(m => m.st !== 'idle' && m.st !== 'back'); },

  // ----- Trạng thái nhân vật -----
  maxState(hero) {   // tài khoản max cấp đầy đủ tài nguyên (nút ở màn hình tiêu đề)
    const S = this.newState(hero);
    S.lvl = MAX_LEVEL; S.exp = 0; S.sp = 300;
    const kit = HERO_KIT[hero] || [];
    for (const k of kit) S.skills[k] = SKILL_MAX;
    S.slots = kit.filter(k => !SKILLS[k].passive).slice(0, SLOTS);
    while (S.slots.length < SLOTS) S.slots.push(null);
    S.pot = { luc: POT_MAX, the: POT_MAX, than: POT_MAX, linh: POT_MAX, van: POT_MAX }; S.potPts = 0;
    S.coin = 50000000; S.fury = 100; S.btDan = 10; S.btFail = 0;
    for (const id in ITEMS) { const it = ITEMS[id]; if (it.type === 'key') continue; S.inv[id] = ['weapon', 'armor', 'gem', 'outfit', 'back'].includes(it.type) ? 1 : 99; }
    S.inv.ore = 999; S.inv.herb = 999; S.inv.core = 999; S.inv.silk = 999;
    const bestOf = (type, f) => { let b = null, bv = -1; for (const id in ITEMS) { const it = ITEMS[id]; if (it.type !== type || (it.only && it.only !== hero)) continue; const v = f(it); if (v > bv) { bv = v; b = id; } } return b; };
    S.eq.weapon = bestOf('weapon', it => it.atk || 0);
    S.eq.armor = bestOf('armor', it => (it.def || 0) * 2 + (it.hp || 0) * .1);
    S.eq.gem = bestOf('gem', it => (it.atk || 0) * 2 + (it.def || 0) + (it.hp || 0) * .1);
    S.eq.outfit = Object.keys(ITEMS).find(id => ITEMS[id].type === 'outfit' && ITEMS[id].look === 'royal') || Object.keys(ITEMS).find(id => ITEMS[id].type === 'outfit');
    S.eq.back = Object.keys(ITEMS).find(id => ITEMS[id].type === 'back') || null;
    S.enh[S.eq.weapon] = ENHANCE_MAX; if (S.eq.armor) S.enh[S.eq.armor] = ENHANCE_MAX;
    S.shrines = {}; S.been = {};
    for (const r of REGIONS) { S.shrines[r] = 1; S.been[r] = 1; }
    S.main = Math.max(...Object.values(STEP)); S.mainN = 0;
    for (const m in MAPS) { const d = MAPS[m]; if (d.boss) S.bosses[d.boss[0]] = 1; S.clear[m] = 99; }
    S.tower = 80;
    S.flags.intro = 1; S.flags.end = 1;
    S.day = 30; S.clock = 480; S.wx = 'sunny';
    S.beasts = Object.keys(MOBS).map(k => ({ kind: k, lvl: 120, exp: 0, elite: Object.values(BEAST_EVO).some(e => e.to === k) ? 1 : 0, affix: null }));
    S.beastActive = 0; S.farmLvl = 3; S.greenhouse = 1;
    const sp = getWorld('village').farmSpots;
    sp.slice(0, 3).forEach((p, i) => S.farm[p.key] = { s: 'planted', c: ['wheat', 'carrot', 'pumpkin'][i], g: 99, wet: 1 });
    sp.slice(3, 6).forEach(p => S.farm[p.key] = { s: 'tilled' });
    S.hp = 99999; S.mp = 99999;
    return S;
  },
  newState(hero) { const h = HEROES.find(q => q.id === hero); const w0 = hero === 'Hunter' ? 'w_bow1' : hero === 'NinjaDark' ? 'w_dao1' : 'w_stick'; return { v: 3, hero, lvl: 1, exp: 0, sp: 0, pot: {}, potPts: 0, coin: 30, hp: h.hp, mp: h.mp, inv: { [w0]: 1, hp: 3, mp: 1, seed_wheat: 3, seed_carrot: 2, beast_orb: 2, sprinkler: 1, sapling_peach: 1 }, eq: { weapon: w0, armor: null, gem: null, outfit: null, back: null }, enh: {}, skills: {}, slots: Array(SLOTS).fill(null), fury: 0, tower: 0, seen: {}, main: 0, mainN: 0, side: {}, flags: {}, clear: {}, chests: {}, bosses: {}, shrines: { village: 1 }, map: 'village', at: 'start', time: 0, kills: 0, deaths: 0, farm: {}, day: 1, clock: 480, wx: 'sunny', wxT: 0, beasts: [], beastActive: -1, spec: null, stock: {}, farmLvl: 0, greenhouse: 0, trees: {}, btFail: 0, btDan: 0 }; },
  // Lưu của bản 1: đổi mốc cốt truyện sang thứ tự mới, thêm các trường còn thiếu
  migrate(S) {
    if (!S || !MAPS[S.map]) return null; if (S.v === 1) { const old = ['start', 'scout', 'bamboo', 'ret1', 'spirit', 'ret2', 'samurai', 'ret3', 'tengu', 'cyclop', 'end', 'free']; S.main = STEP[old[S.main]] ?? 0; if (S.map === 'sky') { S.map = 'ruins'; } S.v = 2; }
    if (S.v === 2) { if (S.main >= 15) S.main += 4; S.v = 3; }
    if (S.v !== 3) return null; const d = this.newState(S.hero); for (const k in d) if (S[k] === undefined) S[k] = d[k]; S.eq = { ...d.eq, ...S.eq }; if (!Object.values(S.pot || {}).some(v => v > 0) && !(S.potPts > 0)) S.potPts = (S.lvl - 1) * POT_PER_LEVEL + realmIdx(S.lvl) * POT_REALM_BONUS; const kit = HERO_KIT[S.hero] || []; for (const k in S.skills) if (!kit.includes(k)) { S.sp = (S.sp || 0) + S.skills[k]; delete S.skills[k]; } for (const k of kit) if (!SKILLS[k].passive && !SKILLS[k].book && S.lvl >= SKILLS[k].lvl && !S.skills[k]) S.skills[k] = 1; S.slots = (S.slots || []).map((k, i, arr) => k && kit.includes(k) && S.skills[k] && arr.indexOf(k) === i ? k : null); while (S.slots.length < SLOTS) S.slots.push(null); { const ownedA = kit.filter(k => !SKILLS[k].passive && S.skills[k]); for (let i = 0; i < SLOTS; i++) if (!S.slots[i]) { const q2 = ownedA.find(q => !S.slots.includes(q)); if (q2) S.slots[i] = q2; } } return S;
  },
  learn(k) { const S = this.S; if (!(HERO_KIT[S.hero] || []).includes(k)) { this.gainExp(250); return; } if (S.skills[k]) return; S.skills[k] = 1; const i = S.slots.indexOf(null); if (i >= 0) S.slots[i] = k; },
  calc() {
    const S = this.S, h = HEROES.find(q => q.id === S.hero), w = ITEMS[S.eq.weapon], a = S.eq.armor ? ITEMS[S.eq.armor] : {}, g = S.eq.gem ? ITEMS[S.eq.gem] : {}, e = S.enh[S.eq.weapon] || 0, ea = S.enh[S.eq.armor] || 0, up = 1 + (S.skills.blade || 0) * .06 + (S.skills.cuong || 0) * .05 + (S.skills.yeu || 0) * .06, sw = S.skills.swift || 0, X = [S.eq.outfit, S.eq.back].filter(Boolean).map(i => ITEMS[i]), sum = k => X.reduce((n, i) => n + (i[k] || 0), 0);
    const pot = S.pot || {}, kim = S.skills.kim || 0, linh = S.skills.linh || 0;
    this.st = { hp: Math.round((h.hp + (S.lvl - 1) * 14 + growth(S.lvl, 7, 1.7) + (a.hp || 0) + (g.hp || 0) + (pot.the || 0) * 16) * (1 + (S.skills.body || 0) * .07 + sum('hpp'))), mp: Math.round(h.mp + (S.lvl - 1) * 4 + growth(S.lvl, 2.2, 1.7) + (a.mp || 0) + (g.mp || 0) + (pot.linh || 0) * 10 + sum('mp')), atk: (h.atk + (S.lvl - 1) * 2.2 + growth(S.lvl, .4, 1.55) + (pot.luc || 0) * 2 + this.wAtk(S.eq.weapon) + (g.atk || 0) + (a.atk || 0)) * (up + sum('atkp')), def: Math.round(((h.def || 0) + (a.def || 0) * (1 + .12 * ea) + (g.def || 0) + S.lvl * .5 + (pot.the || 0) * .5) * (1 + kim * .07)), crit: h.crit + (g.crit || 0) + (w.crit || 0) + (a.crit || 0) + sum('crit') + sw * .01 + (S.skills.yeu || 0) * .01 + (S.skills.cuong || 0) * .01 + (pot.than || 0) * .002 + (pot.van || 0) * .002, spd: Math.min(215, (h.spd + sum('spd') + (pot.than || 0)) * (1 + sw * .02 + (S.skills.mi || 0) * .02)), regen: (g.regen || 0) + sum('regen') + (pot.linh || 0) * .04 + linh * .3 + (S.skills.mi || 0) * .4, leech: sum('leech') + (w.leech || 0) + (a.leech || 0) + (g.leech || 0), skillp: linh * .1 + (S.skills.huyen || 0) * .1 + (pot.linh || 0) * .01 + (w.skillp || 0) + (a.skillp || 0) + (g.skillp || 0), critdmg: 1.8 + (w.critdmg || 0) + (a.critdmg || 0) + (g.critdmg || 0) + sum('critdmg'), cdred: Math.min(.35, (w.cdred || 0) + (a.cdred || 0) + (g.cdred || 0)), chain: (w.chain || 0) + (a.chain || 0) + (g.chain || 0), burnc: (w.burnc || 0) + (a.burnc || 0) + (g.burnc || 0), freezec: (w.freezec || 0) + (a.freezec || 0) + (g.freezec || 0), def2atk: (w.def2atk || 0) + (a.def2atk || 0) + (g.def2atk || 0) };
    this.st.setStar = (w.set === 'star' && a.set === 'star') ? 1 : 0;
    if (w.set && w.set === a.set && SETS[w.set]) { const sb = SETS[w.set]; this.st['set_' + w.set] = 1; if (sb.atk) this.st.atk = Math.round(this.st.atk * sb.atk); if (sb.hp) this.st.hp = Math.round(this.st.hp * sb.hp); if (sb.mp) this.st.mp = Math.round(this.st.mp * sb.mp); if (sb.leech) this.st.leech += sb.leech; if (sb.skillp) this.st.skillp += sb.skillp; if (sb.critdmg) this.st.critdmg += sb.critdmg; if (sb.crit) this.st.crit += sb.crit; }
    const spc = S.spec ? (SPECS[S.hero] || []).find(q => q.id === S.spec) : null;
    if (spc && S.lvl >= 20) { this.st.spec = S.spec; if (spc.atkp) this.st.atk = Math.round(this.st.atk * (1 + spc.atkp)); if (spc.hpp) this.st.hp = Math.round(this.st.hp * (1 + spc.hpp)); if (spc.defp) this.st.def = Math.round(this.st.def * (1 + spc.defp)); if (spc.crit) this.st.crit += spc.crit; if (spc.critdmg) this.st.critdmg += spc.critdmg; if (spc.skillp) this.st.skillp += spc.skillp; if (spc.leech) this.st.leech += spc.leech; if (spc.cdred) this.st.cdred = Math.min(.35, this.st.cdred + spc.cdred); if (spc.def2atk) this.st.def2atk += spc.def2atk; if (spc.spd) this.st.spd = Math.round(this.st.spd * (1 + spc.spd)); }
    if (this.st.def2atk) this.st.atk = Math.round(this.st.atk + this.st.def * this.st.def2atk);
    S.hp = Math.min(S.hp, this.st.hp); S.mp = Math.min(S.mp, this.st.mp);
  },
  wAtk(id) { return ITEMS[id].atk * (1 + .12 * (this.S.enh[id] || 0)); },
  save() { const S = this.S; if (!S) return; S.saved = Date.now(); if (!store.set(SAVE_KEY, S) && !this.warned) { this.warned = 1; UI.toast('Thiết bị không cho phép lưu game'); } },
  give(id, n = 1, quiet) {
    const S = this.S; if (id === 'coin') { S.coin += n; if (!quiet) UI.toast(`+${n} linh thạch`, 'item/coin'); Sound.sfx('gold', .6); return; }
    S.inv[id] = (S.inv[id] || 0) + n; const it = ITEMS[id]; if (!quiet) UI.toast(`${it.name}${n > 1 ? ' ×' + n : ''}`, ['outfit', 'back'].includes(it.type) ? null : 'item/' + (it.icon || id));
    if (['outfit', 'back'].includes(it.type) && !S.eq[it.type]) { S.eq[it.type] = id; this.calc(); }
    if (S.lvl < (it.req || 0)) { if (!quiet) UI.toast(it.name + ' cần cấp ' + it.req); } else if (it.only && it.only !== S.hero) { if (!quiet) UI.toast(it.name + ' chỉ dành cho ' + HEROES.find(q => q.id === it.only).name); } else if (['weapon', 'armor', 'gem'].includes(it.type)) { const cur = S.eq[it.type], v = i => i ? (ITEMS[i].atk || 0) + (ITEMS[i].def || 0) : -1; if (it.type === 'gem' ? !cur : v(id) > v(cur) && !(S.enh[cur] >= 4)) { S.eq[it.type] = id; this.calc(); if (!quiet) UI.toast('Đã trang bị ' + it.name); } }
    if (it.type === 'mat' || it.type === 'key') this.checkSide();
  },
  take(id, n = 1) { const S = this.S; if ((S.inv[id] || 0) < n) return false; S.inv[id] -= n; if (!S.inv[id]) delete S.inv[id]; return true; },
  use(id) {
    const S = this.S, it = ITEMS[id]; if (!S.inv[id]) return false;
    if (it.bt) { this.take(id); S.btDan = (S.btDan || 0) + 1; UI.toast('Độ Kiếp Đan dự trữ: ' + S.btDan + ' viên (đột phá sẽ tự dùng, +20% tỉ lệ)', 'item/exp'); Sound.sfx('magic'); return true; }
    if (it.heal) { if (S.hp >= this.st.hp) { UI.toast('Sinh lực đang đầy'); return false; } this.take(id); const v = Math.round(this.st.hp * it.heal); S.hp = Math.min(this.st.hp, S.hp + v); Sound.sfx('heal'); this.text(this.P.x, this.P.y - 20, '+' + v, '#8ff0a0'); this.fx('spark', this.P.x, this.P.y - 8, { follow: this.P }); }
    if (it.mana) { if (S.mp >= this.st.mp) { UI.toast('Linh lực đang đầy'); return false; } this.take(id); const v = Math.round(this.st.mp * it.mana); S.mp = Math.min(this.st.mp, S.mp + v); Sound.sfx('magic'); this.text(this.P.x, this.P.y - 20, '+' + v, '#8fd8ff'); this.fx('spark', this.P.x, this.P.y - 8, { follow: this.P }); }
    if (it.teach) { if (S.skills[it.teach]) { UI.toast('Đã lĩnh ngộ ' + SKILLS[it.teach].name + ' rồi'); return false; } this.take(id); this.learn(it.teach); UI.toast('Lĩnh ngộ tuyệt học: ' + SKILLS[it.teach].name, 'ui/' + SKILLS[it.teach].icon); Sound.sfx('power', .9); Vfx.ring(this.P.x, this.P.y, 40, '#ffd36a', { w: 6 }); return true; }
    if (it.exp) { if (S.lvl >= MAX_LEVEL) { UI.toast('Đã đạt cảnh giới tối cao'); return false; } if (atCap(S.lvl)) { UI.toast('Đang ở đỉnh ' + realmOf(S.lvl) + ' — phải ĐỘT PHÁ mới lên cấp được'); return false; } this.take(id); this.gainExp(Math.round(expNeed(S.lvl) * it.exp)); }
    return true;
  },
  quickUse(k) { const now = this.time; if (now < (this.potT || 0)) { UI.toast('Đan dược chưa hồi'); return; } const S = this.S, id = k === 'hp' ? (S.inv.hp3 && (S.hp < this.st.hp * .3 || !S.inv.hp2 && !S.inv.hp) ? 'hp3' : S.inv.hp2 && (S.hp < this.st.hp * .35 || !S.inv.hp) ? 'hp2' : 'hp') : (S.inv.mp3 && (S.mp < this.st.mp * .3 || !S.inv.mp) ? 'mp3' : 'mp'); if (!S.inv[id]) { UI.toast(`Hết ${ITEMS[id].name}`); Sound.sfx('cancel', .5); return; } if (this.use(id)) this.potT = now + 5; },
  gainExp(n) {
    const S = this.S; n = Math.round(n * (1 + ((S.pot || {}).van || 0) * .01)); if (S.lvl >= MAX_LEVEL) return; S.exp += n; let up = false; const r0 = realmOf(S.lvl), ri0 = realmIdx(S.lvl);
    while (S.lvl < MAX_LEVEL && S.exp >= expNeed(S.lvl)) { if (atCap(S.lvl)) { S.exp = expNeed(S.lvl); if (!this._capWarn || this.time - this._capWarn > 8) { this._capWarn = this.time; UI.toast('Đã viên mãn ' + realmOf(S.lvl) + ' — vào tab Nhân vật để ĐỘT PHÁ cảnh giới', 'ui/s_spirit'); Sound.sfx('alert', .6); } break; } S.exp -= expNeed(S.lvl); S.lvl++; S.sp++; S.potPts = (S.potPts || 0) + POT_PER_LEVEL; up = true; for (const k of (HERO_KIT[S.hero] || [])) if (!SKILLS[k].passive && !SKILLS[k].book && S.lvl >= SKILLS[k].lvl && !S.skills[k]) { this.learn(k); this.later(1, () => UI.toast('Lĩnh ngộ ' + SKILLS[k].name, 'ui/' + SKILLS[k].icon)); } }
    if (up) { const rd = realmIdx(S.lvl) - ri0; if (rd > 0) { S.potPts = (S.potPts || 0) + rd * POT_REALM_BONUS; S.sp += rd; this.later(1.2, () => UI.toast(`Đột phá: +${rd * POT_REALM_BONUS} điểm tiềm năng, +${rd} điểm ngộ đạo`, 'ui/s_spirit')); } this.calc(); S.hp = this.st.hp; S.mp = this.st.mp; const r = realmOf(S.lvl); UI.banner(r !== r0 ? `Đột phá: ${r}` : `Lên cấp ${S.lvl}`, r !== r0 ? 'Cảnh giới mới đã mở' : ''); if (S.lvl === ULT_LVL) this.later(2.2, () => UI.banner('Lĩnh ngộ tuyệt kỹ', ULTS[S.hero].name)); Sound.sfx('levelup', .8); for (let i = 0; i < 3; i++) Vfx.ring(this.P.x, this.P.y, 50 + i * 26, '#ffd36a', { delay: i * .1, w: 8 }); Vfx.add(.9, (g, k) => { g.globalCompositeOperation = 'lighter'; const w = 26 * (1 - k), P = G.P, q = g.createLinearGradient(P.x - w, 0, P.x + w, 0); q.addColorStop(0, 'rgba(255,210,110,0)'); q.addColorStop(.5, `rgba(255,240,190,${.75 * (1 - k)})`); q.addColorStop(1, 'rgba(255,210,110,0)'); g.fillStyle = q; g.fillRect(P.x - w, P.y - 220, w * 2, 220); }); this.fx('pillar', this.P.x, this.P.y - 18, { s: 1.6, follow: this.P }); this.fx('aura', this.P.x, this.P.y - 8, { s: 1.6, follow: this.P }); this.save(); }
  },

  // ----- ĐỘT PHÁ: qua đỉnh cảnh giới bằng thiên kiếp (tỉ lệ) hoặc Tâm Ma chiến -----
  btTry() {
    const S = this.S; if (!atCap(S.lvl) || this.trial) return false;
    if (S.exp < expNeed(S.lvl)) { UI.toast('Tu vi chưa viên mãn (' + fmt(S.exp) + '/' + fmt(expNeed(S.lvl)) + '), đánh quái ở đỉnh cảnh giới đã'); Sound.sfx('cancel', .5); return false; }
    const ri = realmIdx(S.lvl), cost = BT_COST(ri);
    if (S.coin < cost) { UI.toast('Độ kiếp cần ' + fmt(cost) + ' linh thạch'); Sound.sfx('cancel', .5); return false; }
    const ch = btChance(S); S.coin -= cost; if (S.btDan > 0) { S.btDan--; UI.toast('Đã dùng 1 Độ Kiếp Đan (+20% tỉ lệ)'); }
    if (Math.random() < ch) { this.btSuccess(); return true; }
    S.btFail = (S.btFail || 0) + 1; this.shake(10); Sound.sfx('boom'); S.hp = 1; S.mp = 0;
    UI.banner('Độ kiếp thất bại', 'Trọng thương! Tỉ lệ lần sau +8%'); this.text(this.P.x, this.P.y - 24, 'Thất bại...', '#ff8a7a', 1.4); this.save(); return false;
  },
  btSuccess() {
    const S = this.S, r0 = realmOf(S.lvl); S.lvl++; S.exp = 0; S.btFail = 0;
    S.sp += 2; S.potPts = (S.potPts || 0) + POT_PER_LEVEL + POT_REALM_BONUS;
    for (const k of (HERO_KIT[S.hero] || [])) if (!SKILLS[k].passive && !SKILLS[k].book && S.lvl >= SKILLS[k].lvl && !S.skills[k]) { this.learn(k); this.later(1, () => UI.toast('Lĩnh ngộ ' + SKILLS[k].name, 'ui/' + SKILLS[k].icon)); }
    this.calc(); S.hp = this.st.hp; S.mp = this.st.mp;
    UI.banner('ĐỘT PHÁ: ' + realmOf(S.lvl), r0 + ' → ' + realmStage(S.lvl) + ' · +1 điểm ngộ đạo, +' + (POT_PER_LEVEL + POT_REALM_BONUS) + ' điểm tiềm năng');
    Sound.sfx('levelup', 1); Sound.sfx('power', .8); this.shake(6); this.flash = .18;
    for (let i = 0; i < 4; i++) Vfx.ring(this.P.x, this.P.y, 60 + i * 34, '#ffd36a', { delay: i * .12, w: 9 });
    this.fx('pillar', this.P.x, this.P.y - 18, { s: 2.2, follow: this.P }); this.fx('aura', this.P.x, this.P.y - 8, { s: 2, follow: this.P });
    this.fx('pfx_blessing', this.P.x, this.P.y - 10, { life: 1.0, s: 2, follow: this.P, delay: .1, }); this.fx('pfx_respawn-beam', this.P.x, this.P.y - 10, { life: 1.2, s: 1.8, follow: this.P, delay: .2, });
    Vfx.burst(this.P.x, this.P.y - 10, '#ffd36a', 16, 80); this.save(); UI.quest();
  },
  startTrial() {
    const S = this.S; if (this.trial || !atCap(S.lvl) || !this.P || this.P.dead || this.busy) return;
    if (S.exp < expNeed(S.lvl)) { UI.toast('Tu vi chưa viên mãn — hãy tích đủ tu vi ở đỉnh cảnh giới đã'); return; }
    const total = 8 + realmIdx(S.lvl) * 2;
    this.trial = { left: total, spawned: 0, total, t: .2, strike: 3.5 };
    UI.banner('TÂM MA KIẾP', 'Diệt ' + total + ' ma ảnh để đột phá! Chết là thất bại');
    Sound.sfx('alert'); G.shake(5); this.save();
  },
  trialStep(dt) {
    const T = this.trial; if (!T) return; const S = this.S, P = this.P;
    if (!P || P.dead || this.busy) { this.trial = null; return; }
    T.t -= dt; T.strike -= dt;
    if (T.strike <= 0) { T.strike = 4.5; const x = P.x + rand(-50, 50), y = P.y + rand(-30, 30); Vfx.lightning(P.x, P.y - 60, x, y, '#c9a8ff', .4, 4); this.zone({ x, y, r: 34, dur: .9, dmg: Math.round(20 + S.lvl * 5 + (S.lvl > 55 ? .14 * Math.pow(S.lvl - 55, 2) : 0)), fx: 'thunder', col: '#c9a8ff' }); Sound.sfx('boom2', .6); }
    if (T.t > 0) return; T.t = 1.4;
    const alive = this.mobs.filter(m => !m.dead).length;
    if (alive >= 5 || T.spawned >= T.total) return;
    const keys = Object.keys(MOBS), kind = pick(keys.slice(0, Math.max(8, keys.length - 18))), tx = Math.floor(P.x / TILE), ty = Math.floor(P.y / TILE);
    const m = new Mob(kind, S.lvl + 2, [tx - 6, ty - 6, 13, 13], T.spawned % 4 === 3);
    const a = rand(0, TAU), d = rand(80, 130); m.x = P.x + Math.cos(a) * d; m.y = P.y + Math.sin(a) * d * .8;
    if (this.W.hitBox(m.x, m.y)) { m.x = P.x + 70; m.y = P.y; } if (this.W.hitBox(m.x, m.y)) { m.x = P.x; m.y = P.y - 50; }
    m.hx = m.x; m.hy = m.y; m.angry = true; m.noRespawn = true; m.summoned = true; T.spawned++;
    this.fx('smoke', m.x, m.y - 6); this.mobs.push(m);
  },

  // ----- Nhiệm vụ -----
  advance() { const S = this.S; S.main++; S.mainN = 0; while (MAIN[S.main].boss && S.bosses[MAIN[S.main].boss]) S.main++; Sound.sfx('success', .7); UI.quest(); UI.toast('Nhiệm vụ mới: ' + MAIN[S.main].title); this.marks(); this.save(); },
  onKill(type) {
    const S = this.S, q = MAIN[S.main]; S.kills++; S.seen[type] = (S.seen[type] || 0) + 1; if (this.sealed) { const n = S.clear[S.map] = (S.clear[S.map] || 0) + 1; if (n >= this.W.def.seal) { this.sealed = false; for (const g of this.W.gates) this.fx('smoke', g[0] * TILE + 8, g[1] * TILE); this.W.setGate(false); this.shake(6); Sound.sfx('impact'); this.later(.6, () => { UI.banner('Kết giới đã vỡ', 'Đường tới yêu vương đã mở'); Sound.sfx('secret'); }); } UI.quest(); } if (q.kill === type) { S.mainN++; if (S.mainN >= q.n) this.advance(); else UI.quest(); }
    for (const k in SIDE) { const q2 = SIDE[k], s = S.side[k]; if (s && s.s === 1 && q2.kill === type) { s.n++; if (s.n >= q2.n) { s.s = 2; UI.toast('Hoàn thành: ' + q2.title); Sound.sfx('success', .6); this.marks(); } UI.quest(); } }
  },
  checkSide() { const S = this.S; for (const k in SIDE) { const q = SIDE[k], s = S.side[k]; if (s && s.s < 3 && q.item) { const n = Math.min(q.n, S.inv[q.item] || 0), d = n >= q.n ? 2 : 1; if (d === 2 && s.s === 1) { UI.toast('Đủ vật phẩm: ' + q.title); Sound.sfx('success', .6); } s.n = n; s.s = d; } } UI.quest(); this.marks(); },
  // Nhiệm vụ phụ hiện tại của một người: việc đầu tiên chưa xong và đã đủ điều kiện
  sideOf(id) { return Object.keys(SIDE).find(k => SIDE[k].npc === id && (this.S.side[k] || {}).s !== 3 && this.reached(SIDE[k].req)); },
  marks() { const S = this.S; for (const n of this.npcs) { n.mark = null; const q = MAIN[S.main]; if (q.npc === n.id) { n.mark = 'em_done'; continue; } const k = this.sideOf(n.id); if (!k || S.main < 1) continue; const s = S.side[k]; n.mark = !s || s.s === 2 ? 'em_done' : 'em_quest'; } },
  // Cổng dịch chuyển của bản đồ hiện tại
  portalDefs(map) { return (MAPS[map].portals || []).filter(p => !p.boss || this.S.bosses[p.boss]); },
  setPortals() { const m = this.S.map; this.portals = this.portalDefs(m).filter(p => !(p.boss === 'dragon' && this.boss)).map(p => ({ x: p.x * TILE + 8, y: p.y * TILE, to: p.to, at: p.at, name: MAPS[p.to].name })); },
  // Bước kế tiếp trên đường tới một bản đồ khác
  route(to) { const from = this.S.map, pv = { [from]: from }, q = [from]; while (q.length) { const m = q.shift(); if (m === to) break; for (const e of [...MAPS[m].exits.filter(e => this.reached(e.need)), ...this.portalDefs(m)]) if (!(e.to in pv)) { pv[e.to] = m; q.push(e.to); } } if (!(to in pv) || to === from) return null; let k = to; while (pv[k] !== from) k = pv[k]; return k; },

  // ----- Vào bản đồ -----
  enter(map, at) {
    const S = this.S, W = this.W = getWorld(map), d = W.def; S.map = map; S.at = at; (S.been = S.been || { ...S.shrines })[map] = 1; this.sealed = !!d.seal && !S.bosses[d.boss[0]] && (S.clear[map] || 0) < d.seal; W.setGate(this.sealed); this.mobs = []; this.shots = []; this.fxs = []; this.parts = []; this.drops = []; this.zones = []; this.texts = []; this.timers = []; this.dead = []; this.emotes = []; this.weather = []; this.near = null; this.portals = []; this.beams = []; Vfx.clear(); this.boss = null; Tower.leave(); S.seen = S.seen || {}; this.fighting = false; this.mouseAim = 0;
    let [x, y] = d.spawn[at] || Object.values(d.spawn)[0]; const P = this.P = new Player(x * TILE + 8, y * TILE + 10); if (W.hitBox(P.x, P.y, 4, 3)) { const f = W.nearFree(x, y); P.x = f[0] * TILE + 8; P.y = f[1] * TILE + 10; }
    const ex = d.exits.find(e => e.to === at); P.dir = !ex ? 0 : ex.w === 1 ? (ex.x ? 2 : 3) : (ex.y ? 1 : 0); P.ang = Math.atan2(DIRV[P.dir][1], DIRV[P.dir][0]);
    for (const p of W.pots) p.broken = false; for (const n of W.nodes) { n.gone = false; n.hp = 3; }
    for (const [t, l, r, c] of d.mobs || []) for (let i = 0; i < c; i++) this.mobs.push(new Mob(t, Math.min(205, l + (this.free() ? Math.max(6, Math.round((S.lvl - 28) * .85)) : 0)), d.rooms[r], i === 0 && c > 2 && Math.random() < .5));
    for (const m of this.mobs) if (dist(m, P) < 90) { const f = W.randIn(m.room); if (Math.hypot(f[0] - P.x, f[1] - P.y) > 90) { m.x = m.hx = f[0]; m.y = m.hy = f[1]; } }
    this.npcs = (d.npcs || []).map(n => ({ ...n, x: n.x * TILE + 8, y: n.y * TILE + 12, hx: n.x * TILE + 8, hy: n.y * TILE + 12, dir: 0, t: Math.random() * 9 })); this.pets = (d.animals || []).map(a => ({ kind: a[0], x: a[1] * TILE, y: a[2] * TILE, hx: a[1] * TILE, hy: a[2] * TILE, t: 0, a: 0, mv: 0 }));
    if (d.cat && S.side.cat && S.side.cat.s === 1) this.pets.push({ kind: 'cat', x: d.cat[0] * TILE, y: d.cat[1] * TILE, hx: d.cat[0] * TILE, hy: d.cat[1] * TILE, t: 0, a: 0, mv: 0, lost: true });
    if (map === 'village' && S.side.cat && S.side.cat.s === 3) this.pets.push({ kind: 'cat', x: 15 * TILE, y: 22 * TILE, hx: 15 * TILE, hy: 22 * TILE, t: 0, a: 0, mv: 0 });
    this.stock = (d.stock || []).map((e, i) => { const kind = e[2], key = map + ':stock' + i; S.stock = S.stock || {}; const st = S.stock[key] || (S.stock[key] = { kind, fd: 0, ft: 0, prod: 0, grow: 0 }); return { kind, idx: i, key, st, x: e[0] * TILE + 8, y: e[1] * TILE + 8, hx: e[0] * TILE + 8, hy: e[1] * TILE + 8, pen: e[3] ? [e[3][0] * TILE + 8, e[3][1] * TILE + 8, e[3][2] * TILE + 8, e[3][3] * TILE + 8] : null, t: Math.random() * 9, a: 0, mv: false, mt: 0 }; });
    this.wilds = [];
    if (d.mobs && !d.tower && map !== 'farm' && map !== 'village') { const kinds = {}; for (const e of d.mobs) kinds[e[0]] = e[1]; const KK = Object.keys(kinds); for (let wi = 0; wi < 3 && KK.length; wi++) { const kind = pick(KK); let w = null; for (let tr = 0; tr < 8 && !w; tr++) { const [wx, wy] = W.randIn(pick(d.rooms)); if (Math.hypot(wx - P.x, wy - P.y) > 190) w = { kind, lvl: kinds[kind], elite: Math.random() < .12 ? 1 : 0, x: wx, y: wy, hx: wx, hy: wy, t: Math.random() * 9, mt: 0, mv: false, a: 0, dir: 0, aff: 0, need: 3 }; } if (w) { w.need = w.elite ? 4 : 3; this.wilds.push(w); } } }
    this.spawnBeast();
    if (this.wilds.length && !S.flags.w_see) { S.flags.w_see = 1; UI.toast('Yêu thú hoang dã đang lảng vảng — cho chúng ăn nông sản, trứng hay sữa để thuần hóa'); }
    if (d.boss && !d.tower && (!S.bosses[d.boss[0]] || this.free())) this.boss = new Boss(d.boss[0]);
    this.setPortals(); this.farmPlots = (W.farmSpots || []).slice(0, PLOT_CAPS[S.farmLvl || 0] || 44); this.farmAt = {}; for (const p of this.farmPlots) this.farmAt[p.key] = p;
    if (d.tower) Tower.enter();
    this.marks(); Sound.play(d.music); UI.enter(d.name); UI.quest(); this.save();
  },
  async go(map, at) { if (this.busy) return; this.busy = true; Input.queue.length = 0; await this.fadeTo(1); this.enter(map, at); await this.fadeTo(0); this.busy = false; },
  fadeTo(v) { return new Promise(ok => { this.fadeWant = v; this.fadeCb = ok; }); },
  start(S, at) { this.S = S; this.calc(); this.mode = 'play'; this.time = 0; this.potT = 0; UI.play(); this.fade = 1; this.enter(S.map, at || 'shrine'); this.busy = true; this.fadeTo(0).then(() => { this.busy = false; if (!S.flags.intro) { S.flags.intro = 1; Story.intro(); } }); },

  // ----- Đánh, trúng đòn, rơi đồ -----
  hit(m, mul, o = {}) {
    if (m.dead) return; const st = this.st, S = this.S, P = this.P, cr = !o.dot && Math.random() < st.crit; let v = st.atk * mul * rand(.9, 1.1) * (cr ? (st.critdmg || 1.8) : 1), guard = false; if (o.ult) v *= 1 + realmIdx(S.lvl) * .12;
    if (!m.boss) { if (m.d.shell && m.open <= 0 && m.st !== 'strike' && m.st !== 'idle' && !m.frozen && !o.ult && !o.dot) { v *= .3; guard = true; } if (m.affix === 'stone') v *= .6; if (m.affix === 'thorn' && !o.dot && Math.random() < .3) this.later(.01, () => this.hurt(Math.max(1, Math.round(v * .05)), m)); }
    v = Math.max(1, Math.round(v)); m.hp -= v; m.flash = .1; m.angry = true; if (m.st === 'idle') m.st = 'chase'; const el = o.el || 'none', c = ELEM[el] || ELEM.none, hy = m.y - (m.boss ? 14 : 7);
    this.text(m.x + rand(-6, 6), m.y - (m.boss ? 34 : 16), v, guard ? '#a9bccb' : o.dot ? '#ffb26b' : cr ? '#ffd84d' : c[0], o.ult ? 1.3 : cr ? 1.45 : 1);
    if (!o.dot) {
      Sound.sfx(guard ? 'impact' : cr ? 'hit2' : 'hit', .6, rand(.9, 1.1)); Vfx.burst(m.x, hy, guard ? '#cfe4ff' : c[0], cr ? 9 : 5, cr ? 22 : 13, o.kb ? o.ang : undefined); if (cr) { Vfx.slashLine(m.x, hy, rand(0, Math.PI), 20, '#ffd84d'); this.shake(2.5); this.stop = Math.max(this.stop, .045); this.fx('pfx_crit-hit', m.x, hy, { s: 1.15, rot: rand(0, TAU) }); } else if (!guard) this.fx('pfx_hit-spark', m.x, hy, { s: .9, rot: o.kb ? o.ang : rand(0, TAU) }); if (Math.random() < .5) this.part('spark', m.x, m.y - 8, 1);
      this.combo++; this.comboT = 2.6; if (!o.ult) { const f0 = S.fury || 0; S.fury = Math.min(100, f0 + (m.boss ? 1.5 : 1.1) * (o.melee ? 1 : .6)); if (f0 < 100 && S.fury >= 100 && S.lvl >= ULT_LVL) { Sound.sfx('power', .7); UI.toast('Nộ khí đã đầy, tung tuyệt kỹ!', 'ui/s_ult'); } } if (st.leech) S.hp = Math.min(st.hp, S.hp + v * st.leech);
      // dị tính của binh khí
      if (o.melee) { if (el === 'fire' && Math.random() < .22 + (st.burnc || 0)) o.burn = true; if (el === 'ice') { m.slow = 1.6; if (!m.boss && Math.random() < (st.freezec || 0)) { m.stun = 1.1; m.frozen = true; } } if (el === 'dark') S.hp = Math.min(st.hp, S.hp + v * .012); if (el === 'thunder' && Math.random() < .22 + (st.chain || 0)) { const q = this.foes().filter(n => n !== m && !n.dead && dist(n, m) < 70).slice(0, 2); for (const n of q) { Vfx.lightning(m.x, hy, n.x, n.y - 7, '#ffd36a', .2, 2.4); this.later(.01, () => this.hit(n, .4, { el })); } } }
    }
    if (!m.boss) { if (o.kb && !guard) { const k = o.kb / m.s; m.kx += Math.cos(o.ang) * k; m.ky += Math.sin(o.ang) * k; } if (o.stun) { m.stun = o.stun / Math.max(1, m.s); m.frozen = !!o.freeze; } if (m.st === 'wind' && o.kb > 150 && m.d.ai !== 'bomb') m.st = 'chase'; } if (o.burn) m.burn = 2; if (o.slowHit && !m.boss) m.slow = Math.max(m.slow || 0, o.slowHit * (st.set_frost ? 1.5 : 1));
    if (m.hp <= 0) this.kill(m, o);
  },
  kill(m, o = {}) {
    m.dead = true; if (m.boss) { this.bossDown(m); return; } if (this.trial && !m.small && m.summoned) { this.trial.left--; if (this.trial.left <= 0) { this.trial = null; UI.banner('Tâm Ma tan biến', 'Ngươi đã thắng chính mình — đột phá!'); Sound.sfx('success'); this.later(.4, () => this.btSuccess()); } else this.text(this.P.x, this.P.y - 26, 'Ma ảnh còn ' + this.trial.left, '#d9baff', .9); } const i = this.mobs.indexOf(m); if (i >= 0) this.mobs.splice(i, 1);
    const im = IMG[(m.d.char ? 'char/' : 'mon/') + m.type], col = m.frozen ? '#8fe0ff' : (ELEM[o.el] || ELEM.none)[0]; Vfx.shatter(im, m.dir * 16, 0, 16, 16, m.x, m.y + 3 - m.z, m.s, col, o.ang); Vfx.ring(m.x, m.y - 4, 20 * m.s, col, { w: 4, dur: .3 }); Vfx.soul(m.x, m.y, '#9fe0ff', m.elite ? 7 : 3); Sound.sfx('hurt', .4, 1.3);
    this.fx('pfx_' + (m.elite ? 'disintegrate' : 'poof'), m.x, m.y - 6, { life: m.elite ? .9 : .7, s: m.elite ? 1.4 : 1, delay: .05 });
    if (m.affix === 'frost') for (let i = 0; i < 8; i++) this.shot({ kind: 'icespike', x: m.x, y: m.y - 5, a: i / 8 * TAU, sp: 90, life: 1.5, r: 5, dmg: m.atk * .7, slow: true });
    if ((m.d.split && !m.small) || m.affix === 'twin') for (const s of [-1, 1]) { const q = new Mob(m.type, m.lvl, m.room, false, true); q.x = m.x + s * 8; q.y = m.y; if (this.W.hitBox(q.x, q.y)) q.x = m.x; q.hx = m.hx; q.hy = m.hy; q.angry = true; q.summoned = true; q.kx = s * 90; q.cd = .8; this.mobs.push(q); }
    if (m.d.drop && !m.small && Math.random() < .6) this.drop(m.d.drop, m.x, m.y); this.gainExp(m.exp); this.text(m.x, m.y - 24, `+${Math.round(m.exp)} tu vi`, '#b9e4ff', .75); const ab = this.S.beasts && this.S.beasts[this.S.beastActive]; if (ab) this.gainBeastExp(Math.max(1, Math.round(m.exp * .35)));
    const n = Math.min(4, 1 + (m.coin / 6 | 0)); for (let k = 0; k < n; k++) this.drop('coin', m.x, m.y, Math.max(1, Math.round(m.coin / n * rand(.7, 1.3)))); if (Math.random() < .14) this.drop('heart', m.x, m.y); if (Math.random() < .22 || m.elite) this.drop('core', m.x, m.y); if (m.elite) { this.drop('ore', m.x, m.y, 2); if (Math.random() < .5) this.drop('hp', m.x, m.y); }
    if (m.affix && !m.small) { const bk = ['book_sao', 'book_bang', 'book_huyet', 'book_thuy', 'book_moc'].filter(q => !this.S.skills[ITEMS[q].teach]); if (bk.length && Math.random() < (m.elite ? .35 : .2)) { const bq = pick(bk); this.drop(bq, m.x, m.y); UI.toast('Dị biến ' + AFFIX[m.affix][0] + ' rơi ' + ITEMS[bq].name + '!', 'item/' + bq); } else if (Math.random() < .28) this.drop(pick(['g_void', 'g_star', 'g_red', 'g_bao', 'g_blood', 'g_thunder', 'g_skill', 'g_earth']), m.x, m.y); if (Math.random() < .07) { const hw = HERO_WEAPONS[this.S.hero] || []; if (hw.length) this.drop(pick(hw), m.x, m.y); } } if (m.lvl >= 55 && Math.random() < .09) { const pool = m.lvl >= 165 ? ['g_tien4', 'mat_vocuc', 'g_tien3'] : m.lvl >= 125 ? ['g_tien3', 'g_tien2', 'mat_vocuc'] : m.lvl >= 85 ? ['g_tien2', 'break_dan', 'g_tien1'] : ['g_tien1', 'break_dan']; this.drop(pick(pool), m.x, m.y); }
    if (!m.summoned && !m.noRespawn) this.dead.push({ m, t: 45 }); if (!m.small) this.onKill(m.type);
  },
  bossDown(b) {
    const S = this.S, id = b.id, first = !S.bosses[id]; this.stop = .35; this.slowmo = 1.1; this.beams = []; this.flash = .2; this.shake(12); for (let i = 0; i < 4; i++) Vfx.ring(b.x, b.y - 8, 80 + i * 40, ELEM[b.b.el][0], { delay: i * .14, w: 14, dur: .6 }); this.shots = this.shots.filter(s => s.good); this.zones = []; for (const m of [...this.mobs]) if (m.summoned) { m.dead = true; this.fx('smoke', m.x, m.y - 6); this.mobs.splice(this.mobs.indexOf(m), 1); }
    this.P.inv = 5; for (let i = 0; i < 9; i++) this.later(i * .16, () => { this.fx('explosion', b.x + rand(-26, 26), b.y - 14 + rand(-24, 20), { s: rand(.8, 1.5) }); Sound.sfx('boom', .5); this.shake(4); }); if (!Tower.on) S.bosses[id] = 1; S.seen[id] = (S.seen[id] || 0) + 1; b.awake = false; b.dying = 1.5;
    this.later(1.5, () => { this.boss = null; this.fighting = false; this.W.setGate(false); UI.boss(null); Sound.play(this.W.def.music); Sound.sfx('success'); this.gainExp(b.exp); let k = Math.round(b.coin / 10); for (let i = 0; i < 10; i++) this.drop('coin', b.x, b.y, k); if (Tower.on) { this.drop('ore', b.x, b.y, 3); this.drop('core', b.x, b.y, 3); } else if (first) for (const q in b.b.drops) this.drop(q, b.x, b.y, b.b.drops[q]); else { this.drop('ore', b.x, b.y, 4); this.drop('exp', b.x, b.y, 1); if (S.lvl >= 45 && Math.random() < .7) this.drop(pick(S.lvl >= 150 ? ['g_tien3', 'g_tien4', 'mat_vocuc', 'w_tien6'] : S.lvl >= 100 ? ['g_tien2', 'w_tien4', 'break_dan'] : ['g_tien1', 'w_tien1', 'break_dan']), b.x, b.y); } UI.banner('Đã hạ ' + b.b.name); });
    this.later(3.2, () => { while (this.drops.length) this.pickup(this.drops[0], true); if (first && !Tower.on) { if (MAIN[S.main].boss === id) this.advance(); Story.after(id); } if (!Tower.on) this.setPortals(); this.save(); });
  },
  hurt(raw, src) {
    const P = this.P, S = this.S; if (P.dead || P.inv > 0 || this.busy || (this.boss && this.boss.dying)) return false; const defE = this.st.def > 600 ? 600 + (this.st.def - 600) * .25 : this.st.def; let v = Math.max(1, Math.round(raw * rand(.92, 1.08) * 100 / (100 + defE * 2))); this.combo = 0;
    if (P.shield) { const q = Math.min(P.shield.hp, v); P.shield.hp -= q; v -= q; Vfx.burst(P.x, P.y - 7, '#ffd36a', 8, 18); Sound.sfx('impact', .5, 1.4); if (P.shield.hp <= 0) shieldBreak(P); if (v <= 0) { P.inv = .4; this.text(P.x, P.y - 20, 'Chặn', '#ffd36a'); return true; } }
    S.fury = Math.min(100, (S.fury || 0) + 3); Vfx.burst(P.x, P.y - 7, '#ff5a4a', 7, 16); S.hp -= v; P.inv = .75; this.text(P.x, P.y - 20, '-' + v, '#ff7a6b', 1.1); Sound.sfx('hurt', .8); this.shake(4); this.stop = Math.max(this.stop, .05); this.red = .3;
    if (src) { const a = Math.atan2(P.y - src.y, P.x - src.x); P.kx += Math.cos(a) * 150; P.ky += Math.sin(a) * 150; }
    if (src && src.affix === 'blood') { const hv = Math.round(v * .35); src.hp = Math.min(src.hpMax, src.hp + hv); this.text(src.x, src.y - 20, '+' + hv, '#ff5a7a', .8); Vfx.burst(src.x, src.y - 8, '#ff5a7a', 5, 16); }
    if (src && src.affix === 'venom') { const dv = Math.max(1, Math.round(this.st.atk * .06)); for (let i = 1; i <= 4; i++) this.later(i * .8, () => { if (P.dead || this.S !== S) return; S.hp -= dv; this.text(P.x, P.y - 26, '-' + dv + ' độc', '#8aff5a', .85); Vfx.burst(P.x, P.y - 7, '#8aff5a', 4, 12); if (S.hp <= 0) { S.hp = 0; this.die(); } }); } if (S.hp <= 0) { S.hp = 0; this.die(); } return true;
  },
  die() { const S = this.S, P = this.P; P.dead = true; S.deaths++; this.fx('smoke', P.x, P.y - 6); Sound.play(''); if (Sound.music) Sound.music.pause(); Sound.track = ''; Sound.sfx('over'); const lost = Math.floor(S.coin * .1); S.coin -= lost; this.later(1.5, () => UI.death(lost)); },
  revive() { const S = this.S; this.calc(); S.hp = this.st.hp; S.mp = this.st.mp; UI.boss(null); const m = { sky: 'nether', tower: 'maple' }[S.map] || S.map; this.go(m, S.shrines[m] || m !== S.map ? 'shrine' : MAPS[m].exits.length ? MAPS[m].exits[0].to : 'shrine'); },
  drop(id, x, y, n = 1) { const a = rand(0, TAU), v = rand(25, 70); this.drops.push({ id, x, y, n, vx: Math.cos(a) * v, vy: Math.sin(a) * v, z: 0, vz: rand(70, 120), t: 0 }); },
  pickup(d, force) { const S = this.S; if (d.id === 'coin') { S.coin += d.n; Sound.sfx('coin', .5, rand(.95, 1.1)); this.fx('pfx_coin-spin', d.x, d.y - 8, { life: 0.6, s: 1, }); } else if (d.id === 'heart') { const v = Math.round(this.st.hp * .12); S.hp = Math.min(this.st.hp, S.hp + v); this.text(this.P.x, this.P.y - 20, '+' + v, '#8ff0a0'); Sound.sfx('heal', .5); this.fx('pfx_heart-pickup', d.x, d.y - 8, { life: 0.6, s: 1.1, }); } else { this.give(d.id, d.n); Sound.sfx('item', .6); this.fx('pfx_collect-burst', d.x, d.y - 8, { life: 0.7, s: 1, }); } this.drops.splice(this.drops.indexOf(d), 1); },
  breakPot(p) { p.broken = true; Sound.sfx('impact', .4, 1.4); this.part('vase', p.x, p.y - 5, 5); const r = Math.random(); if (r < .5) this.drop('coin', p.x, p.y, 2 + Math.floor(Math.random() * (3 + this.S.lvl))); else if (r < .68) this.drop('heart', p.x, p.y); else if (r < .74) this.drop('mp', p.x, p.y); },
  hitNode(n) { if (n.kind === 'herb') { n.gone = true; Sound.sfx('grass', .6); this.part('grass', n.x, n.y - 4, 4); this.drop('herb', n.x, n.y, Math.random() < .3 ? 2 : 1); } else { n.hp--; n.sh = .15; Sound.sfx('hit2', .5, .8); this.part('rock', n.x, n.y - 6, 3); if (n.hp <= 0) { n.gone = true; this.W.solid[this.W.i(n.cx, n.cy)] = 0; Sound.sfx('impact', .6); this.drop('ore', n.x, n.y, 1 + (Math.random() < .5)); } } },
  summon(t, l, x, y) { const m = new Mob(t, l, this.W.def.rooms[0]); if (this.W.hitBox(x, y)) { x = this.boss.x; y = this.boss.y; } m.x = m.hx = x; m.y = m.hy = y; m.summoned = true; m.angry = true; this.fx('smoke', x, y - 6); this.mobs.push(m); },

  // ----- Hiệu ứng -----
  fx(k, x, y, o = {}) { const f = { k, x, y, t: -(o.delay || 0), ...o }; if (o.follow) { f.ox = x - o.follow.x; f.oy = y - o.follow.y; } this.fxs.push(f); return f; },
  bolt(x, y) { Vfx.lightning(x + rand(-20, 20), y - 170, x, y - 2); Vfx.ring(x, y, 28, '#8fb4ff', { w: 5 }); Vfx.scorch(x, y, 11); this.fx('thunder', x, y - 14, { s: 1.3 }); this.fx('spark', x, y - 6); this.flash = Math.max(this.flash, .06); },
  part(k, x, y, n = 1) { for (let i = 0; i < n; i++) { if (k === 'dustp') { this.parts.push({ k, x, y, vx: rand(-6, 6), vy: -4, t: 0, l: .35 }); continue; } const a = rand(0, TAU), v = rand(15, 60); this.parts.push({ k, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, t: 0, l: rand(.35, .7), g: 130, f: Math.floor(rand(0, PART[k][1])) }); } },
  text(x, y, s, c = '#fff', k = 1) { this.texts.push({ x, y, s: String(s), c, k, t: 0 }); }, emote(e, k) { this.emotes = this.emotes.filter(q => q.e !== e); this.emotes.push({ e, k, t: 0 }); },
  shake(v) { this.shk = Math.max(this.shk, v); }, later(t, f) { this.timers.push({ t, f }); }, shot(o) { this.shots.push(new Shot(o)); },
  zone(o) { this.zones.push({ t: 0, ...o }); }, line(x, y, a, len, w, dur) { this.zones.push({ t: 0, x, y, a, len, w, dur, line: true }); },
  aimAt(cx, cy) { const r = $('#game').getBoundingClientRect(), x = (cx - r.left) / r.width * this.vw + this.cx, y = (cy - r.top) / r.height * this.vh + this.cy; this.mouseAng = Math.atan2(y - this.P.y + 5, x - this.P.x); this.mouseAim = .5; },

  // ----- Tương tác -----
  // ----- Nông trại: xới đất, gieo hạt, tưới, lớn dần theo ngày, thu hoạch -----
  cropStage(st) { const d = CROPS[st.c].days; return st.g >= d ? 2 : st.g * 2 >= d ? 1 : 0; },
  plotFront() {
    if (!this.farmAt) return null;
    const P = this.P, S = this.S, v = DIRV[P.dir] || [0, 1];
    let pl = null, key = null;
    for (const [ox, oy] of [[v[0], v[1]], [0, 0]]) { const k = S.map + ':' + (Math.floor(P.x / TILE) + ox) + ',' + (Math.floor(P.y / TILE) + oy); if (this.farmAt[k]) { pl = this.farmAt[k]; key = k; break; } }
    if (!pl) return null;
    const st = S.farm[key];
    const label = !st ? 'Xới đất' : st.s === 'tilled' ? 'Gieo hạt' : this.cropStage(st) >= 2 ? 'Thu hoạch!' : (st.wet || S.wx === 'rain') ? CROPS[st.c].name + ' đang lớn' : 'Tưới nước';
    return { o: { x: pl.x, y: pl.y }, kind: 'farm', label, plot: pl };
  },
  farmAct(pl) {
    const S = this.S, P = this.P, key = pl.key, st = S.farm[key];
    P.dir = dirOf(pl.x - P.x, pl.y - P.y); P.ang = Math.atan2(pl.y - P.y, pl.x - P.x); P.poseT = .45;
    if (!st) { S.farm[key] = { s: 'tilled' }; Sound.sfx('hit', .5); this.fx('dust', pl.x, pl.y - 8, { s: 1 }); if (!S.flags.f_till) { S.flags.f_till = 1; UI.toast('Đã xới đất! Bấm E lần nữa để chọn hạt giống'); } this.save(); return; }
    if (st.s === 'tilled') { UI.farmMenu(pl); return; }
    const C = CROPS[st.c];
    if (this.cropStage(st) >= 2) { const n = Math.round(rand(C.yield[0], C.yield[1])); S.farm[key] = { s: 'tilled' }; this.give('c_' + st.c, n); this.gainExp(8); Sound.sfx('success', .7); this.fx('spark', pl.x, pl.y - 10, { s: 1.2 }); if (!S.flags.f_harv) { S.flags.f_harv = 1; UI.toast('Thu hoạch xong! Bán nông sản cho bà Tư nông ở phía tây ruộng thôn'); } this.save(); return; }
    if (!st.wet && S.wx !== 'rain') { st.wet = 1; Sound.sfx('heal', .55); Vfx.ring(pl.x, pl.y - 6, 13, '#6fc4ff', { w: 3, dur: .4 }); this.fx('spark', pl.x, pl.y - 10, { s: .8 }); if (!S.flags.f_water) { S.flags.f_water = 1; UI.toast('Đã tưới! Cây cần đủ ' + C.days + ' ngày có nước mới chín'); } this.save(); return; }
    UI.toast(C.name + ' đang lớn — còn ' + Math.max(0, C.days - st.g) + ' ngày có nước nữa'); Sound.sfx('ok2', .5);
  },
  farmStep(dt) {
    const S = this.S; if (S.clock == null) S.clock = 480;
    S.clock += dt * 6;                       // 1 ngày trọn = 240 giây thực
    S.wxT = (S.wxT || 0) - dt;
    if (S.wxT <= 0) { S.wxT = rand(150, 300); this.rollWx(); }
    if (S.clock >= 1440) { S.clock -= 1440; this.newDay(); }
  },
  rollWx() {
    const S = this.S, r = Math.random(), prev = S.wx;
    S.wx = r < .55 ? 'sunny' : r < .85 ? 'rain' : 'snow';
    if (S.wx === 'rain') { for (const k in S.farm) { const p = S.farm[k]; if (p.s === 'planted') p.wet = 1; } if (prev !== 'rain' && this.W && this.W.farmSpots && this.W.farmSpots.length) UI.toast('Trời đổ mưa — ruộng được tưới tự động'); }
  },
  newDay() {
    const S = this.S; S.day = (S.day || 1) + 1; let grew = 0;
    const sprinklerWet = () => { for (const k in S.farm) { const p = S.farm[k]; if (!p.spr) continue; p.wet = 1; const [mp, xy] = k.split(':'), [cx, cy] = xy.split(',').map(Number); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const q = S.farm[mp + ':' + (cx + dx) + ',' + (cy + dy)]; if (q && q.s === 'planted') q.wet = 1; } } };
    sprinklerWet();
    for (const k in S.farm) { const p = S.farm[k]; if (p.s !== 'planted') continue; if (p.wet) { p.g += S.greenhouse ? 2 : 1; grew++; } p.wet = S.wx === 'rain' ? 1 : 0; }
    sprinklerWet();
    for (const k in S.trees || {}) { const t = S.trees[k]; t.g = (t.g || 0) + 1; if (t.g >= 6 && (t.fruit || 0) < 3) t.fruit = (t.fruit || 0) + 1; }
    for (const k in S.stock) { const p = S.stock[k]; if (p.ft) { p.grow = (p.grow || 0) + 1; p.fd = (p.fd || 0) + 1; if (p.fd >= (STOCK[p.kind] || {}).need) p.prod = 1; } p.ft = 0; }
    S.hp = this.st.hp; S.mp = this.st.mp;
    this.rollWx(); this.save();
    UI.banner('Ngày ' + S.day, grew ? 'Cây trồng lớn thêm một chút — nhớ tưới nước hôm nay' : WX_LABEL[S.wx] + ' — một ngày mới bắt đầu');
  },
  sleep() {
    if (!this.S || this.busy || (this.P && this.P.dead)) return;
    const S = this.S; S.clock = 1439; this.newDay(); S.clock = 360;
    Sound.sfx('heal', .6); this.save();
  },
  // ----- Linh thú thu phục và gia súc -----
  spawnBeast() { const S = this.S, P = this.P; const bd = S && S.beasts && S.beasts[S.beastActive]; this.beast = bd && P ? { ...bd, x: P.x + 16, y: P.y + 10, t: Math.random() * 9, mv: false, dir: 0, cd: 0 } : null; },
  beastStep(dt) {
    const b = this.beast, P = this.P, W = this.W, S = this.S; if (!b || !P || P.dead) return;
    b.t += dt;
    let foe = null, fd2 = 160;
    for (const m of this.mobs) { if (m.dead || m.hid) continue; const d = Math.hypot(m.x - b.x, m.y - b.y); if (d < fd2) { fd2 = d; foe = m; } }
    let tx = P.x - 15, ty = P.y + 9;
    if (foe) { tx = foe.x; ty = foe.y; }
    const d = Math.hypot(tx - b.x, ty - b.y);
    b.mv = d > (foe ? 13 : 5);
    if (b.mv && d > 0) { const sp = foe ? 155 : 115; W.move(b, (tx - b.x) / d * sp * dt, (ty - b.y) / d * sp * dt, 5, 3); b.dir = dirOf(tx - b.x, ty - b.y); }
    if (d > 270) { b.x = P.x + 16; b.y = P.y + 10; }
    b.cd -= dt;
    const sc = b.elite ? 1.5 : 1;
    if (foe && fd2 < 15 * sc + 7 && b.cd <= 0) { b.cd = .9; const dmg = (5 + b.lvl * 1.8) * (b.elite ? 1.25 : 1) * (b.affix ? 1.2 : 1); this.hit(foe, dmg / Math.max(1, this.st.atk), { el: (MOBS[b.kind] || {}).el }); this.fx('spark', foe.x, foe.y - 8, { s: .8 }); }
    if ((b.lvl || 1) >= BEAST_SKILL_LVL) { b.scd = (b.scd || 0) - dt; const sk = beastSkillOf(b.kind); if (b.scd <= 0) { const rng = sk.el === 'none' ? 52 : sk.el === 'wood' ? 135 : 205; if (sk.el === 'heal') { if (S.hp < this.st.hp * .75) this.beastCastHeal(b, sk); } else if (foe && fd2 < rng) this.beastCast(b, foe, sk); } }
  },
  tameMob(m) {
    const S = this.S, P = this.P;
    P.dir = dirOf(m.x - P.x, m.y - P.y); P.ang = Math.atan2(m.y - P.y, m.x - P.x); P.poseT = .5;
    if ((S.inv.beast_orb || 0) < 1) { UI.toast('Cần Thuần Thú Ngọc — mua ở tiệm thuốc của Tử Bà'); Sound.sfx('cancel', .5); return; }
    this.take('beast_orb', 1);
    const chance = Math.min(.9, .3 + (1 - m.hp / m.hpMax) * .55) * (m.elite ? .6 : 1);
    this.fx('aura', m.x, m.y - 8, { s: 1.2 }); Sound.sfx('spirit', .6);
    if (Math.random() < chance) {
      const i = this.mobs.indexOf(m); if (i >= 0) this.mobs.splice(i, 1);
      S.beasts = S.beasts || []; S.beasts.push({ kind: m.type, lvl: m.lvl, elite: m.elite ? 1 : 0, exp: 0, affix: m.affix || null });
      const ni = S.beasts.length - 1;
      if (S.beastActive == null || S.beastActive < 0) S.beastActive = ni;
      Vfx.ring(m.x, m.y, 30, '#ffd84d', { w: 4, dur: .5 }); Sound.sfx('success', .8);
      UI.toast('Đã thu phục ' + MOBS[m.type].name + '! Mở tab Linh thú để điều khiển', 'item/beast_orb');
      this.gainExp(25);
      if (S.beastActive === ni) this.spawnBeast();
    } else { UI.toast('Thu phục thất bại — quái nổi giận!'); Sound.sfx('cancel', .6); m.angry = true; m.st = 'chase'; this.shake(2); }
    this.save();
  },
  // ----- Linh thú: tu vi, tiến hóa, kỹ năng theo hệ -----
  bestFood() { const S = this.S; let f = null, fv = -1; for (const id of [...Object.keys(CROPS).map(c => 'c_' + c), 'egg', 'milk', 'pork', 'peach', 'apple']) { if ((S.inv[id] || 0) <= 0) continue; const v = ITEMS[id].price || ITEMS[id].sell || 0; if (v > fv) { fv = v; f = id; } } return f; },
  gainBeastExp(n, idx) {
    const S = this.S, i = idx != null ? idx : S.beastActive, bd = (S.beasts || [])[i]; if (!bd) return;
    bd.exp = (bd.exp || 0) + Math.max(1, Math.round(n));
    let grew = false;
    while (bd.lvl < BEAST_MAX_LVL && bd.exp >= beastNeed(bd.lvl)) { bd.exp -= beastNeed(bd.lvl); bd.lvl++; grew = true; }
    const ev = BEAST_EVO[bd.kind];
    if (ev && bd.lvl >= ev.lvl) { bd.kind = ev.to; UI.toast('Linh thú tiến hóa thành ' + ((MOBS[ev.to] || {}).name || ev.to) + '!', 'item/beast_orb'); Sound.sfx('power', .8); if (i === S.beastActive && this.beast) { this.beast.kind = ev.to; Vfx.ring(this.beast.x, this.beast.y, 36, '#ffd84d', { w: 5, dur: .6 }); this.fx('spark', this.beast.x, this.beast.y - 10, { s: 1.5 }); } }
    if (i === S.beastActive && this.beast) { this.beast.lvl = bd.lvl; this.beast.exp = bd.exp; }
    if (grew) { UI.toast('Linh thú lên cấp ' + bd.lvl, 'item/beast_orb'); if (bd.lvl === BEAST_SKILL_LVL) UI.toast('Linh thú học được kỹ năng: ' + beastSkillOf(bd.kind).name + '!', 'item/beast_orb'); if (i === S.beastActive && this.beast) Vfx.ring(this.beast.x, this.beast.y, 26, '#9fe0ff', { w: 4, dur: .5 }); }
  },
  beastCastHeal(b, sk) { const S = this.S; b.scd = sk.cd; const amt = Math.max(3, Math.round(this.st.hp * (.05 + b.lvl * .0022))); S.hp = Math.min(this.st.hp, S.hp + amt); this.text(this.P.x, this.P.y - 22, '+' + amt, '#8ff0a0', 1.1); this.fx('px_heal', this.P.x, this.P.y - 8, { s: 1.25, follow: this.P }); this.fx('spark', this.P.x, this.P.y - 10, { s: 1.2, follow: this.P }); Sound.sfx('heal', .6); },
  beastCast(b, foe, sk) {
    const S = this.S, base = (5 + b.lvl * 1.8) * (b.elite ? 1.25 : 1) * (b.affix ? 1.2 : 1), mulv = base * sk.mul / Math.max(1, this.st.atk), a0 = Math.atan2(foe.y - 6 - (b.y - 6), foe.x - b.x), el = sk.el;
    b.scd = sk.cd; b.dir = dirOf(foe.x - b.x, foe.y - b.y);
    const shoot = (kind, n, o = {}) => { for (let i2 = 0; i2 < n; i2++) this.shot({ kind, el: el === 'none' ? undefined : el, x: b.x, y: b.y - 6, a: a0 + (n > 1 ? (i2 - (n - 1) / 2) * .28 : 0) + rand(-.05, .05), sp: o.sp || 215, life: 2.4, r: o.r || 9, mul: mulv, good: true, home: true, turn: o.turn || 6, burn: o.burn, slowHit: o.slowHit }); };
    if (el === 'fire') { shoot('fireball', b.lvl >= 30 ? 2 : 1, { burn: true }); Sound.sfx('fire', .5); Vfx.burst(b.x, b.y - 8, '#ff7a2a', 6, 30); }
    else if (el === 'ice') { shoot('icespike', b.lvl >= 30 ? 3 : 2, { slowHit: 1.6, sp: 235 }); Sound.sfx('magic', .4); }
    else if (el === 'water') { shoot('energy', b.lvl >= 30 ? 3 : 2, { turn: 5 }); Sound.sfx('magic', .4, 1.2); }
    else if (el === 'dark') { shoot('energy', b.lvl >= 30 ? 2 : 1, { turn: 5 }); S.hp = Math.min(this.st.hp, S.hp + Math.round(base * sk.mul * .06)); Sound.sfx('magic', .4, .7); }
    else if (el === 'wood') { this.fx('plant', foe.x, foe.y - 6, { s: 1.3 }); this.part('leaf', foe.x, foe.y - 8, 6); Sound.sfx('grass', .6); this.hit(foe, mulv, { kb: 130, ang: away(foe, b.x, b.y), el: 'wood' }); for (const m of this.foes()) if (m !== foe && !m.dead && Math.hypot(m.x - foe.x, m.y - foe.y) < 36) this.hit(m, mulv * .6, { el: 'wood' }); }
    else if (el === 'thunder') { Vfx.lightning(b.x, b.y - 8, foe.x, foe.y - 6, ELEM.thunder[0], .25, 2.6); Sound.sfx('boom2', .5); this.hit(foe, mulv, { stun: .9, el: 'thunder', kb: 60, ang: a0 }); const q2 = this.foes().filter(m => m !== foe && !m.dead && Math.hypot(m.x - foe.x, m.y - foe.y) < 75).sort((x, y) => dist(x, foe) - dist(y, foe))[0]; if (q2) { Vfx.lightning(foe.x, foe.y - 6, q2.x, q2.y - 6, ELEM.thunder[0], .2, 2.2); this.hit(q2, mulv * .5, { el: 'thunder' }); } }
    else { this.hit(foe, mulv, { kb: 190, ang: a0 }); this.fx('claw', foe.x, foe.y - 6, { s: 1.1 }); Sound.sfx('hit2', .6); }
  },
  stockLabel(a) { const D = STOCK[a.kind]; return a.st.prod ? 'Thu ' + ITEMS[D.prod].name : a.st.ft ? D.name + ' đã no' : 'Cho ' + D.name + ' ăn'; },
  stockAct(a) {
    const S = this.S, P = this.P, st = a.st, D = STOCK[a.kind];
    P.dir = dirOf(a.x - P.x, a.y - P.y); P.ang = Math.atan2(a.y - P.y, a.x - P.x); P.poseT = .4;
    if (st.prod) { const n = Math.round(rand(D.n[0], D.n[1])); st.prod = 0; st.fd = 0; this.give(D.prod, n); Sound.sfx('success', .7); this.fx('spark', a.x, a.y - 12, { s: 1 }); this.save(); return; }
    if (st.ft) { UI.toast(D.name + ' đã ăn hôm nay rồi, mai quay lại nhé'); Sound.sfx('ok2', .5); return; }
    let food = null; for (const c in CROPS) if (S.inv['c_' + c] > 0) { food = 'c_' + c; break; }
    if (!food) { UI.toast('Chưa có nông sản cho ăn — trồng cây rồi thu hoạch nhé'); Sound.sfx('cancel', .5); return; }
    this.take(food, 1); st.ft = 1; Sound.sfx('heal', .5); this.fx('dust', a.x, a.y - 6, { s: .8 });
    UI.toast('Đã cho ' + D.name + ' ăn ' + ITEMS[food].name); this.save();
  },
  stockStep(dt) {
    const W = this.W; if (!W) return;
    for (const a of this.stock || []) {
      a.t += dt; a.mt = (a.mt || 0) - dt;
      if (a.mt <= 0) {
        a.mt = rand(.8, 2.4); a.mv = Math.random() < .6;
        if (a.pen) { a.tx2 = rand(a.pen[0], a.pen[2]); a.ty2 = rand(a.pen[1], a.pen[3]); }
        else { const an = rand(0, TAU); a.tx2 = a.hx + Math.cos(an) * rand(8, 34); a.ty2 = a.hy + Math.sin(an) * rand(8, 34); }
      }
      if (a.mv && a.tx2 != null) {
        const dx = a.tx2 - a.x, dy = a.ty2 - a.y, d = Math.hypot(dx, dy);
        if (d < 4) a.mv = false;
        else { a.a = Math.atan2(dy, dx); W.move(a, dx / d * 15 * dt, dy / d * 15 * dt, 4, 2); }
      }
    }
  },
  // ----- Cây ăn quả, yêu thú hoang dã, tự động đánh quái -----
  treeStage(t) { return t.g >= 6 ? 2 : t.g >= 3 ? 1 : 0; },
  treeFront() {
    const P = this.P, S = this.S, W = this.W, v = DIRV[P.dir] || [0, 1];
    for (const [ox, oy] of [[v[0], v[1]], [0, 0]]) {
      const tx = Math.floor(P.x / TILE) + ox, ty = Math.floor(P.y / TILE) + oy, key = S.map + ':' + tx + ',' + ty;
      if (this.farmAt && this.farmAt[key]) continue;
      const t = (S.trees || {})[key];
      if (t) return { o: { x: tx * TILE + 8, y: ty * TILE + 16 }, kind: 'tree', key, label: t.fruit > 0 ? 'Hái ' + TREES[t.k].name : TREES[t.k].name + (this.treeStage(t) >= 2 ? ' đang đợi quả' : ' còn non') };
      if (W.in(tx, ty) && W.walk[W.i(tx, ty)] && !W.water[W.i(tx, ty)] && !W.solid[W.i(tx, ty)] && !W.path[W.i(tx, ty)] && ((S.inv.sapling_peach || 0) > 0 || (S.inv.sapling_apple || 0) > 0)) return { o: { x: tx * TILE + 8, y: ty * TILE + 16 }, kind: 'tree', key, label: 'Trồng cây ăn quả' };
    }
    return null;
  },
  treeAct(n) {
    const S = this.S, P = this.P; S.trees = S.trees || {};
    P.dir = dirOf(n.o.x - P.x, n.o.y - P.y); P.ang = Math.atan2(n.o.y - P.y, n.o.x - P.x); P.poseT = .45;
    const t = S.trees[n.key];
    if (t) {
      if (t.fruit > 0) { const f = TREES[t.k].fruit, c = t.fruit; t.fruit = 0; this.give(f, c); this.gainExp(4); Sound.sfx('success', .7); this.fx('spark', n.o.x, n.o.y - 18, { s: 1.1 }); }
      else { UI.toast(TREES[t.k].name + (this.treeStage(t) >= 2 ? ' đang nuôi quả, mai lại xem' : ' còn nhỏ, cần vài ngày lớn dần')); Sound.sfx('ok2', .5); }
      this.save(); return;
    }
    const k = (S.inv.sapling_peach || 0) > 0 ? 'peach' : 'apple';
    if (!this.take('sapling_' + k, 1)) return;
    S.trees[n.key] = { k, g: 0, fruit: 0 };
    Sound.sfx('ok2'); this.fx('dust', n.o.x, n.o.y - 8, { s: 1 });
    UI.toast('Đã trồng ' + TREES[k].name + '! Lớn dần theo ngày, chín sẽ ra quả để hái');
    this.save();
  },
  wildStep(dt) {
    const P = this.P, W = this.W; if (!P || P.dead) return;
    for (const w of this.wilds || []) {
      w.t += dt; w.mt = (w.mt || 0) - dt;
      const dP = Math.hypot(w.x - P.x, w.y - P.y);
      if (w.mt <= 0) { w.mt = rand(.8, 2.4); w.mv = Math.random() < .55; w.a = Math.hypot(w.x - w.hx, w.y - w.hy) > 42 ? Math.atan2(w.hy - w.y, w.hx - w.x) : rand(0, TAU); }
      if (w.mv) { const a = dP < 16 && w.aff < w.need ? Math.atan2(w.y - P.y, w.x - P.x) : w.a; W.move(w, Math.cos(a) * 22 * dt, Math.sin(a) * 22 * dt, 4, 2); w.dir = dirOf(Math.cos(a), Math.sin(a)); }
    }
  },
  wildAct(w) {
    const S = this.S, P = this.P;
    P.dir = dirOf(w.x - P.x, w.y - P.y); P.ang = Math.atan2(w.y - P.y, w.x - P.x); P.poseT = .45;
    const nm = (MOBS[w.kind] || {}).name || w.kind;
    if (w.aff >= w.need) {
      const i = this.wilds.indexOf(w); if (i >= 0) this.wilds.splice(i, 1);
      S.beasts = S.beasts || []; S.beasts.push({ kind: w.kind, lvl: w.lvl, elite: w.elite ? 1 : 0, exp: 0, affix: w.elite ? pick(Object.keys(AFFIX)) : (Math.random() < .15 ? pick(Object.keys(AFFIX)) : null) });
      const ni = S.beasts.length - 1; if (S.beastActive == null || S.beastActive < 0) S.beastActive = ni;
      Vfx.ring(w.x, w.y, 34, '#ffb3d9', { w: 5, dur: .6 }); Sound.sfx('success', .8);
      UI.toast('Yêu thú hoang dã ' + nm + ' đã thuần hóa, trở thành linh thú!', 'item/beast_orb');
      this.gainExp(30); if (S.beastActive === ni) this.spawnBeast(); this.save(); return;
    }
    const food = this.bestFood();
    if (!food) { UI.toast(nm + ' hoang dã rất thích nông sản, trứng, sữa... Thiếu hiệp chưa có gì cho nó ăn'); Sound.sfx('cancel', .5); return; }
    this.take(food, 1); w.aff = (w.aff || 0) + 1; w.dir = dirOf(P.x - w.x, P.y - w.y);
    this.fx('spark', w.x, w.y - 14, { s: 1 }); this.text(w.x, w.y - 22, 'Thân thiện ' + w.aff + '/' + w.need, '#ffb3d9', .9); Sound.sfx('heal', .5);
    if (!S.flags.w_feed) { S.flags.w_feed = 1; UI.toast('Cho ăn đủ ' + w.need + ' lần, yêu thú sẽ thuần hóa và đi theo bạn như linh thú'); }
    else if (w.aff >= w.need) { UI.toast(nm + ' đã thân thiện hẳn! Bấm E lần nữa để thu phục'); Sound.sfx('success', .6); }
    this.save();
  },
  toggleAuto() {
    this.autoOn = !this.autoOn; this.autoVec = null; this.autoTgt = null;
    if (!this.autoOn) Input.hold.atk = 0;
    const b = document.querySelector('#autobtn'); if (b) { b.textContent = this.autoOn ? 'Auto: Bật' : 'Auto: Tắt'; b.classList.toggle('on', !!this.autoOn); }
    UI.toast(this.autoOn ? 'Bật tự động chiến đấu — máy tìm quái, đánh và dùng chiêu. Bấm G để tắt' : 'Tắt tự động chiến đấu');
    Sound.sfx(this.autoOn ? 'power' : 'cancel', .6);
  },
  autoStep(dt) {
    const P = this.P, S = this.S; if (!this.autoOn || !P || P.dead || this.busy) { if (!this.autoOn) { this.autoVec = null; this.autoTgt = null; } return; }
    const st = this.st, w = ITEMS[S.eq.weapon];
    if (S.hp < st.hp * .35 && ((S.inv.hp || 0) > 0 || (S.inv.hp2 || 0) > 0)) this.quickUse('hp');
    else if (S.mp < st.mp * .22 && (S.inv.mp || 0) > 0) this.quickUse('mp');
    let foe = null, fd2 = 1e9;
    for (const m of this.foes()) { if (m.dead) continue; const d = Math.hypot(m.x - P.x, (m.y - P.y) * 1.1); if (d < fd2) { fd2 = d; foe = m; } }
    this.autoTgt = foe && fd2 < 340 ? foe : null;
    if (S.hp < st.hp * .17 && !(S.inv.hp || S.inv.hp2) && foe && fd2 < 130) { const a = Math.atan2(P.y - foe.y, P.x - foe.x); this.autoVec = [Math.cos(a), Math.sin(a)]; if (P.dashCd <= 0 && P.dashT <= 0) P.dash(); Input.hold.atk = 0; return; }
    if (!this.autoTgt) { this.autoVec = null; Input.hold.atk = 0; return; }
    const dx = foe.x - P.x, dy = foe.y - P.y, d = Math.hypot(dx, dy) || 1, reach = (w.reach || 26) * .78;
    this.autoVec = d > reach ? [dx / d, dy / d] : [0, 0];
    Input.hold.atk = d < (w.reach || 26) + 16 ? 1 : 0;
    for (let i = 0; i < SLOTS; i++) { const k = S.slots[i]; if (!k || !SKILLS[k] || SKILLS[k].passive) continue; if ((P.cd[k] || 0) > 0 || S.mp < SKILLS[k].mp) continue; if (fd2 < 270) P.skill(k); }
    if (S.lvl >= ULT_LVL && (S.fury || 0) >= 100) { const near3 = this.foes().filter(m => !m.dead && Math.hypot(m.x - P.x, m.y - P.y) < 150).length; if (foe.boss || near3 >= 3) P.ult(); }
  },
  findNear() {
    const P = this.P; let b = null, bd = 25; const T = (o, kind, label, d2 = 25) => { const d = Math.hypot(o.x - P.x, (o.y - P.y) * 1.1); if (d < Math.min(bd, d2)) { bd = d; b = { o, kind, label }; } };
    for (const n of this.npcs) T(n, 'npc', 'Trò chuyện'); for (const c of this.W.chests) if (!this.S.chests[c.id]) T(c, 'chest', 'Mở rương', 24); for (const n of this.W.nodes) if (!n.gone) T(n, 'node', n.kind === 'herb' ? 'Hái thuốc' : 'Khai quặng', 20); for (const p of this.pets) if (p.lost) T(p, 'cat', 'Bế mèo', 24);
    const s = this.W.def.shrine; if (s) T({ x: s[0] * TILE + 16, y: s[1] * TILE + 34 }, 'shrine', 'Linh đàn', 28); if (!this.fighting) for (const p of this.portals) T(p, 'portal', 'Vào ' + p.name, 24); for (const m of this.mobs) { if (m.dead || m.hid || m.hp > m.hpMax * .35) continue; const d = Math.hypot(m.x - P.x, (m.y - P.y) * 1.1); if (d < Math.min(bd, 26)) { bd = d; b = { o: m, kind: 'tame', label: this.S.inv.beast_orb > 0 ? 'Thu phục' : 'Thu phục (thiếu Thuần Thú Ngọc)' }; } }
    for (const a of this.stock || []) { const d = Math.hypot(a.x - P.x, (a.y - P.y) * 1.1); if (d < Math.min(bd, 24)) { bd = d; b = { o: a, kind: 'stock', label: this.stockLabel(a) }; } }
    for (const w of this.wilds || []) { const d2 = Math.hypot(w.x - P.x, (w.y - P.y) * 1.1); if (d2 < Math.min(bd, 26)) { bd = d2; b = { o: w, kind: 'wild', label: w.aff >= w.need ? 'Thu phục ' + MOBS[w.kind].name : 'Cho ' + MOBS[w.kind].name + ' ăn (' + w.aff + '/' + w.need + ')' }; } }
    const tp = this.treeFront(); if (tp) { const dd = Math.hypot(tp.o.x - P.x, (tp.o.y - P.y) * 1.1); if (!b || dd < bd) b = tp; }
    const fp = this.plotFront(); if (fp) { const dd = Math.hypot(fp.o.x - P.x, (fp.o.y - P.y) * 1.1); if (!b || dd < bd) b = fp; } return b;
  },
  interact() {
    const n = this.near; if (!n || !this.playing()) return; const P = this.P, a = Math.atan2(n.o.y - P.y, n.o.x - P.x); P.dir = dirOf(Math.cos(a), Math.sin(a)); P.ang = a;
    if (n.kind === 'npc') { n.o.dir = dirOf(P.x - n.o.x, P.y - n.o.y); if (this.talking) return; this.talking = true; Sound.sfx('voice', .5); Story.talk(n.o).finally(() => { this.talking = false; }); }
    if (n.kind === 'chest') { this.S.chests[n.o.id] = 1; Sound.sfx('secret', .7); this.fx('spark', n.o.x, n.o.y - 8); this.fx('pfx_chest-open', n.o.x, n.o.y - 6, { life: 1.0, s: 1.6, }); P.poseT = .6; P.dir = 0; for (const k in n.o.loot) this.give(k, n.o.loot[k]); this.save(); }
    if (n.kind === 'node') { P.attack(); if (!n.o.gone) this.hitNode(n.o); }
    if (n.kind === 'cat') { this.pets.splice(this.pets.indexOf(n.o), 1); this.S.side.cat.s = 2; this.S.side.cat.n = 1; Sound.sfx('success'); UI.toast('Đã tìm thấy Mèo Mướp, đưa về cho Tiểu Đậu'); UI.quest(); this.save(); }
    if (n.kind === 'shrine') { if (!this.S.shrines[this.S.map]) { UI.banner('Linh đàn đã kích hoạt', 'Có thể dịch chuyển tới đây'); } this.S.shrines[this.S.map] = 1; Vfx.ring(P.x, P.y, 46, '#7fd8ff'); this.S.hp = this.st.hp; this.S.mp = this.st.mp; Sound.sfx('heal'); this.fx('pillar', P.x, P.y - 18, { s: 1.3 }); this.save(); UI.shrine(); if (this.S.clock >= 1200 || this.S.clock < 300) { UI.toast('Đêm đã khuya, bạn ngủ một giấc đến sáng'); this.sleep(); } }
    if (n.kind === 'tame') { this.tameMob(n.o); return; }
    if (n.kind === 'stock') { this.stockAct(n.o); return; }
    if (n.kind === 'farm') { this.farmAct(n.plot); return; }
    if (n.kind === 'wild') { this.wildAct(n.o); return; }
    if (n.kind === 'tree') { this.treeAct(n); return; }
    if (n.kind === 'portal') { Sound.sfx('spirit'); this.go(n.o.to, n.o.at); }
  },
  async startBoss() {
    const b = this.boss, S = this.S; this.fighting = true; this.busy = true; this.P.kx = this.P.ky = 0; const f = 'intro_' + b.id; if ((!S.flags[f] || b.id === 'dragon') && !Tower.on) { Sound.sfx('alert'); this.shake(6); await UI.say({ face: b.b.face, name: b.b.name }, b.b.intro); S.flags[f] = 1; }
    this.W.setGate(true); for (const g of this.W.gates) this.fx('rockspike', g[0] * TILE + 8, g[1] * TILE - 4, { s: .5 }); Sound.sfx('impact'); Sound.play(b.id === 'dragon' ? 'final' : 'boss'); UI.boss(b); UI.bossCard(b); Vfx.ring(b.x, b.y, 110, ELEM[b.b.el][0], { w: 14, dur: .7 }); this.shake(6); this.busy = false; Input.queue.length = 0; b.wake();
  },

  // ----- Cập nhật -----
  step(dt) {
    if (this.fadeWant !== undefined && this.fade !== this.fadeWant) { const d = dt * 3.4; this.fade = this.fade < this.fadeWant ? Math.min(this.fadeWant, this.fade + d) : Math.max(this.fadeWant, this.fade - d); } if (this.fade === this.fadeWant && this.fadeCb) { const c = this.fadeCb; this.fadeCb = null; c(); }
    if (this.mode !== 'play') return; if (UI.open) { return; } this.time += dt; if (this.shk > 0) this.shk = Math.max(0, this.shk - dt * 22); if (this.flash > 0) this.flash -= dt; if (this.red > 0) this.red -= dt; if (this.mouseAim > 0) this.mouseAim -= dt;
    if (this.stop > 0) { this.stop -= dt; return; } if (this.slowmo > 0) { this.slowmo -= dt; dt *= .35; } this.S.time += dt; Vfx.step(dt); this.farmStep(dt);
    const W = this.W, P = this.P, S = this.S; for (const t of [...this.timers]) { t.t -= dt; if (t.t <= 0) { this.timers.splice(this.timers.indexOf(t), 1); t.f(); if (W !== this.W) return; } }
    this.autoStep(dt); if (!this.busy) P.update(dt); else Input.queue.length = 0; if (!this.busy) for (const m of [...this.mobs]) if (!m.dead) m.update(dt); if (this.boss && !this.busy) { if (this.boss.dying > 0) { this.boss.dying -= dt; this.boss.flash = Math.floor(this.boss.dying * 12) % 2 ? .1 : 0; } else this.boss.update(dt); } Tower.step(dt); this.trialStep(dt);
    for (const s of [...this.shots]) if (!this.busy) s.update(dt); this.shots = this.shots.filter(s => s.life > 0);
    for (const z of [...this.zones]) { z.t += dt; if (z.t >= z.dur && !z.done) { z.done = true; if (!z.line) { if (z.fx) this.fx(z.fx, z.x, z.y - (z.fx === 'dust' ? 0 : 8), { s: z.s || 1 }); if (z.dur > .05) Vfx.ring(z.x, z.y, z.r * 1.25, z.col || '#ff8a4a', { w: 5, dur: .3 }); if (z.snd) Sound.sfx(z.snd, .6); if (z.shake) this.shake(z.shake); if (z.cb) z.cb(); if (Math.hypot(P.x - z.x, (P.y - z.y) * 1.25) < z.r + 2 && this.hurt(z.dmg, z) && z.slow) P.slow = 1.8; } } } this.zones = this.zones.filter(z => !z.done);
    for (const f of this.fxs) { f.t += dt; if (f.follow) { f.x = f.follow.x + f.ox; f.y = f.follow.y + f.oy; } } this.fxs = this.fxs.filter(f => f.t * FX[f.k][2] < (f.life || FX[f.k][1]));
    for (const p of this.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.g) p.vy += p.g * dt; } this.parts = this.parts.filter(p => p.t < p.l); if (this.parts.length > 220) this.parts.splice(0, 60);
    for (const t of this.texts) t.t += dt; this.texts = this.texts.filter(t => t.t < .9); for (const e of this.emotes) e.t += dt; this.emotes = this.emotes.filter(e => e.t < .8 && !e.e.dead);
    for (const d of [...this.drops]) { d.t += dt; d.vz -= 330 * dt; d.z = Math.max(0, d.z + d.vz * dt); if (d.z <= 0 && d.vz < 0) d.vz *= -.35; W.move(d, d.vx * dt, d.vy * dt, 2, 2); d.vx *= Math.pow(.03, dt); d.vy *= Math.pow(.03, dt); const D = dist(d, P); if (d.t > .5 && !P.dead) { if (D < 48 || d.t > 9) { const a = Math.atan2(P.y - d.y, P.x - d.x), v = 60 + (d.t > 9 ? 260 : (48 - D) * 4.5); d.x += Math.cos(a) * v * dt; d.y += Math.sin(a) * v * dt; } if (D < 11) this.pickup(d); } }
    for (const q of [...this.dead]) { q.t -= dt; if (q.t <= 0) { const r = q.m.room; if (Math.hypot(r[0] * TILE - P.x, r[1] * TILE - P.y) > 230) { this.dead.splice(this.dead.indexOf(q), 1); this.mobs.push(new Mob(q.m.type, q.m.lvl, r, false)); } } }
    for (const n of this.npcs) { n.t += dt; if (n.roam) { n.mt = (n.mt || 0) - dt; if (n.mt <= 0) { n.mt = rand(.7, 2); n.go = Math.random() < .6; n.a = Math.hypot(n.x - n.hx, n.y - n.hy) > 34 ? Math.atan2(n.hy - n.y, n.hx - n.x) : rand(0, TAU); } if (n.go && dist(n, P) > 24) { W.move(n, Math.cos(n.a) * 34 * dt, Math.sin(n.a) * 34 * dt); n.dir = dirOf(Math.cos(n.a), Math.sin(n.a)); n.mv = true; } else n.mv = false; } else if (dist(n, P) < 34) n.dir = dirOf(P.x - n.x, P.y - n.y); else n.dir = 0; }
    for (const p of this.pets) { p.t += dt; p.mt = (p.mt || 0) - dt; if (p.mt <= 0) { p.mt = rand(.5, 2.2); p.mv = !p.lost && Math.random() < .5; p.a = Math.hypot(p.x - p.hx, p.y - p.hy) > 36 ? Math.atan2(p.hy - p.y, p.hx - p.x) : rand(0, TAU); } if (p.mv) W.move(p, Math.cos(p.a) * 24 * dt, Math.sin(p.a) * 24 * dt, 4, 2); }
    this.beastStep(dt); this.stockStep(dt); this.wildStep(dt);
    Ambient.step(dt); for (const n of W.nodes) if (n.sh > 0) n.sh -= dt;
    this.near = P.dead || this.busy ? null : this.findNear(); if (!this.busy && !P.dead) { this.checkExit(); if (this.boss && !this.sealed && !this.fighting && !this.boss.dying && W.arenaV(P.x, P.y) < (W.def.sky ? 9 : .74) && this.time > .5) this.startBoss(); }
    UI.hud(dt);
  },
  checkExit() { const W = this.W, tx = this.P.x / TILE, ty = this.P.y / TILE; for (const e of W.def.exits) { const px = e.w === 1 ? 1 : .15, py = e.h === 1 ? 1.1 : .15; if (tx > e.x - px + .2 && tx < e.x + e.w + px - .2 && ty > e.y - py + .2 && ty < e.y + e.h + py - .2) { if (this.S.main < 1 || !this.reached(e.need)) { const cx = W.w * TILE / 2, cy = W.h * TILE / 2, a = Math.atan2(cy - this.P.y, cx - this.P.x); this.P.kx = Math.cos(a) * 170; this.P.ky = Math.sin(a) * 170; if (this.time > (this.warnT || 0)) { this.warnT = this.time + 2; UI.toast(this.S.main < 1 ? 'Hãy gặp trưởng thôn Bạch Lão trước' : `${MAPS[e.to].name} còn bị phong ấn`); Sound.sfx('cancel', .5); } } else this.go(e.to, e.at); return; } } },
  // ----- Dựng hình -----
  resize() {
    const cv = this.cv = $('#game'), dpr = Math.min(3, window.devicePixelRatio || 1), W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr); cv.width = W; cv.height = H; const land = W >= H; const k = Math.min(W / (land ? 370 : 225), H / (land ? 196 : 340)); this.hd = typeof UI !== 'undefined' && UI.set && UI.set.gfx === 'high'; this.sc = this.hd ? clamp(k, 1, 3) : k < 1.2 ? 1 : k < 2 ? 2 : Math.floor(k + .12); this.vw = Math.ceil(W / this.sc); this.vh = Math.ceil(H / this.sc); this.lo = this.lo || document.createElement('canvas'); this.lo.width = this.vw; this.lo.height = this.vh; this.g = this.lo.getContext('2d'); this.g.imageSmoothingEnabled = false; this.m = cv.getContext('2d'); this.m.imageSmoothingEnabled = false; this.dk = this.dk || document.createElement('canvas'); this.dk.width = this.vw; this.dk.height = this.vh; document.body.classList.toggle('port', !land);
  },
  render() {
    if (this.mode !== 'play' || !this.W) return; const g = this.g, W = this.W, P = this.P, vw = this.vw, vh = this.vh, mw = W.w * TILE, mh = W.h * TILE, T = performance.now() / 1000;
    let cx = Math.round(P.x) - (vw >> 1), cy = Math.round(P.y - 6) - (vh >> 1); cx = mw <= vw ? (mw - vw) >> 1 : clamp(cx, 0, mw - vw); cy = mh <= vh ? (mh - vh) >> 1 : clamp(cy, 0, mh - vh); if (this.shk > 0 && UI.set.shake !== false) { cx += Math.round(rand(-1, 1) * this.shk * .6); cy += Math.round(rand(-1, 1) * this.shk * .6); } this.cx = cx; this.cy = cy;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = W.def.sky ? W.def.sky[1] : '#0d2027'; g.fillRect(0, 0, vw, vh); g.setTransform(1, 0, 0, 1, -cx, -cy);
    const sx = clamp(cx, 0, mw), sy = clamp(cy, 0, mh), sw = Math.min(vw + 1, mw - sx), sh = Math.min(vh + 1, mh - sy); if (sw > 0 && sh > 0) g.drawImage(W.ground, sx, sy, sw, sh, sx, sy, sw, sh);
    const vis = (x, y, r = 24) => x > cx - r && x < cx + vw + r && y > cy - r && y < cy + vh + r;
    Ambient.ground(g, cx, cy, vw, vh, T); Vfx.render(g, true);
    if (this.farmPlots && this.farmPlots.length) { const S = this.S; for (const pl of this.farmPlots) { if (!vis(pl.x, pl.y, 20)) continue; const st = S.farm[pl.key], x = pl.tx * TILE, y = pl.ty * TILE; if (!st) { g.globalAlpha = .3; g.fillStyle = '#8a6a44'; g.fillRect(x + 1, y + 3, 14, 11); g.globalAlpha = 1; } else { g.fillStyle = st.wet ? '#4e3420' : '#6d4c2f'; g.fillRect(x, y + 2, 16, 13); g.fillStyle = st.wet ? '#3a2413' : '#553619'; for (let i = 0; i < 3; i++) g.fillRect(x + 1, y + 5 + i * 4, 14, 2); if (st.s === 'planted' && st.wet) { g.globalAlpha = .16; g.fillStyle = '#5cb8ff'; g.fillRect(x, y + 2, 16, 13); g.globalAlpha = 1; } } } }
    for (const e of W.def.exits) { if (!this.reached(e.need)) { const n = e.w === 1 ? e.h : e.w; for (let i = 0; i < n; i++) { const x = (e.x + (e.w > 1 ? i : 0)) * TILE + 8, y = (e.y + (e.h > 1 ? i : 0)) * TILE + 8; if (vis(x, y) && W.walk[W.i(Math.floor(x / TILE), Math.floor(y / TILE))]) drawStrip(g, 'fx/aura', 25, Math.floor(T * 9 + i) % 5, x, y - 4, { a: .75 }); } } }
    for (const z of this.zones) { const k = z.t / z.dur; if (z.line) { g.save(); g.translate(z.x, z.y); g.rotate(z.a); g.globalAlpha = .22; g.fillStyle = '#ff4a3d'; g.fillRect(0, -z.w / 2, z.len, z.w); g.globalAlpha = .38; g.fillRect(0, -z.w / 2, z.len * k, z.w); g.globalAlpha = .8; g.strokeStyle = '#ffd0a0'; g.lineWidth = 1; g.strokeRect(0, -z.w / 2, z.len, z.w); g.restore(); } else if (z.dur > .05) { g.save(); g.translate(Math.round(z.x), Math.round(z.y)); g.scale(1, .8); g.fillStyle = '#ff4a3d'; g.globalAlpha = .22; g.beginPath(); g.arc(0, 0, z.r, 0, TAU); g.fill(); g.globalAlpha = .4; g.beginPath(); g.arc(0, 0, z.r * k, 0, TAU); g.fill(); g.globalAlpha = .85; g.strokeStyle = '#ffd0a0'; g.beginPath(); g.arc(0, 0, z.r, 0, TAU); g.stroke(); g.restore(); } } g.globalAlpha = 1;
    const drawFx = f => { if (f.t < 0) return; const [fw, n, fps] = FX[f.k], i = Math.min(n - 1, Math.floor(f.t * fps)); if (f.flipY) { g.save(); g.translate(Math.round(f.x), Math.round(f.y)); g.rotate(f.rot || 0); g.scale(1, -1); g.drawImage(IMG['fx/' + f.k], i * fw, 0, fw, 32, -(fxContent('fx/' + f.k, fw, 32)[0] + fxContent('fx/' + f.k, fw, 32)[2] / 2) * f.s, -(fxContent('fx/' + f.k, fw, 32)[1] + fxContent('fx/' + f.k, fw, 32)[3] / 2) * f.s, fw * f.s, 32 * f.s); g.restore(); } else drawStrip(g, 'fx/' + f.k, fw, i, f.x, f.y, f); };
    for (const f of this.fxs) if (f.ground) drawFx(f);
    for (const p of this.portals) { Vfx.glow(g, p.x, p.y, 38 + Math.sin(T * 3) * 3, '#a05cff', .7); g.save(); g.translate(p.x, p.y); g.scale(1, .66); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { g.rotate(T * (1.2 + i * .7) * (i % 2 ? -1 : 1)); g.globalAlpha = .8; g.strokeStyle = ['#7a4aff', '#c08aff', '#ffffff'][i]; g.lineWidth = 3 - i; for (let q = 0; q < 3; q++) { g.beginPath(); g.arc(0, 0, 22 - i * 6, q * TAU / 3, q * TAU / 3 + 1.4); g.stroke(); } } g.restore(); g.globalAlpha = 1; drawStrip(g, 'fx/aura', 25, Math.floor(T * 10) % 5, p.x, p.y - 10, { s: 1.5, a: .7 }); }
    const L = []; for (const o of W.objs) if (o.x < cx + vw && o.x + o.w > cx && o.y < cy + vh && o.y + o.h > cy) L.push([o.base, () => g.drawImage(IMG[o.img], o.sx, o.sy, o.w, o.h, o.x, o.y, o.w, o.h)]);
    if (this.farmPlots && this.farmPlots.length) for (const pl of this.farmPlots) { const st = this.S.farm[pl.key]; if (st && st.s === 'planted' && vis(pl.x, pl.y, 20)) L.push([pl.y + 2, () => { const sg = this.cropStage(st); g.drawImage(IMG['farm/crop_' + st.c + '_' + sg], pl.tx * TILE, pl.ty * TILE - 5); if (sg >= 2 && Math.floor(T * 1.4 + pl.tx) % 3 === 0) drawStrip(g, 'fx/p_spark', 10, Math.floor(T * 9) % 7, pl.x + 5, pl.ty * TILE - 8); else if (!st.wet && this.S.wx !== 'rain') { g.fillStyle = Math.sin(T * 5 + pl.tx * 1.7) > 0 ? '#7fd0ff' : '#2f7fc0'; g.fillRect(pl.x - 1, pl.ty * TILE - 9, 2, 4); } }]); }
    for (const k in this.S.trees || {}) { const [mp, xy] = k.split(':'), [tx, ty] = xy.split(',').map(Number); if (mp !== this.S.map) continue; const x = tx * TILE + 8, y = ty * TILE + 16, t = this.S.trees[k], stg = this.treeStage(t); if (!vis(x, y, 22)) continue; L.push([y, () => { shadow(g, x, y); g.drawImage(IMG['farm/tree_' + t.k + '_' + stg], tx * TILE - 8, ty * TILE - 16); if (t.fruit > 0) { const im = IMG['item/' + TREES[t.k].fruit]; g.drawImage(im, 0, 0, 32, 32, Math.round(x - 7), Math.round(y - 42 + Math.sin(T * 4 + tx) * 1.5), 14, 14); } }]); }
    if (this.farmPlots) for (const pl of this.farmPlots) { const st = this.S.farm[pl.key]; if (st && st.spr && vis(pl.x, pl.y, 20)) L.push([pl.y + 4, () => { g.globalAlpha = .95; g.drawImage(IMG['item/sprinkler'], 0, 0, 32, 32, pl.tx * TILE + 2, pl.ty * TILE - 10, 12, 12); g.globalAlpha = 1; }]); }
    for (const w of this.wilds || []) if (vis(w.x, w.y)) L.push([w.y, () => { const bd = MOBS[w.kind] || {}, im = IMG[(bd.char ? 'char/' : 'mon/') + w.kind], s = Math.round(16 * (w.elite ? 1.4 : 1)), f = w.mv ? Math.floor(w.t * 7) % 4 : 0, y = w.y - (bd.ai === 'fly' ? 7 + Math.sin(w.t * 5) * 2 : 0); shadow(g, w.x, w.y, w.elite ? 1.4 : 1); if (w.elite) { g.globalAlpha = .5; drawStrip(g, 'fx/aura', 25, Math.floor(w.t * 10) % 5, w.x, y - 6, { s: 1.2 }); g.globalAlpha = 1; } g.drawImage(im, w.dir * 16, f * 16, 16, 16, Math.round(w.x - s / 2), Math.round(y - s + 3), s, s); if (w.aff >= w.need) drawStrip(g, 'fx/p_spark', 10, Math.floor(w.t * 9) % 7, w.x + 5, w.y - 20); }]);
    for (const p of W.pots) if (!p.broken && vis(p.x, p.y)) L.push([p.y, () => g.drawImage(IMG['tile/element'], 16, 0, 16, 16, p.x - 8, p.y - 13, 16, 16)]);
    for (const n of W.nodes) if (!n.gone && vis(n.x, n.y)) L.push([n.y, () => { const o = n.sh > 0 ? Math.round(rand(-1, 1)) : 0, im = IMG['item/' + n.kind]; shadow(g, n.x, n.y); if (n.kind === 'ore') { const t = W.def.oreT || [5, 14]; g.drawImage(IMG['tile/nature'], t[0] * 16, t[1] * 16, 16, 16, n.x - 8 + o, n.y - 14, 16, 16); } else g.drawImage(im, n.x - (im.width >> 1) + o, n.y - im.height + 2); if (Math.floor(T * 1.4 + n.x) % 4 === 0) drawStrip(g, 'fx/p_spark', 10, Math.floor(T * 9) % 7, n.x + 4, n.y - 11); }]);
    for (const c of W.chests) if (vis(c.x, c.y)) L.push([c.y, () => { shadow(g, c.x, c.y); g.drawImage(IMG['item/chest'], this.S.chests[c.id] ? 16 : 0, 0, 16, 16, c.x - 8, c.y - 14, 16, 16); if (!this.S.chests[c.id] && Math.floor(T * 1.2) % 3 === 0) drawStrip(g, 'fx/p_spark', 10, Math.floor(T * 9) % 7, c.x + 5, c.y - 13); }]);
    for (const n of this.npcs) if (vis(n.x, n.y)) L.push([n.y, () => { shadow(g, n.x, n.y); const im = IMG['char/' + n.char], rows = im.height > 32 ? 4 : 2, f = n.mv ? Math.floor(n.t * 7) % rows : 0; g.drawImage(im, n.dir * 16, f * 16, 16, 16, Math.round(n.x - 8), Math.round(n.y - 14), 16, 16); if (n.mark) { const e = IMG['ui/' + n.mark]; g.drawImage(e, Math.round(n.x - 7), Math.round(n.y - 29 + Math.sin(T * 4) * 1.5)); } }]);
    for (const p of this.pets) if (vis(p.x, p.y)) L.push([p.y, () => { shadow(g, p.x, p.y, .8); const im = IMG['animal/' + p.kind]; drawStrip(g, 'animal/' + p.kind, 16, Math.floor(p.t * (p.mv ? 7 : 2)) % 2, p.x, p.y - 6, { flip: Math.cos(p.a) < 0 }); if (p.lost) g.drawImage(IMG['ui/em_done'], Math.round(p.x - 7), Math.round(p.y - 28)); }]);
    for (const a of this.stock || []) if (vis(a.x, a.y)) L.push([a.y, () => { const D = STOCK[a.kind], sk = a.kind === 'chicken' && a.st.grow < D.need ? 'chick2' : a.kind, sc = a.kind === 'chicken' ? (a.st.grow >= D.need ? 1 : .8) : Math.min(1, .65 + (a.st.grow || 0) * .12); shadow(g, a.x, a.y, .8 * sc); drawStrip(g, 'animal/' + sk, 16, Math.floor(a.t * (a.mv ? 6 : 2)) % 2, a.x, a.y - 5, { flip: Math.cos(a.a) < 0, s: sc }); if (a.st.prod) { const im = IMG['item/' + D.prod]; g.globalAlpha = .95; g.drawImage(im, 0, 0, 32, 32, Math.round(a.x - 7), Math.round(a.y - 30 + Math.sin(T * 4 + a.x) * 1.5), 14, 14); g.globalAlpha = 1; } }]);
    for (const m of this.mobs) if (vis(m.x, m.y)) L.push([m.y, () => m.draw(g)]);
    if (this.beast && vis(this.beast.x, this.beast.y)) { const b = this.beast, bd = MOBS[b.kind] || {}; L.push([b.y, () => { const im = IMG[(bd.char ? 'char/' : 'mon/') + b.kind], s = Math.round(16 * (b.elite ? 1.5 : 1)), f = b.mv ? Math.floor(b.t * 7) % 4 : 0, y = b.y - (bd.ai === 'fly' ? 7 + Math.sin(b.t * 5) * 2 : 0); shadow(g, b.x, b.y, b.elite ? 1.5 : 1); g.drawImage(im, b.dir * 16, f * 16, 16, 16, Math.round(b.x - s / 2), Math.round(y - s + 3), s, s); }]); } if (this.boss) L.push([this.boss.y + (this.boss.id === 'dragon' ? 40 : 0), () => this.boss.draw(g)]); L.push([P.y, () => P.draw(g)]);
    for (const [x, y] of W.gates || []) if (W.gate[W.i(x, y)]) L.push([y * TILE + 12, () => drawStrip(g, 'fx/rockspike', 54, 5, x * TILE + 8, y * TILE, { s: .55 })]);
    for (const d of this.drops) L.push([d.y, () => { shadow(g, d.x, d.y, .7); const y = d.y - 5 - d.z - Math.sin(T * 4 + d.x) * 1.2; if (d.id === 'coin') drawStrip(g, 'item/coin', 10, Math.floor(T * 8 + d.x) % 4, d.x, y); else { const im = IMG['item/' + ((ITEMS[d.id] || {}).icon || d.id)]; g.drawImage(im, Math.round(d.x - im.width / 2), Math.round(y - im.height / 2)); } }]);
    if (this.autoTgt && !this.autoTgt.dead && vis(this.autoTgt.x, this.autoTgt.y)) { const t2 = this.autoTgt, yy = t2.y - 30 + Math.sin(T * 6) * 2; g.fillStyle = '#ff5a4a'; g.beginPath(); g.moveTo(t2.x - 4, yy); g.lineTo(t2.x + 4, yy); g.lineTo(t2.x, yy + 6); g.fill(); }
    L.sort((a, b) => a[0] - b[0]); for (const l of L) l[1](); for (const b of this.beams) Vfx.drawBeam(g, b, T); for (const s of this.shots) if (s.kind === 'dragon' || vis(s.x, s.y, 40)) s.draw(g); for (const f of this.fxs) if (!f.ground) drawFx(f); Vfx.render(g, false);
    for (const p of this.parts) { if (p.k === 'dustp') { g.globalAlpha = .4 * (1 - p.t / p.l); g.fillStyle = '#fff'; g.fillRect(Math.round(p.x - 1), Math.round(p.y - 1), 2, 2); g.globalAlpha = 1; } else drawStrip(g, 'fx/p_' + p.k, PART[p.k][0], (p.f + Math.floor(p.t * 10)) % PART[p.k][1], p.x, p.y, { a: Math.min(1, (p.l - p.t) * 4) }); }
    for (const e of this.emotes) g.drawImage(IMG['ui/' + e.k], Math.round(e.e.x - 7), Math.round(e.e.y - 28 * (e.e.s || 1) - Math.min(4, e.t * 30))); if (this.near) { const n = this.near.o, y = n.y - (this.near.kind === 'npc' ? 34 : 24) + Math.sin(T * 6) * 1.5; if (this.near.kind !== 'npc' || !n.mark) { g.fillStyle = '#0b1a1f'; g.beginPath(); g.moveTo(n.x - 5, y - 1); g.lineTo(n.x + 5, y - 1); g.lineTo(n.x, y + 6); g.fill(); g.fillStyle = '#ffe08a'; g.beginPath(); g.moveTo(n.x - 3, y); g.lineTo(n.x + 3, y); g.lineTo(n.x, y + 4); g.fill(); } }
    g.setTransform(1, 0, 0, 1, 0, 0); Ambient.screen(g, cx, cy, vw, vh, T);
    if (this.flash > 0) { g.globalAlpha = Math.min(.4, this.flash * 3); g.fillStyle = '#fff'; g.fillRect(0, 0, vw, vh); g.globalAlpha = 1; } if (this.red > 0 || this.S.hp < this.st.hp * .25) { const a = Math.max(this.red || 0, .16 + Math.sin(T * 6) * .06), q = g.createRadialGradient(vw / 2, vh / 2, vh * .35, vw / 2, vh / 2, vw * .62); q.addColorStop(0, 'rgba(200,30,30,0)'); q.addColorStop(1, `rgba(200,30,30,${a * 1.1})`); g.fillStyle = q; g.fillRect(0, 0, vw, vh); }
    const m = this.m, s = this.sc; m.imageSmoothingEnabled = !!this.hd; try { m.filter = this.hd ? 'saturate(1.16) contrast(1.06) brightness(1.03)' : 'none'; } catch (_) {} m.drawImage(this.lo, 0, 0, vw * s, vh * s); try { m.filter = 'none'; } catch (_) {}
    m.textAlign = 'center'; m.lineJoin = 'round'; const put = (t, x, y, c, z, a = 1) => { m.globalAlpha = a; m.font = `700 ${Math.round(z * s)}px Handjet`; m.lineWidth = Math.max(2, s * 1.6); m.strokeStyle = '#0b1a1f'; m.strokeText(t, x, y); m.fillStyle = c; m.fillText(t, x, y); m.globalAlpha = 1; };
    for (const n of this.npcs) if (dist(n, P) < 60) put(n.name, (n.x - cx) * s, (n.y - cy + 10) * s, '#ffe08a', 9); for (const q of this.mobs) if (q.affix && vis(q.x, q.y)) put(`${AFFIX[q.affix][0]} ${q.d.name}`, (q.x - cx) * s, (q.y - cy + 10) * s, AFFIX[q.affix][1], 8); for (const p of this.portals) if (vis(p.x, p.y)) put(p.name, (p.x - cx) * s, (p.y - cy + 26) * s, '#d9baff', 9); for (const w of this.wilds || []) if (dist(w, P) < 72 && vis(w.x, w.y)) put(`${MOBS[w.kind].name}${w.elite ? ' · Tinh anh' : ''} ${w.aff}/${w.need}`, (w.x - cx) * s, (w.y - cy + 10) * s, w.aff >= w.need ? '#ffb3d9' : '#ffe08a', 8); for (const t of this.texts) { const k = t.t / .9; put(t.s, (t.x - cx) * s, (t.y - cy - 16 * (1 - (1 - k) * (1 - k))) * s, t.c, 11 * t.k * (t.t < .08 ? .7 + t.t * 6 : 1), k > .7 ? (1 - k) / .3 : 1); }
    if (this.combo > 4 && this.comboT > 0) { const X = this.cv.width - 44 * s, Y = this.cv.height * .44, pop = this.comboT > 2.5 ? 1.25 : 1; put(this.combo, X, Y, this.combo > 40 ? '#ff7a3a' : this.combo > 18 ? '#ffd84d' : '#fff', 20 * pop, Math.min(1, this.comboT * 2)); put('liên kích', X, Y + 10 * s, '#b9e4ff', 8, Math.min(1, this.comboT * 2)); }
    if (this.fade > 0) { m.globalAlpha = this.fade; m.fillStyle = '#071318'; m.fillRect(0, 0, this.cv.width, this.cv.height); m.globalAlpha = 1; }
  },
  loop() { let last = performance.now(), ft = 0, fn = 0, bad = 0; const f = now => { const dt = Math.min(.034, (now - last) / 1000); if (this.mode === 'play' && !UI.open && now - last < 250) { ft += now - last; if (++fn === 90) { bad = ft / fn > 27 ? bad + 1 : 0; ft = fn = 0; if (bad >= 2 && !this.low() && (UI.set.gfx || 'auto') === 'auto') { this.slowGpu = true; UI.toast('Đã giảm hiệu ứng để game mượt hơn'); } } } last = now; Input.poll(); if (!this.manual) { this.step(dt); this.render(); } requestAnimationFrame(f); }; requestAnimationFrame(f); },
};
