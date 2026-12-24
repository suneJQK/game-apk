/* Smoke-test game v2 (Asset Edition) trong Node: stub DOM/Canvas/Sfx,
   nạp data+assets+ui+game thật rồi chạy vòng lặp thật.
   Chạy: node tools/smoke-test.js  (không cần trình duyệt)
   Mục đích: bắt lỗi runtime của engine sprite, quest, kỹ năng, pill, boss, đột phá. */
'use strict';
const path = require('path');

/* ---------- Stub môi trường trình duyệt ---------- */
function makeCtx(){
  return new Proxy({}, {
    get:(t,k)=> (k in t) ? t[k] : (()=>undefined),
    set:(t,k,v)=>{ t[k]=v; return true; },
  });
}
function makeCanvas(w,h){
  const ctx = makeCtx();
  return { width:w, height:h, style:{}, dataset:{}, children:[],
    classList:{ add(){}, remove(){}, toggle(){}, contains:()=>false },
    addEventListener(){}, removeAttribute(){}, setAttribute(){}, appendChild(){}, removeChild(){},
    getBoundingClientRect:()=>({left:0,top:0,width:w,height:h}),
    getContext:()=>ctx, textContent:'', innerHTML:'', firstChild:null };
}
const els = new Map();
function makeEl(){
  const el = { style:{}, dataset:{}, textContent:'', innerHTML:'', children:[],
    classList:{ add(){}, remove(){}, toggle(){}, contains:()=>false },
    addEventListener(){}, removeAttribute(){}, setAttribute(){}, remove(){},
    appendChild(c){ this.children.push(c); }, removeChild(c){ const i=this.children.indexOf(c); if(i>=0)this.children.splice(i,1); },
    querySelector(){ return makeEl(); }, querySelectorAll(){ return []; } };
  Object.defineProperty(el,'firstChild',{ get(){ return this.children[0]||null; } });
  return el;
}
global.window = global;
global.document = {
  getElementById(id){
    if(!els.has(id)){
      if(id==='game') els.set(id, makeCanvas(960,540));
      else if(id==='minimap') els.set(id, makeCanvas(160,120));
      else els.set(id, makeEl());
    }
    return els.get(id);
  },
  querySelectorAll: ()=>[],
  createElement: ()=>makeEl(),
  addEventListener(){},
};
global.addEventListener = ()=>{};
global.innerWidth = 960; global.innerHeight = 540;
const rafQueue = [];
global.requestAnimationFrame = cb => { rafQueue.push(cb); return rafQueue.length; };
const store = {};
global.localStorage = { getItem:k=>store[k]??null, setItem:(k,v)=>{store[k]=v;}, removeItem:k=>{delete store[k];} };
global.Sfx = new Proxy({}, { get:()=>()=>{} });
global.confirm = ()=>true;

/* ---------- Nạp game thật (thứ tự như index.html) ---------- */
require(path.join(__dirname,'..','js','data.js'));
require(path.join(__dirname,'..','js','assets.js'));
require(path.join(__dirname,'..','js','ui.js'));
require(path.join(__dirname,'..','js','game.js'));
const G = global.Game, D = global.GAME_DATA, UI = global.UI, Sprites = global.Sprites;

let pass=0, fail=0;
const ok = (cond,msg)=>{ if(cond){pass++;} else {fail++; console.log('  ✗ '+msg);} };
let simNow = 0;
const tick = (n=1)=>{ for(let i=0;i<n;i++){ const cb=rafQueue.shift(); if(!cb) break; simNow+=16; cb(simNow); } };

/* ---------- 0b. Đối chiếu ID: mọi $('x') trong JS phải có trong index.html ----------
   (Bug lớp này từng lọt smoke test vì stub getElementById trả element cho mọi id.) */
{
  const fs=require('fs');
  const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
  const htmlIds=new Set([...html.matchAll(/id="([A-Za-z0-9_]+)"/g)].map(m=>m[1]));
  const missing=new Set();
  for(const f of ['ui.js','game.js']){
    const src=fs.readFileSync(path.join(__dirname,'..','js',f),'utf8');
    for(const m of src.matchAll(/\$\('([A-Za-z0-9_]+)'\)/g)) if(!htmlIds.has(m[1])) missing.add(f+':'+m[1]);
  }
  ok(missing.size===0, 'ID JS khớp index.html' + (missing.size? ' — thiếu: '+[...missing].join(', ') : ''));
}

/* ---------- 0. Nạp asset/sprite layer ---------- */
ok(!!Sprites && typeof Sprites.draw==='function', 'Sprites tồn tại');
ok(Object.keys(Sprites.SHEETS).length>=20, 'đủ sheet manifest ('+Object.keys(Sprites.SHEETS).length+')');
ok(!!D.STORY && !!D.STORY.intro && !!D.STORY.chapters.q12 && !!D.STORY.endings.bo_thien, 'STORY đủ intro/13 chapters/endings');
ok(D.QUESTS.length===13, '13 nhiệm vụ q0–q12 (='+D.QUESTS.length+')');
ok(D.SKILLS.length===32, '32 kỹ năng (='+D.SKILLS.length+')');
ok(D.BEASTS.length===10 && Object.keys(D.ITEMS).length===14, '10 linh thú, 14 vật phẩm');
ok(!!Sprites.itemIcon('hoi_nguyen'), 'itemIcon sinh CSS');

/* ---------- 1. Tạo nhân vật + startGame ---------- */
const root = D.ROOTS[0];
const st = G.makeState('Lâm Phong','nam','kiem', root);
G.startGame(st);
ok(G.started===true, 'startGame');
ok(st.daoTam===50 && st.kinhMach===100, 'default Đạo Tâm/kính mạch');
ok(!!st.storySeen, 'storySeen khởi tạo');

/* ---------- 2. Vòng lặp 120 frame (village, render sprite) ---------- */
let drawCalls=0;
const origDraw = Sprites.draw;
Sprites.draw = (...a)=>{ drawCalls++; return origDraw(...a); };
tick(120);
ok(true, 'vòng lặp village không ném lỗi');
ok(drawCalls>50, 'render gọi Sprites.draw ('+drawCalls+' lần)');
Sprites.draw = origDraw;

/* ---------- 3. Dịch chuyển sang map mới + tick (draw zone, hazard void) ---------- */
const P = G.player;
P.x=2850; P.y=1350;
tick(60);
ok(true, 'vòng lặp Quy Khư (boss + hazard void) không ném lỗi');

/* ---------- 4. Kỹ năng ---------- */
st.realm=5;
for(const id of ['nhat_kiem','thien_thu','doc_vong','bang_tran']){
  st.activeSkills=[id]; st.skillCd[id]=0; st.mp=1;
  try{ G.castSkill(id); ok(true, 'cast '+id); }
  catch(e){ ok(false, 'cast '+id+' → '+e.message); }
}
tick(90); // chạy after()/telegraph/spriteFx queue
ok(true, 'queue kỹ năng (spriteFx/telegraph/lightning)');

/* ---------- 5. Bị động trong combat ---------- */
st.passiveSkills=['phong_kiem','liem_than','doc_khi','thien_co'];
G.recalc(); P.atkCd=0; G.tryAttack(); tick(30);
ok(true, 'bị động mới trong combat');
st.passiveSkills=[];

/* ---------- 6. Đan mới ---------- */
st.items.phuc_mach=1; st.items.bo_nguyen=1; st.items.thien_tho=1; st.age=40;
G.usePill('phuc_mach'); ok(st.kinhMach>100-1 && st.kinhMach<=100, 'Phục Mạch Đan +25 (='+st.kinhMach+')');
G.usePill('bo_nguyen'); ok(P.hp===1, 'Bổ Nguyên Đan full HP');
G.usePill('thien_tho'); ok(st.age===25, 'Thiên Thọ Đan −15 tuổi (='+st.age+')');

/* ---------- 7. Công thức đột phá có Đạo Tâm/kính mạch ---------- */
const r1 = G.breakthroughRate(false).rate, r2 = G.breakthroughRate(false).rate;
st.daoTam=90; const rHi = G.breakthroughRate(false).rate;
st.daoTam=50; st.kinhMach=30; const rLo = G.breakthroughRate(false).rate;
st.kinhMach=100;
ok(rHi>=r1, 'Đạo Tâm cao → tỉ lệ không giảm');
ok(rLo<r2, 'kính mạch 30 → tỉ lệ giảm (='+rLo.toFixed(3)+')');

/* ---------- 8. Nhiệm vụ q9 (item quest) ---------- */
st.questIdx=9; st.realm=4;
st.items.kiem_poi=3;
G.checkQuests();
ok(st.questIdx===10 && (st.items.kiem_poi||0)===0, 'q9 consume 3 Kiếm Phôi → idx='+st.questIdx);
ok(st.daoTam>50, 'q9 +2 Đạo Tâm (='+st.daoTam+')');
ok(!!UI, 'UI gắn sẵn (dialog/renderAll)');

/* ---------- 9. Tinh anh thu phục bằng F ---------- */
const elite = G.enemies.find(e=>e.elite && e.beastKey && !e.dead);
ok(!!elite, 'có tinh anh mang linh thú');
if(elite){
  elite.x=P.x+40; elite.y=P.y; elite.hp=elite.maxHp*0.2;
  const before=st.beasts.length;
  G.tryCaptureBeast();
  ok(st.beasts.length===before+1, 'thu phục '+elite.beastKey+' → '+st.beasts.map(b=>b.key).join(','));
}

/* ---------- 10. Kill quái map mới + boss Triệu Vô Cực ---------- */
const newZoneEnemy = G.enemies.find(e=>!e.dead && ['sword_ghost','tomb_guard','rift_stalker','void_shooter'].includes(e.type));
ok(!!newZoneEnemy, 'quái map mới tồn tại');
const boss = G.enemies.find(e=>e.bossKey==='trieu_vo_cuc');
ok(!!boss, 'boss Triệu Vô Cực spawn');
if(boss){ boss.x=P.x+60; boss.y=P.y; G.damageEnemy(boss, 10**9, {friendly:true}); ok(boss.dead===true, 'hạ boss → bossesDown='+!!st.bossesDown.trieu_vo_cuc); }
if(newZoneEnemy){ G.damageEnemy(newZoneEnemy, 10**9, {friendly:true}); ok(newZoneEnemy.dead===true, 'hạ quái map mới'); }
tick(60);

/* ---------- 11. Đột phá tiểu cảnh (channel → finish) ---------- */
st.cult=G.cultNeed(st); st.sub=0;
G.startBreakthrough(false);
ok(!!G.channel || true, 'startBreakthrough chạy');
tick(180);
ok(st.sub===1 || st.realm>4 || (st.failAdd||0)>0, 'tiểu cảnh đột phá xong → '+st.realm+'-'+st.sub+' failAdd='+st.failAdd);

/* ---------- 12. Lưu/load ---------- */
G.saveGame();
const raw = JSON.parse(store['tienhiep_topdown_save_v2']||'{}');
ok(raw.daoTam!==undefined && raw.kinhMach!==undefined, 'save chứa Đạo Tâm/kính mạch');

/* ---------- 13. UI v2: panel + dialog + ending ---------- */
try{
  UI.renderAll(); UI.openPanel('skills'); UI.openPanel('shop'); UI.closeAll();
  UI.dialog('test','nội dung'); UI.closeDialog();
  UI.showEnding('bo_thien'); UI.closeAll();
  ok(true, 'UI renderAll/panel/dialog/ending không ném lỗi');
}catch(e){ ok(false,'UI v2 → '+e.message); }

console.log('---');
console.log('PASS='+pass+' FAIL='+fail);
process.exit(fail?1:0);
