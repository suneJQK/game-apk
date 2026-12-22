// Nội dung câu chuyện: lời mở đầu, NPC, nhiệm vụ, trang bị, kỹ năng, vật phẩm.
// Thêm nhiệm vụ: thêm một mục vào QUESTS. Nhiệm vụ mở theo thứ tự trong danh sách.
// goal.type: 'kill' (diệt quái, có thể giới hạn zone), 'gather' (hái thảo dược),
//            'craft' (luyện đan), 'level' (đạt cảnh giới cấp level), 'boss' (hạ boss).
// Kỹ năng: type 'single' | 'multi' (hits) | 'aoe' (radius quanh người) | 'heal' (đánh + hồi heal% HP).
window.TU_TIEN_STORY = {
  INTRO: [
    'Ngàn năm trước, Thiên Đạo đứt gãy. Linh khí cạn dần khắp Tu Tiên Giới.',
    'Làng Trúc Cơ nơi ngươi lớn lên vẫn giữ được chút linh mạch, nhưng yêu ma ngày càng tràn xuống từ những vùng xa.',
    'Ngươi là đệ tử mới nhập môn, trên người mang một khối ngọc cũ không rõ lai lịch. Hãy tìm Trần Bá, lão trưởng thôn, để bắt đầu con đường tu tiên.'
  ],

  RARITY: {
    common: { name: 'Phàm', color: '#e6e6e6' },
    rare: { name: 'Hiếm', color: '#6fb7ff' },
    epic: { name: 'Sử thi', color: '#c48bff' },
    legendary: { name: 'Truyền thuyết', color: '#ffb84d' }
  },

  NPCS: [
    {
      id: 'tranba', sprite: 'assets/jade/locals/0.png', name: 'Trần Bá', title: 'Lão Trưởng Thôn', x: -3, y: 2, robe: '#8a6d3b',
      idle: ['Thôn ta chỉ an toàn trong vòng vài trăm bước. Đừng đi quá xa khi chưa đủ mạnh.']
    },
    {
      id: 'lamduoc', sprite: 'assets/jade/locals/4.png', name: 'Lâm Dược', title: 'Dược Sư', x: 3, y: -3, robe: '#3f8f6b',
      shop: ['pill', 'pill_big', 'pill_qi'],
      idle: ['Thảo dược mọc quanh làng, nhưng chỉ người biết tìm mới hái được nhiều.']
    },
    {
      id: 'vuongrem', sprite: 'assets/jade/locals/1.png', name: 'Vương Rèn', title: 'Thợ Rèn', x: -4, y: -4, robe: '#7a3b2b',
      shop: ['w_wood', 'w_iron', 'w_jade', 'w_dao', 'w_blood', 'w_spear', 'w_legend', 'w_bow',
        'a_cloth', 'a_leather', 'a_iron', 'a_jadearm', 'a_spirit', 'a_dragon',
        'c_jade', 'c_fire', 'c_qi', 'c_hu'],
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
      offer: ['Ta đang tìm các bút tích cổ của Hoang Sơn. Diệt 12 yêu quái trên núi, ta sẽ kể ngươi nghe về Vân Nguyệt Cổ Cảnh.'],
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
      offer: ['Ngươi đã đến. Tu tiên cần linh khí, nhưng còn cần đạo tâm. Hãy đạt Kim Đan (cấp 7) để ta truyền lại căn cơ cuối cùng.'],
      progress: ['Đạo tâm ngươi còn non. Tiếp tục tu luyện.'],
      done: [
        'Từ nay ngươi không còn là kẻ nhập môn. Thiên Đạo vẫn đứt gãy, nhưng ngươi có thể nối lại từng đoạn.',
        'Đây là bảo vật ta giữ bấy lâu. Hết chương 1: Làng Trúc Cơ.'
      ],
      goal: { type: 'level', level: 7 },
      reward: { stones: 300, items: ['a_spirit'] }
    },
    {
      id: 'q9', title: 'Hóa Thần Khai Mở', giver: 'anhsi',
      offer: ['Nguyên Anh đã thành, nhưng Hóa Thần mới là cửa ải thật sự. Đạt Hóa Thần (cấp 12) rồi quay lại gặp ta.'],
      progress: ['Chưa đủ, hãy tiếp tục rèn luyện.'],
      done: ['Hóa Thần rồi. Giờ ngươi có thể nhìn thấy các ngả đường ẩn trong tầng mây. Nhận lấy món này.'],
      goal: { type: 'level', level: 12 },
      reward: { stones: 400, items: ['w_dao', 'a_jadearm'] }
    },
    {
      id: 'q10', title: 'Hợp Thể Viên Mãn', giver: 'anhsi',
      offer: ['Hóa Thần chỉ là bước đệm. Hợp Thể mới là đỉnh của tu sĩ trong thời này. Ngươi có dám lên đó không?'],
      progress: ['Đỉnh cao còn xa. Tiếp tục tu luyện.'],
      done: [
        'Ngươi đã đứng trên đỉnh. Thiên Đạo đã có người nối lại đoạn cuối.',
        'Hết chương 2: Hợp Thể. Thế giới rộng hơn ngươi tưởng, nhưng hành trình của ngươi chỉ mới bắt đầu.'
      ],
      goal: { type: 'level', level: 18 },
      reward: { stones: 1000, items: ['w_legend', 'a_dragon'] }
    }
  ],

  BOSS: {
    id: 'huyenvu', name: 'Huyền Vũ', zone: 2, x: -32, y: -24,
    sprite: 'assets/jade/wild/lords3.png', frame: 112, frames: 4, scale: 0.5,
    lvl: 9, hp: 900, atk: 34, def: 16, qi: 200, stoneDrop: 150,
    drops: ['w_blood', 'a_jadearm', 'c_qi']
  },

  // Vật phẩm tiêu hao (không vào túi đồ, cộng vào số lượng riêng)
  CONSUMABLES: {
    pill: { name: 'Hồi Linh Đan', desc: 'Hồi 50% HP', price: 15, icon: 'assets/jade/icons/pill.png', use: 'heal' },
    pill_big: { name: 'Đại Hồi Đan', desc: 'Hồi 100% HP', price: 60, icon: 'assets/jade/icons/pill_big.png', use: 'healBig' },
    pill_qi: { name: 'Tụ Linh Đan', desc: '+25% linh khí cần', price: 80, icon: 'assets/jade/icons/pill_qi.png', use: 'qi' }
  },

  // Trang bị. skillSet: bộ kỹ năng của vũ khí. rarity: common | rare | epic | legendary.
  EQUIPMENT: [
    { id: 'w_wood', name: 'Mộc Kiếm', slot: 'weapon', skillSet: 'kiem', rarity: 'common', atk: 4, price: 20, icon: 'assets/jade/icons/w_wood.png' },
    { id: 'w_iron', name: 'Thiết Kiếm', slot: 'weapon', skillSet: 'kiem', rarity: 'common', atk: 9, price: 90, icon: 'assets/jade/icons/w_iron.png' },
    { id: 'w_jade', name: 'Ngọc Thanh Kiếm', slot: 'weapon', skillSet: 'kiem', rarity: 'epic', atk: 18, price: 320, icon: 'assets/jade/icons/w_jade.png' },
    { id: 'w_dao', name: 'Hắc Phong Đao', slot: 'weapon', skillSet: 'dao', rarity: 'rare', atk: 11, price: 150, icon: 'assets/jade/icons/w_dao.png' },
    { id: 'w_blood', name: 'Huyết Đao', slot: 'weapon', skillSet: 'dao', rarity: 'epic', atk: 24, price: 480, icon: 'assets/jade/icons/w_blood.png' },
    { id: 'w_spear', name: 'Long Nha Thương', slot: 'weapon', skillSet: 'thuong', rarity: 'rare', atk: 13, price: 170, icon: 'assets/jade/icons/w_spear.png' },
    { id: 'w_legend', name: 'Tam Xoa Thiên Kích', slot: 'weapon', skillSet: 'thuong', rarity: 'legendary', atk: 30, price: 900, icon: 'assets/jade/icons/w_legend.png' },
    { id: 'w_bow', name: 'Liệt Hỏa Cung', slot: 'weapon', skillSet: 'cung', rarity: 'rare', atk: 12, price: 200, icon: 'assets/jade/icons/w_bow.png' },

    { id: 'a_cloth', name: 'Thanh Y', slot: 'armor', rarity: 'common', def: 2, hp: 20, price: 30, icon: 'assets/jade/icons/a_cloth.png' },
    { id: 'a_leather', name: 'Da Thú Giáp', slot: 'armor', rarity: 'common', def: 4, hp: 35, price: 70, icon: 'assets/jade/icons/a_leather.png' },
    { id: 'a_iron', name: 'Thiết Giáp', slot: 'armor', rarity: 'rare', def: 6, hp: 60, price: 120, icon: 'assets/jade/icons/a_iron.png' },
    { id: 'a_jadearm', name: 'Ngọc Giáp', slot: 'armor', rarity: 'rare', def: 9, hp: 100, price: 260, icon: 'assets/jade/icons/a_jadearm.png' },
    { id: 'a_spirit', name: 'Linh Văn Giáp', slot: 'armor', rarity: 'epic', def: 12, hp: 150, price: 420, icon: 'assets/jade/icons/a_spirit.png' },
    { id: 'a_dragon', name: 'Long Lân Giáp', slot: 'armor', rarity: 'legendary', def: 18, hp: 220, price: 950, icon: 'assets/jade/icons/a_dragon.png' },

    { id: 'c_jade', name: 'Ngọc Bội Bình An', slot: 'charm', rarity: 'rare', hp: 40, price: 70, icon: 'assets/jade/icons/c_jade.png' },
    { id: 'c_fire', name: 'Hỏa Phù', slot: 'charm', rarity: 'rare', atk: 6, price: 160, icon: 'assets/jade/icons/c_fire.png' },
    { id: 'c_hu', name: 'Hộ Tâm Kính', slot: 'charm', rarity: 'rare', def: 5, hp: 30, price: 130, icon: 'assets/jade/icons/c_hu.png' },
    { id: 'c_qi', name: 'Tụ Linh Châu', slot: 'charm', rarity: 'epic', qiRate: 0.25, price: 220, icon: 'assets/jade/icons/c_qi.png' }
  ],

  // Bộ kỹ năng theo loại vũ khí (3 kỹ năng, phím 1–3). quyen = tay không.
  SKILL_SETS: {
    kiem: [
      { name: 'Kiếm Khí', type: 'single', mult: 2.2, cd: 4, desc: 'Một đòn kiếm khí mạnh.' },
      { name: 'Liên Trảm', type: 'multi', mult: 0.8, hits: 3, cd: 6, desc: 'Chém liền 3 nhát vào 3 mục tiêu gần nhất.' },
      { name: 'Phi Kiếm Vòng', type: 'aoe', mult: 1.4, radius: 2.5, cd: 8, desc: 'Phi kiếm quét quanh thân.' }
    ],
    dao: [
      { name: 'Trảm Phong', type: 'aoe', mult: 1.3, radius: 2.2, cd: 5, desc: 'Lưỡi gió quét quanh người.' },
      { name: 'Hổ Tiêu', type: 'single', mult: 3.0, cd: 8, desc: 'Nhát đao hổ gầm.' },
      { name: 'Huyết Đao Thuật', type: 'heal', mult: 1.8, heal: 0.15, cd: 10, desc: 'Đánh và hút lại 15% HP tối đa.' }
    ],
    thuong: [
      { name: 'Xuyên Thương', type: 'multi', mult: 1.6, hits: 2, cd: 4, desc: 'Đâm xuyên hai mục tiêu.' },
      { name: 'Long Đâm', type: 'single', mult: 3.5, cd: 9, desc: 'Một thương như rồng lao.' },
      { name: 'Thương Trận', type: 'aoe', mult: 1.0, radius: 3, cd: 12, desc: 'Vòng thương quét rộng.' }
    ],
    cung: [
      { name: 'Liên Tiễn', type: 'multi', mult: 0.9, hits: 3, cd: 5, range: 5, desc: 'Bắn liên tiếp ba mũi tên.' },
      { name: 'Phá Vân Tiễn', type: 'single', mult: 3.2, cd: 8, range: 5, desc: 'Một mũi tên xé gió.' },
      { name: 'Mưa Tên', type: 'aoe', mult: 1.1, radius: 4, cd: 14, desc: 'Mưa tên phủ khắp vùng.' }
    ],
    quyen: [
      { name: 'Chưởng Phong', type: 'single', mult: 1.5, cd: 3, desc: 'Chưởng lực tay không.' },
      { name: 'Liệt Quyền', type: 'multi', mult: 0.9, hits: 2, cd: 5, desc: 'Hai quyền liên hoàn.' },
      { name: 'Khí Công', type: 'heal', mult: 0.8, heal: 0.1, cd: 12, desc: 'Vận khí chữa thương.' }
    ]
  },

  // Vật phẩm có thể rơi từ quái theo vùng (chỉ số zone 0..5)
  DROP_POOLS: [
    ['w_wood', 'a_cloth', 'c_jade'],
    ['w_iron', 'a_leather', 'c_jade', 'c_hu'],
    ['w_dao', 'w_spear', 'a_iron', 'c_fire', 'w_bow'],
    ['a_jadearm', 'c_hu', 'c_fire', 'w_dao'],
    ['w_bow', 'w_spear', 'a_spirit', 'c_qi'],
    ['w_blood', 'w_legend', 'a_dragon', 'c_qi', 'w_jade']
  ]
};
