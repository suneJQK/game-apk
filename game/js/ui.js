/* Giao diện DOM, bàn phím/cảm ứng, menu và HUD. */
'use strict';
Object.assign(Game.prototype, {
  bindUI() {
    const $ = id => document.getElementById(id);
    $('newGame').addEventListener('click', () => { this.audio.unlock(); this.startNew(); });
    $('continueGame').addEventListener('click', () => { this.audio.unlock(); this.continueGame(); });
    $('howTo').addEventListener('click', () => this.openDialog('Hướng dẫn', 'Di chuyển bằng WASD hoặc phím mũi tên. J / Space: đánh, K / Shift: lướt, E: tương tác, 1–4: công pháp, Q / R: đan dược, F: tuyệt kỹ. Trên điện thoại dùng cần điều khiển và các nút bên phải.', [{ label: 'Đã hiểu', action: () => this.closeDialog() }]));
    $('heroBack').addEventListener('click', () => { $('heroSelect').classList.add('hidden'); $('title').classList.remove('hidden'); });
    $('heroCards').addEventListener('click', e => { const b = e.target.closest('[data-hero]'); if (b) { this.audio.unlock(); this.startGame(b.dataset.hero); } });
    $('closeMenu').addEventListener('click', () => this.closeMenu());
    $('menu').addEventListener('click', e => this.menuClick(e));
    $('dialogOptions').addEventListener('click', e => { const b = e.target.closest('[data-dialog-option]'); if (!b) return; const a = this.dialogActions && this.dialogActions[+b.dataset.dialogOption]; if (a) a(); });
    $('dialog').addEventListener('click', e => { if (e.target === $('dialog')) this.closeDialog(); });
    document.querySelectorAll('[data-action]').forEach(b => {
      const action = b.dataset.action;
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.audio.unlock(); if (action === 'atk') this.attackHeld = true; this.action(action); });
      const up = () => { if (action === 'atk') this.attackHeld = false; }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
    });
    const cv = this.canvas;
    cv.addEventListener('pointerdown', e => {
      this.audio.unlock(); if (e.pointerType === 'touch' || this.blocking()) return;
      const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * cv.width / r.width, y = (e.clientY - r.top) * cv.height / r.height;
      const dx = x - (this.player.x - this.camera.x), dy = y - (this.player.y - 16 - this.camera.y);
      if (Math.abs(dx) > Math.abs(dy)) this.player.facing = dx < 0 ? 'left' : 'right'; else this.player.facing = dy < 0 ? 'up' : 'down'; this.attack();
    });
    this.bindStick();
    addEventListener('keydown', e => this.keyDown(e)); addEventListener('keyup', e => this.keyUp(e)); addEventListener('blur', () => { this.keys = {}; this.attackHeld = false; this.touch.x = this.touch.y = 0; });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.saveGame(); });
    if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
  },
  bindStick() {
    const zone = document.getElementById('stickzone'), base = document.getElementById('stick'), nub = document.getElementById('nub'); let id = null, ox = 0, oy = 0;
    zone.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; ox = e.clientX; oy = e.clientY; try { zone.setPointerCapture(id); } catch (_) { } const r = zone.getBoundingClientRect(); base.style.left = (ox - r.left) + 'px'; base.style.top = (oy - r.top) + 'px'; base.classList.add('active'); this.audio.unlock(); });
    zone.addEventListener('pointermove', e => { if (e.pointerId !== id) return; let dx = e.clientX - ox, dy = e.clientY - oy; const l = Math.hypot(dx, dy), m = 46; if (l > m) { dx *= m / l; dy *= m / l; } nub.style.transform = `translate(${dx}px,${dy}px)`; this.touch.x = l < 8 ? 0 : dx / m; this.touch.y = l < 8 ? 0 : dy / m; });
    const end = e => { if (e.pointerId !== id) return; id = null; this.touch.x = this.touch.y = 0; nub.style.transform = ''; base.classList.remove('active'); base.style.left = base.style.top = ''; }; zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
  },
  keyDown(e) {
    this.audio.unlock(); this.keys[e.code] = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.code === 'Escape') { e.preventDefault(); if (this.menuOpen) this.closeMenu(); else if (this.dialogOpen) this.closeDialog(); else if (this.mode === 'play') this.openMenu('bag'); return; }
    if (this.dialogOpen || this.menuOpen || this.mode !== 'play') return;
    if (e.repeat) return;
    if (e.code === 'KeyJ') { this.attackHeld = true; this.action('atk'); }
    else if (e.code === 'Space') { if (this.near) this.action('interact'); else { this.attackHeld = true; this.action('atk'); } }
    else if (e.code === 'KeyK' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.action('dash');
    else if (e.code === 'KeyE') this.action('interact');
    else if (e.code === 'Digit1') this.action('skill0'); else if (e.code === 'Digit2') this.action('skill1'); else if (e.code === 'Digit3') this.action('skill2'); else if (e.code === 'Digit4') this.action('skill3');
    else if (e.code === 'KeyQ') this.action('potionRed'); else if (e.code === 'KeyR') this.action('potionBlue'); else if (e.code === 'KeyF') this.action('ult');
    else if (e.code === 'KeyM') this.openMenu('map');
  },
  keyUp(e) { this.keys[e.code] = false; if (e.code === 'KeyJ' || e.code === 'Space') this.attackHeld = false; },
  openDialog(title, text, options = []) {
    this.dialogOpen = true; this.dialogActions = options; document.getElementById('dialogTitle').textContent = title; document.getElementById('dialogText').textContent = text;
    document.getElementById('dialogOptions').innerHTML = options.map((o, i) => `<button data-dialog-option="${i}">${U.esc(o.label)}</button>`).join(''); document.getElementById('dialog').classList.remove('hidden');
  },
  closeDialog() { this.dialogOpen = false; document.getElementById('dialog').classList.add('hidden'); },
  toast(text, kind = 'info') {
    const box = document.getElementById('toasts'); if (!box) return; const t = document.createElement('div'); t.className = 'toast ' + kind; t.textContent = text; box.appendChild(t);
    while (box.children.length > 4) box.removeChild(box.firstChild); setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 2800);
  },
  updatePrompt() {
    const e = document.getElementById('prompt'); if (!e) return;
    if (!this.near) { e.classList.add('hidden'); return; } e.classList.remove('hidden');
    let text = this.near.kind === 'npc' ? 'Nói chuyện với ' + this.near.label : this.near.kind === 'portal' ? 'Đi đến ' + this.near.label : this.near.kind === 'cat' ? 'Bắt Mèo Mướp' : 'Mở rương báu';
    if (this.near.kind === 'portal' && this.near.obj.require && !this.state.flags[this.near.obj.require]) text = 'Cổng bị phong ấn';
    e.innerHTML = '<kbd>E</kbd> ' + U.esc(text);
  },
  updateHUD() {
    if (!this.state || !this.player) return; const s = this.state, p = this.player, st = this.stats(), $ = id => document.getElementById(id);
    const hero = D.heroes.find(h => h.id === s.heroId) || D.heroes[0], realm = s.level >= 30 ? 'Đại Thừa' : s.level >= 22 ? 'Hợp Thể' : s.level >= 15 ? 'Nguyên Anh' : s.level >= 8 ? 'Kim Đan' : s.level >= 4 ? 'Trúc Cơ' : 'Luyện Khí';
    const portrait = this.asset(hero.portrait); if ($('hudPortrait').getAttribute('src') !== portrait) $('hudPortrait').src = portrait;
    $('heroName').textContent = hero.name; $('heroLevel').textContent = 'Cấp ' + s.level + ' · ' + realm; $('hpText').textContent = Math.ceil(p.hp) + ' / ' + st.maxHp; $('mpText').textContent = Math.ceil(p.mp) + ' / ' + st.maxMp; $('xpText').textContent = s.xp + ' / ' + this.xpNeed();
    $('hpFill').style.width = U.clamp(p.hp / st.maxHp * 100, 0, 100) + '%'; $('mpFill').style.width = U.clamp(p.mp / st.maxMp * 100, 0, 100) + '%'; $('xpFill').style.width = U.clamp(s.xp / this.xpNeed() * 100, 0, 100) + '%';
    $('coinText').textContent = U.fmt(s.coins); $('regionName').textContent = this.world.def.name; const q = D.quests[s.quest]; $('questText').textContent = q ? (s.quest + 1) + '. ' + q.title : 'Hành hiệp trượng nghĩa';
    $('potionRedCount').textContent = s.inv.potion_red || 0; $('potionBlueCount').textContent = s.inv.potion_blue || 0;
    document.querySelectorAll('[data-action^="skill"]').forEach((b, i) => { const key = s.slots[i], sk = D.skills[key]; b.classList.toggle('locked', !sk || s.level < sk.level); b.title = sk ? sk.name + ' · ' + sk.mp + ' MP' : 'Chưa mở'; const icon = b.querySelector('img'); if (icon && sk) icon.src = this.asset('icon/' + sk.icon); const cd = key ? p.skillCd[key] || 0 : 0; b.style.setProperty('--cooldown', cd > 0 ? Math.min(100, cd / (sk ? sk.cd : 1) * 100) + '%' : '0%'); });
    $('ultBtn').classList.toggle('locked', s.level < 10);
    this.updateMiniMap(); this.updateBossBar();
  },
  updateBossBar() {
    const b = this.enemies.find(e => e.boss && !e.dead && (e.aggro || U.dist(e, this.player) < 520)); const bar = document.getElementById('bossBar'); if (!b) { bar.classList.add('hidden'); return; } bar.classList.remove('hidden'); document.getElementById('bossName').textContent = b.def.name + (b.hp < b.maxHp * .5 ? ' · Giận dữ' : ''); document.getElementById('bossFill').style.width = U.clamp(b.hp / b.maxHp * 100, 0, 100) + '%';
  },
  updateMiniMap() {
    const c = document.getElementById('miniMap'); if (!c || !this.world) return; const g = c.getContext('2d'), w = c.width, h = c.height, sx = w / this.world.w, sy = h / this.world.h; g.clearRect(0, 0, w, h); g.fillStyle = '#101923'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < this.world.h; y++) for (let x = 0; x < this.world.w; x++) { const t = this.world.tiles[y][x]; if (t === 'ground') { g.fillStyle = this.world.def.safe ? '#68845a' : '#536b60'; g.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy)); } else if (t === 'water' || t === 'lava') { g.fillStyle = t === 'lava' ? '#d86a3a' : '#3e7f99'; g.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy)); } }
    for (const p of this.world.portals) { g.fillStyle = p.require && !this.state.flags[p.require] ? '#a06b78' : '#b8f0d0'; g.fillRect(p.x * sx - 1, p.y * sy - 1, 3, 3); }
    for (const e of this.enemies) if (e.boss && !e.dead) { g.fillStyle = '#ff7a6a'; g.fillRect(e.x / TILE * sx - 2, e.y / TILE * sy - 2, 4, 4); }
    g.fillStyle = '#fff3a0'; g.beginPath(); g.arc(this.player.x / TILE * sx, this.player.y / TILE * sy, 2.5, 0, Math.PI * 2); g.fill();
  },
  openMenu(tab = 'bag') { if (this.mode !== 'play') return; this.menuOpen = true; this.menuTab = tab; this.shopNpc = null; document.getElementById('menu').classList.remove('hidden'); this.renderMenu(); },
  closeMenu() { this.menuOpen = false; this.shopNpc = null; document.getElementById('menu').classList.add('hidden'); this.saveGame(); },
  renderMenuIfOpen() { if (this.menuOpen) this.renderMenu(); },
  openShop(npc) { this.shopNpc = npc; this.menuOpen = true; this.menuTab = 'shop'; document.getElementById('menu').classList.remove('hidden'); this.renderMenu(); },
  menuClick(e) {
    const b = e.target.closest('button'); if (!b) return; const a = b.dataset.menuAction;
    if (b.dataset.tab) { this.menuTab = b.dataset.tab; this.shopNpc = null; this.renderMenu(); return; }
    if (a === 'close') return this.closeMenu();
    if (a === 'buy') { const key = b.dataset.key, it = D.items[key]; if (!it) return; if (this.state.coins < it.price) return this.toast('Không đủ vàng.', 'warn'); this.state.coins -= it.price; this.addItem(key, 1); this.audio.sfx('coin'); this.renderMenu(); this.saveGame(); return; }
    if (a === 'use') return this.useInventory(b.dataset.key);
    if (a === 'equip') return this.equipItem(b.dataset.key);
    if (a === 'sell') return this.sellItem(b.dataset.key);
    if (a === 'enhance') return this.enhanceItem(b.dataset.key);
    if (a === 'craft') return this.craft(+b.dataset.index);
    if (a === 'fasttravel') { const id = b.dataset.key; if (!this.state.discovered.includes(id) && id !== 'village') return this.toast('Chưa khám phá vùng này.', 'warn'); this.closeMenu(); this.loadRegion(id); return; }
    if (a === 'skillslot') return this.assignSkill(b.dataset.key, +b.dataset.slot);
    if (a === 'toggleMusic') { this.state.settings.music = this.audio.toggleMusic(); this.renderMenu(); return; }
    if (a === 'toggleSfx') { this.state.settings.sfx = this.audio.toggleSfx(); this.renderMenu(); return; }
    if (a === 'save') { this.saveGame(); this.toast('Đã lưu tiến trình.', 'quest'); return; }
    if (a === 'reset') { if (confirm('Xóa toàn bộ tiến trình đã lưu?')) { try { localStorage.removeItem(SAVE_KEY); } catch (_) { } this.closeMenu(); this.startGame('samurai'); } return; }
  },
  itemDescription(key) { const it = D.items[key], bits = []; for (const [k, label] of [['atk', 'Công'], ['def', 'Thủ'], ['hp', 'Sinh lực'], ['mp', 'Linh lực'], ['crit', 'Chí mạng'], ['speed', 'Tốc độ']]) if (it[k]) bits.push(label + ' +' + (k === 'crit' ? Math.round(it[k] * 100) + '%' : it[k])); return bits.join(' · ') || it.desc; },
  renderMenu() {
    const s = this.state; if (!s) return; const tabs = [['bag', 'Túi đồ'], ['character', 'Nhân vật'], ['quest', 'Nhiệm vụ'], ['map', 'Bản đồ'], ['settings', 'Cài đặt']];
    let content = '';
    if (this.menuTab === 'shop' && this.shopNpc) content = this.shopHTML();
    else if (this.menuTab === 'bag') content = this.bagHTML();
    else if (this.menuTab === 'character') content = this.characterHTML();
    else if (this.menuTab === 'quest') content = this.questHTML();
    else if (this.menuTab === 'map') content = this.mapHTML();
    else content = this.settingsHTML();
    document.getElementById('menuTitle').textContent = this.menuTab === 'shop' ? this.shopNpc.name + ' · ' + this.shopNpc.role : 'Hành trang';
    document.getElementById('menuTabs').innerHTML = tabs.map(t => `<button data-tab="${t[0]}" class="${this.menuTab === t[0] ? 'active' : ''}">${t[1]}</button>`).join('') + (this.menuTab === 'shop' ? '<button data-tab="bag">Túi đồ</button>' : '');
    document.getElementById('menuContent').innerHTML = content;
  },
  bagHTML() {
    const s = this.state, equipped = Object.values(s.equipment), keys = Object.keys(s.inv).filter(k => (s.inv[k] > 0 || equipped.includes(k)) && D.items[k]);
    if (!keys.length) return '<p class="empty">Túi đồ đang trống.</p>';
    return '<div class="item-list">' + keys.map(k => { const it = D.items[k], n = s.inv[k] || 0, isEquipped = equipped.includes(k); let buttons = '';
      if (it.type === 'consumable') buttons += `<button data-menu-action="use" data-key="${k}">Dùng</button>`;
      if (['weapon', 'armor', 'gem', 'outfit', 'back'].includes(it.type)) buttons += `<button data-menu-action="equip" data-key="${k}">${isEquipped ? 'Tháo' : 'Trang bị'}</button>`;
      if (it.type === 'weapon') { const lv = s.enhancements[k] || 0; buttons += `<button data-menu-action="enhance" data-key="${k}" ${lv >= 10 ? 'disabled' : ''}>Cường hoá ${lv}/10</button>`; }
      if (!isEquipped && it.price > 0) buttons += `<button data-menu-action="sell" data-key="${k}">Bán ${Math.floor((it.sell || it.price * .5))}v</button>`;
      return `<div class="item-row ${isEquipped ? 'equipped' : ''}"><img src="${this.asset('icon/' + it.icon)}" alt=""><div class="item-info"><b>${U.esc(it.name)} ${n > 1 ? '×' + n : ''} ${isEquipped ? '<em>Đang dùng</em>' : ''}</b><small>${U.esc(this.itemDescription(k))}</small><p>${U.esc(it.desc)}</p></div><div class="item-actions">${buttons}</div></div>`; }).join('') + '</div>';
  },
  characterHTML() {
    const s = this.state, st = this.stats(), h = D.heroes.find(x => x.id === s.heroId); const eq = ['weapon', 'armor', 'gem', 'outfit', 'back'].map(k => `<div><span>${({ weapon: 'Vũ khí', armor: 'Giáp', gem: 'Linh châu', outfit: 'Pháp y', back: 'Pháp tướng' })[k]}</span><b>${s.equipment[k] ? D.items[s.equipment[k]].name : 'Trống'}</b></div>`).join('');
    const skills = Object.entries(D.skills).filter(([, sk]) => s.level >= sk.level).map(([k, sk]) => { const slot = s.slots.indexOf(k); return `<div class="skill-row"><img src="${this.asset('icon/' + sk.icon)}" alt=""><div><b>${U.esc(sk.name)}</b><small>${U.esc(sk.desc)}</small></div><span>${slot >= 0 ? 'Ô ' + (slot + 1) : 'Chưa gán'}</span><div>${[0, 1, 2, 3].map(i => `<button data-menu-action="skillslot" data-key="${k}" data-slot="${i}">${i + 1}</button>`).join('')}</div></div>`; }).join('');
    return `<div class="character-top"><img src="${this.asset(h.portrait)}" alt=""><div><h3>${U.esc(h.name)} · Cấp ${s.level}</h3><p>Sinh lực <b>${st.maxHp}</b> · Linh lực <b>${st.maxMp}</b> · Công <b>${Math.round(st.atk)}</b> · Thủ <b>${st.def}</b> · Chí mạng <b>${Math.round(st.crit * 100)}%</b></p><p>Tu vi: ${s.xp} / ${this.xpNeed()} · Thời gian: ${Math.floor(s.playTime / 60)} phút</p></div></div><div class="equipment-grid">${eq}</div><h3>Công pháp</h3><div class="skill-list">${skills || '<p class="empty">Hãy lên cấp để học công pháp.</p>'}</div><p class="hint">Chọn số 1–4 để gán chiêu vào phím tương ứng. Tuyệt kỹ F mở ở cấp 10.</p>`;
  },
  questHTML() {
    const s = this.state, q = D.quests[s.quest]; const sides = Object.entries(D.sideQuests).map(([id, sq]) => { const status = s.side[id]; if (!status) return ''; return `<div class="quest-row"><b>${U.esc(sq.title)} ${status === 'done' ? '✓' : ''}</b><p>${U.esc(sq.text)}</p><small>${status === 'done' ? 'Đã hoàn thành' : this.sideReady(id, sq) ? 'Đã đủ tiến độ, quay lại gặp NPC' : 'Đang thực hiện'}</small></div>`; }).join('');
    return `<div class="main-quest"><small>NHIỆM VỤ CHÍNH ${s.quest + 1}/${D.quests.length}</small><h3>${q ? U.esc(q.title) : 'Bát Hoang bình định'}</h3><p>${q ? U.esc(q.desc) : 'Yêu vương hồi sinh mạnh hơn, Vạn Yêu Tháp vẫn chờ người leo.'}</p></div><h3>Nhiệm vụ phụ</h3><div class="quest-list">${sides || '<p class="empty">Nói chuyện với cư dân để nhận nhiệm vụ phụ.</p>'}</div>`;
  },
  mapHTML() {
    const s = this.state; return '<p class="hint">Du hành nhanh chỉ dùng được ở những vùng đã khám phá. Về thôn luôn khả dụng.</p><div class="map-grid">' + Object.entries(D.regions).map(([id, r]) => { const known = s.discovered.includes(id) || id === 'village'; return `<button data-menu-action="fasttravel" data-key="${id}" ${known ? '' : 'disabled'}><b>${U.esc(r.name)}</b><small>Cấp ${r.level} · ${known ? (id === this.world.id ? 'Đang ở đây' : 'Du hành') : 'Chưa khám phá'}</small></button>`; }).join('') + '</div>';
  },
  settingsHTML() { const s = this.state; return `<div class="settings-row"><span>Nhạc nền</span><button data-menu-action="toggleMusic">${s.settings.music ? 'Bật' : 'Tắt'}</button></div><div class="settings-row"><span>Hiệu ứng âm thanh</span><button data-menu-action="toggleSfx">${s.settings.sfx ? 'Bật' : 'Tắt'}</button></div><div class="settings-row"><span>Lưu tiến trình</span><button data-menu-action="save">Lưu ngay</button></div><div class="settings-row"><span>Xóa tiến trình</span><button data-menu-action="reset" class="danger">Xóa</button></div><div class="controls-help"><h3>Điều khiển</h3><p><kbd>WASD</kbd> / mũi tên: di chuyển · <kbd>J</kbd>: đánh · <kbd>K</kbd>: lướt</p><p><kbd>E</kbd>: tương tác · <kbd>1–4</kbd>: công pháp · <kbd>Q</kbd>/<kbd>R</kbd>: đan · <kbd>F</kbd>: tuyệt kỹ</p><p><kbd>M</kbd>: bản đồ · <kbd>Esc</kbd>: menu</p></div>`; },
  shopHTML() { const s = this.state, npc = this.shopNpc, keys = D.shops[npc.id] || []; return `<p class="hint">Vàng: <b>${U.fmt(s.coins)}</b> · Mua nguyên liệu, trang bị và đan dược.</p><div class="item-list">` + keys.map(k => { const it = D.items[k]; return `<div class="item-row"><img src="${this.asset('icon/' + it.icon)}" alt=""><div class="item-info"><b>${U.esc(it.name)}</b><small>${U.esc(this.itemDescription(k))}</small><p>${U.esc(it.desc)}</p></div><div class="item-actions"><button data-menu-action="buy" data-key="${k}" ${s.coins < it.price ? 'disabled' : ''}>${it.price} vàng</button></div></div>`; }).join('') + '</div><h3>Công thức luyện đan</h3><div class="recipe-list">' + D.recipes.map((r, i) => { const can = Object.entries(r.need).every(([k, n]) => (s.inv[k] || 0) >= n); return `<div><b>${D.items[r.out].name} ×${r.n}</b><small>${Object.entries(r.need).map(([k, n]) => D.items[k].name + ' ' + (s.inv[k] || 0) + '/' + n).join(' · ')}</small><button data-menu-action="craft" data-index="${i}" ${can ? '' : 'disabled'}>Luyện</button></div>`; }).join('') + '</div>'; },
  useInventory(key) { const it = D.items[key], s = this.state; if (!it || !s.inv[key]) return; if (it.type !== 'consumable') return; s.inv[key]--; const st = this.stats(); if (it.heal) this.player.hp = Math.min(st.maxHp, this.player.hp + st.maxHp * it.heal); if (it.mana) this.player.mp = Math.min(st.maxMp, this.player.mp + st.maxMp * it.mana); if (it.exp) this.gainXP(this.xpNeed() * it.exp); this.audio.sfx('item'); this.renderMenu(); this.updateHUD(); },
  equipItem(key) { const it = D.items[key], s = this.state; if (!it || !['weapon', 'armor', 'gem', 'outfit', 'back'].includes(it.type)) return; s.equipment[it.type] = s.equipment[it.type] === key ? null : key; this.syncStats(); this.renderMenu(); this.saveGame(); },
  sellItem(key) { const it = D.items[key], s = this.state; if (!it || Object.values(s.equipment).includes(key) || !s.inv[key]) return; const price = Math.floor(it.sell || it.price * .5); s.inv[key]--; s.coins += price; this.toast('Đã bán ' + it.name + ' được ' + price + ' vàng.', 'item'); this.renderMenu(); this.updateHUD(); },
  enhanceItem(key) { const it = D.items[key], s = this.state; if (!it || it.type !== 'weapon') return; const lv = s.enhancements[key] || 0; if (lv >= 10) return; const coin = Math.round(35 * Math.pow(lv + 1, 1.8)), ore = 1 + Math.floor((lv + 1) / 2); if (s.coins < coin || (s.inv.ore || 0) < ore) return this.toast('Cần ' + coin + ' vàng và ' + ore + ' Huyền Thiết.', 'warn'); s.coins -= coin; s.inv.ore -= ore; s.enhancements[key] = lv + 1; this.syncStats(); this.toast(it.name + ' đã cường hoá lên +' + (lv + 1), 'level'); this.renderMenu(); this.saveGame(); },
  craft(index) { const r = D.recipes[index]; if (!r) return; const s = this.state; if (!Object.entries(r.need).every(([k, n]) => (s.inv[k] || 0) >= n)) return this.toast('Nguyên liệu chưa đủ.', 'warn'); for (const [k, n] of Object.entries(r.need)) s.inv[k] -= n; this.addItem(r.out, r.n); this.audio.sfx('item'); this.renderMenu(); this.saveGame(); },
  assignSkill(key, slot) { const s = this.state, sk = D.skills[key]; if (!sk || s.level < sk.level) return; const old = s.slots.indexOf(key); if (old >= 0) s.slots[old] = s.slots[slot]; s.slots[slot] = key; this.renderMenu(); }
});
