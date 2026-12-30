// ===== Dữ liệu game: nhân vật, vật phẩm, công pháp, quái, bản đồ, nhiệm vụ =====
'use strict';
const TILE = 16;

const HEROES = [
  { id: 'SamuraiBlue', name: 'Lý Trường Phong', title: 'Kiếm Tu', desc: 'Kiếm tu băng lãnh, phi kiếm như điện, chiêu thức cân bằng.', hp: 110, mp: 60, atk: 11, crit: 0.08, spd: 84 },
  { id: 'SorcererBlack', name: 'Huyền Mị', title: 'Yêu Nữ', desc: 'Hồ ly tu thành, mị hoặc cổ quái, hay ra đòn chí mạng.', hp: 90, mp: 85, atk: 10, crit: 0.16, spd: 88 },
  { id: 'Monk2', name: 'Thạch Hùng', title: 'Thể Tu', desc: 'Thể tu kiên cường, quyền cước phá địa, sinh lực phòng thủ cực cao, chiêu thức tốn linh lực thấp.', hp: 165, mp: 50, atk: 13, crit: 0.04, spd: 82, def: 6 },
  { id: 'Hunter', name: 'Lâm Thanh Tùng', title: 'Thần Xạ', desc: 'Cung tu thanh lãnh, tiễn như sao băng truy hồn cách trăm trượng, chiêu thức tầm xa và chí mạng.', hp: 100, mp: 75, atk: 12, crit: 0.14, spd: 92 },
  { id: 'NinjaDark', name: 'Dạ Vô Ngân', title: 'Ảnh Tu', desc: 'Sát tu vô thanh, thuấn thân sau lưng địch, đoản đao nhỏ máu trong bóng tối, chí mạng cực cao.', hp: 88, mp: 62, atk: 13, crit: 0.20, spd: 98 },
];

const REALMS = [[1, 'Phàm Nhân'], [2, 'Luyện Khí'], [5, 'Trúc Cơ'], [9, 'Kim Đan'], [13, 'Nguyên Anh'], [17, 'Hoá Thần'], [22, 'Luyện Hư'], [27, 'Hợp Thể'], [32, 'Đại Thừa'], [38, 'Độ Kiếp'], [48, 'Chân Tiên'], [60, 'Thiên Tiên'], [74, 'Tiên Quân'], [90, 'Tiên Vương'], [108, 'Tiên Đế'], [128, 'Thánh Nhân'], [150, 'Thiên Tôn'], [172, 'Đạo Tổ'], [190, 'Vô Cực Cảnh']];
const realmOf = l => REALMS.filter(r => l >= r[0]).pop()[1];
const expNeed = l => Math.round(40 + 26 * Math.pow(l, 1.5));
const MAX_LEVEL = 200;
// Chỉ số cộng thêm sau mốc 45 (tăng trưởng lũy thừa, giữ nguyên độ cân bằng đầu game)
const growth = (l, a, p) => l > 45 ? a * Math.pow(l - 45, p) : 0;
// Đỉnh cảnh giới: cấp cuối của mỗi cảnh giới, không thể qua bằng tu vi thường — phải ĐỘT PHÁ
const realmCap = l => { const n = REALMS.find(r => r[0] > l); return n ? n[0] - 1 : MAX_LEVEL; };
const atCap = l => l < MAX_LEVEL && realmIdx(l) > 0 && l >= realmCap(l);
const realmStage = l => { const i = realmIdx(l), lo = REALMS[i][0], span = Math.max(1, realmCap(l) - lo + 1), q = (l - lo) / span; return q < .25 ? 'Sơ Kỳ' : q < .5 ? 'Trung Kỳ' : q < .75 ? 'Hậu Kỳ' : 'Đỉnh Kỳ'; };
const realmFull = l => realmOf(l) + ' · ' + realmStage(l);
const skillCost = (s, lvl) => Math.round((s.mp || 0) * (1 + Math.max(0, (lvl || 1) - 1) * .045));
// ----- Đột phá cảnh giới -----
const BT_COST = ri => Math.round(400 * Math.pow(ri + 1, 2.1));
const btChance = S => Math.min(.95, .5 + (S.btFail || 0) * .08 + ((S.pot || {}).the >= 20 ? .05 : 0) + (S.btDan > 0 ? .2 : 0));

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
  w_dragon: { name: 'Thần Long Kiếm', type: 'weapon', atk: 104, reach: 32, cd: .27, el: 'fire', hand: 'katana', set: 'star', price: 6000, desc: 'Kiếm đúc từ vảy Thiên Long ở Tinh Sa Đảo. Dùng kèm Tinh Hà Pháp Y: +10% công lực.' },
  w_moon: { name: 'Tàn Nguyệt Đao', type: 'weapon', atk: 86, reach: 29, cd: .24, hand: 'katana', crit: .08, critdmg: .35, price: 3800, desc: 'Đao tàn nguyệt khuyết, chém ra sát thương chí mạng cực lớn.' },
  w_frost2: { name: 'Sương Ngàn Kiếm', type: 'weapon', atk: 96, reach: 28, cd: .27, el: 'ice', hand: 'ice', freezec: .14, set: 'frost', price: 5200, desc: 'Kiếm sương nghìn năm. Đòn đánh có cơ hội đóng băng địch. Bộ Băng Hà: chiêu làm chậm mạnh hơn 50%.' },
  w_blood: { name: 'Huyết Đao', type: 'weapon', atk: 100, reach: 29, cd: .27, el: 'dark', hand: 'katana', leech: .03, set: 'blood', price: 5600, desc: 'Đao nhuộm máu của Huyết Ma. Đánh trúng hồi sinh lực. Bộ Huyết Ma: +5% công lực, hút máu thêm.' },
  w_thunder2: { name: 'Lôi Ngục Kiếm', type: 'weapon', atk: 102, reach: 30, cd: .26, el: 'thunder', hand: 'tengu', chain: .18, price: 5800, desc: 'Kiếm giam giữ lôi ngục. Đòn đánh dễ giật lan sang địch xung quanh.' },
  w_mystic: { name: 'Vô Cực Tiên Kiếm', type: 'weapon', atk: 90, reach: 30, cd: .26, hand: 'big', skillp: .15, cdred: .12, price: 5400, desc: 'Tiên kiếm vô cực, công pháp uy lực hơn và hồi chiêu nhanh hơn.' },
  w_flame2: { name: 'Xích Diệm Kiếm', type: 'weapon', atk: 94, reach: 29, cd: .26, el: 'fire', hand: 'katana', burnc: .18, price: 4800, desc: 'Kiếm đỏ rực, chém trúng dễ thiêu đốt yêu quái.' },
  w_sam1: { name: 'Thanh Long Kiếm', type: 'weapon', atk: 100, reach: 30, cd: .24, el: 'water', hand: 'katana', only: 'SamuraiBlue', crit: .07, cdred: .05, price: 5200, desc: 'Kiếm đúc từ vảy Thanh Long, chỉ truyền cho Kiếm Tu. Lưỡi kiếm sóng nước, ra đòn nhanh và dễ chí mạng.' },
  w_sam2: { name: 'Thiên Long Phá Hư Kiếm', type: 'weapon', atk: 114, reach: 33, cd: .27, el: 'thunder', hand: 'tengu', only: 'SamuraiBlue', chain: .12, critdmg: .3, price: 6500, desc: 'Thiên Long Kiếm thất truyền, chỉ Kiếm Tu mới ngự được. Lôi long vờn quanh lưỡi kiếm, chém lan như thác đổ.' },
  w_sor1: { name: 'Hồ Hỏa Linh Trượng', type: 'weapon', atk: 96, reach: 32, cd: .25, el: 'fire', hand: 'wand', only: 'SorcererBlack', burnc: .16, skillp: .15, price: 5200, desc: 'Trượng hồ hỏa ngàn năm, chỉ dành cho Yêu Nữ. Hỏa khí nồng đậm, chiêu pháp thêm uy lực.' },
  w_sor2: { name: 'U Minh Hồ Phiến', type: 'weapon', atk: 90, reach: 30, cd: .23, el: 'dark', hand: 'wand', only: 'SorcererBlack', leech: .02, skillp: .22, cdred: .08, price: 5800, desc: 'Phiến u minh phe phẩy yêu khí, chỉ dành cho Yêu Nữ. Chiêu pháp liên miên không dứt.' },
  w_mon1: { name: 'Kim Cang Chiến Quyền', type: 'weapon', atk: 102, reach: 26, cd: .24, el: 'gold', hand: 'sai', only: 'Monk2', def2atk: .14, crit: .03, price: 5400, desc: 'Quyền sáo đúc từ kim cang thạch, chỉ Thể Tu mới đeo nổi. Cứng như thép, nặng như núi Thái Sơn.' },
  w_mon2: { name: 'Phá Thiên Địa Chuỳ', type: 'weapon', atk: 120, reach: 30, cd: .36, el: 'fire', hand: 'hammer', only: 'Monk2', burnc: .1, price: 6000, desc: 'Chuỳ phá thiên khai địa, chỉ Thể Tu mới vung được. Một chùy động địa, lửa cháy theo sau.' },

  a_cloth: { name: 'Hộ Thân Phù', type: 'armor', def: 3, price: 40, desc: 'Lá bùa bình an.' },
  a_wood: { name: 'Mộc Linh Phù', type: 'armor', def: 7, hp: 20, price: 180, desc: 'Linh khí của rừng trúc che chở.' },
  a_ice: { name: 'Băng Tâm Phù', type: 'armor', def: 13, mp: 20, price: 480, desc: 'Giữ tâm tĩnh lặng như băng.' },
  a_rock: { name: 'Kim Cang Phù', type: 'armor', def: 20, hp: 50, price: 980, desc: 'Thân thể cứng như đá.' },
  a_fire: { name: 'Viêm Dương Phù', type: 'armor', def: 26, hp: 55, atk: 6, price: 1500, desc: 'Hơi nóng của Viêm Ngục Sơn.' },
  a_thunder: { name: 'Thiên Lôi Phù', type: 'armor', def: 34, hp: 60, mp: 20, price: 2200, desc: 'Lôi quang hộ thể.' },
  a_star: { name: 'Tinh Hà Pháp Y', type: 'armor', def: 44, hp: 70, mp: 30, set: 'star', price: 6500, desc: 'Pháp y dệt từ tơ sao của Tinh Sa Đảo. Dùng kèm Thần Long Kiếm: +8% sinh lực, +10% linh lực.' },
  a_bingh: { name: 'Băng Hà Phù', type: 'armor', def: 40, hp: 40, mp: 40, set: 'frost', price: 4800, desc: 'Phù băng hà nghìn năm. Bộ Băng Hà cùng Sương Ngàn Kiếm: chiêu làm chậm mạnh hơn 50%.' },
  a_blood: { name: 'Huyết Ma Y', type: 'armor', def: 38, hp: 85, leech: .02, set: 'blood', price: 5200, desc: 'Ma y dệt từ tơ huyết. Bộ Huyết Ma cùng Huyết Đao: +5% công lực, hút máu thêm 4%.' },
  a_robe: { name: 'Thiên Cơ Bào', type: 'armor', def: 30, mp: 65, skillp: .2, cdred: .1, price: 4600, desc: 'Bào của Thiên Cơ các, thấu tỏ biến hóa công pháp.' },
  a_earth: { name: 'Đại Địa Giáp', type: 'armor', def: 54, hp: 95, def2atk: .15, price: 5800, desc: 'Giáp đại địa nặng tựa Thái Sơn. 15% phòng thủ chuyển thành công lực.' },
  a_sam: { name: 'Thanh Long Kiếm Y', type: 'armor', def: 46, atk: 8, crit: .05, cdred: .06, only: 'SamuraiBlue', price: 6200, desc: 'Kiếm y dệt từ tơ rồng Thanh Long, chỉ dành cho Kiếm Tu. Nhẹ như gió, bén như kiếm.' },
  a_sor: { name: 'Cửu Vĩ Hồ Y', type: 'armor', def: 36, mp: 55, skillp: .22, leech: .02, only: 'SorcererBlack', price: 6200, desc: 'Hồ y kết từ chín đuôi hồ ly, chỉ dành cho Yêu Nữ. Yêu khí vờn quanh, chiêu pháp thêm phần ma mị.' },
  a_mon: { name: 'Kim Cang Thánh Giáp', type: 'armor', def: 58, hp: 110, def2atk: .18, only: 'Monk2', price: 6200, desc: 'Thánh giáp kim cang bất hoại, chỉ dành cho Thể Tu. Đứng vững như núi, phòng thủ hóa công lực.' },

  g_green: { name: 'Lục Linh Châu', type: 'gem', hp: 45, price: 220, desc: 'Tăng sinh lực.' },
  g_yellow: { name: 'Hoàng Linh Châu', type: 'gem', crit: .12, price: 420, desc: 'Tăng tỉ lệ chí mạng.' },
  g_purple: { name: 'Tử Linh Châu', type: 'gem', mp: 40, regen: 2, price: 640, desc: 'Tăng linh lực và tốc độ hồi.' },
  g_red: { name: 'Hồng Linh Châu', type: 'gem', atk: 16, price: 1200, desc: 'Tăng công lực.' },
  g_void: { name: 'Hư Không Châu', type: 'gem', atk: 22, crit: .06, price: 2600, desc: 'Hạt châu nuốt cả ánh sao.' },
  g_star: { name: 'Tinh Thần Châu', type: 'gem', hp: 55, mp: 25, regen: 1, price: 2400, desc: 'Ánh sao ngưng tụ thành châu.' },
  g_bao: { name: 'Bạo Linh Châu', type: 'gem', crit: .05, critdmg: .5, price: 2200, desc: 'Châu bùng nổ linh khí, sát thương chí mạng càng thêm đau.' },
  g_blood: { name: 'Huyết Linh Châu', type: 'gem', hp: 30, leech: .03, price: 2200, desc: 'Đánh trúng hút sinh lực địch để nuôi thân.' },
  g_thunder: { name: 'Lôi Linh Châu', type: 'gem', atk: 10, crit: .04, chain: .15, price: 2200, desc: 'Lôi khí ngưng tụ, đòn đánh dễ giật lan.' },
  g_skill: { name: 'Tuệ Linh Châu', type: 'gem', mp: 20, skillp: .25, price: 2400, desc: 'Tăng mạnh sát thương công pháp.' },
  g_earth: { name: 'Thạch Linh Châu', type: 'gem', def: 12, hp: 45, def2atk: .1, price: 2200, desc: 'Cứng như thạch, phòng thủ hóa thành công lực.' },

  // Trang phục: đổi hẳn dáng vẻ nhân vật
  o_bamboo: { name: 'Trúc Ảnh Lữ Y', type: 'outfit', look: 'bamboo', icon: 'bag', spd: 6, price: 320, desc: 'Nón lá, áo xanh của khách giang hồ.' },
  o_crane: { name: 'Bạch Hạc Tiên Y', type: 'outfit', look: 'crane', icon: 'bag', mp: 40, regen: 1.5, price: 980, desc: 'Áo trắng như tuyết, ngọc quan sáng trong.' },
  o_fox: { name: 'Linh Hồ Vũ Y', type: 'outfit', look: 'fox', icon: 'bag', crit: .06, spd: 4, price: 0, sell: 400, desc: 'Vũ y của hồ tộc, có đôi tai cáo.' },
  o_flame: { name: 'Xích Viêm Chiến Giáp', type: 'outfit', look: 'flame', icon: 'bag', atkp: .08, price: 0, sell: 700, desc: 'Giáp đỏ rèn từ lõi núi lửa.' },
  o_nether: { name: 'U Minh Ma Bào', type: 'outfit', look: 'nether', icon: 'bag', atkp: .06, leech: .015, price: 0, sell: 900, desc: 'Ma bào tím có sừng, đánh trúng thì hồi máu.' },
  o_royal: { name: 'Kim Long Đế Bào', type: 'outfit', look: 'royal', icon: 'bag', atkp: .08, hpp: .1, crit: .04, price: 0, sell: 2000, desc: 'Bát Hoang dâng tặng người bình định thiên hạ.' },
  // Pháp tướng: hiệu ứng sau lưng hoặc quanh thân
  b_lotus: { name: 'Bộ Bộ Sinh Liên', type: 'back', fx: 'lotus', icon: 'bag', regen: 2, price: 0, sell: 300, desc: 'Mỗi bước chân nở một đoá hoả liên.' },
  b_azure: { name: 'Thiên Sương Dực', type: 'back', fx: 'azure', icon: 'bag', spd: 6, price: 0, sell: 500, desc: 'Đôi cánh sương trắng.' },
  b_phoenix: { name: 'Phượng Hoàng Dực', type: 'back', fx: 'phoenix', icon: 'bag', atkp: .05, price: 0, sell: 700, desc: 'Đôi cánh lửa, vỗ là rơi tàn lửa.' },
  b_swords: { name: 'Vạn Kiếm Luân', type: 'back', fx: 'swords', icon: 'bag', crit: .06, price: 0, sell: 900, desc: 'Vòng kiếm xoay sau lưng.' },
  b_dark: { name: 'Ma Long Dực', type: 'back', fx: 'dark', icon: 'bag', atkp: .07, spd: 4, price: 0, sell: 1200, desc: 'Cánh của Cửu U Ma Long.' },

  book_sao: { name: 'Bí kíp Sao Băng', type: 'use', teach: 'saobang', price: 0, sell: 900, desc: 'Dùng để lĩnh ngộ tuyệt học Sao Băng Thiên Hàng. Thường rơi từ quái dị biến.' },
  book_bang: { name: 'Bí kíp Băng Vũ', type: 'use', teach: 'bangvu', price: 0, sell: 900, desc: 'Dùng để lĩnh ngộ Băng Vũ Cửu Thiên. Thường rơi từ quái dị biến.' },
  book_huyet: { name: 'Bí kíp Huyết Nguyên', type: 'use', teach: 'huyetnguyen', price: 0, sell: 900, desc: 'Dùng để lĩnh ngộ Huyết Nguyên Phệ. Thường rơi từ quái dị biến.' },
  book_thuy: { name: 'Bí kíp Thủy Linh', type: 'use', teach: 'thuylenh', price: 0, sell: 900, desc: 'Dùng để lĩnh ngộ Thủy Linh Hộ Thể. Thường rơi từ quái dị biến.' },
  book_moc: { name: 'Bí kíp Mộc Đan', type: 'use', teach: 'mocdan', price: 0, sell: 900, desc: 'Dùng để lĩnh ngộ Mộc Đan Thiên La. Thường rơi từ quái dị biến.' },
  hp: { name: 'Hồi Xuân Đan', type: 'use', heal: .35, price: 18, desc: 'Hồi 35% sinh lực.' },
  hp2: { name: 'Hoàn Hồn Tửu', type: 'use', heal: .8, price: 70, desc: 'Hồi 80% sinh lực.' },
  mp: { name: 'Tụ Khí Đan', type: 'use', mana: .5, price: 22, desc: 'Hồi 50% linh lực.' },
  exp: { name: 'Phá Cảnh Đan', type: 'use', exp: .5, price: 0, sell: 90, desc: 'Nhận nửa thanh tu vi của cấp hiện tại.' },

  herb: { name: 'Linh Thảo', type: 'mat', price: 8, desc: 'Nguyên liệu luyện đan.' },
  ore: { name: 'Huyền Thiết', type: 'mat', price: 16, desc: 'Nguyên liệu cường hoá.' },
  core: { name: 'Yêu Đan', type: 'mat', price: 14, desc: 'Nội đan của yêu thú.' },
  silk: { name: 'Linh Tàm Ty', type: 'mat', price: 12, desc: 'Tơ của linh tằm, dùng may pháp y.' },
  seed_wheat: { name: 'Hạt giống lúa mì', type: 'seed', crop: 'wheat', price: 12, sell: 3, desc: 'Gieo xuống đất đã xới, tưới mỗi ngày. Hai ngày chín.' },
  seed_carrot: { name: 'Hạt giống cà rốt', type: 'seed', crop: 'carrot', price: 16, sell: 4, desc: 'Gieo xuống đất đã xới, tưới mỗi ngày. Hai ngày chín.' },
  seed_cabbage: { name: 'Hạt giống bắp cải', type: 'seed', crop: 'cabbage', price: 22, sell: 6, desc: 'Gieo xuống đất đã xới, tưới mỗi ngày. Ba ngày chín.' },
  seed_chili: { name: 'Hạt giống ớt đỏ', type: 'seed', crop: 'chili', price: 28, sell: 7, desc: 'Gieo xuống đất đã xới, tưới mỗi ngày. Ba ngày chín.' },
  seed_pumpkin: { name: 'Hạt giống bí đỏ', type: 'seed', crop: 'pumpkin', price: 38, sell: 10, desc: 'Gieo xuống đất đã xới, tưới mỗi ngày. Bốn ngày chín.' },
  seed_melon: { name: 'Hạt giống dưa hấu', type: 'seed', crop: 'melon', price: 46, sell: 12, desc: 'Gieo xuống đất đã xới, tưới mỗi ngày. Bốn ngày chín.' },
  c_wheat: { name: 'Lúa mì', type: 'crop', crop: 'wheat', price: 30, sell: 30, desc: 'Nông sản nhà quê tươi ngon, bán ở tiệm nông sản được giá cao.' },
  c_carrot: { name: 'Cà rốt', type: 'crop', crop: 'carrot', price: 40, sell: 40, desc: 'Nông sản nhà quê tươi ngon, bán ở tiệm nông sản được giá cao.' },
  c_cabbage: { name: 'Bắp cải', type: 'crop', crop: 'cabbage', price: 56, sell: 56, desc: 'Nông sản nhà quê tươi ngon, bán ở tiệm nông sản được giá cao.' },
  c_chili: { name: 'Ớt đỏ', type: 'crop', crop: 'chili', price: 70, sell: 70, desc: 'Nông sản nhà quê tươi ngon, bán ở tiệm nông sản được giá cao.' },
  c_pumpkin: { name: 'Bí đỏ', type: 'crop', crop: 'pumpkin', price: 100, sell: 100, desc: 'Nông sản nhà quê tươi ngon, bán ở tiệm nông sản được giá cao.' },
  c_melon: { name: 'Dưa hấu', type: 'crop', crop: 'melon', price: 118, sell: 118, desc: 'Nông sản nhà quê tươi ngon, bán ở tiệm nông sản được giá cao.' },
  beast_orb: { name: 'Thuần Thú Ngọc', type: 'mat', price: 180, sell: 45, desc: 'Hai cách thu phục linh thú: (1) đánh yêu quái tới yếu dưới 35% sinh lực rồi bấm E dùng ngọc này; (2) yêu thú hoang dã ngoài đồng chỉ cần cho ăn nông sản cho tới thân thiện rồi bấm E thu phục, không tốn ngọc.' },
  egg: { name: 'Trứng gà', type: 'mat', price: 25, sell: 25, desc: 'Trứng gà nhà nuôi, tươi ngon.' },
  milk: { name: 'Sữa bò', type: 'mat', price: 45, sell: 45, desc: 'Sữa bò tươi béo ngậy.' },
  wool: { name: 'Len cừu', type: 'mat', price: 40, sell: 40, desc: 'Len cừu mềm mại, bán được giá.' },
  peach: { name: 'Đào', type: 'mat', price: 55, sell: 55, desc: 'Đào chín từ cây ăn quả, bán ở tiệm nông sản được giá.' },
  apple: { name: 'Táo', type: 'mat', price: 60, sell: 60, desc: 'Táo chín từ cây ăn quả, bán ở tiệm nông sản được giá.' },
  pork: { name: 'Thịt heo', type: 'mat', price: 65, sell: 65, desc: 'Thịt heo tươi từ chuồng nuôi, bán được giá cao.' },
  sapling_peach: { name: 'Cây giống đào', type: 'seed', icon: 'sap_peach', price: 120, sell: 30, desc: 'Đứng trên đất trống (không phải ô ruộng) có sẵn cây giống trong túi rồi bấm E để trồng. Cây lớn dần theo ngày rồi ra đào để hái.' },
  sapling_apple: { name: 'Cây giống táo', type: 'seed', icon: 'sap_apple', price: 140, sell: 35, desc: 'Đứng trên đất trống có sẵn cây giống trong túi rồi bấm E để trồng. Cây lớn dần theo ngày rồi ra táo để hái.' },
  sprinkler: { name: 'Máy tưới tự động', type: 'mat', icon: 'sprinkler', price: 350, sell: 80, desc: 'Đặt lên ô đất đã xới (mở menu gieo hạt). Mỗi ngày tự tưới ô đó và 8 ô ruộng kề bên, cây không cần tưới tay nữa.' },
  page: { name: 'Tàn Quyển', type: 'key', desc: 'Một trang kiếm phổ thất truyền.' },
  pearl: { name: 'Tị Hàn Châu', type: 'key', icon: 'g_green', desc: 'Ngọc giữ ấm, có nó mới lên được Hàn Băng Cốc.' },
  token: { name: 'Huyền Băng Lệnh', type: 'key', icon: 'letter', desc: 'Lệnh bài lạnh buốt, che chở người qua sa mạc.' },
  fcore: { name: 'Viêm Tâm', type: 'key', icon: 'exp', desc: 'Lõi lửa của Viêm Ngục, soi được đường trong Phế Thành.' },
  seal1: { name: 'Mộc Linh Ấn', type: 'key', icon: 'seal', desc: 'Ấn thứ nhất, trấn giữ Trúc Lâm.' },
  seal2: { name: 'Thuỷ Linh Ấn', type: 'key', icon: 'seal', desc: 'Ấn thứ hai, trấn giữ Hàn Băng Cốc.' },
  seal3: { name: 'Hoả Linh Ấn', type: 'key', icon: 'seal', desc: 'Ấn thứ ba, trấn giữ Xích Sa Mạc.' },
  // ----- REBORN: trang bị tầng Tiên đến Tạo Hóa (cấp 45-200) -----
  w_bow1: { name: 'Mộc Cung', type: 'weapon', atk: 4, reach: 40, cd: .32, el: 'wood', hand: 'lance2', price: 30, desc: 'Cung gỗ của Thần Xạ mới nhập môn. Tầm bắn xa, tổn thương ổn định.' },
  w_dao1: { name: 'Bạch Ảnh Đao', type: 'weapon', atk: 5, reach: 24, cd: .22, el: 'dark', hand: 'sai', price: 30, desc: 'Đoản đao của Ảnh Tu mới nhập môn. Nhanh và sắc.' },
  w_tien1: { name: 'Phá Thiên Kiếm', type: 'weapon', atk: 300, reach: 32, cd: .26, el: 'thunder', hand: 'tengu', critdmg: .3, set: 'thienkhung', req: 45, price: 60000, desc: 'Kiếm của Chân Tiên, một nhát xé toạc thiên lôi. Bộ Thiên Khung cùng Thiên Khung Pháp Y.' },
  w_tien2: { name: 'Hạo Thiên Thương', type: 'weapon', atk: 540, reach: 40, cd: .34, el: 'fire', hand: 'lance2', burnc: .15, req: 60, price: 150000, desc: 'Thương dài như cột chống trời, đâm đâu lửa đốt đó.' },
  w_tien3: { name: 'Thiên Khung Kiếm', type: 'weapon', atk: 850, reach: 32, cd: .27, el: 'ice', hand: 'ice', freezec: .18, set: 'thienkhung', req: 75, price: 320000, desc: 'Lưỡi kiếm đóng băng cả khung trời. Bộ Thiên Khung: công lực và sinh lực tăng mạnh.' },
  w_tien4: { name: 'Chư Thần Đao', type: 'weapon', atk: 1280, reach: 31, cd: .26, el: 'dark', hand: 'katana', leech: .04, set: 'chuthan', req: 95, price: 750000, desc: 'Đao từng chém thần minh. Bộ Chư Thần: hút máu như suối.' },
  w_tien5: { name: 'Hồng Hoang Chuỳ', type: 'weapon', atk: 1850, reach: 33, cd: .38, el: 'fire', hand: 'hammer', burnc: .2, req: 120, price: 1500000, desc: 'Chuỳ từ thời Hồng Hoang, một đòn động địa.' },
  w_tien6: { name: 'Hỗn Nguyên Trượng', type: 'weapon', atk: 2550, reach: 34, cd: .25, el: 'dark', hand: 'wand', skillp: .3, cdred: .15, set: 'honnguyen', req: 145, price: 2800000, desc: 'Trượng Hỗn Nguyên, công pháp như nước lũ không nghỉ. Bộ Hỗn Nguyên tăng uy lực chiêu.' },
  w_tien7: { name: 'Tạo Hóa Kiếm', type: 'weapon', atk: 3450, reach: 34, cd: .26, el: 'thunder', hand: 'tengu', chain: .25, critdmg: .5, req: 170, price: 4500000, desc: 'Kiếm tạo hoá vạn vật, lôi long vờn quanh lưỡi.' },
  w_tien8: { name: 'Vô Cực Tạo Hóa Kiếm', type: 'weapon', atk: 4700, reach: 35, cd: .24, el: 'gold', hand: 'big', crit: .08, critdmg: .6, skillp: .2, set: 'vocuc', req: 190, price: 7000000, desc: 'Tối cao kiếm đạo, vô cực quy về một lưỡi. Bộ Vô Cực chỉ dành cho Đạo Tổ cảnh.' },
  w_sam3: { name: 'Thiên Long Kiếm Vực', type: 'weapon', atk: 1380, reach: 33, cd: .26, el: 'thunder', hand: 'tengu', only: 'SamuraiBlue', chain: .2, critdmg: .4, req: 90, price: 900000, desc: 'Kiếm vực của Kiếm Tu cảnh Tiên Quân. Lôi long hóa kiếm trận.' },
  w_sam4: { name: 'Vô Cực Long Kiếm', type: 'weapon', atk: 3700, reach: 34, cd: .25, el: 'gold', hand: 'big', only: 'SamuraiBlue', critdmg: .55, chain: .2, set: 'vocuc', req: 165, price: 4200000, desc: 'Long kiếm cuối cùng của Kiếm Tu, vô cực cảnh mới ngự được.' },
  w_sor3: { name: 'Cửu Vĩ Thiên Hồ Trượng', type: 'weapon', atk: 1320, reach: 33, cd: .24, el: 'fire', hand: 'wand', only: 'SorcererBlack', burnc: .2, skillp: .25, req: 90, price: 900000, desc: 'Trượng chín đuôi của Yêu Nữ khi lên Tiên Quân. Hồ hỏa thành biển.' },
  w_sor4: { name: 'Hỗn Nguyên Hồ Phiến', type: 'weapon', atk: 3550, reach: 33, cd: .23, el: 'dark', hand: 'wand', only: 'SorcererBlack', leech: .03, skillp: .35, cdred: .1, set: 'vocuc', req: 165, price: 4200000, desc: 'Phiến hồ hỗn nguyên, mỗi lần phe phẩy là một kiếp hỏa.' },
  w_mon3: { name: 'Kim Cang Phá Thiên Quyền', type: 'weapon', atk: 1420, reach: 27, cd: .24, el: 'gold', hand: 'sai', only: 'Monk2', def2atk: .2, crit: .05, req: 90, price: 900000, desc: 'Quyền sáo phá thiên của Thể Tu. Phòng thủ càng dày, quyền càng nặng.' },
  w_mon4: { name: 'Tạo Hóa Địa Chuỳ', type: 'weapon', atk: 3800, reach: 31, cd: .35, el: 'fire', hand: 'hammer', only: 'Monk2', burnc: .15, def2atk: .18, set: 'vocuc', req: 165, price: 4200000, desc: 'Địa chuỳ tạo hoá, một chùy nứt cả đại địa.' },
  w_hun1: { name: 'Thanh Đằng Thần Cung', type: 'weapon', atk: 1250, reach: 44, cd: .30, el: 'wood', hand: 'lance2', only: 'Hunter', crit: .1, chain: .12, req: 90, price: 850000, desc: 'Thần cung của Thần Xạ cảnh Tiên Quân. Tiễn đi như thanh đằng quấn gió.' },
  w_hun2: { name: 'Phá Thiên Tinh Cung', type: 'weapon', atk: 3400, reach: 46, cd: .28, el: 'thunder', hand: 'tengu', only: 'Hunter', critdmg: .45, crit: .08, set: 'vocuc', req: 165, price: 4000000, desc: 'Cung tinh phá thiên, tiễn chạm sao băng.' },
  w_nin1: { name: 'Ảnh Nguyệt Đoản Đao', type: 'weapon', atk: 1300, reach: 25, cd: .18, el: 'dark', hand: 'sai', only: 'NinjaDark', crit: .12, leech: .02, req: 90, price: 850000, desc: 'Đoản đao nguyệt ảnh của Ảnh Tu. Nhanh đến mức địch chết trước khi thấy bóng.' },
  w_nin2: { name: 'Vô Ảnh Thiên Nhận', type: 'weapon', atk: 3500, reach: 26, cd: .17, el: 'dark', hand: 'sai', only: 'NinjaDark', crit: .14, critdmg: .4, set: 'vocuc', req: 165, price: 4000000, desc: 'Thiên nhận vô ảnh, chỉ nghe tiếng gió đã biết mạng mình xong.' },
  a_tien1: { name: 'Thiên Khung Pháp Y', type: 'armor', def: 95, hp: 350, mp: 200, set: 'thienkhung', req: 45, price: 180000, desc: 'Pháp y dệt từ khung trời. Bộ Thiên Khung cùng Phá Thiên Kiếm.' },
  a_tien2: { name: 'Chư Thần Ma Giáp', type: 'armor', def: 150, hp: 520, mp: 260, set: 'chuthan', leech: .02, req: 75, price: 480000, desc: 'Ma giáp lột từ thần minh viễn cổ. Bộ Chư Thần cùng Chư Thần Đao.' },
  a_tien3: { name: 'Hỗn Nguyên Thánh Y', type: 'armor', def: 230, hp: 900, mp: 500, set: 'honnguyen', skillp: .15, req: 120, price: 1600000, desc: 'Thánh y hỗn nguyên che thân, phân giải linh khí thành chiêu lực.' },
  a_tien4: { name: 'Tạo Hóa Tiên Giáp', type: 'armor', def: 340, hp: 1400, mp: 700, set: 'vocuc', atk: 25, req: 160, price: 3500000, desc: 'Tiên giáp tạo hoá, cứng như thiên đạo. Bộ Vô Cực là đỉnh cao phòng ngự.' },
  a_tien5: { name: 'Vô Cực Đạo Bào', type: 'armor', def: 470, hp: 2200, mp: 1000, set: 'vocuc', skillp: .25, crit: .06, req: 190, price: 6000000, desc: 'Đạo bào vô cực của Vô Cực Cảnh. Mặc vào như đứng ngoài luân hồi.' },
  a_hun: { name: 'Thần Xạ Linh Y', type: 'armor', def: 120, hp: 400, mp: 300, crit: .08, spd: 8, only: 'Hunter', req: 90, price: 700000, desc: 'Linh y của Thần Xạ, nhẹ như lá, tiễn đi qua thân vẫn không vướng.' },
  a_nin: { name: 'Vô Ảnh Ma Y', type: 'armor', def: 110, hp: 380, leech: .03, crit: .07, spd: 10, only: 'NinjaDark', req: 90, price: 700000, desc: 'Ma y vô ảnh, thân pháp như khói tan trong đêm.' },
  g_tien1: { name: 'Thiên Linh Châu', type: 'gem', atk: 65, crit: .08, req: 55, price: 120000, desc: 'Châu ngưng tụ linh khí thiên giới.' },
  g_tien2: { name: 'Hồng Hoang Châu', type: 'gem', atk: 150, hp: 450, leech: .03, req: 85, price: 400000, desc: 'Hồng hoang khí nén thành châu, bồi sinh lực vô tận.' },
  g_tien3: { name: 'Hỗn Nguyên Châu', type: 'gem', atk: 240, skillp: .3, critdmg: .4, req: 125, price: 1200000, desc: 'Hỗn nguyên châu, chiêu pháp như có thần minh gia trì.' },
  g_tien4: { name: 'Tạo Hóa Châu', type: 'gem', atk: 340, hp: 900, crit: .1, critdmg: .5, req: 165, price: 3000000, desc: 'Tạo Hóa châu, đỉnh cao linh châu tam giới.' },
  hp3: { name: 'Hồi Thiên Đan', type: 'use', heal: .85, req: 40, price: 8000, desc: 'Hồi 85% sinh lực. Đan của tiên giới, cứu mạng trong gang tấc.' },
  mp3: { name: 'Tụ Thiên Đan', type: 'use', mana: .85, req: 40, price: 8000, desc: 'Hồi 85% linh lực. Linh khí dồi dào như nước lũ.' },
  break_dan: { name: 'Độ Kiếp Đan', type: 'use', bt: 1, req: 30, price: 25000, desc: 'Dùng để nhận 1 viên Độ Kiếp Đan dự trữ. Khi ĐỘT PHÁ sẽ tự dùng 1 viên, tỉ lệ thành công +20%.' },
  exp2: { name: 'Thiên Tu Đan', type: 'use', exp: .5, req: 50, price: 30000, desc: 'Nhận nửa thanh tu vi cấp hiện tại. Không dùng được khi đang ở đỉnh cảnh giới.' },
  mat_vocuc: { name: 'Hỗn Nguyên Tinh', type: 'mat', req: 90, price: 0, sell: 50000, desc: 'Tinh hoa hỗn nguyên rơi từ tinh anh tầng cao và đầu lĩnh hồi sinh. Luyện khí, giao dịch giá trị lớn.' },

};
const ENHANCE_MAX = 15;
const enhCost = n => ({ coin: Math.round(35 * Math.pow(n + 1, 1.8) * (1 + n * n * .07)), ore: 1 + Math.floor((n + 1) / 2) + (n >= 10 ? 2 : 0) });

const SHOP_POTION = ['hp', 'mp', 'hp2', 'hp3', 'mp3', 'break_dan', 'exp2', 'a_cloth', 'a_wood', 'a_ice', 'a_rock', 'a_bingh', 'g_green', 'g_yellow', 'g_purple', 'g_thunder', 'beast_orb'];
const SHOP_SMITH = ['w_iron', 'w_lance', 'w_big', 'w_frost2', 'w_sam1', 'w_sam2', 'w_mon1', 'w_mon2', 'a_earth', 'a_sam', 'a_mon', 'ore', 'w_bow1', 'w_dao1', 'w_tien1', 'w_tien2', 'w_tien3', 'w_tien4', 'w_tien5', 'w_tien6', 'w_tien7', 'w_tien8', 'w_sam3', 'w_sam4', 'w_sor3', 'w_sor4', 'w_mon3', 'w_mon4', 'w_hun1', 'w_hun2', 'w_nin1', 'w_nin2', 'a_tien1', 'a_tien2', 'a_tien3', 'a_tien4', 'a_tien5', 'a_hun', 'a_nin', 'g_tien1', 'g_tien2', 'g_tien3', 'g_tien4'];
const SHOP_SILK = ['o_bamboo', 'o_crane'];
const SHOP_TRADE = ['w_axe', 'w_blood', 'w_flame2', 'w_sor1', 'w_sor2', 'hp', 'hp2', 'mp', 'ore', 'g_red', 'g_skill', 'a_fire', 'a_sor'];
const SHOP_REQ = { a_ice: 'spirit', a_rock: 'samurai', g_yellow: 'spirit', g_purple: 'samurai', hp2: 'lord', w_lance: 'ret1', w_big: 'icesam', w_axe: 'spirit', g_red: 'flame', a_fire: 'ret3', w_frost2: 'tengu', a_bingh: 'tengu', a_earth: 'samurai', w_blood: 'flame', g_skill: 'flame', a_robe: 'cyclop', w_mystic: 'cyclop', g_thunder: 'tengu', w_sam2: 'cyclop', w_mon2: 'cyclop' };   // mốc cốt truyện để mở bán
const CROPS = {   // cây trồng: days = số ngày phải có nước mới chín; yield = [ít nhất, nhiều nhất] nông sản khi thu hoạch
  wheat: { name: 'Lúa mì', days: 2, seed: 12, price: 30, yield: [2, 3] },
  carrot: { name: 'Cà rốt', days: 2, seed: 16, price: 40, yield: [2, 3] },
  cabbage: { name: 'Bắp cải', days: 3, seed: 22, price: 56, yield: [2, 3] },
  chili: { name: 'Ớt đỏ', days: 3, seed: 28, price: 70, yield: [2, 4] },
  pumpkin: { name: 'Bí đỏ', days: 4, seed: 38, price: 100, yield: [1, 2] },
  melon: { name: 'Dưa hấu', days: 4, seed: 46, price: 118, yield: [1, 2] },
};
const SHOP_FARM = ['seed_wheat', 'seed_carrot', 'seed_cabbage', 'seed_chili', 'seed_pumpkin', 'seed_melon', 'sapling_peach', 'sapling_apple', 'sprinkler'];
// ----- Mở rộng nông trại: cấp ruộng, nhà kính, cây ăn quả -----
const PLOT_CAPS = [44, 64, 80, 96], PLOT_COST = [800, 2000, 4500];
const TREES = { peach: { name: 'Đào', fruit: 'peach' }, apple: { name: 'Táo', fruit: 'apple' } };
// ----- Linh thú: lên cấp, tiến hóa theo loài, kỹ năng theo hệ -----
const BEAST_SKILL_LVL = 10, BEAST_MAX_LVL = 150;
const beastNeed = l => Math.round(26 + 20 * Math.pow(l, 1.35));
const BEAST_EVO = { Slime2: { to: 'Slime3', lvl: 20 }, Bamboo: { to: 'BambooYellow', lvl: 20 }, Racoon: { to: 'GoldRacoon', lvl: 20 }, Mushroom: { to: 'Mushroom2', lvl: 20 }, Snake: { to: 'Snake3', lvl: 20 }, Larva: { to: 'Larva2', lvl: 20 }, Spirit: { to: 'Spirit2', lvl: 22 }, SkullBlue: { to: 'Skeleton', lvl: 22 }, Axolot: { to: 'AxolotBlue', lvl: 20 }, Mole: { to: 'Mole2', lvl: 20 }, MouseBlack: { to: 'Mole', lvl: 15 }, KappaGreen: { to: 'KappaRed', lvl: 22 }, GreenOctopus: { to: 'RedOctopus', lvl: 22 }, Lizard: { to: 'Lizard2', lvl: 20 }, SpiderYellow: { to: 'SpiderRed', lvl: 22 }, BlueBat: { to: 'YellowsBat', lvl: 20 }, Dragon: { to: 'DragonYellow', lvl: 25 }, Cyclope: { to: 'Cyclope2', lvl: 25 }, LanternGreen: { to: 'LanternRed', lvl: 22 } };
const BEAST_SKILLS = {
  fire: { el: 'fire', name: 'Hỏa Cầu Xạ', cd: 5, mul: 2.2, desc: 'Phun cầu lửa truy đuổi kẻ địch, gây bỏng' },
  ice: { el: 'ice', name: 'Băng Thứ Liên Châu', cd: 5, mul: 1.8, desc: 'Bắn liên châu băng thứ, làm chậm kẻ địch' },
  water: { el: 'water', name: 'Thủy Tiễn', cd: 4.5, mul: 1.9, desc: 'Bắn thủy tiễn truy đuổi' },
  wood: { el: 'wood', name: 'Mộc Đâm Quét', cd: 6, mul: 2.0, desc: 'Mộc đâm mọc nổ quanh kẻ địch' },
  thunder: { el: 'thunder', name: 'Lôi Quang Thiểm', cd: 6, mul: 2.4, desc: 'Giáng lôi vào kẻ địch, lan sang địch kề bên' },
  dark: { el: 'dark', name: 'Hắc Diệm Phệ', cd: 5, mul: 2.1, desc: 'Phun hắc diễm, hút chút sinh lực cho chủ nhân' },
  heal: { el: 'heal', name: 'Hồi Xuân Linh Quang', cd: 16, mul: 0, desc: 'Hồi sinh lực cho chủ nhân khi chủ nhân bị thương' },
  none: { el: 'none', name: 'Linh Thú Xung Kích', cd: 4, mul: 2.1, desc: 'Bổ nhào cắn xé kẻ địch thật mạnh' },
};
const BEAST_EL = { Butterfly: 'heal', Flam: 'fire', Axolot: 'fire', Snake: 'fire', SpiderRed: 'fire', DragonYellow: 'fire', Slime3: 'ice', SkullBlue: 'ice', AxolotBlue: 'ice', Spirit: 'ice', BlueBat: 'ice', KappaGreen: 'water', Fish: 'water', Bamboo: 'wood', BambooYellow: 'wood', Mushroom: 'wood', Mushroom2: 'wood', Racoon: 'thunder', GoldRacoon: 'thunder', Eye2: 'thunder', Owl: 'thunder', YellowsBat: 'dark', HeartGreen: 'dark', Cyclope: 'dark', Cyclope2: 'dark', Dragon: 'dark' };
const beastElemOf = kind => BEAST_EL[kind] || (MOBS[kind] || {}).el || 'none';
const beastSkillOf = kind => BEAST_SKILLS[beastElemOf(kind)];
const WX_LABEL = { sunny: 'Nắng đẹp', rain: 'Mưa rào', snow: 'Tuyết rơi' };
const RECIPES = [
  { out: 'hp', n: 2, need: { herb: 3 } },
  { out: 'mp', n: 2, need: { herb: 2, core: 1 } },
  { out: 'hp2', n: 1, need: { herb: 4, core: 2 } },
  { out: 'exp', n: 1, need: { herb: 5, core: 6 } },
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
  saobang: { name: 'Sao Băng Thiên Hàng', icon: 's_saobang', lvl: 18, book: true, mp: 38, cd: 13, mul: l => .9 + .18 * l, desc: 'Bí kíp thất truyền: triệu mưa sao băng giáng xuống địch. Mỗi tầng thêm một vệt sao.' },
  bangvu: { name: 'Băng Vũ Cửu Thiên', icon: 's_bangvu', lvl: 16, book: true, mp: 34, cd: 12, mul: l => .8 + .16 * l, desc: 'Bí kíp thất truyền: băng vũ lan nhiều vòng làm chậm, vòng cuối đóng băng yêu quái.' },
  huyetnguyen: { name: 'Huyết Nguyên Phệ', icon: 's_huyet', lvl: 20, book: true, mp: 30, cd: 14, mul: l => .7 + .14 * l, desc: 'Bí kíp thất truyền: hút nguyên khí quanh thân, sát thương hắc ám và hồi sinh lực.' },
  thuylenh: { name: 'Thủy Linh Hộ Thể', icon: 's_thuy', lvl: 18, book: true, mp: 26, cd: 16, mul: l => 1.2 + .18 * l, desc: 'Bí kíp thất truyền: hồi sinh lực, dựng khiên thủy linh và làm chậm địch quanh thân.' },
  mocdan: { name: 'Mộc Đan Thiên La', icon: 's_moc', lvl: 18, book: true, mp: 32, cd: 11, mul: l => .9 + .16 * l, desc: 'Bí kíp thất truyền: dây leo mộc đâm mọc nổ quanh địch, trói chân và gây sát thương.' },
  // ----- REBORN: công pháp Thần Xạ -----
  tienphong: { name: 'Xuyên Phong Tiễn', icon: 's_wave', lvl: 2, mp: 12, cd: 1.6, mul: l => 1.6 + .3 * l, desc: 'Bắn tên xuyên gió xé toạc hàng yêu quái, từ tầng 4 thêm hai mũi phụ.' },
  phonghanh: { name: 'Phong Hành Liên Châu', icon: 's_swords', lvl: 8, mp: 20, cd: 5, mul: l => .8 + .15 * l, desc: 'Liên châu tiễn truy đuổi theo sau gáy địch. Mỗi tầng thêm nhiều mũi tên.' },
  truyhon: { name: 'Truy Hồn Thần Xạ', icon: 's_thunder', lvl: 13, mp: 28, cd: 8, mul: l => 2.1 + .4 * l, desc: 'Điện tiễn giáng lên các mục tiêu gần nhất và làm choáng.' },
  phongbao: { name: 'Phong Bạo Tiễn Trận', icon: 's_kiemtran', lvl: 17, mp: 38, cd: 12, mul: l => .85 + .16 * l, desc: 'Mưa tên bão tố giáng xuống trận địa trước mặt.' },
  thientrung: { name: 'Thiên Trùng Nhất Tiễn', icon: 's_dragon', lvl: 22, mp: 46, cd: 15, mul: l => 2.6 + .45 * l, desc: 'Một tiễn xuyên trời, xuyên qua cả đám địch, uy lực kinh người.' },
  tinhxuyen: { name: 'Tinh Xuyên Vạn Tiễn', icon: 's_saobang', lvl: 60, mp: 85, cd: 18, mul: l => 1.1 + .2 * l, desc: 'Vạn tiễn từ tinh không giáng xuống, truy hồn không sót một ai.' },
  // ----- REBORN: công pháp Ảnh Tu -----
  anhsat: { name: 'Ảnh Sát Thuấn Thân', icon: 's_step', lvl: 2, mp: 12, cd: 3.5, mul: l => 1.9 + .35 * l, desc: 'Thuấn thân xuyên qua địch như bóng ma, chém mọi kẻ trên đường đi. Bất tử khi lướt.' },
  phihoan_block: { name: 'Phi Hoàn Truy Mệnh', icon: 's_swords', lvl: 9, mp: 22, cd: 7, mul: l => .8 + .15 * l, desc: 'Phi hoàn sắc bén tự truy đuổi, mỗi tầng thêm nhiều vòng xoáy.' },
  docvu: { name: 'U Độc Vụ Trận', icon: 's_fire', lvl: 14, mp: 30, cd: 10, mul: l => 1.7 + .3 * l, desc: 'Độc vụ u ám nở quanh thân, thiêu đốt và đẩy lùi yêu quái.' },
  vuongam: { name: 'Vô Ảnh Kiếm Vũ', icon: 's_kiemvu', lvl: 18, mp: 36, cd: 11, mul: l => .75 + .14 * l, desc: 'Kiếm vũ vô ảnh bắn ra bốn phía, tầng 3 thêm một đợt thứ hai.' },
  thienanh: { name: 'Thiên Ảnh Phân Thân', icon: 's_dragon', lvl: 22, mp: 48, cd: 16, mul: l => .9 + .16 * l, desc: 'Phân thân hắc ảnh xé gió truy kích, xuyên qua cả đám địch.' },
  anhvuc: { name: 'Vô Cực Ảnh Vực', icon: 's_saobang', lvl: 60, mp: 88, cd: 19, mul: l => 1.2 + .22 * l, desc: 'Ảnh vực giáng xuống đầu địch như mưa kiếm từ hư vô.' },
  // ----- REBORN: tuyệt chiêu cảnh giới cao cho 3 lớp cũ -----
  thienkiem: { name: 'Thiên Kiếm Vực', icon: 's_swords', lvl: 45, mp: 70, cd: 17, mul: l => 1.0 + .18 * l, desc: 'Kiếm vực của Chân Tiên: phi kiếm vô tận tự tìm địch, uy lực gấp rưỡi Vạn Kiếm Quy Tông.' },
  longngoan: { name: 'Long Ngạo Cửu Thiên', icon: 's_dragon', lvl: 95, mp: 120, cd: 22, mul: l => 1.2 + .2 * l, desc: 'Thiên Long ngạo nghễ quét chín tầng trời, xuyên qua vạn địch.' },
  kiemphat: { name: 'Kiếm Phá Hư Vô', icon: 's_kiemtran', lvl: 150, mp: 165, cd: 26, mul: l => 1.5 + .25 * l, desc: 'Kiếm ý phá hư vô giáng như mưa sao băng xuống trận địa.' },
  hoalien: { name: 'Hồ Liên Nghiệp Hỏa', icon: 's_fire', lvl: 45, mp: 72, cd: 17, mul: l => 2.4 + .4 * l, desc: 'Hồ liên nghiệp hỏa nở rộ thiêu đốt cả một vùng, dư âm bỏng cháy dữ dội.' },
  bachvi: { name: 'Bạch Vĩ Thiên Lôi', icon: 's_thunder', lvl: 95, mp: 118, cd: 21, mul: l => 2.8 + .45 * l, desc: 'Chín đuôi hóa thiên lôi, giáng xuống mọi mục tiêu gần nhất.' },
  nguyetam: { name: 'Nguyệt Âm Phệ Hồn', icon: 's_miam', lvl: 150, mp: 160, cd: 25, mul: l => 2.2 + .35 * l, desc: 'Nguyệt âm chấn động thần hồn, sóng âm ăn mòn đến tận cùng.' },
  kimcangpha: { name: 'Kim Cang Phá Thiên', icon: 's_chandia', lvl: 45, mp: 66, cd: 16, mul: l => 1.8 + .3 * l, desc: 'Một quyền phá thiên chấn địa, dư chấn lan khắp mặt đất.' },
  batkidai: { name: 'Bất Kỷ Đại Địa', icon: 's_kimthan', lvl: 95, mp: 112, cd: 20, mul: l => 2.2 + .35 * l, desc: 'Kim thân bất kỷ, khiên hộ thể nổ tung như núi lửa phun trào.' },
  thienthe: { name: 'Thiên Thể Bất Diệt', icon: 's_batdiet', lvl: 150, mp: 152, cd: 24, mul: l => 2.6 + .4 * l, desc: 'Thiên thể bất diệt hồi phục sinh lực và dựng khiên kim thân vĩnh cửu.' },
};
// Hệ công pháp riêng từng nhân vật: 6 chiêu chủ động + 3 nội công bị động
const HERO_KIT = {
  SamuraiBlue: ['wave', 'step', 'kiemvu', 'swords', 'kiemtran', 'dragon', 'blade', 'swift', 'linh', 'saobang', 'bangvu', 'huyetnguyen', 'thuylenh', 'mocdan', 'thienkiem', 'longngoan', 'kiemphat'],
  SorcererBlack: ['fire', 'hohon', 'guard', 'ice', 'thunder', 'miam', 'yeu', 'mi', 'huyen', 'saobang', 'bangvu', 'huyetnguyen', 'thuylenh', 'mocdan', 'hoalien', 'bachvi', 'nguyetam'],
  Monk2: ['quyen', 'theanh', 'chandia', 'kimthan', 'cuongquyen', 'batdiet', 'body', 'kim', 'cuong', 'saobang', 'bangvu', 'huyetnguyen', 'thuylenh', 'mocdan', 'kimcangpha', 'batkidai', 'thienthe'],
  Hunter: ['tienphong', 'phonghanh', 'truyhon', 'phongbao', 'thientrung', 'swift', 'linh', 'cuong', 'saobang', 'bangvu', 'huyetnguyen', 'thuylenh', 'mocdan', 'tinhxuyen'],
  NinjaDark: ['anhsat', 'phihoan_block', 'docvu', 'vuongam', 'thienanh', 'yeu', 'mi', 'cuong', 'saobang', 'bangvu', 'huyetnguyen', 'thuylenh', 'mocdan', 'anhvuc'],
};
const SKILL_MAX = 10, SLOTS = 8, ULT_LVL = 5;
// Điểm tiềm năng: +3 mỗi cấp, +5 khi đột phá cảnh giới (kèm +1 điểm ngộ đạo). Mỗi chỉ số tối đa 40 điểm.
const POT_PER_LEVEL = 3, POT_REALM_BONUS = 5, POT_MAX = 140;
const realmIdx = l => REALMS.filter(r => l >= r[0]).length - 1;
const POT_STATS = [
  { k: 'luc', name: 'Lực', desc: '+2 công lực' },
  { k: 'the', name: 'Thể', desc: '+16 sinh lực, +0,5 phòng thủ' },
  { k: 'than', name: 'Thân', desc: '+1 tốc độ, +0,2% chí mạng' },
  { k: 'linh', name: 'Linh', desc: '+10 linh lực, +1% sát thương chiêu' },
  { k: 'van', name: 'Vận', desc: '+0,2% chí mạng, +0,4% tu vi' },
];
const ULTS = {
  SamuraiBlue: { name: 'Thanh Long Phá Thiên', desc: 'Rồng xanh quét ba lượt, chém mọi kẻ địch trong tầm mắt.' },
  SorcererBlack: { name: 'Huyền Mị Nghiệp Hoả', desc: 'Hồ ly hoả liên khổng lồ thiêu đốt liên tục quanh thân.' },
  Monk2: { name: 'Kim Cang Phá Địa', desc: 'Một quyền phá địa chấn nứt mặt đất, làm choáng kẻ địch và hồi sinh lực.' },
  Hunter: { name: 'Thần Xạ Diệt Tinh', desc: 'Ba loạt vạn tiễn như sao băng truy hồn, quét sạch địch trong tầm mắt.' },
  NinjaDark: { name: 'Thiên Ảnh Phân Thân', desc: 'Vạn ảnh phân thân chém xuyên qua mọi kẻ địch, vô tung vô ảnh.' },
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
  Slime: { name: 'Thủy Yêu', ai: 'hop', hp: .85, atk: .85, spd: 60 },
  Beast: { name: 'Hắc Văn Thú', ai: 'melee', hp: 1.5, atk: 1.25, spd: 50 },
  Mollusc2: { name: 'Nguyệt Giáp Loa', ai: 'melee', hp: 1.3, atk: 1.2, spd: 36, shell: true },
  Samurai: { name: 'Ảnh Kiếm Vệ', ai: 'melee', hp: 1.4, atk: 1.3, spd: 62, char: true },
};
const mobStat = (t, l) => { const e = Math.max(0, l - 55); return { hp: Math.round((22 + 12 * l + 1.15 * l * l) * MOBS[t].hp), atk: (7 + 4.6 * l + (l > 55 ? .11 * Math.pow(e, 2.1) : 0)) * MOBS[t].atk, exp: Math.round(6 + 4 * l + .35 * Math.pow(l, 1.7)), coin: Math.round((2 + l) * (1 + l / 18)) }; };
// Tinh anh mang một dị năng ngẫu nhiên
const AFFIX = { swift: ['Thần Tốc', '#7fe0ff'], stone: ['Kim Thân', '#ffd36a'], flame: ['Liệt Diễm', '#ff7a3a'], frost: ['Hàn Sương', '#8fd8ff'], twin: ['Phân Ảnh', '#d79aff'], blood: ['Huyết Cuồng', '#ff5a7a'], venom: ['Độc Vụ', '#8aff5a'], giant: ['Khổng Thể', '#ffb36a'], thorn: ['Phản Chấn', '#ffe08a'], regen: ['Hồi Sinh', '#8affc8'] };
const SETS = { star: { atk: 1.1, hp: 1.08, mp: 1.1 }, frost: { atk: 1.03 }, blood: { atk: 1.05, leech: .04 }, thienkhung: { atk: 1.06, hp: 1.05 }, chuthan: { atk: 1.08, leech: .03 }, honnguyen: { atk: 1.1, hp: 1.06, skillp: .15 }, vocuc: { atk: 1.15, hp: 1.12, mp: 1.12, critdmg: .3 } };
const HERO_WEAPONS = { SamuraiBlue: ['w_sam1', 'w_sam2', 'w_sam3', 'w_sam4'], SorcererBlack: ['w_sor1', 'w_sor2', 'w_sor3', 'w_sor4'], Monk2: ['w_mon1', 'w_mon2', 'w_mon3', 'w_mon4'], Hunter: ['w_hun1', 'w_hun2'], NinjaDark: ['w_nin1', 'w_nin2'] };
// Chuyên tu: từ cấp 20 chọn một hướng phát triển riêng cho nhân vật (đổi hướng tốn linh thạch)
const SPECS = {
  SamuraiBlue: [
    { id: 'kiembao', name: 'Kiếm Bạo', icon: 's_blade', desc: 'Định hướng bạo kích: +45% sát thương chí mạng, +6% tỉ lệ chí mạng.', critdmg: .45, crit: .06 },
    { id: 'kiemtoc', name: 'Kiếm Tốc', icon: 's_swift', desc: 'Định hướng tốc độ: +10% tốc độ, hồi chiêu mọi công pháp -15%.', spd: .1, cdred: .15 },
    { id: 'kiemvuong', name: 'Kiếm Vương', icon: 's_swords', desc: 'Định hướng uy lực: +12% công lực, +15% sát thương chiêu.', atkp: .12, skillp: .15 },
  ],
  SorcererBlack: [
    { id: 'huyetam', name: 'Huyết Âm', icon: 's_huyen', desc: 'Định hướng pháp thuật: +30% sát thương chiêu, đánh trúng hồi 3% sinh lực.', skillp: .3, leech: .03 },
    { id: 'hoaly', name: 'Hóa Ly', icon: 's_mi', desc: 'Định hướng linh hoạt: +12% tốc độ, +8% tỉ lệ chí mạng.', spd: .12, crit: .08 },
    { id: 'yeemanh', name: 'Yêu Mệnh', icon: 's_cuong', desc: 'Định hướng cuồng bạo: +10% công lực, hồi chiêu -12%.', atkp: .1, cdred: .12 },
  ],
  Monk2: [
    { id: 'kimcang', name: 'Kim Cang', icon: 's_def', desc: 'Định hướng bất hoại: +15% sinh lực, +20% phòng thủ.', hpp: .15, defp: .2 },
    { id: 'theluc', name: 'Thể Lực', icon: 's_body', desc: 'Định hướng cương lực: 25% phòng thủ chuyển thành công lực.', def2atk: .25 },
    { id: 'thtan', name: 'Thể Tấn', icon: 's_step', desc: 'Định hướng thần tốc: +12% tốc độ, hồi chiêu -18%, +8% công lực.', spd: .12, cdred: .18, atkp: .08 },
  ],
  Hunter: [
    { id: 'tinhbao', name: 'Tinh Bạo', icon: 's_blade', desc: 'Định hướng bạo kích: +50% sát thương chí mạng, +7% tỉ lệ chí mạng.', critdmg: .5, crit: .07 },
    { id: 'phongtoc', name: 'Phong Tốc', icon: 's_swift', desc: 'Định hướng thần tốc: +12% tốc độ, hồi chiêu -18%.', spd: .12, cdred: .18 },
    { id: 'thienxuyen', name: 'Thiên Xuyên', icon: 's_swords', desc: 'Định hướng uy lực: +12% công lực, +15% sát thương chiêu.', atkp: .12, skillp: .15 },
  ],
  NinjaDark: [
    { id: 'anhbao', name: 'Ảnh Bạo', icon: 's_blade', desc: 'Định hướng bạo kích: +55% sát thương chí mạng, +8% tỉ lệ chí mạng.', critdmg: .55, crit: .08 },
    { id: 'anhky', name: 'Ảnh Kỷ', icon: 's_swift', desc: 'Định hướng linh hoạt: +14% tốc độ, hồi chiêu -15%, hút máu 2%.', spd: .14, cdred: .15, leech: .02 },
    { id: 'anhvuong', name: 'Ảnh Vương', icon: 's_swords', desc: 'Định hướng tử vong: +13% công lực, +12% sát thương chiêu.', atkp: .13, skillp: .12 },
  ],
};

// moves: chiêu thường, rage: chiêu thêm khi còn dưới nửa máu, fw: rộng khung, s: phóng to, fy: tâm hình so với chân
const BOSSES = {
  bamboo: { name: 'Trúc Yêu Vương', title: 'Chúa tể Trúc Lâm', lvl: 4, hp: 2200, atk: 34, exp: 160, coin: 180, r: 20, fw: 62, s: 1.15, fy: 26, el: 'wood', part: 'leaf', moves: ['slam', 'charge', 'spikes'], rage: 'shoots', drops: { w_lance: 1, ore: 3, seal1: 1 }, intro: 'Kẻ nào dám phá giấc ngủ ngàn năm của bổn vương?' },
  frog: { name: 'Kim Thiềm Lão Tổ', title: 'Kẻ nuốt ngọc Mộng Trạch', lvl: 7, hp: 5900, atk: 48, exp: 300, coin: 280, r: 21, fw: 40, s: 1.7, fy: 20, el: 'water', part: 'leaf', moves: ['leap', 'tongue', 'bubbles'], rage: 'brood', drops: { w_sai: 1, ore: 3, pearl: 1 }, intro: 'Ộp... Ngọc này... ộp... đã nằm trong bụng ta ba trăm năm rồi!' },
  spirit: { name: 'Băng Phách Tà Linh', title: 'Oán hồn Hàn Băng Cốc', lvl: 10, hp: 10800, atk: 66, exp: 520, coin: 420, r: 17, fw: 50, s: 1.35, fy: 20, el: 'ice', part: 'snow', moves: ['fan', 'blink', 'ice'], rage: 'spiral', drops: { w_ice: 1, ore: 4, seal2: 1 }, intro: 'Lạnh... ngươi cũng sẽ lạnh như ta... mãi mãi...' },
  icesam: { name: 'Hàn Băng Kiếm Vệ', title: 'Hộ vệ Huyền Băng Động', lvl: 13, hp: 17800, atk: 82, exp: 820, coin: 600, r: 18, fw: 96, s: 1.15, fy: 19, el: 'ice', part: 'snow', moves: ['cuts', 'rush', 'icewall'], rage: 'frost', drops: { w_lance2: 1, b_azure: 1, ore: 5, token: 1 }, intro: 'Ta canh giữ động này đã ba đời chủ. Muốn qua, hãy bước qua kiếm của ta.' },
  samurai: { name: 'Xích Diệm Võ Tướng', title: 'Đao khách sa đoạ', lvl: 16, hp: 25600, atk: 98, exp: 1200, coin: 800, r: 18, fw: 96, s: 1.15, fy: 19, el: 'fire', part: 'fire', moves: ['cuts', 'rush', 'wall'], rage: 'fire', drops: { w_katana: 1, ore: 6, seal3: 1 }, intro: 'Rút kiếm đi. Sa mạc này chỉ chôn kẻ yếu.' },
  flame: { name: 'Viêm Ngục Ma Thần', title: 'Lõi lửa bất diệt', lvl: 19, hp: 35600, atk: 114, exp: 1700, coin: 1100, r: 24, fw: 50, s: 1.9, fy: 20, el: 'fire', part: 'fire', moves: ['pillars', 'ember', 'burnrush'], rage: 'inferno', drops: { w_hammer: 1, o_flame: 1, ore: 7, fcore: 1 }, intro: 'CHÁY... TẤT CẢ... PHẢI CHÁY...' },
  tengu: { name: 'Thiên Cẩu Ma Tôn', title: 'Kẻ phản bội Cửu Thiên', lvl: 22, hp: 48000, atk: 130, exp: 2400, coin: 1500, r: 18, fw: 82, s: 1.15, fy: 34, el: 'thunder', part: 'fire', moves: ['feather', 'behind', 'storm'], rage: 'orbs', drops: { w_tengu: 1, a_thunder: 1 }, intro: 'Ba Linh Ấn đã tụ. Đa tạ ngươi mang chúng tới tận cửa cho ta!' },
  cyclop: { name: 'U Minh Quỷ Vương', title: 'Chúa tể cõi chết', lvl: 25, hp: 62000, atk: 144, exp: 3200, coin: 2000, r: 24, fw: 50, s: 1.9, fy: 23, el: 'dark', part: 'fire', moves: ['gaze', 'stomp', 'boulders'], rage: 'eyes', drops: { w_wand: 1, o_nether: 1, ore: 8 }, intro: 'Người sống... không có đường về từ U Minh Giới.' },
  dragon: { name: 'Cửu U Ma Long', title: 'Tai ương ngàn năm', lvl: 28, hp: 83700, atk: 156, exp: 5000, coin: 4000, r: 20, el: 'dark', moves: ['sweep', 'breath', 'meteor'], rage: 'nova', drops: { b_dark: 1, exp: 3 }, intro: 'BÁT HOANG... SẼ TRỞ VỀ... HƯ VÔ!' },
  // Trùm của Vạn Yêu Tháp, chỉ số tính theo tầng
  slime: { name: 'Lam Dịch Yêu Vương', title: 'Thủ hộ Vạn Yêu Tháp', lvl: 9, hp: 6200, atk: 60, exp: 400, coin: 300, r: 20, fw: 62, s: 1.5, fy: 36, el: 'water', part: 'snow', moves: ['hops', 'splash', 'splitoff'], rage: 'hops', drops: {}, tower: true },
  racoon: { name: 'Kim Mao Hồ Vương', title: 'Thủ hộ Vạn Yêu Tháp', lvl: 15, hp: 14000, atk: 90, exp: 800, coin: 500, r: 21, fw: 60, s: 1.3, fy: 32, el: 'gold', part: 'maple', moves: ['rake', 'pounce', 'coins'], rage: 'pounce', drops: {}, tower: true },
};
for (const k in BOSSES) BOSSES[k].face = 'boss_' + k;
