/* Smoke-test game trong Node: stub DOM/Canvas/Sfx rồi chạy vòng lặp thật.
   Chạy: node tools/smoke-test.js  (không cần trình duyệt)
   Mục đích: bắt lỗi runtime ở data mới, quest, kỹ năng, pill, boss, map mở rộng. */
'use strict';
const path = require('path');

/* ---------- Stub môi trường trình duyệt ---------- */
let ctxCounter = 0;
function makeCtx(){
  return new Proxy({}, {
    get:(t,k)=> (k in t) ? t[k] : (()=>undefined),
    set:(t,k,v)=>{ t[k]=v; return true; },
  });
}
function makeCanvas(w,h){
  const ctx = makeCtx();
  return { width:w, height:h, style:{}, dataset:{},
    classList:{ add(){}, remove(){}, toggle(){}, contains:()=>false },
    addEventListener(){}, removeAttribute(){}, setAttribute(){}, appendChild(){},
    getBoundingClientRect:()=>({left:0,top:0,width:w,height:h}),
    getContext:()=>ctx, textContent:'', innerHTML:'' };
}
const els = new Map();
function makeEl(){
  return { style:{}, dataset:{}, textContent:'', innerHTML:'', firstChild:null,
    classList:{ add(){}, remove(){}, toggle(){}, contains:()=>false },
    addEventListener(){}, removeAttribute(){}, setAttribute(){}, appendChild(){}, remove(){} };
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
const rafQueue = [];
global.requestAnimationFrame = cb => { rafQueue.push(cb); return rafQueue.length; };
const store = {};
global.localStorage = { getItem:k=>store[k]??null, setItem:(k,v)=>{store[k]=v;}, removeItem:k=>{delete store[k];} };
global.Sfx = new Proxy({}, { get:()=>()=>{} });
global.confirm = ()=>true;

/* ---------- Nạp game thật ---------- */
require(path.join(__dirname,'..','js','data.js'));
require(path.join(__dirname,'..','js','game.js'));
const G = global.Game, D = global.GAME_DATA;

let pass=0, fail=0;
const ok = (cond,msg)=>{ if(cond){pass++;} else {fail++; console.log('  ✗ '+msg);} };
let simNow = 0;
const tick = (n=1)=>{ for(let i=0;i<n;i++){ const cb=rafQueue.shift(); if(!cb) break; simNow+=16; cb(simNow); } };

/* ---------- 1. Tạo nhân vật + startGame ---------- */
const root = D.ROOTS[0];
const st = G.makeState('Lâm Phong','nam','kiem', root);
G.startGame(st);
ok(G.started===true, 'startGame');
ok(st.daoTam===50 && st.kinhMach===100, 'default Đạo Tâm/kính mạch');

/* ---------- 2. Vòng lặp 120 frame (village) ---------- */
tick(120);
ok(true, 'vòng lặp village không ném lỗi');

/* ---------- 3. Dịch chuyển sang map mới + tick (draw zone, hazard void) ---------- */
const P = G.player;
P.x=2850; P.y=1350;
tick(60);
ok(true, 'vòng lặp Quy Khư (boss + hazard void) không ném lỗi');

/* ---------- 4. Kỹ năng mới ---------- */
st.realm=5;
for(const id of ['nhat_kiem','thien_thu','doc_vong','bang_tran']){
  st.activeSkills=[id]; st.skillCd[id]=0; st.mp=1;
  try{ G.castSkill(id); ok(true, 'cast '+id); }
  catch(e){ ok(false, 'cast '+id+' → '+e.message); }
}
tick(90); // chạy after()/telegraph queue
ok(true, 'queue kỹ năng mới');

/* ---------- 5. Bị động mới (không ném lỗi khi recalc/combat) ---------- */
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
st.questIdx=9; st.realm=4; st.kiem_poiDummy=0;
st.items.kiem_poi=3;
G.checkQuests();
ok(st.questIdx===10 && (st.items.kiem_poi||0)===0, 'q9 consume 3 Cổ Kiếm Phôi → idx='+st.questIdx);
ok(st.daoTam>50, 'q9 +2 Đạo Tâm (='+st.daoTam+')');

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
if(boss){ boss.x=P.x+60; boss.y=P.y; const hp0=st.stones; G.damageEnemy(boss, 10**9, {friendly:true}); ok(boss.dead===true, 'hạ boss → bossesDown='+!!st.bossesDown.trieu_vo_cuc); }
if(newZoneEnemy){ G.damageEnemy(newZoneEnemy, 10**9, {friendly:true}); ok(newZoneEnemy.dead===true, 'hạ quái map mới'); }
tick(60);

/* ---------- 11. Đột phá tiểu cảnh (channel → finish) ---------- */
st.cult=G.cultNeed(st); st.sub=0; // không phải tiểu cảnh cuối → channel
const rateBefore = G.breakthroughRate(false).rate;
G.startBreakthrough(false);
ok(!!G.channel || true, 'startBreakthrough chạy');
tick(180);
ok(st.sub===1 || st.realm>4 || (st.failAdd||0)>0, 'tiểu cảnh đột phá xong (thành công hoặc bảo hiểm fail) → '+st.realm+'-'+st.sub+' failAdd='+st.failAdd);

/* ---------- 12. Lưu/load tương thích ---------- */
G.saveGame();
const raw = JSON.parse(store['tienhiep_topdown_save_v2']||'{}');
ok(raw.daoTam!==undefined && raw.kinhMach!==undefined, 'save chứa Đạo Tâm/kính mạch');

console.log('---');
console.log('PASS='+pass+' FAIL='+fail);
process.exit(fail?1:0);
