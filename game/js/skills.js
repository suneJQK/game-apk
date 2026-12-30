// ===== Công pháp chủ động và tuyệt kỹ =====
'use strict';
const around = (x, y, r) => G.foes().filter(m => Math.hypot(m.x - x, (m.y - y) * 1.15) < r + (m.r || 7));
const away = (m, x, y) => Math.atan2(m.y - y, m.x - x);

const CAST = {
  wave(P, mul, l) {
    const a = P.aim(150), el = ITEMS[G.S.eq.weapon].el || 'none'; P.atkT = P.atkDur = .22; P.atkA = a; Sound.sfx('swordwave', .9); G.fx('pfx_double-slash', P.x, P.y - 8, { rot: a, s: 30 + l * 2 / 45 }); G.fx('pfx_ripples', P.x + Math.cos(a) * 18, P.y - 6 + Math.sin(a) * 18, { life: 0.5, s: 1.05, }); G.fx('pfx_hit-spark', P.x + Math.cos(a) * 14, P.y - 6 + Math.sin(a) * 14 - 6, { s: 4 + l * 2 / 10 }); G.fx('pfx_sword-slash', P.x + Math.cos(a) * 14, P.y - 6 + Math.sin(a) * 14, { s: .8 }); G.fx('pfx_sword-slash', P.x + Math.cos(a) * 20, P.y - 18 + Math.sin(a) * 20, { s: .6 }); G.shake(1.5);
    const go = (d, k, s) => G.shot({ kind: 'wave', el, x: P.x, y: P.y - 6, a: a + d, sp: 260 + l * 8, life: .62 + l * .03, r: 15 * s * (1 + l * .04), s, mul: mul * k, good: true, pierce: true }); go(0, 1, 1); if (l >= 3) { go(-.3, .45, .75); go(.3, .45, .75); } if (l >= 5) { go(-.55, .35, .6); go(.55, .35, .6); }
  },
  fire(P, mul, l) {
    P.poseT = .25; P.inv = Math.max(P.inv, .4); Sound.sfx('fire'); Sound.sfx('foxfire', .7); G.shake(5); const x = P.x, y = P.y - 3, R = 58 + l * 5; G.fx('pfx_poof', x, y - 2, { life: 0.7, s: 40 + l * 3 / 60, });
    G.fx('pfx_fire-ring', x, y - 2, { life: 0.7, s: 1.55, }); G.fx('pfx_spirit-flame', x, y - 6, { life: 0.9, s: 1.25, }); G.fx('pfx_ripples', x, y - 4, { life: 0.5, s: 72 + l * 5 / 70, }); G.fx('pfx_ripples', x, y - 4, { life: 0.5, s: 46 + l * 4 / 70, });
    const NW = 2 + (l >= 4 ? 1 : 0), NF = 9 + l; for (let w = 0; w < NW; w++) for (let i = 0; i < NF; i++) { const a = (i + w * .5) / NF * TAU, q = 26 + w * (20 + l * 2); G.fx('pfx_fireball', x + Math.cos(a) * q, y - 6 + Math.sin(a) * q * .8, { life: 0.7, delay: .03 + w * .09, s: 1.15, }); } G.part('fire', x, y - 8, 10 + l * 3); G.fx('pfx_spirit-flame', x, y - 6, { life: 0.9, s: 1.2, }); G.fx('pfx_fireball', x, y - 6, { life: 0.7, s: 1.3, }); G.fx('pfx_plasma-ball', x, y - 4, { life: 0.8, s: 1.35, }); G.fx('pfx_meteor', x, y - 10, { life: 0.8, s: .8, });
    for (const m of around(x, y, R)) G.hit(m, mul, { kb: 260, ang: away(m, x, y), burn: true, el: 'fire' });
  },
  step(P, mul, l) {
    const a = P.aim(130), x0 = P.x, y0 = P.y, el = ITEMS[G.S.eq.weapon].el || 'none', c = ELEM[el][0]; P.inv = Math.max(P.inv, .5); Sound.sfx('dash'); Sound.sfx('shing', .8); let d = 0; for (; d < 118 + l * 7; d += 4) { const x = P.x, y = P.y; if (G.W.move(P, Math.cos(a) * 4, Math.sin(a) * 4, 4, 3) && Math.hypot(P.x - x, P.y - y) < 1.5) break; if (d % 16 === 0) P.ghost.push({ x: P.x, y: P.y, t: .16 + d / 420, dir: P.dir }); }
    const x1 = P.x, y1 = P.y, L = Math.hypot(x1 - x0, y1 - y0) || 1, seen = G.foes().filter(m => { const u = clamp(((m.x - x0) * (x1 - x0) + (m.y - y0) * (y1 - y0)) / (L * L), 0, 1); return Math.hypot(m.x - lerp(x0, x1, u), m.y - lerp(y0, y1, u)) < 20 + (m.r || 7); });
    G.fx('pfx_sword-slash', (x0 + x1) / 2, (y0 + y1) / 2 - 6, { rot: a, s: L / 40 });
    P.atkT = P.atkDur = .2; P.atkA = a; G.fx('pfx_sword-slash', P.x, P.y - 6, { s: 1 }); G.fx('pfx_sword-slash', P.x, P.y - 18, { s: .75 }); G.fx('pfx_spin-slash', x0, y0 - 6, { s: .8 }); const NH = l >= 5 ? 4 : l >= 3 ? 3 : 2; seen.forEach((m, i) => { for (let n = 0; n < NH; n++) G.later(.1 + i * .03 + n * .1, () => { if (m.dead) return; G.fx('pfx_sword-slash', m.x, m.y - 7 - 8, { rot: a + (n % 2 ? .8 : -.8) + (n > 1 ? .5 : 0), s: 24 + l * 2 / 40 }); G.hit(m, mul / NH * (n ? .9 : 1.25), { kb: n ? 120 : 0, ang: a, el }); }); }); if (seen.length) { G.stop = .05; G.shake(3); }
  },
  thunder(P, mul, l) {
    P.poseT = .3; Sound.sfx('magic'); G.fx('pfx_magic-circle-cast', P.x, P.y - 4, { life: 0.7, s: 26 + l * 2 / 40, follow: P, }); const NT = 6 + (l >= 2 ? 1 : 0) + (l >= 4 ? 2 : 0), L = G.foes().filter(m => dist(P, m) < 155 + l * 6).sort((a, b) => dist(P, a) - dist(P, b)).slice(0, NT); if (!L.length) L.push({ x: P.x + Math.cos(P.ang) * 40, y: P.y + Math.sin(P.ang) * 40, fake: true });
    G.flash = .12; let pv = null; L.forEach((m, i) => { const q = pv; pv = m; G.later(.08 + i * .07, () => { Sound.sfx('boom2', .5); G.bolt(m.x, m.y); G.fx('pfx_lightning-strike', m.x, m.y - 6, { life: 0.45, s: .85, }); G.fx('pfx_sword-slash', m.x, m.y - 18, { s: .8 }); if (!i) G.fx('pfx_plasma-ball', m.x, m.y - 6, { life: 0.8, s: 1.05, }); G.shake(4); if (q) G.fx('pfx_lightning-strike', q.x, q.y - 6 - 6, { life: 0.45, s: 1.1, }); if (!m.fake && !m.dead) G.hit(m, mul, { stun: 1.3 + l * .15, el: 'thunder' }); }); });
  },
  ice(P, mul, l) {
    P.poseT = .3; Sound.sfx('icecrystal', .85); Sound.sfx('magic', .35); const x = P.x, y = P.y; G.fx('pfx_magic-circle-cast', x, y - 4, { life: 0.7, s: 30 + l * 2 / 40, }); G.fx('pfx_frost-nova', x, y - 6, { life: 0.9, s: 1.2, }); G.later(.34, () => G.fx('pfx_frost-nova', x, y - 4, { life: 0.9, s: 1.3, }));
    for (let w = 1; w <= 3 + (l >= 5 ? 1 : 0); w++) G.later(w * .1, () => { const R = w * (27 + l * 2), n = 4 + w * 4 + l; Sound.sfx('magic', .35, 1 + w * .12); G.fx('pfx_ripples', x, y - 4, { life: 0.5, s: R + 12 / 70, }); G.shake(2); for (let i = 0; i < n; i++) { const a = (i + w * .3) / n * TAU; G.fx('pfx_ice-crystal', x + Math.cos(a) * R, y - 8 + Math.sin(a) * R * .78, { life: 0.8, s: .85 + w * .1, delay: rand(0, .05), }); if (i % 4 === 0) G.fx('pfx_sword-slash', x + Math.cos(a) * R, y - 14 + Math.sin(a) * R * .78, { s: .6, delay: rand(0, .05) }); } for (const m of around(x, y, R + 13)) if (!m.dead && !(m.iceId === P.castN)) { m.iceId = P.castN; G.hit(m, mul, { stun: 1.7 + l * .15, freeze: true, el: 'ice' }); } });
  },
  guard(P, mul, l) { P.poseT = .25; Sound.sfx(G.S.hero === 'Monk2' ? 'bell' : 'shieldrise', .8); const h = Math.round(G.st.hp * (.22 + .05 * mul)); P.shield = { hp: h, max: h, t: 6 + l * .5, mul, r: 60 + l * 5 }; G.fx('pfx_ripples', P.x, P.y - 4 - 4, { life: 0.5, s: 40 + l * 3 / 70, }); G.fx('pfx_magic-circle-cast', P.x, P.y - 4, { life: 0.7, s: 24 + l * 2 / 40, follow: P, }); G.fx('pfx_divine-shield', P.x, P.y - 8, { life: 1.4, s: 1.4 + l * .12, follow: P, }); G.fx('pfx_bubbles', P.x, P.y - 8, { life: 1.0, s: 1.1, }); if (G.S.hero === 'Monk2') G.fx('pfx_feather-burst', P.x, P.y - 8, { life: 0.9, s: 1.1, }); else { G.fx('pfx_healing-bloom', P.x, P.y - 2, { life: 0.9, s: 1.05, follow: P, }); G.fx('pfx_spirit-flame', P.x, P.y - 6, { life: 0.9, s: .9, }); } },
  dragon(P, mul, l) {
    const a = P.aim(200); P.poseT = .4; Sound.sfx('dchant', .8); Sound.sfx('droar', .85); G.shake(5); G.fx('pfx_magic-circle-cast', P.x, P.y - 4, { life: 0.7, s: 34 + l * 2 / 40, }); G.fx('pfx_ripples', P.x, P.y - 4, { life: 0.5, s: 60 + l * 4 / 70, }); G.fx('pfx_ripples', P.x, P.y - 8, { life: 0.5, s: 1.3, }); G.fx('pfx_plasma-ball', P.x, P.y - 8, { life: 0.8, s: 1.15, });
    G.shot({ kind: 'dragon', x: P.x, y: P.y - 10, a, sp: 190 + l * 6, life: 4.2 + l * .3, r: 15 + l, mul, good: true, pierce: true, home: true, turn: 5, rehit: .32, ghost: true, trail: [] });
    if (l >= 4) G.later(.55, () => { Sound.sfx('droar', .5, 1.25); G.shot({ kind: 'dragon', x: P.x, y: P.y - 10, a: a + .7, sp: 200, life: 3.4, r: 15, mul: mul * .7, good: true, pierce: true, home: true, turn: -5, rehit: .32, ghost: true, trail: [] }); });
  },
  swords(P, mul, l) {
    P.poseT = .35; Sound.sfx('swordring', .9); Sound.sfx('magic2', .3); const el = ITEMS[G.S.eq.weapon].el || 'none'; G.fx('pfx_magic-circle-cast', P.x, P.y - 4, { life: 0.7, s: 32 + l * 2 / 40, follow: P, }); G.fx('pfx_halo', P.x, P.y - 8, { life: 1.2, s: 1.4 + l * .1, }); G.fx('pfx_spin-slash', P.x, P.y - 6, { s: 1.25 }); G.fx('pfx_sword-slash', P.x, P.y - 12, { s: 1.3 }); G.fx('pfx_plasma-ball', P.x, P.y - 6, { life: 0.8, s: .9, }); const NS = 12 + l * 2; for (let i = 0; i < NS; i++) G.shot({ kind: 'sword', el, x: P.x, y: P.y - 10, a: i / NS * TAU, orbit: .45 + i * .06, oi: i, sp: 290 + l * 6, life: 2.6 + l * .2, r: 7, mul, good: true, home: true });
  },
  kiemvu(P, mul, l) {
    P.poseT = .3; Sound.sfx('shing', .85); Sound.sfx('launch', .45); const el = ITEMS[G.S.eq.weapon].el || 'none'; G.fx('pfx_ripples', P.x, P.y - 4, { life: 0.5, s: 30 + l * 3 / 70, });
    const N = 8 + l * 2, W = 1 + (l >= 3 ? 1 : 0);
    for (let w = 0; w < W; w++) G.later(w * .2, () => { Sound.sfx('slash3', .5); G.fx('pfx_sword-slash', P.x, P.y - 6, { s: 1.15 }); G.fx('pfx_ripples', P.x, P.y - 6, { life: 0.5, s: 1.1, }); G.fx('pfx_spin-slash', P.x, P.y - 6, { s: 1.3 }); G.fx('pfx_plasma-ball', P.x, P.y - 6, { life: 0.8, s: .8, }); G.fx('pfx_sword-slash', P.x, P.y - 14, { s: .8 }); for (let i = 0; i < N; i++) G.shot({ kind: 'sword', el, x: P.x, y: P.y - 8, a: i / N * TAU + w * .35 + rand(-.05, .05), sp: 250, life: 1.1, r: 8, mul, good: true, pierce: true }); });
  },
  kiemtran(P, mul, l) {
    P.poseT = .4; Sound.sfx('swordring', .5, 1.2); const T = P.target(230), cx = T ? T.x : P.x + Math.cos(P.ang) * 110, cy = T ? T.y : P.y + Math.sin(P.ang) * 110;
    G.fx('pfx_magic-circle-cast', cx, cy - 4, { life: 0.7, s: 44 / 40, }); G.fx('pfx_ripples', cx, cy - 4, { life: 0.5, s: 84 / 70, });
    const NS = 2 + l;
    for (let i = 0; i < NS; i++) G.later(i * .13, () => { const a = rand(0, TAU), q = rand(0, 58), x = cx + Math.cos(a) * q, y = cy + Math.sin(a) * q * .8; Sound.sfx('slash3', .4, rand(1, 1.5)); G.fx('pfx_sword-slash', x, y - 14 - 8, { rot: Math.PI / 2, s: 30 / 40 }); G.fx('pfx_sword-slash', x, y - 8, { s: .85 }); G.fx('pfx_sword-slash', x, y - 16, { s: .95 }); if (i % 3 === 0) G.fx('pfx_plasma-ball', x, y - 6, { life: 0.8, s: .6, }); G.fx('pfx_hit-spark', x, y - 6 - 6, { s: 5 / 10 }); for (const m of around(x, y, 36)) G.hit(m, mul * .55, { kb: 60, ang: a, el: 'water' }); });
  },
  hohon(P, mul, l) {
    P.poseT = .3; Sound.sfx('foxcry', .7); Sound.sfx('fire', .45); G.fx('pfx_hit-spark', P.x, P.y - 8 - 6, { s: 8 / 10 }); G.fx('pfx_spirit-flame', P.x, P.y - 6, { life: 0.9, s: 1.1, }); G.fx('pfx_spirit-flame', P.x, P.y - 6, { life: 0.9, s: 1.2, }); G.fx('pfx_bubbles', P.x, P.y - 8, { life: 1.0, s: 1.1, });
    const N = 3 + l; for (let i = 0; i < N; i++) G.later(i * .13, () => { Sound.sfx('launch', .6, 1.2); G.fx('pfx_fireball', P.x, P.y - 6, { life: 0.7, s: .6, }); G.shot({ kind: 'fireball', el: 'fire', x: P.x, y: P.y - 8, a: P.ang + (i % 2 ? .5 : -.5) + rand(-.15, .15), sp: 205, life: 3, r: 10, mul, good: true, home: true, turn: 6 }); });
  },
  miam(P, mul, l) {
    P.poseT = .35; Sound.sfx('foxchime', .85); Sound.sfx('spirit', .3); const x = P.x, y = P.y; G.fx('pfx_magic-circle-cast', x, y - 4, { life: 0.7, s: 30 / 40, }); G.shake(3); G.fx('pfx_spirit-flame', x, y - 4, { life: 0.9, s: 1.3, }); G.fx('pfx_bubbles', x, y - 6, { life: 1.0, s: 1.5, }); G.fx('pfx_healing-bloom', x, y - 2, { life: 0.9, s: .95, follow: P, });
    for (let w = 1; w <= 3; w++) G.later(w * .12, () => { const R = 34 + w * 24 + l * 3; Sound.sfx('magic', .35, .8 + w * .15); G.fx('pfx_ripples', x, y - 4, { life: 0.5, s: R / 70, }); G.fx('pfx_bubbles', x, y - 6, { life: 1.0, s: 1.15, }); G.fx('pfx_spirit-flame', x, y - 6, { life: 0.9, s: .9, }); G.fx('pfx_magic-circle-cast', x, y - 4, { life: 0.7, s: R * .55 / 40, }); for (const m of around(x, y, R)) if (!m.dead) G.hit(m, mul * .55, { stun: 1 + w * .3 + l * .12, el: 'dark' }); });
  },
  saobang(P, mul, l) {
    P.poseT = .45; Sound.sfx('meteorfall', .8); G.fx('pfx_magic-circle-cast', P.x, P.y - 4, { life: 0.7, s: 36 + l * 2 / 40, follow: P, }); G.shake(5);
    const T = P.target(230), cx = T ? T.x : P.x + Math.cos(P.ang) * 120, cy = T ? T.y : P.y + Math.sin(P.ang) * 110, N = 3 + l;
    for (let i = 0; i < N; i++) G.later(i * .16, () => { const foes = around(cx, cy, 130), m = foes.length ? pick(foes) : null, x = m ? m.x + rand(-8, 8) : cx + rand(-40, 40), y = m ? m.y : cy + rand(-26, 26); Sound.sfx('boom', .5); G.shake(4); G.fx('pfx_firework-burst', x, y - 14, { life: 0.9, s: 1.3, }); G.fx('pfx_big-explosion', x, y - 8, { life: 0.8, s: 1.3, }); G.fx('pfx_plasma-ball', x, y - 8, { life: 0.8, s: .9, }); G.fx('pfx_meteor', x, y - 20, { life: 0.8, s: 1.05, }); G.fx('pfx_ripples', x, y - 4, { life: 0.5, s: 46 / 70, }); G.fx('pfx_blunt-hit', x, y - 6, { s: 1.1 }); for (const q of around(x, y, 52)) if (!q.dead) G.hit(q, mul, { kb: 200, ang: away(q, x, y), el: 'fire' }); });
  },
  bangvu(P, mul, l) {
    P.poseT = .4; Sound.sfx('magic'); Sound.sfx('spirit', .5, 1.2); const x = P.x, y = P.y; G.fx('pfx_magic-circle-cast', x, y - 4, { life: 0.7, s: 34 + l * 2 / 40, follow: P, });
    const W = 2 + (l >= 4 ? 1 : 0) + (l >= 6 ? 1 : 0);
    for (let w = 1; w <= W; w++) G.later(w * .14, () => { const R = w * (30 + l * 3), nn = 5 + w * 3 + l; Sound.sfx('magic', .4, .8 + w * .15); G.fx('pfx_ripples', x, y - 4, { life: 0.5, s: R / 70, }); G.fx('pfx_frost-nova', x, y - 6, { life: 0.9, s: 1.15, }); if (w === W) { Sound.sfx('iceshatter', .8); G.fx('pfx_frost-nova', x, y - 4, { life: 0.9, s: 1.35, }); G.fx('pfx_sword-slash', x, y - 14, { s: 1.5 }); } G.shake(2); for (let i = 0; i < nn; i++) { const a = (i + w * .3) / nn * TAU; G.fx('pfx_ice-crystal', x + Math.cos(a) * R, y - 8 + Math.sin(a) * R * .78, { life: 0.8, s: .8 + w * .08, delay: rand(0, .05), }); } for (const m of around(x, y, R + 12)) if (!m.dead && !(m.bangId === P.castN)) { m.bangId = P.castN; G.hit(m, mul * .72, { slowHit: 1.8 + l * .3, stun: w === W ? 1.2 + l * .15 : 0, freeze: w === W, el: 'ice' }); } });
  },
  huyetnguyen(P, mul, l) {
    P.poseT = .35; Sound.sfx('bloodrise', .85); const x = P.x, y = P.y, R = 96 + l * 8; G.fx('pfx_ripples', x, y - 4, { life: 0.5, s: R / 70, }); G.fx('pfx_magic-circle-cast', x, y - 4, { life: 0.7, s: 34 / 40, follow: P, }); G.shake(4);
    let healed = 0; for (const m of around(x, y, R)) if (!m.dead) { G.fx('pfx_lightning-strike', x, y - 8 - 6, { life: 0.45, s: 1.1, }); G.fx('pfx_dark-explosion', m.x, m.y - 6, { life: 0.9, s: .55, }); G.hit(m, mul, { el: 'dark', kb: 120, ang: away(m, x, y) }); healed += Math.round(G.st.hp * .012 + l * 2); }
    healed = Math.min(G.st.hp * (.06 + l * .012), healed); if (healed > 0) { G.S.hp = Math.min(G.st.hp, G.S.hp + healed); G.text(P.x, P.y - 24, '+' + healed, '#ff8aa8', 1.15); }
    G.fx('pfx_dark-explosion', P.x, P.y - 8, { life: 0.9, s: 1.6, }); G.fx('pfx_spirit-flame', P.x, P.y - 6, { life: 0.9, s: 1.1, }); G.fx('pfx_hit-spark', P.x, P.y - 8, { s: 1.3 });
  },
  thuylenh(P, mul, l) {
    P.poseT = .35; Sound.sfx('waterheal', .85); Sound.sfx('heal', .35); const x = P.x, y = P.y;
    const heal = Math.round(G.st.hp * (.07 + .02 * l)); G.S.hp = Math.min(G.st.hp, G.S.hp + heal); G.text(x, y - 24, '+' + heal, '#8fe0ff', 1.1);
    const sh = Math.round(G.st.hp * (.14 + .05 * mul)); P.shield = { hp: sh, max: sh, t: 7 + l, mul, r: 70 + l * 5 };
    G.fx('pfx_ripples', x, y - 4, { life: 0.5, s: 60 + l * 4 / 70, }); G.fx('pfx_magic-circle-cast', x, y - 4, { life: 0.7, s: 30 + l * 2 / 40, follow: P, }); G.fx('pfx_frost-nova', x, y - 6, { life: 0.9, s: 1.1, }); G.fx('pfx_heal', x, y - 8, { life: 0.9, s: 1.25, }); G.fx('pfx_ripples', x, y - 6, { life: 0.5, s: 1.2, }); G.fx('pfx_frost-nova', x, y - 6, { life: 0.9, s: .8, }); G.fx('pfx_divine-shield', x, y - 8, { life: 1.4, s: 1.3, follow: P, });
    for (const m of around(x, y, 95 + l * 5)) if (!m.dead) G.hit(m, mul * .5, { slowHit: 1.6 + l * .3, el: 'water' });
  },
  mocdan(P, mul, l) {
    P.poseT = .4; Sound.sfx('woodgrow', .85); const T = P.target(210), cx = T ? T.x : P.x + Math.cos(P.ang) * 110, cy = T ? T.y : P.y + Math.sin(P.ang) * 100;
    G.fx('pfx_magic-circle-cast', cx, cy - 4, { life: 0.7, s: 40 / 40, }); G.shake(3); G.fx('pfx_spin-slash', cx, cy - 4, { s: 1.15 });
    const N = 4 + l; for (let i = 0; i < N; i++) G.later(i * .1, () => { const a = rand(0, TAU), q = rand(0, 34 + l * 3), x = cx + Math.cos(a) * q, y = cy + Math.sin(a) * q * .8; Sound.sfx('woodpop', .3, rand(.9, 1.25)); G.fx('pfx_healing-bloom', x, y - 4, { life: 0.9, s: 1.1, }); G.fx('pfx_heal', x, y - 6 - 6, { life: 0.9, s: 6 / 10, }); G.part('leaf', x, y - 4, 5); for (const m of around(x, y, 40)) if (!m.dead) G.hit(m, mul * .72, { stun: .9 + l * .18, el: 'wood', kb: 90, ang: away(m, x, y) }); });
  },
  quyen(P, mul, l) {
    const a = P.aim(120); P.poseT = .25; P.atkT = P.atkDur = .22; P.atkA = a; Sound.sfx('palmpunch', .95); G.shake(5);
    const x = P.x + Math.cos(a) * 34, y = P.y + Math.sin(a) * 30;
    G.fx('pfx_poof', x, y - 2, { life: 0.7, s: 40 / 60, }); G.fx('pfx_ripples', x, y - 4, { life: 0.5, s: 46 + l * 4 / 70, }); G.fx('pfx_hit-spark', x, y - 4 - 6, { s: 10 + l * 2 / 10 });
    G.fx('pfx_poof', x, y, { life: 0.7, s: 1.4, }); G.part('rock', x, y - 6, 8); G.fx('pfx_blunt-hit', x, y - 4, { s: 1 }); G.fx('pfx_fireball', x, y - 6, { life: 0.7, s: 1.1, }); G.fx('pfx_plasma-ball', x, y - 5, { life: 0.8, s: .85, }); G.fx('pfx_blunt-hit', x, y - 4, { s: 1.15 }); G.fx('pfx_feather-burst', x, y - 6, { life: 0.9, s: 1.0, });
    for (const m of around(x, y, 50 + l * 4)) G.hit(m, mul, { kb: 320, ang: away(m, P.x, P.y), stun: .5 + l * .12, el: 'gold' });
  },
  chandia(P, mul, l) {
    P.poseT = .35; Sound.sfx('earthshake', .9); Sound.sfx('impact', .45); G.shake(7); const x = P.x, y = P.y; G.fx('pfx_ground-slam', x, y + 4, { life: 0.8, s: 1.3, }); G.fx('pfx_fireball', x, y - 4, { life: 0.7, s: 1.15, }); G.fx('pfx_plasma-ball', x, y - 2, { life: 0.8, s: 1.3, }); G.fx('pfx_blunt-hit', x, y - 2, { s: 1.7 }); G.fx('pfx_feather-burst', x, y - 6, { life: 0.9, s: 1.4, });
    for (let w = 1; w <= 3; w++) G.later(w * .13, () => { const R = w * (26 + l * 2), n = 6 + w * 2 + l; Sound.sfx('impact', .4, .8 + w * .1); G.fx('pfx_ripples', x, y - 4, { life: 0.5, s: R + 10 / 70, }); G.shake(3);
      for (let i = 0; i < n; i++) { const a = (i + w * .3) / n * TAU; G.fx('pfx_earth-spike', x + Math.cos(a) * R, y - 8 + Math.sin(a) * R * .78, { life: 0.8, s: .8 + w * .08, delay: rand(0, .04), }); }
      for (const m of around(x, y, R + 12)) if (!m.dead && !(m.chanId === P.castN)) { m.chanId = P.castN; G.hit(m, mul * .6, { stun: 1.2 + l * .15, kb: 170, ang: away(m, x, y), el: 'gold' }); } });
  },
  cuongquyen(P, mul, l) {
    P.poseT = .4; Sound.sfx('dash', .5); const T = P.target(160), tx = T ? T.x : P.x + Math.cos(P.ang) * 44, ty = T ? T.y : P.y + Math.sin(P.ang) * 40;
    const N = 4 + l; for (let i = 0; i < N; i++) G.later(i * .09, () => { const m = T && !T.dead ? T : G.foes().find(q => Math.hypot(q.x - tx, (q.y - ty) * 1.15) < 60); const hx = m ? m.x : tx + rand(-16, 16), hy = m ? m.y : ty + rand(-10, 10); Sound.sfx('hit2', .5, rand(.9, 1.3)); G.fx('pfx_hit-spark', hx, hy - 6 - 6, { s: 6 / 10 }); G.fx('pfx_sword-slash', hx, hy - 7 - 8, { rot: rand(0, Math.PI), s: 20 / 40 }); G.fx('pfx_blunt-hit', hx, hy - 4, { s: .55 }); G.fx('pfx_feather-burst', hx, hy - 6, { life: 0.9, s: .5, }); if (i === N - 1) { G.fx('pfx_blunt-hit', hx, hy - 4, { s: .85 }); Sound.sfx('palmpunch', .8, .85); } G.shake(2); if (m && !m.dead) G.hit(m, mul, { kb: 100, ang: away(m, P.x, P.y), el: 'gold' }); });
  },
  batdiet(P, mul, l) {
    CAST.kimthan(P, mul, l); const h = Math.round(G.st.hp * (.16 + .04 * l)); G.S.hp = Math.min(G.st.hp, G.S.hp + h); G.text(P.x, P.y - 22, '+' + h, '#ffb36a'); G.fx('pfx_heal', P.x, P.y - 8, { life: 0.9, s: 1.45, }); G.fx('pfx_ripples', P.x, P.y - 4, { life: 0.5, s: 52 / 70, }); G.fx('pfx_blunt-hit', P.x, P.y - 6, { s: .9 }); G.fx('pfx_feather-burst', P.x, P.y - 8, { life: 0.9, s: 1.2, }); G.fx('pfx_plasma-ball', P.x, P.y - 6, { life: 0.8, s: .9, });
  },
};
CAST.theanh = (P, mul, l) => { CAST.step(P, mul, l); G.fx('pfx_hit-spark', P.x, P.y - 4 - 6, { s: 8 / 10 }); G.part('rock', P.x, P.y + 2, 4); G.fx('pfx_blunt-hit', P.x, P.y - 4, { s: .9 }); G.fx('pfx_feather-burst', P.x, P.y - 6, { life: 0.9, s: .8, }); };
CAST.kimthan = (P, mul, l) => { CAST.guard(P, mul * 1.1, l); G.fx('pfx_blunt-hit', P.x, P.y - 6, { s: .8 }); };
function shieldBreak(P) { const s = P.shield; P.shield = null; if (!s) return; Sound.sfx('iceshatter', .5, .7); Sound.sfx('boom', .45); G.shake(5); G.fx('pfx_ripples', P.x, P.y - 4, { life: 0.5, s: 74 + ((s.r || 60) - 60) / 70, }); G.fx('pfx_divine-shield', P.x, P.y - 8, { life: 1.4, s: 2, }); G.fx('pfx_blunt-hit', P.x, P.y - 6, { s: 1.15 }); G.fx('pfx_plasma-ball', P.x, P.y - 6, { life: 0.8, s: 1.2, }); G.fx('pfx_spirit-flame', P.x, P.y - 6, { life: 0.9, s: .9, }); for (const m of around(P.x, P.y, s.r || 60)) G.hit(m, s.mul, { kb: 240, ang: away(m, P.x, P.y), el: 'gold' }); }


// ----- REBORN: chiêu pháp mới cho Thần Xạ, Ảnh Tu và các lớp cũ ở cảnh giới cao -----
CAST.tienphong = (P, mul, l) => {
  const a = P.aim(170), el = ITEMS[G.S.eq.weapon].el || 'wood'; P.atkT = P.atkDur = .22; P.atkA = a; Sound.sfx('launch', .9); G.fx('pfx_double-slash', P.x, P.y - 8, { rot: a, s: 34 + l * 2 / 45 });
  const go = (d, k) => G.shot({ kind: 'sword', el, x: P.x, y: P.y - 8, a: a + d, sp: 330 + l * 8, life: .8 + l * .04, r: 9, mul: mul * k, good: true, pierce: true });
  go(0, 1); if (l >= 2) { go(-.16, .7); go(.16, .7); } if (l >= 5) { go(-.32, .55); go(.32, .55); } if (l >= 8) { go(-.5, .45); go(.5, .45); }
};
CAST.thientrung = (P, mul, l) => {
  const a = P.aim(220); P.poseT = .35; Sound.sfx('droar', .6, 1.35); Sound.sfx('launch', 1); G.fx('pfx_magic-circle-cast', P.x, P.y - 4, { life: 0.7, s: 30 + l * 2 / 40, follow: P, }); G.shake(4);
  G.shot({ kind: 'bigenergy', el: 'wood', x: P.x, y: P.y - 9, a, sp: 420 + l * 10, life: 1.5 + l * .06, r: 13 + l * .6, mul, good: true, pierce: true });
  if (l >= 5) G.later(.18, () => G.shot({ kind: 'bigenergy', el: 'thunder', x: P.x, y: P.y - 9, a: a + .14, sp: 400, life: 1.2, r: 11, mul: mul * .7, good: true, pierce: true }));
};
CAST.phonghanh = (P, mul, l) => CAST.swords(P, mul, l);
CAST.truyhon = (P, mul, l) => CAST.thunder(P, mul, l);
CAST.phongbao = (P, mul, l) => CAST.kiemtran(P, mul, l);
CAST.tinhxuyen = (P, mul, l) => CAST.swords(P, mul * 1.45, l);
CAST.anhsat = (P, mul, l) => CAST.step(P, mul, l);
CAST.phihoan_block = (P, mul, l) => CAST.swords(P, mul, l);
CAST.docvu = (P, mul, l) => CAST.fire(P, mul, l);
CAST.vuongam = (P, mul, l) => CAST.kiemvu(P, mul, l);
CAST.thienanh = (P, mul, l) => CAST.dragon(P, mul, l);
CAST.anhvuc = (P, mul, l) => CAST.kiemtran(P, mul * 1.35, l);
CAST.thienkiem = (P, mul, l) => CAST.swords(P, mul * 1.5, l);
CAST.longngoan = (P, mul, l) => CAST.dragon(P, mul * 1.6, l);
CAST.kiemphat = (P, mul, l) => CAST.kiemtran(P, mul * 1.8, l);
CAST.hoalien = (P, mul, l) => CAST.fire(P, mul, l);
CAST.bachvi = (P, mul, l) => CAST.thunder(P, mul * 1.5, l);
CAST.nguyetam = (P, mul, l) => CAST.miam(P, mul * 1.6, l);
CAST.kimcangpha = (P, mul, l) => CAST.chandia(P, mul * 1.5, l);
CAST.batkidai = (P, mul, l) => CAST.kimthan(P, mul * 1.5, l);
CAST.thienthe = (P, mul, l) => CAST.batdiet(P, mul * 1.6, l);

// ----- Tuyệt kỹ riêng của từng nhân vật, dùng khi nộ khí đầy -----
const ULT = {
  SamuraiBlue(P) {
    const L = G.vw + 260; Sound.sfx('droar', 1); G.fx('pfx_magic-circle-cast', P.x, P.y - 4, { life: 0.7, s: 46 / 40, follow: P, }); G.flash = Math.max(G.flash || 0, .08); for (let n = 0; n < 3; n++) G.later(n * .42, () => {
      const f = n % 2, y = P.y - 10 + [0, -34, 30][n], x0 = P.x, d = f ? -1 : 1; Sound.sfx('dsweep', .95); Sound.sfx('slash3', .45); G.shake(7); G.fx('pfx_sword-slash', P.x, P.y - 8, { s: 1.6 }); G.fx('pfx_firework-burst', P.x, P.y - 8, { life: 0.9, s: 1.25, }); G.fx('pfx_plasma-ball', P.x, P.y - 8, { life: 0.8, s: 1.2, });
      Vfx.sprite('fx/pfx_fire-breath', x0, y, .72, (k, t) => { const sl = Math.cos(k * 7) * .14; return { x: x0 + d * lerp(-L / 2, L / 2, k), y: y + Math.sin(k * 7) * 10, s: 1.7, flip: !!f, opaque: true, fr: Math.floor(t * 14) % 8, rot: f ? -sl : sl, a: Math.min(1, (1 - k) * 4) }; }); for (let q = 1; q <= 6; q++) G.later(q * .1, () => G.fx('pfx_ripples', x0 + d * lerp(-L / 2, L / 2, q / 7), y + Math.sin(q / 7 * 7) * 10 - 2, { s: .85 }));
      G.foes().filter(m => Math.abs(m.x - P.x) < G.vw * .55 && Math.abs(m.y - P.y) < G.vh * .55).forEach((m, i) => { for (let q = 0; q < 2; q++) G.later(.14 + (i % 6) * .035 + q * .12, () => { if (m.dead) return; G.fx('pfx_sword-slash', m.x, m.y - 8 - 8, { rot: rand(0, Math.PI), s: 34 / 40 }); G.fx('pfx_ripples', m.x, m.y - 8, { life: 0.5, s: .85, }); G.hit(m, 1.35, { stun: .5, el: 'none', ult: true }); }); });
    }); G.later(1.55, () => { Sound.sfx('droar', .7, 1.3); G.flash = Math.max(G.flash || 0, .12); G.fx('pfx_plasma-ball', P.x, P.y - 6, { life: 0.8, s: 1.8, }); G.fx('pfx_firework-burst', P.x, P.y - 8, { life: 0.9, s: 1.5, }); for (let q = 0; q < 5; q++) G.fx('pfx_sword-slash', P.x + rand(-70, 70), P.y - 16 + rand(-14, 10), { s: rand(.9, 1.3), delay: q * .06 }); }); P.inv = Math.max(P.inv, 1.8); P.poseT = 1.1;
  },
  SorcererBlack(P) {
    P.inv = Math.max(P.inv, 2.6); P.poseT = .5; Sound.sfx('lotus', 1); Sound.sfx('foxfire', .55); G.fx('pfx_poof', P.x, P.y - 2, { life: 0.7, s: 90 / 60, }); G.fx('pfx_healing-bloom', P.x, P.y - 2, { life: 0.9, s: 3.1, follow: P, }); G.fx('pfx_spirit-flame', P.x, P.y - 6, { life: 0.9, s: 1.6, }); G.later(.5, () => G.fx('pfx_healing-bloom', P.x, P.y - 2, { life: 0.9, s: 2.6, follow: P, })); G.later(1.05, () => G.fx('pfx_healing-bloom', P.x, P.y - 2, { life: 0.9, s: 2.8, follow: P, })); G.later(1.6, () => G.fx('pfx_healing-bloom', P.x, P.y - 2, { life: 0.9, s: 2.6, follow: P, })); G.later(2.15, () => G.fx('pfx_healing-bloom', P.x, P.y - 2, { life: 0.9, s: 2.3, follow: P, }));
    for (let n = 0; n < 9; n++) G.later(.15 + n * .26, () => { const x = P.x, y = P.y; Sound.sfx(n % 2 ? 'fire' : 'boom', .4); G.shake(3); G.fx('pfx_ripples', x, y - 4, { life: 0.5, s: 120 / 70, }); G.fx('pfx_fireball', x + rand(-14, 14), y - 8, { s: 1.35 }); if (!n) G.fx('pfx_plasma-ball', x, y - 6, { life: 0.8, s: 1.7, }); for (let i = 0; i < 7; i++) { const a = n * .5 + i / 7 * TAU, q = rand(40, 105); G.fx(i % 3 ? 'pfx_fireball' : 'pfx_big-explosion', x + Math.cos(a) * q, y - 6 + Math.sin(a) * q * .8, { s: 1.2 }); } G.part('fire', x, y - 6, 4); G.fx('pfx_spirit-flame', x, y - 6, { life: 0.9, s: 1.6, }); G.fx(n % 2 ? 'pfx_spirit-flame' : 'pfx_healing-bloom', x, y - 4, { s: n % 2 ? 1.35 : 1.85 }); for (const m of around(x, y, 116)) G.hit(m, .95, { burn: true, kb: 30, ang: away(m, x, y), el: 'fire', ult: true }); });
  },
  Monk2(P) {
    P.inv = Math.max(P.inv, 2); P.poseT = 1; const T = P.target(190), x = T ? T.x : P.x + Math.cos(P.ang) * 60, y = T ? T.y : P.y + Math.sin(P.ang) * 60; Sound.sfx('bell', 1); G.fx('pfx_magic-circle-cast', P.x, P.y - 4, { life: 0.7, s: 36 / 40, follow: P, }); G.fx('pfx_ripples', x, y - 4, { life: 0.5, s: 105 / 70, });
    G.later(.42, () => { Sound.sfx('palmpunch', 1.15); Sound.sfx('earthshake', .8); G.shake(15); G.flash = .16; G.stop = .12; G.fx('pfx_poof', x, y - 2, { life: 0.7, s: 84 / 60, }); G.fx('pfx_hit-spark', x, y - 4 - 6, { s: 26 / 10 }); G.fx('pfx_hit-spark', x, y - 4 - 6, { s: 18 / 10 });
      for (let i = 0; i < 4; i++) G.fx('pfx_ripples', x, y - 4, { life: 0.5, s: 80 + i * 36 / 70, });
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; G.fx('pfx_earth-spike', x + Math.cos(a) * 82, y - 14 + Math.sin(a) * 64, { life: 0.8, s: .85, delay: .03 + i * .01, }); }
      G.fx('pfx_big-explosion', x, y - 12, { life: 0.8, s: 1.9, }); G.fx('pfx_poof', x, y - 4, { life: 0.7, s: 2.2, }); G.part('rock', x, y - 8, 14); G.fx('pfx_ground-slam', x, y + 6, { life: 0.8, s: 1.8, }); G.fx('pfx_blunt-hit', x, y - 8, { s: 1.6 }); G.fx('pfx_fireball', x, y - 6, { life: 0.7, s: 1.5, }); G.fx('pfx_plasma-ball', x, y - 5, { life: 0.8, s: 1.45, }); G.later(.1, () => Vfx.sprite('fx/pfx_blunt-hit', x, y - 6, .55, (k, t) => ({ s: 3.0, opaque: true, fr: Math.floor(t * 20) % 9, a: Math.min(1, (1 - k) * 5) }))); G.fx('pfx_feather-burst', x, y - 6, { life: 0.9, s: 1.7, });
      for (const m of around(x, y, 112)) G.hit(m, 7, { stun: 2.5, kb: 200, ang: away(m, x, y), el: 'gold', ult: true });
      const h = Math.round(G.st.hp * .2); G.S.hp = Math.min(G.st.hp, G.S.hp + h); G.text(P.x, P.y - 22, '+' + h, '#ffa06a'); G.fx('pfx_ripples', P.x, P.y - 4, { life: 0.5, s: 46 / 70, }); });
  },
  Hunter(P) {
    P.inv = Math.max(P.inv, 1.6); P.poseT = .8; Sound.sfx('droar', .8, 1.5); G.fx('pfx_magic-circle-cast', P.x, P.y - 4, { life: 0.7, s: 42 / 40, follow: P, }); G.flash = Math.max(G.flash || 0, .08);
    for (let v = 0; v < 3; v++) G.later(v * .38, () => {
      Sound.sfx('launch', .9); Sound.sfx('slash3', .5); G.shake(5); G.fx('pfx_firework-burst', P.x, P.y - 10, { life: 0.9, s: 1.3, }); G.fx('pfx_sword-slash', P.x, P.y - 14, { s: 1.1 });
      const NV = 10 + v * 4; for (let i = 0; i < NV; i++) G.shot({ kind: 'sword', el: 'wood', x: P.x, y: P.y - 12, a: i / NV * TAU + v * .4, sp: 340, life: 1.6, r: 8, mul: 1.1, good: true, home: true, ult: true });
      for (const m of around(P.x, P.y, 220)) G.hit(m, .9, { kb: 120, ang: away(m, P.x, P.y), el: 'wood', ult: true });
    });
    G.later(1.4, () => { Sound.sfx('droar', .6, 1.6); G.flash = Math.max(G.flash || 0, .1); G.fx('pfx_plasma-ball', P.x, P.y - 8, { life: 0.8, s: 1.7, }); });
  },
  NinjaDark(P) {
    P.inv = Math.max(P.inv, 2.2); P.poseT = .6; Sound.sfx('magic2', 1); G.fx('pfx_magic-circle-cast', P.x, P.y - 4, { life: 0.7, s: 38 / 40, follow: P, });
    for (let i = 0; i < 10; i++) G.later(.1 + i * .16, () => {
      const foes = G.foes().filter(m => !m.dead); if (!foes.length) return; const m = pick(foes);
      Sound.sfx('shing', .6, rand(1.1, 1.6)); G.fx('pfx_sword-slash', m.x, m.y - 8 - 8, { rot: rand(0, Math.PI), s: 36 / 40 }); G.fx('pfx_heal', m.x, m.y - 6 - 6, { life: 0.9, s: 8 / 10, });
      G.fx('pfx_sword-slash', m.x, m.y - 6, { s: .9 }); G.fx('pfx_spin-slash', m.x, m.y - 4, { s: .8 });
      G.hit(m, 2.1, { kb: 80, ang: away(m, P.x, P.y), el: 'dark', ult: true });
      if (Math.random() < .5) { const m2 = pick(foes); if (m2 !== m && !m2.dead) G.hit(m2, 1.2, { el: 'dark', ult: true }); }
    });
    G.later(1.9, () => { G.fx('pfx_plasma-ball', P.x, P.y - 6, { life: 0.8, s: 1.4, }); Sound.sfx('power', .7); });
  },
};

// ===== Vạn Yêu Tháp: từng tầng một, cứ 5 tầng gặp một trùm =====
const Tower = {
  on: false, f: 0, best() { return G.S.tower || 0; }, lvl(f) { return Math.min(200, 4 + Math.round(f * 1.95)); },
  REWARD: { 5: 'o_fox', 10: 'b_phoenix', 15: 'g_red', 20: 'b_swords', 30: 'g_tien1', 40: 'a_tien1', 50: 'w_tien2', 60: 'g_tien2', 70: 'break_dan', 80: 'w_tien4', 90: 'g_tien3', 100: 'w_tien8' },
  enter() { this.on = true; this.f = Math.floor(this.best() / 5) * 5; this.wait = 1.6; this.state = 'rest'; },
  leave() { this.on = false; },
  spawn() {
    const f = ++this.f, l = this.lvl(f); this.state = 'fight'; G.portals = []; UI.banner('Tầng ' + f, f % 5 ? '' : 'Thủ hộ tháp xuất hiện'); Sound.sfx('alert', .5);
    if (f % 5 === 0) { const id = ['slime', 'racoon', 'frog', 'flame', 'tengu', 'cyclop'][(f / 5 - 1) % 6], b = G.boss = new Boss(id, l); G.fx('pfx_big-explosion', b.x, b.y - 14, { life: 0.8, s: 2.4, }); G.fx('pfx_ripples', b.x, b.y - 4, { life: 0.5, s: 90 / 70, }); return; }
    const pool = Object.keys(MOBS).slice(0, Math.min(Object.keys(MOBS).length, 8 + f * 2)), kinds = [pick(pool), pick(pool), pick(pool)], n = Math.min(16, 4 + Math.floor(f * .5)), R = G.W.def.rooms[0];
    for (let i = 0; i < n; i++) { const m = new Mob(kinds[i % 3], l, R, i === 0 && f > 2); if (dist(m, G.P) < 60) { m.x = R[0] * TILE + (R[0] * TILE - G.P.x); m.y = R[1] * TILE + (R[1] * TILE - G.P.y); if (G.W.hitBox(m.x, m.y)) { m.x = R[0] * TILE; m.y = R[1] * TILE; } } m.angry = true; m.noRespawn = true; G.fx('pfx_respawn-beam', m.x, m.y - 6, { life: 1.0, s: .9, }); G.mobs.push(m); }
  },
  cleared() {
    const f = this.f, S = G.S, first = f > this.best(); this.state = 'rest'; this.wait = 3; S.tower = Math.max(this.best(), f); const c = 20 + f * 14 + Math.round(Math.pow(f, 1.7) * 3); G.give('coin', c); if (f % 3 === 0) G.give('ore', 1 + Math.floor(f / 6)); if (f % 5 === 0) G.give('exp', 1); if (f >= 40 && f % 5 === 0) G.give('mat_vocuc', 1); if (f >= 60 && f % 10 === 0) G.give('break_dan', 1);
    if (first && this.REWARD[f]) G.give(this.REWARD[f], 1); UI.banner(`Vượt tầng ${f}`, first && this.REWARD[f] ? 'Nhận ' + ITEMS[this.REWARD[f]].name : 'Bước vào cổng để rời tháp'); Sound.sfx('success', .7); G.S.hp = Math.min(G.st.hp, G.S.hp + G.st.hp * .2); G.setPortals(); G.save(); UI.quest();
  },
  step(dt) { if (!this.on || G.P.dead || G.busy) return; if (this.state === 'rest') { this.wait -= dt; if (this.wait <= 0) this.spawn(); } else if (!G.mobs.length && !G.boss) this.cleared(); },
};
