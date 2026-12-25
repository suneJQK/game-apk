// ===== Dữ liệu game: nhân vật, vật phẩm, công pháp, quái, bản đồ, nhiệm vụ =====
'use strict';
const TILE = 16;

const BUILD = 'nhân vật 24px vẽ lại pixel trực tiếp · khung 20×24 · 26 hàng · 2026-12-25';

const HEROES = [
  { id: 'SamuraiBlue', name: 'Lý Trường Phong', title: 'Kiếm Tu', desc: 'Kiếm tu băng lãnh, phi kiếm như điện, chiêu thức cân bằng.', hp: 110, mp: 60, atk: 11, crit: 0.08, spd: 84 },
  { id: 'SorcererBlack', name: 'Huyền Mị', title: 'Yêu Nữ', desc: 'Hồ ly tu thành, mị hoặc cổ quái, hay ra đòn chí mạng.', hp: 90, mp: 85, atk: 10, crit: 0.16, spd: 88 },
  { id: 'Monk2', name: 'Thạch Hùng', title: 'Thể Tu', desc: 'Thể tu kiên cường, quyền cước phá địa, sinh lực phòng thủ cực cao, chiêu thức tốn linh lực thấp.', hp: 165, mp: 50, atk: 13, crit: 0.04, spd: 82, def: 6 },
];

// ===== Tu luyện: chín cảnh giới, mỗi cảnh giới bốn kỳ (Sơ · Trung · Hậu · Viên mãn) = 36 bậc =====
const REALM_NAMES = ['Luyện Khí', 'Trúc Cơ', 'Kim Đan', 'Nguyên Anh', 'Hoá Thần', 'Luyện Hư', 'Hợp Thể', 'Đại Thừa', 'Độ Kiếp'];
const STAGES = ['Sơ kỳ', 'Trung kỳ', 'Hậu kỳ', 'Viên mãn'];
const REALM_TITLE = ['Tán Nhân', 'Chân Nhân', 'Kim Đan Chân Nhân', 'Nguyên Anh Chân Nhân', 'Hoá Thần Chân Quân', 'Luyện Hư Chân Quân', 'Hợp Thể Đạo Quân', 'Đại Thừa Đạo Quân', 'Độ Kiếp Tiên Tôn'];
const PIN = ['Nhất', 'Nhị', 'Tam', 'Tứ', 'Ngũ', 'Lục', 'Thất', 'Bát', 'Cửu'];
const MAX_LEVEL = REALM_NAMES.length * 4;
const stageIdx = l => (l - 1) % 4;
const realmIdx = l => clamp(Math.floor((l - 1) / 4), 0, REALM_NAMES.length - 1);
const realmOf = l => REALM_NAMES[realmIdx(l)];
const realmFull = l => `${realmOf(l)} · ${STAGES[stageIdx(l)]}`;
const realmTitle = l => REALM_TITLE[realmIdx(l)];
const isRealmEnd = l => stageIdx(l) === 3;          // Viên mãn: phải Đột phá mới lên cảnh giới mới
const expNeed = l => Math.round(40 + 26 * Math.pow(l, 1.5));
// Thiên kiếp: cảnh giới càng cao càng nhiều đạo sét và càng nhanh
const KIEPS = [
  { name: 'Tam Cửu Thiên Kiếp', bolts: 6, speed: .9 },
  { name: 'Lục Cửu Thiên Kiếp', bolts: 7, speed: 1.0 },
  { name: 'Cửu Cửu Thiên Kiếp', bolts: 9, speed: 1.12 },
  { name: 'Tứ Cửu Thiên Kiếp', bolts: 9, speed: 1.22 },
  { name: 'Ngũ Cửu Tâm Ma Kiếp', bolts: 9, speed: 1.32 },
  { name: 'Lục Cửu Tâm Ma Kiếp', bolts: 9, speed: 1.4 },
  { name: 'Thất Cửu Thiên Kiếp', bolts: 9, speed: 1.48 },
  { name: 'Bát Cửu Thiên Kiếp', bolts: 9, speed: 1.56 },
  { name: 'Cửu Cửu Độ Kiếp', bolts: 9, speed: 1.64 },
];
const kiepOf = l => KIEPS[clamp(realmIdx(l) - 1, 0, KIEPS.length - 1)];

// ===== Phẩm trang bị (Hoán Phôi đổi được) =====
const QUAL = [
  { k: 'pham', name: 'Phàm phẩm', c: '#cfd7d1', mul: 1.00, w: 54 },
  { k: 'linh', name: 'Linh phẩm', c: '#5aa8d8', mul: 1.30, w: 26 },
  { k: 'bao', name: 'Bảo phẩm', c: '#a87cf0', mul: 1.65, w: 12 },
  { k: 'tien', name: 'Tiên phẩm', c: '#f0a03c', mul: 2.10, w: 6 },
  { k: 'than', name: 'Thần phẩm', c: '#e0533f', mul: 2.70, w: 2 },
];
const qualOf = i => QUAL[clamp(i | 0, 0, QUAL.length - 1)];
// Bậc yêu thú 1..16 theo cấp quái
const tierOf = l => clamp(Math.ceil(l / 2), 1, 16);
// Cấp của bản đồ đầu tiên có loài quái này
const lvOf = t => { for (const m in MAPS) if ((MAPS[m].mobs || []).some(q => q[0] === t)) { const n = /(\d+)/.exec(MAPS[m].lv || ''); return n ? +n[1] : 1; } return 1; };

// type: weapon | armor | gem | outfit | back | use | mat | key.  el: nguyên tố của vũ khí
const ITEMS = {
  w_stick: { name: 'Mộc Côn', type: 'weapon', atk: 3, reach: 25, cd: .30, hand: 'stick', price: 20, desc: 'Gậy gỗ của người mới nhập môn.' },
  w_iron: { name: 'Thiết Kiếm', type: 'weapon', atk: 8, reach: 26, cd: .29, hand: 'iron', price: 110, desc: 'Kiếm sắt rèn tại Thanh Vân Thôn.' },
  w_lance: { name: 'Trúc Diệp Thương', type: 'weapon', atk: 14, reach: 34, cd: .34, el: 'wood', hand: 'lance', price: 260, desc: 'Thương dài, tầm đánh xa.' },
  w_ice: { name: 'Hàn Băng Kiếm', type: 'weapon', atk: 26, reach: 28, cd: .28, el: 'ice', hand: 'ice', price: 620, desc: 'Lưỡi kiếm lạnh thấu xương, ra đòn nhanh.' },
  w_big: { name: 'Huyền Thiết Trọng Kiếm', type: 'weapon', atk: 42, reach: 32, cd: .40, hand: 'big', price: 1100, desc: 'Kiếm nặng, chậm nhưng uy lực.' },
  w_katana: { name: 'Xích Diệm Đao', type: 'weapon', atk: 50, reach: 29, cd: .27, el: 'fire', hand: 'katana', price: 1700, desc: 'Đao đỏ rực của võ tướng sa mạc.' },
  w_tengu: { name: 'Thiên Cẩu Kiếm', type: 'weapon', atk: 74, reach: 32, cd: .26, el: 'thunder', hand: 'tengu', price: 3200, desc: 'Bảo kiếm đoạt từ Ma Tôn.' },

  w_sai: { name: 'Thuỷ Nguyệt Thứ', type: 'weapon', atk: 19, reach: 23, cd: .20, el: 'water', hand: 'sai', price: 460, desc: 'Đoản binh nhanh nhất Bát Hoang, tầm ngắn.' },
  w_axe: { name: 'Hồng Diệp Phủ', type: 'weapon', atk: 31, reach: 27, cd: .33, el: 'fire', hand: 'axe', price: 820, desc: 'Rìu của lính Hồng Diệp Thành, có thể gây bỏng.' },
  w_lance2: { name: 'Huyền Băng Kích', type: 'weapon', atk: 36, reach: 38, cd: .33, el: 'ice', hand: 'lance2', price: 1300, desc: 'Kích dài phủ sương, đòn đánh làm chậm.' },
  w_hammer: { name: 'Dung Nham Chuỳ', type: 'weapon', atk: 66, reach: 31, cd: .38, el: 'fire', hand: 'hammer', price: 2500, desc: 'Chuỳ đúc trong lòng Viêm Ngục, có thể gây bỏng.' },
  w_wand: { name: 'U Minh Trượng', type: 'weapon', atk: 92, reach: 33, cd: .25, el: 'dark', hand: 'wand', price: 4200, desc: 'Trượng của Quỷ Vương, hút sinh lực kẻ địch.' },

  a_cloth: { name: 'Hộ Thân Phù', type: 'armor', def: 3, price: 40, desc: 'Lá bùa bình an.' },
  a_wood: { name: 'Mộc Linh Phù', type: 'armor', def: 7, hp: 20, price: 180, desc: 'Linh khí của rừng trúc che chở.' },
  a_ice: { name: 'Băng Tâm Phù', type: 'armor', def: 13, mp: 20, price: 480, desc: 'Giữ tâm tĩnh lặng như băng.' },
  a_rock: { name: 'Kim Cang Phù', type: 'armor', def: 20, hp: 50, price: 980, desc: 'Thân thể cứng như đá.' },
  a_fire: { name: 'Viêm Dương Phù', type: 'armor', def: 26, hp: 55, atk: 6, price: 1500, desc: 'Hơi nóng của Viêm Ngục Sơn.' },
  a_thunder: { name: 'Thiên Lôi Phù', type: 'armor', def: 34, hp: 60, mp: 20, price: 2200, desc: 'Lôi quang hộ thể.' },

  g_green: { name: 'Lục Linh Châu', type: 'gem', hp: 45, price: 220, desc: 'Tăng sinh lực.' },
  g_yellow: { name: 'Hoàng Linh Châu', type: 'gem', crit: .12, price: 420, desc: 'Tăng tỉ lệ chí mạng.' },
  g_purple: { name: 'Tử Linh Châu', type: 'gem', mp: 40, regen: 2, price: 640, desc: 'Tăng linh lực và tốc độ hồi.' },
  g_red: { name: 'Hồng Linh Châu', type: 'gem', atk: 16, price: 1200, desc: 'Tăng công lực.' },

  // Trang phục: đổi hẳn dáng vẻ nhân vật
  o_bamboo: { name: 'Trúc Ảnh Lữ Y', type: 'outfit', look: 'bamboo', icon: 'bag', spd: 6, price: 320, desc: 'Nón lá, áo xanh của khách giang hồ.' },
  o_crane: { name: 'Bạch Hạc Tiên Y', type: 'outfit', look: 'crane', icon: 'bag', mp: 40, regen: 1.5, price: 980, desc: 'Áo trắng như tuyết, ngọc quan sáng trong.' },
  o_fox: { name: 'Linh Hồ Vũ Y', type: 'outfit', look: 'fox', icon: 'bag', crit: .06, spd: 4, price: 0, sell: 400, desc: 'Vũ y của hồ tộc, có đôi tai cáo.' },
  o_flame: { name: 'Xích Viêm Chiến Giáp', type: 'outfit', look: 'flame', icon: 'bag', atkp: .08, price: 0, sell: 700, desc: 'Giáp đỏ rèn từ lõi núi lửa.' },
  o_nether: { name: 'U Minh Ma Bào', type: 'outfit', look: 'nether', icon: 'bag', atkp: .06, leech: .015, price: 0, sell: 900, desc: 'Ma bào tím có sừng, đánh trúng thì hồi máu.' },
  o_tuyet: { name: 'Tuyết Dạ Bạch Y', type: 'outfit', look: 'tuyet', icon: 'bag', mp: 60, regen: 2, spd: 4, price: 1800, desc: 'Bạch y như tuyết đêm, khí lạnh hộ thân, hồi linh lực nhanh.' },
  o_huyet: { name: 'Huyết Anh Ma Bào', type: 'outfit', look: 'huyet', icon: 'bag', atkp: .1, leech: .02, crit: .05, price: 0, sell: 1200, desc: 'Ma bào đỏ máu, sừng trắng, đánh trúng thì hút sinh lực.' },
  o_kimlong: { name: 'Kim Long Giáng Thế', type: 'outfit', look: 'kimlong', icon: 'bag', atkp: .12, hpp: .12, crit: .06, price: 0, sell: 2600, desc: 'Long bào xanh thẫm thêu kim tuyến, bộ ngoại trang của bậc đế vương.' },
  o_royal: { name: 'Kim Long Đế Bào', type: 'outfit', look: 'royal', icon: 'bag', atkp: .08, hpp: .1, crit: .04, price: 0, sell: 2000, desc: 'Bát Hoang dâng tặng người bình định thiên hạ.' },
  // Pháp tướng: hiệu ứng sau lưng hoặc quanh thân
  b_lotus: { name: 'Bộ Bộ Sinh Liên', type: 'back', fx: 'lotus', icon: 'bag', regen: 2, price: 0, sell: 300, desc: 'Mỗi bước chân nở một đoá hoả liên.' },
  b_azure: { name: 'Thiên Sương Dực', type: 'back', fx: 'azure', icon: 'bag', spd: 6, price: 0, sell: 500, desc: 'Đôi cánh sương trắng.' },
  b_phoenix: { name: 'Phượng Hoàng Dực', type: 'back', fx: 'phoenix', icon: 'bag', atkp: .05, price: 0, sell: 700, desc: 'Đôi cánh lửa, vỗ là rơi tàn lửa.' },
  b_swords: { name: 'Vạn Kiếm Luân', type: 'back', fx: 'swords', icon: 'bag', crit: .06, price: 0, sell: 900, desc: 'Vòng kiếm xoay sau lưng.' },
  b_dark: { name: 'Ma Long Dực', type: 'back', fx: 'dark', icon: 'bag', atkp: .07, spd: 4, price: 0, sell: 1200, desc: 'Cánh của Cửu U Ma Long.' },

  hp: { name: 'Hồi Xuân Đan', type: 'use', heal: .35, price: 18, desc: 'Hồi 35% sinh lực.' },
  hp2: { name: 'Hoàn Hồn Tửu', type: 'use', heal: .8, price: 70, desc: 'Hồi 80% sinh lực.' },
  mp: { name: 'Tụ Khí Đan', type: 'use', mana: .5, price: 22, desc: 'Hồi 50% linh lực.' },
  exp: { name: 'Phá Cảnh Đan', type: 'use', exp: .5, price: 0, sell: 90, desc: 'Nhận nửa thanh tu vi của cấp hiện tại.' },
  hdao: { name: 'Hộ Đạo Phù', type: 'use', keep: true, price: 0, sell: 700, desc: 'Dán trước khi độ kiếp: đột phá hỏng vẫn giữ nguyên tu vi.' },
  dinhtam: { name: 'Định Tâm Hương', type: 'use', dao: 2, price: 0, sell: 450, desc: 'Đốt trước khi độ kiếp: +2 đạo tâm, tăng mạnh tỉ lệ đột phá.' },
  khi: { name: 'Nguyên Khí Châu', type: 'use', odds: 6, price: 0, sell: 900, icon: 'g_purple', desc: 'Giữ trong túi khi độ kiếp: mỗi viên +6% tỉ lệ đột phá, tiêu hao một viên.' },

  herb: { name: 'Linh Thảo', type: 'mat', price: 8, desc: 'Nguyên liệu luyện đan.' },
  ore: { name: 'Huyền Thiết', type: 'mat', price: 16, desc: 'Nguyên liệu cường hoá.' },
  core: { name: 'Yêu Đan', type: 'mat', price: 14, desc: 'Nội đan của yêu thú.' },
  silk: { name: 'Linh Tàm Ty', type: 'mat', price: 12, desc: 'Tơ của linh tằm, dùng may pháp y.' },
  page: { name: 'Tàn Quyển', type: 'key', desc: 'Một trang kiếm phổ thất truyền.' },
  pearl: { name: 'Tị Hàn Châu', type: 'key', icon: 'g_green', desc: 'Ngọc giữ ấm, có nó mới lên được Hàn Băng Cốc.' },
  token: { name: 'Huyền Băng Lệnh', type: 'key', icon: 'letter', desc: 'Lệnh bài lạnh buốt, che chở người qua sa mạc.' },
  fcore: { name: 'Viêm Tâm', type: 'key', icon: 'exp', desc: 'Lõi lửa của Viêm Ngục, soi được đường trong Phế Thành.' },
  seal1: { name: 'Mộc Linh Ấn', type: 'key', icon: 'seal', desc: 'Ấn thứ nhất, trấn giữ Trúc Lâm.' },
  seal2: { name: 'Thuỷ Linh Ấn', type: 'key', icon: 'seal', desc: 'Ấn thứ hai, trấn giữ Hàn Băng Cốc.' },
  seal3: { name: 'Hoả Linh Ấn', type: 'key', icon: 'seal', desc: 'Ấn thứ ba, trấn giữ Xích Sa Mạc.' },
};
const ENHANCE_MAX = 10;
const enhCost = n => ({ coin: Math.round(35 * Math.pow(n + 1, 1.8)), ore: 1 + Math.floor((n + 1) / 2) });

const SHOP_POTION = ['hp', 'mp', 'hp2', 'a_cloth', 'a_wood', 'a_ice', 'a_rock', 'g_green', 'g_yellow', 'g_purple'];
const SHOP_SMITH = ['w_iron', 'w_lance', 'w_big', 'ore'];
const SHOP_SILK = ['o_bamboo', 'o_crane', 'o_tuyet'];
const SHOP_TRADE = ['w_axe', 'hp', 'hp2', 'mp', 'ore', 'g_red', 'a_fire'];
const SHOP_REQ = { a_ice: 'spirit', a_rock: 'samurai', g_yellow: 'spirit', g_purple: 'samurai', hp2: 'lord', w_lance: 'ret1', w_big: 'icesam', w_axe: 'spirit', g_red: 'flame', a_fire: 'ret3' };   // mốc cốt truyện để mở bán
const RECIPES = [
  { out: 'hp', n: 2, need: { herb: 3 } },
  { out: 'mp', n: 2, need: { herb: 2, core: 1 } },
  { out: 'hp2', n: 1, need: { herb: 4, core: 2 } },
  { out: 'exp', n: 1, need: { herb: 5, core: 6 } },
  { out: 'dinhtam', n: 1, need: { herb: 3, silk: 2 } },
  { out: 'hdao', n: 1, need: { silk: 3, core: 4 } },
];

// Nguyên tố: màu hiệu ứng [viền, lõi]
const ELEM = { none: ['#8fb8d8', '#ffffff'], wood: ['#6cc04a', '#e9ffd0'], water: ['#3fa8e0', '#d8f6ff'], ice: ['#5cc8f0', '#f0fdff'], fire: ['#ff6a2a', '#ffe9a0'], thunder: ['#ffc83a', '#fffbd8'], dark: ['#9a5cf0', '#ecd8ff'], gold: ['#ffb52e', '#fff3c0'] };

const SKILLS = {
  wave: { name: 'Kiếm Khí', icon: 's_wave', lvl: 2, mp: 10, cd: 1.4, mul: l => 1.5 + .25 * l, desc: 'Phóng kiếm khí xuyên qua kẻ địch. Từ tầng 3 thêm hai luồng phụ, tầng 5 thêm năm luồng.' },
  fire: { name: 'Hồ Hỏa Liên Trận', icon: 's_fire', lvl: 2, mp: 20, cd: 5, mul: l => 2.0 + .35 * l, desc: 'Hồ hỏa liên nở quanh thân, đẩy lùi và thiêu đốt yêu quái.' },
  step: { name: 'Thuấn Ảnh Trảm', icon: 's_step', lvl: 7, mp: 16, cd: 4, mul: l => 1.8 + .3 * l, desc: 'Lướt xuyên qua địch, chém mọi kẻ trên đường đi. Bất tử khi lướt.' },
  thunder: { name: 'Mị Lôi Phệ Hồn', icon: 's_thunder', lvl: 10, mp: 28, cd: 8, mul: l => 2.0 + .4 * l, desc: 'Huyền lôi đánh tối đa 6 mục tiêu gần nhất và làm choáng.' },
  ice: { name: 'Huyền Băng Mị Ảnh', icon: 's_ice', lvl: 13, mp: 30, cd: 9, mul: l => 1.7 + .35 * l, desc: 'Băng mị lan ra nhiều vòng, đóng băng yêu quái.' },
  guard: { name: 'Hồ Mị Hộ Thể', icon: 's_guard', lvl: 16, mp: 34, cd: 15, mul: l => 1.6 + .4 * l, desc: 'Khiên yêu khí hấp thụ sát thương 6 giây, khi tan thì phát nổ.' },
  dragon: { name: 'Thanh Long Ngâm', icon: 's_dragon', lvl: 20, mp: 48, cd: 16, mul: l => .8 + .14 * l, desc: 'Gọi linh long tự truy kích, xuyên qua cả đám địch.' },
  swords: { name: 'Vạn Kiếm Quy Tông', icon: 's_swords', lvl: 14, mp: 42, cd: 14, mul: l => .65 + .12 * l, desc: 'Triệu 12 phi kiếm tự tìm địch. Mỗi tầng thêm hai kiếm.' },
  blade: { name: 'Kiếm Tâm', icon: 's_blade', passive: true, desc: 'Nội công: +6% công lực mỗi tầng.' },
  body: { name: 'Thể Phách', icon: 's_body', passive: true, desc: 'Nội công: +7% sinh lực mỗi tầng.' },
  swift: { name: 'Khinh Công', icon: 's_swift', passive: true, desc: 'Nội công: +2% tốc độ, +1% chí mạng mỗi tầng.' },
  kim: { name: 'Kim Thân', icon: 's_def', passive: true, desc: 'Nội công: +7% phòng thủ mỗi tầng.' },
  linh: { name: 'Thông Linh', icon: 's_spirit', passive: true, desc: 'Nội công: +10% sát thương chiêu, +0,3 hồi linh lực mỗi tầng.' },
  kiemvu: { name: 'Kiếm Vũ Luân Hồi', icon: 's_kiemvu', lvl: 11, mp: 24, cd: 7, mul: l => .7 + .1 * l, desc: 'Kiếm khí xoáy tròn bắn ra bốn phía. Từ tầng 3 thêm một đợt thứ hai.' },
  kiemtran: { name: 'Thiên Kiếm Trận', icon: 's_kiemtran', lvl: 16, mp: 36, cd: 12, mul: l => .8 + .15 * l, desc: 'Triệu mưa kiếm giáng xuống địch trong trận địa.' },
  hohon: { name: 'Hồ Hỏa Truy Hồn', icon: 's_hohon', lvl: 7, mp: 18, cd: 6, mul: l => .9 + .2 * l, desc: 'Phóng hồ hỏa truy đuổi kẻ địch. Mỗi tầng thêm một quả cầu.' },
  miam: { name: 'Yêu Âm Mê Thần', icon: 's_miam', lvl: 20, mp: 36, cd: 13, mul: l => 1.4 + .3 * l, desc: 'Sóng âm yêu khí lan ba đợt, làm choáng và chấn động thần hồn.' },
  quyen: { name: 'Phá Sơn Quyền', icon: 's_quyen', lvl: 2, mp: 8, cd: 3, mul: l => 2.2 + .4 * l, desc: 'Một quyền chấn động phía trước, đẩy lùi mạnh và làm choáng nhẹ.' },
  theanh: { name: 'Thể Ảnh Xung Phong', icon: 's_theanh', lvl: 6, mp: 12, cd: 5, mul: l => 1.8 + .3 * l, desc: 'Xung phong như núi đổ, húc xuyên qua địch trên đường đi. Bất tử khi xung phong.' },
  chandia: { name: 'Chấn Địa', icon: 's_chandia', lvl: 10, mp: 16, cd: 9, mul: l => 1.4 + .3 * l, desc: 'Giậm chân chấn động mặt đất quanh thân, làm choáng yêu quái.' },
  kimthan: { name: 'Kim Thân Hộ Thể', icon: 's_kimthan', lvl: 13, mp: 22, cd: 14, mul: l => 1.6 + .4 * l, desc: 'Khiên kim thân hấp thụ sát thương, khi tan thì phát nổ chấn động.' },
  cuongquyen: { name: 'Cuồng Quyền Liên Hoàn', icon: 's_cuongq', lvl: 17, mp: 18, cd: 8, mul: l => .55 + .1 * l, desc: 'Liên hoàn quyền cước giáng xuống kẻ địch gần nhất càng lúc càng nhanh.' },
  batdiet: { name: 'Kim Thân Bất Diệt', icon: 's_batdiet', lvl: 20, mp: 30, cd: 18, mul: l => 2.0 + .4 * l, desc: 'Hồi phục sinh lực và triệu khiên kim thân bất diệt bảo vệ bản thân.' },
  yeu: { name: 'Yêu Khí', icon: 's_yeu', passive: true, desc: 'Nội công: +6% công lực, +1% chí mạng mỗi tầng.' },
  mi: { name: 'Mị Ảnh', icon: 's_mi', passive: true, desc: 'Nội công: +2% tốc độ, +0,4 hồi linh lực mỗi tầng.' },
  huyen: { name: 'Huyền Công', icon: 's_huyen', passive: true, desc: 'Nội công: +10% sát thương chiêu mỗi tầng.' },
  cuong: { name: 'Cuồng Chiến', icon: 's_cuong', passive: true, desc: 'Nội công: +5% công lực, +1% chí mạng mỗi tầng.' },
};
// Hệ công pháp riêng từng nhân vật: 6 chiêu chủ động + 3 nội công bị động
const HERO_KIT = {
  SamuraiBlue: ['wave', 'step', 'kiemvu', 'swords', 'kiemtran', 'dragon', 'blade', 'swift', 'linh'],
  SorcererBlack: ['fire', 'hohon', 'guard', 'ice', 'thunder', 'miam', 'yeu', 'mi', 'huyen'],
  Monk2: ['quyen', 'theanh', 'chandia', 'kimthan', 'cuongquyen', 'batdiet', 'body', 'kim', 'cuong'],
};
const SKILL_MAX = 5, SLOTS = 4, ULT_LVL = 5;
// Điểm tiềm năng: +3 mỗi cấp, +5 khi đột phá cảnh giới (kèm +1 điểm ngộ đạo). Mỗi chỉ số tối đa 40 điểm.
const POT_PER_LEVEL = 3, POT_REALM_BONUS = 5, POT_MAX = 40;
const POT_STATS = [
  { k: 'luc', name: 'Lực', desc: '+2 công lực' },
  { k: 'the', name: 'Thể', desc: '+16 sinh lực, +0,5 phòng thủ' },
  { k: 'than', name: 'Thân', desc: '+1 tốc độ, +0,2% chí mạng' },
  { k: 'linh', name: 'Linh', desc: '+10 linh lực, +1% sát thương chiêu' },
  { k: 'van', name: 'Vận', desc: '+0,3% chí mạng, +1% tu vi' },
];
const ULTS = {
  SamuraiBlue: { name: 'Thanh Long Phá Thiên', desc: 'Rồng xanh quét ba lượt, chém mọi kẻ địch trong tầm mắt.' },
  SorcererBlack: { name: 'Huyền Mị Nghiệp Hoả', desc: 'Hồ ly hoả liên khổng lồ thiêu đốt liên tục quanh thân.' },
  Monk2: { name: 'Kim Cang Phá Địa', desc: 'Một quyền phá địa chấn nứt mặt đất, làm choáng kẻ địch và hồi sinh lực.' },
};

// ai: melee | hop | shoot | charge | fly | bomb (tự nổ) | burrow (độn thổ) | mage (gọi vùng phép)
// shell: có mai che, chỉ hở khi vừa ra đòn.  split: chết thì tách đôi.  n: số đạn mỗi loạt.
const MOBS = {
  Slime2: { name: 'Nê Yêu', ai: 'hop', hp: .8, atk: .8, spd: 62 },
  Bamboo: { name: 'Trúc Yêu', ai: 'melee', hp: 1, atk: 1, spd: 46 },
  Racoon: { name: 'Hồ Ly', ai: 'charge', hp: .8, atk: 1, spd: 50 },
  Mushroom: { name: 'Độc Nấm', ai: 'shoot', hp: .8, atk: .8, spd: 30, shot: 'plantspike' },
  Snake3: { name: 'Thanh Xà', ai: 'melee', hp: .7, atk: 1.1, spd: 58 },
  GoldRacoon: { name: 'Kim Hồ', ai: 'charge', hp: .9, atk: 1, spd: 56 },
  Butterfly: { name: 'Hồng Điệp', ai: 'fly', hp: .6, atk: .8, spd: 70 },
  MouseBlack: { name: 'Hắc Thử', ai: 'melee', hp: .7, atk: .9, spd: 70 },
  Owl: { name: 'Phong Ưng', ai: 'shoot', hp: .8, atk: .8, spd: 46, shot: 'shuriken' },
  BambooYellow: { name: 'Hoàng Trúc Yêu', ai: 'melee', hp: 1.3, atk: 1.1, spd: 46 },
  KappaGreen: { name: 'Hà Đồng', ai: 'shoot', hp: 1, atk: .9, spd: 44, shot: 'energy' },
  GreenOctopus: { name: 'Trạch Quái', ai: 'mage', hp: .9, atk: 1, spd: 34, fx: 'water', el: 'water' },
  Mollusc: { name: 'Giáp Loa', ai: 'melee', hp: 1.1, atk: 1.1, spd: 34, shell: true },
  Larva: { name: 'Linh Tằm', ai: 'bomb', hp: .7, atk: 1.3, spd: 62, el: 'wood', drop: 'silk' },
  Mushroom2: { name: 'Lam Cô', ai: 'shoot', hp: .9, atk: .7, spd: 30, shot: 'plantspike', n: 3 },
  Fish: { name: 'Quái Ngư', ai: 'hop', hp: .9, atk: .9, spd: 66 },
  Lizard: { name: 'Trạch Tích', ai: 'melee', hp: .9, atk: 1, spd: 62 },
  Spirit: { name: 'Hàn Linh', ai: 'shoot', hp: .8, atk: .9, spd: 38, shot: 'icespike' },
  SkullBlue: { name: 'Băng Cốt', ai: 'melee', hp: 1.1, atk: 1, spd: 50 },
  AxolotBlue: { name: 'Băng Oa', ai: 'hop', hp: 1, atk: 1, spd: 70 },
  Bear: { name: 'Tuyết Hùng', ai: 'charge', hp: 1.7, atk: 1.3, spd: 44 },
  Slime3: { name: 'Hàn Dịch', ai: 'hop', hp: 1.2, atk: .9, spd: 60, split: true },
  BlueBat: { name: 'Băng Bức', ai: 'fly', hp: .7, atk: .9, spd: 78 },
  Mole2: { name: 'Tuyết Độn Thú', ai: 'burrow', hp: 1.1, atk: 1.2, spd: 46 },
  Larva2: { name: 'Băng Tằm', ai: 'bomb', hp: .7, atk: 1.3, spd: 66, el: 'ice', drop: 'silk' },
  Reptile: { name: 'Lam Giác Thú', ai: 'charge', hp: 1.4, atk: 1.2, spd: 50 },
  Octopus2: { name: 'Huyễn Băng Chương', ai: 'mage', hp: 1, atk: 1, spd: 36, fx: 'iceb', el: 'ice' },
  Flam: { name: 'Hoả Linh', ai: 'shoot', hp: .9, atk: 1, spd: 40, shot: 'fireball' },
  Lizard2: { name: 'Sa Tích', ai: 'melee', hp: 1, atk: 1, spd: 60 },
  SpiderYellow: { name: 'Hoàng Tri Thù', ai: 'charge', hp: .9, atk: 1.1, spd: 56 },
  TRex: { name: 'Sa Long', ai: 'melee', hp: 1.6, atk: 1.25, spd: 48 },
  Mole: { name: 'Sa Độn Thú', ai: 'burrow', hp: 1.1, atk: 1.15, spd: 48 },
  Spirit2: { name: 'Bạo Viêm Linh', ai: 'bomb', hp: .8, atk: 1.4, spd: 66, el: 'fire' },
  Snake: { name: 'Xích Xà', ai: 'melee', hp: 1, atk: 1.1, spd: 62 },
  RedOctopus: { name: 'Dung Nham Chương', ai: 'mage', hp: 1.1, atk: 1.1, spd: 36, fx: 'explosion', el: 'fire' },
  DragonYellow: { name: 'Viêm Giao', ai: 'shoot', hp: 1.3, atk: .9, spd: 42, shot: 'fireball', n: 3 },
  Axolot: { name: 'Viêm Oa', ai: 'hop', hp: 1.1, atk: 1.1, spd: 74 },
  SpiderRed: { name: 'Xích Tri Thù', ai: 'charge', hp: 1.1, atk: 1.2, spd: 60 },
  Skeleton: { name: 'Cốt Binh', ai: 'melee', hp: 1.1, atk: 1.1, spd: 56, char: true },
  Eye2: { name: 'Huyết Nhãn', ai: 'shoot', hp: .9, atk: 1, spd: 42, shot: 'energy' },
  YellowsBat: { name: 'Ma Bức', ai: 'fly', hp: .7, atk: .9, spd: 74 },
  Beast2: { name: 'Hắc Thú', ai: 'charge', hp: 1.6, atk: 1.25, spd: 52 },
  Cyclope: { name: 'Độc Nhãn Quỷ', ai: 'melee', hp: 1.8, atk: 1.35, spd: 44 },
  LanternRed: { name: 'Huyết Đăng', ai: 'mage', hp: 1, atk: 1.1, spd: 40, fx: 'explosion', el: 'dark' },
  LanternGreen: { name: 'Quỷ Đăng', ai: 'bomb', hp: .8, atk: 1.4, spd: 68, el: 'water' },
  HeartGreen: { name: 'Oán Tâm', ai: 'hop', hp: 1.1, atk: 1.1, spd: 78, split: true },
  DemonRed: { name: 'Xích Quỷ Binh', ai: 'melee', hp: 1.4, atk: 1.2, spd: 58, char: true },
  KappaRed: { name: 'Huyết Đồng', ai: 'shoot', hp: 1.1, atk: .9, spd: 48, shot: 'energy', n: 3 },
  Dragon: { name: 'Minh Giao', ai: 'charge', hp: 1.6, atk: 1.25, spd: 54 },
  Cyclope2: { name: 'Lục Nhãn Quỷ', ai: 'melee', hp: 1.7, atk: 1.3, spd: 44, shell: true },
};
const mobStat = (t, l) => ({ hp: Math.round((22 + 12 * l + 1.15 * l * l) * MOBS[t].hp), atk: (7 + 4.6 * l) * MOBS[t].atk, exp: 6 + 4 * l, coin: 2 + l });
// Tinh anh mang một dị năng ngẫu nhiên
const AFFIX = { swift: ['Thần Tốc', '#7fe0ff'], stone: ['Kim Thân', '#ffd36a'], flame: ['Liệt Diễm', '#ff7a3a'], frost: ['Hàn Sương', '#8fd8ff'], twin: ['Phân Ảnh', '#d79aff'] };

// moves: chiêu thường, rage: chiêu thêm khi còn dưới nửa máu, fw: rộng khung, s: phóng to, fy: tâm hình so với chân
const BOSSES = {
  bamboo: { name: 'Trúc Yêu Vương', title: 'Chúa tể Trúc Lâm', lvl: 4, hp: 2200, atk: 34, exp: 160, coin: 180, r: 20, fw: 62, s: 1.15, fy: 26, el: 'wood', part: 'leaf', moves: ['slam', 'charge', 'spikes'], rage: 'shoots', drops: { w_lance: 1, ore: 3, seal1: 1 }, intro: 'Kẻ nào dám phá giấc ngủ ngàn năm của bổn vương?' },
  frog: { name: 'Kim Thiềm Lão Tổ', title: 'Kẻ nuốt ngọc Mộng Trạch', lvl: 7, hp: 5900, atk: 48, exp: 300, coin: 280, r: 21, fw: 40, s: 1.7, fy: 20, el: 'water', part: 'leaf', moves: ['leap', 'tongue', 'bubbles'], rage: 'brood', drops: { w_sai: 1, ore: 3, pearl: 1 }, intro: 'Ộp... Ngọc này... ộp... đã nằm trong bụng ta ba trăm năm rồi!' },
  spirit: { name: 'Băng Phách Tà Linh', title: 'Oán hồn Hàn Băng Cốc', lvl: 10, hp: 10800, atk: 66, exp: 520, coin: 420, r: 17, fw: 50, s: 1.35, fy: 20, el: 'ice', part: 'snow', moves: ['fan', 'blink', 'ice'], rage: 'spiral', drops: { w_ice: 1, ore: 4, seal2: 1 }, intro: 'Lạnh... ngươi cũng sẽ lạnh như ta... mãi mãi...' },
  icesam: { name: 'Hàn Băng Kiếm Vệ', title: 'Hộ vệ Huyền Băng Động', lvl: 13, hp: 17800, atk: 82, exp: 820, coin: 600, r: 18, fw: 96, s: 1.15, fy: 19, el: 'ice', part: 'snow', moves: ['cuts', 'rush', 'icewall'], rage: 'frost', drops: { w_lance2: 1, b_azure: 1, ore: 5, token: 1 }, intro: 'Ta canh giữ động này đã ba đời chủ. Muốn qua, hãy bước qua kiếm của ta.' },
  samurai: { name: 'Xích Diệm Võ Tướng', title: 'Đao khách sa đoạ', lvl: 16, hp: 25600, atk: 98, exp: 1200, coin: 800, r: 18, fw: 96, s: 1.15, fy: 19, el: 'fire', part: 'fire', moves: ['cuts', 'rush', 'wall'], rage: 'fire', drops: { w_katana: 1, ore: 6, seal3: 1 }, intro: 'Rút kiếm đi. Sa mạc này chỉ chôn kẻ yếu.' },
  flame: { name: 'Viêm Ngục Ma Thần', title: 'Lõi lửa bất diệt', lvl: 19, hp: 35600, atk: 114, exp: 1700, coin: 1100, r: 24, fw: 50, s: 1.9, fy: 20, el: 'fire', part: 'fire', moves: ['pillars', 'ember', 'burnrush'], rage: 'inferno', drops: { w_hammer: 1, o_flame: 1, ore: 7, fcore: 1 }, intro: 'CHÁY... TẤT CẢ... PHẢI CHÁY...' },
  tengu: { name: 'Thiên Cẩu Ma Tôn', title: 'Kẻ phản bội Cửu Thiên', lvl: 22, hp: 48000, atk: 130, exp: 2400, coin: 1500, r: 18, fw: 82, s: 1.15, fy: 34, el: 'thunder', part: 'fire', moves: ['feather', 'behind', 'storm'], rage: 'orbs', drops: { w_tengu: 1, a_thunder: 1 }, intro: 'Ba Linh Ấn đã tụ. Đa tạ ngươi mang chúng tới tận cửa cho ta!' },
  cyclop: { name: 'U Minh Quỷ Vương', title: 'Chúa tể cõi chết', lvl: 25, hp: 62000, atk: 144, exp: 3200, coin: 2000, r: 24, fw: 50, s: 1.9, fy: 23, el: 'dark', part: 'fire', moves: ['gaze', 'stomp', 'boulders'], rage: 'eyes', drops: { w_wand: 1, o_nether: 1, o_huyet: 1, ore: 8 }, intro: 'Người sống... không có đường về từ U Minh Giới.' },
  dragon: { name: 'Cửu U Ma Long', title: 'Tai ương ngàn năm', lvl: 28, hp: 83700, atk: 156, exp: 5000, coin: 4000, r: 20, el: 'dark', moves: ['sweep', 'breath', 'meteor'], rage: 'nova', drops: { b_dark: 1, o_kimlong: 1, exp: 3 }, intro: 'BÁT HOANG... SẼ TRỞ VỀ... HƯ VÔ!' },
  // Trùm của Vạn Yêu Tháp, chỉ số tính theo tầng
  slime: { name: 'Lam Dịch Yêu Vương', title: 'Thủ hộ Vạn Yêu Tháp', lvl: 9, hp: 6200, atk: 60, exp: 400, coin: 300, r: 20, fw: 62, s: 1.5, fy: 36, el: 'water', part: 'snow', moves: ['hops', 'splash', 'splitoff'], rage: 'hops', drops: {}, tower: true },
  racoon: { name: 'Kim Mao Hồ Vương', title: 'Thủ hộ Vạn Yêu Tháp', lvl: 15, hp: 14000, atk: 90, exp: 800, coin: 500, r: 21, fw: 60, s: 1.3, fy: 32, el: 'gold', part: 'maple', moves: ['rake', 'pounce', 'coins'], rage: 'pounce', drops: {}, tower: true },
};
for (const k in BOSSES) BOSSES[k].face = 'boss_' + k;
