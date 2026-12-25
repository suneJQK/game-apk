// ===== Công pháp chủ động và tuyệt kỹ =====
'use strict';
const around = (x, y, r) => G.foes().filter(m => Math.hypot(m.x - x, (m.y - y) * 1.15) < r + (m.r || 7));
const away = (m, x, y) => Math.atan2(m.y - y, m.x - x);

const CAST = {
  wave(P, mul, l) {
    const a = P.aim(150), el = ITEMS[G.S.eq.weapon].el || 'none'; P.atkT = P.atkDur = .22; P.atkA = a; Sound.sfx('launch', .7); Vfx.arc(P, a, 30, el, false, .22); G.shake(1.5);
    const go = (d, k, s) => G.shot({ kind: 'wave', el, x: P.x, y: P.y - 6, a: a + d, sp: 260, life: .62, r: 15 * s, s, mul: mul * k, good: true, pierce: true }); go(0, 1, 1); if (l >= 3) { go(-.3, .45, .75); go(.3, .45, .75); }
  },
  fire(P, mul) {
    P.poseT = .25; P.inv = Math.max(P.inv, .4); Sound.sfx('fire'); Sound.sfx('boom', .5); G.shake(5); const x = P.x, y = P.y - 3, R = 58; Vfx.scorch(x, y, 40);
    Vfx.sprite('fx/v_lotus', x, y, .62, Object.assign((k, t) => ({ s: .85 * easeOut(Math.min(1, k * 1.7)), rot: t * 2.2, sy: .8, a: .75 * (1 - k * k) }), { ground: true })); Vfx.ring(x, y, 72, '#ff6a2a', { w: 9 }); Vfx.ring(x, y, 46, '#ffd36a', { delay: .1 });
    for (let w = 0; w < 2; w++) for (let i = 0; i < 9; i++) { const a = (i + w * .5) / 9 * TAU, q = 26 + w * 22; G.fx('flam', x + Math.cos(a) * q, y - 6 + Math.sin(a) * q * .8, { delay: .03 + w * .09, s: 1.15 }); } G.part('fire', x, y - 8, 10);
    for (const m of around(x, y, R)) G.hit(m, mul, { kb: 260, ang: away(m, x, y), burn: true, el: 'fire' });
  },
  step(P, mul) {
    const a = P.aim(130), x0 = P.x, y0 = P.y, el = ITEMS[G.S.eq.weapon].el || 'none', c = ELEM[el][0]; P.inv = Math.max(P.inv, .5); Sound.sfx('dash'); Sound.sfx('slash3', .7); let d = 0; for (; d < 118; d += 4) { const x = P.x, y = P.y; if (G.W.move(P, Math.cos(a) * 4, Math.sin(a) * 4, 4, 3) && Math.hypot(P.x - x, P.y - y) < 1.5) break; if (d % 16 === 0) P.ghost.push({ x: P.x, y: P.y, t: .16 + d / 420, dir: P.dir }); }
    const x1 = P.x, y1 = P.y, L = Math.hypot(x1 - x0, y1 - y0) || 1, seen = G.foes().filter(m => { const u = clamp(((m.x - x0) * (x1 - x0) + (m.y - y0) * (y1 - y0)) / (L * L), 0, 1); return Math.hypot(m.x - lerp(x0, x1, u), m.y - lerp(y0, y1, u)) < 20 + (m.r || 7); });
    Vfx.add(.3, (g, k) => { g.globalCompositeOperation = 'lighter'; g.translate((x0 + x1) / 2, (y0 + y1) / 2 - 6); g.rotate(a); g.globalAlpha = 1 - k; for (const [w, q] of [[16, c], [5, '#fff']]) { g.fillStyle = q; const h = w * (1 - k); g.beginPath(); g.moveTo(-L / 2 - 8, 0); g.lineTo(L * .2, -h / 2); g.lineTo(L / 2 + 14, 0); g.lineTo(L * .2, h / 2); g.fill(); } });
    P.atkT = P.atkDur = .2; P.atkA = a; seen.forEach((m, i) => { for (const n of [0, 1]) G.later(.1 + i * .03 + n * .11, () => { if (m.dead) return; Vfx.slashLine(m.x, m.y - 7, a + (n ? .8 : -.8), 24, c); G.hit(m, mul / 2, { kb: n ? 120 : 0, ang: a, el }); }); }); if (seen.length) { G.stop = .05; G.shake(3); }
  },
  thunder(P, mul) {
    P.poseT = .3; Sound.sfx('magic'); Vfx.rune(P.x, P.y, 26, '#a8b8ff', .6, P); const L = G.foes().filter(m => dist(P, m) < 155).sort((a, b) => dist(P, a) - dist(P, b)).slice(0, 6); if (!L.length) L.push({ x: P.x + Math.cos(P.ang) * 40, y: P.y + Math.sin(P.ang) * 40, fake: true });
    G.flash = .12; let pv = null; L.forEach((m, i) => { const q = pv; pv = m; G.later(.08 + i * .07, () => { Sound.sfx('boom2', .5); G.bolt(m.x, m.y); G.shake(4); if (q) Vfx.lightning(q.x, q.y - 6, m.x, m.y - 6, '#8fb4ff', .22, 3); if (!m.fake && !m.dead) G.hit(m, mul, { stun: 1.3, el: 'thunder' }); }); });
  },
  ice(P, mul) {
    P.poseT = .3; Sound.sfx('magic'); Sound.sfx('spirit', .5); const x = P.x, y = P.y; Vfx.rune(x, y, 30, '#8fe0ff', .7);
    for (let w = 1; w <= 3; w++) G.later(w * .1, () => { const R = w * 27, n = 4 + w * 4; Sound.sfx('magic', .35, 1 + w * .12); Vfx.ring(x, y, R + 12, '#4aa8e0', { dur: .35, w: 3 }); G.shake(2); for (let i = 0; i < n; i++) { const a = (i + w * .3) / n * TAU; G.fx('iceb', x + Math.cos(a) * R, y - 8 + Math.sin(a) * R * .78, { s: .85 + w * .1, delay: rand(0, .05) }); } for (const m of around(x, y, R + 13)) if (!m.dead && !(m.iceId === P.castN)) { m.iceId = P.castN; G.hit(m, mul, { stun: 1.7, freeze: true, el: 'ice' }); } });
  },
  guard(P, mul) { P.poseT = .25; Sound.sfx('power'); const h = Math.round(G.st.hp * (.22 + .05 * mul)); P.shield = { hp: h, max: h, t: 6, mul }; Vfx.ring(P.x, P.y - 4, 40, '#ffc84a'); Vfx.rune(P.x, P.y, 24, '#ffc84a', .8, P); G.fx('shieldy', P.x, P.y - 8, { s: 1.4, follow: P }); },
  dragon(P, mul) {
    const a = P.aim(200); P.poseT = .4; Sound.sfx('magic2'); Sound.sfx('alert', .4, .6); G.shake(5); Vfx.rune(P.x, P.y, 34, '#5ce0ff', .9); Vfx.ring(P.x, P.y, 60, '#5ce0ff');
    G.shot({ kind: 'dragon', x: P.x, y: P.y - 10, a, sp: 190, life: 4.2, r: 15, mul, good: true, pierce: true, home: true, turn: 5, rehit: .32, ghost: true, trail: [] });
  },
  swords(P, mul) {
    P.poseT = .35; Sound.sfx('magic2'); Sound.sfx('spirit', .6); const el = ITEMS[G.S.eq.weapon].el || 'none'; Vfx.rune(P.x, P.y, 32, ELEM[el][0], 1.2, P); G.fx('aura', P.x, P.y - 8, { s: 1.4 }); for (let i = 0; i < 12; i++) G.shot({ kind: 'sword', el, x: P.x, y: P.y - 10, a: i / 12 * TAU, orbit: .45 + i * .06, oi: i, sp: 290, life: 2.6, r: 7, mul, good: true, home: true });
  },
};
function shieldBreak(P) { const s = P.shield; P.shield = null; if (!s) return; Sound.sfx('boom', .6); G.shake(5); Vfx.ring(P.x, P.y, 74, '#ffc84a', { w: 11, fill: true }); G.fx('shieldy', P.x, P.y - 8, { s: 2 }); for (const m of around(P.x, P.y, 60)) G.hit(m, s.mul, { kb: 240, ang: away(m, P.x, P.y), el: 'gold' }); }

// ----- Tuyệt kỹ riêng của từng nhân vật, dùng khi nộ khí đầy -----
const ULT = {
  SamuraiBlue(P) {
    const L = G.vw + 260; Sound.sfx('alert', .5, .6); for (let n = 0; n < 3; n++) G.later(n * .42, () => {
      const f = n % 2, y = P.y - 10 + [0, -34, 30][n], x0 = P.x, d = f ? -1 : 1; Sound.sfx('slash3'); Sound.sfx('launch', .8, .8); G.shake(7);
      Vfx.sprite('fx/v_dragon', x0, y, .7, (k) => ({ x: x0 + d * lerp(-L / 2, L / 2, k), y: y + Math.sin(k * 7) * 10, s: 1.25, flip: !!f, a: Math.min(1, (1 - k) * 4) }));
      G.foes().filter(m => Math.abs(m.x - P.x) < G.vw * .55 && Math.abs(m.y - P.y) < G.vh * .55).forEach((m, i) => { for (let q = 0; q < 2; q++) G.later(.14 + (i % 6) * .035 + q * .12, () => { if (m.dead) return; Vfx.slashLine(m.x, m.y - 8, rand(0, Math.PI), 34, '#5ce0ff'); G.hit(m, 1.35, { stun: .5, el: 'none', ult: true }); }); });
    }); P.inv = Math.max(P.inv, 1.8); P.poseT = 1.1;
  },
  SorcererBlack(P) {
    P.inv = Math.max(P.inv, 2.6); P.poseT = .5; Sound.sfx('fire'); Vfx.scorch(P.x, P.y, 90); const lotus = Object.assign((k, t) => ({ x: P.x, y: P.y, s: 2 * easeOut(Math.min(1, k * 3)) * (1 + Math.sin(t * 14) * .03), rot: t * 1.5, sy: .8, a: Math.min(1, (1 - k) * 4) * .95 }), { ground: true }); Vfx.sprite('fx/v_lotus', P.x, P.y, 2.5, lotus);
    for (let n = 0; n < 9; n++) G.later(.15 + n * .26, () => { const x = P.x, y = P.y; Sound.sfx(n % 2 ? 'fire' : 'boom', .4); G.shake(3); Vfx.ring(x, y, 120, n % 2 ? '#ff4a3a' : '#ffb04a', { w: 9, r0: 20 }); for (let i = 0; i < 7; i++) { const a = n * .5 + i / 7 * TAU, q = rand(40, 105); G.fx(i % 3 ? 'flam' : 'explosion', x + Math.cos(a) * q, y - 6 + Math.sin(a) * q * .8, { s: 1.2 }); } G.part('fire', x, y - 6, 4); for (const m of around(x, y, 116)) G.hit(m, .95, { burn: true, kb: 30, ang: away(m, x, y), el: 'fire', ult: true }); });
  },
  Monk2(P) {
    P.inv = Math.max(P.inv, 1.8); P.poseT = .9; const T = P.target(190), x = T ? T.x : P.x + Math.cos(P.ang) * 60, y = T ? T.y : P.y + Math.sin(P.ang) * 60; Sound.sfx('power'); Vfx.rune(x, y, 80, '#ffc84a', 1.2);
    Vfx.sprite('fx/v_palm', x, y, 1.15, k => { const q = Math.min(1, k / .5), e = q * q; return { y: y - 20 - 190 * (1 - e), s: lerp(2.6, 1.35, e), a: k < .5 ? .5 + q * .5 : 1 - (k - .5) * 2, sy: k < .5 ? 1 : .8 }; });
    G.later(.57, () => { Sound.sfx('boom'); Sound.sfx('impact'); G.shake(14); G.flash = .16; G.stop = .1; Vfx.scorch(x, y, 70, '#3a2410'); for (let i = 0; i < 3; i++) Vfx.ring(x, y, 90 + i * 34, i % 2 ? '#fff0b0' : '#ffb52e', { delay: i * .08, w: 14, fill: !i }); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; G.fx('rockspike', x + Math.cos(a) * 74, y - 14 + Math.sin(a) * 58, { s: .75, delay: .04 + i * .012 }); } for (const m of around(x, y, 105)) G.hit(m, 8, { stun: 3, kb: 120, ang: away(m, x, y), el: 'gold', ult: true }); const h = Math.round(G.st.hp * .3); G.S.hp = Math.min(G.st.hp, G.S.hp + h); G.text(P.x, P.y - 20, '+' + h, '#8ff0a0'); });
  },
};

// ===== Vạn Yêu Tháp: từng tầng một, cứ 5 tầng gặp một trùm =====
const Tower = {
  on: false, f: 0, best() { return G.S.tower || 0; }, lvl(f) { return Math.min(60, 4 + Math.round(f * 1.15)); },
  REWARD: { 5: 'o_fox', 10: 'b_phoenix', 15: 'g_red', 20: 'b_swords' },
  enter() { this.on = true; this.f = Math.floor(this.best() / 5) * 5; this.wait = 1.6; this.state = 'rest'; },
  leave() { this.on = false; },
  spawn() {
    const f = ++this.f, l = this.lvl(f); this.state = 'fight'; G.portals = []; UI.banner('Tầng ' + f, f % 5 ? '' : 'Thủ hộ tháp xuất hiện'); Sound.sfx('alert', .5);
    if (f % 5 === 0) { const id = ['slime', 'racoon', 'frog', 'flame'][(f / 5 - 1) % 4], b = G.boss = new Boss(id, l); G.fx('explosion', b.x, b.y - 14, { s: 2.4 }); Vfx.ring(b.x, b.y, 90, ELEM[b.b.el][0]); return; }
    const pool = Object.keys(MOBS).slice(0, Math.min(Object.keys(MOBS).length, 8 + f * 2)), kinds = [pick(pool), pick(pool), pick(pool)], n = Math.min(12, 4 + Math.floor(f * .4)), R = G.W.def.rooms[0];
    for (let i = 0; i < n; i++) { const m = new Mob(kinds[i % 3], l, R, i === 0 && f > 2); if (dist(m, G.P) < 60) { m.x = R[0] * TILE + (R[0] * TILE - G.P.x); m.y = R[1] * TILE + (R[1] * TILE - G.P.y); if (G.W.hitBox(m.x, m.y)) { m.x = R[0] * TILE; m.y = R[1] * TILE; } } m.angry = true; m.noRespawn = true; G.fx('smoke', m.x, m.y - 6); G.mobs.push(m); }
  },
  cleared() {
    const f = this.f, S = G.S, first = f > this.best(); this.state = 'rest'; this.wait = 3; S.tower = Math.max(this.best(), f); const c = 20 + f * 14; G.give('coin', c); if (f % 3 === 0) G.give('ore', 1 + Math.floor(f / 6)); if (f % 5 === 0) G.give('exp', 1);
    if (first && this.REWARD[f]) G.give(this.REWARD[f], 1); UI.banner(`Vượt tầng ${f}`, first && this.REWARD[f] ? 'Nhận ' + ITEMS[this.REWARD[f]].name : 'Bước vào cổng để rời tháp'); Sound.sfx('success', .7); G.S.hp = Math.min(G.st.hp, G.S.hp + G.st.hp * .2); G.setPortals(); G.save(); UI.quest();
  },
  step(dt) { if (!this.on || G.P.dead || G.busy) return; if (this.state === 'rest') { this.wait -= dt; if (this.wait <= 0) this.spawn(); } else if (!G.mobs.length && !G.boss) this.cleared(); },
};
