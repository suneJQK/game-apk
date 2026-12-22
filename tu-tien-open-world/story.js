// Nội dung câu chuyện: lời mở đầu, NPC, nhiệm vụ, trang bị.
// Muốn thêm nhiệm vụ: thêm một mục vào QUESTS. Nhiệm vụ mở theo thứ tự trong danh sách.
// goal.type: 'kill' (diệt quái, có thể giới hạn zone), 'gather' (hái thảo dược),
//            'craft' (luyện đan), 'level' (đạt cảnh giới cấp level).
window.TU_TIEN_STORY = {
  INTRO: [
    'Ngàn năm trước, Thiên Đạo đứt gãy. Linh khí cạn dần khắp Tu Tiên Giới.',
    'Làng Trúc Cơ nơi ngươi lớn lên vẫn giữ được chút linh mạch, nhưng yêu ma ngày càng tràn xuống từ những vùng xa.',
    'Ngươi là đệ tử mới nhập môn, trên người mang một khối ngọc cũ không rõ lai lịch. Hãy tìm Trần Bá, lão trưởng thôn, để bắt đầu con đường tu tiên.'
  ],

  NPCS: [
    {
      id: 'tranba', sprite: 'assets/jade/locals/0.png', name: 'Trần Bá', title: 'Lão Trưởng Thôn', x: -3, y: 2, robe: '#8a6d3b',
      idle: ['Thôn ta chỉ an toàn trong vòng vài trăm bước. Đừng đi quá xa khi chưa đủ mạnh.']
    },
    {
      id: 'lamduoc', sprite: 'assets/jade/locals/4.png', name: 'Lâm Dược', title: 'Dược Sư', x: 3, y: -3, robe: '#3f8f6b',
      shop: ['pill'],
      idle: ['Thảo dược mọc quanh làng, nhưng chỉ người biết tìm mới hái được nhiều.']
    },
    {
      id: 'vuongrem', sprite: 'assets/jade/locals/1.png', name: 'Vương Rèn', title: 'Thợ Rèn', x: -4, y: -4, robe: '#7a3b2b',
      shop: ['w_wood', 'w_iron', 'w_jade', 'a_cloth', 'a_iron', 'a_spirit', 'c_jade', 'c_fire'],
      idle: ['Binh khí tốt không tự nhiên mà có. Có linh thạch thì ghé qua xem đồ.']
    },
    {
      id: 'thusinh', sprite: 'assets/jade/locals/5.png', name: 'Mộ Thư Sinh', title: 'Tàng Thư Sinh', x: -26, y: 26, robe: '#3b4f7a',
      idle: ['Hoang Sơn từng là nơi một tông môn cổ đặt sơn môn. Sách vở ở đó vẫn còn nhiều.']
    },
    {
      id: 'anhsi', sprite: 'assets/jade/locals/14.png', name: 'Vân Nguyệt', title: 'Ẩn Sĩ', x: 58, y: -12, robe: '#5b3b7a',
      idle: ['Đường tu tiên không nằm ngoài kia. Nó nằm ở chỗ ngươi chịu đứng vững.']
    }
  ],

  QUESTS: [
    {
      id: 'q1', title: 'Nhập Môn', giver: 'tranba',
      offer: [
        'Ngươi đến rồi. Khối ngọc trên người ngươi đang rung lên, có lẽ đây là duyên phận.',
        'Hãy diệt 5 con Linh Hồ ngoài thôn để chứng minh ngươi tự bảo vệ được mình.'
      ],
      progress: ['Linh Hồ ngoài kia vẫn chưa đủ. Cứ tiếp tục.'],
      done: ['Tốt lắm. Đây là chút linh thạch và linh khí để ngươi khởi đầu. Thanh kiếm gỗ này đủ để tập luyện.'],
      goal: { type: 'kill', zone: 0, count: 5 },
      reward: { stones: 40, qi: 60, items: ['w_wood'] }
    },
    {
      id: 'q2', title: 'Hái Thuốc', giver: 'lamduoc',
      offer: ['Ta đang thiếu thảo dược cho lò đan. Ngươi hái giúp ta 5 cây nhé.'],
      progress: ['Ta vẫn cần đủ 5 thảo dược. Tìm ô có hoa tím mà hái (phím E).'],
      done: ['Nhanh đấy. Thuốc này dùng để luyện đan. Ngươi cũng nên học cách tự làm.'],
      goal: { type: 'gather', count: 5 },
      reward: { stones: 30, pills: 1 }
    },
    {
      id: 'q3', title: 'Luyện Đan', giver: 'lamduoc',
      offer: ['Giờ đến lượt ngươi. Dùng 3 thảo dược để luyện một viên đan (phím G), rồi luyện thêm một viên nữa.'],
      progress: ['Ta chỉ cần ngươi luyện đủ 2 viên đan.'],
      done: ['Đan dược đã thành hình. Giữ cho kỹ, lúc sinh tử nó sẽ cứu mạng ngươi.'],
      goal: { type: 'craft', count: 2 },
      reward: { stones: 30, items: ['a_cloth'] }
    },
    {
      id: 'q4', title: 'Đột Phá Trúc Cơ', giver: 'tranba',
      offer: ['Ngươi đã có chút căn cơ. Hãy tu luyện (phím M) cho đến khi đột phá lên Trúc Cơ, cấp 4.'],
      progress: ['Chưa đủ. Tiếp tục tu luyện, khi đủ linh khí thì nhấn T để đột phá.'],
      done: ['Trúc Cơ rồi! Giờ ngươi đã đứng vững trước yêu ma. Hãy đi gặp Vương Rèn để rèn binh khí.'],
      goal: { type: 'level', level: 4 },
      reward: { stones: 50, items: ['w_iron'] }
    },
    {
      id: 'q5', title: 'Săn Yêu Hắc Mộc', giver: 'vuongrem',
      offer: ['Hắc Mộc dạo này yêu quái sinh sôi. Diệt 10 con ở đó, ta sẽ rèn cho ngươi một bộ giáp sắt.'],
      progress: ['Yêu quái ở Hắc Mộc vẫn chưa bị dẹp hết.'],
      done: ['Giáp này ta rèn từ sắt Hắc Mộc. Mặc vào đi, và đừng chết sớm như mấy tên lính mới.'],
      goal: { type: 'kill', zone: 1, count: 10 },
      reward: { stones: 100, items: ['a_iron'] }
    },
    {
      id: 'q6', title: 'Sách Cổ Hoang Sơn', giver: 'thusinh',
      offer: [
        'Ta đang tìm các bút tích cổ của Hoang Sơn. Diệt 12 yêu quái trên núi, ta sẽ kể ngươi nghe về Vân Nguyệt Cổ Cảnh.'
      ],
      progress: ['Hoang Sơn còn nhiều yêu quái. Chưa đủ 12 con.'],
      done: [
        'Vân Nguyệt Cổ Cảnh từng là nơi tu sĩ thử thiên kiếp. Nay bị yêu khí bao phủ.',
        'Đi đến đó, ngươi sẽ tìm được một người có thể giải đáp những điều ta chưa hiểu.'
      ],
      goal: { type: 'kill', zone: 2, count: 12 },
      reward: { stones: 80, qi: 150, items: ['c_fire'] }
    },
    {
      id: 'q6b', title: 'Huyền Vũ Trấn Sơn', giver: 'thusinh',
      offer: ['Dưới chân Hoang Sơn có một con Huyền Vũ đã ngủ hàng trăm năm. Nay nó đã tỉnh dậy và gieo yêu khí. Ngươi hãy hạ nó.'],
      progress: ['Huyền Vũ vẫn còn sống. Ngươi cần đánh bại nó.'],
      done: ['Mai rùa vỡ ra, để lộ một mảnh ngọc cổ. Đây là vật mà ta tìm đã lâu.'],
      goal: { type: 'boss', boss: 'huyenvu', count: 1 },
      reward: { stones: 150, items: ['c_jade'] }
    },
    {
      id: 'q7', title: 'Cấm Địa Vân Nguyệt', giver: 'thusinh',
      offer: ['Cấm Địa đầy Thi Quỷ và Âm Linh. Diệt 10 con để mở đường cho vị ẩn sĩ phía đông.'],
      progress: ['Cấm Địa vẫn còn yêu quái. Tiếp tục.'],
      done: ['Ngươi làm được điều nhiều tu sĩ không làm được. Vị ẩn sĩ đang chờ ngươi ở xa hơn về phía đông.'],
      goal: { type: 'kill', zone: 3, count: 10 },
      reward: { stones: 200, items: ['w_jade'] }
    },
    {
      id: 'q8', title: 'Lời Dạy Cuối', giver: 'anhsi',
      offer: [
        'Ngươi đã đến. Tu tiên cần linh khí, nhưng còn cần đạo tâm. Hãy đạt Kim Đan (cấp 7) để ta truyền lại căn cơ cuối cùng.'
      ],
      progress: ['Đạo tâm ngươi còn non. Tiếp tục tu luyện.'],
      done: [
        'Từ nay ngươi không còn là kẻ nhập môn. Thiên Đạo vẫn đứt gãy, nhưng ngươi có thể nối lại từng đoạn.',
        'Đây là bảo vật ta giữ bấy lâu. Hết chương 1: Làng Trúc Cơ. Các chương sau đang chờ ngươi.'
      ],
      goal: { type: 'level', level: 7 },
      reward: { stones: 300, items: ['a_spirit'] }
    }
  ],

  BOSS: {
    id: 'huyenvu', name: 'Huyền Vũ', zone: 2, x: -32, y: -24,
    sprite: 'assets/jade/wild/lords3.png', frame: 112, frames: 5, scale: 0.5,
    lvl: 9, hp: 900, atk: 34, def: 16, qi: 200, stoneDrop: 150,
    drops: ['w_jade', 'a_spirit', 'c_fire']
  },

  EQUIPMENT: [
    { id: 'w_wood', icon: 'assets/jade/icons/w_wood.png', name: 'Mộc Kiếm', slot: 'weapon', atk: 4, price: 20 },
    { id: 'w_iron', icon: 'assets/jade/icons/w_iron.png', name: 'Thiết Kiếm', slot: 'weapon', atk: 9, price: 90 },
    { id: 'w_jade', icon: 'assets/jade/icons/w_jade.png', name: 'Ngọc Thanh Kiếm', slot: 'weapon', atk: 18, price: 320 },
    { id: 'a_cloth', icon: 'assets/jade/icons/a_cloth.png', name: 'Thanh Y', slot: 'armor', def: 2, hp: 20, price: 30 },
    { id: 'a_iron', icon: 'assets/jade/icons/a_iron.png', name: 'Thiết Giáp', slot: 'armor', def: 6, hp: 60, price: 120 },
    { id: 'a_spirit', icon: 'assets/jade/icons/a_spirit.png', name: 'Linh Văn Giáp', slot: 'armor', def: 12, hp: 150, price: 420 },
    { id: 'c_jade', icon: 'assets/jade/icons/c_jade.png', name: 'Ngọc Bội Bình An', slot: 'charm', hp: 40, price: 70 },
    { id: 'c_fire', icon: 'assets/jade/icons/c_fire.png', name: 'Hỏa Phù', slot: 'charm', atk: 6, price: 160 }
  ],

  // Vật phẩm có thể rơi từ quái theo vùng (chỉ số zone 0..3)
  DROP_POOLS: [
    ['w_wood', 'a_cloth'],
    ['w_iron', 'a_iron', 'c_jade'],
    ['w_iron', 'c_fire', 'a_iron'],
    ['w_jade', 'a_spirit', 'c_fire']
  ]
};
