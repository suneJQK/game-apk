/* Data game tu tien pixel top-down.
   Nguon thiet ke: docs/tu-tien-pixel/data/*.json (tong hop tu cac repo VN/CN + itch.io).
   File nay la ban dung de nap truc tiep vao game (khong can fetch JSON). */
window.GAME_DATA = (() => {
  const REALMS = [
    { key:'pham',       name:'Phàm',                 han:'凡人',  subNames:['Phàm nhân'], lifespan:100 },
    { key:'luyen_khi',  name:'Luyện Khí',            han:'炼气',  subNames:Array.from({length:9},(_,i)=>`Tầng ${i+1}`), lifespan:120 },
    { key:'truc_co',    name:'Trúc Cơ',              han:'筑基',  subNames:['Sơ kỳ','Trung kỳ','Hậu kỳ','Đỉnh phong'], lifespan:300 },
    { key:'kim_dan',    name:'Kim Đan',              han:'结丹',  subNames:['Sơ kỳ','Trung kỳ','Hậu kỳ','Đỉnh phong'], lifespan:500 },
    { key:'nguyen_anh', name:'Nguyên Anh',           han:'元婴',  subNames:['Sơ kỳ','Trung kỳ','Hậu kỳ','Đỉnh phong'], lifespan:1500 },
    { key:'hoa_than',   name:'Hóa Thần',             han:'化神',  subNames:['Sơ kỳ','Trung kỳ','Hậu kỳ','Đỉnh phong'], lifespan:3000 },
    { key:'luyen_hu',   name:'Luyện Hư',             han:'炼虚',  subNames:['Sơ kỳ','Trung kỳ','Hậu kỳ','Đỉnh phong'], lifespan:8000 },
    { key:'hop_the',    name:'Hợp Thể',              han:'合体',  subNames:['Sơ kỳ','Trung kỳ','Hậu kỳ','Đỉnh phong'], lifespan:20000 },
    { key:'dai_thua',   name:'Đại Thừa',             han:'大乘',  subNames:['Sơ kỳ','Trung kỳ','Hậu kỳ','Đỉnh phong'], lifespan:40000 },
    { key:'do_kiep',    name:'Độ Kiếp',              han:'渡劫',  subNames:['Sơ kỳ','Trung kỳ','Hậu kỳ','Đỉnh phong'], lifespan:100000 },
    { key:'phi_thang',  name:'Phi Thăng · Chân Tiên',han:'飞升',  subNames:['Chân Tiên'], lifespan:999999 },
  ];
  // base rate tu realm i -> i+1 (chi so lon), tham khao cac ban CN
  const BREAK_BASE = [0,0,0.70,0.62,0.55,0.48,0.42,0.37,0.33,0.30];

  const ROOTS = [
    { key:'gia5',   name:'Giả Linh Căn · Ngũ Hành', el:'Kim·Mộc·Thủy·Hỏa·Thổ', speed:0.8,  weight:26, desc:'Chậm, bị coi là phế căn — nhưng hậu kỳ hấp mọi hệ.' },
    { key:'gia4',   name:'Giả Linh Căn · Tứ Hệ',    el:'Kim·Thủy·Hỏa·Thổ',    speed:0.95, weight:20, desc:'Tốc độ dưới trung bình, cần nhiều tài nguyên.' },
    { key:'chan3',  name:'Chân Linh Căn · Tam Hệ',  el:'Mộc·Thủy·Thổ',        speed:1.25, weight:22, desc:'Ổn định, chuẩn tu sĩ tông môn.' },
    { key:'chan2',  name:'Chân Linh Căn · Song Hệ', el:'Kim·Hỏa',             speed:1.55, weight:16, desc:'Tốc tu nhanh, toàn diện.' },
    { key:'thien',  name:'Thiên Linh Căn · Đơn Hệ', el:'Hỏa',                 speed:2.4,  weight:6,  desc:'Thuần 1 hệ, không nút thắt tới Kim Đan.' },
    { key:'bien_di',name:'Biến Dị Linh Căn · Lôi',  el:'Lôi',                 speed:2.2,  weight:5,  desc:'Đá trắc căn thường không đo được! Thiên tài ẩn.' },
    { key:'hon_don',name:'Hỗn Độn Căn',             el:'Toàn hệ',             speed:3.0,  weight:1,  desc:'Tu hệ nào các hệ còn lại tăng theo. Thiên kiếp đánh nặng hơn hẳn.' },
    { key:'cuoi',   name:'Cửu Dương Thể',           el:'Hỏa·Dương',           speed:1.8,  weight:4,  desc:'Thể chất hiếm: tấn Hỏa +20%, kháng hàn.' },
  ];
  const PATHS = {
    kiem:{ name:'Kiếm Tu', el:'Kim', color:'#ffd75e', perk:'+15% công kích, +10% chí mạng', desc:'Phi kiếm đuổi mục tiêu, kiếm khí 360°, cơ động nhất.' },
    the: { name:'Thể Tu',  el:'Thổ', color:'#c98a4b', perk:'+30% HP/phòng thủ, phản chấn', desc:'Cận chiến trâu bò, chấn địa, bất động như sơn.' },
    dan: { name:'Đan Tu',  el:'Mộc', color:'#7ee08a', perk:'Hồi phục mạnh, độc theo thời gian', desc:'Hồi Xuân, độc vụ, triệu mộc linh.' },
    phu: { name:'Phù Tu',  el:'Thủy/Lôi', color:'#7ec8ff', perk:'Tầm xa, khống chế, lôi kiếp', desc:'Phù bay đuổi địch, đóng băng, lôi oanh đỉnh.' },
  };
  // type: basic | C (chu dong) | B (bi dong) | T (tuyet ky)
  // realm: chi so realm toi thieu. mult: he so sat thuong x Cong.
  const SKILLS = [
    { id:'combo3', name:'Liên Hoàn Kiếm Khí', path:'all', type:'basic', realm:0, cost:0, cd:0, mult:1.0, desc:'Combo 3 nhịp, nhịp 3 phóng kiếm khí/đạn hệ.', color:'#fff2b0' },
    { id:'luot_ne', name:'Lướt Né', path:'all', type:'basic', realm:0, cost:12, cd:2.0, mult:0, desc:'Lướt theo hướng cần, vô địch ngắn (i-frame).', color:'#bfe9ff' },
    { id:'ngu_kiem_quyet', name:'Ngự Kiếm Quyết', path:'kiem', type:'C', realm:1, cost:18, cd:2.5, mult:1.55, desc:'Phi kiếm tự ghim quái gần nhất, vận công tự chỉnh hướng, xuyên 1 mục tiêu.', color:'#ffd75e' },
    { id:'phong_loi_kiem', name:'Phong Lôi Kiếm Quyết', path:'kiem', type:'C', realm:2, cost:26, cd:6, mult:1.9, desc:'3 tia kiếm khí hình quạt + sét nhỏ có tỉ lệ choáng 0.5s.', color:'#aee7ff' },
    { id:'van_kiem', name:'Vạn Kiếm Quy Tông', path:'kiem', type:'C', realm:3, cost:55, cd:16, mult:3.0, desc:'Mưa kiếm AoE tại điểm chỉ định 2 giây.', color:'#ffe98a' },
    { id:'tru_tien', name:'Tru Tiên Nhất Kiếm', path:'kiem', type:'T', realm:4, cost:100, cd:60, mult:6.0, desc:'Tuyệt kỹ: một kiếm quét thẳng đường dài, sát thương dọc đường.', color:'#ffffff' },
    { id:'kiem_tam', name:'Kiếm Tâm Thông Minh', path:'kiem', type:'B', realm:3, cost:0, cd:0, mult:0, desc:'Bị động: +10% chí mạng, +30% sát thương chí mạng.', color:'#ffd75e' },
    { id:'kiem_y_ho', name:'Kiếm Ý Hộ Thể', path:'kiem', type:'B', realm:2, cost:0, cd:0, mult:0, desc:'Bị động: bị đánh có 20% phóng kiếm khí phản đòn.', color:'#ffe98a' },

    { id:'kim_cuong_quyen', name:'Kim Cương Pháo Quyền', path:'the', type:'C', realm:1, cost:16, cd:4, mult:1.7, desc:'Đấm cận chiến, đẩy lùi mạnh.', color:'#ffb066' },
    { id:'chan_dia', name:'Chấn Địa Quyền', path:'the', type:'C', realm:2, cost:28, cd:8, mult:2.1, desc:'AoE vòng quanh bản thân, làm chậm kẻ địch.', color:'#c98a4b' },
    { id:'bat_dong', name:'Bất Động Như Sơn', path:'the', type:'C', realm:3, cost:45, cd:18, mult:1.2, desc:'Đứng yên 3s: -60% sát thương nhận, phản chấn 50%.', color:'#e8c07a' },
    { id:'thien_bang', name:'Thiên Băng Địa Liệt', path:'the', type:'T', realm:4, cost:100, cd:60, mult:5.5, desc:'Tuyệt kỹ: nện đất AoE lớn + đá rơi.', color:'#ffcf99' },
    { id:'ho_the', name:'Hộ Thể Cương Khí', path:'the', type:'B', realm:2, cost:0, cd:0, mult:0, desc:'Bị động: khiên mỏng luôn có, hồi khi ngừng đánh 5s.', color:'#e8c07a' },
    { id:'tho_giap', name:'Thổ Giáp Thuật', path:'the', type:'B', realm:3, cost:0, cd:0, mult:0, desc:'Bị động: +15% phòng thủ, miễn bị đẩy lùi.', color:'#c98a4b' },

    { id:'hoi_xuan', name:'Hồi Xuân Thuật', path:'dan', type:'C', realm:1, cost:20, cd:10, mult:0, desc:'Hồi 30% HP. Auto-cast khi HP người chơi < 40% nếu bật Auto.', color:'#7ee08a' },
    { id:'quan_doc', name:'Quấn Độc Vụ', path:'dan', type:'C', realm:2, cost:32, cd:12, mult:1.4, desc:'Vùng độc 4s gây DPS theo thời gian.', color:'#a6ff7e' },
    { id:'moc_linh', name:'Mộc Linh Triệu Hồi', path:'dan', type:'C', realm:2, cost:50, cd:40, mult:0, desc:'Triệu hồi mộc linh đánh cùng 30s.', color:'#7ee08a' },
    { id:'van_moc', name:'Vạn Mộc Triều Sinh', path:'dan', type:'T', realm:3, cost:100, cd:60, mult:4.5, desc:'Tuyệt kỹ: rừng cây mọc lên chói/phá giáp địch trong vùng.', color:'#b8ff9e' },
    { id:'thanh_tam', name:'Thanh Tâm Quyết', path:'dan', type:'B', realm:2, cost:0, cd:0, mult:0, desc:'Bị động: Tâm Ma tăng chậm 50%, đả tọa nhanh hơn 15%.', color:'#7ee08a' },

    { id:'loi_phu', name:'Lôi Phù Quyết', path:'phu', type:'C', realm:2, cost:24, cd:5, mult:1.8, desc:'Gọi lôi đánh mục tiêu từ xa.', color:'#7ec8ff' },
    { id:'bang_phong', name:'Băng Phong Vạn Lý', path:'phu', type:'C', realm:3, cost:50, cd:14, mult:2.6, desc:'AoE băng vùng lớn, làm chậm 50% trong 3s.', color:'#bfe9ff' },
    { id:'van_phu', name:'Vạn Phù Quy Nhất', path:'phu', type:'C', realm:3, cost:55, cd:16, mult:3.2, desc:'Hàng chục lá phù bay quanh rồi bắn đuổi mục tiêu.', color:'#ffd7f2' },
    { id:'thien_loi', name:'Thiên Lôi Chính Pháp', path:'phu', type:'T', realm:4, cost:100, cd:60, mult:6.0, desc:'Tuyệt kỹ: 9 tia lôi giáng liên tiếp trong vùng.', color:'#cfe8ff' },
    { id:'han_tam', name:'Hàn Tâm Quyết', path:'phu', type:'B', realm:2, cost:0, cd:0, mult:0, desc:'Bị động: đòn đánh 15% đóng băng ngắn.', color:'#bfe9ff' },
  ];

  const GONGFA = [
    { key:'thanh_phong', name:'Thanh Phong Kiếm Quyết', grade:'Hoàng', realmReq:1, bonus:{atk:0.08}, desc:'Công pháp nhập môn Vân Hạc truyền.' },
    { key:'huyen_o', name:'Huyền Âm Hàn Quyết', grade:'Huyền', realmReq:2, bonus:{mp:0.20, speed:0.10}, desc:'Tâm pháp hệ Thủy của Băng Phong Cốc.' },
    { key:'liet_hoa', name:'Liệt Hỏa Phần Thiên Kinh', grade:'Địa', realmReq:3, bonus:{atk:0.18, crit:0.08}, desc:'Hỏa kinh ma đạo, nóng như lửa.' },
    { key:'thai_hu', name:'Thái Hư Kiếm Điển', grade:'Thiên', realmReq:4, bonus:{atk:0.28, crit:0.12, pierce:0.12}, desc:'Kiếm điển thượng cổ, rơi từ Tâm Ma.' },
  ];

  const BEASTS = [
    { key:'tieu_hoa', name:'Tiểu Hỏa', kind:'Hồ ly lửa', role:'Tấn công + Hồi chủ', el:'Hỏa', color:'#ff9a4d', catchFrom:'Boss Huyết Nha', skills:['Hỏa Đạn','Hỏa Hồ Trảo','Hồi Xuân'], desc:'Linh thú bị Ma Vân bắt đi ở mở đầu. Cứu được ở bí cảnh Huyết Nha.' },
    { key:'thanh_vu', name:'Thanh Vũ Linh Hồ', kind:'Linh hồ', role:'Tấn công', el:'Mộc', color:'#8fe3a0', catchFrom:'Trúc Hải tinh anh', skills:['Độc Vụ','Vũ Đao'], desc:'Bóng xanh trong trúc hải mê lâm.' },
    { key:'tuyet_quy', name:'Tuyết Bối Tiểu Quy', kind:'Rùa băng', role:'Khiên hộ', el:'Thổ', color:'#bfe9ff', catchFrom:'Băng Phong Cốc', skills:['Khiên Rùa','Hàn Giáp'], desc:'+Phòng thủ cho chủ nhân.' },
    { key:'xich_tuoc', name:'Xích Hỏa Tước', kind:'Chim lửa', role:'Cưỡi bay', el:'Hỏa', color:'#ff6b4a', catchFrom:'Địa Hỏa Liệt Cốc', skills:['Hỏa Vũ'], desc:'Bay qua dung nham, tăng tốc di chuyển.' },
    { key:'ngu_loi_hau', name:'Ngự Lôi Hầu', kind:'Hầu lôi', role:'Tấn công', el:'Lôi', color:'#ffe066', catchFrom:'Ma Đàn Cổ Điện', skills:['Lôi Kích Liên Hoàn'], desc:'Lôi kích liên hoàn khi chủ Nguyên Anh.' },
    { key:'dao_quang', name:'Dao Quang Lộc', kind:'Lộc linh', role:'Cưỡi đất', el:'Mộc', color:'#d7ffb0', catchFrom:'Thanh Vân Trấn', skills:['Tăng tốc tu luyện'], desc:'Chạy nhanh, linh khí quanh mình.' },
  ];

  const ITEMS = {
    hoi_nguyen:{ name:'Hồi Nguyên Đan', desc:'Hồi 60% HP. Phím Q.', price:30, color:'#ff8fa3' },
    tu_khi:{ name:'Tụ Khí Đan', desc:'+Tu vi tức thì.', price:80, color:'#8fe3a0' },
    pha_canh:{ name:'Phá Cảnh Đan', desc:'Đột phá lần tới +20% thành công.', price:300, color:'#ffd75e' },
    thanh_tam:{ name:'Thanh Tâm Đan', desc:'Giảm 25 Tâm Ma.', price:120, color:'#7ec8ff' },
    linh_thao:{ name:'Thanh Tâm Thảo', desc:'Nguyên liệu luyện đan / quest.', price:15, color:'#7ee08a' },
    bang_nguyen:{ name:'Băng Nguyên Thảo', desc:'Nguyên liệu Trúc Cơ Đan (quest).', price:60, color:'#bfe9ff' },
    yeu_dan:{ name:'Yêu Đan', desc:'Luyện hóa khi đả tọa cho tu vi lớn.', price:50, color:'#ff9a4d' },
    ma_hach:{ name:'Ma Hạch', desc:'Nguyên liệu đột phá Kim Đan.', price:200, color:'#c792ff' },
  };

  const ZONES = [
    { key:'thanh_truc', name:'Thanh Trúc Thôn', x:0, y:1100, w:800, h:700, ground:'#3f7a3a', ground2:'#35682f', decor:'house', safe:true, desc:'Trụ sở Vân Hạc, bồ đoàn đả tọa, Vạn Bảo Các.' },
    { key:'truc_hai', name:'Trúc Hải Mê Lâm', x:800, y:900, w:800, h:900, ground:'#2f6b4f', ground2:'#285c43', decor:'bamboo', desc:'Heo rừng, trúc linh, Bí cảnh Huyết Nha ở phía đông.' },
    { key:'bang_coc', name:'Hàn Băng Tuyết Cốc', x:0, y:0, w:900, h:900, ground:'#dfeef5', ground2:'#cfe4ee', decor:'snow', desc:'Yêu lang băng, Băng Tâm Yêu Vương.' },
    { key:'hoa_coc', name:'Địa Hỏa Liệt Cốc', x:900, y:0, w:700, h:800, ground:'#5b3a2e', ground2:'#4c2f24', decor:'lava', hazard:'lava', desc:'Dung nham — cần Ngự Kiếm bay qua (Trúc Cơ).' },
    { key:'ma_dien', name:'Ma Đàn Cổ Điện', x:1600, y:800, w:800, h:1000, ground:'#3b2b4d', ground2:'#31233f', decor:'ma', desc:'Đấu trường Hộ Pháp Ma Tướng ở trung tâm điện.' },
    { key:'van_hai', name:'Vân Hải Tiên Đảo', x:1600, y:0, w:800, h:800, ground:'#9fc6d8', ground2:'#8fb4c9', decor:'cloud', desc:'Nơi Nguyên Anh xuất khiếu (chương sau).' },
  ];

  const QUESTS = [
    { id:'q0', chapter:'Mở đầu', title:'Thức tỉnh linh căn', desc:'Chạm bồ đoàn đá ở giữa thôn để đo linh căn.', target:{x:380,y:1380}, reward:{stones:20, text:'Linh thạch ×20'} },
    { id:'q1', chapter:'Mở đầu', title:'Hái Thanh Tâm Thảo', desc:'Nhặt 5 cây Thanh Tâm Thảo phát sáng quanh thôn/trúc hải.', need:{item:'linh_thao', n:5}, target:{x:900,y:1300}, reward:{stones:50, text:'50 linh thạch'} },
    { id:'q2', chapter:'Chương 1 · Luyện Khí', title:'Diệt yêu thú phá hoại', desc:'Đánh bại 6 con yêu thú trong Trúc Hải Mê Lâm (đi về phía đông).', need:{kill:6}, target:{x:1150,y:1250}, reward:{stones:100, pill:'tu_khi', text:'100 LT + Tụ Khí Đan'} },
    { id:'q3', chapter:'Chương 1 · Luyện Khí', title:'Đả tọa lên Luyện Khí tầng 2', desc:'Đứng trên bồ đoàn (giữ nút Tu / phím E) luyện hóa linh khí tới khi đầy rồi đột phá.', need:{realm:1, sub:1}, target:{x:380,y:1380}, reward:{stones:80, text:'80 linh thạch'} },
    { id:'q4', chapter:'Chương 1 · Bí cảnh', title:'Bí cảnh Huyết Nha', desc:'Vào cửa bí cảnh đỏ ở đông Trúc Hải, hạ boss Huyết Nha, cứu Tiểu Hỏa.', need:{boss:'huyet_nha'}, target:{x:1520,y:1150}, reward:{stones:300, beast:'tieu_hoa', text:'Tiểu Hỏa gia nhập!'} },
    { id:'q5', chapter:'Chương 2 · Trúc Cơ', title:'Lên đỉnh Luyện Khí — Trúc Cơ', desc:'Luyện tới Luyện Khí tầng 9, hái Băng Nguyên Thảo ở Tuyết Cốc, dùng Phá Cảnh Đan nếu có rồi đột phá (có lôi kiếp!).', need:{realm:2}, target:{x:450,y:450}, reward:{stones:400, text:'400 linh thạch'} },
    { id:'q6', chapter:'Chương 2 · Trúc Cơ', title:'Hạ Băng Tâm Yêu Vương', desc:'Ở sâu Hàn Băng Tuyết Cốc.', need:{boss:'bang_tam'}, target:{x:450,y:300}, reward:{stones:500, beast:'tuyet_quy', gongfa:'huyen_o', text:'Tuyết Quy + Huyền Âm Hàn Quyết'} },
    { id:'q7', chapter:'Chương 3 · Kim Đan', title:'Kết Đan — qua Địa Hỏa & Ma Đàn', desc:'Đạt Kim Đan, bay qua dung nham tới Ma Đàn Cổ Điện, hạ Hộ Pháp Ma Tướng.', need:{boss:'ho_phap'}, target:{x:2000,y:1300}, reward:{stones:1000, beast:'ngu_loi_hau', text:'Ngự Lôi Hầu gia nhập'} },
    { id:'q8', chapter:'Chương 4 · Nguyên Anh', title:'Đối mặt Tâm Ma tiền thế', desc:'Đột phá Kim Đan Đỉnh → Nguyên Anh: đánh bản sao chính mình (dùng lại build của bạn).', need:{realm:4}, target:{x:2000,y:400}, reward:{gongfa:'thai_hu', text:'Thái Hư Kiếm Điển'} },
  ];

  return { REALMS, BREAK_BASE, ROOTS, PATHS, SKILLS, GONGFA, BEASTS, ITEMS, ZONES, QUESTS, WORLD:{w:2400,h:1800} };
})();
