// ===== Cốt truyện và hội thoại =====
'use strict';
const WHO = id => { for (const m in MAPS) { const n = (MAPS[m].npcs || []).find(q => q.id === id); if (n) return { face: n.char, name: n.name, role: n.role, map: m }; } };
const ME = () => ({ face: G.faceKey(), name: HEROES.find(h => h.id === G.S.hero).name });
const Story = {
  async intro() {
    await UI.say(null, ['Ngàn năm trước, Cửu U Ma Long bị phong ấn bằng ba Linh Ấn, trấn giữ ở ba phương của Bát Hoang.', 'Nay phong ấn rạn nứt. Yêu khí tràn qua Trúc Lâm, tuyết cốc và sa mạc, thôn làng lần lượt lụi tàn.', 'Nhưng Bát Hoang chỉ là cửa ngõ. Sau khi Ma Long tan biến, Cửu Thiên Môn sẽ hé mở — và con đường tu tiên thật sự, dài đến cấp 200, sẽ bắt đầu từ đây.']);
    await UI.say(ME(), 'Thanh Vân Thôn đây rồi. Trưởng thôn Bạch Lão chắc biết chuyện gì đang xảy ra.');
    UI.toast(Input.touch ? 'Kéo nửa trái màn hình để đi, nút kiếm để đánh' : 'WASD để đi, J hoặc chuột trái để đánh, K để lướt, E để tương tác');
  },
  async talk(n) {
    const S = G.S, w = { face: n.char, name: n.name, role: n.role };
    if (n.id === 'elder') return this.elder(w); if (n.id === 'lord') return this.lord(w); if (await this.side(n.id, w)) return;
    if (n.id === 'smith') { const c = await UI.choose(w, G.free() ? 'Bát Hoang yên rồi, nhưng lò rèn của ta chưa tắt lửa ngày nào.' : 'Binh khí tốt cứu mạng người. Cần gì nào?', ['Mua bán', 'Cường hoá', 'Rời đi']); if (c === 0) UI.shop('smith'); if (c === 1) UI.enhance(); return; }
    if (n.id === 'herbal') { const c = await UI.choose(w, 'Khụ khụ... đan dược, bùa chú, linh châu, lão bà đều có.', ['Mua bán', 'Luyện đan', 'Rời đi']); if (c === 0) UI.shop('potion'); if (c === 1) UI.craft(); return; }
    if (n.id === 'tailor') { const c = await UI.choose(w, 'Người đẹp vì lụa, kiếm khách đẹp vì pháp y. Xem thử chứ?', ['Mua bán', 'Thay trang phục', 'Rời đi']); if (c === 0) UI.shop('silk'); if (c === 1) UI.menu('look'); return; }
    if (n.id === 'trade') { const c = await UI.choose(w, 'Hàng từ Tây Vực, vượt ba ngàn dặm cát vàng. Giá cả thương lượng, nhưng ta không giảm.', ['Mua bán', 'Rời đi']); if (c === 0) UI.shop('trade'); return; }
    if (n.id === 'farmer') { const c = await UI.choose(w, 'Ruộng đất năm nào cũng tốt, chỉ cần xới đất, gieo hạt rồi tưới đều tay. Cần hạt giống hay bán nông sản nào?', ['Mua bán nông sản', 'Rời đi']); if (c === 0) UI.shop('farm'); return; }
    if (n.id === 'rancher') { const c = await UI.choose(w, 'Trang trại này nuôi gà, bò và cừu. Cho chúng ăn nông sản anh thu hoạch được mỗi ngày, đủ ngày là có trứng, sữa, len đem bán. Ruộng lớn ở phía đông bắc, chuồng ở phía nam.', ['Mua bán nông sản', 'Rời đi']); if (c === 0) UI.shop('farm'); return; }
    if (n.id === 'tower') { const b = S.tower || 0; await UI.say(w, b ? `Thí chủ đã vượt ${b} tầng. Tháp sẽ mở lại từ tầng ${Math.floor(b / 5) * 5 + 1}.` : ['Sau lưng bần tăng là Vạn Yêu Tháp, nơi giam yêu ma bốn phương. Mỗi tầng một mạnh hơn, chưa ai lên tới đỉnh.', 'Cứ năm tầng có một thủ hộ. Thắng nó, tháp sẽ ghi nhớ và ban thưởng.']); return; }
    const idle = {
      captain: ['Thành này chưa từng thất thủ. Nhờ tường cao, và nhờ ta.', 'Quái có viền sáng là tinh anh, mang dị năng. Đánh khó hơn, bù lại rơi nhiều đồ.', 'Giáp Loa rụt trong mai thì chém không thủng. Chờ nó vươn ra đánh rồi hãy phản đòn.'],
      kid2: ['Lá phong rơi trúng đầu là may mắn đó!', 'Tỷ tỷ Cẩm Nương may cho muội cái áo hình quả trứng nè.', 'Nộ khí đầy thì tung tuyệt kỹ được á. Cha muội kể vậy.'],
      sailor: ['Hồ này trước đầy cá. Từ hôm cóc già tỉnh dậy, cá cũng biết cắn người.', 'Mộng Trạch mưa quanh năm. Quái Ngư nhảy xa lắm, đừng đứng sát nước.'],
      sage: ['Kiếm khí tu ở tâm. Mỗi lần thăng cấp, hãy vào mục Công pháp để dùng điểm ngộ đạo.', 'Yêu vật luôn lộ sát ý trước khi ra đòn. Thấy vùng đỏ dưới chân thì lướt đi ngay.'],
      guard: ['Phía tây là Trúc Lâm, đi tiếp lên bắc là Hồng Diệp Thành. Bắc thôn là tuyết cốc, đông là sa mạc. Còn phía nam... đừng hỏi.', 'Đánh liên tiếp ba nhát, nhát thứ ba quét tròn và mạnh nhất.'],
      lien: ['Mẹ ta đỡ nhiều rồi, cảm tạ thiếu hiệp.', 'Linh thảo lấp lánh mọc rải rác ngoài thôn, đem cho Tử Bà luyện đan rất tốt.'],
      child: ['Lớn lên ta cũng làm kiếm khách!', 'Bình gốm vỡ ra có tiền đó, suỵt!'],
    }[n.id]; await UI.say(w, pick(idle));
  },
  async elder(w) {
    const S = G.S, m = MAIN[S.main].id;
    if (m === 'start') { await UI.say(w, ['Thiếu hiệp đến thật đúng lúc. Yêu vật từ Trúc Lâm phía tây đã tràn tới tận bìa thôn.', 'Lão nghi rằng Mộc Linh Ấn ở đó đã bị yêu vương chiếm giữ. Ba Linh Ấn mà mất, Ma Long sẽ thức tỉnh.']); await UI.say(ME(), 'Vậy ta sẽ tới Trúc Lâm.'); await UI.say(w, 'Trước hết hãy diệt sáu con Trúc Yêu để thăm dò. Cầm lấy ít đan dược và bạc lẻ này.'); G.give('hp', 2); G.give('coin', 60); G.advance(); return; }
    if (m === 'ret1') { await UI.say(w, ['Mộc Linh Ấn! Lão không nhìn lầm người.', 'Ấn thứ hai nằm trên Hàn Băng Cốc, nhưng hàn khí ở đó giết người trong ba khắc. Phải có Tị Hàn Châu mới lên được.', 'Thành chủ Hồng Diệp Thành từng giữ viên ngọc ấy. Từ Trúc Lâm cứ theo đường lên phía bắc, hãy tới gặp ngài.']); G.give('hp', 3); G.give('ore', 3); G.give('coin', 120); G.gainExp(80); G.advance(); return; }
    if (m === 'ret2') { await UI.say(w, ['Hai ấn rồi. Có Huyền Băng Lệnh trong tay, nắng sa mạc cũng không làm gì được thiếu hiệp.', 'Nhưng đêm qua lão thấy sao Thiên Cẩu mọc ở phương nam...', 'Hoả Linh Ấn nằm trong tay Xích Diệm Võ Tướng, một kiếm khách sa đoạ giữa Xích Sa Mạc. Hãy cẩn trọng đường kiếm của hắn.']); G.give('hp2', 2); G.give('ore', 4); G.give('coin', 250); G.gainExp(200); G.advance(); return; }
    if (m === 'ret3') { await UI.say(w, ['Ba Linh Ấn đã đủ, lại thêm Viêm Tâm soi đường! Muốn phong ấn Ma Long, phải đặt ấn ở tế đàn trong Phế Thành phía nam.', 'Chân nhân Huyền Vi nói Phế Thành có kẻ đang chờ sẵn. Lần này lão không dám chắc điều gì nữa.']); await UI.say(ME(), 'Có kẻ chờ thì càng đỡ phải tìm.'); G.give('hp2', 3); G.give('ore', 6); G.give('coin', 450); G.gainExp(400); G.advance(); return; }
    if (m === 'tienlo') { await UI.say(w, ['Ma Long tan rồi... nhưng trời chưa yên. Đêm qua lão thấy Cửu Thiên Môn hé mở trên Tinh Sa Đảo, yêu khí thượng cổ tràn xuống như mưa.', 'Người ta bảo sau Độ Kiếp là Chân Tiên, sau Chân Tiên còn Thiên Tiên, Tiên Quân, Tiên Đế... một con đường dài đến Vô Cực Cảnh. Lão già này không đi nổi nữa. Thay lão đi xem tiên giới rốt cuộc là thế nào.']); await UI.say(ME(), 'Vậy ta lên Tinh Sa Đảo tịnh hoá yêu khí trời giáng trước đã.'); G.give('break_dan', 2); G.give('coin', 2000); G.gainExp(600); G.advance(); return; }
    if (m === 'ret4') { await UI.say(w, ['Thì ra phía trên đầu ta còn có trời của trời. Lão chỉ tiếc không còn trẻ.', 'Độ Kiếp Đan này lão giữ từ ngày còn làm quan trong thành. Nhận lấy — mỗi lần đột phá cảnh giới, hãy vào tab Nhân vật mà đối mặt thiên kiếp. Thất bại thì hít thở, nuốt đan rồi thử lại.']); await UI.say(ME(), 'Lão yên tâm. Đường lên tiên đồ dù dài, ta cũng đi đến cùng.'); G.give('break_dan', 3); G.give('hp3', 2); G.give('coin', 5000); G.gainExp(1200); G.advance(); return; }
    if (m === 'end') { await UI.say(w, ['Trời quang rồi... Lão sống tám mươi năm, chưa từng thấy trời xanh như vậy.', 'Thành chủ Mộ Dung cho người mang tới đây một món quà. Thiên hạ góp chỉ vàng, Cẩm Nương thức ba đêm mới may xong.']); await UI.say(ME(), 'Ta chỉ đi ngang qua thôi. Nhưng món canh của thôn ngon thật, ta sẽ ở lại vài hôm.'); G.give('o_royal', 1); if (IMG[G.look()]) S.eq.outfit = 'o_royal'; G.calc(); G.advance(); G.save(); UI.ending(); return; }
    const t = { scout: 'Sáu con Trúc Yêu ở Trúc Lâm phía tây. Đi đường bảo trọng.', bamboo: 'Trúc Yêu Vương ngủ ở tận cùng phía tây Trúc Lâm. Khi nó lùi lại lấy đà, hãy né sang bên.', lord: 'Hồng Diệp Thành ở phía bắc Trúc Lâm. Mùa này lá phong đỏ rực, không lạc được đâu.', frog: 'Mộng Trạch ở phía nam Trúc Lâm. Cóc già nhảy tới đâu, đất rung tới đó.', spirit: 'Hàn Băng Cốc ở phía bắc. Tà linh hay biến mất rồi hiện ra ngay cạnh, chớ đứng yên.', icesam: 'Huyền Băng Động ở phía đông tuyết cốc. Kiếm Vệ trong đó chưa từng thua ai.', samurai: 'Xích Sa Mạc ở phía đông. Võ Tướng lao tới theo đường thẳng, né được là có cơ hội.', flame: 'Phía nam sa mạc là Viêm Ngục Sơn. Đừng dẫm lên chỗ đất đỏ rực.', tengu: 'Phế Thành ở phía nam. Lão sẽ thắp đèn chờ thiếu hiệp.', cyclop: 'Khe nứt trong Phế Thành dẫn xuống U Minh Giới... Lão không ngờ truyền thuyết là thật.', dragon: 'Bát Hoang trông cậy cả vào thiếu hiệp.', tienlo: 'Thiên Môn ở Tinh Sa Đảo, theo đường đông nam ra biển đảo.', tienyeu: 'Minh Giao ở Tinh Sa Đảo vẫn bị yêu khí Cửu Thiên quấy nhiễu.', thiensu: 'Hồng Diệp Thành nay có Thiên Sứ giáng lâm, yết kiến thành chủ đi.', ret4: 'Đường lên tiên đồ bắt đầu từ Thanh Vân Thôn này. Gặp lão lần cuối trước khi đi xa.' , free: 'Yêu vương hồi sinh mạnh dần theo cảnh giới của thiếu hiệp. Vạn Yêu Tháp đã mở tới tầng 100 — và Đỉnh cảnh giới thì phải ĐỘT PHÁ ở tab Nhân vật, đừng quên.' }[m];
    await UI.say(w, t);
  },
  async lord(w) {
    const S = G.S, m = S.main;
    if (MAIN[m].id === 'lord') {
      await UI.say(w, ['Bạch Lão cho ngươi tới? Vậy thì ta nói thẳng: Tị Hàn Châu không còn ở đây.', 'Ba năm trước nó rơi xuống Mộng Trạch, bị một con cóc thành tinh nuốt mất. Quân ta xuống đó hai lần, về được một nửa.']); await UI.say(ME(), 'Vậy ta đi lấy lại. Cóc thì cũng chỉ là cóc.');
      await UI.say(w, 'Khẩu khí khá lắm. Mặc bộ lữ y này vào, Mộng Trạch mưa suốt ngày đêm. Lối xuống đầm lầy ở phía nam Trúc Lâm, ta đã cho mở chốt.'); G.give('o_bamboo', 1); G.give('hp', 3); G.give('coin', 100); G.gainExp(120); G.advance(); return;
    }
    if (MAIN[S.main].id === 'thiensu') {
      await UI.say(w, ['Ngươi là người phàm đầu tiên lên tới Cửu Thiên Môn... Thiên Sứ nói: yêu khí thượng cổ từ khe trời tràn xuống Tinh Sa Đảo, không diệt Ma Long thường mà phải tịnh hoá bằng tu vi tiên cảnh.', 'Từ nay đường lên tiên đồ mở ra: Chân Tiên, Thiên Tiên, Tiên Quân, Tiên Vương, Tiên Đế, Thánh Nhân, Thiên Tôn, Đạo Tổ, Vô Cực. Mỗi cảnh giới là một lần độ kiếp sinh tử.']); await UI.say(ME(), 'Đường dài như vậy sao? Có Thần Xạ và Ảnh Tu cùng đi cùng ta rồi. Càng dài càng đáng đi.');
      await UI.say(w, 'Nhận lấy Độ Kiếp Đan này. Thiên Sứ bảo: phàm nhân đột phá đều phải qua tay ta kiểm chứng... không, là qua thiên kiếp. Chúc ngươi thượng lộ bình an.'); G.give('break_dan', 2); G.give('mp3', 2); G.give('coin', 3000); G.gainExp(900); G.advance(); return;
    }
    await UI.say(w, G.free() ? 'Hồng Diệp Thành không quên ân này. Cổng thành luôn mở với ngươi. Thiên Môn trên trời, ngươi cứ đi.' : m > STEP.frog ? 'Con cóc ấy chết thật rồi sao? Tối nay toàn thành mở tiệc. Còn ngươi, giữ kỹ viên ngọc.' : 'Mộng Trạch ở phía nam Trúc Lâm. Ta chờ tin ngươi.');
  },
  async side(id, w) {
    const S = G.S, k = G.sideOf(id); if (!k || S.main < 1) return false; const q = SIDE[k], s = S.side[k], T = q.say;
    if (!s) { const c = await UI.choose(w, T[0], ['Nhận lời', 'Để sau']); if (c === 0) { S.side[k] = { s: 1, n: 0 }; Sound.sfx('ok2'); G.checkSide(); G.marks(); UI.quest(); G.save(); } return true; }
    if (s.s === 2) {
      await UI.say(w, T[2]); if (q.item) G.take(q.item, q.n); s.s = 3; const r = q.reward; for (const i in r) if (i === 'skill') { G.learn(r.skill); UI.banner('Học được ' + SKILLS[r.skill].name, 'Tuyệt học thất truyền'); Sound.sfx('levelup'); } else G.give(i, r[i]);
      G.gainExp(40 + S.lvl * 12); G.marks(); UI.quest(); G.save(); return true;
    }
    if (s.s === 1 && T[1] && Math.random() < .6) { await UI.say(w, T[1]); return true; } return false;
  },
  async after(id) {
    if (id === 'bamboo') await UI.say(ME(), 'Mộc Linh Ấn... vẫn còn ấm. Mang về cho Bạch Lão thôi.');
    if (id === 'spirit') await UI.say({ face: 'boss_spirit', name: 'Băng Phách Tà Linh' }, 'Cảm ơn... cuối cùng ta cũng... được nghỉ...');
    if (id === 'samurai') await UI.say({ face: 'boss_samurai', name: 'Xích Diệm Võ Tướng' }, ['Khá lắm... Đao này theo ngươi, tốt hơn theo ta.', 'Cẩn thận... kẻ sai ta giữ ấn... đang chờ ngươi gom đủ cả ba...']);
    if (id === 'frog') await UI.say(ME(), 'Tị Hàn Châu đây rồi, ấm như lòng bàn tay. Giờ thì lên Hàn Băng Cốc, phía bắc thôn.');
    if (id === 'icesam') await UI.say({ face: 'boss_icesam', name: 'Hàn Băng Kiếm Vệ' }, ['Ba đời chủ... ngươi là người đầu tiên khiến ta lùi bước.', 'Cầm lấy lệnh bài. Đường qua sa mạc sẽ không thiêu được ngươi.']);
    if (id === 'flame') await UI.say(ME(), 'Lõi lửa vẫn còn đập như tim người. Mang về cho Bạch Lão xem sao.');
    if (id === 'tengu') { await UI.say({ face: 'boss_tengu', name: 'Thiên Cẩu Ma Tôn' }, 'Muộn rồi... Cõi chết đã nứt. Chủ nhân... đang trở mình...'); await UI.say(ME(), 'Khe nứt này dẫn xuống U Minh Giới. Hồi sức ở Linh đàn rồi bước vào thôi.'); }
    if (id === 'cyclop') { await UI.say({ face: 'boss_cyclop', name: 'U Minh Quỷ Vương' }, 'Ha ha... Cổng trời mở bằng máu của ta. Đi đi, Ma Long đang đói...'); await UI.say(ME(), 'Vậy thì để nó nhịn thêm vài hơi thở nữa.'); }
    if (id === 'dragon') await UI.say(null, 'Ma Long tan thành ngàn đốm sáng. Lần đầu sau ngàn năm, mây trên Cửu Thiên Môn hé ra một khoảng trời xanh.');
  },
};
