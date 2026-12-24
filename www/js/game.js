/* ===== NÔNG TRẠI PIXEL RPG — Engine chính =====
   HTML5 Canvas, pixel-art vẽ bằng code (gốc 16x16, phóng to x2, không asset ngoài). */
(function(){
'use strict';
const D = window.FARM_DATA;
const $ = id => document.getElementById(id);
const canvas = $('game'), ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const TILE = 16, WORLD_W = 44, WORLD_H = 30;
const VIEW_W = 480, VIEW_H = 272;               // toạ độ pixel "gốc" trước khi scale x2
const WORLD_PX_W = WORLD_W*TILE, WORLD_PX_H = WORLD_H*TILE;
const SAVE_KEY = 'nongtrai_pixel_rpg_v1';
const SEASON_LEN = 14, DAY_START = 360, DAY_END = 1440;

/* ---------- Bản đồ tĩnh ---------- */
const HOUSE = {x:3,y:2,w:6,h:4}, SHOP = {x:35,y:2,w:6,h:4}, BARN = {x:4,y:21,w:5,h:3};
const PASTURE = {x:3,y:20,w:14,h:9};           // hàng rào: x 3..16, y 20..28
const GATE = {x:10,y:20};
const BIN_TILE = {x:9,y:7};
const key2 = (x,y)=>x+','+y;

function inRect(x,y,r){ return x>=r.x && x<r.x+r.w && y>=r.y && y<r.y+r.h; }
function isPondTile(x,y){
  const dx=(x-37)/6.6, dy=(y-23)/6.4;
  return dx*dx+dy*dy<=1;
}
function isDockTile(x,y){ return y===23 && x>=28 && x<=32; }
const PATHS = new Set();
(function buildPaths(){
  const add=(x,y)=>PATHS.add(key2(x,y));
  for(let x=2;x<=42;x++) add(x,8);
  for(let y=5;y<=8;y++){ add(6,y); add(38,y); }
  for(let y=9;y<=20;y++) add(10,y);
  for(let x=16;x<=32;x++) add(x,23);
  for(let y=9;y<=23;y++) add(29,y);
  add(10,21); add(10,22);
})();
function isPathTile(x,y){ return PATHS.has(key2(x,y)); }
function isFenceTile(x,y){
  if(x===GATE.x && y===GATE.y) return false;
  const top=PASTURE.y, bot=PASTURE.y+PASTURE.h-1, left=PASTURE.x, right=PASTURE.x+PASTURE.w-1;
  return ((y===top||y===bot)&&x>=left&&x<=right) || ((x===left||x===right)&&y>=top&&y<=bot);
}
function isBuildingTile(x,y){ return inRect(x,y,HOUSE)||inRect(x,y,SHOP)||inRect(x,y,BARN); }
const SIGNS = [
  {x:30,y:22,label:'AO CÁ', dialog:'ao'},
  {x:12,y:19,label:'CHUỒNG', dialog:'chuong'},
  {x:33,y:7, label:'CỬA HÀNG', dialog:'shop'},
];
function signAt(x,y){ return SIGNS.find(s=>s.x===x&&s.y===y)||null; }
function hash2(x,y){ let h=(x*374761393 + y*668265263) ^ 0x5bf03635; h=(h^(h>>13))*1274126177; return ((h^(h>>16))>>>0)/4294967295; }
function mulberry(seed){ return function(){ seed|=0; seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }

/* ---------- Tạo thiên nhiên ---------- */
function natureBlocked(x,y){
  if(x<1||y<1||x>=WORLD_W-1||y>=WORLD_H-1) return true;
  if(isPondTile(x,y)||isDockTile(x,y)||isPathTile(x,y)) return true;
  if(inRect(x-1,y-1,{x:HOUSE.x,y:HOUSE.y,w:HOUSE.w+2,h:HOUSE.h+2})) return true;
  if(inRect(x-1,y-1,{x:SHOP.x,y:SHOP.y,w:SHOP.w+2,h:SHOP.h+2})) return true;
  if(inRect(x,y,{x:PASTURE.x-1,y:PASTURE.y-1,w:PASTURE.w+2,h:PASTURE.h+2})) return true;
  if(x>=4&&x<=16&&y>=9&&y<=17) return true;           // vùng ruộng chính
  if(signAt(x,y)||(x===BIN_TILE.x&&y===BIN_TILE.y)) return true;
  return false;
}
function genNature(){
  const rnd = mulberry(20261224);
  const trees=[], rocks=[];
  let tries=0;
  while(trees.length<30 && tries<900){
    tries++;
    const x=1+Math.floor(rnd()*(WORLD_W-2)), y=1+Math.floor(rnd()*(WORLD_H-2));
    if(natureBlocked(x,y)) continue;
    if(trees.some(t=>Math.abs(t.x-x)<=1&&Math.abs(t.y-y)<=1)) continue;
    trees.push({x,y,hp:3,alive:true,apple:rnd()<0.22,variant:Math.floor(rnd()*4),fruitDay:1,shake:0});
  }
  tries=0;
  while(rocks.length<12 && tries<500){
    tries++;
    const x=1+Math.floor(rnd()*(WORLD_W-2)), y=1+Math.floor(rnd()*(WORLD_H-2));
    if(natureBlocked(x,y)) continue;
    if(rocks.some(r=>r.x===x&&r.y===y)||trees.some(t=>t.x===x&&t.y===y)) continue;
    rocks.push({x,y,alive:true});
  }
  return {trees,rocks};
}

/* ---------- Trạng thái & lưu ---------- */
function rollWeatherFor(day){
  const s = SEASONS[(Math.floor((day-1)/SEASON_LEN))%4];
  if(s==='Đông') return Math.random()<0.55?'tuyết':'nắng';
  return Math.random()<0.28?'mưa':'nắng';
}
const SEASONS = D.SEASONS;
function seasonIdx(day){ return Math.floor(((day===undefined?S.day:day)-1)/SEASON_LEN)%4; }
function seasonName(day){ return SEASONS[seasonIdx(day)]; }
function dayOfSeason(day){ return (((day===undefined?S.day:day)-1)%SEASON_LEN)+1; }

let nameCounter = 0;
function spawnAnimal(type, silent){
  const def = D.ANIMALS[type];
  let name = D.ANIMAL_NAMES[nameCounter % D.ANIMAL_NAMES.length];
  nameCounter++;
  if(nameCounter > D.ANIMAL_NAMES.length) name += ' '+(Math.floor(nameCounter/D.ANIMAL_NAMES.length)+1);
  const a = {
    id:'a'+Date.now()+Math.floor(Math.random()*99999), type, name,
    x:(6+Math.random()*9)*TILE+8, y:(24+Math.random()*3)*TILE+8,
    tx:0, ty:0, wanderT:Math.random()*3, phase:Math.random()*10,
    fed:false, productReady:false, prodTimer:def.cooldown, happiness:30, moving:false,
  };
  a.tx=a.x; a.ty=a.y;
  S.animals.push(a);
  return a;
}
function defaultState(){
  const nat = genNature();
  const st = {
    v:1, gold:250, day:1, minutes:DAY_START, energy:100, maxEnergy:100,
    xp:0, level:1, tool:'hoe', selectedSeed:'wheat', weather:'nắng', sound:true,
    player:{x:8*TILE+8, y:10*TILE+8, dir:'down'},
    inv:{seed_wheat:6, seed_carrot:3, wheat:5},
    plots:{}, trees:nat.trees, rocks:nat.rocks, animals:[],
    questsClaimed:{},
    stats:{harvested:0, planted:0, fish:0, fed:0, products:0, earned:0, pumpkin:0, legend:0, chopped:0},
    npc:{x:37*TILE+8, y:9*TILE+8, tx:37*TILE+8, ty:9*TILE+8, wanderT:2, phase:0, dir:'down', lineIdx:0},
  };
  // Ruộng mẫu để người chơi học cách chơi ngay
  for(let x=6;x<=14;x++){ if(x===10) continue; for(let y=11;y<=15;y++) st.plots[key2(x,y)]={tilled:true,watered:false,crop:null,growth:0,regrowLeft:0}; }
  st.plots[key2(8,12)]={tilled:true,watered:true,crop:'carrot',growth:2,regrowLeft:0};
  st.plots[key2(9,12)]={tilled:true,watered:false,crop:'wheat',growth:1,regrowLeft:0};
  return st;
}
let S = null;
function saveGame(){
  try{ localStorage.setItem(SAVE_KEY, JSON.stringify(S)); }catch(e){}
}
function loadGame(){
  try{
    const raw = localStorage.getItem(SAVE_KEY);
    if(raw){ const p = JSON.parse(raw); if(p && p.v===1){ S = p; return true; } }
  }catch(e){}
  S = defaultState();
  // Tặng 1 con gà mái khởi nghiệp trong chuồng
  spawnAnimal('chicken');
  if(S.animals[0]) S.animals[0].name = 'Mướp';
  saveGame();
  return false;
}

/* ---------- Hỗ trợ vật phẩm / XP / năng lượng ---------- */
function invCount(id){ return S.inv[id]||0; }
function addItem(id,n){ S.inv[id]=invCount(id)+n; if(S.inv[id]<=0) delete S.inv[id]; }
function removeItem(id,n){
  if(invCount(id)<n) return false;
  addItem(id,-n); return true;
}
function xpNeed(){ return 60 + (S.level-1)*50; }
function gainXP(n){
  S.xp += n;
  while(S.xp >= xpNeed()){
    S.xp -= xpNeed(); S.level++;
    S.energy = Math.min(S.maxEnergy, S.energy+40);
    toast('⭐ LÊN CẤP '+S.level+'! Năng lượng hồi +40.', 'gold-toast');
    if(S.sound) SFX.levelup();
    burst(S.player.x, S.player.y-16, ['#ffd94d','#fff3a0','#ffb52e'], 26, 60);
  }
}
function spendEnergy(n){
  if(S.energy < n){
    toast('🥵 Hết năng lượng! Ăn gì đó trong Túi đồ (I) hoặc Ngủ qua đêm.', 'bad');
    if(S.sound) SFX.error();
    return false;
  }
  S.energy -= n;
  return true;
}
function ensureSeed(){
  if(invCount('seed_'+S.selectedSeed)>0) return;
  const owned = Object.keys(D.CROPS).filter(c=>invCount('seed_'+c)>0);
  if(owned.length) S.selectedSeed = owned[0];
}
function cycleSeed(){
  const owned = Object.keys(D.CROPS).filter(c=>invCount('seed_'+c)>0);
  if(!owned.length){ toast('🌱 Bạn không có hạt giống nào. Mở cửa hàng (B) để mua!','bad'); return; }
  let i = owned.indexOf(S.selectedSeed);
  S.selectedSeed = owned[(i+1)%owned.length];
  const c = D.CROPS[S.selectedSeed];
  toast('🌱 Đã chọn hạt: '+c.name+' (còn '+invCount('seed_'+S.selectedSeed)+')');
  if(S.sound) SFX.pop();
  updateHotbar();
}

/* ---------- Hiệu ứng: toast, chữ bay, hạt bay ---------- */
function toast(msg, cls){
  const box = $('toasts');
  while(box.children.length>=5) box.removeChild(box.firstChild);
  const d = document.createElement('div');
  d.className = 'toast'+(cls?' '+cls:'');
  d.textContent = msg;
  box.appendChild(d);
  setTimeout(()=>{ d.style.opacity='0'; d.style.transition='opacity .4s'; setTimeout(()=>d.remove(),420); }, 3800);
}
const particles=[], floaters=[];
function burst(x,y,colors,n,speed){
  for(let i=0;i<n;i++){
    const a=Math.random()*Math.PI*2, v=(0.3+Math.random()*0.7)*(speed||40);
    particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-18,life:.5+Math.random()*.5,max:.9,
      color:colors[Math.floor(Math.random()*colors.length)],size:1+Math.random()*2});
  }
}
function floatText(x,y,text,color){
  floaters.push({x,y,text,color:color||'#fff',life:1.4});
}

/* ---------- Va chạm ---------- */
function treeAt(tx,ty){ return S.trees.find(t=>t.alive&&t.x===tx&&t.y===ty)||null; }
function rockAt(tx,ty){ return S.rocks.find(r=>r.alive&&r.x===tx&&r.y===ty)||null; }
function isSolidTile(tx,ty){
  if(tx<0||ty<0||tx>=WORLD_W||ty>=WORLD_H) return true;
  if(isDockTile(tx,ty)) return false;
  if(isPondTile(tx,ty)) return true;
  if(isBuildingTile(tx,ty)) return true;
  if(isFenceTile(tx,ty)) return true;
  if(treeAt(tx,ty)) return true;
  if(rockAt(tx,ty)) return true;
  if(signAt(tx,ty)) return true;
  if(tx===BIN_TILE.x&&ty===BIN_TILE.y) return true;
  return false;
}
function canStand(px,py){
  const x0=Math.floor((px-5)/TILE), x1=Math.floor((px+5)/TILE);
  const y0=Math.floor((py-1)/TILE), y1=Math.floor((py+5)/TILE);
  for(let ty=y0;ty<=y1;ty++) for(let tx=x0;tx<=x1;tx++) if(isSolidTile(tx,ty)) return false;
  return true;
}
function playerTile(){
  return {x:Math.floor(S.player.x/TILE), y:Math.floor((S.player.y+2)/TILE)};
}
function facingTile(){
  const p=playerTile(), d=S.player.dir;
  if(d==='left') return {x:p.x-1,y:p.y};
  if(d==='right') return {x:p.x+1,y:p.y};
  if(d==='up') return {x:p.x,y:p.y-1};
  return {x:p.x,y:p.y+1};
}
function distToTilePlayer(tx,ty){
  const cx=tx*TILE+8, cy=ty*TILE+8;
  return Math.hypot(cx-S.player.x, cy-S.player.y);
}
function animalAtTile(tx,ty){
  return S.animals.find(a=>Math.floor(a.x/TILE)===tx && Math.floor(a.y/TILE)===ty) || null;
}
function nearestAnimal(maxDist){
  let best=null, bd=maxDist||28;
  for(const a of S.animals){
    const d=Math.hypot(a.x-S.player.x, a.y-S.player.y);
    if(d<bd){ bd=d; best=a; }
  }
  return best;
}
function npcTile(){ return {x:Math.floor(S.npc.x/TILE), y:Math.floor((S.npc.y+2)/TILE)}; }

/* ---------- Câu cá ---------- */
const fishing = {mode:'idle', bobber:null, biteTimer:0, biteWindow:0, fish:null, progress:0, hookPos:0.5, hookVel:0, fishPos:0.5, fishTarget:0.5, fishMoveT:0, hold:false};
function pickFish(){
  let total=0; D.FISH.forEach(f=>total+=f.weight);
  let r=Math.random()*total;
  for(const f of D.FISH){ r-=f.weight; if(r<=0) return f; }
  return D.FISH[0];
}
function startFishing(tx,ty){
  fishing.mode='waiting';
  fishing.bobber={x:tx*TILE+8, y:ty*TILE+8};
  fishing.biteTimer=2.5+Math.random()*4;
  fishing.hold=false;
  $('fishPrompt').classList.add('hidden');
  $('fishUI').classList.add('hidden');
}
function cancelFishing(msg){
  if(fishing.mode==='idle') return;
  fishing.mode='idle'; fishing.hold=false; fishing.fish=null;
  $('fishPrompt').classList.add('hidden');
  $('fishUI').classList.add('hidden');
  if(msg) toast(msg);
}
function startBattle(){
  fishing.fish = pickFish();
  fishing.mode='battle';
  fishing.progress=30; fishing.hookPos=0.42; fishing.hookVel=0;
  fishing.fishPos=0.3+Math.random()*0.4; fishing.fishTarget=fishing.fishPos; fishing.fishMoveT=0;
  $('fishPrompt').classList.add('hidden');
  $('fishUI').classList.remove('hidden');
  $('fishName').textContent = fishing.fish.icon+' '+fishing.fish.name+' đang giãy! '+'★'.repeat(fishing.fish.rarity);
  if(S.sound) SFX.splash();
}
function endBattleCaught(){
  const f=fishing.fish;
  addItem(f.id,1);
  S.stats.fish++;
  if(f.rarity>=5) S.stats.legend++;
  gainXP(10+f.rarity*8);
  if(S.sound){ SFX.win(); SFX.coin(); }
  burst(fishing.bobber.x, fishing.bobber.y, ['#7fd4ff','#fff','#ffd94d'], 22, 55);
  floatText(fishing.bobber.x, fishing.bobber.y-14, f.icon+' +'+f.sell+'🪙', '#ffd94d');
  toast('🎣 Câu được '+f.icon+' <b>'+f.name+'</b>! Bán được '+f.sell+' vàng.', 'good');
  cancelFishing();
  saveGame();
}
function updateFishing(dt){
  if(modalOpen()){ fishing.hold=false; return; }
  fishing.hold = keys.has('Space') || touchHold;
  if(fishing.mode==='waiting'){
    fishing.biteTimer-=dt;
    if(fishing.biteTimer<=0){
      fishing.mode='bite'; fishing.biteWindow=1.4;
      $('fishPrompt').classList.remove('hidden');
      if(S.sound) SFX.bite();
    }
  } else if(fishing.mode==='bite'){
    fishing.biteWindow-=dt;
    if(fishing.biteWindow<=0){
      cancelFishing('💨 Cá chạy mất rồi… Kiên nhẫn chờ dấu ❗ lần sau nhé!');
      if(S.sound) SFX.splash();
    }
  } else if(fishing.mode==='battle'){
    const f=fishing.fish;
    // Cá bơi ngẫu nhiên
    fishing.fishMoveT-=dt;
    if(fishing.fishMoveT<=0){
      fishing.fishTarget=0.15+Math.random()*0.7;
      fishing.fishMoveT=0.6+Math.random()*0.9;
    }
    const fSpeed=0.35+f.rarity*0.09;
    fishing.fishPos += Math.sign(fishing.fishTarget-fishing.fishPos)*Math.min(Math.abs(fishing.fishTarget-fishing.fishPos), fSpeed*dt);
    // Phao: giữ thì nổi lên, thả thì chìm xuống
    fishing.hookVel += (fishing.hold?2.7:-2.3)*dt;
    fishing.hookVel *= Math.pow(0.12, dt); // giảm chấn
    fishing.hookPos += fishing.hookVel*dt;
    if(fishing.hookPos<0){fishing.hookPos=0;fishing.hookVel=0;}
    if(fishing.hookPos>1){fishing.hookPos=1;fishing.hookVel=0;}
    const zone=f.zone/100;
    const inZone = Math.abs(fishing.hookPos-fishing.fishPos) <= zone/2;
    const rate = Math.max(10, 27-f.rarity*3.2);
    fishing.progress += (inZone?rate:-12)*dt;
    if(fishing.progress>=100){ fishing.progress=100; renderFishUI(); endBattleCaught(); return; }
    if(fishing.progress<=0){
      fishing.progress=0; renderFishUI();
      if(S.sound) SFX.error();
      cancelFishing('🪝 Đứt lưỡi câu! Cá '+f.name+' thoát rồi. Thử lại nào!');
      return;
    }
    renderFishUI();
  }
}
function renderFishUI(){
  const f=fishing.fish; if(!f) return;
  const zoneEl=$('fishZone'), fishEl=$('fishIcon'), hookEl=$('hookIcon');
  const bottom=Math.max(0,(fishing.fishPos - f.zone/200))*100;
  zoneEl.style.bottom=bottom+'%';
  zoneEl.style.height=f.zone+'%';
  fishEl.style.bottom=(fishing.fishPos*100)+'%';
  fishEl.textContent=f.icon;
  hookEl.style.bottom=(fishing.hookPos*100)+'%';
  $('fishProgressFill').style.width=fishing.progress+'%';
}

/* ---------- Tương tác chính ---------- */
let dialogCallback=null;
function showDialog(title,text,cb,btnText){
  $('dialogTitle').textContent=title;
  $('dialogText').textContent=text;
  $('dialogOk').textContent=btnText||'👌 Hiểu rồi!';
  dialogCallback=cb||null;
  openModal('dialogModal');
}
const NPC_LINES=[
  'Chào cháu! Ta là Ông Tư, chủ cửa hàng này. Muốn mua hạt giống hay vật nuôi cứ ghé ta.',
  'Mẹo làm nông: cuốc đất tối màu rồi gieo hạt, phải TƯỚI hôm đó thì đêm cây mới lớn. Trời mưa là trời thay cháu tưới đó!',
  'Ao ở phía đông nam có nhiều cá ngon. Chọn Cần câu, ra bờ bến mà thả câu. Thấy dấu ❗ là cá cắn đấy, nhấn thật nhanh!',
  'Gà của cháu ở chuồng phía tây nam. Cho ăn lúa mì hoặc cà rốt nhé, no bụng là đẻ trứng ngay.',
  'Mùa Đông ao đóng băng, câu cá không được đâu. Tranh thủ mùa Xuân/Hạ/Thu mà kiếm tiền cháu nhé!',
  'Bí ngô lâu lớn (7 ngày) nhưng bán được 230 vàng một quả. Đầu tư dài hạn đáng lắm!',
];
function doSleep(auto){
  cancelFishing();
  if(S.sound) SFX.sleep();
  const seasonBefore=seasonName();
  const isWinter = seasonBefore==='Đông';
  if(S.weather==='mưa'){
    Object.values(S.plots).forEach(p=>{ if(p.tilled) p.watered=true; });
  }
  let grew=0, thirsty=0, readyCount=0;
  Object.values(S.plots).forEach(p=>{
    if(p.crop){
      const def=D.CROPS[p.crop];
      if(!isWinter && p.watered && p.growth<def.days){ p.growth++; grew++; }
      if(!isWinter && !p.watered && p.growth<def.days) thirsty++;
      if(p.growth>=def.days) readyCount++;
    }
    p.watered=false;
  });
  // Vật nuôi: con đã ăn hôm qua sẽ cho sản phẩm
  let products=0;
  S.animals.forEach(a=>{
    if(a.fed && !a.productReady){ a.productReady=true; a.prodTimer=D.ANIMALS[a.type].cooldown; products++; }
    if(a.fed){ a.happiness=Math.min(100,a.happiness+4); }
    else { a.happiness=Math.max(0,a.happiness-6); }
    a.fed=false;
  });
  S.day++; S.minutes=DAY_START; S.energy=S.maxEnergy;
  S.weather=rollWeatherFor(S.day);
  if(S.weather==='mưa') Object.values(S.plots).forEach(p=>{ if(p.tilled) p.watered=true; });
  const seasonAfter=seasonName();
  let msg='🌅 Ngày '+S.day+' · Mùa '+seasonAfter+' ngày '+dayOfSeason()+'. '+weatherText(S.weather)+'. ';
  if(isWinter) msg+='Hôm qua là Đông băng giá nên cây ngừng lớn. ';
  else if(grew) msg+='🌱 '+grew+' cây lớn lên trong đêm. ';
  if(thirsty) msg+='💧 '+thirsty+' cây khát nước (chưa tưới). ';
  if(readyCount) msg+='🧺 Có '+readyCount+' cây đã chín, thu hoạch đi nào! ';
  if(products) msg+='🐄 '+products+' vật nuôi đã cho sản phẩm. ';
  if(seasonAfter!==seasonBefore) msg+='🍂 MÙA MỚI: '+seasonAfter+'!';
  toast(msg,'gold-toast');
  closeAllModals();
  saveGame();
  updateSide();
}
function weatherText(w){
  if(w==='mưa') return '🌧️ Trời mưa — đất đã được tưới ẩm';
  if(w==='tuyết') return '❄️ Tuyết rơi trắng xoá';
  return '☀️ Trời nắng đẹp';
}

function harvestCrop(tx,ty,plot){
  const def=D.CROPS[plot.crop];
  if(!spendEnergy(1)) return false;
  const qty=def.yieldQty;
  addItem(plot.crop, qty);
  S.stats.harvested+=qty;
  if(plot.crop==='pumpkin') S.stats.pumpkin++;
  gainXP(8+def.days*2);
  const cx=tx*TILE+8, cy=ty*TILE+8;
  burst(cx,cy-4,[def.color,'#7ddb4a','#ffffff'],16,45);
  floatText(cx,cy-12,'+'+qty+' '+def.icon, def.color);
  if(S.sound) SFX.harvest();
  if(def.regrow && plot.regrowLeft>0){
    plot.regrowLeft--; plot.growth=Math.max(1,def.days-2); plot.watered=false;
    toast('🧺 Thu được '+qty+' '+def.name+'! Cây sẽ ra quả đợt '+((def.regrow-plot.regrowLeft)+1)+' nữa.', 'good');
  } else {
    plot.crop=null; plot.growth=0; plot.regrowLeft=0; plot.watered=false;
    toast('🧺 Thu hoạch '+qty+' '+def.name+'! ('+def.icon+')', 'good');
  }
  saveGame(); updateSide();
  return true;
}

function feedAnimal(a){
  const def=D.ANIMALS[a.type];
  if(a.productReady){
    toast('🖐️ '+a.name+' đang có '+def.productIcon+' '+def.productName+' — dùng Tay ✋ để thu trước nhé!');
    return;
  }
  let food=null;
  if(invCount('wheat')>0) food='wheat';
  else if(invCount('carrot')>0) food='carrot';
  else if(invCount('feed')>0) food='feed';
  if(!food){
    toast('🌾 Không có thức ăn! Trồng lúa mì/cà rốt hoặc mua Thức ăn ở cửa hàng.','bad');
    if(S.sound) SFX.error();
    return;
  }
  if(a.fed){
    toast('🐔 '+a.name+' đang ăn rồi, chờ '+def.productName.toLowerCase()+' nhé (~'+Math.ceil(a.prodTimer)+' giây).');
    return;
  }
  removeItem(food,1);
  a.fed=true; a.productReady=false; a.prodTimer=def.cooldown;
  a.happiness=Math.min(100,a.happiness+10);
  S.stats.fed++;
  gainXP(6);
  burst(a.x,a.y-10,['#ff6b9d','#ffd94d'],10,30);
  floatText(a.x,a.y-16,'❤️ '+a.name, '#ff6b9d');
  if(S.sound) SFX.eat();
  toast('🌾 '+a.name+' ('+def.name+') ăn no rồi! Khoảng '+def.cooldown+' giây nữa sẽ có '+def.productIcon+'.','good');
  saveGame(); updateSide();
}

function collectAnimal(a){
  const def=D.ANIMALS[a.type];
  if(a.productReady){
    const lucky = a.happiness>=75 && Math.random()<0.5;
    const qty = lucky?2:1;
    addItem(def.product, qty);
    S.stats.products+=qty;
    a.productReady=false;
    gainXP(8);
    burst(a.x,a.y-10,[def.productIcon===''?'#fff':'#ffd94d','#ffffff'],12,35);
    floatText(a.x,a.y-16,def.productIcon+' +'+qty, '#ffd94d');
    if(S.sound) SFX.harvest();
    toast('🧺 Thu được '+qty+' '+def.productName+' từ '+a.name+'!'+(lucky?' (May mắn x2 vì '+a.name+' rất hạnh phúc 🍀)':''), 'good');
    saveGame(); updateSide();
    return true;
  }
  // Vuốt ve
  a.happiness=Math.min(100,a.happiness+8);
  burst(a.x,a.y-12,['#ff6b9d'],8,25);
  floatText(a.x,a.y-16,'❤️ +1','#ff6b9d');
  if(S.sound) SFX.pop();
  toast('✋ '+a.name+' thích quá! Độ hạnh phúc '+a.happiness+'%. Hạnh phúc cao → thu hoạch x2 may mắn.');
  updateSide();
  return true;
}

function useToolAt(tx,ty){
  if(!modalOpen()){ /* tương tác được */ } else return;
  if(fishing.mode==='battle') return;
  if(fishing.mode==='bite'){ startBattle(); return; }
  if(fishing.mode==='waiting'){ cancelFishing('🎣 Thu cần câu.'); return; }
  if(tx<0||ty<0||tx>=WORLD_W||ty>=WORLD_H) return;

  // --- Đối tượng đặc biệt ---
  const nt=npcTile();
  if(tx===nt.x&&ty===nt.y){
    if(Math.hypot(S.npc.x-S.player.x,S.npc.y-S.player.y)>48){ toast('🚶 Đến gần Ông Tư rồi hãy nói chuyện nhé.'); return; }
    S.npc.lineIdx=(S.npc.lineIdx||0)%NPC_LINES.length;
    showDialog('💬 Ông Tư — Chủ cửa hàng', NPC_LINES[S.npc.lineIdx]);
    S.npc.lineIdx++;
    return;
  }
  const sign=signAt(tx,ty);
  if(sign){
    if(distToTilePlayer(tx,ty)>56){ toast('🚶 Đến gần biển báo rồi hãy đọc.'); return; }
    if(sign.dialog==='ao') showDialog('🎣 Bờ ao','Chọn Cần câu (phím 6), đứng ở bến gỗ rồi dùng vào mặt nước. Cá cắn sẽ hiện ❗ — nhấn Space/click thật nhanh rồi giữ để kéo phao vào vùng xanh!');
    else if(sign.dialog==='chuong') showDialog('🐄 Chuồng trại','Gà, bò, cừu, heo sống sau hàng rào này. Qua cổng ở giữa hàng rào phía bắc. Chọn Cho ăn (7) rồi chạm vào con vật. Sản phẩm xuất hiện thì dùng Tay (4) để thu!');
    else if(sign.dialog==='shop') showDialog('🏪 Cửa hàng Ông Tư','Bấm cửa hàng để mua hạt giống, vật nuôi và thức ăn. Bán nông sản trong Túi đồ (I).');
    return;
  }
  if(tx===BIN_TILE.x&&ty===BIN_TILE.y){ if(distToTilePlayer(tx,ty)>56){ toast('🚶 Đến gần thùng bán hàng rồi hãy mở.'); return; } openModal('inventoryModal'); renderInventory(); return; }
  if(inRect(tx,ty,SHOP)){ if(Math.hypot((SHOP.x+3)*TILE+8-S.player.x,(SHOP.y+4)*TILE+8-S.player.y)>80){ toast('🚶 Đến trước cửa cửa hàng đã nhé.'); return; } if(S.tool==='hand') openShop('seeds'); else toast('🏪 Đây là cửa hàng Ông Tư. Dùng Tay ✋ hoặc phím B để vào mua sắm.'); return; }
  if(inRect(tx,ty,HOUSE)){ if(Math.hypot((HOUSE.x+3)*TILE+8-S.player.x,(HOUSE.y+4)*TILE+8-S.player.y)>80){ toast('🚶 Đến trước cửa nhà đã nhé.'); return; } if(S.tool==='hand') showDialog('🏠 Nhà của bạn','Ngủ một giấc đến sáng mai: cây lớn 1 ngày, hồi đầy năng lượng, vật nuôi đói trở lại.', ()=>doSleep(false), '🛏️ Ngủ ngay'); else toast('🏠 Nhà của bạn. Dùng Tay ✋ vào cửa để ngủ.'); return; }
  if(inRect(tx,ty,BARN)){ if(Math.hypot((BARN.x+2)*TILE+8-S.player.x,(BARN.y+BARN.h)*TILE+8-S.player.y)>88){ toast('🚶 Đến cạnh chuồng trại đã nhé.'); return; } showDialog('🐄 Chuồng bò','Đây là chuồng trại. Vật nuôi cần được cho ăn mỗi ngày để cho sản phẩm. Hạnh phúc cao giúp thu hoạch gấp đôi!', ()=>openShop('animals'), '🐮 Mua thêm vật nuôi'); return; }

  // Tầm với (mở rộng cho click chuột/cảm ứng)
  if(distToTilePlayer(tx,ty)>62 && !(S.tool==='rod'&&isPondTile(tx,ty))){
    // vẫn cho dùng nếu là động vật gần người chơi
    const aNear=nearestAnimal(30);
    if(!((S.tool==='feed'||S.tool==='hand')&&aNear)) {
      toast('🚶 Xa quá! Đến gần rồi hãy dùng dụng cụ.');
      return;
    }
  }

  const tree=treeAt(tx,ty), rock=rockAt(tx,ty);
  const plot=S.plots[key2(tx,ty)];
  const animal = animalAtTile(tx,ty) || (((S.tool==='feed'||S.tool==='hand'))?nearestAnimal(30):null);

  switch(S.tool){
    case 'hoe': {
      if(isPondTile(tx,ty)||isDockTile(tx,ty)){ toast('🌊 Đất dưới nước cuốc không được đâu!','bad'); return; }
      if(isPathTile(tx,ty)){ toast('🛤️ Đường đi thì khỏi cuốc nhé.','bad'); return; }
      if(inRect(tx,ty,PASTURE)){ toast('🐄 Trong chuồng thì để vật nuôi đi lại, đừng cuốc.','bad'); return; }
      if(isBuildingTile(tx,ty)||isFenceTile(tx,ty)||tree||rock){ toast('⛏️ Ô này có vật cản, không cuốc được.','bad'); return; }
      if(plot&&plot.tilled){ toast('⛏️ Đất ở đây đã cuốc rồi. Gieo hạt (3) hoặc tưới (2) nhé.'); return; }
      if(!spendEnergy(2)) return;
      S.plots[key2(tx,ty)]={tilled:true,watered:false,crop:null,growth:0,regrowLeft:0};
      burst(tx*TILE+8,ty*TILE+8,['#8a5a33','#654023','#a9743b'],10,35);
      actionAnim=0.25;
      if(S.sound) SFX.hoe();
      saveGame();
      break;
    }
    case 'water': {
      if(!plot||!plot.tilled){ toast('💧 Chưa có đất cuốc ở đây. Dùng Cuốc (1) trước nhé.','bad'); return; }
      if(plot.watered){ toast('💧 Đất đã ẩm ướt rồi.'); return; }
      if(!spendEnergy(1)) return;
      plot.watered=true;
      burst(tx*TILE+8,ty*TILE+6,['#5db9f5','#9fdcff','#3d8fd1'],14,40);
      actionAnim=0.25;
      if(S.sound) SFX.water();
      saveGame();
      break;
    }
    case 'seed': {
      ensureSeed();
      if(!plot||!plot.tilled){ toast('🌱 Phải cuốc đất trước khi gieo!','bad'); return; }
      if(plot.crop){ toast('🌱 Ô này đã có cây rồi.'); return; }
      if(invCount('seed_'+S.selectedSeed)<=0){
        toast('🌱 Hết hạt '+D.CROPS[S.selectedSeed].name+'! Mở cửa hàng (B) mua thêm.','bad');
        if(S.sound) SFX.error(); return;
      }
      if(!spendEnergy(1)) return;
      removeItem('seed_'+S.selectedSeed,1);
      const def=D.CROPS[S.selectedSeed];
      plot.crop=S.selectedSeed; plot.growth=0; plot.watered=false; plot.regrowLeft=def.regrow||0;
      S.stats.planted++;
      gainXP(3);
      floatText(tx*TILE+8,ty*TILE,'🌱', '#7ddb4a');
      actionAnim=0.25;
      if(S.sound) SFX.seed();
      saveGame(); updateHotbar();
      break;
    }
    case 'hand': {
      if(plot&&plot.crop){
        const def=D.CROPS[plot.crop];
        if(plot.growth>=def.days){ harvestCrop(tx,ty,plot); actionAnim=0.3; return; }
        toast('🌱 '+def.name+' còn lớn nữa ('+plot.growth+'/'+def.days+' ngày)'+(plot.watered?' — đã tưới hôm nay, ngủ sẽ lớn thêm.':' — nhớ TƯỚI hôm nay nhé!'));
        return;
      }
      if(tree&&tree.apple){
        if(seasonName()==='Đông'){ toast('🍎 Cây táo mùa đông trụi lá, không có quả.'); return; }
        if(S.day>=tree.fruitDay){
          if(!spendEnergy(1)) return;
          addItem('apple',2); tree.fruitDay=S.day+2;
          gainXP(5);
          burst(tree.x*TILE+8,tree.y*TILE-6,['#ff4d4d','#ff8a8a'],12,35);
          floatText(tree.x*TILE+8,tree.y*TILE-10,'🍎 +2','#ff6b6b');
          if(S.sound) SFX.harvest();
          toast('🍎 Hái được 2 quả táo giòn ngọt!','good');
          saveGame(); return;
        }
        toast('🍎 Táo chưa chín. Chờ vài hôm nữa nhé.');
        return;
      }
      if(rock){
        if(!spendEnergy(2)) return;
        rock.alive=false;
        const n=1+Math.floor(Math.random()*2);
        addItem('stone',n);
        gainXP(4);
        burst(rock.x*TILE+8,rock.y*TILE+6,['#9aa3ad','#c8d0d8'],14,45);
        floatText(rock.x*TILE+8,rock.y*TILE-4,'+'+n+' 🪨','#cfd8dc');
        if(S.sound) SFX.chop();
        toast('🪨 Nhặt được '+n+' viên đá. Bán trong Túi đồ được 5 vàng/viên.','good');
        saveGame(); return;
      }
      if(animal){ collectAnimal(animal); actionAnim=0.3; return; }
      if(plot&&plot.tilled){ toast('✋ Ô đất trống. Chọn Gieo hạt (3) để trồng cây.'); return; }
      toast('✋ Tay không ở đây trống trơn. Thu hoạch khi cây chín, nhặt táo/đá, vuốt ve vật nuôi!');
      break;
    }
    case 'axe': {
      if(!tree){ toast('🪓 Không có cây ở đây. Tìm cây xanh rồi chặt lấy gỗ.','bad'); return; }
      if(!spendEnergy(4)) return;
      tree.hp--; tree.shake=0.4;
      addItem('wood',1);
      S.stats.chopped++;
      gainXP(3);
      burst(tree.x*TILE+8,tree.y*TILE-4,['#8a5a33','#5da244','#c9a86a'],12,45);
      floatText(tree.x*TILE+8,tree.y*TILE-12,'🪵 +1','#c9a86a');
      actionAnim=0.3;
      if(S.sound) SFX.chop();
      if(tree.hp<=0){
        tree.alive=false;
        addItem('wood',2);
        gainXP(8);
        burst(tree.x*TILE+8,tree.y*TILE-10,['#5da244','#8a5a33','#7ddb4a'],26,60);
        toast('🪓 Đốn xong cây! +3 gỗ. (Gốc cây sẽ mục theo thời gian)','good');
        if(S.sound) SFX.harvest();
      } else {
        toast('🪓 Cây còn '+tree.hp+' nhát rìu nữa… (+1 gỗ)');
      }
      saveGame();
      break;
    }
    case 'rod': {
      if(seasonName()==='Đông'&&isPondTile(tx,ty)){ toast('❄️ Ao đóng băng rồi, câu cá phải chờ xuân sang!','bad'); return; }
      if(!isPondTile(tx,ty)||isDockTile(tx,ty)){ toast('🎣 Phải thả câu xuống mặt nước (đứng ở bờ ao/bến gỗ).','bad'); return; }
      // Kiểm tra người chơi đang ở bờ
      const pt=playerTile();
      let near=false;
      for(let dy=-2;dy<=2&&!near;dy++) for(let dx=-2;dx<=2&&!near;dx++){
        if(isPondTile(pt.x+dx,pt.y+dy)&&!isDockTile(pt.x+dx,pt.y+dy)) near=true;
      }
      if(!near){ toast('🚶 Chưa tới bờ ao! Đi bộ ra bến gỗ phía đông nam đã.','bad'); return; }
      if(!spendEnergy(2)) return;
      startFishing(tx,ty);
      if(S.sound) SFX.splash();
      toast('🎣 Đã thả câu… chờ cá cắn. Đừng di chuyển nhé!');
      break;
    }
    case 'feed': {
      if(animal){ feedAnimal(animal); actionAnim=0.3; return; }
      toast('🌾 Đến gần vật nuôi trong chuồng rồi hãy cho ăn.','bad');
      break;
    }
  }
}
function useToolFacing(){
  const t=facingTile();
  useToolAt(t.x,t.y);
}

/* ---------- Cập nhật ---------- */
const keys=new Set();
let touchHold=false, joyVec={x:0,y:0};
let walkPhase=0, isMoving=false, actionAnim=0;
let cam={x:0,y:0};
let saveTimer=0;

function updatePlayer(dt){
  if(modalOpen()) return;
  let vx=0, vy=0;
  if(keys.has('KeyA')||keys.has('ArrowLeft')) vx-=1;
  if(keys.has('KeyD')||keys.has('ArrowRight')) vx+=1;
  if(keys.has('KeyW')||keys.has('ArrowUp')) vy-=1;
  if(keys.has('KeyS')||keys.has('ArrowDown')) vy+=1;
  vx+=joyVec.x; vy+=joyVec.y;
  const mag=Math.hypot(vx,vy);
  if((fishing.mode!=='idle')&&mag>0.2){ cancelFishing('🎣 Thu cần câu.'); return; }
  if(mag>0.05){
    const speed=(keys.has('ShiftLeft')||keys.has('ShiftRight'))?88:64;
    const nx=vx/mag*speed*dt, ny=vy/mag*speed*dt;
    if(Math.abs(vx)>Math.abs(vy)) S.player.dir=vx<0?'left':'right';
    else S.player.dir=vy<0?'up':'down';
    if(canStand(S.player.x+nx,S.player.y)) S.player.x+=nx;
    if(canStand(S.player.x,S.player.y+ny)) S.player.y+=ny;
    S.player.x=Math.max(8,Math.min(WORLD_PX_W-8,S.player.x));
    S.player.y=Math.max(8,Math.min(WORLD_PX_H-6,S.player.y));
    isMoving=true; walkPhase+=dt*11;
  } else isMoving=false;
}
function updateAnimal(a,dt){
  const def=D.ANIMALS[a.type];
  a.phase+=dt*(a.moving?9:3);
  if(a.fed&&!a.productReady){
    a.prodTimer-=dt;
    if(a.prodTimer<=0){
      a.productReady=true;
      floatText(a.x,a.y-16,def.productIcon,'#ffd94d');
      toast(def.productIcon+' '+a.name+' đã cho '+def.productName.toLowerCase()+'! Dùng Tay ✋ ra thu nhé.','good');
      if(S.sound) SFX.pop();
    }
  }
  a.wanderT-=dt;
  if(a.wanderT<=0){
    a.wanderT=2+Math.random()*4;
    // Mục tiêu trong chuồng, tránh nhà kho
    for(let tries=0;tries<8;tries++){
      const tx=(4+Math.random()*12)*TILE+8, ty=(21+Math.random()*7)*TILE+8;
      if(tx>BARN.x*TILE&&tx<(BARN.x+BARN.w)*TILE&&ty>BARN.y*TILE&&ty<(BARN.y+BARN.h)*TILE) continue;
      a.tx=tx; a.ty=ty; break;
    }
  }
  const dx=a.tx-a.x, dy=a.ty-a.y, d=Math.hypot(dx,dy);
  if(d>3){
    const sp=a.type==='chicken'?15:11;
    const nx=a.x+dx/d*sp*dt, ny=a.y+dy/d*sp*dt;
    if(!isSolidTile(Math.floor(nx/TILE),Math.floor((ny+2)/TILE))||true){ a.x=nx; a.y=ny; }
    a.moving=true;
  } else a.moving=false;
}
function updateNPC(dt){
  const n=S.npc; n.phase+=dt*7;
  n.wanderT-=dt;
  if(n.wanderT<=0){
    n.wanderT=3+Math.random()*4;
    n.tx=(34+Math.random()*7)*TILE+8; n.ty=(8+Math.random()*2)*TILE+8;
  }
  const dx=n.tx-n.x, dy=n.ty-n.y, d=Math.hypot(dx,dy);
  if(d>4){
    const sp=12;
    n.x+=dx/d*sp*dt; n.y+=dy/d*sp*dt;
    n.dir=Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down');
  }
}
function update(dt){
  // Thời gian
  if(!modalOpen()){
    S.minutes+=dt*3;
    if(S.minutes>=DAY_END){
      toast('🌙 Quá khuya rồi, bạn gục xuống ngủ luôn…','bad');
      doSleep(true);
    }
  }
  updatePlayer(dt);
  S.animals.forEach(a=>updateAnimal(a,dt));
  updateNPC(dt);
  S.trees.forEach(t=>{ if(t.shake>0) t.shake-=dt; });
  updateFishing(dt);
  if(actionAnim>0) actionAnim-=dt;
  // Hạt bay
  for(let i=particles.length-1;i>=0;i--){
    const p=particles[i]; p.life-=dt;
    if(p.life<=0){ particles.splice(i,1); continue; }
    p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=55*dt;
  }
  for(let i=floaters.length-1;i>=0;i--){
    const f=floaters[i]; f.life-=dt; f.y-=14*dt;
    if(f.life<=0) floaters.splice(i,1);
  }
  saveTimer+=dt;
  if(saveTimer>12){ saveTimer=0; saveGame(); }
}

/* ---------- Vẽ thế giới ---------- */
function nightFactor(){
  const m=S.minutes;
  if(m<390) return 0.12*(1-(m-360)/30);
  if(m<1050) return 0;
  if(m<1200) return (m-1050)/150*0.25;
  return 0.25+Math.min(1,(m-1200)/240)*0.2;
}
const GRASS={
  'Xuân':['#69b84a','#63b044','#72c053'],
  'Hạ':['#5da244','#57a03e','#65ad4a'],
  'Thu':['#8ca64c','#97a34d','#809c46'],
  'Đông':['#e2eff5','#d8e8ef','#eaf4f9'],
};
function drawGrassVariant(x,y){
  const pal=GRASS[seasonName()];
  const h=hash2(x,y);
  ctx.fillStyle=pal[Math.floor(h*3)%3];
  ctx.fillRect(0,0,TILE,TILE);
  if(seasonName()!=='Đông'&&h<0.16){
    ctx.fillStyle=seasonName()==='Thu'?'#b07a2e':'#3e7a2c';
    const gx=3+Math.floor(h*40)%9, gy=10;
    ctx.fillRect(gx,gy,1,4); ctx.fillRect(gx+3,gy-1,1,5); ctx.fillRect(gx+6,gy,1,4);
  }
  if(h>0.93&&seasonName()==='Xuân'){ ctx.fillStyle='#ff8fb3'; ctx.fillRect(7,6,2,2); ctx.fillStyle='#ffd94d'; ctx.fillRect(7,6,1,1); }
  if(h>0.93&&seasonName()==='Hạ'){ ctx.fillStyle='#fff'; ctx.fillRect(7,6,2,2); }
}
function drawCrop(tx,ty,plot,t){
  const def=D.CROPS[plot.crop]; if(!def) return;
  const cx=8, by=14;
  const mature=plot.growth>=def.days;
  const stage=mature?3:Math.min(2,plot.growth);
  ctx.fillStyle='#2c6e1d';
  if(stage===0){
    ctx.fillStyle='#5d3a17';
    ctx.fillRect(cx-3,by-3,2,2); ctx.fillRect(cx+2,by-4,2,2); ctx.fillRect(cx,by-1,2,2);
    return;
  }
  if(stage===1){
    ctx.fillStyle='#4c9a34';
    ctx.fillRect(cx-1,by-6,2,6);
    ctx.fillRect(cx-4,by-7,3,2); ctx.fillRect(cx+2,by-7,3,2);
    return;
  }
  // Lá xanh từ giai đoạn 2
  ctx.fillStyle='#3e8a2c';
  ctx.beginPath(); ctx.arc(cx-3,by-6,4,0,7); ctx.arc(cx+3,by-5,4,0,7); ctx.arc(cx,by-9,4.5,0,7); ctx.fill();
  ctx.fillStyle='#57b53e';
  ctx.beginPath(); ctx.arc(cx-2,by-8,3,0,7); ctx.arc(cx+3,by-8,2.5,0,7); ctx.fill();
  if(!mature){ if(stage===2){ ctx.fillStyle=def.color; ctx.globalAlpha=0.5; ctx.fillRect(cx-1,by-12,2,3); ctx.globalAlpha=1; } return; }
  // Quả chín theo loại
  ctx.fillStyle=def.color;
  switch(plot.crop){
    case 'wheat':
      ctx.strokeStyle='#e8c33c'; ctx.lineWidth=1;
      for(let i=-1;i<=1;i++){ ctx.beginPath(); ctx.moveTo(cx+i*3,by); ctx.lineTo(cx+i*4,by-13); ctx.stroke();
        ctx.fillRect(cx+i*4-1,by-15,2,3); }
      break;
    case 'carrot':
      ctx.fillStyle='#ff8c2e';
      ctx.beginPath(); ctx.moveTo(cx-3,by-6); ctx.lineTo(cx+3,by-6); ctx.lineTo(cx,by+1); ctx.closePath(); ctx.fill();
      ctx.fillStyle='#c96a12'; ctx.fillRect(cx-2,by-5,4,1); break;
    case 'potato':
      ctx.fillStyle='#c9a05e'; ctx.fillRect(cx-4,by-3,3,3); ctx.fillRect(cx+1,by-3,3,3); ctx.fillRect(cx-1,by-5,3,3); break;
    case 'tomato':
      ctx.fillStyle='#e8442e';
      [[-4,-8],[3,-10],[0,-5],[5,-5]].forEach(p=>{ ctx.beginPath(); ctx.arc(cx+p[0],by+p[1],2.4,0,7); ctx.fill(); });
      break;
    case 'strawberry':
      ctx.fillStyle='#ff4d6d';
      [[-4,-5],[4,-6],[0,-3]].forEach(p=>{ ctx.beginPath(); ctx.arc(cx+p[0],by+p[1],2,0,7); ctx.fill(); });
      ctx.fillStyle='#ffe29a'; ctx.fillRect(cx-1,by-6,1,1); break;
    case 'pumpkin':
      ctx.fillStyle='#ff8c1a';
      ctx.beginPath(); ctx.ellipse(cx,by-4,6,5,0,0,7); ctx.fill();
      ctx.fillStyle='#e06f08'; ctx.fillRect(cx-1,by-8,2,5); ctx.fillRect(cx-4,by-9,2,1); ctx.fillRect(cx+3,by-9,2,1);
      ctx.fillStyle='#2c6e1d'; ctx.fillRect(cx-1,by-11,2,3); break;
  }
}
function drawTree(tr,t){
  const x=tr.x*TILE+8, y=tr.y*TILE+15;
  const shx=tr.shake>0?Math.sin(t*40)*1.5:0;
  ctx.save(); ctx.translate(shx,0);
  ctx.fillStyle='rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(x,y,7,3,0,0,7); ctx.fill();
  if(!tr.alive){
    ctx.fillStyle='#8a5a33'; ctx.fillRect(x-3,y-5,6,5);
    ctx.fillStyle='#a9743b'; ctx.fillRect(x-3,y-5,6,2);
    ctx.restore(); return;
  }
  ctx.fillStyle='#6e451d'; ctx.fillRect(x-2,y-9,4,9);
  ctx.fillStyle='#8a5a33'; ctx.fillRect(x-2,y-9,1,9);
  const season=seasonName();
  if(season==='Đông'){
    ctx.strokeStyle='#5d4a26'; ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.moveTo(x,y-8); ctx.lineTo(x-6,y-16); ctx.moveTo(x,y-8); ctx.lineTo(x+6,y-17); ctx.moveTo(x,y-9); ctx.lineTo(x,y-18); ctx.stroke();
    ctx.fillStyle='#fff'; ctx.fillRect(x-6,y-18,4,2); ctx.fillRect(x+3,y-19,4,2);
  } else {
    const palettes={
      'Xuân': tr.variant===3?['#ffb7d5','#ff9ec7','#ffc9de']:['#3e8a2c','#57b53e','#2c6e1d'],
      'Hạ':['#2c6e1d','#3e8a2c','#1e5512'],
      'Thu':[['#e07a1e','#ef9a3c','#c95f10'],['#d63c2e','#ef6a4a','#b02a1e'],['#e8b93c','#f2cd5e','#d69a1a'],['#c95f10','#e07a1e','#a34d08']][tr.variant],
    };
    const pal=palettes[season]||palettes['Hạ'];
    ctx.fillStyle=pal[2]; ctx.beginPath(); ctx.arc(x-5,y-15,6,0,7); ctx.arc(x+5,y-15,6,0,7); ctx.arc(x,y-20,7,0,7); ctx.fill();
    ctx.fillStyle=pal[0]; ctx.beginPath(); ctx.arc(x-4,y-16,5,0,7); ctx.arc(x+4,y-16,5,0,7); ctx.arc(x,y-21,5.5,0,7); ctx.fill();
    ctx.fillStyle=pal[1]; ctx.beginPath(); ctx.arc(x-2,y-19,3.5,0,7); ctx.arc(x+3,y-18,3,0,7); ctx.fill();
    if(tr.apple&&S.day>=tr.fruitDay&&season!=='Đông'){
      ctx.fillStyle='#ff2e2e';
      [[-6,-15],[5,-19],[0,-13],[7,-13],[-2,-22]].forEach(p=>ctx.fillRect(x+p[0],y+p[1],2,2));
    }
  }
  ctx.restore();
}
function drawRock(r){
  if(!r.alive) return;
  const x=r.x*TILE+8, y=r.y*TILE+13;
  ctx.fillStyle='rgba(0,0,0,0.16)'; ctx.beginPath(); ctx.ellipse(x,y+2,7,2.5,0,0,7); ctx.fill();
  ctx.fillStyle='#8d99a6'; ctx.fillRect(x-6,y-3,12,6);
  ctx.fillStyle='#aeb9c4'; ctx.fillRect(x-4,y-6,8,4);
  ctx.fillStyle='#6f7b88'; ctx.fillRect(x+1,y-5,2,2); ctx.fillRect(x-5,y-1,3,2);
}
function drawFenceTile(x,y){
  const px=0, py=0;
  ctx.fillStyle='#8a5a33';
  ctx.fillRect(px+7,py+3,2,10);
  ctx.fillStyle='#a9743b';
  const left=isFenceTile(x-1,y), right=isFenceTile(x+1,y), up=isFenceTile(x,y-1), down=isFenceTile(x,y+1);
  if(left||right) { ctx.fillRect(Math.min(px+ (left?0:8), px+8),py+5, (left&&right)?16:8,2); ctx.fillRect(px+(left?0:8),py+10,(left&&right)?16:8,2); }
  if(up||down){ ctx.fillRect(px+7,py+(up?0:8),2,(up&&down)?16:8); }
  ctx.fillStyle='#6e451d'; ctx.fillRect(px+7,py+3,2,2);
}
function drawBuilding(r,kind,t){
  const x=r.x*TILE, y=r.y*TILE, w=r.w*TILE, h=r.h*TILE, base=y+h;
  const night=nightFactor()>0.18;
  ctx.fillStyle='rgba(0,0,0,0.2)'; ctx.fillRect(x+2,base-2,w-4,4);
  if(kind==='house'){
    ctx.fillStyle='#f7e8c3'; ctx.fillRect(x+3,y+26,w-6,h-26);
    ctx.fillStyle='#e8d5a8'; ctx.fillRect(x+3,base-8,w-6,3);
    // Mái đỏ bậc thang
    for(let i=0;i<5;i++){ ctx.fillStyle=i%2?'#c0392b':'#d64535'; const inset=i*5; ctx.fillRect(x+inset,y+6+i*4,w-inset*2,4); }
    ctx.fillStyle='#8a3b2a'; ctx.fillRect(x+w-18,y+8,6,12); // ống khói
    if(Math.random()<0.02) particles.push({x:x+w-15,y:y+6,vx:2,vy:-12,life:1,max:1,color:'#ffffff88',size:2});
    // Cửa + cửa sổ
    ctx.fillStyle='#6e451d'; ctx.fillRect(x+28,base-16,12,16);
    ctx.fillStyle='#ffd94d'; ctx.fillRect(x+31,base-13,2,2);
    ctx.fillStyle=night?'#ffe98a':'#9fdcff';
    ctx.fillRect(x+10,y+34,10,9); ctx.fillRect(x+w-20,y+34,10,9);
    ctx.fillStyle='#6e451d'; ctx.fillRect(x+14,y+34,2,9); ctx.fillRect(x+10,y+38,10,1);
    // Mái hiên hoa
    ctx.fillStyle='#ff8fb3'; for(let i=0;i<6;i++) ctx.fillRect(x+8+i*9,base-4,3,3);
    label(x+w/2,y-4,'NHÀ');
  } else if(kind==='shop'){
    ctx.fillStyle='#d8f3dc'; ctx.fillRect(x+3,y+26,w-6,h-26);
    for(let i=0;i<5;i++){ ctx.fillStyle=i%2?'#2a9d8f':'#35a892'; const inset=i*5; ctx.fillRect(x+inset,y+6+i*4,w-inset*2,4); }
    // Mái che sọc
    for(let i=0;i<8;i++){ ctx.fillStyle=i%2?'#fff':'#e8442e'; ctx.fillRect(x+6+i*11,y+28,11,6); }
    ctx.fillStyle='#6e451d'; ctx.fillRect(x+28,base-16,12,16);
    ctx.fillStyle=night?'#ffe98a':'#9fdcff'; ctx.fillRect(x+8,y+40,14,10); ctx.fillRect(x+w-22,y+40,14,10);
    label(x+w/2,y-4,'CỬA HÀNG');
  } else { // barn
    ctx.fillStyle='#c0392b'; ctx.fillRect(x+3,y+22,w-6,h-22);
    ctx.fillStyle='#8a2a20'; ctx.fillRect(x+3,base-7,w-6,3);
    for(let i=0;i<4;i++){ ctx.fillStyle=i%2?'#7a4a21':'#8a5a33'; const inset=i*6; ctx.fillRect(x+inset,y+4+i*5,w-inset*2,5); }
    // Cửa lớn chữ X
    ctx.fillStyle='#7a2a1a'; ctx.fillRect(x+22,base-20,24,20);
    ctx.strokeStyle='#f7e8c3'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(x+23,base-19); ctx.lineTo(x+45,base-1); ctx.moveTo(x+45,base-19); ctx.lineTo(x+23,base-1); ctx.stroke();
    ctx.fillStyle='#f2d24b'; ctx.fillRect(x+38,base-8,5,4); // đống rơm
    label(x+w/2,y-3,'CHUỒNG');
  }
}
function label(cx,y,text){
  ctx.font='bold 7px monospace'; ctx.textAlign='center';
  ctx.fillStyle='rgba(40,25,5,0.75)';
  const wdt=ctx.measureText(text).width+8;
  ctx.fillRect(cx-wdt/2,y-8,wdt,10);
  ctx.fillStyle='#ffe9b8'; ctx.fillText(text,cx,y);
  ctx.textAlign='left';
}
function drawSign(s,t){
  const x=s.x*TILE+8, y=s.y*TILE+14;
  ctx.fillStyle='#6e451d'; ctx.fillRect(x-1,y-7,2,8);
  ctx.fillStyle='#a9743b'; ctx.fillRect(x-8,y-13,16,8);
  ctx.fillStyle='#8a5a33'; ctx.fillRect(x-8,y-13,16,2);
  ctx.font='6px monospace'; ctx.textAlign='center'; ctx.fillStyle='#fff3d6';
  ctx.fillText(s.label,x,y-7); ctx.textAlign='left';
}
function drawHuman(x,y,opt,t){
  const dir=opt.dir||'down', swing=opt.moving?Math.sin(opt.phase)*3:0;
  ctx.fillStyle='rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(x,y+2,6,2.5,0,0,7); ctx.fill();
  const bob=opt.moving?Math.abs(Math.sin(opt.phase))*1.2:Math.sin(t*2)*0.3;
  ctx.save(); ctx.translate(x,y-bob);
  // Chân
  ctx.fillStyle=opt.pants;
  ctx.fillRect(-4,-7+(swing>0?swing*0.4:0),3,6);
  ctx.fillRect(1,-7+(swing<0?-swing*0.4:0),3,6);
  ctx.fillStyle='#4a2f0d';
  ctx.fillRect(-4,-1,3,1.5); ctx.fillRect(1,-1,3,1.5);
  // Tay (sau thân nếu đi lên... vẽ trước thân)
  ctx.fillStyle=opt.shirt;
  const armSwing=opt.moving?-swing*0.5:0;
  if(dir==='left'||dir==='right'){
    ctx.fillRect(dir==='right'?3:-6,-13+armSwing,3,7);
  } else {
    ctx.fillRect(-6,-13+armSwing*0.4,3,7);
    ctx.fillRect(3,-13-armSwing*0.4,3,7);
  }
  // Thân
  ctx.fillStyle=opt.shirt; ctx.fillRect(-4,-14,8,8);
  if(opt.overalls){ ctx.fillStyle=opt.pants; ctx.fillRect(-3,-10,6,5); }
  // Đầu
  ctx.fillStyle='#ffcf9e'; ctx.fillRect(-4,-21,8,7);
  if(dir==='up'){
    ctx.fillStyle=opt.hair; ctx.fillRect(-4,-21,8,7);
  } else if(dir==='down'){
    ctx.fillStyle='#33240f'; ctx.fillRect(-2.5,-17,1.6,1.6); ctx.fillRect(1,-17,1.6,1.6);
    ctx.fillStyle='#c96a4a'; ctx.fillRect(-1,-15,2,1);
  } else {
    ctx.fillStyle='#33240f'; ctx.fillRect(dir==='right'?1:-2.6,-17,1.6,1.6);
  }
  if(opt.hat==='straw'){
    ctx.fillStyle='#f2d24b'; ctx.fillRect(-7,-21,14,2); ctx.fillRect(-4,-24,8,3);
    ctx.fillStyle='#d9a91e'; ctx.fillRect(-4,-21.5,8,1);
  } else if(opt.hat==='cap'){
    ctx.fillStyle='#2c6e1d'; ctx.fillRect(-4,-23,8,3);
    if(dir==='right') ctx.fillRect(3,-21,4,1.5);
    if(dir==='left') ctx.fillRect(-7,-21,4,1.5);
  }
  if(opt.beard){ ctx.fillStyle='#e8e8e8'; ctx.fillRect(-3,-16,6,3); }
  ctx.restore();
  // Dụng cụ trên tay khi hành động
  if(opt.toolIcon&&opt.showTool){
    const toolMap={hoe:'⛏️',water:'💧',seed:'🌱',hand:'✋',axe:'🪓',rod:'🎣',feed:'🌾'};
    ctx.font='9px serif'; ctx.textAlign='center';
    const hx=x+(dir==='right'?9:dir==='left'?-9:0), hy=y+(dir==='up'?-20:-12);
    ctx.fillText(toolMap[opt.toolIcon]||'',hx,hy);
    ctx.textAlign='left';
  }
}
function drawAnimal(a,t){
  const def=D.ANIMALS[a.type];
  const hop=a.moving?Math.abs(Math.sin(a.phase))*2:0;
  const x=a.x, y=a.y-hop;
  ctx.fillStyle='rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(a.x,a.y+2,a.type==='chicken'?4:7,2.2,0,0,7); ctx.fill();
  ctx.save(); ctx.translate(x,y);
  if(a.type==='chicken'){
    ctx.fillStyle='#f2c14e'; ctx.fillRect(-2,-3,1.5,3); ctx.fillRect(1,-3,1.5,3);
    ctx.fillStyle='#ffffff'; ctx.beginPath(); ctx.ellipse(0,-6,5,4,0,0,7); ctx.fill();
    ctx.fillStyle='#e8e0cc'; ctx.beginPath(); ctx.ellipse(-3,-8,3,2.4,-0.5,0,7); ctx.fill();
    const peck=a.moving?Math.sin(a.phase*2)*1.5:0;
    ctx.fillStyle='#ffffff'; ctx.beginPath(); ctx.arc(4,-9+peck,3,0,7); ctx.fill();
    ctx.fillStyle='#e8442e'; ctx.fillRect(3,-13+peck,3,2);
    ctx.fillStyle='#ff9d2e'; ctx.fillRect(6.5,-9.5+peck,2.5,1.5);
    ctx.fillStyle='#33240f'; ctx.fillRect(4.5,-10+peck,1.2,1.2);
  } else if(a.type==='cow'){
    ctx.fillStyle='#33240f'; ctx.fillRect(-6,-3,2,3); ctx.fillRect(4,-3,2,3); ctx.fillRect(-2,-3,2,3); ctx.fillRect(2,-3,2,3);
    ctx.fillStyle='#fff'; ctx.beginPath(); ctx.ellipse(0,-7,8,5,0,0,7); ctx.fill();
    ctx.fillStyle='#a4713b'; ctx.beginPath(); ctx.ellipse(-3,-8,3,2,0,0,7); ctx.ellipse(3,-6,2.4,1.8,0,0,7); ctx.fill();
    ctx.fillStyle='#fff'; ctx.fillRect(5,-12,5,6);
    ctx.fillStyle='#f2b8c6'; ctx.fillRect(8,-8,3,3);
    ctx.fillStyle='#d9a05e'; ctx.fillRect(5,-13,2,2); ctx.fillRect(9,-13,2,2);
    ctx.fillStyle='#33240f'; ctx.fillRect(7.5,-10.5,1.4,1.4);
    ctx.strokeStyle='#8a6a35'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(-8,-9); ctx.lineTo(-9,-5); ctx.stroke();
  } else if(a.type==='sheep'){
    ctx.fillStyle='#5d4a26'; ctx.fillRect(-5,-3,2,3); ctx.fillRect(3,-3,2,3);
    ctx.fillStyle='#f2ead8';
    [[-4,-8],[0,-10],[4,-8],[-2,-6],[2,-6]].forEach(p=>{ ctx.beginPath(); ctx.arc(p[0],p[1],3.6,0,7); ctx.fill(); });
    ctx.fillStyle='#7a6a55'; ctx.beginPath(); ctx.ellipse(6,-8,3,2.6,0,0,7); ctx.fill();
    ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(5,-11,2.4,0,7); ctx.fill();
    ctx.fillStyle='#33240f'; ctx.fillRect(7,-9,1.2,1.2);
  } else { // pig
    ctx.fillStyle='#d1899e'; ctx.fillRect(-5,-3,2,3); ctx.fillRect(3,-3,2,3);
    ctx.fillStyle='#f2a7bb'; ctx.beginPath(); ctx.ellipse(0,-6,7,4.5,0,0,7); ctx.fill();
    ctx.fillStyle='#f2a7bb'; ctx.beginPath(); ctx.ellipse(6,-7,3.4,3,0,0,7); ctx.fill();
    ctx.fillStyle='#e88aa5'; ctx.fillRect(8,-8,2.4,2.4);
    ctx.fillStyle='#c96a86'; ctx.fillRect(8.6,-7.4,1,1); ctx.fillRect(9.8,-7.4,1,1);
    ctx.fillStyle='#33240f'; ctx.fillRect(6.5,-9,1.2,1.2);
    ctx.strokeStyle='#d1899e'; ctx.lineWidth=1;
    ctx.beginPath(); ctx.arc(-7,-8,1.8,0,4); ctx.stroke();
  }
  ctx.restore();
  // Tên + trạng thái
  ctx.font='5px monospace'; ctx.textAlign='center';
  ctx.fillStyle='rgba(255,255,255,0.85)';
  ctx.fillText(a.name,x,a.y-17);
  if(a.productReady){
    const bounce=Math.sin(t*6)*1.5;
    ctx.font='9px serif';
    ctx.fillStyle='#fff8e6'; ctx.beginPath(); ctx.arc(x,a.y-22+bounce,6,0,7); ctx.fill();
    ctx.fillText(def.productIcon,x,a.y-19+bounce);
  } else if(a.fed){
    ctx.font='7px serif'; ctx.fillText('💤',x,a.y-19);
  } else {
    ctx.font='7px serif'; ctx.fillText('❔',x+6,a.y-15+Math.sin(t*3+a.phase));
  }
  ctx.textAlign='left';
}
function drawBin(x,y){
  ctx.fillStyle='#8a5a33'; ctx.fillRect(x-7,y-9,14,10);
  ctx.fillStyle='#a9743b'; ctx.fillRect(x-7,y-9,14,3);
  ctx.fillStyle='#6e451d'; ctx.fillRect(x-7,y-4,14,1.5);
  ctx.font='6px monospace'; ctx.textAlign='center'; ctx.fillStyle='#fff3d6';
  ctx.fillText('BÁN',x,y-1); ctx.textAlign='left';
}
function render(){
  const t=performance.now()/1000;
  const pt=S.player;
  cam.x=Math.max(0,Math.min(WORLD_PX_W-VIEW_W, pt.x-VIEW_W/2));
  cam.y=Math.max(0,Math.min(WORLD_PX_H-VIEW_H, pt.y-VIEW_H/2));
  ctx.setTransform(2,0,0,2,0,0);
  ctx.imageSmoothingEnabled=false;
  const x0=Math.max(0,Math.floor(cam.x/TILE)-1), x1=Math.min(WORLD_W-1,Math.ceil((cam.x+VIEW_W)/TILE)+1);
  const y0=Math.max(0,Math.floor(cam.y/TILE)-1), y1=Math.min(WORLD_H-1,Math.ceil((cam.y+VIEW_H)/TILE)+1);
  const winter=seasonName()==='Đông';
  const waveFrame=Math.floor(t*2)%2;
  for(let ty=y0;ty<=y1;ty++) for(let tx=x0;tx<=x1;tx++){
    const px=tx*TILE-cam.x, py=ty*TILE-cam.y;
    ctx.save(); ctx.translate(px,py);
    drawGrassVariant(tx,ty);
    // Bờ cát quanh ao
    let nearPond=false;
    [[1,0],[-1,0],[0,1],[0,-1]].forEach(d=>{ if(isPondTile(tx+d[0],ty+d[1])) nearPond=true; });
    if(nearPond&&!isPondTile(tx,ty)&&!isDockTile(tx,ty)){
      ctx.fillStyle=winter?'#eef7fb':'#ecd28a'; ctx.fillRect(0,0,TILE,TILE);
    }
    if(isPathTile(tx,ty)&&!isPondTile(tx,ty)){
      ctx.fillStyle=winter?'#c9d8de':'#c2a468'; ctx.fillRect(0,0,TILE,TILE);
      ctx.fillStyle=winter?'#aebfc7':'#a98a52';
      const h=hash2(tx*3,ty*7);
      ctx.fillRect(2+Math.floor(h*8),3+Math.floor(h*20)%9,4,3);
      ctx.fillRect(9-Math.floor(h*10)%6,10+Math.floor(h*7)%4,4,3);
    }
    // Nước ao
    if(isPondTile(tx,ty)&&!isDockTile(tx,ty)){
      if(winter){
        ctx.fillStyle='#bfe6f7'; ctx.fillRect(0,0,TILE,TILE);
        ctx.strokeStyle='#eaf7fd'; ctx.lineWidth=1;
        ctx.beginPath(); ctx.moveTo(2,4); ctx.lineTo(8,9); ctx.moveTo(11,2); ctx.lineTo(14,7); ctx.stroke();
      } else {
        ctx.fillStyle='#3d9be9'; ctx.fillRect(0,0,TILE,TILE);
        ctx.fillStyle='#5db9f5'; ctx.fillRect(0,0,TILE,3);
        ctx.strokeStyle='#bfeaff'; ctx.lineWidth=1;
        const off=waveFrame?2:0;
        ctx.beginPath(); ctx.moveTo(2+off,8); ctx.quadraticCurveTo(5+off,6,8+off,8); ctx.quadraticCurveTo(11+off,10,14+off,8); ctx.stroke();
      }
    }
    if(isDockTile(tx,ty)){
      ctx.fillStyle='#a9743b'; ctx.fillRect(0,1,TILE,14);
      ctx.fillStyle='#8a5a33'; ctx.fillRect(0,5,TILE,1.5); ctx.fillRect(0,10,TILE,1.5);
      ctx.fillStyle='#6e451d'; ctx.fillRect(1,2,1.5,12); ctx.fillRect(13,2,1.5,12);
    }
    // Đất
    const plot=S.plots[key2(tx,ty)];
    if(plot&&plot.tilled){
      ctx.fillStyle=plot.watered?'#654023':'#8a5a33'; ctx.fillRect(0,0,TILE,TILE);
      ctx.fillStyle=plot.watered?'#50331a':'#75502c';
      ctx.fillRect(0,3,TILE,1.5); ctx.fillRect(0,8,TILE,1.5); ctx.fillRect(0,13,TILE,1.5);
      if(plot.crop) drawCrop(tx,ty,plot,t); else { ctx.fillStyle='#5d3a17'; ctx.fillRect(3,7,2,1.5); ctx.fillRect(11,7,2,1.5); }
    }
    if(isFenceTile(tx,ty)) drawFenceTile(tx,ty);
    ctx.restore();
  }
  // Vật thể sắp xếp theo chiều sâu (y)
  const objs=[];
  objs.push({y:(HOUSE.y+HOUSE.h)*TILE, fn:()=>{ctx.save();ctx.translate(-cam.x,-cam.y);drawBuilding(HOUSE,'house',t);ctx.restore();}});
  objs.push({y:(SHOP.y+SHOP.h)*TILE, fn:()=>{ctx.save();ctx.translate(-cam.x,-cam.y);drawBuilding(SHOP,'shop',t);ctx.restore();}});
  objs.push({y:(BARN.y+BARN.h)*TILE, fn:()=>{ctx.save();ctx.translate(-cam.x,-cam.y);drawBuilding(BARN,'barn',t);ctx.restore();}});
  S.trees.forEach(tr=>{ if(tr.x*TILE>cam.x-40&&tr.x*TILE<cam.x+VIEW_W+40&&tr.y*TILE>cam.y-50&&tr.y*TILE<cam.y+VIEW_H+40) objs.push({y:(tr.y+1)*TILE,fn:()=>{ctx.save();ctx.translate(-cam.x,-cam.y);drawTree(tr,t);ctx.restore();}}); });
  S.rocks.forEach(r=>objs.push({y:(r.y+1)*TILE,fn:()=>catDrawRock(r)}));
  SIGNS.forEach(s=>objs.push({y:(s.y+1)*TILE,fn:()=>{ctx.save();ctx.translate(-cam.x,-cam.y);drawSign(s,t);ctx.restore();}}));
  objs.push({y:(BIN_TILE.y+1)*TILE,fn:()=>drawBin(BIN_TILE.x*TILE+8-cam.x,BIN_TILE.y*TILE+15-cam.y)});
  objs.push({y:S.npc.y, fn:()=>{
    ctx.save(); ctx.translate(-cam.x,-cam.y);
    drawHuman(S.npc.x,S.npc.y,{dir:S.npc.dir,moving:Math.hypot(S.npc.tx-S.npc.x,S.npc.ty-S.npc.y)>4,phase:S.npc.phase,shirt:'#7a9a3d',pants:'#6e5a3a',hair:'#e8e8e8',hat:'cap',beard:true},t);
    label(S.npc.x,S.npc.y-24,'ÔNG TƯ');
    ctx.restore();
  }});
  S.animals.forEach(a=>objs.push({y:a.y,fn:()=>{
    ctx.save(); ctx.translate(-cam.x,-cam.y); drawAnimal(a,t); ctx.restore();
  }}));
  objs.push({y:pt.y, fn:()=>{
    ctx.save(); ctx.translate(-cam.x,-cam.y);
    drawHuman(pt.x,pt.y,{dir:pt.dir,moving:isMoving,phase:walkPhase,shirt:'#3a7bd5',pants:'#2c5fb8',hair:'#6b3f16',hat:'straw',overalls:true,toolIcon:S.tool,showTool:actionAnim>0},t);
    ctx.restore();
  }});
  function catDrawRock(r){
    ctx.save(); ctx.translate(-cam.x,-cam.y);
    drawRock(r);
    ctx.restore();
  }
  objs.sort((a,b)=>a.y-b.y).forEach(o=>o.fn());

  // Dây câu + phao
  if(fishing.mode!=='idle'&&fishing.bobber){
    const bx=fishing.bobber.x-cam.x, by=fishing.bobber.y-cam.y+Math.sin(t*5)*1.5;
    const hx=pt.x-cam.x+(pt.dir==='right'?8:pt.dir==='left'?-8:0), hy=pt.y-cam.y-16;
    ctx.strokeStyle='rgba(255,255,255,0.85)'; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(hx,hy); ctx.quadraticCurveTo((hx+bx)/2,Math.min(hy,by)-8,bx,by); ctx.stroke();
    ctx.fillStyle='#ff3b30'; ctx.fillRect(bx-1.5,by-3,3,3);
    ctx.fillStyle='#fff'; ctx.fillRect(bx-1.5,by-1.5,3,1.5);
    if(fishing.mode==='bite'){
      ctx.font='bold 12px monospace'; ctx.textAlign='center'; ctx.fillStyle='#ff3b30';
      ctx.fillText('!',bx,by-10+Math.sin(t*14)*2); ctx.textAlign='left';
    }
  }
  // Hạt hiệu ứng
  particles.forEach(p=>{
    ctx.globalAlpha=Math.max(0,p.life/p.max);
    ctx.fillStyle=p.color;
    ctx.fillRect(p.x-cam.x,p.y-cam.y,p.size,p.size);
  });
  ctx.globalAlpha=1;
  // Chữ bay
  ctx.font='bold 7px monospace'; ctx.textAlign='center';
  floaters.forEach(f=>{
    ctx.globalAlpha=Math.min(1,f.life);
    ctx.fillStyle='rgba(30,20,5,0.8)';
    ctx.fillText(f.text,f.x-cam.x+1,f.y-cam.y+1);
    ctx.fillStyle=f.color;
    ctx.fillText(f.text,f.x-cam.x,f.y-cam.y);
  });
  ctx.globalAlpha=1; ctx.textAlign='left';

  // Bóng mây trôi
  ctx.fillStyle='rgba(255,255,255,0.13)';
  for(let i=0;i<3;i++){
    const cxm=((t*7+i*190)%(VIEW_W+160))-80, cym=30+i*80;
    ctx.beginPath(); ctx.ellipse(cxm,cym,42,11,0,0,7); ctx.fill();
  }
  // Mưa / tuyết
  if(S.weather==='mưa'&&seasonName()!=='Đông'){
    ctx.strokeStyle='rgba(160,210,255,0.7)'; ctx.lineWidth=1;
    for(let i=0;i<45;i++){
      const rx=(hash2(i,7)*VIEW_W + t*60)%VIEW_W, ry=(hash2(i,13)*VIEW_H + t*260)%VIEW_H;
      ctx.beginPath(); ctx.moveTo(rx,ry); ctx.lineTo(rx-2,ry+7); ctx.stroke();
    }
  }
  if(S.weather==='tuyết'||seasonName()==='Đông'){
    ctx.fillStyle='rgba(255,255,255,0.9)';
    for(let i=0;i<35;i++){
      const rx=(hash2(i,3)*VIEW_W + Math.sin(t+i)*8 + t*12)%VIEW_W, ry=(hash2(i,11)*VIEW_H + t*45)%VIEW_H;
      ctx.fillRect(rx,ry,1.6,1.6);
    }
  }
  // Lớp phủ ngày/đêm
  const nf=nightFactor();
  if(nf>0.01){
    const m=S.minutes;
    if(m>1020&&m<1250){ ctx.fillStyle='rgba(255,140,40,'+(nf*0.55)+')'; ctx.fillRect(0,0,VIEW_W,VIEW_H); }
    else { ctx.fillStyle='rgba(18,24,80,'+nf+')'; ctx.fillRect(0,0,VIEW_W,VIEW_H); }
  }
  if(S.energy<18){
    ctx.strokeStyle='rgba(255,60,40,'+(0.35+Math.sin(t*5)*0.18)+')'; ctx.lineWidth=8;
    ctx.strokeRect(4,4,VIEW_W-8,VIEW_H-8);
  }
}

/* ---------- HUD & panel ---------- */
function fmtTime(){
  const h=Math.floor(S.minutes/60), m=Math.floor(S.minutes%60);
  return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0');
}
function weatherIcon(){
  if(S.weather==='mưa') return '🌧️ Mưa';
  if(S.weather==='tuyết') return '❄️ Tuyết';
  return '☀️ Nắng';
}
let lastHudKey='';
function updateHUD(){
  $('hudGold').textContent=S.gold.toLocaleString('vi-VN');
  $('hudClock').textContent='Ngày '+S.day;
  $('hudSeason').textContent=seasonName()+' · ngày '+dayOfSeason()+'/'+SEASON_LEN;
  $('hudTime').textContent=fmtTime();
  $('hudWeather').textContent=weatherIcon();
  $('hudEnergyFill').style.width=Math.max(0,S.energy/S.maxEnergy*100)+'%';
  $('hudEnergy').textContent=Math.round(S.energy)+'/'+S.maxEnergy;
  $('hudLevel').textContent=S.level;
  $('hudXpFill').style.width=Math.min(100,S.xp/xpNeed()*100)+'%';
  $('hudXp').textContent=S.xp+'/'+xpNeed()+' XP';
  ensureSeed();
  const sc=D.CROPS[S.selectedSeed];
  $('seedLabel').textContent=sc.icon+' '+sc.name+' (còn '+invCount('seed_'+S.selectedSeed)+')';
  const objective=computeObjective();
  if(objective!==lastHudKey){ lastHudKey=objective; $('objectiveText').textContent=objective; }
}
function computeObjective(){
  const tilled=Object.values(S.plots).filter(p=>p.tilled).length;
  const planted=Object.values(S.plots).filter(p=>p.crop);
  const unwatered=planted.filter(p=>!p.watered&&p.growth<D.CROPS[p.crop].days);
  const mature=planted.filter(p=>p.growth>=D.CROPS[p.crop].days);
  if(mature.length) return 'Thu hoạch cây chín bằng Tay ✋ ('+mature.length+' ô đang chín)!';
  if(planted.length&&unwatered.length) return 'Tưới nước 💧 cho '+unwatered.length+' cây chưa được tưới hôm nay.';
  if(planted.length===0&&tilled>0){
    if(Object.keys(D.CROPS).some(c=>invCount('seed_'+c)>0)) return 'Gieo hạt 🌱 xuống đất đã cuốc (phím 3, đổi hạt bằng Q).';
    return 'Hết hạt giống — mở Cửa hàng (B) mua hạt nhé!';
  }
  if(tilled===0) return 'Dùng Cuốc ⛏️ (phím 1) cuốc một mảnh đất cạnh nhà.';
  const readyProduct=S.animals.filter(a=>a.productReady).length;
  if(readyProduct) return 'Vật nuôi đã cho sản phẩm ('+readyProduct+')! Dùng Tay ✋ ra chuồng thu.';
  if(S.animals.length===0) return 'Mở Cửa hàng (B), mua một con gà về nuôi thử!';
  if(S.animals.some(a=>!a.fed&&!a.productReady)) return 'Cho vật nuôi ăn 🌾 (dụng cụ 7) để chúng cho sản phẩm.';
  if(S.stats.fish===0) return 'Ra ao phía đông nam, chọn Cần câu 🎣 (6) và thả câu xuống nước.';
  if(S.energy<35) return 'Mệt rồi! Ăn gì đó trong Túi đồ (I) hoặc về nhà ngủ 🛏️.';
  return 'Làm giàu nào! Trồng thêm cây, chăn nuôi, câu cá và hoàn thành nhiệm vụ 📜 (J).';
}
function updateSide(){
  const st=S.stats;
  $('statsList').innerHTML=
    '<li><span>🌱 Đã trồng</span><b>'+st.planted+'</b></li>'+
    '<li><span>🧺 Đã thu hoạch</span><b>'+st.harvested+'</b></li>'+
    '<li><span>🎣 Đã câu cá</span><b>'+st.fish+'</b></li>'+
    '<li><span>🐄 Đã cho ăn</span><b>'+st.fed+'</b></li>'+
    '<li><span>🥚 Sản phẩm chăn nuôi</span><b>'+st.products+'</b></li>'+
    '<li><span>🪙 Vàng kiếm được</span><b>'+st.earned.toLocaleString('vi-VN')+'</b></li>';
  const box=$('animalSummary');
  if(!S.animals.length){
    box.innerHTML='Chưa có vật nuôi. Vào cửa hàng (phím <b>B</b>) mua con gà đầu tiên!';
    return;
  }
  box.innerHTML=S.animals.map(a=>{
    const def=D.ANIMALS[a.type];
    const status=a.productReady?'<span style="color:#2c7a1d;font-weight:800">'+def.productIcon+' Có '+def.productName+' — dùng Tay ✋ thu!</span>'
      :a.fed?'<span style="color:#b07a00;font-weight:700">🥣 Đang tiêu hoá… còn ~'+Math.ceil(a.prodTimer)+'s</span>'
      :'<span style="color:#b02a1e;font-weight:700">🌾 Đói — cho ăn bằng dụng cụ 7</span>';
    const hearts='❤️'.repeat(Math.max(0,Math.min(5,Math.round(a.happiness/20))));
    return '<div style="border-bottom:1px dashed #c9a86a;padding:5px 0">'+def.icon+' <b>'+a.name+'</b> <small>('+def.name+')</small> '+hearts+'<br>'+status+'</div>';
  }).join('');
}

/* ---------- Thanh nóng ---------- */
function buildHotbar(){
  const bar=$('hotbar'); bar.innerHTML='';
  D.TOOLS.forEach(tool=>{
    const b=document.createElement('button');
    b.className='slot'; b.dataset.tool=tool.id;
    b.innerHTML='<span class="key">'+tool.key+'</span><span class="ic">'+tool.icon+'</span><span class="nm">'+tool.name+'</span><span class="cnt" data-cnt></span>';
    b.addEventListener('click',()=>{
      if(window.SFX) SFX.unlock();
      if(tool.id==='seed'&&S.tool==='seed'){ cycleSeed(); return; }
      selectTool(tool.id);
    });
    bar.appendChild(b);
  });
  updateHotbar();
}
function updateHotbar(){
  document.querySelectorAll('.slot').forEach(el=>{
    const id=el.dataset.tool;
    el.classList.toggle('selected', id===S.tool);
    const cntEl=el.querySelector('[data-cnt]');
    let txt='';
    if(id==='seed') txt=invCount('seed_'+S.selectedSeed);
    else if(id==='feed') txt=invCount('wheat')+invCount('carrot')+invCount('feed');
    else if(id==='hand') txt='';
    cntEl.textContent=txt!==''&&txt!==0?txt:'';
    cntEl.style.display=txt?'':'none';
  });
  const cur=D.TOOLS.find(t=>t.id===S.tool);
  if(cur) $('actionBtn').textContent=cur.icon;
}
function selectTool(id){
  if(fishing.mode!=='idle') cancelFishing('🎣 Thu cần câu.');
  S.tool=id;
  updateHotbar();
  if(S.sound) SFX.pop();
}

/* ---------- Modal ---------- */
function modalOpen(){
  return !!document.querySelector('.modal:not(.hidden)');
}
function openModal(id){
  document.querySelectorAll('.modal').forEach(m=>m.classList.add('hidden'));
  $(id).classList.remove('hidden');
  $('modalBackdrop').classList.remove('hidden');
}
function closeAllModals(){
  document.querySelectorAll('.modal').forEach(m=>m.classList.add('hidden'));
  $('modalBackdrop').classList.add('hidden');
}
function toggleModal(id){
  if($(id).classList.contains('hidden')){ openModal(id); } else closeAllModals();
}
$('modalBackdrop').addEventListener('click',closeAllModals);
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',closeAllModals));
$('dialogOk').addEventListener('click',()=>{ closeAllModals(); if(dialogCallback){ const cb=dialogCallback; dialogCallback=null; cb(); } });

/* ---------- Túi đồ ---------- */
function renderInventory(){
  const list=$('inventoryList');
  const entries=Object.keys(S.inv).filter(id=>S.inv[id]>0&&window.FARM_DATA.ITEMS[id]);
  if(!entries.length){
    list.innerHTML='<div class="empty-note">🎒 Túi đang trống. Trồng cây, câu cá, chăn nuôi rồi thu hoạch nhé!</div>';
    return;
  }
  const catOrder={seed:0,supply:1,crop:2,animal:3,fish:4};
  entries.sort((a,b)=>(catOrder[D.ITEMS[a].cat]-catOrder[D.ITEMS[b].cat])||D.ITEMS[a].name.localeCompare(D.ITEMS[b].name));
  list.innerHTML=entries.map(id=>{
    const it=D.ITEMS[id], n=S.inv[id];
    return '<div class="card"><div class="card-ic">'+it.icon+'</div><h4>'+it.name+' ×'+n+'</h4>'+
      '<p>'+it.desc+'</p><p>💰 Giá bán: <b>'+it.sell+' vàng</b>'+(it.energy?' · ⚡ Ăn hồi '+it.energy:'')+'</p>'+
      '<div class="row">'+
      (it.sell>0?'<button class="sm-btn gold" data-sell="'+id+'" data-amt="1">Bán 1</button><button class="sm-btn gold" data-sell="'+id+'" data-amt="all">Bán hết</button>':'')+
      (it.energy?'<button class="sm-btn" data-eat="'+id+'">Ăn/Uống ⚡+'+it.energy+'</button>':'')+
      '</div></div>';
  }).join('');
}
$('inventoryList').addEventListener('click',e=>{
  const sellBtn=e.target.closest('[data-sell]'), eatBtn=e.target.closest('[data-eat]');
  if(sellBtn){
    const id=sellBtn.dataset.sell, it=D.ITEMS[id];
    const amt=sellBtn.dataset.amt==='all'?invCount(id):1;
    if(!amt) return;
    removeItem(id,amt);
    const gained=it.sell*amt;
    S.gold+=gained; S.stats.earned+=gained;
    gainXP(amt>2?4:1);
    if(S.sound) SFX.coin();
    toast('🪙 Bán '+amt+' '+it.name+' được '+gained+' vàng!','gold-toast');
    ensureSeed(); renderInventory(); updateHotbar(); updateSide(); saveGame();
  }
  if(eatBtn){
    const id=eatBtn.dataset.eat, it=D.ITEMS[id];
    if(!removeItem(id,1)) return;
    S.energy=Math.min(S.maxEnergy,S.energy+it.energy);
    if(S.sound) SFX.eat();
    toast(it.icon+' Ngon quá! Hồi '+it.energy+' năng lượng.','good');
    renderInventory(); saveGame();
  }
});

/* ---------- Cửa hàng ---------- */
let shopTab='seeds';
function openShop(tab){
  shopTab=tab||shopTab;
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active',t.dataset.tab===shopTab));
  renderShop();
  openModal('shopModal');
}
document.querySelectorAll('.tab').forEach(t=>t.addEventListener('click',()=>openShop(t.dataset.tab)));
function renderShop(){
  $('shopGold').textContent=S.gold.toLocaleString('vi-VN');
  const list=$('shopList');
  if(shopTab==='seeds'){
    list.innerHTML=Object.values(D.CROPS).map(c=>{
      const owned=invCount('seed_'+c.id);
      return '<div class="card"><div class="card-ic">'+c.icon+'</div><h4>Hạt '+c.name+'</h4>'+
        '<p>'+c.desc+'</p><p>⏳ Lớn trong <b>'+c.days+' ngày</b> · Thu hoạch bán <b>'+c.sell+' vàng</b></p>'+
        '<p>🎒 Đang có: <b>'+owned+'</b></p>'+
        '<div class="row"><button class="sm-btn" data-buy-seed="'+c.id+'" '+(S.gold<c.seedPrice?'disabled':'')+'>Mua 🪙 '+c.seedPrice+'</button></div></div>';
    }).join('');
  } else if(shopTab==='animals'){
    list.innerHTML=Object.values(D.ANIMALS).map(a=>{
      const owned=S.animals.filter(x=>x.type===a.id).length;
      const ready=S.animals.filter(x=>x.type===a.id&&x.productReady).length;
      const full=S.animals.length>=12;
      return '<div class="card"><div class="card-ic">'+a.icon+'</div><h4>'+a.name+'</h4>'+
        '<p>'+a.desc+'</p><p>'+a.productIcon+' Sản phẩm: <b>'+a.productName+'</b> bán '+a.productSell+' vàng · ⏱️ chờ ~'+a.cooldown+'s sau khi ăn</p>'+
        '<p>🎒 Đang nuôi: <b>'+owned+'</b>'+(ready?' · '+a.productIcon+' chờ thu: <b>'+ready+'</b>':'')+'</p>'+
        '<div class="row"><button class="sm-btn" data-buy-animal="'+a.id+'" '+((S.gold<a.price||full)?'disabled':'')+'>'+(full?'Chuồng đã đầy (12)':'Mua 🪙 '+a.price)+'</button></div></div>';
    }).join('')+'<div class="empty-note">🐾 Tối đa 12 vật nuôi trong chuồng. Mua về chúng sẽ xuất hiện ở chuồng phía tây nam.</div>';
  } else {
    const sellable=Object.keys(S.inv).filter(id=>S.inv[id]>0&&D.ITEMS[id]&&D.ITEMS[id].sell>0);
    list.innerHTML=
      '<div class="card"><div class="card-ic">🌾</div><h4>Thức ăn chăn nuôi</h4><p>Một bao thức ăn trộn sẵn. Dùng dụng cụ Cho ăn (7) khi hết lúa mì/cà rốt.</p>'+
      '<p>🎒 Đang có: <b>'+invCount('feed')+'</b></p><div class="row"><button class="sm-btn" data-buy-feed="1" '+(S.gold<15?'disabled':'')+'>Mua 🪙 15</button></div></div>'+
      (sellable.length?sellable.map(id=>{
        const it=D.ITEMS[id];
        return '<div class="card"><div class="card-ic">'+it.icon+'</div><h4>'+it.name+' ×'+S.inv[id]+'</h4><p>💰 '+it.sell+' vàng/món</p><div class="row"><button class="sm-btn gold" data-sell-shop="'+id+'">Bán hết 🪙 '+(it.sell*S.inv[id])+'</button></div></div>';
      }).join(''):'<div class="empty-note">Chưa có nông sản nào để bán. Thu hoạch rồi quay lại nhé!</div>');
  }
}
$('shopList').addEventListener('click',e=>{
  const bs=e.target.closest('[data-buy-seed]'), ba=e.target.closest('[data-buy-animal]'),
        bf=e.target.closest('[data-buy-feed]'), sell=e.target.closest('[data-sell-shop]');
  if(bs){
    const c=D.CROPS[bs.dataset.buySeed];
    if(S.gold<c.seedPrice) return;
    S.gold-=c.seedPrice; addItem('seed_'+c.id,1); S.selectedSeed=c.id;
    if(S.sound) SFX.coin();
    toast('🌱 Mua 1 gói hạt '+c.name+'. Đã chọn làm hạt gieo mặc định!','good');
    renderShop(); updateHotbar(); saveGame();
  } else if(ba){
    const a=D.ANIMALS[ba.dataset.buyAnimal];
    if(S.gold<a.price||S.animals.length>=12) return;
    S.gold-=a.price;
    const pet=spawnAnimal(a.id);
    if(S.sound) SFX.win();
    toast('🐾 '+pet.icon||''+' '+a.icon+' '+pet.name+' ('+a.name+') đã về chuồng! Cho ăn bằng dụng cụ 7 nhé.','good');
    renderShop(); updateSide(); saveGame();
  } else if(bf){
    if(S.gold<15) return;
    S.gold-=15; addItem('feed',1);
    if(S.sound) SFX.coin();
    toast('🌾 Mua 1 bao thức ăn chăn nuôi.','good');
    renderShop(); updateHotbar(); saveGame();
  } else if(sell){
    const id=sell.dataset.sellShop, it=D.ITEMS[id], n=invCount(id);
    if(!n) return;
    removeItem(id,n);
    const gained=it.sell*n; S.gold+=gained; S.stats.earned+=gained;
    if(S.sound) SFX.coin();
    toast('🪙 Bán '+n+' '+it.name+' được '+gained+' vàng!','gold-toast');
    ensureSeed(); renderShop(); updateHotbar(); updateSide(); saveGame();
  }
});

/* ---------- Nhiệm vụ ---------- */
function renderQuests(){
  $('questList').innerHTML=D.QUESTS.map(q=>{
    const cur=Math.min(S.stats[q.stat]||0,q.target);
    const done=(S.stats[q.stat]||0)>=q.target;
    const claimed=!!S.questsClaimed[q.id];
    const pct=Math.round(cur/q.target*100);
    const reward='Thưởng 🪙 '+q.rewardGold+(q.rewardItem?' + '+D.ITEMS[q.rewardItem[0]].icon+' ×'+q.rewardItem[1]:'');
    let btn='';
    if(claimed) btn='<button class="sm-btn" disabled>✅ Đã nhận</button>';
    else if(done) btn='<button class="sm-btn gold" data-claim="'+q.id+'">Nhận thưởng 🎁</button>';
    else btn='<button class="sm-btn" disabled>Đang làm…</button>';
    return '<div class="quest"><div class="q-ic">'+q.icon+'</div><div class="q-body"><h4>'+q.name+'</h4><p>'+q.desc+'</p>'+
      '<div class="q-bar"><i style="width:'+pct+'%"></i></div><p>'+cur+'/'+q.target+' · '+reward+'</p></div>'+btn+'</div>';
  }).join('');
}
$('questList').addEventListener('click',e=>{
  const btn=e.target.closest('[data-claim]'); if(!btn) return;
  const q=D.QUESTS.find(x=>x.id===btn.dataset.claim);
  if(!q||S.questsClaimed[q.id]||(S.stats[q.stat]||0)<q.target) return;
  S.questsClaimed[q.id]=true;
  S.gold+=q.rewardGold;
  let extra='';
  if(q.rewardItem){ addItem(q.rewardItem[0],q.rewardItem[1]); extra=' + '+D.ITEMS[q.rewardItem[0]].icon+'×'+q.rewardItem[1]; }
  gainXP(20);
  if(S.sound) SFX.win();
  toast('📜 Hoàn thành "'+q.name+'": +'+q.rewardGold+' vàng'+extra+'! (+20 XP)','gold-toast');
  ensureSeed(); renderQuests(); updateHotbar(); updateSide(); saveGame();
});

/* ---------- Điều khiển ---------- */
const canvasEl=canvas;
function tileFromEvent(e){
  const r=canvasEl.getBoundingClientRect();
  const mx=(e.clientX-r.left)/r.width*VIEW_W+cam.x;
  const my=(e.clientY-r.top)/r.height*VIEW_H+cam.y;
  return {x:Math.floor(mx/TILE), y:Math.floor(my/TILE)};
}
canvasEl.addEventListener('pointerdown',e=>{
  SFX.unlock();
  if(modalOpen()) return;
  e.preventDefault();
  if(fishing.mode==='battle'){ touchHold=true; return; }
  if(fishing.mode==='bite'){ startBattle(); touchHold=true; return; }
  if(fishing.mode==='waiting'){ cancelFishing('🎣 Thu cần câu.'); return; }
  const t=tileFromEvent(e);
  useToolAt(t.x,t.y);
});
window.addEventListener('pointerup',()=>{ touchHold=false; });
window.addEventListener('pointercancel',()=>{ touchHold=false; });
canvasEl.addEventListener('contextmenu',e=>e.preventDefault());

const actionBtn=$('actionBtn');
actionBtn.addEventListener('pointerdown',e=>{
  e.preventDefault(); SFX.unlock();
  if(modalOpen()) return;
  if(fishing.mode==='battle'){ touchHold=true; return; }
  if(fishing.mode==='bite'){ startBattle(); touchHold=true; return; }
  if(fishing.mode==='waiting'){ cancelFishing('🎣 Thu cần câu.'); return; }
  useToolFacing();
});
actionBtn.addEventListener('pointerup',()=>{ touchHold=false; });
actionBtn.addEventListener('pointerleave',()=>{ touchHold=false; });

const joy=$('joystick'), knob=$('joyKnob');
let joyPointer=null;
function joySet(e){
  const r=joy.getBoundingClientRect();
  const cx=r.left+r.width/2, cy=r.top+r.height/2;
  let dx=e.clientX-cx, dy=e.clientY-cy;
  const max=34, d=Math.hypot(dx,dy);
  if(d>max){ dx=dx/d*max; dy=dy/d*max; }
  knob.style.transform='translate(calc(-50% + '+dx+'px), calc(-50% + '+dy+'px))';
  if(d>8) joyVec={x:dx/max, y:dy/max}; else joyVec={x:0,y:0};
}
joy.addEventListener('pointerdown',e=>{ joyPointer=e.pointerId; joy.setPointerCapture(e.pointerId); SFX.unlock(); joySet(e); e.preventDefault(); });
joy.addEventListener('pointermove',e=>{ if(e.pointerId===joyPointer) joySet(e); });
function joyEnd(e){ if(e.pointerId===joyPointer){ joyPointer=null; joyVec={x:0,y:0}; knob.style.transform='translate(-50%,-50%)'; } }
joy.addEventListener('pointerup',joyEnd);
joy.addEventListener('pointercancel',joyEnd);

window.addEventListener('keydown',e=>{
  const code=e.code;
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(code)) e.preventDefault();
  keys.add(code);
  if(e.repeat) return;
  if(code==='Escape'){
    if(modalOpen()) closeAllModals();
    else if(fishing.mode!=='idle') cancelFishing('🎣 Thu cần câu.');
    return;
  }
  if(modalOpen()) return;
  SFX.unlock();
  if(code==='Space'||code==='KeyE'){
    if(fishing.mode==='battle'){ touchHold=true; return; }
    if(fishing.mode==='bite'){ startBattle(); touchHold=true; return; }
    if(fishing.mode==='waiting'){ cancelFishing('🎣 Thu cần câu.'); return; }
    useToolFacing();
  }
  const digitMap={Digit1:'hoe',Digit2:'water',Digit3:'seed',Digit4:'hand',Digit5:'axe',Digit6:'rod',Digit7:'feed'};
  if(digitMap[code]) selectTool(digitMap[code]);
  if(code==='KeyQ') cycleSeed();
  if(code==='KeyI'){ renderInventory(); openModal('inventoryModal'); }
  if(code==='KeyB'){ openShop(shopTab); }
  if(code==='KeyJ'){ renderQuests(); openModal('questModal'); }
  if(code==='KeyM') toggleSound();
});
window.addEventListener('keyup',e=>{
  keys.delete(e.code);
  if(e.code==='Space') touchHold=false;
});
window.addEventListener('blur',()=>{ keys.clear(); touchHold=false; });

/* ---------- Nút bấm giao diện ---------- */
$('invBtn').addEventListener('click',()=>{ SFX.unlock(); renderInventory(); openModal('inventoryModal'); });
$('shopBtn').addEventListener('click',()=>{ SFX.unlock(); openShop(shopTab); });
$('questBtn').addEventListener('click',()=>{ SFX.unlock(); renderQuests(); openModal('questModal'); });
$('helpBtn').addEventListener('click',()=>{ openModal('helpModal'); });
$('sleepBtn').addEventListener('click',()=>{ if(!modalOpen()) doSleep(false); });
$('cycleSeedBtn').addEventListener('click',cycleSeed);
function toggleSound(){
  S.sound=!S.sound;
  $('soundBtn').textContent=S.sound?'🔊 Âm thanh: Bật':'🔇 Âm thanh: Tắt';
  if(S.sound){ SFX.unlock(); SFX.pop(); }
  saveGame();
}
$('soundBtn').addEventListener('click',toggleSound);
$('resetBtn').addEventListener('click',()=>{
  if(confirm('Chơi lại từ đầu? Toàn bộ tiến trình sẽ bị xoá!')){
    try{ localStorage.removeItem(SAVE_KEY); }catch(e){}
    location.reload();
  }
});

/* ---------- Khởi tạo ---------- */
const hadSave=loadGame();
buildHotbar();
$('soundBtn').textContent=S.sound?'🔊 Âm thanh: Bật':'🔇 Âm thanh: Tắt';
ensureSeed();
updateHotbar(); updateHUD(); updateSide();
let lastTime=performance.now(), hudTimer=0;
function frame(now){
  requestAnimationFrame(frame);
  let dt=(now-lastTime)/1000; lastTime=now;
  if(dt>0.05) dt=0.05;
  if(dt>0) update(dt);
  render();
  hudTimer+=dt;
  if(hudTimer>0.25){ hudTimer=0; updateHUD(); }
}
requestAnimationFrame(frame);
if(!hadSave){
  showDialog('🌾 Chào mừng đến Nông Trại Pixel!',
    'Bạn vừa thừa hưởng một nông trại nhỏ. Hãy cuốc đất, gieo hạt, tưới nước và ngủ qua đêm để cây lớn. Nuôi gà trong chuồng, câu cá ngoài ao, bán nông sản lấy vàng và lên cấp!',
    null,'🌾 Bắt đầu nông trại!');
} else {
  setTimeout(()=>toast('👋 Chào mừng trở lại! Ngày '+S.day+' · Mùa '+seasonName()+' · '+weatherText(S.weather)+'.'),400);
}
})();
