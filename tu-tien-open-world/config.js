// Cấu hình chỉ số của game. Chỉnh các số ở đây để cân bằng game, không cần sửa game.js.
// Nội dung (NPC, nhiệm vụ, trang bị, kỹ năng, lời thoại) nằm trong story.js.
window.TU_TIEN_CONFIG = {
  SEED: 20261222,
  SAVE_KEY: 'tu-tien-open-world-v1',
  TILE: 32,

  // Cảnh giới: mỗi cảnh giới có 3 kỳ (Sơ, Trung, Hậu) -> tổng 18 cấp.
  REALMS: ['Luyện Khí', 'Trúc Cơ', 'Kim Đan', 'Nguyên Anh', 'Hóa Thần', 'Hợp Thể'],
  STAGE_NAMES: ['Sơ kỳ', 'Trung kỳ', 'Hậu kỳ'],
  QI_BASE: 100,            // linh khí cần để đột phá cấp 1
  QI_GROWTH: 1.28,         // mỗi cấp cần nhiều hơn bao nhiêu lần
  // Tỉ lệ vượt thiên kiếp khi lên cảnh giới mới (mỗi cảnh giới một số)
  TRIBULATION_CHANCE: [0.9, 0.75, 0.6, 0.5, 0.4],
  TRIBULATION_FAIL_QI_KEEP: 0.7,        // thất bại thì giữ lại bao nhiêu linh khí

  // Tu luyện và chỉ số nhân vật
  MEDITATE_QI_PER_SEC: 2.0,
  MEDITATE_REALM_BONUS: 0.25,  // mỗi cảnh giới tăng thêm tốc độ tu luyện
  BASE_HP: 120,      HP_PER_LEVEL: 35,
  BASE_ATK: 12,      ATK_PER_LEVEL: 4,
  BASE_DEF: 3,       DEF_PER_LEVEL: 1.5,
  BASE_SPEED: 4.0,   SPEED_PER_LEVEL: 0.06, // ô/giây
  PLAYER_RANGE: 1.8,
  PLAYER_ATTACK_CD: 0.7,
  SKILL_RANGE: 2.8,        // tầm đánh của kỹ năng đơn mục tiêu
  REGEN_PER_SEC: 0.01,     // hồi phục % HP tối đa mỗi giây khi ngoài chiến đấu
  COMBAT_LINGER: 5,        // giây sau khi đánh/bị đánh vẫn được tính là chiến đấu
  DEATH_QI_LOSS: 0.05,     // chết mất bao nhiêu % linh khí
  PILL_HEAL: 0.5,          // đan nhỏ hồi bao nhiêu % HP tối đa
  PILL_BIG_HEAL: 1.0,      // đại hồi đan hồi bao nhiêu % HP tối đa
  SELL_RATIO: 0.5,         // bán lại cho cửa hàng bằng bao nhiêu % giá gốc
  PILL_QI_GAIN: 0.25,      // tụ linh đan cộng bao nhiêu % linh khí cần
  PILL_HERB_COST: 3,       // số thảo dược để luyện 1 viên đan nhỏ
  HERB_REGROW: 60,         // giây để thảo dược mọc lại
  BAG_SIZE: 36,            // sức chứa túi đồ
  BAG_PAGE: 9,             // số món hiển thị mỗi trang
  TALK_RANGE: 1.8,         // khoảng cách tối đa để nói chuyện với NPC
  BOSS_RESPAWN_SEC: 300,   // boss hồi sinh sau bao nhiêu giây
  BASIC_RANGE_BOW: 4,      // tầm đánh thường của cung

  // Thế giới và quái
  SPAWN_SAFE_RADIUS: 5,    // vùng an toàn quanh làng (không có quái)
  SPAWN_INTERVAL: 0.4,
  MAX_MONSTERS: 30,
  SPAWN_MIN_DIST: 12,
  SPAWN_MAX_DIST: 20,
  DESPAWN_DIST: 32,
  ZONE_SIZE: 18,           // mỗi vùng cách làng bao nhiêu ô thì khó hơn
  LEVELS_PER_ZONE: 3,
  ZONES: [
    { name: 'Trúc Cơ Thôn Ngoại', color: '#8fbf6a', ground: '#5d8c4a', names: ['Linh Hồ', 'Hồ Tinh'], sprite: { file: 'assets/jade/fox.png', frame: 48, frames: 1, scale: 0.75 } },
    { name: 'Rừng Hắc Mộc',       color: '#4f8fb0', ground: '#4b7a3e', names: ['Kim Thù', 'Kim Chu'], sprite: { file: 'assets/jade/wild/wildA0.png', frame: 64, frames: 6, scale: 0.6 } },
    { name: 'Hoang Sơn',          color: '#b07a4f', ground: '#6e7d4a', names: ['Xích Hạt', 'Hỏa Hạt'], sprite: { file: 'assets/jade/wild/bard4.png', frame: 64, frames: 6, scale: 0.6 } },
    { name: 'Cấm Địa Vân Nguyệt', color: '#9b6bc4', ground: '#3f5a46', names: ['Chỉ Quỷ', 'Âm Chỉ'], sprite: { file: 'assets/jade/wild/wildA2.png', frame: 64, frames: 6, scale: 0.6 } },
    { name: 'Hoang Mạc Huyết Sa', color: '#c9783a', ground: '#b9a36a', names: ['Sa Trùng', 'Huyết Hạt'], sprite: { file: 'assets/jade/wild/wildB4.png', frame: 64, frames: 6, scale: 0.6 } },
    { name: 'Thiên Ngoại Linh Đảo', color: '#e0525a', ground: '#3f7a6e', names: ['Xích Quỷ', 'Quỷ Tướng'], sprite: { file: 'assets/jade/wild/wildA3.png', frame: 64, frames: 6, scale: 0.6 } }
  ],
  MON_HP_BASE: 40,  MON_HP_PER_LVL: 22,
  MON_ATK_BASE: 3,  MON_ATK_PER_LVL: 2.5,
  MON_DEF_BASE: 1,  MON_DEF_PER_LVL: 1.2,
  MON_QI_BASE: 4,   MON_QI_PER_LVL: 2.5,
  MON_SPEED: 1.6,
  MON_AGGRO: 6,
  MON_ATTACK_RANGE: 1.1,
  MON_ATTACK_CD: 1.2,
  MON_STONE_CHANCE: 0.35,
  EQUIP_DROP_CHANCE: 0.06,  // tỉ lệ quái rơi trang bị

  // Hình ảnh (MIT, xem assets/ATTRIBUTION.md)
  PLAYER_SPRITE: { file: 'assets/jade/hero.png', frame: 48, scale: 0.85 },
  ATTACK_SHEET_FRAME: 64,   // actions.png: lưới 4×4 khung 64px
  ATTACK_ANIM_TIME: 0.35,   // giây cho một chuỗi chém
  NPC_SCALE: 0.85,
  TREE_SPRITES: ['assets/jade/flora/pine.png', 'assets/jade/flora/bamboo.png', 'assets/jade/flora/peach.png', 'assets/jade/flora/ginkgo.png', 'assets/jade/flora/snag.png'],
  BOULDER_SPRITE: 'assets/jade/mountain/boulder.png'
};
