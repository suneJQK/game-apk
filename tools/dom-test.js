/* Test DOM thật bằng jsdom: nạp index.html + toàn bộ script như trình duyệt,
   mô phỏng người chơi bấm nút (title → tạo nhân vật → vào game → bảng →
   hội thoại → đột phá → kết cục) và chạy vòng lặp render.
   Chạy: node tools/dom-test.js   (cần: npm install jsdom --no-save) */
'use strict';
const path = require('path');
const fs = require('fs');
let JSDOM;
try { ({ JSDOM } = require('jsdom')); }
catch(e){ console.log('SKIP: chưa cài jsdom (npm install jsdom --no-save)'); process.exit(0); }

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

const errors = [];
const dom = new JSDOM(html, {
  url: 'http://localhost:8000/',
  runScripts: 'outside-only',
  pretendToBeVisual: true,
});
const { window } = dom;
window.addEventListener('error', e => errors.push('window.onerror: ' + e.message));

/* Canvas stub (jsdom không có 2D context) */
const ctxStub = () => new Proxy({}, {
  get: (t, k) => (k in t) ? t[k] : (() => undefined),
  set: (t, k, v) => { t[k] = v; return true; },
});
window.HTMLCanvasElement.prototype.getContext = function(){ return this.__ctx || (this.__ctx = ctxStub()); };
window.confirm = () => true;

/* Nạp script theo đúng thứ tự index.html */
for (const f of ['data.js', 'audio.js', 'assets.js', 'ui.js', 'game.js']) {
  try {
    window.eval(fs.readFileSync(path.join(root, 'js', f), 'utf8'));
  } catch (e) { errors.push(`load ${f}: ${e.message}`); }
}
if (errors.length) { console.log(errors.join('\n')); process.exit(1); }

const $ = id => window.document.getElementById(id);
const step = (name, fn) => { try { fn(); } catch (e) { errors.push(`${name}: ${e.message}`); } };
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } };

/* Vòng lặp: kéo queue rAF giống trình duyệt */
let now = 0;
const tick = n => { for (let i = 0; i < n; i++) { now += 16; window.__raf && window.__raf(now); } };
/* jsdom pretendToBeVisual đã có requestAnimationFrame thật — dùng cách khác:
   gọi trực tiếp update/draw qua việc dispatch? Đơn giản: lợi dụng rAF nội bộ của jsdom
   bằng cách chờ 1 frame... Thay vào đó: gọi window.Game qua các thao tác người dùng
   và để jsdom tự chạy frame qua setTimeout 0. */
const frames = async n => { for (let i = 0; i < n; i++) await new Promise(r => setTimeout(r, 1)); };

(async () => {
  /* 1. Title screen hiển thị, các nút tồn tại */
  ok(!!$('titleScreen') && !$('titleScreen').classList.contains('hidden'), 'title screen hiện');
  ok($('btnNewGame') && $('btnContinue'), 'nút title');
  ok(($('titleStory').textContent || '').length > 50, 'titleStory có nội dung truyện (' + $('titleStory').textContent.length + ' ký tự)');

  /* 2. Bấm "Vào tiên lộ" → modal tạo nhân vật */
  step('btnNewGame.click', () => $('btnNewGame').click());
  ok(!$('createModal').classList.contains('hidden'), 'createModal mở');
  ok($('pathPick').children.length === 4, 'render 4 đạo lộ (' + $('pathPick').children.length + ')');
  ok(($('rootName').textContent || '').length > 3, 'đo linh căn tự động: ' + $('rootName').textContent);
  ok($('btnStart').disabled === false, 'btnStart bật');

  /* 3. Chọn đạo lộ, đổi giới tính, đo lại linh căn, bấm Nhập đạo */
  step('chon dao lo', () => $('pathPick').children[1].click());
  step('gender', () => $('genderNu').click());
  ok($('genderNu').classList.contains('active'), 'chọn Nữ');
  step('btnRoot', () => $('btnRoot').click());
  ok(($('rootName').textContent || '').includes('—'), 'đo lại linh căn');
  step('btnStart', () => $('inpName').value = 'Test Đạo');
  step('btnStart.click', () => $('btnStart').click());
  ok($('titleScreen').classList.contains('hidden'), 'title ẩn sau khi vào');
  ok($('createModal').classList.contains('hidden'), 'modal ẩn sau khi vào');
  ok(!$('gameWrap').classList.contains('hidden'), 'gameWrap hiện');
  ok(window.Game.started === true, 'game bắt đầu');
  ok(window.Game.state.name === 'Test Đạo', 'tên nhân vật đúng');
  ok(window.Game.state.gender === 'nu', 'giới tính Nữ');
  ok(window.Game.state.path === 'the', 'đạo lộ Thể');

  /* 4. Chạy vòng lặp render vài frame */
  await frames(30);
  ok(true, 'vòng lặp render không ném lỗi');

  /* 5. Mở lần lượt 7 tab bảng */
  for (const tab of ['char', 'skills', 'gongfa', 'beast', 'bag', 'quest', 'shop']) {
    step('openPanel ' + tab, () => window.UI.openPanel(tab));
    const sec = $('tab-' + tab);
    ok(sec && !sec.classList.contains('hidden'), 'tab ' + tab + ' hiện');
    ok(sec.innerHTML.length > 50, 'tab ' + tab + ' có nội dung (' + sec.innerHTML.length + ' ký tự)');
  }
  /* 6. Đóng bảng */
  step('closeAll', () => window.UI.closeAll());
  ok($('panel').classList.contains('hidden'), 'đóng bảng');

  /* 7. Hội thoại */
  step('dialog', () => window.UI.dialog('Trưởng lão Vân Hạc', 'Linh căn của con...'));
  ok(!$('dialogBox').classList.contains('hidden'), 'hộp thoại hiện');
  ok($('dialogWho').textContent === 'Trưởng lão Vân Hạc', 'người nói đúng');
  step('dialogNext', () => $('dialogNext').click());
  ok($('dialogBox').classList.contains('hidden'), 'hộp thoại đóng');

  /* 8. Đột phá modal */
  const G = window.Game, S = G.state;
  S.cult = G.cultNeed(S);
  step('openBreak', () => window.UI.openBreak());
  ok(!$('breakModal').classList.contains('hidden'), 'modal đột phá hiện');
  ok(($('breakInfo').innerHTML || '').includes('%'), 'breakInfo có tỉ lệ');
  step('breakCancel', () => $('breakCancel').click());
  ok($('breakModal').classList.contains('hidden'), 'modal đột phá đóng');

  /* 9. Tương tác gameplay: bấm ĐÁNH, mở panel bằng Tab giả lập, dùng đan */
  step('atk', () => $('btnAtk').dispatchEvent(new window.Event('pointerdown')));
  step('pill', () => { S.items.hoi_nguyen = 2; $('btnPill').dispatchEvent(new window.Event('pointerdown')); $('btnPill').dispatchEvent(new window.Event('pointerup')); });
  ok(S.items.hoi_nguyen === 1, 'dùng đan qua nút ĐAN');
  step('quest HUD', () => window.UI.updateQuestHUD());
  ok(($('questTitle').textContent || '').length > 2, 'questTitle: ' + $('questTitle').textContent);

  /* 9.5 HOẠT ẢNH: giữ phím d900ms → nhân vật phải đổi khung đi bộ,
        quái bị kéo theo phải tăng nhịp bước (animT) */
  const heroCells = new Set();
  const heroYs = [];
  const origDraw = window.Sprites.draw;
  window.Sprites.draw = (c, key, idx, ...rest) => {
    if (key === 'hero-nam' || key === 'hero-nu') { heroCells.add(idx); heroYs.push(rest[1]); }
    return origDraw(c, key, idx, ...rest);
  };
  // kéo 1 quái gần player để chắc chắn có quái đang chạy
  const te = window.Game.enemies.find(e => !e.dead);
  if (te) { te.x = window.Game.player.x + 200; te.y = window.Game.player.y; te.ax = te.x; te.ay = te.y; te.aggro = true; }
  const anim0 = te ? te.animT : 0;
  const walk0 = window.Game.player.walkT;
  window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'd' }));
  await new Promise(r => setTimeout(r, 900));
  window.dispatchEvent(new window.KeyboardEvent('keyup', { key: 'd' }));
  const walk1 = window.Game.player.walkT;
  ok(walk1 - walk0 > 60, `walkT tiến triển khi đi (+${Math.round(walk1 - walk0)})`);
  ok(heroCells.size >= 2, `hoạt ảnh đi bộ ĐỔI KHUNG: ${[...heroCells].sort().join(',')}`);
  if (te) ok(te.animT > anim0 + 0.3, `quái có nhịp bước khi đuổi (animT +${(te.animT - anim0).toFixed(2)})`);

  /* 9.6 ĐỨNG NGHỈ: tắt quái đang đuổi (tránh rung màn hình), thả phím rồi đo —
        walkT phải đứng yên nhưng toạ độ vẽ vẫn dao động theo nhịp thở */
  if (te) te.dead = true;
  await new Promise(r => setTimeout(r, 400)); //chờ trạng thái đứng yên ổn định
  const yMark = heroYs.length;
  const walkIdle0 = window.Game.player.walkT;
  await new Promise(r => setTimeout(r, 1300));
  const idleYs = heroYs.slice(yMark);
  const walkIdle1 = window.Game.player.walkT;
  window.Sprites.draw = origDraw;
  ok(walkIdle1 === walkIdle0, `đứng yên thật (walkT không đổi ${walkIdle0.toFixed(0)}→${walkIdle1.toFixed(0)})`);
  const yRange = idleYs.length ? (Math.max(...idleYs) - Math.min(...idleYs)) : 0;
  ok(yRange > 1.2, `hoạt ảnh ĐỨNG NGHỈ: toạ độ vẽ dao động ${yRange.toFixed(1)}px trên ${idleYs.length} khung`);

  /* 10. Kết cục */
  step('ending', () => window.UI.showEnding('bo_thien'));
  ok(!$('endingOverlay').classList.contains('hidden'), 'overlay kết cục hiện');
  ok(($('endingTitle').textContent || '').length > 3, 'endingTitle: ' + $('endingTitle').textContent);

  /* 11. Toast */
  step('toast', () => window.UI.toast('test', '#fff'));
  ok($('toasts').children.length >= 1, 'toast hiển thị');

  await frames(10);

  console.log('---');
  if (errors.length) { console.log('LỖI RUNTIME:'); errors.forEach(e => console.log('  ! ' + e)); }
  console.log('PASS=' + pass + ' FAIL=' + fail + ' RUNTIME_ERRORS=' + errors.length);
  process.exit(fail || errors.length ? 1 : 0);
})();
