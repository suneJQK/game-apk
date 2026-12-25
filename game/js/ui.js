// ===== Giao diện: HUD, hội thoại, bảng chức năng, màn hình chính =====
'use strict';
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
const icon = (key, s = 2) => { if (key === 'item/coin') return `<img src="assets/item/coin.png" alt="" style="width:${10 * s}px;height:${10 * s}px;object-fit:cover;object-position:0 0">`; const im = IMG[key]; return `<img src="assets/${key}.png" alt=""${im ? ` style="width:${im.width * s}px;height:${im.height * s}px"` : ''}>`; };
const itemKey = id => 'item/' + ((ITEMS[id] || {}).icon || id), itemIcon = (id, s = 2) => isLook(id) ? lookIcon(id, s) : icon(id === 'coin' ? 'item/coin' : itemKey(id), s);
const isLook = id => ITEMS[id] && ['outfit', 'back'].includes(ITEMS[id].type);
// Hình trang phục: cắt khung đầu của nhân vật khi mặc; cánh và pháp tướng dùng ảnh hiệu ứng
const BACKPIC = { lotus: 'fx/v_lotus', azure: 'fx/wing_azure', phoenix: 'fx/wing_phoenix', dark: 'fx/wing_dark', swords: 'item/w_katana' };
const lookIcon = (id, s = 2) => ITEMS[id].type === 'outfit' ? `<span class="lk" style="background-image:url(assets/char/${G.S.hero}_${ITEMS[id].look}.png);--z:${s}"></span>` : `<span class="bk ${ITEMS[id].fx}" style="background-image:url(assets/${BACKPIC[ITEMS[id].fx]}.png)"></span>`;
const one = n => (Math.round(n * 10) / 10).toLocaleString('vi-VN');
const fmt = n => Math.round(n).toLocaleString('vi-VN');

const GFX = { auto: 'Tự động', high: 'Cao', low: 'Thấp' };
function drawWings(g, back, x, y, t) { const im = IMG['fx/wing_' + back], f = Math.sin(t * 5); for (const s of [-1, 1]) { g.save(); g.translate(x + s * 3, y); g.scale(s, 1); g.rotate(-f * .28 - .05); g.drawImage(im, 0, -10, 15, 14); g.restore(); } }

const UI = {
  open: false, set: Object.assign({ shake: true, music: .5, sfx: .7 }, store.get(SET_KEY) || {}), sayState: null, panel: null, focus: 0,

  // ----- HUD -----
  play() { $('#title').hidden = true; $('#title').innerHTML = ''; $('#hud').hidden = false; const bt = $('#buildtag'); if (bt) { bt.hidden = false; bt.textContent = BUILD; } this.touchMode(); this.cache = {}; },
  touchMode() { document.body.classList.toggle('touch', Input.touch); },
  put(k, v, f) { if (this.cache[k] !== v) { this.cache[k] = v; f(v); } },
  hud() {
    const S = G.S, st = G.st, P = G.P, q = s => document.querySelector(s);
    this.put('face', G.faceKey(), v => { q('#face img').src = `assets/face/${v}.png${AV}`; });
    this.put('hp', S.hp / st.hp, v => { q('#me .hp i').style.width = v * 100 + '%'; }); this.put('hpt', `${Math.ceil(S.hp)}/${st.hp}`, v => q('#me .hp em').textContent = v);
    this.put('mp', Math.round(S.mp / st.mp * 200), v => q('#me .mp i').style.width = v / 2 + '%'); this.put('mpt', `${Math.floor(S.mp)}/${st.mp}`, v => q('#me .mp em').textContent = v);
    this.put('xp', S.lvl >= MAX_LEVEL ? 1 : S.exp / expNeed(S.lvl), v => q('#me .xp i').style.width = v * 100 + '%'); this.put('lvl', S.lvl, v => { q('#lvl').textContent = 'Cấp ' + v; q('#realm').textContent = realmFull(v); }); this.put('coin', S.coin, v => q('#coin').innerHTML = icon('item/coin', 1.6) + fmt(v));
    this.put('sp', S.sp, v => q('#menubtn').textContent = v ? `Túi đồ (${v})` : 'Túi đồ'); this.put('wp', S.eq.weapon, v => { const im = q('.a-atk img'), i = IMG['item/' + v], k = Input.touch ? 3 : 2; im.src = `assets/item/${v}.png`; im.style.height = Math.min(i.height * k, Input.touch ? 60 : 34) + 'px'; im.style.transform = 'rotate(45deg)'; });
    for (let i = 0; i < SLOTS; i++) {
      const k = S.slots[i], b = q(`[data-act=s${i}]`), c = k ? Math.max(0, P.cd[k] || 0) : 0, m = (P.cdMax || {})[k] || 1; this.put('sl' + i, k || '', v => { b.classList.toggle('lock', !v); const im = b.querySelector('img'); im.hidden = !v; if (v) { im.src = `assets/ui/${SKILLS[v].icon}.png`; b.setAttribute('aria-label', SKILLS[v].name); } });
      this.put('m' + i, k && S.mp < SKILLS[k].mp, v => b.classList.toggle('low', !!v)); this.put('c' + i, Math.ceil(c / m * 40), v => b.querySelector('u').style.height = v / 40 * 100 + '%'); this.put('t' + i, c > .5 ? Math.ceil(c) : '', v => b.querySelector('u').textContent = v);
    }
    this.put('fury', S.lvl < ULT_LVL ? -1 : Math.floor(S.fury || 0), v => { const b = q('.a-ult'); b.hidden = v < 0; b.style.setProperty('--f', Math.max(0, v) + '%'); b.classList.toggle('full', v >= 100); });
    this.put('sh', P.shield ? Math.ceil(P.shield.hp / P.shield.max * 50) : 0, v => q('#me .hp').style.setProperty('--sh', v * 2 + '%'));
    this.put('dash', Math.ceil(Math.max(0, P.dashCd) / .62 * 10), v => q('.a-dash u').style.height = v * 10 + '%'); this.put('pot', Math.ceil(Math.max(0, (G.potT || 0) - G.time) / 5 * 20), v => document.querySelectorAll('.a-hp u,.a-mp u').forEach(u => u.style.height = v * 5 + '%')); this.put('nh', (S.inv.hp || 0) + (S.inv.hp2 || 0), v => q('.a-hp s').textContent = v); this.put('nm', S.inv.mp || 0, v => q('.a-mp s').textContent = v);
    this.put('near', G.near ? G.near.label : '', v => { const b = q('.a-use'); b.hidden = !v; b.textContent = v + (Input.touch ? '' : ' (E)'); });
    if (G.boss && G.boss.awake) this.put('boss', G.boss.hp / G.boss.hpMax, v => q('#bossbar i').style.width = v * 100 + '%');
    if ((this.mt = (this.mt || 0) + 1) % 6 === 0) this.mini();
  },
  goalPos() { // đích của nhiệm vụ chính trên bản đồ hiện tại
    const S = G.S, q = MAIN[S.main], W = G.W; const map = q.map; if (!map) return null; if (map === S.map) { if (q.npc) { const n = G.npcs.find(n => n.id === q.npc); return n && [n.x, n.y]; } if (q.boss && W.def.boss) return [(W.def.boss[1] + .5) * TILE, (W.def.boss[2] + .5) * TILE]; return null; }
    const to = G.route(map); if (!to) return null; const p = G.portals.find(p => p.to === to); if (p) return [p.x, p.y]; const e = W.def.exits.find(e => e.to === to); return e ? [(e.x + e.w / 2) * TILE, (e.y + e.h / 2) * TILE] : null;
  },
  mini() {
    const c = $('#mini'), g = c.getContext('2d'), W = G.W, P = G.P, s = 2, px = P.x / TILE, py = P.y / TILE, ox = Math.round(48 - px * s), oy = Math.round(36 - py * s); g.imageSmoothingEnabled = false; g.fillStyle = W.def.sky ? W.def.sky[0] : '#14302b'; g.fillRect(0, 0, 96, 72); g.drawImage(W.mini, ox, oy, W.w * s, W.h * s);
    const dot = (x, y, col, r = 2) => { g.fillStyle = '#071a20'; g.fillRect(Math.round(ox + x / 8 - r / 2) - 1, Math.round(oy + y / 8 - r / 2) - 1, r + 2, r + 2); g.fillStyle = col; g.fillRect(Math.round(ox + x / 8 - r / 2), Math.round(oy + y / 8 - r / 2), r, r); };
    for (const m of G.mobs) if (dist(m, P) < 200) dot(m.x, m.y, m.elite ? '#ffb13d' : '#ff6a55', m.elite ? 3 : 2); for (const p of G.portals) dot(p.x, p.y, '#c08aff', 4); for (const n of G.npcs) dot(n.x, n.y, '#9fe0ff'); if (W.def.shrine) dot(W.def.shrine[0] * 16 + 16, W.def.shrine[1] * 16 + 16, '#b99cff', 3);
    const go = this.goalPos(); if (go && Math.floor(performance.now() / 350) % 3) { const x = clamp(ox + go[0] / 8, 4, 92), y = clamp(oy + go[1] / 8, 4, 68); g.fillStyle = '#071a20'; g.fillRect(x - 3, y - 3, 7, 7); g.fillStyle = '#fbdc74'; g.fillRect(x - 2, y - 2, 5, 5); } dot(P.x, P.y, '#fff', 3);
  },
  quest() { const S = G.S, q = MAIN[S.main]; if (Tower.on) { $('#quest').innerHTML = `<b>Vạn Yêu Tháp</b>Kỷ lục: tầng ${S.tower || 0}<small>Cứ 5 tầng có một thủ hộ và điểm lưu.</small>`; return; } let h = `<b>${q.title}</b>${q.text}${q.n ? ` (${S.mainN}/${q.n})` : ''}`; if (G.sealed && q.boss && q.map === S.map) h += `<br>Diệt yêu quái để phá kết giới (${S.clear[S.map] || 0}/${G.W.def.seal})`; for (const k in SIDE) { const s = S.side[k], d = SIDE[k]; if (s && s.s === 1) h += `<small>${d.text} (${s.n}/${d.n})</small>`; if (s && s.s === 2) h += `<small>${d.title}: về gặp ${WHO(d.npc).name}</small>`; } $('#quest').innerHTML = h; },
  boss(b) { $('#bossbar').hidden = !b; if (b) { $('#bossbar b').textContent = b.b.name; this.cache.boss = null; } },
  enter(name) { this.boss(null); this.banner(name, MAPS[G.S.map].lv || 'Nơi yên bình'); },
  banner(t, s = '') { const b = $('#banner'); b.children[0].textContent = t; b.children[1].textContent = s; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); },
  // Hoạ ảnh nhân vật lướt qua khi tung tuyệt kỹ
  cutin(id, name) { const c = $('#cutin'); c.innerHTML = `<div class="band ${id}"><img src="assets/art/${id}.png" alt=""><b>${name}</b></div>`; c.hidden = false; clearTimeout(this.cutT); this.cutT = setTimeout(() => { c.hidden = true; }, 1050); },
  bossCard(b) { const c = $('#bosscard'); c.innerHTML = `<div class="bf"><img src="assets/face/boss_${b.id}.png${AV}" alt=""></div><div><b>${b.b.name}</b><span>${b.b.title}, cấp ${b.lvl || b.b.lvl}</span></div>`; c.style.setProperty('--ec', ELEM[b.b.el][0]); c.hidden = false; clearTimeout(this.bcT); this.bcT = setTimeout(() => { c.hidden = true; }, 2600); },
  toast(t, k) { const b = $('#toasts'); if (!k && [...b.children].some(c => c.dataset.t === t)) return; const e = el('div', 'toast', (k ? icon(k, 1.6) : '') + `<span>${t}</span>`); e.dataset.t = t; b.prepend(e); setTimeout(() => e.remove(), 2600); while (b.children.length > 4) b.lastChild.remove(); },

  // ----- Hội thoại -----
  setOpen() { const was = this.open; this.open = !!(this.sayState || this.panel); document.body.classList.toggle('menu', !!this.panel); if (this.open !== was) { Input.reset(); $('#acts').style.visibility = this.open ? 'hidden' : ''; } },
  async say(who, text) { for (const t of [].concat(text)) await this.line(who, t); },
  choose(who, text, opts) { return this.line(who, text, opts); },
  line(who, text, opts) {
    return new Promise(ok => {
      const b = $('#talk'); b.hidden = false; b.className = who ? '' : 'noface'; b.querySelector('.tface img').src = who ? `assets/face/${who.face}.png${AV}` : ''; b.querySelector('b').innerHTML = who ? who.name + (who.role ? `<small>${who.role}</small>` : '') : ''; const p = b.querySelector('p'), o = b.querySelector('.topts'); o.innerHTML = ''; p.textContent = '';
      const st = this.sayState = { n: 0, text, opts, ok, done: false }; this.setOpen(); if (who) Sound.sfx(Math.random() < .5 ? 'voice' : 'voice2', .35); st.at = performance.now();
      const full = st.full = () => { p.textContent = text; st.done = true; clearInterval(st.iv); b.classList.add('more'); if (opts) { b.classList.remove('more'); opts.forEach((t, i) => { const q = el('button', 'btn', t); q.onclick = e => { e.stopPropagation(); this.endLine(i); }; o.append(q); }); this.setFocus(0); } };
      st.iv = setInterval(() => { st.n += 2; if (st.n >= text.length) full(); else p.textContent = text.slice(0, st.n); }, 26);
    });
  },
  endLine(v) { const s = this.sayState; if (!s) return; clearInterval(s.iv); this.sayState = null; Sound.sfx('move', .5); s.ok(v); setTimeout(() => { if (!this.sayState) { $('#talk').hidden = true; this.setOpen(); } }, 0); },
  tapLine() { const s = this.sayState; if (!s || performance.now() - s.at < 160) return; if (!s.done) s.full(); else if (!s.opts) this.endLine(); },

  // ----- Phím bấm khi mở bảng -----
  btns() { const root = this.sayState ? $('#talk') : this.panel ? $('#layer') : $('#title').hidden ? null : $('#title'); return root ? [...root.querySelectorAll('button:not([disabled])')].filter(b => b.offsetParent) : []; },
  setFocus(i) { const b = this.btns(); if (!b.length) return; i = (i + b.length) % b.length; b[i].focus({ preventScroll: false }); },
  move(d) { const b = this.btns(), i = b.indexOf(document.activeElement); this.setFocus(i < 0 ? 0 : i + d); Sound.sfx('move', .4); },
  key(c) {
    if (this.sayState) { if (['Enter', 'Space', 'KeyE', 'KeyJ'].includes(c)) { if (this.sayState.done && this.sayState.opts) { if (c !== 'Enter' || document.activeElement.tagName !== 'BUTTON') (this.btns().find(b => b === document.activeElement) || this.btns()[0]).click(); } else this.tapLine(); } else if (c === 'Escape') { const s = this.sayState; if (s.opts) this.endLine(s.opts.length - 1); else { s.full(); this.endLine(); } } else if (/^Digit[1-9]$/.test(c) && this.sayState.done && this.sayState.opts) { const i = +c[5] - 1; if (i < this.sayState.opts.length) this.endLine(i); } else if (c.startsWith('Arrow')) this.move(c === 'ArrowLeft' || c === 'ArrowUp' ? -1 : 1); return true; }
    if (this.panel && this.kiepHit && (c === 'Space' || c === 'Enter' || c === 'KeyJ')) { this.kiepHit(); return true; }
    if (this.panel || G.mode === 'title') { if (c === 'Escape' || (this.panel && (c === 'KeyM' || c === 'KeyB' || c === 'KeyI'))) { if (this.panel && !this.panel.lock) this.close(); else if (this.back) this.back(); } else if (c.startsWith('Arrow') && document.activeElement.tagName !== 'INPUT') this.move(c === 'ArrowLeft' || c === 'ArrowUp' ? -1 : 1); else if (c === 'Space') { const b = document.activeElement; if (b.tagName === 'BUTTON') b.click(); } return true; }
    if (G.mode === 'play' && !G.busy && !G.P.dead) { const t = { Escape: 'sys', KeyB: 'bag', KeyC: 'me', KeyT: 'look', KeyV: 'skill', KeyL: 'quest', KeyM: 'map' }[c]; if (t) { this.menu(t); return true; } } return false;
  },
  pad(a) { if (this.sayState || this.panel || G.mode === 'title') { if (a === 'atk' || a === 'use') { if (this.sayState && !this.sayState.opts) this.tapLine(); else { const b = document.activeElement; b && b.tagName === 'BUTTON' ? b.click() : this.setFocus(0); } } else if (a === 'dash') this.key('Escape'); else if (a === 'wave') this.move(1); return true; } if (a === 'menu') { if (!G.busy) this.menu('bag'); return true; } return false; },

  // ----- Bảng chung -----
  show(html, o = {}) { const L = $('#layer'); L.innerHTML = ''; const w = el('div', 'win ' + (o.cls || ''), html); L.append(w); L.hidden = false; const n = !this.panel; this.panel = o; this.setOpen(); if (n) Sound.sfx('ok', .5); w.querySelectorAll('.x').forEach(x => x.onclick = () => this.close()); return w; },
  close(quiet) { if (!this.panel) return; const f = this.panel.onclose; this.panel = null; $('#layer').hidden = true; $('#layer').innerHTML = ''; this.setOpen(); if (!quiet) Sound.sfx('cancel', .5); if (G.mode === 'play') { G.calc(); G.save(); } if (f) f(); },
  purse() { return `<span class="purse">${icon('item/coin', 1.6)} ${fmt(G.S.coin)}</span>`; },

  TABS: [['bag', 'Túi đồ'], ['me', 'Nhân vật'], ['look', 'Trang phục'], ['skill', 'Công pháp'], ['quest', 'Nhiệm vụ'], ['map', 'Bản đồ'], ['dex', 'Yêu lục'], ['sys', 'Hệ thống']],
  menu(tab = 'bag') {
    if (G.mode !== 'play' || G.busy || (G.P.dead)) return; const w = this.show(`<div class="head"><div class="tabs">${this.TABS.map(t => `<button data-t="${t[0]}" class="${t[0] === tab ? 'on' : ''}">${t[1]}${t[0] === 'skill' && G.S.sp ? ` <i>${G.S.sp}</i>` : ''}</button>`).join('')}</div><button class="x">Đóng</button></div><div class="pane"></div>`, { tab }); w.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { Sound.sfx('move', .5); this.menu(b.dataset.t); }); const on = w.querySelector('.tabs .on'); on.scrollIntoView({ inline: 'center', block: 'nearest' }); this['tab_' + tab](w.querySelector('.pane'));
  },
  lines(id) { const it = ITEMS[id], e = G.S.enh[id] || 0, k = 1 + .12 * e, qm = G.qMul(id), r = []; if (!['use', 'mat', 'key'].includes(it.type)) r.push(['Phẩm', G.qName(id).name]); if (it.atk) r.push(['Công lực', '+' + one(it.atk * qm * (it.type === 'weapon' ? k : 1))]); if (it.type === 'weapon') r.push(['Tầm đánh', it.reach], ['Tốc độ', (1 / it.cd).toFixed(1).replace('.', ',') + ' nhát/giây']); if (it.def) r.push(['Phòng thủ', '+' + one(it.def * qm * k)]); if (it.el) r.push(['Dị tính', { fire: 'Có thể gây bỏng', ice: 'Làm chậm', thunder: 'Sét lan', dark: 'Hút sinh lực', wood: 'Mộc', water: 'Thuỷ' }[it.el]]); if (it.atkp) r.push(['Công lực', '+' + Math.round(it.atkp * 100) + '%']); if (it.hpp) r.push(['Sinh lực', '+' + Math.round(it.hpp * 100) + '%']); if (it.spd) r.push(['Tốc độ chạy', '+' + it.spd]); if (it.leech) r.push(['Hút sinh lực', one(it.leech * 100) + '%']); if (it.hp) r.push(['Sinh lực', '+' + Math.round(it.hp * qm)]); if (it.mp) r.push(['Linh lực', '+' + Math.round(it.mp * qm)]); if (it.crit) r.push(['Chí mạng', '+' + Math.round(it.crit * 100) + '%']); if (it.regen) r.push(['Hồi linh lực', '+' + one(it.regen) + '/giây']); return r.map(q => `<div class="stat"><span>${q[0]}</span><b>${q[1]}</b></div>`).join(''); },
  iname(id) {
    const it = ITEMS[id], e = G.S.enh[id] || 0, plain = ['use', 'mat', 'key'].includes(it.type);
    const q = plain ? null : G.qName(id);
    return `<span${q ? ` style="color:${q.c}"` : ''}>${it.name}${q && G.qOf(id) ? ` · ${q.name}` : ''}</span>${e ? ` <b style="color:var(--gold2)">+${e}</b>` : ''}`;
  },
  qBadge(id) { const it = ITEMS[id]; if (['use', 'mat', 'key'].includes(it.type)) return ''; const q = G.qName(id); return `<span class="qb" style="--qc:${q.c}">${q.name}</span>`; },
  cell(id, n, sel) { const S = G.S, eq = Object.values(S.eq).includes(id); return `<button class="cell${sel ? ' sel' : ''}" data-i="${id}" aria-label="${ITEMS[id].name}">${itemIcon(id, ITEMS[id].type === 'weapon' && IMG[itemKey(id)].height < 18 ? 3 : 2)}${n > 1 ? `<s>${n}</s>` : ''}${eq ? '<span class="e">E</span>' : ''}</button>`; },
  order(a, b) { const o = ['weapon', 'armor', 'gem', 'outfit', 'back', 'use', 'mat', 'key'], x = o.indexOf(ITEMS[a].type) - o.indexOf(ITEMS[b].type); return x || Object.keys(ITEMS).indexOf(a) - Object.keys(ITEMS).indexOf(b); },
  tab_bag(p, sel) {
    const S = G.S, ids = Object.keys(S.inv).filter(i => ITEMS[i] && !isLook(i)).sort(this.order); if (!sel || !S.inv[sel]) sel = ids[0]; if (!sel) { p.innerHTML = '<p>Túi trống.</p>'; return; } const it = ITEMS[sel], wear = ['weapon', 'armor', 'gem'].includes(it.type), on = S.eq[it.type] === sel;
    p.innerHTML = `<div class="cols"><div class="pane"><div class="grid">${ids.map(i => this.cell(i, S.inv[i], i === sel)).join('')}</div></div><div class="info"><h3>${this.iname(sel)}</h3><p>${it.desc}</p>${this.lines(sel)}<div class="acts"></div></div></div>`;
    p.querySelectorAll('.cell').forEach(b => b.onclick = () => { Sound.sfx('move', .5); this.tab_bag(p, b.dataset.i); }); const a = p.querySelector('.acts'), add = (t, f, d) => { const b = el('button', 'btn', t); b.disabled = !!d; b.onclick = f; a.append(b); };
    if (wear) add(on ? (it.type === 'weapon' ? 'Đang dùng' : 'Tháo ra') : 'Trang bị', () => { S.eq[it.type] = on ? null : sel; Sound.sfx('ok2'); G.calc(); this.tab_bag(p, sel); }, on && it.type === 'weapon'); if (it.type === 'use') add('Dùng', () => { G.use(sel); this.tab_bag(p, sel); this.hud(); });
    if (wear) { const q = G.qOf(sel), c = { coin: 120 + 60 * q, ore: 2 + q }, rich = S.coin >= c.coin && (S.inv.ore || 0) >= c.ore;
      add('Hoán Phôi', () => { const r = G.hoanPhoi(sel); if (!r) return; if (r.no) { this.toast(`Cần ${fmt(r.no.coin)} linh thạch và ${r.no.ore} Huyền Thiết`); return; } Sound.sfx('power', .7); this.toast('Hoán Phôi: ' + qualOf(r.q).name, null); this.tab_bag(p, sel); this.hud(); }, !rich); }
  },
  tab_me(p) {
    const S = G.S, st = G.st, h = HEROES.find(q => q.id === S.hero), slot = (t, n) => { const id = S.eq[t]; return `<div>${id ? this.cell(id, 1) : '<div class="cell"></div>'}<small>${n}</small></div>`; };
    const pot = S.pot || {}, potCost = 200 + Object.values(pot).reduce((n, v) => n + (v || 0), 0) * 15, potHtml = `<div class="pot"><h3>Điểm tiềm năng: <span>${S.potPts || 0}</span></h3><p>Mỗi cấp +${POT_PER_LEVEL} điểm, đột phá cảnh giới +${POT_REALM_BONUS} điểm. Tối đa ${POT_MAX} mỗi chỉ số. Tẩy điểm tốn ${fmt(potCost)} linh thạch.</p>${POT_STATS.map(q => { const v = pot[q.k] || 0; return `<div class="prow"><span><b>${q.name}</b> ${v}/${POT_MAX}<small>${q.desc} mỗi điểm</small></span><button class="btn" data-pot="${q.k}" ${(S.potPts || 0) < 1 || v >= POT_MAX ? 'disabled' : ''}>+</button></div>`; }).join('')}<button class="btn" id="potReset">Tẩy tiềm năng</button></div>`;
    p.innerHTML = `<div class="hero"><div class="portrait"><canvas width="48" height="48"></canvas><h3>${h.name}</h3><p>${h.title} · ${realmFull(S.lvl)}</p><p class="rtitle">${realmTitle(S.lvl)}${S.pin ? ` · Kim Đan ${PIN[S.pin - 1]} phẩm` : ''}</p><div class="slots">${slot('weapon', 'Vũ khí')}${slot('armor', 'Phù')}${slot('gem', 'Châu')}${slot('outfit', 'Y phục')}${slot('back', 'Pháp tướng')}</div></div><div>${[['Cảnh giới', realmFull(S.lvl)], ['Cấp bậc', `${S.lvl} / ${MAX_LEVEL}`], ['Tu vi', S.lvl >= MAX_LEVEL ? 'Đại viên mãn' : `${fmt(S.exp)} / ${fmt(expNeed(S.lvl))}`], ['Khí vận', fmt(S.luck || 0)], ['Đạo tâm', `${S.dao || 0} / 5`], ['Sinh lực', `${Math.ceil(S.hp)} / ${st.hp}`], ['Linh lực', `${Math.floor(S.mp)} / ${st.mp}`], ['Công lực', fmt(st.atk)], ['Phòng thủ', `${st.def} (giảm ${Math.round(100 - 10000 / (100 + st.def * 2))}% sát thương)`], ['Chí mạng', Math.round(st.crit * 100) + '%'], ['Sát thương chiêu', `+${Math.round((st.skillp || 0) * 100)}%`], ['Yêu quái đã diệt', fmt(S.kills)], ['Thời gian chơi', this.clock(S.time)]].map(r => `<div class="stat"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')}</div></div>`;
    p.innerHTML += potHtml;
    if (isRealmEnd(S.lvl) || S.breakReady) {
      const kp = kiepOf(S.lvl), [x, y] = G.breakOdds();
      p.innerHTML += `<div class="bkwrap"><h3>Đột phá cảnh giới</h3><p>Tu vi ${realmFull(S.lvl)} đã viên mãn. ${S.breakReady ? `Vượt ${kp.name} để lên ${realmFull(Math.min(MAX_LEVEL, S.lvl + 1))}.` : 'Hãy tích đầy thanh tu vi trước.'}</p><div class="bkrow"><span class="odds">Tỉ lệ <b>${x}% ~ ${y}%</b></span><button class="btn" data-break ${S.breakReady ? '' : 'disabled'}>Đột phá</button></div></div>`;
    } this.anim(p.querySelector('canvas'), G.look(), S.eq.back && ITEMS[S.eq.back].fx); p.querySelectorAll('.cell[data-i]').forEach(b => b.onclick = () => { if (isLook(b.dataset.i)) { this.menu('look'); return; } this.menu('bag'); this.tab_bag($('#layer .pane'), b.dataset.i); });
    p.querySelectorAll('[data-pot]').forEach(b => b.onclick = () => { const k = b.dataset.pot; if ((S.potPts || 0) < 1 || ((S.pot || {})[k] || 0) >= POT_MAX) return; S.pot = S.pot || {}; S.pot[k] = (S.pot[k] || 0) + 1; S.potPts--; Sound.sfx('power', .6); G.calc(); this.tab_me(p); });
    const bk = p.querySelector('[data-break]'); if (bk) bk.onclick = () => { Sound.sfx('power', .6); this.breakWindow(); };
    const pr = p.querySelector('#potReset'); if (pr) pr.onclick = () => { const tot = Object.values(S.pot || {}).reduce((n, v) => n + (v || 0), 0); if (!tot) return; if (S.coin < potCost) { this.toast(`Cần ${fmt(potCost)} linh thạch để tẩy điểm`); return; } S.coin -= potCost; S.potPts = (S.potPts || 0) + tot; S.pot = {}; Sound.sfx('ok2'); G.calc(); this.toast('Đã tẩy toàn bộ điểm tiềm năng'); this.tab_me(p); };
  },
  clock(t) { const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60; return h ? `${h} giờ ${m} phút` : `${m} phút`; },
  // Nhân vật bước tại chỗ. Khung 48x48, chân ở (24, 42)
  anim(c, key, back, dir = 0) {
    const g = c.getContext('2d'), tag = c.tag = {}; let i = 0; g.imageSmoothingEnabled = false;
    const f = () => {
      if ((!c.isConnected && i) || c.tag !== tag) return; const W = c.width, x = W / 2, y = c.height - (W > 30 ? 8 : 1), T = i * .17; g.clearRect(0, 0, W, c.height);
      if (back && W > 30) {
        if (back === 'lotus') { g.save(); g.globalCompositeOperation = 'lighter'; g.translate(x, y - 1); g.scale(1, .5); g.rotate(T * .8); const m = IMG['fx/v_lotus']; g.drawImage(m, -20, -20, 40, 40); g.restore(); }
        else if (back === 'swords') { for (let k = 0; k < 8; k++) { const a = T * .9 + k / 8 * TAU, m = IMG['item/w_katana']; g.save(); g.translate(x + Math.cos(a) * 17, y - 11 + Math.sin(a) * 17); g.rotate(a + Math.PI / 2); g.drawImage(m, -m.width / 2 * .6, -m.height / 2 * .6, m.width * .6, m.height * .6); g.restore(); } }
        else drawWings(g, back, x, y - 9, T);
      }
      const m = IMG[key], fw = m.width >> 2, fh = Math.round(m.height / CHAR_ROWS), sc = Math.min(W / fw, c.height / fh); g.drawImage(m, dir * fw, (4 + i % 6) * fh, fw, fh, Math.round(x - fw * sc / 2), Math.round(c.height + 1 - fh * sc), Math.round(fw * sc), Math.round(fh * sc)); i++; setTimeout(f, 170);
    }; f();
  },
  tab_look(p, sel) {
    const S = G.S, all = Object.keys(ITEMS).filter(isLook), WH = { o_bamboo: 'Thành chủ tặng, hoặc mua của Cẩm Nương', o_crane: 'Mua của Cẩm Nương ở Hồng Diệp Thành', o_fox: 'Vượt tầng 5 Vạn Yêu Tháp', o_royal: 'Bình định Bát Hoang', b_lotus: 'Xong việc cho Cẩm Nương', b_phoenix: 'Vượt tầng 10 Vạn Yêu Tháp', b_swords: 'Vượt tầng 20 Vạn Yêu Tháp' }; for (const b in BOSSES) for (const d in BOSSES[b].drops || {}) if (isLook(d)) WH[d] = 'Rơi từ ' + BOSSES[b].name; if (!sel) sel = S.eq.outfit || S.eq.back || 'o_bamboo';
    const it = ITEMS[sel], own = !!S.inv[sel], on = S.eq[it.type] === sel, cell = i => `<button class="cell${i === sel ? ' sel' : ''}${S.inv[i] ? '' : ' no'}" data-i="${i}" aria-label="${ITEMS[i].name}">${lookIcon(i, 1.9)}${S.eq[ITEMS[i].type] === i ? '<span class="e">E</span>' : ''}</button>`;
    p.innerHTML = `<div class="look"><div class="stage"><canvas width="48" height="48"></canvas><button class="btn" data-turn>Xoay</button></div><div class="sets"><h3>Y phục</h3><div class="grid">${all.filter(i => ITEMS[i].type === 'outfit').map(cell).join('')}</div><h3>Pháp tướng</h3><div class="grid">${all.filter(i => ITEMS[i].type === 'back').map(cell).join('')}</div></div><div class="info"><h3>${it.name}</h3><p>${it.desc}</p>${this.lines(sel)}${own ? '' : `<p class="how">${WH[sel] || ''}</p>`}<div class="acts"><button class="btn" data-w ${own ? '' : 'disabled'}>${!own ? 'Chưa có' : on ? 'Cởi ra' : 'Mặc'}</button></div></div></div>`;
    // xem thử cả món chưa có
    const key = it.type === 'outfit' ? `char/${S.hero}_${it.look}` : G.look(), back = it.type === 'back' ? it.fx : S.eq.back && ITEMS[S.eq.back].fx, c = p.querySelector('canvas'), D = [0, 2, 1, 3]; let d = 0; this.anim(c, key, back); p.querySelector('[data-turn]').onclick = () => { d++; this.anim(c, key, back, D[d % 4]); Sound.sfx('move', .5); };
    p.querySelectorAll('.cell').forEach(b => b.onclick = () => { Sound.sfx('move', .5); this.tab_look(p, b.dataset.i); }); p.querySelector('[data-w]').onclick = () => { S.eq[it.type] = on ? null : sel; Sound.sfx('ok2'); G.calc(); this.tab_look(p, sel); };
  },
  // ----- Đột phá: bảng kiểm, tỉ lệ, độ kiếp né sét -----
  breakWindow() {
    const S = G.S, kp = kiepOf(S.lvl), [x, y] = G.breakOdds(), next = Math.min(MAX_LEVEL, S.lvl + 1);
    const rows = [
      ['Tu vi viên mãn', S.breakReady, `${fmt(S.exp)} / ${fmt(expNeed(S.lvl))}`],
      ['Khí vận', (S.luck || 0) >= 20, fmt(S.luck || 0)],
      ['Đạo tâm', true, `${S.dao || 0} / 5`],
      ['Phá Cảnh Đan', !!S.inv.exp, S.inv.exp ? `×${S.inv.exp}` : 'không có'],
    ];
    const w = this.show(`<div class="head"><h2>Đột phá · ${realmFull(S.lvl)}</h2><button class="x">✕</button></div>
      <div class="pane"><div class="bk"><p class="bkt">${realmFull(S.lvl)} → <b>${realmFull(next)}</b></p>
      <div class="bklist">${rows.map(r => `<div class="stat"><span>${r[1] ? '✓' : '·'} ${r[0]}</span><b>${r[2]}</b></div>`).join('')}</div>
      <p class="bkh">${kp.name}: ${kp.bolts} đạo sét, mỗi đạo báo trước. Né càng nhiều, phẩm càng cao. Trúng sét mất 12% sinh lực; gục là hỏng đột phá.</p>
      <div class="bkuse">${['dinhtam', 'hdao', 'khi'].map(id => S.inv[id] ? `<button class="btn" data-use="${id}">${ITEMS[id].name} ×${S.inv[id]}</button>` : `<span class="bknone">${ITEMS[id].name}</span>`).join('')}</div>
      <div class="bkrow"><span class="odds">Tỉ lệ <b>${x}% ~ ${y}%</b>${S.keep ? ' · <em style="color:var(--jade3)">Hộ Đạo Phù</em>' : ''}</span><button class="btn" data-kiep>Bắt đầu độ kiếp</button></div></div></div>`, { cls: 'small', lock: true });
    w.querySelectorAll('[data-use]').forEach(b => b.onclick = () => { Sound.sfx('move', .5); G.use(b.dataset.use); this.breakWindow(); });
    const go = w.querySelector('[data-kiep]');
    go.onclick = () => { Sound.sfx('power', .7); this.kiepGame(w.querySelector('.bk')); };
  },
  kiepGame(box) {
    const S = G.S, kp = kiepOf(S.lvl), n = kp.bolts, spd = kp.speed;
    const zoneW = Math.max(13, 28 - realmIdx(S.lvl) * 1.6);
    let i = 0, score = 0, alive = true, pos = 0, dir = 1, raf = 0, zs = 30, last = 0, busy = false;
    box.innerHTML = `<p class="bkt">${kp.name}</p><p class="bkh">Bấm <b>Né</b> (hoặc Space) khi con trỏ nằm trong vùng sáng.</p>
      <div class="ktrack"><i class="kzone"></i><s class="kneedle"></s></div>
      <div class="kdots">${Array.from({ length: n }, () => '<i></i>').join('')}</div>
      <div class="bkrow"><span class="khp"></span><button class="btn" data-hit>Né</button></div>
      <p class="kres"></p>`;
    const tr = box.querySelector('.ktrack'), zn = box.querySelector('.kzone'), nd = box.querySelector('.kneedle'),
      dots = [...box.querySelectorAll('.kdots i')], hpEl = box.querySelector('.khp'), res = box.querySelector('.kres'), hitB = box.querySelector('[data-hit]');
    const newZone = () => { zs = rand(4, 96 - zoneW); zn.style.left = zs + '%'; zn.style.width = zoneW + '%'; };
    const hud = () => hpEl.textContent = `Sinh lực ${Math.max(0, Math.round(S.hp))} / ${G.st.hp}`;
    newZone(); hud();
    const loop = t => {
      if (!box.isConnected || !alive) return;
      const dt = Math.min(.05, (t - (last || t)) / 1000); last = t;
      pos += dir * dt * 96 * spd; if (pos > 100) { pos = 100; dir = -1; } if (pos < 0) { pos = 0; dir = 1; }
      nd.style.left = pos + '%'; raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const finish = () => {
      alive = false; cancelAnimationFrame(raf); hitB.disabled = true;
      const [x, y] = G.breakOdds(), p = x + (y - x) * (score / n), ok = (S.hp > 0 && Math.random() * 100 < p);
      if (ok) {
        res.innerHTML = `<b style="color:var(--jade3)">Đột phá thành công</b> — né ${score}/${n} đạo sét.`;
        Sound.sfx('levelup'); G.breakThrough(score);
      } else {
        const forced = G.breakFail();
        res.innerHTML = forced
          ? `<b style="color:var(--jade3)">Đạo tâm đã đủ — đột phá thành công</b> — né ${score}/${n} đạo sét.`
          : `<b style="color:var(--red)">Đột phá thất bại</b> — né ${score}/${n} đạo sét. Mất 10% tu vi, đạo tâm +1.`;
        Sound.sfx(forced ? 'levelup' : 'over', .7);
      }
      const b = el('button', 'btn', 'Đóng'); b.onclick = () => this.close(); box.querySelector('.bkrow').append(b);
      if (!ok) S.hp = Math.max(1, S.hp);
    };
    const hit = () => {
      if (!alive || busy) return; busy = true; setTimeout(() => busy = false, 120);
      const good = pos >= zs && pos <= zs + zoneW;
      if (good) { score++; dots[i].className = 'on'; Sound.sfx('ok2', .6); }
      else { S.hp = Math.max(0, S.hp - G.st.hp * .12); dots[i].className = 'no'; Sound.sfx('hurt', .8); G.shake(6); hud(); }
      if (S.hp <= 0) { finish(); return; }
      i++; if (i >= n) { finish(); return; }
      newZone();
    };
    hitB.onclick = hit;
    this.kiepHit = hit;
  },
  tab_skill(p, pick) {
    const S = G.S, own = (HERO_KIT[S.hero] || []).filter(k => S.skills[k] && !SKILLS[k].passive); if (!pick || !S.skills[pick]) pick = null; const u = ULTS[S.hero];
    p.innerHTML = `<div class="bind"><p>${pick ? `Chọn ô để gắn <b>${SKILLS[pick].name}</b>.` : own.length ? 'Bấm biểu tượng chiêu bên dưới, rồi chọn ô để gắn.' : 'Lên cấp 2 để lĩnh ngộ chiêu đầu tiên.'} Điểm ngộ đạo: <b>${S.sp}</b> · Điểm tiềm năng: <b>${S.potPts || 0}</b> (cộng ở tab Nhân vật)</p><div class="slots">${S.slots.map((k, i) => `<button class="cell${pick ? ' sel' : ''}" data-s="${i}" aria-label="Ô ${i + 1}">${k ? `<img class="sk" src="assets/ui/${SKILLS[k].icon}.png" alt="">` : ''}<span class="e">${i + 1}</span></button>`).join('')}</div></div><div class="row ult"><div class="cell"><img class="sk" src="assets/ui/s_ult.png" alt="" ${S.lvl < ULT_LVL ? 'style="opacity:.35"' : ''}></div><div class="t"><h3>${u.name}</h3><p>${u.desc} Tuyệt kỹ dùng khi nộ khí đầy. Đánh trúng và trúng đòn đều tăng nộ.</p></div><span>${S.lvl < ULT_LVL ? `Cấp ${ULT_LVL}` : `Nộ ${Math.floor(S.fury || 0)}%`}</span></div>` + '<h3 class="skh">Công pháp chủ động · ' + HEROES.find(q => q.id === S.hero).title + '</h3>' + (HERO_KIT[S.hero] || []).filter(k => !SKILLS[k].passive).map(k => { const s = SKILLS[k], l = S.skills[k] || 0, lock = !s.passive && !l, img = `<img class="sk" src="assets/ui/${s.icon}.png" alt="" ${lock ? 'style="opacity:.35"' : ''}>`; return `<div class="row">${s.passive || lock ? `<div class="cell">${img}</div>` : `<button class="cell${pick === k ? ' sel' : ''}" data-p="${k}" aria-label="Gắn ${s.name}">${img}${S.slots.includes(k) ? `<span class="e">${S.slots.indexOf(k) + 1}</span>` : ''}</button>`}<div class="t"><h3>${s.name}<span class="pips">${Array.from({ length: SKILL_MAX }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</span></h3><p>${s.desc} ${s.passive ? '' : `Tốn ${s.mp} linh lực, hồi chiêu ${String(s.cd).replace('.', ',')} giây${l ? `, sát thương ${Math.round(s.mul(l) * 100)}%` : ''}.`}</p></div><button class="btn" data-k="${k}" ${lock || l >= SKILL_MAX || !S.sp ? 'disabled' : ''}>${lock ? (s.book ? 'Cần bí kíp' : `Cấp ${s.lvl}`) : l >= SKILL_MAX ? 'Tối đa' : 'Nâng'}</button></div>`; }).join('') + '<h3 class="skh">Nội công bị động</h3>' + (HERO_KIT[S.hero] || []).filter(k => SKILLS[k].passive).map(k => { const s2 = SKILLS[k], l2 = S.skills[k] || 0; return `<div class="row"><div class="cell"><img class="sk" src="assets/ui/${s2.icon}.png" alt=""></div><div class="t"><h3>${s2.name}<span class="pips">${Array.from({ length: SKILL_MAX }, (_, i) => `<i class="${i < l2 ? 'on' : ''}"></i>`).join('')}</span></h3><p>${s2.desc}</p></div><button class="btn" data-k="${k}" ${l2 >= SKILL_MAX || !S.sp ? 'disabled' : ''}>${l2 >= SKILL_MAX ? 'Tối đa' : 'Nâng'}</button></div>`; }).join('');
    const redo = q => { const y = p.scrollTop; this.tab_skill(p, q); p.scrollTop = y; };
    p.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; if (S.sp < 1) return; S.sp--; S.skills[k] = (S.skills[k] || 0) + 1; Sound.sfx('power', .7); G.calc(); redo(pick); });
    p.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { Sound.sfx('move', .5); const q = b.dataset.p === pick ? null : b.dataset.p; this.tab_skill(p, q); if (q) p.scrollTop = 0; });
    p.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const i = +b.dataset.s; if (!pick) { if (S.slots[i]) this.tab_skill(p, S.slots[i]); return; } const o = S.slots.indexOf(pick); if (o >= 0) S.slots[o] = S.slots[i]; S.slots[i] = pick; Sound.sfx('ok2'); redo(null); });
  },
  tab_quest(p) {
    const S = G.S; let h = `<div class="row"><div class="t"><h3 style="color:var(--moon)">${MAIN[S.main].title}</h3><p>${MAIN[S.main].text}${MAIN[S.main].n ? ` (${S.mainN}/${MAIN[S.main].n})` : ''}</p></div></div>`; const rw = r => Object.keys(r).map(k => k === 'skill' ? SKILLS[r[k]].name : k === 'coin' ? `${r[k]} linh thạch` : `${ITEMS[k].name}${r[k] > 1 ? ' ×' + r[k] : ''}`).join(', ');
    for (const k in SIDE) { const s = S.side[k], q = SIDE[k]; if (!s && (!G.reached(q.req) || G.sideOf(q.npc) !== k)) continue; h += `<div class="row"><div class="t"><h3>${s ? q.title : 'Chưa nhận'}</h3><p>${s ? (s.s === 3 ? 'Đã hoàn thành.' : `${q.text} (${s.n}/${q.n}). Thưởng: ${rw(q.reward)}.`) : `${WHO(q.npc).name} ở ${MAPS[WHO(q.npc).map].name} đang cần giúp đỡ.`}</p></div></div>`; } p.innerHTML = h;
  },
  tab_map(p, area) {
    const sw = `<div class="sw"><button class="btn" data-v="0" ${area ? '' : 'disabled'}>Thế giới</button><button class="btn" data-v="1" ${area ? 'disabled' : ''}>Khu vực này</button></div>`, bind = () => p.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { Sound.sfx('move', .5); this.tab_map(p, +b.dataset.v); });
    if (!area) {
      const S = G.S, goal = MAIN[S.main].map, info = m => { const d = MAPS[m], been = S.been[m], b = d.boss && !d.tower && BOSSES[d.boss[0]]; return been ? `<b>${d.name}</b> ${d.lv || 'Nơi yên bình'}. ${d.tower ? `Kỷ lục tầng ${S.tower || 0}.` : b ? (S.bosses[d.boss[0]] ? `Đã hạ ${b.name}.` : `Yêu vương: ${b.name}, cấp ${b.lvl}.`) : ''} ${S.shrines[m] && m !== S.map ? 'Đến linh đàn để dịch chuyển tới đây.' : ''}` : '<b>Chưa khám phá</b>'; };
      p.innerHTML = `<div class="mapwrap">${sw}<div class="world">${Object.keys(MAPS).map(m => { const d = MAPS[m]; return `<button class="pin${m === S.map ? ' here' : ''}${m === goal ? ' goal' : ''}${S.been[m] ? '' : ' un'}" data-m="${m}" style="left:${d.pin[0]}%;top:${d.pin[1]}%"><i></i><span>${S.been[m] ? d.name : '???'}</span></button>`; }).join('')}</div><p class="pi">${info(S.map)}</p></div>`; bind(); p.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { Sound.sfx('move', .5); p.querySelector('.pi').innerHTML = info(b.dataset.m); }); return;
    }
    const W = G.W, s = 6; p.innerHTML = `<div class="mapwrap">${sw}<h3>${W.def.name}</h3><canvas width="${W.w * s}" height="${W.h * s}"></canvas><p>Trắng: bạn. Vàng: đích nhiệm vụ. Tím: linh đàn, cổng. Xanh: dân làng. Cam: rương chưa mở.</p></div>`; bind(); const g = p.querySelector('canvas').getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(W.mini, 0, 0, W.w * s, W.h * s); const k = s / TILE, dot = (x, y, c, r) => { g.fillStyle = '#071a20'; g.fillRect(x * k - r - 2, y * k - r - 2, r * 2 + 4, r * 2 + 4); g.fillStyle = c; g.fillRect(x * k - r, y * k - r, r * 2, r * 2); }; for (const n of G.npcs) dot(n.x, n.y, '#9fe0ff', 3); for (const c of W.chests) if (!G.S.chests[c.id]) dot(c.x, c.y, '#ff9a4d', 3); if (W.def.shrine) dot(W.def.shrine[0] * 16 + 16, W.def.shrine[1] * 16 + 16, '#b99cff', 4); for (const q of G.portals) dot(q.x, q.y, '#c08aff', 5); const go = this.goalPos(); if (go) dot(clamp(go[0], 12, W.w * 16 - 12), clamp(go[1], 12, W.h * 16 - 12), '#fbdc74', 5); dot(G.P.x, G.P.y, '#fff', 4);
    g.font = '700 17px Handjet'; g.textAlign = 'center'; g.lineWidth = 4; for (const e of W.def.exits) { const x = clamp((e.x + e.w / 2) * s, 46, W.w * s - 46), y = clamp((e.y + e.h / 2) * s, 20, W.h * s - 10) + (e.h > 1 ? 34 : 0); g.strokeStyle = '#071a20'; g.strokeText(MAPS[e.to].name, x, y); g.fillStyle = '#dff0dc'; g.fillText(MAPS[e.to].name, x, y); }
  },
  // Yêu lục: sổ tay quái và yêu vương đã gặp
  tab_dex(p) {
    const S = G.S, AI = { melee: 'Áp sát', hop: 'Nhảy bổ', shoot: 'Bắn xa', charge: 'Húc thẳng', fly: 'Bay lượn', bomb: 'Tự nổ', burrow: 'Độn thổ', mage: 'Gọi phép' }, at = {}; for (const m in MAPS) for (const q of MAPS[m].mobs || []) (at[q[0]] = at[q[0]] || new Set()).add(m); const K = Object.keys(MOBS), B = Object.keys(BOSSES), n = K.filter(k => S.seen[k]).length, bn = B.filter(k => S.seen[k] || S.bosses[k]).length;
    p.innerHTML = `<p class="dexn">Yêu vương <b>${bn}/${B.length}</b>, yêu quái <b>${n}/${K.length}</b> · yêu thú chia 16 bậc, bậc càng cao càng dữ</p><div class="dex">${B.map(k => { const on = S.seen[k] || S.bosses[k], b = BOSSES[k]; return `<div class="dx boss${on ? '' : ' un'}"><div class="cell"><img src="assets/face/boss_${k}.png" alt=""></div><div><h3>${on ? b.name : '???'}</h3><p>${on ? `${b.title} · bậc ${tierOf(b.lvl)}. Đã hạ ${fmt(S.seen[k] || 1)}` : 'Chưa hạ'}</p></div></div>`; }).join('')}${K.map(k => { const on = S.seen[k], m = MOBS[k]; return `<div class="dx${on ? '' : ' un'}"><div class="cell"><span class="mb" style="background-image:url(assets/${m.char ? 'char' : 'mon'}/${k}.png${AV})"></span></div><div><h3>${on ? m.name : '???'}${on ? `<em class="tier">bậc ${tierOf(lvOf(k))}</em>` : ''}</h3><p>${on ? `${AI[m.ai]}${m.shell ? ', có mai' : ''}${m.split ? ', tách đôi' : ''}. Đã diệt ${fmt(on)}` : at[k] ? [...at[k]].map(q => S.been[q] ? MAPS[q].name : 'Nơi chưa khám phá').join(', ') : ''}</p></div></div>`; }).join('')}</div>`;
  },
  settings(p, title) {
    p.innerHTML = `<div class="set"><label for="vm">Nhạc nền</label><input id="vm" type="range" min="0" max="1" step=".05" value="${this.set.music}"></div><div class="set"><label for="vs">Âm thanh</label><input id="vs" type="range" min="0" max="1" step=".05" value="${this.set.sfx}"></div><div class="set"><label>Rung màn hình</label><button class="btn" id="sh">${this.set.shake ? 'Bật' : 'Tắt'}</button></div><div class="set"><label>Hiệu ứng ánh sáng</label><button class="btn" id="gx">${GFX[this.set.gfx || 'auto']}</button></div>` + (title ? '' : `<div class="set"><label>Tiến trình tự lưu khi đổi bản đồ, xong nhiệm vụ và đóng bảng.</label><button class="btn" id="sv">Lưu ngay</button></div><div class="set"><label>Về màn hình chính</label><button class="btn" id="qt">Thoát</button></div>`) + (Input.touch ? '' : `<div class="keys"><b>WASD</b><span>Di chuyển</span><b>J, chuột trái</b><span>Đánh, giữ để đánh liên tục</span><b>K, Shift</b><span>Lướt né đòn</span><b>1 2 3 4</b><span>Công pháp</span><b>F, 5</b><span>Tuyệt kỹ khi nộ khí đầy</span><b>Q, R</b><span>Uống đan sinh lực, linh lực</span><b>E</b><span>Trò chuyện, mở rương, hái thuốc</span><b>B C T V L M</b><span>Túi đồ, nhân vật, trang phục, công pháp, nhiệm vụ, bản đồ</span></div>`);
    const sv = () => { store.set(SET_KEY, this.set); Sound.vol.music = this.set.music; Sound.vol.sfx = this.set.sfx; Sound.apply(); }; p.querySelector('#vm').oninput = e => { this.set.music = +e.target.value; sv(); }; p.querySelector('#vs').oninput = e => { this.set.sfx = +e.target.value; sv(); }; p.querySelector('#vs').onchange = () => Sound.sfx('coin'); p.querySelector('#sh').onclick = e => { this.set.shake = !this.set.shake; e.target.textContent = this.set.shake ? 'Bật' : 'Tắt'; sv(); }; p.querySelector('#gx').onclick = e => { const k = Object.keys(GFX); this.set.gfx = k[(k.indexOf(this.set.gfx || 'auto') + 1) % 3]; e.target.textContent = GFX[this.set.gfx]; sv(); }; if (!title) { p.querySelector('#sv').onclick = () => { G.save(); this.toast('Đã lưu'); }; p.querySelector('#qt').onclick = () => { if (G.boss && G.boss.awake) { this.toast('Không thể thoát khi đang giao chiến'); return; } this.close(true); this.title(); }; }
  },
  tab_sys(p) { this.settings(p); },

  // ----- Cửa hàng, lò rèn, luyện đan, linh đàn -----
  shop(kind, mode = 'buy', sel) {
    const S = G.S, list = mode === 'buy' ? ({ smith: SHOP_SMITH, potion: SHOP_POTION, silk: SHOP_SILK, trade: SHOP_TRADE })[kind].filter(i => G.reached(SHOP_REQ[i])) : Object.keys(S.inv).filter(i => ITEMS[i] && ITEMS[i].type !== 'key' && !Object.values(S.eq).includes(i)).sort(this.order), sell = i => ITEMS[i].sell || Math.floor(ITEMS[i].price * .4); if (!list.includes(sel)) sel = list[0]; const it = ITEMS[sel], cost = it ? (mode === 'buy' ? it.price : sell(sel)) : 0, own = it && mode === 'buy' && ['weapon', 'armor', 'gem', 'outfit', 'back'].includes(it.type) && S.inv[sel];
    const w = this.show(`<div class="head"><div class="tabs"><button class="${mode === 'buy' ? 'on' : ''}" data-m="buy">Mua</button><button class="${mode === 'sell' ? 'on' : ''}" data-m="sell">Bán</button></div>${this.purse()}<button class="x">Đóng</button></div><div class="pane"><div class="cols"><div class="pane"><div class="grid">${list.map(i => this.cell(i, mode === 'sell' ? S.inv[i] : 1, i === sel)).join('') || '<p>Không có gì để bán.</p>'}</div></div><div class="info">${it ? `<h3>${this.iname(sel)}</h3><p>${it.desc}</p>${this.lines(sel)}${this.cmp(sel)}<div class="acts"><button class="btn" data-n="1" ${own || (mode === 'buy' && S.coin < cost) ? 'disabled' : ''}>${own ? 'Đã có' : `${mode === 'buy' ? 'Mua' : 'Bán'}, ${fmt(cost)}`}</button>${['use', 'mat'].includes(it.type) ? `<button class="btn" data-n="5" ${mode === 'buy' ? (S.coin < cost * 5 ? 'disabled' : '') : (S.inv[sel] < 5 ? 'disabled' : '')}>×5, ${fmt(cost * 5)}</button>` : ''}</div>` : ''}</div></div></div>`);
    w.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { Sound.sfx('move', .5); this.shop(kind, b.dataset.m); }); w.querySelectorAll('.cell').forEach(b => b.onclick = () => { Sound.sfx('move', .5); this.shop(kind, mode, b.dataset.i); });
    w.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { const n = +b.dataset.n; if (mode === 'buy') { if (S.coin < cost * n) return; S.coin -= cost * n; G.give(sel, n, true); this.toast(`Đã mua ${it.name}${n > 1 ? ' ×' + n : ''}`, isLook(sel) ? null : itemKey(sel)); } else { if (!G.take(sel, n)) return; S.coin += cost * n; G.checkSide(); } Sound.sfx('gold'); G.calc(); this.shop(kind, mode, sel); });
  },
  cmp(id) { const it = ITEMS[id], c = G.S.eq[it.type]; if (!c || c === id || !['weapon', 'armor'].includes(it.type)) return ''; const v = i => Math.round((ITEMS[i].atk || ITEMS[i].def) * (1 + .12 * (G.S.enh[i] || 0))), d = v(id) - v(c); return `<p>So với ${this.iname(c)}: <b class="${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '+' : ''}${d}</b></p>`; },
  enhance() {
    const S = G.S, ids = Object.keys(S.inv).filter(i => ITEMS[i] && ['weapon', 'armor'].includes(ITEMS[i].type)).sort(this.order);
    const w = this.show(`<div class="head"><h2>Cường hoá</h2>${this.purse()}<button class="x">Đóng</button></div><div class="pane"><p style="padding:0 4px 4px">Huyền Thiết hiện có: ${S.inv.ore || 0}. Mỗi bậc tăng 12% chỉ số gốc.</p>${ids.map(i => { const e = S.enh[i] || 0, c = enhCost(e), it = ITEMS[i], b = it.atk || it.def, mx = e >= ENHANCE_MAX, ok = !mx && S.coin >= c.coin && (S.inv.ore || 0) >= c.ore; return `<div class="row"><div class="cell">${itemIcon(i)}</div><div class="t"><h3>${this.iname(i)}</h3><p>${mx ? 'Đã đạt bậc cao nhất.' : `${it.atk ? 'Công lực' : 'Phòng thủ'} ${one(b * (1 + .12 * e))} lên <b class="up">${one(b * (1 + .12 * (e + 1)))}</b>. <span class="${S.coin < c.coin ? 'down' : ''}">${fmt(c.coin)} linh thạch</span>, <span class="${(S.inv.ore || 0) < c.ore ? 'down' : ''}">${c.ore} Huyền Thiết</span>`}</p></div><button class="btn" data-i="${i}" ${ok ? '' : 'disabled'}>Rèn</button></div>`; }).join('')}</div>`);
    w.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const i = b.dataset.i, c = enhCost(S.enh[i] || 0); if (S.coin < c.coin || !G.take('ore', c.ore)) return; S.coin -= c.coin; S.enh[i] = (S.enh[i] || 0) + 1; Sound.sfx('hit2'); Sound.sfx('power', .6); G.calc(); this.toast(`${this.iname(i)} hoàn thành`, itemKey(i)); const y = w.querySelector('.pane').scrollTop; this.enhance(); $('#layer .pane').scrollTop = y; });
  },
  craft() {
    const S = G.S, w = this.show(`<div class="head"><h2>Luyện đan</h2><button class="x">Đóng</button></div><div class="pane">${RECIPES.map((r, i) => { const ok = Object.keys(r.need).every(k => (S.inv[k] || 0) >= r.need[k]); return `<div class="row"><div class="cell">${itemIcon(r.out)}${r.n > 1 ? `<s>${r.n}</s>` : ''}</div><div class="t"><h3>${ITEMS[r.out].name}${r.n > 1 ? ' ×' + r.n : ''}</h3><p>${ITEMS[r.out].desc}</p><p class="need">${Object.keys(r.need).map(k => `<span class="${(S.inv[k] || 0) < r.need[k] ? 'no' : ''}">${ITEMS[k].name} ${S.inv[k] || 0}/${r.need[k]}</span>`).join('')}</p></div><button class="btn" data-r="${i}" ${ok ? '' : 'disabled'}>Luyện</button></div>`; }).join('')}</div>`);
    w.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const r = RECIPES[b.dataset.r]; for (const k in r.need) if ((S.inv[k] || 0) < r.need[k]) return; for (const k in r.need) G.take(k, r.need[k]); G.give(r.out, r.n, true); G.checkSide(); Sound.sfx('magic'); this.toast(`Luyện thành ${ITEMS[r.out].name}`, itemKey(r.out)); this.craft(); });
  },
  shrine() {
    const S = G.S, w = this.show(`<div class="head"><h2>Linh đàn</h2><button class="x">Đóng</button></div><div class="pane"><p style="padding:0 4px 6px">Sinh lực và linh lực đã hồi đầy, tiến trình đã lưu. Bạn có thể dịch chuyển tới linh đàn từng kích hoạt.</p>${REGIONS.map(r => { const on = S.shrines[r], here = r === S.map; return `<div class="row"><div class="t"><h3>${on ? MAPS[r].name : 'Chưa kích hoạt'}</h3></div><button class="btn" data-g="${r}" ${on && !here ? '' : 'disabled'}>${here ? 'Đang ở đây' : 'Dịch chuyển'}</button></div>`; }).join('')}</div>`, { cls: 'small' }); w.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { this.close(true); Sound.sfx('spirit'); G.go(b.dataset.g, 'shrine'); });
  },
  death(lost) { const w = this.show(`<div class="pane" style="text-align:center;display:grid;gap:12px;justify-items:center"><h2 style="font-size:40px;color:var(--red)">Trọng thương</h2><p>${lost ? `Bạn đánh rơi ${fmt(lost)} linh thạch.` : 'Bạn vẫn giữ được mọi thứ.'} ${G.S.lvl < 3 ? 'Khi quái nháy trắng là sắp ra đòn, hãy lướt đi.' : 'Thử cường hoá vũ khí hoặc nâng công pháp trước khi quay lại.'}</p><button class="btn">Hồi sinh ở Linh đàn</button></div>`, { cls: 'small', lock: true, onclose: () => G.revive() }); const b = w.querySelector('.btn'); b.onclick = () => this.close(); b.focus(); },

  // ----- Màn hình chính -----
  title() {
    G.mode = 'title'; $('#hud').hidden = true; Sound.play('title'); const s = store.get(SAVE_KEY), T = $('#title'); T.hidden = false; const ok = s && (s.v === 1 || s.v === 2) && MAPS[s.map]; T.innerHTML = `<div class="bg"></div><div class="tt"><h1><span>Bát Hoang</span><span>Lục</span></h1><p class="build">${BUILD}</p><nav>${ok ? `<button data-a="cont">Tiếp tục<small>${HEROES.find(h => h.id === s.hero).name} · ${realmFull(s.lvl)} · ${MAPS[s.map].name}</small></button>` : ''}<button data-a="new">Chơi mới</button><button data-a="set">Cài đặt</button><button data-a="cred">Ghi công</button></nav></div>`; this.back = null;
    const on = (a, f) => { const b = T.querySelector(`[data-a=${a}]`); if (b) b.onclick = () => { Sound.init(); Sound.sfx('ok'); f(); }; }; on('cont', () => G.start(G.migrate(s), 'shrine')); on('new', () => this.pickHero(ok)); on('set', () => { const w = this.show('<div class="head"><h2>Cài đặt</h2><button class="x">Đóng</button></div><div class="pane"></div>', { cls: 'small', noSave: true }); this.settings(w.querySelector('.pane'), true); }); on('cred', () => this.credits());
  },
  credits() { this.show(`<div class="head"><h2>Ghi công</h2><button class="x">Đóng</button></div><div class="pane"><div class="row"><div class="t"><h3>Ninja Adventure Asset Pack</h3><p>Đồ hoạ, nhạc và âm thanh của pixel-boy và AAA, giấy phép CC0 1.0. pixel-boy.itch.io</p></div></div><div class="row"><div class="t"><h3>Handjet</h3><p>Phông chữ của Rosetta, giấy phép SIL Open Font License 1.1.</p></div></div><div class="row"><div class="t"><h3>Tranh minh hoạ</h3><p>Tranh bìa là biểu tượng gốc của ứng dụng Bát Hoang Lục. Tranh nhân vật, bản đồ thế giới và ba hiệu ứng tuyệt kỹ được tạo bằng AI cho game này.</p></div></div></div>`, { cls: 'small' }); },
  pickHero(warn) {
    const T = $('#title'); let sel = 0; const d = el('div', 'pick', `<h2>Chọn nhân vật</h2><div class="cards">${HEROES.map((h, i) => `<button class="card" data-h="${i}"><div class="pa"><img src="assets/art/${h.id}.png${AV}" alt=""><canvas width="40" height="60"></canvas></div><h3>${h.name}</h3><p>${h.title}. ${h.desc}</p><div class="m">${[['Sinh lực', h.hp / 150], ['Linh lực', h.mp / 90], ['Công lực', h.atk / 13], ['Chí mạng', h.crit / .18]].map(r => `<span>${r[0]}</span><div><i style="width:${r[1] * 100}%"></i></div>`).join('')}</div><small>${ULTS[h.id].name}</small></button>`).join('')}</div>${warn ? '<p style="color:#ff8a78">Bắt đầu mới sẽ xoá tiến trình đang lưu.</p>' : ''}<div class="go"><button class="btn" data-b>Quay lại</button><button class="btn" data-g>Bắt đầu</button></div>`); T.append(d);
    const C = [...d.querySelectorAll('.card')], up = () => C.forEach((c, i) => c.classList.toggle('on', i === sel)); up(); C.forEach((c, i) => { this.anim(c.querySelector('canvas'), 'char/' + HEROES[i].id); c.onclick = () => { sel = i; up(); Sound.sfx('move', .6); }; }); this.back = () => { d.remove(); this.back = null; Sound.sfx('cancel', .5); }; d.querySelector('[data-b]').onclick = () => this.back(); d.querySelector('[data-g]').onclick = () => { this.back = null; Sound.init(); Sound.sfx('success'); G.start(G.newState(HEROES[sel].id), 'start'); };
  },
  ending() {
    const S = G.S, T = $('#title'); G.mode = 'title'; $('#hud').hidden = true; Sound.play('ending'); T.hidden = false; T.innerHTML = `<div class="bg" style="opacity:.35"></div><div class="end" style="background:none"><div class="in"><h1>Bát Hoang bình định</h1><p>Ma Long đã bị diệt, ba Linh Ấn trở về nơi cũ. Còn ${HEROES.find(h => h.id === S.hero).name}, người ta kể rằng vẫn thường thấy bóng áo ấy trên đỉnh núi, dưới trăng.</p><div class="sum"><span><b>${S.lvl}</b>Cấp</span><span><b>${fmt(S.kills)}</b>Yêu quái đã diệt</span><span><b>${this.clock(S.time)}</b>Thời gian</span><span><b>${S.deaths}</b>Lần trọng thương</span></div><p>Đồ hoạ và âm nhạc: Ninja Adventure, pixel-boy và AAA.</p><button class="btn">Tiếp tục ngao du</button></div></div>`; T.querySelector('.btn').onclick = () => { G.mode = 'play'; G.save(); T.hidden = true; $('#hud').hidden = false; Sound.play('village'); this.quest(); this.toast('Các yêu vương hồi sinh, mạnh hơn trước'); };
  },
};

// Nút Back trên Android. Trả về 'exit' khi đang ở màn hình chính.
window.onBack = () => {
  if (UI.sayState) return '';
  if (G.mode === 'title' && !UI.panel && !UI.back) return 'exit';
  UI.key('Escape'); return '';
};

// ----- Khởi động -----
(async () => {
  Sound.vol.music = UI.set.music; Sound.vol.sfx = UI.set.sfx; UI.touchMode(); $('#talk').addEventListener('click', () => UI.tapLine());
  document.querySelectorAll('[data-menu]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); if (G.playing()) UI.menu(b.dataset.menu); })); $('#mapbox').style.pointerEvents = 'auto'; $('#mapbox').addEventListener('click', () => { if (G.playing()) UI.menu('map'); });
  addEventListener('resize', () => G.resize()); addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('visibilitychange', () => { Sound.hush(document.hidden); if (document.hidden) { Input.reset(); if (G.mode === 'play') G.save(); } });
  try { await Promise.all([loadImages(p => { const i = $('.load i'); if (i) i.style.width = p * 100 + '%'; }), document.fonts.load('700 20px Handjet', 'Bát Hoang ệ'), document.fonts.load('500 20px Handjet', 'Bát Hoang ệ')]); } catch (e) { $('.load p').textContent = e.message + '. Hãy tải lại trang.'; return; }
  for (const h of HEROES) { const i = new Image(); i.src = `assets/art/${h.id}.png${AV}`; }
  Input.init(); G.resize(); UI.title(); G.loop();
})();
