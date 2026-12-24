/* Canvas renderer và điểm khởi động. */
'use strict';
if (typeof Game !== 'undefined') Object.assign(Game.prototype, {
  render(t) {
    const c = this.ctx, W = this.canvas.width, H = this.canvas.height; c.clearRect(0, 0, W, H); c.imageSmoothingEnabled = false;
    if (!this.world || this.mode === 'title' || this.mode === 'loading' || this.mode === 'heroSelect') this.drawTitle(t); else this.drawGame(t);
  },
  drawTitle(t) {
    const c = this.ctx, W = this.canvas.width, H = this.canvas.height, g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#101b31'); g.addColorStop(.55, '#28435a'); g.addColorStop(1, '#111a24'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 65; i++) { const x = (i * 137.3) % W, y = (i * 71.7) % (H * .65), a = .25 + Math.sin(t * 1.5 + i) * .2; c.fillStyle = `rgba(220,240,255,${a})`; c.fillRect(x, y, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1); }
    c.fillStyle = '#1b3040'; c.beginPath(); c.moveTo(0, H * .65); for (let x = 0; x <= W; x += 80) c.lineTo(x, H * .48 + Math.sin(x * .013) * 55); c.lineTo(W, H); c.lineTo(0, H); c.fill();
    c.fillStyle = '#14232c'; c.beginPath(); c.moveTo(0, H * .78); for (let x = 0; x <= W; x += 60) c.lineTo(x, H * .68 + Math.sin(x * .021 + 2) * 28); c.lineTo(W, H); c.lineTo(0, H); c.fill();
    // Hai nhân vật pixel làm điểm nhấn phía sau màn tiêu đề.
    const portraits = ['portrait/samurai', 'portrait/ninja', 'portrait/monk']; portraits.forEach((p, i) => { const im = this.img(p); if (im) { c.globalAlpha = .35; c.drawImage(im, 70 + i * (W - 190) / 2 - 32, H - 170, 64, 64); } }); c.globalAlpha = 1;
    const v = c.createRadialGradient(W / 2, H / 2, 30, W / 2, H / 2, W * .7); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(3,8,15,.65)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
  },
  drawGame(t) {
    const c = this.ctx, W = this.canvas.width, H = this.canvas.height, w = this.world, p = this.player, shake = this.camera.shake;
    const camX = this.camera.x + Math.sin(t * 71) * shake, camY = this.camera.y + Math.cos(t * 63) * shake;
    c.fillStyle = w.def.theme === 'sky' ? '#39526e' : '#111a20'; c.fillRect(0, 0, W, H);
    c.save(); c.translate(-camX, -camY);
    const x0 = Math.max(0, Math.floor(camX / TILE) - 1), x1 = Math.min(w.w - 1, Math.ceil((camX + W) / TILE) + 1), y0 = Math.max(0, Math.floor(camY / TILE) - 1), y1 = Math.min(w.h - 1, Math.ceil((camY + H) / TILE) + 1);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const type = w.tiles[y][x], path = type === 'ground' ? w.def.ground : type === 'wall' ? (w.def.theme === 'nether' ? 'tile_void' : 'tile_wall') : type === 'water' ? 'tile_water' : 'tile_lava';
      const im = this.img('tile/' + path); if (im) c.drawImage(im, x * TILE, y * TILE, TILE, TILE); else { c.fillStyle = type === 'ground' ? '#607b58' : '#252d35'; c.fillRect(x * TILE, y * TILE, TILE, TILE); }
      if (type === 'ground' && (x * 13 + y * 7 + w.seed) % 17 === 0) { c.fillStyle = 'rgba(255,255,220,.06)'; c.fillRect(x * TILE + 5, y * TILE + 7, 3, 2); }
    }
    // Vùng nguy hiểm được báo trước khi nổ.
    for (const z of this.zones) { const alpha = z.done ? Math.max(0, (z.t + .25) / .25) : .25 + Math.sin(t * 12) * .12; c.save(); c.globalAlpha = alpha; c.fillStyle = z.color; c.beginPath(); c.arc(z.x, z.y, z.r, 0, Math.PI * 2); c.fill(); c.globalAlpha = .8; c.strokeStyle = '#fff0c0'; c.lineWidth = 2; c.setLineDash([6, 5]); c.stroke(); c.restore(); }
    // Cổng dịch chuyển.
    for (const portal of w.portals) this.drawPortal(portal, t);
    // Đồ vật nền được sắp theo trục y.
    const decor = [...w.decor].sort((a, b) => a.py - b.py); for (const o of decor) this.drawDecor(o);
    // Tài nguyên và rương.
    for (const r of w.resources) if (!r.taken) this.drawResource(r, t);
    for (const ch of w.chests) if (!ch.opened) this.drawChest(ch, t);
    // Nhân vật và quái theo thứ tự chiều sâu.
    const actors = [];
    for (const n of w.npcs) actors.push({ y: n.py, kind: 'npc', obj: n }); for (const e of this.enemies) if (!e.dead) actors.push({ y: e.y, kind: 'enemy', obj: e }); actors.push({ y: p.y, kind: 'player', obj: p }); actors.sort((a, b) => a.y - b.y);
    for (const a of actors) { if (a.kind === 'npc') this.drawNPC(a.obj, t); else if (a.kind === 'enemy') this.drawEnemy(a.obj, t); else this.drawPlayer(t); }
    for (const q of this.projectiles) this.drawProjectile(q, t);
    for (const pt of this.particles) this.drawParticle(pt);
    for (const tx of this.texts) { c.save(); c.globalAlpha = U.clamp(tx.life / tx.max, 0, 1); c.font = 'bold 15px monospace'; c.textAlign = 'center'; c.fillStyle = '#101820'; c.fillText(tx.text, tx.x + 1, tx.y + 1); c.fillStyle = tx.color; c.fillText(tx.text, tx.x, tx.y); c.restore(); }
    c.restore();
    this.drawWeather(t, camX, camY);
    if (w.def.dark) { const px = p.x - camX, py = p.y - camY; const g = c.createRadialGradient(px, py, 90, px, py, 520); g.addColorStop(0, 'rgba(4,7,18,0)'); g.addColorStop(1, `rgba(4,7,18,${w.def.dark})`); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    const vignette = c.createRadialGradient(W / 2, H / 2, H * .25, W / 2, H / 2, W * .72); vignette.addColorStop(0, 'rgba(0,0,0,0)'); vignette.addColorStop(1, 'rgba(0,0,0,.28)'); c.fillStyle = vignette; c.fillRect(0, 0, W, H);
  },
  drawDecor(o) {
    const c = this.ctx, im = this.img('tile/tile_' + o.type); if (!im) return; const scale = o.type === 'house' ? 3 : o.type === 'tree' ? 2 : 2, w = im.width * scale, h = im.height * scale, x = o.px - w / 2, y = o.py + 16 - h;
    c.save(); if (o.type === 'tree') { c.globalAlpha = .25; c.fillStyle = '#000'; c.beginPath(); c.ellipse(o.px, o.py + 12, 15, 5, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1; } c.drawImage(im, x, y, w, h); c.restore();
  },
  drawPortal(p, t) {
    const c = this.ctx, locked = p.require && !this.state.flags[p.require], pulse = 1 + Math.sin(t * 3 + p.x) * .12; c.save(); c.translate(p.px, p.py); c.globalAlpha = locked ? .45 : .9; c.strokeStyle = locked ? '#d08080' : '#9fffe0'; c.shadowColor = c.strokeStyle; c.shadowBlur = 16; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, 19 * pulse, 9 * pulse, t * .4, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.ellipse(0, 0, 11 * pulse, 16 * pulse, -t * .3, 0, Math.PI * 2); c.stroke(); c.shadowBlur = 0; c.fillStyle = locked ? '#ffb0a0' : '#d8fff0'; c.font = 'bold 22px monospace'; c.textAlign = 'center'; c.fillText(locked ? '×' : '→', 0, 8); c.font = '12px monospace'; c.fillText(p.label, 0, -25); c.restore();
  },
  drawResource(r, t) {
    const c = this.ctx, im = this.img('icon/' + r.kind), bob = Math.sin(t * 3 + r.x) * 3; if (!im) return; c.save(); c.globalAlpha = .9; c.drawImage(im, r.x - 12, r.y - 25 + bob, 24, 24); c.shadowColor = r.kind === 'herb' ? '#a0ffb0' : '#ffd36a'; c.shadowBlur = 8; c.strokeStyle = c.shadowColor; c.beginPath(); c.arc(r.x, r.y - 13 + bob, 15 + Math.sin(t * 2) * 2, 0, Math.PI * 2); c.stroke(); c.restore();
  },
  drawChest(ch, t) {
    const c = this.ctx, im = this.img(ch.kind === 'cat' ? 'char/pig' : 'icon/chest'); if (!im) return; const bob = ch.kind === 'cat' ? Math.sin(t * 4) * 2 : 0; c.drawImage(im, ch.x - 16, ch.y - 30 + bob, 32, 32); if (ch.kind === 'cat') { c.fillStyle = '#fff'; c.font = '12px monospace'; c.textAlign = 'center'; c.fillText('Mèo Mướp!', ch.x, ch.y - 38); }
  },
  drawNPC(n, t) {
    const c = this.ctx, d = U.dist(n, this.player); this.drawCharacter(n.sprite, n.px, n.py, 2, n.dir || 'down', n.anim + t * .3, false); if (d < 130) { c.save(); c.font = 'bold 12px monospace'; c.textAlign = 'center'; c.fillStyle = '#101820'; c.fillText(n.name, n.px + 1, n.py - 39 + 1); c.fillStyle = '#fff0b0'; c.fillText(n.name, n.px, n.py - 39); c.font = '10px monospace'; c.fillStyle = '#d0e0e0'; c.fillText(n.role, n.px, n.py - 26); c.restore(); }
  },
  drawEnemy(e, t) {
    const c = this.ctx; if (e.boss) { c.save(); c.globalAlpha = .25 + Math.sin(t * 4) * .08; c.fillStyle = e.hp < e.maxHp * .5 ? '#ff5a4a' : '#d98cff'; c.beginPath(); c.ellipse(e.x, e.y + 5, 30 * e.scale / 2, 10, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
    this.drawCharacter(e.sprite, e.x, e.y, e.boss ? e.scale : 1.8, e.dir, e.anim, e.flash > 0, e.slow > 0);
    if (!e.boss && (e.hp < e.maxHp || U.dist(e, this.player) < 110)) { const w = 30; c.fillStyle = '#15151c'; c.fillRect(e.x - w / 2, e.y - 34, w, 4); c.fillStyle = e.hp / e.maxHp < .3 ? '#ff6a5a' : '#e8b85a'; c.fillRect(e.x - w / 2, e.y - 34, w * U.clamp(e.hp / e.maxHp, 0, 1), 4); }
    if (e.slow > 0) { c.fillStyle = '#b8f0ff'; c.font = '14px monospace'; c.textAlign = 'center'; c.fillText('❄', e.x + 15, e.y - 25); }
  },
  drawPlayer(t) {
    const p = this.player, h = D.heroes.find(x => x.id === this.state.heroId) || D.heroes[0]; if (p.invuln > 0 && Math.floor(t * 18) % 2) this.ctx.globalAlpha = .45; this.drawCharacter(h.sprite, p.x, p.y, 2, p.facing, p.anim, p.flash > 0); this.ctx.globalAlpha = 1;
    if (p.shield > 0) { const c = this.ctx; c.save(); c.globalAlpha = .55 + Math.sin(t * 8) * .15; c.strokeStyle = '#ffe66a'; c.lineWidth = 3; c.shadowColor = '#ffe66a'; c.shadowBlur = 15; c.beginPath(); c.arc(p.x, p.y - 10, 25, 0, Math.PI * 2); c.stroke(); c.restore(); }
  },
  drawCharacter(sprite, x, y, scale, facing, anim, flash = false, slow = false) {
    const c = this.ctx, im = this.img('char/' + sprite); if (!im) return; const w = 16 * scale, h = 16 * scale, dx = x - w / 2, dy = y - h + 8; c.save(); if (flash) c.filter = 'brightness(2.8)'; if (slow) c.filter = 'hue-rotate(160deg)';
    if (im.width === 64 && im.height === 112) {
      const col = facing === 'up' ? 1 : facing === 'left' ? 2 : facing === 'right' ? 3 : 0, row = Math.floor(anim) % 7; c.drawImage(im, col * 16, row * 16, 16, 16, dx, dy, w, h);
    } else {
      if (facing === 'left') { c.translate(x, 0); c.scale(-1, 1); c.drawImage(im, -w / 2, dy, w, h); } else c.drawImage(im, dx, dy, w, h);
    }
    c.restore();
  },
  drawProjectile(q, t) {
    const c = this.ctx; c.save(); c.shadowColor = q.color; c.shadowBlur = 14; c.fillStyle = q.color; c.beginPath(); c.arc(q.x, q.y, q.r + Math.sin(t * 15) * 1.5, 0, Math.PI * 2); c.fill(); c.globalAlpha = .5; c.beginPath(); c.arc(q.x - q.vx * .025, q.y - q.vy * .025, q.r * .7, 0, Math.PI * 2); c.fill(); c.restore();
  },
  drawParticle(p) {
    const c = this.ctx; c.save(); c.globalAlpha = U.clamp(p.life / (p.max || .65), 0, 1); c.fillStyle = p.color; if (p.kind === 'slash') { c.translate(p.x, p.y); c.rotate(p.a); c.fillRect(-25, -2, 50, 4); } else if (p.kind === 'bolt') { c.strokeStyle = p.color; c.lineWidth = 4; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + 8, p.y + 25); c.lineTo(p.x - 5, p.y + 45); c.lineTo(p.x + 4, p.y + 70); c.stroke(); } else { const s = p.size || 3; c.fillRect(p.x - s / 2, p.y - s / 2, s, s); } c.restore();
  },
  drawWeather(t, camX, camY) {
    const theme = this.world.def.theme, c = this.ctx, W = this.canvas.width, H = this.canvas.height; if (!['snow', 'volcano', 'forest', 'maple', 'nether', 'sky'].includes(theme)) return; c.save();
    for (let i = 0; i < 35; i++) { const speed = theme === 'snow' ? 25 : theme === 'volcano' ? -35 : 18, x = (i * 173 + t * (theme === 'volcano' ? 15 : 8)) % (W + 40) - 20, y = (i * 97 + t * speed) % (H + 40) - 20; c.globalAlpha = .25 + (i % 4) * .1; c.fillStyle = theme === 'snow' ? '#e8f8ff' : theme === 'volcano' ? '#ff9a4a' : theme === 'nether' || theme === 'sky' ? '#b49aff' : '#d6b06a'; c.fillRect(x, y, theme === 'snow' ? 3 : 2, theme === 'snow' ? 3 : 5); }
    c.restore();
  }
});
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const boot = () => { window.bhl = new Game(); }; if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
}
