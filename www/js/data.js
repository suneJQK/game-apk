/* ===== Dữ liệu game: cây trồng, cá, vật nuôi, vật phẩm, nhiệm vụ ===== */
window.FARM_DATA = (function(){
  const CROPS = {
    wheat:    {id:'wheat',   name:'Lúa mì',   icon:'🌾', seedIcon:'🌾', seedPrice:10, sell:25,  days:3, yieldQty:2, color:'#e8c33c', stages:[64,65,66], itemTile:68, bagTile:69, desc:'Lớn nhanh, thu hoạch 2 bó. Làm thức ăn chăn nuôi.'},
    carrot:   {id:'carrot',  name:'Cà rốt',   icon:'🥕', seedIcon:'🥕', seedPrice:20, sell:45,  days:4, yieldQty:2, color:'#ff8c2e', stages:[4,5,6],    itemTile:8,  bagTile:9,  desc:'Giòn ngọt, cũng là thức ăn tốt cho vật nuôi.'},
    turnip:   {id:'turnip',  name:'Củ cải tím',icon:'🍠', seedIcon:'🍠', seedPrice:30, sell:70,  days:4, yieldQty:2, color:'#9b59b6', stages:[16,17,18], itemTile:20, bagTile:21, desc:'Củ cải tím mọng nước, bán được giá khá.'},
    cabbage:  {id:'cabbage', name:'Bắp cải',  icon:'🥬', seedIcon:'🥬', seedPrice:45, sell:95,  days:5, yieldQty:2, color:'#7ddb4a', stages:[52,53,54], itemTile:56, bagTile:57, desc:'Lá cuốn chặt thành bắp to tròn.'},
    tomato:   {id:'tomato',  name:'Cà chua',  icon:'🍅', seedIcon:'🍅', seedPrice:55, sell:85,  days:5, yieldQty:2, color:'#e8442e', stages:[40,41,42], itemTile:44, bagTile:45, regrow:2, desc:'Thu hoạch nhiều đợt (tái quả 2 lần).'},
    corn:     {id:'corn',    name:'Bắp ngô',  icon:'🌽', seedIcon:'🌽', seedPrice:80, sell:200, days:7, yieldQty:1, color:'#f2c14e', stages:[28,29,30], itemTile:32, bagTile:33, desc:'Lớn chậm nhưng bắp vàng khổng lồ — vua đồng ruộng!'},
  };

  const FISH = [
    {id:'fish_perch', name:'Cá rô',        icon:'🐟', sell:18,  weight:30, rarity:1, fight:18, zone:52, color:'#9db2c8'},
    {id:'fish_carp',  name:'Cá chép',      icon:'🐠', sell:28,  weight:28, rarity:1, fight:20, zone:48, color:'#e8a33d'},
    {id:'shrimp',     name:'Tôm sông',     icon:'🦐', sell:35,  weight:16, rarity:2, fight:24, zone:44, color:'#ff9d76'},
    {id:'fish_cat',   name:'Cá trê',       icon:'🐡', sell:55,  weight:12, rarity:2, fight:28, zone:40, color:'#7a8b99'},
    {id:'fish_bass',  name:'Cá lóc',       icon:'🐟', sell:85,  weight:8,  rarity:3, fight:34, zone:35, color:'#5da244'},
    {id:'fish_koi',   name:'Cá Koi',       icon:'🎏', sell:220, weight:4,  rarity:4, fight:44, zone:29, color:'#ff6b6b'},
    {id:'fish_gold',  name:'Cá Chép Vàng Huyền Thoại', icon:'✨🐠', sell:600, weight:1, rarity:5, fight:58, zone:23, color:'#ffd94d'},
  ];

  const ANIMALS = {
    chicken:{id:'chicken', name:'Gà mái', icon:'🐔', price:300,  product:'egg',    productName:'Trứng',     productIcon:'🥚', productSell:35,  cooldown:35, tile:122, ptile:124, desc:'Chăm chỉ đẻ trứng. Món quà sáng tuyệt vời!'},
    cow:    {id:'cow',     name:'Bò sữa', icon:'🐮', price:1200, product:'milk',   productName:'Sữa tươi',  productIcon:'🥛', productSell:90,  cooldown:55, tile:121, ptile:123, desc:'Cho sữa béo ngậy mỗi ngày khi được ăn no.'},
    sheep:  {id:'sheep',   name:'Cừu',    icon:'🐑', price:900,  product:'wool',   productName:'Len',       productIcon:'🧶', productSell:110, cooldown:80, tile:120, ptile:125, desc:'Lông len ấm áp, thu hoạch sau mỗi lần mọc.'},
  }
  const ANIMAL_NAMES = ['Mướp','Cún','Bông','Tí Hon','Sữa','Kẹo','Mít','Chanh','Bơ','Muối Tiêu','Cà Rốt','Bánh Bao','Nắng','Mây','Gạo','Đậu Phộng','Kem','Xoài','Ớt','Tiêu'];

  const ITEMS = {};
  Object.values(CROPS).forEach(c=>{
    ITEMS[c.id] = {id:c.id, name:c.name, icon:c.icon, sell:c.sell, cat:'crop', energy:10+c.days*2, tile:c.itemTile, desc:c.desc};
    ITEMS['seed_'+c.id] = {id:'seed_'+c.id, name:'Hạt '+c.name.toLowerCase(), icon:c.seedIcon, sell:Math.floor(c.seedPrice/2), cat:'seed', desc:'Gieo xuống đất đã cuốc, nhớ tưới nước.'};
  });
  Object.values(ANIMALS).forEach(a=>{
    ITEMS[a.product] = {id:a.product, name:a.productName, icon:a.productIcon, sell:a.productSell, cat:'animal', energy:14, tile:a.ptile, desc:a.desc};
  });
  Object.values(FISH).forEach(f=>{
    ITEMS[f.id] = {id:f.id, name:f.name, icon:f.icon, sell:f.sell, cat:'fish', energy:12, desc:'Cá tươi rói, bán được giá tốt.'};
  });
  ITEMS.feed  = {id:'feed',  name:'Thức ăn chăn nuôi', icon:'🌾', sell:4,  cat:'supply', desc:'Cho vật nuôi ăn khi không có lúa mì/cà rốt.'};
  ITEMS.wood  = {id:'wood',  name:'Gỗ', icon:'🪵', sell:6, cat:'supply', desc:'Chặt cây có được. Bán lấy tiền.'};
  ITEMS.stone = {id:'stone', name:'Đá', icon:'🪨', sell:5, cat:'supply', desc:'Nhặt đá trên đồng. Bán lấy tiền.'};
  ITEMS.apple = {id:'apple', name:'Táo', icon:'🍎', sell:30, cat:'crop', energy:12, desc:'Hái từ cây táo. Giòn và ngọt.'};

  const TOOLS = [
    {id:'hoe',   icon:'⛏️', name:'Cuốc đất',  key:'1'},
    {id:'water', icon:'💧', name:'Bình tưới', key:'2'},
    {id:'seed',  icon:'🌱', name:'Gieo hạt',  key:'3'},
    {id:'hand',  icon:'✋', name:'Tay',       key:'4'},
    {id:'axe',   icon:'🪓', name:'Rìu',       key:'5'},
    {id:'rod',   icon:'🎣', name:'Cần câu',   key:'6'},
    {id:'feed',  icon:'🌾', name:'Cho ăn',    key:'7'},
  ];

  const QUESTS = [
    {id:'q1', icon:'🌱', name:'Mầm xanh đầu tiên', desc:'Thu hoạch 5 cây trồng bất kỳ.', stat:'harvested', target:5,  rewardGold:100, rewardItem:null},
    {id:'q2', icon:'🎣', name:'Tay câu cừ khôi',   desc:'Câu được 3 con cá.',            stat:'fish',      target:3,  rewardGold:150, rewardItem:null},
    {id:'q3', icon:'🐔', name:'Người bạn chăn nuôi',desc:'Cho vật nuôi ăn 5 lần.',       stat:'fed',       target:5,  rewardGold:200, rewardItem:['feed',5]},
    {id:'q4', icon:'🧺', name:'Thu hoạch bội thu', desc:'Thu thập 5 sản phẩm từ vật nuôi (trứng, sữa, len…).', stat:'products', target:5, rewardGold:250, rewardItem:null},
    {id:'q5', icon:'🌽', name:'Vua bắp ngô',        desc:'Thu hoạch 1 cây bắp ngô.',       stat:'corn',   target:1,  rewardGold:300, rewardItem:null},
    {id:'q6', icon:'🪙', name:'Nông dân giàu có',  desc:'Kiếm tổng cộng 3.000 vàng từ bán hàng.', stat:'earned', target:3000, rewardGold:400, rewardItem:['seed_corn',2]},
    {id:'q7', icon:'✨', name:'Huyền thoại ao làng',desc:'Câu được Cá Chép Vàng Huyền Thoại.', stat:'legend', target:1, rewardGold:1000, rewardItem:null},
  ];

  const SEASONS = ['Xuân','Hạ','Thu','Đông'];
  return {CROPS, FISH, ANIMALS, ANIMAL_NAMES, ITEMS, TOOLS, QUESTS, SEASONS};
})();
