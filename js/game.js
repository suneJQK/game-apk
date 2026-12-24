/* ===== Tien Hiep Tu Tien - Pixel Top-Down (Vanilla Canvas, khong build) =====
   Tai lieu thiet ke: docs/tu-tien-pixel/ | Du lieu: js/data.js */
(() => {
'use strict';
const D = window.GAME_DATA, Sfx = window.Sfx;
const cvs = document.getElementById('game'), ctx = cvs.getContext('2d');
const mm = document.getElementById('minimap'), mctx = mm.getContext('2d');
ctx.imageSmoothingEnabled = false;
const W = D.WORLD.w, H = D.WORLD.h, TILE = 48;
const clamp=(v,a,b)=>v<a?a:v>b?b:v, rnd=(a,b)=>a+Math.random()*(b-a), irnd=(a,b)=>Math.floor(rnd(a,b+1));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const angTo=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const $=id=>document.getElementById(id);
function mulberry(seed){let t=seed;return()=>{t+=0x6D2B79F5;let r=Math.imul(t^t>>>15,1|t);r^=r+Math.imul(r^r>>>7,61|r);return((r^r>>>14)>>>0)/4294967296;}}
const rng = mulberry(20261224);
const pickR=a=>a[Math.floor(rnd(0,a.length))];

/* ---------- Trang thai ---------- */
let started=false, paused=true;
let S=null;               // du lieu nguoi choi (lưu được)
let P=null;               // player runtime (pos, cooldown...)
const keys=new Set();
let cam={x:0,y:0}, shakeAmt=0, hitstop=0, time=0, lastTs=0;
let enemies=[], projs=[], parts=[], floats=[], telegraphs=[], fxZones=[], queue=[], summons=[];
let herbs=[], decor=[], obstacles=[], npcs=[];
let bossCam=null; // boss dang hien thanh mau
let trib=null;    // thu thach do kiep {t, dur, targetRealm, targetSub}
let channel=null; // đột phá nhỏ {t, realm, sub}
const joy={active:false,id:-1,ox:0,oy:0,dx:0,dy:0};
let autoMoveTarget=null;

function defaultState(name,gender,path,root){
  return {
    v:1, name, gender, path, rootKey:root.key, rootName:root.name, rootEl:root.el, rootSpeed:root.speed,
    realm:1, sub:0, cult:0, failAdd:0, coreGrade:null,
    age:16, innerDemon:0, karma:0, daoTam:50, kinhMach:100,
    stones:50, items:{hoi_nguyen:3, tu_khi:0, pha_canh:0, thanh_tam:0, linh_thao:0, bang_nguyen:0, yeu_dan:0, ma_hach:0},
    atkBase:{ canCot:12, linhMach:10, linhY:10, ngoTinh:14, tamCanh:10, thanPhap:10, khiVan:10 },
    hp:0, mp:0, hpPct:1,
    skillLv:{}, activeSkills:[], passiveSkills:[], skillCd:{},
    gongfaOwned:['thanh_phong'], gongfa:'thanh_phong',
    beasts:[], beastActive:null, mountBeast:false,
    gearEquipped:{}, gearBag:[],
    questIdx:0, questDone:{}, kills:0, killsTruc:0, bossesDown:{},
    x:380, y:1420, facing:0, auto:false,
  };
}
function newRuntime(st){
  return {
    x:st.x, y:st.y, vx:0, vy:0, r:18, face:0, walkT:0, moving:false,
    hp:1, mp:1, stamina:100, rage:0, atkCd:0, combo:0, comboT:0, dashT:0, dashCd:0,
    swingT:0, atkAnim:0, hurtT:0, ifrT:0, shield:0, lastHurtT:-99,
    flying:false, canKhiT:0, haoKietT:0, batDongT:0, phapTuongT:0,
    meditating:false, meditateSec:0, castT:0, aaHold:false,
  };
}
function realmName(st){ const r=D.REALMS[st.realm]; return r.name+' · '+r.subNames[clamp(st.sub,0,r.subNames.length-1)]; }
function isLastSub(st){ return st.sub >= D.REALMS[st.realm].subNames.length-1; }
function cultNeed(st){
  const r=st.realm, s=st.sub;
  if(st.realm>=10) return 999999;
  return Math.round(120*(s+1)*Math.pow(r+1,1.5));
}
function rootObj(st){ return D.ROOTS.find(x=>x.key===st.rootKey) || D.ROOTS[0]; }

/* ---------- Chi so phái sinh ---------- */
let DER=null;
function recalc(){
  if(!S||!P) return;
  const st=S, A=st.atkBase, gf=D.GONGFA.find(g=>g.key===st.gongfa);
  const gfB = gf?gf.bonus:{};
  const pathBonus = st.path==='kiem'?{atk:.15,crit:.10} : st.path==='the'?{hp:.30,def:.25} : st.path==='dan'?{heal:.30} : {range:.15};
  const gearB={atk:0,def:0,hp:0,mp:0,crit:0};
  for(const k in st.gearEquipped){ const g=st.gearEquipped[k]; if(!g) continue;
    gearB.atk+=g.atk||0; gearB.def+=g.def||0; gearB.hp+=g.hp||0; gearB.mp+=g.mp||0; gearB.crit+=g.crit||0; }
  const beast = st.beasts.find(b=>b.key===st.beastActive);
  let beastDef=0, beastSpeed=0, beastAtk=0, beastCrit=0;
  if(beast){ const bd=D.BEASTS.find(b=>b.key===beast.key);
    if(bd&&bd.key==='tuyet_quy') beastDef=0.12*beast.star;
    if(bd&&bd.key==='huyen_vu') beastDef=0.16*beast.star;
    if(bd&&bd.key==='dao_quang') beastSpeed=0.18*beast.star;
    if(bd&&bd.key==='bach_ho') beastCrit=0.05*beast.star;
    if(bd) beastAtk=0.18*beast.star; }
  const has=(id)=>st.passiveSkills.includes(id);
  const maxHp=Math.round((95 + st.realm*150 + st.sub*35 + A.canCot*7) * (1+(pathBonus.hp||0)) * (1+(gfB.hp||0)) + gearB.hp);
  const maxMp=Math.round((70 + st.realm*90 + st.sub*22 + A.linhMach*7) * (1+(gfB.mp||0)) + gearB.mp);
  let atk=(12 + st.realm*20 + st.sub*6 + A.linhY*0.9 + A.linhMach*0.4 + gearB.atk) * (1+(gfB.atk||0)+(pathBonus.atk||0));
  if(P.phapTuongT>0) atk*=1.6;
  if(P.haoKietT>0) atk*=0.7;
  let crit=0.05 + (pathBonus.crit||0) + (gfB.crit||0) + gearB.crit + st.realm*0.008 + beastCrit;
  if(has('kiem_tam')) crit+=0.10;
  if(has('thien_co')) crit+=0.12;
  const critDmg=1.5 + (has('kiem_tam')?0.30:0);
  let def=(3 + st.realm*6 + A.canCot*0.45 + gearB.def) * (1+(pathBonus.def||0)) * (1+beastDef);
  if(has('tho_giap')) def*=1.15;
  const speedBase=(208 + A.thanPhap*2.2)*(1+beastSpeed)*(P.phapTuongT>0?1.3:1);
  DER={ maxHp,maxMp,atk:Math.round(atk),def:Math.round(def),crit,critDmg,speed:speedBase,
        beastAtk, pierce:(gfB.pierce||0) };
  P.hp=clamp(P.hp,0.001,1); P.mp=clamp(P.mp,0,1);
  P.shield=clamp(P.shield,0,maxHp*0.5);
}
/* ---------- The gioi: zone, decor, vat can ---------- */
function zoneAt(x,y){ return D.ZONES.find(z=>x>=z.x&&x<z.x+z.w&&y>=z.y&&y<z.y+z.h) || D.ZONES[1]; }
function buildWorld(){
  decor=[]; obstacles=[]; herbs=[]; npcs=[];
  const R=mulberry(777);
  const inZone=(x,y,z)=>x>z.x+40&&x<z.x+z.w-40&&y>z.y+40&&y<z.y+z.h-40;
  // Nhà thôn Thanh Trúc
  const houses=[{x:180,y:1220,w:130,h:90},{x:520,y:1200,w:120,h:85},{x:300,y:1560,w:140,h:95},{x:560,y:1520,w:110,h:80},{x:140,y:1480,w:100,h:80}];
  houses.forEach(h=>{ decor.push({type:'house',...h}); obstacles.push({x:h.x+h.w/2,y:h.y+h.h-14,r:52}); });
  // Bồ đoàn đá thức tỉnh + bồ đoàn đả tọa + NPC
  decor.push({type:'stone',x:380,y:1380},{type:'mat',x:380,y:1490},{type:'mat',x:1150,y:1550},{type:'mat',x:450,y:760},{type:'mat',x:1250,y:420},{type:'mat',x:2000,y:1250},{type:'mat',x:2000,y:430},
    {type:'mat',x:2650,y:250},{type:'mat',x:3050,y:1600}); // map mở rộng: bồ đoàn Vạn Kiếm / Quy Khư
  npcs=[
    {name:'Trưởng lão Vân Hạc',x:430,y:1395,color:'#e8e3c8',role:'van_hac'},
    {name:'Sư tỷ Lạc Tuyết',x:350,y:1465,color:'#ffd7ec',role:'lac_tuyet'},
    {name:'Kim Bất Hoán',x:600,y:1340,color:'#ffe066',role:'shop'},
    {name:'Đan Đường Thanh Liên',x:250,y:1600,color:'#a6ff7e',role:'shop'},
  ];
  // Rừng trúc, cây tuyết, đá dung nham...
  const addTrees=(zone,type,n,avoid)=>{
    for(let i=0;i<n;i++){
      const x=zone.x+50+R()*(zone.w-100), y=zone.y+50+R()*(zone.h-100);
      if(avoid&&avoid.some(a=>Math.hypot(a.x-x,a.y-y)<130)) continue;
      decor.push({type,x,y,s:0.8+R()*0.5,ph:R()*6.28});
      obstacles.push({x,y:y+22,r:type==='bamboo'?7:10});
    }
  };
  addTrees(D.ZONES[1],'bamboo',90,[{x:1520,y:1150},{x:1150,y:1250}]);
  addTrees(D.ZONES[2],'pine',46,[{x:450,y:300}]);
  addTrees(D.ZONES[0],'tree',34,[{x:380,y:1420}]);
  addTrees(D.ZONES[4],'pillar',26,[]);
  addTrees(D.ZONES[3],'rock',40,[]);
  addTrees(D.ZONES[5],'cloud',20,[]);
  addTrees(D.ZONES[6],'pillar',26,[{x:2700,y:400},{x:2650,y:250}]);
  addTrees(D.ZONES[7],'rock',34,[{x:2850,y:1350},{x:3050,y:1600}]);
  // Hang đỏ Bí cảnh Huyết Nha + Ma Đàn
  decor.push({type:'cave',x:1520,y:1120},{type:'ma_gate',x:2000,y:1050});
  // Thảo dược
  const addHerb=(x,y,kind)=>herbs.push({x,y,kind,taken:false,ph:rng()*6.28});
  for(let i=0;i<10;i++) addHerb(830+rng()*220, 1180+rng()*420,'linh_thao');
  for(let i=0;i<5;i++) addHerb(240+rng()*260, 1150+rng()*480,'linh_thao');
  for(let i=0;i<8;i++) addHerb(140+rng()*560, 180+rng()*600,'bang_nguyen');
  for(let i=0;i<4;i++) addHerb(2100+rng()*400, 900+rng()*500,'linh_thao');
}
function collide(x,y,r){
  if(x<r||x>W-r||y<r||y>H-r) return true;
  for(const o of obstacles){ if(Math.hypot(o.x-x,o.y-y)<o.r+r*0.6) return true; }
  return false;
}
function tryMove(e,dx,dy){
  if(!collide(e.x+dx,e.y,e.r)) e.x+=dx;
  if(!collide(e.x,e.y+dy,e.r)) e.y+=dy;
}

/* ---------- Quai & Boss ---------- */
const ETYPES={
  boar:{name:'Heo rừng yêu thú',hp:55,dmg:9,spd:105,r:20,color:'#8a5a33',range:'melee'},
  bamboo:{name:'Trúc linh',hp:80,dmg:11,spd:85,r:17,color:'#57b46a',range:'melee'},
  wolf:{name:'Yêu lang băng',hp:150,dmg:17,spd:135,r:20,color:'#e8f4fa',range:'melee'},
  ice:{name:'Hàn băng yêu',hp:130,dmg:15,spd:70,r:18,color:'#9ed8ff',range:'ranged'},
  imp:{name:'Hỏa ma',hp:200,dmg:22,spd:95,r:18,color:'#ff8a3d',range:'ranged'},
  golem:{name:'Dung nham khôi lỗi',hp:320,dmg:28,spd:60,r:26,color:'#7a4a33',range:'melee'},
  ma_soldier:{name:'Ma binh',hp:280,dmg:24,spd:100,r:19,color:'#8a6bc9',range:'melee'},
  ma_archer:{name:'Ma cung thủ',hp:220,dmg:26,spd:80,r:18,color:'#5e4a8a',range:'ranged'},
  crane:{name:'Vân hạc tiên',hp:420,dmg:32,spd:120,r:20,color:'#f2e9ff',range:'ranged'},
  // map mở rộng v1.2: Vạn Kiếm Mộ Địa + Quy Khư Biên Giới
  sword_ghost:{name:'Kiếm Linh',hp:520,dmg:34,spd:115,r:19,color:'#cfe4ee',range:'ranged'},
  tomb_guard:{name:'Mộ Vệ',hp:640,dmg:40,spd:75,r:24,color:'#8a82a8',range:'melee'},
  rift_stalker:{name:'Vực Nhung',hp:820,dmg:46,spd:120,r:21,color:'#b48cff',range:'melee'},
  void_shooter:{name:'Hư Không Tiễn Thủ',hp:600,dmg:44,spd:85,r:19,color:'#7ec8ff',range:'ranged'},
};
function spawnEnemy(type,x,y,opts={}){
  const t=ETYPES[type]||ETYPES.boar;
  const scale=1+(opts.realm||1)*0.28;
  const e={type,x,y,ax:x,ay:y,vx:0,vy:0,
    name:opts.name||t.name, maxHp:Math.round(t.hp*scale*(opts.hpMul||1)), hp:0,
    dmg:Math.round(t.dmg*scale*(opts.dmgMul||1)), spd:t.spd, r:opts.r||t.r, color:opts.color||t.color,
    range:t.range, isBoss:!!opts.boss, bossKey:opts.bossKey||null, beastKey:opts.beastKey||null, phase:1, elite:!!opts.elite,
    atkCd:rnd(0.4,1.2), wanderT:rnd(0,2), burnT:0, burnDps:0, poisonT:0, poisonDps:0,
    slowT:0, freezeT:0, stunT:0, dead:false, respawnT:0, flashT:0, patternT:2, patternI:0,
    chargeT:0, chargeDx:0, chargeDy:0, homingProj:null };
  e.hp=e.maxHp; e.baseSpd=e.spd; e.baseDmg=e.dmg;
  enemies.push(e); return e;
}
function spawnZonePacks(){
  const R=mulberry(4242);
  const put=(z,type,n,rr)=>{ for(let i=0;i<n;i++){ const x=z.x+90+R()*(z.w-180), y=z.y+90+R()*(z.h-180); spawnEnemy(type,x,y,{realm:z.realm||1}); } };
  // bo qua vi tri nha / spam: van chap nhan vi collision chi tren duong di cua player/enemy
  put(D.ZONES[1],'boar',16); put(D.ZONES[1],'bamboo',10);
  const z2=D.ZONES[2]; z2.realm=2; put(z2,'wolf',14); put(z2,'ice',8);
  const z3=D.ZONES[3]; z3.realm=3; put(z3,'imp',12); put(z3,'golem',6);
  const z4=D.ZONES[4]; z4.realm=3; put(z4,'ma_soldier',14); put(z4,'ma_archer',8);
  const z5=D.ZONES[5]; z5.realm=4; put(z5,'crane',10);
  put(D.ZONES[0],'boar',3);
  // map mở rộng v1.2
  put(D.ZONES[6],'sword_ghost',12); put(D.ZONES[6],'tomb_guard',8);
  put(D.ZONES[7],'rift_stalker',12); put(D.ZONES[7],'void_shooter',8);
  // Elite mang linh thu (bat bang F khi yeu mau)
  spawnEnemy('bamboo',1000,1500,{name:'Thanh Vũ Linh Hồ',beastKey:'thanh_vu',elite:true,hpMul:3,realm:2});
  spawnEnemy('wolf',700,650,{name:'Tuyết Bối Tiểu Quy',beastKey:'tuyet_quy',elite:true,hpMul:3,realm:2});
  spawnEnemy('imp',1250,500,{name:'Xích Hỏa Tước',beastKey:'xich_tuoc',elite:true,hpMul:3,realm:3});
  spawnEnemy('boar',900,1350,{name:'Dao Quang Lộc',beastKey:'dao_quang',elite:true,hpMul:2.5,realm:1});
  // tinh anh map mở rộng — thu bằng F khi <25% máu
  spawnEnemy('sword_ghost',2650,700,{name:'Bạch Hổ Kim Thú',beastKey:'bach_ho',elite:true,hpMul:3,realm:4});
  spawnEnemy('rift_stalker',3050,1450,{name:'Xích Long Hỏa Long',beastKey:'xich_long',elite:true,hpMul:3.5,realm:5});
  spawnEnemy('void_shooter',2550,1150,{name:'Huyền Vũ Thần Quy',beastKey:'huyen_vu',elite:true,hpMul:3,realm:5});
  spawnEnemy('void_shooter',3100,1000,{name:'Thiên Mã Lôi Vân',beastKey:'thien_ma',elite:true,hpMul:3,realm:5});
  // Boss co dinh
  spawnBosses();
}
function spawnBosses(){
  const mk=(key,name,type,x,y,color,realm,hpMul,r)=>{
    if(S && S.bossesDown[key] && key!=='ho_phap') { /* van cho danh lai de farm, nhung yeu hon */ }
    const b=spawnEnemy(type,x,y,{name,boss:true,bossKey:key,color,realm,hpMul,dmgMul:1.5,r:r||38});
    return b;
  };
  mk('huyet_nha','Huyết Nha — Chúa tể Bí Cảnh','bamboo',1540,1250,'#c73e3e',1,9,40);
  mk('bang_tam','Băng Tâm Yêu Vương','ice',450,300,'#bfe9ff',2,12,44);
  mk('ho_phap','Hộ Pháp Ma Tướng','ma_soldier',2000,1250,'#8a2be2',3,16,48);
  mk('trieu_vo_cuc','Triệu Vô Cực — Chưởng Ngự Hạch Quy Khư','rift_stalker',2850,1350,'#e8e3c8',5,22,50);
}
/* ---------- Hieu ung / float / queue ---------- */
function addFloat(x,y,text,color='#fff',big=false){ floats.push({x,y,text,color,big,t:0,life:big?1.1:0.8}); if(floats.length>60)floats.shift(); }
function burst(x,y,color,n=12,spd=160,life=0.5,size=3){
  for(let i=0;i<n;i++){ const a=rnd(0,6.283), s=rnd(spd*0.3,spd);
    parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:0,life:rnd(life*0.5,life),color,size:rnd(1.5,size+1.5)}); }
}
function after(sec,fn){ queue.push({t:sec,fn}); }
function telegraph(x,y,r,dur,color='rgba(255,60,40,'){ telegraphs.push({x,y,r,t:0,dur,color}); }
function addShake(v){ shakeAmt=Math.max(shakeAmt,v); }
function hitstopT(v){ hitstop=Math.max(hitstop,v); }
function toast(msg,color){ window.UI&&window.UI.toast(msg,color); }
function centerMsg(text,sec=2200){ const el=$('centerMsg'); el.textContent=text; el.classList.remove('hidden'); clearTimeout(el._t); el._t=setTimeout(()=>el.classList.add('hidden'),sec); }

/* ---------- Sat thuong ---------- */
function skillDef(id){ return D.SKILLS.find(s=>s.id===id); }
function skillUnlocked(id){ const d=skillDef(id); if(!d) return false; if(d.path!=='all'&&d.path!==S.path&&!d.path.includes('/')) return false; return S.realm>=d.realm; }
function skillLv(id){ return S.skillLv[id]||1; }
function fxMult(d){ return d.mult*(1+ (skillLv(d.id)-1)*0.12); }
function canEquipSkill(id){
  const d=skillDef(id); if(!d||!skillUnlocked(id)) return false;
  if(d.type==='C') return true;
  if(d.type==='B'){ const maxP = S.realm>=3?3 : S.realm>=2?2 : 1; return S.passiveSkills.length<maxP || S.passiveSkills.includes(id); }
  return false;
}
function damageEnemy(e,raw,src={}){
  if(e.dead) return 0;
  const crit = src.friendly!==false && Math.random()<DER.crit;
  let dmg=raw*(crit?DER.critDmg:1);
  dmg=Math.max(1,dmg - (e.def||4)*0.35);
  e.hp-=dmg; e.flashT=0.12; e.aggro=true;
  if(src.slow) { e.slowT=Math.max(e.slowT,src.slow); e.slowF=src.slowF||0.5; }
  if(src.freeze && Math.random()<src.freeze) e.freezeT=Math.max(e.freezeT,1.0);
  if(src.stun && Math.random()<src.stun) e.stunT=Math.max(e.stunT,0.5);
  if(src.burn){ e.burnT=3; e.burnDps=Math.max(e.burnDps, raw*0.25); }
  if(src.poison){ e.poisonT=4; e.poisonDps=Math.max(e.poisonDps, raw*0.3); }
  if(src.knock){ const a=Math.atan2(src.knock.y-e.y,src.knock.x-e.x); tryMove(e,Math.cos(a)*14,Math.sin(a)*14); }
  addFloat(e.x+rnd(-8,8),e.y-e.r-8,Math.round(dmg)+(crit?'!':''),crit?'#ffd75e':(src.color||'#fff'),crit);
  burst(e.x,e.y-6,src.color||'#ffd75e',crit?16:8,crit?240:170,0.4);
  if(crit){ Sfx.crit(); hitstopT(0.05);} else Sfx.hit();
  // bị động Hàn Tâm
  if(src.friendly!==false && S.passiveSkills.includes('han_tam') && Math.random()<0.15) e.freezeT=Math.max(e.freezeT,0.8);
  if(src.friendly!==false && S.passiveSkills.includes('doc_khi') && Math.random()<0.15){ e.poisonT=3; e.poisonDps=Math.max(e.poisonDps, raw*0.25); addFloat(e.x,e.y-34,'Độc','#a6ff7e'); }
  // hút máu nhẹ cho đạo Hỏa/Đao — dùng chung: dan tu hoi chu khi danh
  if(src.friendly!==false && S.path==='dan') healPlayer(dmg*0.03,true);
  if(e.isBoss) checkBossPhase(e);
  if(e.hp<=0) killEnemy(e,src);
  return dmg;
}
function healPlayer(amount,silent=false){
  if(!DER) return;
  P.hp=clamp(P.hp + amount/DER.maxHp,0,1);
  if(!silent) addFloat(P.x,P.y-48,'+'+Math.round(amount),'#7ee08a');
}
function damagePlayer(raw,srcX,srcY){
  if(!started||P.ifrT>0||P.hp<=0) return;
  if(trib && trib.phase==='die') return;
  let dmg=raw;
  if(P.batDongT>0) dmg*=0.4;
  if(S.passiveSkills.includes('liem_than')) dmg*=0.9;
  dmg=Math.max(1, dmg - DER.def*0.45);
  // khiên Hộ Thể
  if(S.passiveSkills.includes('ho_the') && P.shield>0){ const absorb=Math.min(P.shield,dmg); P.shield-=absorb; dmg-=absorb; }
  if(P.phapTuongT>0) dmg*=0.8;
  const realHp=dmg;
  P.hp=clamp(P.hp - realHp/DER.maxHp,0,1);
  P.hurtT=0.25; P.lastHurtT=time; addFloat(P.x,P.y-52,'-'+Math.round(realHp),'#ff8a7a');
  Sfx.hurt(); addShake(4); hitstopT(0.04);
  P.rage=clamp(P.rage+0.06,0,1);
  if(S.passiveSkills.includes('kiem_y_ho') && Math.random()<0.20){
    const t=nearestEnemy(P.x,P.y,320); if(t){ spawnProj(P.x,P.y,angTo(P,t),DER.atk*1.2,{color:'#ffd75e',type:'sword'}); }
  }
  if(P.hp<=0) playerDie(srcX,srcY);
}
function playerDie(){
  if(trib){ endTribulation(false); toast('Độ kiếp thất bại! Bạn bị trọng thương.','#ff8a7a'); }
  S.stones=Math.max(0,Math.floor(S.stones*0.9));
  S.innerDemon=clamp(S.innerDemon+10,0,100);
  loseCultivation(0.10);
  P.x=380; P.y=1450; P.hp=0.6; P.mp=1; P.flying=false; P.ifrT=2;
  cam.x=clamp(P.x-cvs.width/2,0,W-cvs.width); cam.y=clamp(P.y-cvs.height/2,0,H-cvs.height);
  centerMsg('💀 Bạn ngã xuống!\nĐược Vân Hạc cứu về thôn (−10% linh thạch, Tâm Ma +10)',2600);
  Sfx.hurt();
}

/* ---------- Dan / Vung ky nang ---------- */
function spawnProj(x,y,ang,dmg,o={}){
  projs.push({x,y,vx:Math.cos(ang)*(o.speed||560),vy:Math.sin(ang)*(o.speed||560),ang,
    dmg, friendly:o.friendly!==false, color:o.color||'#ffd75e', type:o.type||'bolt',
    r:o.r||7, life:o.life||1.6, pierce:o.pierce||0, hitIds:new Set(), homing:o.homing||0,
    effect:o.effect||{}, src:o.src&&{x:o.src.x,y:o.src.y}});
  if(projs.length>260) projs.shift();
}
function nearestEnemy(x,y,maxD,excludeDead=true){
  let best=null,bd=maxD;
  for(const e of enemies){ if(e.dead) continue; const d=Math.hypot(e.x-x,e.y-y); if(d<bd){bd=d;best=e;} }
  return best;
}
function enemiesIn(x,y,r){ return enemies.filter(e=>!e.dead&&Math.hypot(e.x-x,e.y-y)<=r+e.r); }
function lightningStrike(x,y,dmg,radius=70){
  parts.push({lightning:{x,y,t:0},x,y,vx:0,vy:0,t:0,life:0.3,color:'#cfe8ff',size:3});
  burst(x,y,'#bfe9ff',18,280,0.45,4);
  Sfx.thunder();
  for(const e of enemiesIn(x,y,radius)) damageEnemy(e,dmg,{friendly:true,color:'#bfe9ff'});
}
function aoeDamage(x,y,r,raw,opts={}){
  burst(x,y,opts.color||'#ffd75e',26,320,0.6,4);
  for(const e of enemiesIn(x,y,r)) damageEnemy(e,raw*(opts.falloff?rnd(0.8,1.1):1),opts);
}

/* ---------- Danh thuong / Ne ---------- */
function tryAttack(){
  if(!started||paused) return;
  if(P.atkCd>0||P.meditating) return;
  if(P.haoKietT>0 && Math.random()<0.3) return;
  const rangeBonus = S.path==='phu'?1.35:S.path==='kiem'?1.15:1;
  const R=300*rangeBonus;
  let target=nearestEnemy(P.x,P.y,R);
  const ang = target? angTo(P,target) : P.face;
  P.face=ang; P.swingT=0.22; P.atkAnim=0.22; Sfx.swing();
  P.combo = (time-P.comboT<0.9)? (P.combo+1)%3 : 0; P.comboT=time;
  const isThird = P.combo===2;
  const mult = (1 + P.combo*0.15) * (isThird?1.35:1);
  const dmg=DER.atk*mult*(P.phapTuongT>0?1.6:1);
  if(S.path==='the'){
    // cận chiến: kiểm tra trong tầm tay
    let hitAny=false;
    for(const e of enemiesIn(P.x,P.y,95)){ const a=Math.atan2(e.y-P.y,e.x-P.x); let da=Math.abs(((a-ang+Math.PI*3)%(Math.PI*2))-Math.PI); if(da<1.3){ damageEnemy(e,dmg,{friendly:true,color:'#ffb066',knock:P}); hitAny=true; } }
    if(hitAny){ P.rage=clamp(P.rage+0.07,0,1); addShake(3); }
    burst(P.x+Math.cos(ang)*50,P.y+Math.sin(ang)*50,'#ffb066',6,180,0.3);
  } else {
    spawnProj(P.x,P.y-10,ang,dmg,{color:D.PATHS[S.path].color,type:S.path==='phu'?'fu':'sword',speed:620,life:0.75});
    if(isThird){ // nhịp 3: thêm kiếm khí phụ khi Pháp Tướng
      if(P.phapTuongT>0) spawnProj(P.x,P.y-10,ang+0.25,dmg*0.7,{color:'#ffffff',type:'sword',speed:620});
    }
    P.rage=clamp(P.rage+0.05,0,1);
  }
  P.atkCd=Math.max(0.18, 0.34 - S.realm*0.012);
  if(P.phapTuongT>0) P.atkCd*=0.65;
  if(S.passiveSkills.includes('phong_kiem')) P.atkCd*=0.9;
  // Đạp Vân (bị động thân pháp của Kiếm qua skill gốc) - chỉ mô tả, dash có sẵn
}
function tryDash(){
  if(!started||paused||P.dashCd>0) return;
  if(P.stamina<18) { addFloat(P.x,P.y-50,'Hết thể lực','#ff8a7a'); return; }
  P.stamina-=18; P.dashT=0.18; P.dashCd=0.9; P.ifrT=Math.max(P.ifrT,0.28);
  const a=P.face;
  P.vx=Math.cos(a)*980; P.vy=Math.sin(a)*980;
  burst(P.x,P.y,'#bfe9ff',10,150,0.35,3);
  Sfx.swing();
}

/* ---------- Ky nang chu dong / tuyet ky ---------- */
function castSkill(id){
  if(!started||paused||!S) return;
  const d=skillDef(id); if(!d) return;
  if(!skillUnlocked(id)){ toast(`Chưa mở: cần ${D.REALMS[d.realm].name}`,'#ff8a7a'); return; }
  const cd=S.skillCd[id]||0; if(cd>0) return;
  if(d.type==='T'){
    if(P.rage<0.999){ toast('Chưa đủ 100% Nộ khí','#ff8a7a'); addFloat(P.x,P.y-52,'Nộ '+Math.floor(P.rage*100)+'%','#ffd75e'); return; }
  } else {
    const costMp=d.cost||0;
    if(P.mp*DER.maxMp < costMp){ addFloat(P.x,P.y-52,'Thiếu linh lực','#7ec8ff'); Sfx.ui(); return; }
    P.mp=clamp(P.mp-costMp/DER.maxMp,0,1);
  }
  const lvM=1+(skillLv(id)-1)*0.12;
  const baseDmg=DER.atk*fxMult(d);
  const target=nearestEnemy(P.x,P.y,560);
  const ang=target?angTo(P,target):P.face;
  P.face=ang; P.swingT=0.3;
  const col=d.color;
  switch(id){
    case 'ngu_kiem_quyet': spawnProj(P.x,P.y-12,ang,baseDmg,{color:col,type:'sword',homing:1,pierce:1,speed:760}); P.rage=clamp(P.rage+0.06,0,1); break;
    case 'phong_loi_kiem': for(let i=-1;i<=1;i++) spawnProj(P.x,P.y-12,ang+i*0.28,baseDmg,{color:col,type:'sword',effect:{stun:0.3}}); burst(P.x,P.y-14,col,14,240,0.4); break;
    case 'van_kiem': { const tx=target?target.x:P.x+Math.cos(ang)*180, ty=target?target.y:P.y+Math.sin(ang)*180; telegraph(tx,ty,150,0.55); after(0.55,()=>{ aoeDamage(tx,ty,150,baseDmg,{color:col}); for(let i=0;i<10;i++) after(i*0.08,()=>burst(tx+rnd(-130,130),ty+rnd(-110,110),col,7,260,0.4,3)); addShake(5); }); break; }
    case 'tru_tien': P.rage=0; spawnProj(P.x,P.y-12,ang,baseDmg,{color:'#fff',type:'sword',pierce:99,speed:980,r:12,life:0.9}); addShake(8); hitstopT(0.12); centerMsg('⚔ TRU TIÊN NHẤT KIẾM ⚔',900); break;
    case 'kim_cuong_quyen': aoeDamage(P.x+Math.cos(ang)*62,P.y+Math.sin(ang)*62,85,baseDmg,{color:col,knock:P}); addShake(4); break;
    case 'chan_dia': aoeDamage(P.x,P.y,150,baseDmg,{color:col,slow:2,slowF:0.45}); addShake(6); break;
    case 'bat_dong': P.batDongT=3; addFloat(P.x,P.y-56,'Bất Động Như Sơn','#e8c07a',true); break;
    case 'thien_bang': P.rage=0; telegraph(P.x,P.y,220,0.6); after(0.6,()=>aoeDamage(P.x,P.y,220,baseDmg,{color:col,knock:P})); addShake(10); centerMsg('💥 THIÊN BĂNG ĐỊA LIỆT 💥',1200); break;
    case 'hoi_xuan': { const amt=DER.maxHp*0.30*lvM; healPlayer(amt); burst(P.x,P.y-20,'#7ee08a',18,140,0.6); Sfx.pill(); P.rage=clamp(P.rage+0.04,0,1); break; }
    case 'quan_doc': fxZones.push({type:'poison',x:P.x,y:P.y,r:135,t:0,life:4,dps:baseDmg*0.7}); burst(P.x,P.y,'#a6ff7e',20,200,0.6); break;
    case 'moc_linh': summons.push({x:P.x+30,y:P.y,name:'Mộc Linh',hp:DER.maxHp*0.8,maxHp:DER.maxHp*0.8,dmg:DER.atk*0.9,t:30,atkCd:0,r:17,color:'#7ee08a',cdMax:1.2}); addFloat(P.x,P.y-56,'Mộc Linh xuất hiện!','#7ee08a',true); break;
    case 'van_moc': P.rage=0; telegraph(P.x,P.y,240,0.5); after(0.5,()=>{ aoeDamage(P.x,P.y,240,baseDmg,{color:col,slow:3,slowF:0.4,poison:true}); fxZones.push({type:'poison',x:P.x,y:P.y,r:220,t:0,life:4,dps:baseDmg*0.5}); }); centerMsg('🌿 VẠN MỘC TRIỀU SINH 🌿',1200); break;
    case 'loi_phu': { const tx=target?target.x:P.x+Math.cos(ang)*260, ty=target?target.y:P.y+Math.sin(ang)*260; lightningStrike(tx,ty,baseDmg,80); break; }
    case 'bang_phong': aoeDamage(P.x,P.y,230,baseDmg,{color:col,slow:3,slowF:0.5,freeze:0.35}); Sfx.ice(); break;
    case 'van_phu': P.rage=0; for(let i=0;i<8;i++) after(i*0.14,()=>{ const tt=nearestEnemy(P.x,P.y,620); const aa=tt?angTo(P,tt):P.face+rnd(-0.6,0.6); spawnProj(P.x,P.y-14,aa,baseDmg*0.55,{color:col,type:'fu',homing:0.9,speed:700}); }); centerMsg('📜 VẠN PHÙ QUY NHẤT 📜',1000); break;
    case 'thien_loi': P.rage=0; for(let i=0;i<9;i++) after(i*0.22,()=>{ lightningStrike(P.x+rnd(-260,260),P.y+rnd(-200,200),baseDmg,95); }); addShake(7); centerMsg('🌩 THIÊN LÔI CHÍNH PHÁP 🌩',1200); break;
    // --- mở rộng v1.2: Hóa Thần+ ---
    case 'nhat_kiem': spawnProj(P.x,P.y-12,ang,baseDmg,{color:col,type:'sword',pierce:99,speed:1000,r:14,life:1.1}); addShake(6); hitstopT(0.06); centerMsg('⚔ NHẤT KIẾM PHÁ VẠN PHÁP ⚔',900); break;
    case 'thien_thu': for(let i=0;i<5;i++) after(i*0.12,()=>{ aoeDamage(P.x,P.y,110,baseDmg*0.6,{color:col,knock:P}); }); addShake(4); break;
    case 'doc_vong': fxZones.push({type:'poison',x:P.x,y:P.y,r:185,t:0,life:5,dps:baseDmg*0.9}); burst(P.x,P.y,col,26,240,0.7,4); Sfx.pill(); break;
    case 'bang_tran': { const tx=target?target.x:P.x+Math.cos(ang)*200, ty=target?target.y:P.y+Math.sin(ang)*200; telegraph(tx,ty,160,0.5,'rgba(120,200,255,'); after(0.5,()=>{ aoeDamage(tx,ty,160,baseDmg,{color:col,freeze:0.6,slow:3,slowF:0.5}); Sfx.ice(); }); break; }
    default: spawnProj(P.x,P.y-12,ang,baseDmg,{color:col});
  }
  S.skillCd[id]=d.cd||3;
  window.UI&&window.UI.refreshSkillButtons();
}
function castPhapTuong(){
  if(!started||paused) return;
  if(S.realm<3){ toast('Pháp Tướng mở ở Kim Đan','#ff8a7a'); return; }
  if(P.rage<0.999){ toast('Cần 100% Nộ khí để Hóa Pháp Tướng','#ff8a7a'); return; }
  P.rage=0; P.phapTuongT=10; recalc();
  centerMsg('☯ HÓA DẠNG PHÁP TƯỚNG ☯\n+60% sát thương · +30% tốc độ',1800);
  burst(P.x,P.y,D.PATHS[S.path].color,50,420,0.9,5); Sfx.level(); addShake(6);
  after(10,()=>{ if(P.phapTuongT>0){ P.phapTuongT=0; P.haoKietT=3; recalc(); addFloat(P.x,P.y-56,'Hao Kiệt 3s','#ff8a7a'); }});
}
/* ---------- Tu vi / Dot pha / Do kiep ---------- */
function gainCultivation(amount){
  if(S.realm>=10) return;
  const need=cultNeed(S);
  S.cult=Math.min(need, S.cult+amount);
}
function loseCultivation(pct){
  S.cult=Math.max(0, S.cult - cultNeed(S)*pct);
}
function breakthroughRate(usePha){
  const nextRealm=S.realm, isMajor = isLastSub(S) && S.realm>=1;
  let base;
  if(!isMajor) base=0.92;
  else base = D.BREAK_BASE[clamp(nextRealm+1,0,9)] ?? 0.5;
  // BREAK_BASE index: luc realm=1 (LuyenKhi last) -> 2 => 0.70 dung.
  let r=base + clamp(S.atkBase.ngoTinh*0.008,0,0.12) + clamp(S.atkBase.tamCanh*0.005,0,0.06)
      + (usePha?0.20:0) + (S.failAdd||0)
      // GDD mục 2: Đạo Tâm & Độ bền kinh mạch
      + ((S.daoTam??50)-50)*0.0025 - Math.max(0,60-(S.kinhMach??100))*0.004;
  if((S.rootKey==='thien'||S.rootKey==='bien_di') && S.realm===2 && isMajor) r+=0.10; // khong nut that toi Kim Dan
  if(S.rootKey==='hon_don') r+=0.05;
  return {rate:clamp(r,0.05,0.97), isMajor, base};
}
function startBreakthrough(usePha){
  if(S.cult<cultNeed(S)){ toast('Tu vi chưa đầy','#ff8a7a'); return; }
  const info=breakthroughRate(usePha);
  if(usePha && (S.items.pha_canh||0)>0){ S.items.pha_canh--; }
  else if(usePha){ toast('Không còn Phá Cảnh Đan','#ff8a7a'); return; }
  if(info.isMajor && S.realm>=1){
    // Do kiep tren map: song sot qua thoi gian lôi + co the co Tam Ma o Nguyen Anh
    const dur = 5 + S.realm*1.2;
    trib={t:0,dur,rate:info.rate,usePha,phase:'thunder',nextRealm:S.realm+1};
    $('tribBanner').classList.remove('hidden');
    centerMsg(`⚡ ĐỘ KIẾP: ${D.REALMS[trib.nextRealm].name} ⚡\nNé sét trong vòng đỏ!`,2400);
    Sfx.thunder();
    window.UI&&window.UI.closeBreak();
    return;
  }
  channel={t:0,dur:1.2,rate:info.rate,usePha};
  centerMsg('☯ Đang vận công đột phá…',1200);
  window.UI&&window.UI.closeBreak();
}
function finishBreakthrough(ok,rate){
  if(ok){
    const wasMajor=isLastSub(S);
    S.failAdd=0;
    if(wasMajor && S.realm>=1){
      S.realm++; S.sub=0;
      if(S.realm===3){ // Kim Dan: pham chat
        const roll=Math.random();
        S.coreGrade = roll<0.15?'Thượng Phẩm (vàng thuần)': roll<0.55?'Trung Phẩm':'Hạ Phẩm (hãy kết đan lại)';
        if(S.rootKey==='hon_don') S.coreGrade='Thiên Kiếp Đan (hoa văn kiếp vân)';
      }
      S.atkBase.canCot+=2; S.atkBase.ngoTinh+=2; S.atkBase.tamCanh+=2;
      S.kinhMach=clamp((S.kinhMach??100)+4,0,100); // đột phá thành công: kinh mạch bền hơn
      centerMsg(`🎉 ĐỘT PHÁ: ${realmName(S)} 🎉\n${S.coreGrade?'Kim Đan: '+S.coreGrade:''}`,2800);
    } else {
      S.sub++;
      centerMsg(`🎉 ${realmName(S)} 🎉`,1600);
    }
    const pts = wasMajor?3:1;
    for(let i=0;i<pts;i++){ const ks=['canCot','linhMach','linhY','ngoTinh','tamCanh','thanPhap','khiVan']; S.atkBase[pickR(ks)]++; }
    S.cult=0; S.age=Math.max(S.age,16);
    P.hp=1; P.mp=1;
    Sfx.breakthrough(); burst(P.x,P.y-20,'#ffd75e',60,420,1.0,5); addShake(7);
    toast(`Đột phá thành công → ${realmName(S)}`,'#7ee08a');
    checkQuests();
  } else {
    const major=isLastSub(S)&&S.realm>=1;
    loseCultivation(major?rnd(0.3,0.6):0.25);
    S.innerDemon=clamp(S.innerDemon+(major?8:5),0,100);
    S.kinhMach=clamp((S.kinhMach??100)-(major?12:6),0,100); // thất bại làm tổn kinh mạch
    S.failAdd=clamp((S.failAdd||0)+0.12,0,0.36);
    centerMsg('💥 Đột phá thất bại!\nTu vi hao tổn, Tâm Ma tăng. Lần sau +12%.',2400);
    Sfx.hurt(); addShake(8);
  }
  recalc(); window.UI&&window.UI.renderAll();
}
function endTribulation(survived){
  if(!trib) return;
  const t=trib; trib=null; $('tribBanner').classList.add('hidden');
  if(!survived){ finishBreakthrough(false,t.rate); return; }
  // Nguyen Anh: xuat hien Tam Ma mirror truoc khi chot dot pha
  if(t.nextRealm===4 && !S._tamMaDone){
    spawnTamMa();
    tribPending=t;
    toast('TÂM MA tiền thế xuất hiện! Đánh bại nó để kết Anh.','#c792ff');
    centerMsg('👹 TÂM MA KIẾP 👹\nĐánh bại bản sao của chính bạn!',2600);
    return;
  }
  const ok=Math.random()<t.rate;
  finishBreakthrough(ok,t.rate);
}
let tribPending=null;
function spawnTamMa(){
  const b=spawnEnemy('ma_soldier',P.x+180,P.y-120,{name:'Tâm Ma · '+S.name+' tiền thế',boss:true,bossKey:'tam_ma',color:'#3b2b4d',hpMul:10,realm:3,r:22});
  b.mirror=true; b.dmgMul=1.3;
  return b;
}

/* ---------- Rot do / Trang bi / Linh thu ---------- */
const GEAR_NAMES={ kiem:['Phi Kiếm','Kiếm Khí Hoàn','Trường Kiếm'], the:['Kim Cương Quyền Sáo','Thổ Giáp','Ích Địa Ấn'], dan:['Đan Hoàn','Mộc Linh Châu','Thanh Tâm Ngọc Bội'], phu:['Lôi Phù Bút','Hàn Băng Phù','Thần Phù'] };
const GEAR_SLOTS=['Vũ Khí','Đạo Bào','Phi Hài','Giới Chỉ','Ngọc Bội','Bản Mệnh'];
function rollGear(gradeMul=1, fromBoss=false){
  const grades=[['Linh Khí',1],['Pháp Bảo',2.2],['Cổ Bảo',4],['Thông Thiên Linh Bảo',7],['Tiên Khí',12]];
  let g=grades[0];
  const r=Math.random();
  if(fromBoss||r<0.02) g=grades[irnd(1,grades.length-1)];
  else if(r<0.10) g=grades[1];
  const slot=pickR(GEAR_SLOTS);
  const names=GEAR_NAMES[S.path];
  const base=Math.round((6+S.realm*8)*g[1]*gradeMul*rnd(0.85,1.25));
  const item={ id:'g'+Date.now()+Math.floor(rnd(0,99999)), name:`${g[0]} · ${pickR(names)}`, slot,
    grade:g[0], atk: slot==='Vũ Khí'||slot==='Bản Mệnh'?base:Math.round(base*0.3),
    def: slot==='Đạo Bào'||slot==='Phi Hài'?Math.round(base*0.5):Math.round(base*0.15),
    hp: slot==='Đạo Bào'?base*5:Math.round(base*1.5), mp: slot==='Ngọc Bội'?base*3:0,
    crit: Math.random()<0.3? +(rnd(0.02,0.08)).toFixed(2):0 };
  item.score=item.atk+item.def+item.hp/5+item.mp/4+item.crit*200;
  return item;
}
function giveGear(item,autoMsg=true){
  const cur=S.gearEquipped[item.slot];
  if(!cur||item.score>cur.score){ S.gearEquipped[item.slot]=item; if(autoMsg) toast(`Mặc: ${item.name}`,'#ffd75e'); }
  else { S.gearBag.push(item); if(autoMsg) toast(`Nhận: ${item.name} (vào túi)`,'#bfe9ff'); }
  recalc();
}
function addStones(n){ S.stones+=n; }
function addItem(key,n=1){ S.items[key]=(S.items[key]||0)+n; }
function learnSkillToast(id){ const d=skillDef(id); toast(`✨ Mở khóa kỹ năng: ${d.name}`,'#ffd75e'); }
function gainBeast(key,msg){
  if(S.beasts.some(b=>b.key===key)){ toast('Linh thú đã có rồi','#bfe9ff'); return false; }
  S.beasts.push({key,lv:1,star:1});
  if(!S.beastActive) S.beastActive=key;
  const bd=D.BEASTS.find(b=>b.key===key);
  toast(`🐾 Linh thú mới: ${bd?bd.name:key}! ${msg||''}`,'#7ee08a');
  centerMsg(`🐾 ${bd?bd.name:key} gia nhập!`,1800); Sfx.level();
  return true;
}
function killEnemy(e,src){
  if(e.dead) return; e.dead=true; e.hp=0;
  burst(e.x,e.y,e.color,e.isBoss?50:18,e.isBoss?380:220,0.7,4);
  if(src&&src.silent!==true) Sfx.hit();
  const isBoss=e.isBoss;
  const zone=zoneAt(e.x,e.y);
  const stones=isBoss? Math.round(300*rnd(0.8,1.4)) : Math.round((zone.realm||1)*rnd(4,14) + rnd(0,12));
  addStones(stones);
  const cultGain=isBoss? cultNeed(S)*0.25 : Math.round((14+(zone.realm||1)*10)*rnd(0.8,1.3));
  // Yêu đan: 40% tu trực tiếp, phần luyện khi đả tọa qua túi
  if(!isBoss && Math.random()<0.35) addItem('yeu_dan',1);
  gainCultivation(cultGain);
  if(S.path==='dan') gainCultivation(Math.round(cultGain*0.15));
  S.kills++;
  if(zone.key==='truc_hai') S.killsTruc++;
  // Rơi đồ
  const dropRates={'thanh_truc':0.025,'truc_hai':0.05,'bang_coc':0.09,'hoa_coc':0.10,'ma_dien':0.12,'van_hai':0.13,'van_kiem':0.14,'quy_khu':0.16};
  if(Math.random()< (dropRates[zone.key]||0.05) || isBoss) giveGear(rollGear(isBoss?1.6:1,isBoss));
  if(Math.random()<0.16) addItem('linh_thao',1);
  if(zone.key==='bang_coc'&&Math.random()<0.3) addItem('bang_nguyen',1);
  if(zone.key==='van_kiem'&&Math.random()<0.24) addItem('kiem_poi',1);
  if(zone.key==='quy_khu'&&Math.random()<0.20) addItem('hon_pha',1);
  if(Math.random()<0.04) addItem('hoi_nguyen',1);
  if(Math.random()<0.03) addItem('thanh_tam',1);
  if(isBoss && Math.random()<0.25) addItem('tu_khi',1);
  if(e.bossKey==='ho_phap') addItem('ma_hach',2);
  if(e.bossKey==='bang_tam') addItem('bang_nguyen',2);
  addFloat(e.x,e.y-30,`+${stones} LT`,'#ffd75e');
  if(e.bossKey==='tam_ma' && tribPending){
    S._tamMaDone=true; const t=tribPending; tribPending=null;
    toast('Đánh bại Tâm Ma! Chốt đột phá Nguyên Anh…','#c792ff');
    after(0.8,()=>{ const ok=Math.random()<t.rate; finishBreakthrough(ok,t.rate); });
  }
  if(e.bossKey){
    S.bossesDown[e.bossKey]=true;
    if(e.bossKey==='huyet_nha'){ gainBeast('tieu_hoa','Tiểu Hỏa được cứu!'); checkQuests(); }
    if(e.bossKey==='bang_tam'){ gainBeast('tuyet_quy'); if(!S.gongfaOwned.includes('huyen_o')){S.gongfaOwned.push('huyen_o'); toast('Nhận công pháp: Huyền Âm Hàn Quyết (mở panel Công Pháp để gắn)','#ffd75e');} checkQuests(); }
    if(e.bossKey==='ho_phap'){ gainBeast('ngu_loi_hau'); checkQuests(); }
    centerMsg(`🏆 Hạ ${e.name}!`,2200); Sfx.level(); addShake(8);
  }
  if(e.elite) addFloat(e.x,e.y-58,'Tinh anh hạ! F để thu phục khi yếu','#7ee08a',true);
  e.respawnT = isBoss? 120 : rnd(14,26);
  window.UI&&window.UI.renderAll();
}
function checkBossPhase(e){
  if(!e.isBoss) return;
  const pct=e.hp/e.maxHp;
  if(pct<0.7 && e.phase===1){ e.phase=2; toast(`${e.name} nổi giận! Triệu hồi thuộc hạ!`,'#ff8a7a'); Sfx.boss(); for(let i=0;i<2;i++) spawnEnemy('bamboo',e.x+rnd(-140,140),e.y+rnd(-100,100),{realm:S.realm}); }
  if(pct<0.4 && e.phase===2){ e.phase=3; e.spd*=1.35; e.dmg=Math.round(e.dmg*1.3); toast(`${e.name} CUỒNG NỘ!`,'#ff5a3c'); Sfx.boss(); addShake(8); }
}

/* ---------- Nhiem vu / Hoi thoai ---------- */
function questMet(q){
  if(!q.need) return S.questDone[q.id];
  const n=q.need;
  if(n.item) return (S.items[n.item]||0)>=n.n;
  if(n.kill) return S.killsTruc>=n.kill;
  if(n.realm!==undefined) return S.realm>n.realm || (S.realm===n.realm && S.sub>=(n.sub||0));
  if(n.boss) return !!S.bossesDown[n.boss];
  return false;
}
function checkQuests(){
  if(!S) return;
  let advanced=true;
  while(advanced){
    advanced=false;
    const q=D.QUESTS[S.questIdx];
    if(q && !S.questDone[q.id] && questMet(q)){
      S.questDone[q.id]=true;
      if(q.need&&q.need.item) S.items[q.need.item]-=q.need.n;
      const r=q.reward||{};
      if(r.stones) addStones(r.stones);
      if(r.pill) addItem(r.pill,1);
      if(r.beast) gainBeast(r.beast);
      if(r.gongfa && !S.gongfaOwned.includes(r.gongfa)){ S.gongfaOwned.push(r.gongfa); toast(`Công pháp mới: ${D.GONGFA.find(g=>g.key===r.gongfa).name}`,'#ffd75e'); }
      toast(`📜 Hoàn thành: ${q.title} — ${r.text||''}`,'#ffd75e');
      centerMsg(`📜 ${q.title}\n${r.text||''}`,2200); Sfx.level();
      S.daoTam=clamp((S.daoTam??50)+2,0,100); // làm truyện nối Đạo Tâm
      S.questIdx++;
      advanced=true;
    }
  }
  window.UI&&window.UI.updateQuestHUD();
}
/* ---------- AI: quai thuong / boss / linh thu / mộc linh ---------- */
function enemyShoot(e,target){
  const a=angTo(e,target||P);
  if(e.isBoss && e.phase>=2){
    for(let i=-1;i<=1;i++) spawnProj(e.x,e.y-10,a+i*0.22,e.dmg*0.9,{friendly:false,color:e.color,type:'bolt',speed:430});
  } else spawnProj(e.x,e.y-10,a,e.dmg,{friendly:false,color:e.color,type:'bolt',speed:460});
}
function bossPattern(e,dt){
  e.patternT-=dt;
  if(e.patternT>0) return;
  e.patternI=(e.patternI+1)%4;
  e.patternT = e.phase===3? 1.8 : 2.8;
  const a=angTo(e,P);
  if(e.patternI===0){ // vòng đạn
    const n=e.phase===3?16:10;
    for(let i=0;i<n;i++){ const aa=a + (i/n)*Math.PI*2; spawnProj(e.x,e.y-10,aa,e.dmg*0.8,{friendly:false,color:e.color,type:'bolt',speed:360}); }
    Sfx.fire();
  } else if(e.patternI===1){ // lao báo trước
    telegraph(e.x+Math.cos(a)*170,e.y+Math.sin(a)*170,60,0.7,'rgba(255,120,0,');
    after(0.7,()=>{ if(!e.dead){ e.chargeT=0.45; e.chargeDx=Math.cos(a); e.chargeDy=Math.sin(a); Sfx.swing(); }});
  } else if(e.patternI===2){ // chém vòng / AoE quanh boss
    telegraph(e.x,e.y,e.phase===2?190:150,0.8);
    after(0.8,()=>{ if(!e.dead){ burst(e.x,e.y,e.color,30,320,0.5,4); if(Math.hypot(P.x-e.x,P.y-e.y)<(e.phase===2?190:150)+20) damagePlayer(e.dmg*1.4,e.x,e.y); addShake(5); }});
  } else { // triệu hồi
    for(let i=0;i<2;i++){ const t=e.bossKey==='bang_tam'?'wolf':e.type; spawnEnemy(t,e.x+rnd(-160,160),e.y+rnd(-120,120),{realm:S.realm}); }
    addFloat(e.x,e.y-70,'Triệu hồi!','#ff8a7a',true);
  }
}
function updateEnemy(e,dt){
  if(e.dead){ e.respawnT-=dt; return; }
  e.flashT=Math.max(0,e.flashT-dt);
  // hiệu ứng theo thời gian (không tính khi đóng băng)
  if(e.freezeT>0) e.freezeT-=dt;
  else {
    if(e.burnT>0){ e.burnT-=dt; e.hp-=e.burnDps*dt; if(Math.random()<dt*8) burst(e.x,e.y-8,'#ff8a3d',2,120,0.3,3); if(e.hp<=0){killEnemy(e,{});return;} }
    if(e.poisonT>0){ e.poisonT-=dt; e.hp-=e.poisonDps*dt; if(e.hp<=0){killEnemy(e,{});return;} }
  }
  if(e.slowT>0) e.slowT-=dt;
  if(e.stunT>0){ e.stunT-=dt; return; }
  if(e.freezeT>0) return;
  const d=dist(e,P);
  const aggroR = e.isBoss? 620 : 330;
  if(d<aggroR||e.aggro) e.aggro=true;
  e.atkCd-=dt;
  if(e.chargeT>0){
    e.chargeT-=dt; tryMove(e,e.chargeDx*620*dt,e.chargeDy*620*dt);
    if(d<e.r+P.r+6 && P.ifrT<=0){ damagePlayer(e.dmg*1.3,e.x,e.y); e.chargeT=0; }
    return;
  }
  if(e.isBoss) bossPattern(e,dt);
  let mx=0,my=0;
  const slowMul=e.slowT>0?(1-(e.slowF||0.4)):1;
  if(e.aggro && d>10){
    const a=angTo(e,P);
    const reach = e.range==='ranged'? 250 : e.r+P.r+14;
    if(d>reach){ mx=Math.cos(a)*e.spd*slowMul; my=Math.sin(a)*e.spd*slowMul; }
    else if(e.range==='ranged' && d<150){ mx=-Math.cos(a)*e.spd*0.6*slowMul; my=-Math.sin(a)*e.spd*0.6*slowMul; }
    if(e.atkCd<=0){
      e.atkCd = e.isBoss? rnd(1.0,1.6) : rnd(1.1,1.8);
      if(e.range==='ranged') enemyShoot(e,P);
      else { const aa=angTo(e,P); burst(e.x+Math.cos(aa)*30,e.y+Math.sin(aa)*30,e.color,6,150,0.25); damagePlayer(e.dmg,e.x,e.y); }
    }
  } else {
    e.wanderT-=dt;
    if(e.wanderT<=0){ e.wanderT=rnd(1.5,4); const a=rnd(0,6.28); e.wx=Math.cos(a)*40; e.wy=Math.sin(a)*40; }
    mx=(e.wx||0); my=(e.wy||0);
    if(Math.hypot(e.x-e.ax,e.y-e.ay)>180){ mx=0;my=0; }
  }
  if(mx||my){
    const L=Math.hypot(mx,my)||1; const sp=Math.hypot(mx,my);
    tryMove(e,mx/L*Math.min(sp,e.spd*slowMul)*dt, my/L*Math.min(sp,e.spd*slowMul)*dt);
    e.face=Math.atan2(my,mx);
  }
  if(e.isBoss && d<760) bossCam=e; else if(bossCam===e && d>=760) bossCam=null;
}
function updateBeast(dt){
  const bd=S.beasts.find(b=>b.key===S.beastActive);
  if(!bd) return;
  const def=D.BEASTS.find(b=>b.key===bd.key);
  if(!window._beastEnt) window._beastEnt={x:P.x-50,y:P.y+24,atkCd:0,color:def.color,name:def.name};
  const be=window._beastEnt; be.color=def.color; be.name=def.name;
  const tx=P.x+Math.cos(time*0.9)*46, ty=P.y+30+Math.sin(time*1.3)*10;
  be.x+=(tx-be.x)*Math.min(1,dt*4); be.y+=(ty-be.y)*Math.min(1,dt*4);
  be.atkCd-=dt;
  // hỗ trợ: Tuyết quy tạo khiên định kỳ; Tiểu Hỏa hồi chủ nhẹ
  if((bd.key==='tuyet_quy'||bd.key==='huyen_vu') && Math.random()<dt*(bd.key==='huyen_vu'?0.10:0.08)){ P.shield=clamp(P.shield+DER.maxHp*(bd.key==='huyen_vu'?0.09:0.06),0,DER.maxHp*0.5); }
  if(bd.key==='tieu_hoa' && Math.random()<dt*0.05) healPlayer(DER.maxHp*0.02,true);
  const target=nearestEnemy(be.x,be.y,360);
  if(target && be.atkCd<=0){
    be.atkCd=2.0 - Math.min(0.8,bd.star*0.15);
    const dmg=DER.atk*DER.beastAtk*2.2*(1+(bd.lv-1)*0.1);
    const a=angTo(be,target);
    spawnProj(be.x,be.y-8,a,Math.max(4,dmg),{friendly:true,color:def.color,type:(bd.key==='tieu_hoa'||bd.key==='xich_long')?'fire':'bolt',speed:560,src:be});
    be.atkAnim=0.25;
  }
}
function updateSummons(dt){
  for(const s of summons){
    s.t-=dt; s.atkCd-=dt;
    const tx=P.x+40, ty=P.y+20;
    if(Math.hypot(s.x-tx,s.y-ty)>50){ tryMove(s,(tx-s.x)*dt*3,(ty-s.y)*dt*3); }
    const t=nearestEnemy(s.x,s.y,340);
    if(t){
      if(Math.hypot(s.x-t.x,s.y-t.y)>70){ tryMove(s,(t.x-s.x)*dt*3.2,(t.y-s.y)*dt*3.2); }
      else if(s.atkCd<=0){ s.atkCd=s.cdMax; damageEnemy(t,s.dmg,{friendly:true,color:'#7ee08a'}); }
    }
  }
  summons=summons.filter(s=>s.t>0);
}
/* ---------- Auto system ---------- */
function updateAuto(dt){
  if(!S.auto || P.meditating) return;
  const manual = keys.size>0 || joy.active;
  // uống đan
  if(P.hp<0.30 && (S.items.hoi_nguyen||0)>0){ usePill('hoi_nguyen'); }
  // hồi xuân tự động
  if(P.hp<0.40 && S.activeSkills.includes('hoi_xuan') && (S.skillCd['hoi_xuan']||0)<=0) castSkill('hoi_xuan');
  const target=nearestEnemy(P.x,P.y,600);
  if(!target){
    if(S.autoMove && !manual){
      const q=D.QUESTS[S.questIdx];
      if(q&&q.target){
        const tx=q.target.x, ty=q.target.y;
        if(Math.hypot(P.x-tx,P.y-ty)>90) moveToward(tx,ty,dt);
        else P.moving=false;
      }
    }
    return;
  }
  const d=dist(P,target);
  const reach=S.path==='the'?120:290;
  if(d>reach && !manual && S.autoMove) moveToward(target.x,target.y,dt);
  else P.moving=manual?P.moving:false;
  if(d<=reach+30){
    if(P.atkCd<=0) tryAttack();
    // cast chiêu theo thứ tự ô
    for(const id of S.activeSkills){
      if((S.skillCd[id]||0)<=0){ castSkill(id); break; }
    }
  }
}
function moveToward(tx,ty,dt){
  const a=Math.atan2(ty-P.y,tx-P.x);
  P.face=a; P.moving=true;
  const vx=Math.cos(a)*DER.speed, vy=Math.sin(a)*DER.speed;
  movePlayerRaw(vx*dt,vy*dt);
}
function usePill(key){
  key=key||'hoi_nguyen';
  if((S.items[key]||0)<=0){ toast('Không còn '+D.ITEMS[key].name,'#ff8a7a'); return; }
  S.items[key]--;
  if(key==='hoi_nguyen'){ healPlayer(DER.maxHp*0.6); }
  if(key==='tu_khi'){ gainCultivation(Math.round(cultNeed(S)*0.35)); toast('Tu vi tăng mạnh!','#7ee08a'); }
  if(key==='thanh_tam'){ S.innerDemon=clamp(S.innerDemon-25,0,100); toast('Tâm Ma giảm 25','#7ec8ff'); }
  if(key==='pha_canh'){ toast('Đã mang Phá Cảnh Đan — sẽ +20% ở lần đột phá tới (tích trong túi)','#ffd75e'); S.items[key]++; /* không tiêu ở đây: dùng qua checkbox đột phá */ }
  // --- mở rộng v1.2 ---
  if(key==='phuc_mach'){ S.kinhMach=clamp((S.kinhMach??100)+25,0,100); toast('Độ bền kinh mạch +25 → '+Math.round(S.kinhMach),'#7ee08a'); }
  if(key==='bo_nguyen'){ healPlayer(DER.maxHp); toast('Bổ Nguyên Đan — hồi phục hoàn toàn!','#ff8fa3'); }
  if(key==='thien_tho'){ S.age=Math.max(16,S.age-15); toast('Thiên Thọ Đan — tuổi trẻ lại 15 năm!','#ffd75e'); }
  Sfx.pill(); burst(P.x,P.y-16,'#ff8fa3',14,150,0.5,3);
  window.UI&&window.UI.renderAll();
}

/* ---------- Vòng lặp chính ---------- */
function movePlayerRaw(dx,dy){
  const ox=P.x, oy=P.y;
  tryMove(P,dx,dy);
  P.moving = (Math.abs(P.x-ox)+Math.abs(P.y-oy))>0.01;
  if(P.moving) P.walkT+=Math.abs(dx)+Math.abs(dy);
}
let ageAcc=0, saveAcc=0;
function update(dt){
  time+=dt;
  if(!started||paused) return;
  ageAcc+=dt; saveAcc+=dt;
  if(ageAcc>=60){ ageAcc=0; S.age++; if(S.age>=D.REALMS[S.realm].lifespan){ reincarnate(); } }
  if(saveAcc>=8){ saveAcc=0; saveGame(); }
  // timers
  P.atkCd=Math.max(0,P.atkCd-dt); P.dashCd=Math.max(0,P.dashCd-dt);
  P.swingT=Math.max(0,P.swingT-dt); P.atkAnim=Math.max(0,(P.atkAnim||0)-dt);
  P.ifrT=Math.max(0,P.ifrT-dt); P.hurtT=Math.max(0,P.hurtT-dt);
  P.haoKietT=Math.max(0,P.haoKietT-dt);
  P.batDongT=Math.max(0,P.batDongT-dt);
  if(P.phapTuongT>0){ P.phapTuongT-=dt; if(P.phapTuongT<=0){ P.haoKietT=3; recalc(); } }
  P.stamina=clamp(P.stamina+dt*26,0,100);
  if(P.mp<1) P.mp=clamp(P.mp + dt*(0.012 + S.realm*0.002 + (P.meditating?0.02:0)),0,1);
  // khiên Hộ Thể hồi
  if(S.path==='the' && S.passiveSkills.includes('ho_the') && time-P.lastHurtT>5) P.shield=clamp(P.shield+dt*DER.maxHp*0.04,0,DER.maxHp*0.18);
  // Ngự kiếm / cưỡi
  if(P.flying){
    P.mp=clamp(P.mp-dt*0.055,0,1);
    if(P.mp<=0){ P.flying=false; P.canKhiT=2; toast('Cạn khí! Rơi xuống — hồi linh lực trên đất.','#ff8a7a'); Sfx.hurt(); }
  }
  if(P.canKhiT>0) P.canKhiT-=dt;
  // Di chuyển từ bàn phím / joystick
  let mx=0,my=0;
  if(keys.has('a')||keys.has('arrowleft')) mx-=1;
  if(keys.has('d')||keys.has('arrowright')) mx+=1;
  if(keys.has('w')||keys.has('arrowup')) my-=1;
  if(keys.has('s')||keys.has('arrowdown')) my+=1;
  if(joy.active){ mx+=joy.dx; my+=joy.dy; }
  const manualMove = mx!==0||my!==0;
  if(manualMove && !P.meditating){
    const L=Math.hypot(mx,my)||1; mx/=L; my/=L;
    P.face=Math.atan2(my,mx);
    const spd=DER.speed*(P.flying?1.35:1)*(P.canKhiT>0?0.55:1)*(zoneAt(P.x,P.y).decor==='snow'&&!P.flying?0.85:1)*(P.meditating?0:1);
    if(P.dashT>0){ movePlayerRaw(P.vx*dt,P.vy*dt); }
    else movePlayerRaw(mx*spd*dt,my*spd*dt);
  } else if(P.dashT>0){
    movePlayerRaw(P.vx*dt,P.vy*dt);
  } else P.moving=false;
  if(P.dashT>0) P.dashT-=dt;
  // Địa hình nguy hiểm
  const z=zoneAt(P.x,P.y);
  if((z.hazard==='lava'||z.hazard==='void') && !P.flying){
    if(Math.random()<dt*2){ damagePlayer((z.hazard==='void'?18:14)+z.realm*4,P.x,P.y); P.ifrT=Math.max(P.ifrT,0.4); addFloat(P.x,P.y-54,z.hazard==='void'?'Vực nứt đạo hồn!':'Dung nham!',z.hazard==='void'?'#c792ff':'#ff9a4d',true); }
  }
  // Đả tọa: giữ E / nút Tu
  const wantMeditate = (keys.has('e')&&false) || input.meditateHeld;
  const onMat = decor.some(d=>d.type==='mat'&&Math.hypot(d.x-P.x,d.y-P.y)<46) || zoneAt(P.x,P.y).safe;
  P.meditating = wantMeditate && !manualMove && onMat && P.hp>0;
  if(P.meditating){
    P.meditateSec+=dt;
    const density = onMat?1.6:0.7;
    S.daoTam=clamp((S.daoTam??50)+dt*0.03,0,100); // đả tọa nuôi Đạo Tâm
    let rate=(9+S.realm*7+S.atkBase.linhMach*0.35)*S.rootSpeed*density*(S.passiveSkills.includes('thanh_tam')?1.15:1)*(S.innerDemon>=60?0.5:1);
    if(S.innerDemon>=80) rate*=0.7;
    gainCultivation(rate*dt);
    if(Math.random()<dt*2) parts.push({x:P.x+rnd(-34,34),y:P.y+rnd(-6,20),vx:rnd(-8,8),vy:-rnd(35,75),t:0,life:0.7,color:'#bfe9ff',size:2.5});
    if(P.meditateSec>3 && Math.floor(P.meditateSec)%5===0 && (S.items.yeu_dan||0)>0 && Math.random()<dt*0.35){
      S.items.yeu_dan--; gainCultivation(45+S.realm*20); addFloat(P.x,P.y-56,'Luyện hóa Yêu Đan +tu vi','#ff9a4d');
    }
    if(P.meditateSec>60 && Math.random()<dt*0.02){ S.innerDemon=clamp(S.innerDemon+0.2,0,100); }
    if(S.cult>=cultNeed(S) && !input._medFullToast){ input._medFullToast=true; toast('Tu vi đã đầy! Bấm ĐỘT PHÁ ⚡','#ffd75e'); Sfx.level(); window.UI&&window.UI.refreshHUD(); }
  } else { P.meditateSec=0; input._medFullToast=false; }
  // Đang vận công đột phá nhỏ
  if(channel){ channel.t+=dt; if(Math.random()<dt*20) burst(P.x+rnd(-30,30),P.y+rnd(-30,10),'#ffd75e',2,120,0.4,3); if(channel.t>=channel.dur){ const ok=Math.random()<channel.rate; const cc=channel; channel=null; finishBreakthrough(ok,cc.rate); } }
  // Độ kiếp
  if(trib){
    trib.t+=dt;
    $('tribTime').textContent=Math.max(0,trib.dur-trib.t).toFixed(1)+'s';
    if(Math.random()<dt*(1.2+trib.t*0.35)){
      const tx=P.x+rnd(-240,240), ty=P.y+rnd(-180,180);
      telegraph(tx,ty,72,0.75,'rgba(120,180,255,');
      after(0.75,()=>{ lightningStrike(tx,ty,26+S.realm*10,78); if(Math.hypot(P.x-tx,P.y-ty)<78) damagePlayer(18+S.realm*7,tx,ty); });
    }
    if(trib.t>=trib.dur){ endTribulation(true); }
  }
  // Auto
  updateAuto(dt);
  // Queue / đạn / vùng / linh thú / mộc linh
  for(let i=queue.length-1;i>=0;i--){ queue[i].t-=dt; if(queue[i].t<=0){ const q=queue.splice(i,1)[0]; try{q.fn();}catch(e){console.error(e);} } }
  for(const id in S.skillCd){ if(S.skillCd[id]>0) S.skillCd[id]=Math.max(0,S.skillCd[id]-dt); }
  updateProjs(dt);
  for(const fz of [...fxZones]){
    fz.t+=dt;
    if(fz.t>=fz.life){ fxZones.splice(fxZones.indexOf(fz),1); continue; }
    if(fz.type==='poison'){ for(const e of enemiesIn(fz.x,fz.y,fz.r)){ if(Math.random()<dt*2){ e.poisonT=2; e.poisonDps=Math.max(e.poisonDps,fz.dps); addFloat(e.x,e.y-34,'Độc','#a6ff7e'); } } }
  }
  updateBeast(dt); updateSummons(dt);
  for(const e of enemies) updateEnemy(e,dt);
  // Hồi sinh quái
  for(const e of enemies){ if(e.dead){ e.respawnT-=dt; if(e.respawnT<=0){ e.dead=false; e.hp=e.maxHp; e.x=e.ax; e.y=e.ay; e.aggro=false; e.phase=1; e.spd=e.baseSpd||e.spd; e.dmg=e.baseDmg||e.dmg; e.burnT=e.poisonT=0; e.aggro=false; } } }
  // Thảo dược nhặt khi đi qua
  for(const h of herbs){
    if(!h.taken && Math.hypot(h.x-P.x,h.y-P.y)<42){
      h.taken=true; addItem(h.kind,1); addFloat(h.x,h.y-24,'+'+D.ITEMS[h.kind].name,D.ITEMS[h.kind].color); Sfx.pickup(); checkQuests();
      after(20,()=>{h.taken=false;});
    }
  }
  // Particles / floats / telegraphs
  for(const p of parts){ p.t+=dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.vx*=0.92; p.vy*=0.92; }
  parts=parts.filter(p=>p.t<p.life);
  for(const f of floats){ f.t+=dt; f.y-=dt*42; }
  floats=floats.filter(f=>f.t<f.life);
  for(const t of telegraphs) t.t+=dt;
  telegraphs=telegraphs.filter(t=>t.t<t.dur);
  // Camera + rung + hitstop
  shakeAmt=Math.max(0,shakeAmt-dt*26); hitstop=Math.max(0,hitstop-dt);
  cam.x=clamp(P.x-cvs.width/2+rnd(-shakeAmt,shakeAmt),0,Math.max(0,W-cvs.width));
  cam.y=clamp(P.y-cvs.height/2+rnd(-shakeAmt,shakeAmt),0,Math.max(0,H-cvs.height));
  // Cập nhật HUD
  window.UI&&window.UI.refreshHUD();
  if(bossCam && !bossCam.dead){
    $('bossBar').classList.remove('hidden');
    $('bossName').textContent=bossCam.name;
    $('bossFill').style.width=clamp(bossCam.hp/bossCam.maxHp*100,0,100)+'%';
    $('bossPhase').textContent=bossCam.phase===3?'CUỒNG NỘ!':bossCam.phase===2?'Phase 2 — gọi thuộc hạ':'';
  } else $('bossBar').classList.add('hidden');
  // Phím giữ đánh
  if(input.atkHeld && P.atkCd<=0) tryAttack();
}
function reincarnate(){
  S.realm=1; S.sub=0; S.cult=0; S.age=16; S.innerDemon=0;
  P.x=380; P.y=1420; P.hp=1; P.mp=1; P.flying=false;
  centerMsg('♻ Hết thọ nguyên — chuyển sinh!\nGiữ linh thú, công pháp, linh thạch',3000);
  recalc(); toast('Chuyển sinh: cảnh giới về Luyện Khí, giữ linh thú/công pháp.','#bfe9ff');
}
function updateProjs(dt){
  for(let i=projs.length-1;i>=0;i--){
    const p=projs[i]; p.life-=dt;
    if(p.life<=0){ projs.splice(i,1); continue; }
    if(p.homing){ const tgt=p.friendly? nearestEnemy(p.x,p.y,420) : null; if(tgt){ const want=angTo(p,tgt); let diff=((want-p.ang+Math.PI*3)%(Math.PI*2))-Math.PI; p.ang+=clamp(diff,-dt*7*p.homing,dt*7*p.homing);} }
    const sp=Math.hypot(p.vx,p.vy)||1; p.vx=Math.cos(p.ang)*sp; p.vy=Math.sin(p.ang)*sp;
    p.x+=p.vx*dt; p.y+=p.vy*dt;
    if(Math.random()<0.6) parts.push({x:p.x,y:p.y,vx:rnd(-20,20),vy:rnd(-20,20),t:0,life:0.25,color:p.color,size:2});
    if(p.x<0||p.x>W||p.y<0||p.y>H){ projs.splice(i,1); continue; }
    if(p.friendly){
      let consumed=false;
      for(const e of enemies){
        if(e.dead||p.hitIds.has(e)) continue;
        if(Math.hypot(e.x-p.x,e.y-(p.type==='sword'?p.y:p.y))<e.r+p.r+4){
          p.hitIds.add(e);
          damageEnemy(e,p.dmg,{friendly:true,color:p.color,...(p.effect||{})});
          if(p.pierce>0) p.pierce--; else consumed=true;
          break;
        }
      }
      if(consumed) projs.splice(i,1);
    } else {
      if(Math.hypot(P.x-p.x,P.y-p.y)<P.r+p.r+2){ damagePlayer(p.dmg,p.x,p.y); projs.splice(i,1); }
    }
  }
}
/* ---------- Ve pixel bang code ---------- */
function hash2(x,y){ let h=Math.sin(x*127.1+y*311.7)*43758.5453; return h-Math.floor(h); }
function drawGround(){
  const x0=Math.floor(cam.x/TILE), y0=Math.floor(cam.y/TILE);
  const x1=Math.ceil((cam.x+cvs.width)/TILE), y1=Math.ceil((cam.y+cvs.height)/TILE);
  for(let ty=y0;ty<=y1;ty++) for(let tx=x0;tx<=x1;tx++){
    const gx=tx*TILE, gy=ty*TILE, z=zoneAt(gx+24,gy+24);
    ctx.fillStyle=hash2(tx,ty)<0.5?z.ground:z.ground2;
    ctx.fillRect(gx-cam.x,gy-cam.y,TILE+1,TILE+1);
    const h=hash2(tx*3+9,ty*7+2);
    if(z.decor==='lava'&&h>0.72){ ctx.fillStyle='#ff7a2d'; ctx.beginPath(); ctx.ellipse(gx-cam.x+24,gy-cam.y+24,16,8,0,0,7); ctx.fill(); }
    else if(z.decor==='snow'&&h>0.8){ ctx.fillStyle='#ffffff'; ctx.fillRect(gx-cam.x+8,gy-cam.y+30,14,4); }
    else if(z.decor==='ma'&&h>0.8){ ctx.fillStyle='#c792ff55'; ctx.fillRect(gx-cam.x+16,gy-cam.y+18,6,6); }
    else if(z.decor==='cloud'&&h>0.75){ ctx.fillStyle='#ffffff88'; ctx.beginPath(); ctx.ellipse(gx-cam.x+24,gy-cam.y+22,20,7,0,0,7); ctx.fill(); }
    else if(h>0.86){ ctx.fillStyle='#00000022'; ctx.fillRect(gx-cam.x+10+(h*37%24),gy-cam.y+14,5,9); } // cỏ/đá nhỏ
  }
  // biên thế giới
  ctx.strokeStyle='#0d1f18'; ctx.lineWidth=6; ctx.strokeRect(-cam.x,-cam.y,W,H);
  // đường mòn giữa các vùng (vẽ rẻ)
  ctx.strokeStyle='rgba(210,180,120,0.18)'; ctx.lineWidth=26; ctx.beginPath();
  ctx.moveTo(380-cam.x,1420-cam.y); ctx.lineTo(1150-cam.x,1300-cam.y); ctx.lineTo(1520-cam.x,1150-cam.y);
  ctx.moveTo(380-cam.x,1420-cam.y); ctx.lineTo(450-cam.x,700-cam.y);
    ctx.moveTo(1150-cam.x,900-cam.y); ctx.lineTo(1250-cam.x,420-cam.y); ctx.lineTo(2000-cam.x,1050-cam.y); ctx.lineTo(2000-cam.x,1300-cam.y);
    // đường mòn map mở rộng v1.2 (Vạn Kiếm + Quy Khư)
    ctx.moveTo(2100-cam.x,430-cam.y); ctx.lineTo(2500-cam.x,430-cam.y); ctx.lineTo(2750-cam.x,420-cam.y);
    ctx.moveTo(2100-cam.x,1300-cam.y); ctx.lineTo(2500-cam.x,1330-cam.y); ctx.lineTo(2850-cam.x,1350-cam.y);
    ctx.stroke();
}
function px(x,y,w,h,c){ ctx.fillStyle=c; ctx.fillRect(Math.round(x),Math.round(y),w,h); }
function drawPerson(x,y,o={}){
  // o: robe, skin, hair, dir(angle), walk, female, scale, slash, meditating, flying, bossScale
  const s=o.s||1, bob=o.walk?Math.sin(o.walk)*1.6:0;
  const fy=y+bob;
  ctx.fillStyle='rgba(0,0,0,0.30)'; ctx.beginPath(); ctx.ellipse(x,y+16*s,15*s,5*s,0,0,7); ctx.fill();
  if(o.flying){ px(x-16*s,y+14*s,32*s,4*s,'#e8e3c8'); px(x-3*s,y+6*s,6*s,12*s,'#d8b45a'); }
  if(o.meditating){ px(x-20*s,y+8*s,40*s,8*s,'#8a6b3d'); px(x-18*s,y+4*s,36*s,6*s,'#c9a45c'); }
  // thân (đạo bào)
  px(x-10*s,fy-4*s,20*s,22*s,o.robe||'#315f8f');
  px(x-10*s,fy+10*s,20*s,5*s,'#1c2f45');
  px(x-2*s,fy-4*s,4*s,20*s,'#ffffff55');
  // tay + kiếm khi chém
  const dirx=Math.cos(o.dir||0), diry=Math.sin(o.dir||0);
  if(o.slash>0){
    ctx.strokeStyle=o.slashColor||'#fff2b0'; ctx.lineWidth=4*s; ctx.beginPath();
    ctx.arc(x,fy+4*s,30*s,o.dir-0.9,o.dir+0.9); ctx.stroke();
  } else {
    px(x+dirx*13*s-2,fy+2*s+diry*10*s,5*s,14*s,'#cfe8ff');
    px(x+dirx*20*s-2,fy+8*s+diry*14*s,4*s,4*s,'#8a6b3d');
  }
  // đầu + tóc
  px(x-8*s,fy-20*s,16*s,15*s,o.skin||'#f2c79b');
  const hair=o.female? px(x-9*s,fy-22*s,18*s,20*s,o.hair||'#3b2b1e') : px(x-8*s,fy-23*s,16*s,7*s,o.hair||'#2b1d12');
  if(o.female) px(x-8*s,fy-10*s,16*s,14*s,o.skin||'#f2c79b');
  px(x-8*s,fy-23*s,16*s,4*s,o.hair||'#2b1d12');
  // mắt theo hướng
  if(diry>-0.3){ px(x-5*s,fy-11*s,3,3,'#1c1208'); px(x+3*s,fy-11*s,3,3,'#1c1208'); }
  if(o.crown){ px(x-9*s,fy-28*s,18*s,7*s,'#ffd75e'); px(x-9*s,fy-31*s,4,4,'#ff5a3c'); px(x-2*s,fy-32*s,4,5,'#7ec8ff'); px(x+5*s,fy-31*s,4,4,'#ff5a3c'); }
  if(o.halo){ ctx.strokeStyle=o.halo; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(x,fy-2*s,30*s+Math.sin(time*5)*2,0,7); ctx.stroke(); }
}
function drawEnemyShape(e){
  const x=e.x-cam.x, y=e.y-cam.y;
  if(e.dead) return;
  ctx.fillStyle='rgba(0,0,0,0.30)'; ctx.beginPath(); ctx.ellipse(x,y+e.r*0.8,e.r*0.95,e.r*0.35,0,0,7); ctx.fill();
  const flash=e.flashT>0;
  const col=flash?'#ffffff':e.color;
  const wob=Math.sin(time*6+e.x)*1.5;
  if(e.type==='boar'){
    ctx.fillStyle=col; ctx.beginPath(); ctx.ellipse(x,y+wob*0.3,e.r*1.25,e.r*0.85,0,0,7); ctx.fill();
    px(x+e.r*0.8,y-8,9,7,'#caa27a'); px(x+e.r*0.8-2,y-4,5,4,'#e8dcc8'); // mõm + ngà
    px(x-e.r*0.4,y-e.r*0.8,7,9,'#6d4525'); px(x+e.r*0.3,y-e.r*0.85,7,9,'#6d4525'); // tai
    px(x-10,y+8,6,10,'#5a3a20'); px(x+6,y+8,6,10,'#5a3a20');
  } else if(e.type==='bamboo'||e.type==='ice'||e.type==='imp'){
    px(x-e.r*0.7,y-e.r*0.6,e.r*1.4,e.r*1.5,col);
    px(x-e.r*0.55,y-e.r-4,e.r*1.1,e.r*0.7,col);
    px(x-6,y-e.r+2,4,4,'#10240f'); px(x+3,y-e.r+2,4,4,'#10240f');
    if(e.type==='bamboo'){ px(x-3,y-e.r-14,6,12,'#2f7a3a'); px(x-12,y-e.r-8,9,5,'#57b46a'); }
    if(e.type==='ice'){ px(x-4,y-e.r-16,8,14,'#dff4ff'); }
    if(e.type==='imp'){ px(x-8,y-e.r-12,5,12,'#ffb066'); px(x+3,y-e.r-12,5,12,'#ffb066'); }
  } else if(e.type==='wolf'){
    ctx.fillStyle=col; ctx.beginPath(); ctx.ellipse(x,y,e.r*1.3,e.r*0.8,0,0,7); ctx.fill();
    px(x+e.r*0.7,y-10,14,10,'#dfeef5'); px(x+e.r*0.7,y-16,6,8,'#bfe9ff'); px(x+e.r*1.15,y-12,7,6,'#7fb6cc');
    px(x-12,y-14,6,9,'#ffffff'); px(x-2,y-15,6,9,'#ffffff');
  } else if(e.type==='golem'){
    px(x-e.r,y-e.r*0.5,e.r*2,e.r*1.4,col); px(x-e.r*0.6,y-e.r-8,e.r*1.2,e.r*0.9,'#8a5a33');
    px(x-8,y-e.r-2,5,4,'#ffcf4d'); px(x+4,y-e.r-2,5,4,'#ffcf4d');
    px(x-e.r-6,y-4,12,e.r,'#5f3b24'); px(x+e.r-6,y-4,12,e.r,'#5f3b24');
  } else if(e.type==='crane'){
    ctx.fillStyle=col; ctx.beginPath(); ctx.ellipse(x,y,e.r*1.2,e.r*0.7,0,0,7); ctx.fill();
    px(x+8,y-20,22,6,'#f2e9ff'); px(x+26,y-24,9,8,'#ffd75e');
    px(x-16,y-14,26,6,'#ffffff'); px(x-14,y+8,5,14,'#d8c9ee');
  } else { // ma binh / boss
    const big=e.isBoss?1.7:1;
    px(x-11*big,y-6*big,22*big,26*big,col);
    px(x-9*big,y-24*big,18*big,18*big,flash?'#fff':'#e8c9a8');
    px(x-10*big,y-28*big,20*big,7*big,'#241432');
    // sừng
    px(x-13*big,y-30*big,5*big,10*big,e.phase===3?'#ff5a3c':'#c792ff'); px(x+9*big,y-30*big,5*big,10*big,e.phase===3?'#ff5a3c':'#c792ff');
    px(x-5*big,y-16*big,4,4,'#ff2d2d'); px(x+2*big,y-16*big,4,4,'#ff2d2d');
    if(e.isBoss){ px(x-16*big,y-32*big,32*big,5*big,'#ffd75e'); }
    // kiếm ma
    const a=e.face||0; px(x+Math.cos(a)*20*big,y+Math.sin(a)*16*big,5,16,'#cfe8ff');
  }
  if(e.freezeT>0){ ctx.fillStyle='rgba(160,220,255,0.45)'; ctx.fillRect(x-e.r-3,y-e.r-18,e.r*2+6,e.r*2+22); }
  if(e.poisonT>0){ ctx.fillStyle='#a6ff7e'; ctx.fillRect(x-4,y-e.r-26,3,3); ctx.fillRect(x+5,y-e.r-20,3,3); }
  // thanh máu nhỏ (quái thường khi bị đánh)
  if(e.hp<e.maxHp && !e.isBoss){
    ctx.fillStyle='#000a'; ctx.fillRect(x-20,y-e.r-26,40,5);
    ctx.fillStyle='#ff5a3c'; ctx.fillRect(x-19,y-e.r-25,38*clamp(e.hp/e.maxHp,0,1),3);
  }
  if(e.elite){ ctx.fillStyle='#ffd75e'; ctx.font='bold 11px serif'; ctx.textAlign='center'; ctx.fillText('★',x,y-e.r-30); }
}
function drawDecor(d){
  const x=d.x-cam.x, y=d.y-cam.y;
  if(x<-220||x>cvs.width+220||y<-220||y>cvs.height+220) return;
  if(d.type==='house'){
    px(x,y-44,d.w,54,'#8a6b4d'); px(x-8,y-62,d.w+16,24,'#3f6b4f'); px(x,y-44,d.w,8,'#6d5240');
    px(x+d.w/2-14,y-18,28,26,'#4a3220'); px(x+12,y-30,26,20,'#ffe9a8'); px(x+d.w-38,y-30,26,20,'#ffe9a8');
    ctx.fillStyle='#2b1d12'; ctx.fillRect(x-3,y-66,d.w+6,5);
  } else if(d.type==='stone'){
    px(x-34,y-8,68,20,'#8fa3ad'); px(x-24,y-22,48,16,'#aebfc7'); px(x-6,y-38,12,18,'#cfe4ee');
    ctx.fillStyle='#7ec8ff'; ctx.beginPath(); ctx.arc(x,y-30,3+Math.sin(time*4)*1,0,7); ctx.fill();
  } else if(d.type==='mat'){
    px(x-26,y-6,52,14,'#8a6b3d'); px(x-20,y-10,40,8,'#c9a45c'); px(x-20,y-10,40,3,'#e8d9a0');
  } else if(d.type==='bamboo'){
    const sway=Math.sin(time*1.4+d.ph)*3;
    px(x-4*safeScale(d),y-70*safeScale(d),8*safeScale(d),78*safeScale(d),'#4fae5f');
    px(x-14*safeScale(d)+sway,y-78*safeScale(d),22*safeScale(d),8*safeScale(d),'#7ed07e');
    px(x+4*safeScale(d)+sway,y-62*safeScale(d),20*safeScale(d),7*safeScale(d),'#57b46a');
    px(x-2,y-34*safeScale(d),4,8,'#2f7a3a');
  } else if(d.type==='pine'||d.type==='tree'){
    const s=safeScale(d);
    px(x-4,y,8,20,'#5a3a20');
    ctx.fillStyle=d.type==='pine'?'#2f6b4f':'#3f7a3a';
    ctx.beginPath(); ctx.arc(x,y-26*s,24*s,0,7); ctx.fill();
    ctx.beginPath(); ctx.arc(x-16*s,y-12*s,16*s,0,7); ctx.fill();
    ctx.beginPath(); ctx.arc(x+16*s,y-12*s,16*s,0,7); ctx.fill();
    if(d.type==='pine'){ ctx.fillStyle='#ffffff'; ctx.fillRect(x-16*s,y-44*s,32*s,7*s); }
  } else if(d.type==='rock'){
    px(x-20,y-14,42,22,'#6d5a4a'); px(x-12,y-24,26,14,'#8a7561'); px(x+4,y-18,8,5,'#ff9a4d');
  } else if(d.type==='pillar'){
    px(x-10,y-66,20,76,'#4a3a63'); px(x-14,y-72,28,10,'#6b548f'); px(x-4,y-40,8,8,'#c792ff');
  } else if(d.type==='cloud'){
    ctx.fillStyle='#ffffffaa'; ctx.beginPath(); ctx.ellipse(x,y-10,34,12,0,0,7); ctx.fill(); ctx.beginPath(); ctx.ellipse(x+18,y-16,22,9,0,0,7); ctx.fill();
  } else if(d.type==='cave'){
    px(x-70,y-60,140,80,'#4a3a33'); px(x-44,y-44,88,52,'#120b08'); px(x-44,y-44,88,8,'#7a4a33');
    ctx.fillStyle='#ff5a3c'; ctx.font='bold 13px serif'; ctx.textAlign='center'; ctx.fillText('BÍ CẢNH HUYẾT NHA',x,y-70);
  } else if(d.type==='ma_gate'){
    px(x-56,y-80,112,96,'#241432'); px(x-34,y-58,68,62,'#12081f');
    px(x-44,y-84,88,10,'#8a2be2'); ctx.fillStyle='#c792ff'; ctx.fillRect(x-3,y-66+Math.sin(time*3)*3,6,40);
  }
}
function safeScale(d){ return d.s||1; }
function drawHerb(h){
  if(h.taken) return;
  const x=h.x-cam.x, y=h.y-cam.y; if(x<-30||x>cvs.width+30||y<-30||y>cvs.height+30) return;
  const col=h.kind==='bang_nguyen'?'#bfe9ff':'#7ee08a';
  const bob=Math.sin(time*3+h.ph)*2;
  px(x-2,y-8+bob,4,10,'#2f7a3a'); px(x-8,y-12+bob,6,5,col); px(x+3,y-13+bob,6,5,col);
  ctx.fillStyle=col; ctx.globalAlpha=0.55+Math.sin(time*5+h.ph)*0.3; ctx.beginPath(); ctx.arc(x,y-14+bob,7,0,7); ctx.fill(); ctx.globalAlpha=1;
}
function drawNPC(n){
  const x=n.x-cam.x, y=n.y-cam.y; if(x<-60||x>cvs.width+60||y<-80||y>cvs.height+60) return;
  drawPerson(x,y,{robe:n.color,dir:0,walk:0,hair:'#2b1d12'});
  ctx.fillStyle='#ffe9a8'; ctx.font='11px serif'; ctx.textAlign='center';
  ctx.fillText(n.name,x,y-38);
  ctx.fillStyle='#ffd75e'; ctx.font='bold 14px serif'; ctx.fillText('!',x,y-52);
}
function questTargetPos(){
  const q=D.QUESTS[S?S.questIdx:0]; return q?q.target:null;
}
function draw(){
  ctx.clearRect(0,0,cvs.width,cvs.height);
  if(!S||!P){ ctx.fillStyle='#2c5b2e'; ctx.fillRect(0,0,cvs.width,cvs.height); return; }
  drawGround();
  if(time% (1000/60) < 16){}
  // telegraphs trên đất
  for(const t of telegraphs){
    const x=t.x-cam.x,y=t.y-cam.y,p=t.t/t.dur;
    ctx.fillStyle=t.color+'0.28)'; ctx.beginPath(); ctx.arc(x,y,t.r,0,7); ctx.fill();
    ctx.strokeStyle=t.color+'0.9)'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(x,y,t.r*p,0,7); ctx.stroke();
  }
  // fx zones (độc)
  for(const fz of fxZones){
    const x=fz.x-cam.x,y=fz.y-cam.y;
    ctx.fillStyle='rgba(120,255,110,0.16)'; ctx.beginPath(); ctx.arc(x,y,fz.r,0,7); ctx.fill();
    ctx.strokeStyle='rgba(166,255,126,0.5)'; ctx.stroke();
  }
  // thảo dược
  for(const h of herbs) drawHerb(h);
  // sắp xếp theo y: decor cây/nhà + npc + quái + summons + player + thú
  const draws=[];
  for(const d of decor) draws.push({y:d.y+(d.h||60),f:()=>drawDecor(d)});
  for(const n of npcs) draws.push({y:n.y+16,f:()=>drawNPC(n)});
  for(const e of enemies) if(!e.dead) draws.push({y:e.y+e.r,f:()=>drawEnemyShape(e)});
  for(const s of summons) draws.push({y:s.y+16,f:()=>drawPerson(s.x-cam.x,s.y-cam.y,{robe:'#2f6b3a',dir:Math.atan2(P.y-s.y,P.x-s.x),walk:time*8,hair:'#1e4d2a',s:0.95})});
  draws.push({y:P.y+18,f:drawPlayer});
  if(window._beastEnt) draws.push({y:window._beastEnt.y+14,f:drawBeastEnt});
  draws.sort((a,b)=>a.y-b.y).forEach(d=>d.f());
  // đạn
  for(const p of projs){
    const x=p.x-cam.x,y=p.y-cam.y;
    ctx.save(); ctx.translate(x,y); ctx.rotate(p.ang);
    if(p.type==='sword'){
      px(-14,-2,22,4,p.color); px(6,-1,8,2,'#fff');
    } else if(p.type==='fire'){
      ctx.fillStyle=p.color; ctx.beginPath(); ctx.arc(4,0,8,0,7); ctx.fill(); ctx.fillStyle='#ffd75e'; ctx.beginPath(); ctx.arc(6,0,4,0,7); ctx.fill();
    } else if(p.type==='fu'){
      px(-4,-8,9,16,'#fff6d8'); px(-2,-4,5,8,p.color);
    } else {
      ctx.fillStyle=p.color; ctx.beginPath(); ctx.arc(0,0,p.r*0.8,0,7); ctx.fill();
      ctx.fillStyle='#ffffff'; ctx.beginPath(); ctx.arc(2,-2,p.r*0.35,0,7); ctx.fill();
    }
    ctx.restore();
  }
  // particles (gồm sét)
  for(const p of parts){
    const x=p.x-cam.x,y=p.y-cam.y,a=1-p.t/p.life;
    ctx.globalAlpha=a;
    if(p.lightning){
      ctx.strokeStyle='#dff4ff'; ctx.lineWidth=3; ctx.beginPath();
      let lx=x-14,ly=y-90; ctx.moveTo(lx,ly);
      for(let i=1;i<=4;i++){ lx+=rnd(-16,16); const yy=y-90+i*(90/4); ctx.lineTo(lx,yy); }
      ctx.stroke(); ctx.strokeStyle='#7ec8ff'; ctx.lineWidth=1; ctx.stroke();
    } else { ctx.fillStyle=p.color; ctx.fillRect(x-p.size/2,y-p.size/2,p.size,p.size); }
  }
  ctx.globalAlpha=1;
  // floats
  ctx.textAlign='center';
  for(const f of floats){
    const x=f.x-cam.x,y=f.y-cam.y;
    ctx.font=f.big?'900 19px serif':'bold 14px serif';
    ctx.fillStyle='#000'; ctx.fillText(f.text,x+1,y+1);
    ctx.fillStyle=f.color; ctx.fillText(f.text,x,y);
  }
  // Ngày/đêm: tối dần ở nửa chu kỳ (rẻ, vẫn đọc được)
  const dayCycle=(Math.sin(time*0.02)+1)/2; // 0..1
  if(dayCycle<0.35){ ctx.fillStyle=`rgba(8,12,44,${(0.35-dayCycle)*0.55})`; ctx.fillRect(0,0,cvs.width,cvs.height); }
  // Mũi tên chỉ nhiệm vụ (viền màn hình)
  const qt=questTargetPos();
  if(qt && !paused){
    const sx=clamp(qt.x-cam.x,24,cvs.width-24), sy=clamp(qt.y-cam.y,70,cvs.height-24);
    const onScreen = qt.x>cam.x&&qt.x<cam.x+cvs.width&&qt.y>cam.y&&qt.y<cam.y+cvs.height;
    if(!onScreen){
      const a=Math.atan2(qt.y-P.y,qt.x-P.x);
      ctx.save(); ctx.translate(sx,sy); ctx.rotate(a);
      ctx.fillStyle='#ffd75e'; ctx.beginPath(); ctx.moveTo(16,0); ctx.lineTo(-8,-9); ctx.lineTo(-8,9); ctx.closePath(); ctx.fill(); ctx.restore();
      ctx.fillStyle='#ffe9a8'; ctx.font='bold 11px serif'; ctx.textAlign='center';
      ctx.fillText(Math.round(Math.hypot(qt.x-P.x,qt.y-P.y)/10)+'m',sx,sy+22);
    }
  }
  drawMinimap();
}
function drawPlayer(){
  const x=P.x-cam.x, y=P.y-cam.y;
  const robe={kiem:'#315f8f',the:'#8a6b3d',dan:'#2f7a4a',phu:'#5b4a8a'}[S.path]||'#315f8f';
  const hair=S.gender==='nu'?'#3b2b1e':'#1e140b';
  drawPerson(x,y,{robe,dir:P.face,walk:P.moving?P.walkT*0.06:0,female:S.gender==='nu',hair,
    slash:P.swingT>0?0.3:0, meditating:P.meditating, flying:P.flying,
    crown:S.realm>=5, halo:P.phapTuongT>0?D.PATHS[S.path].color:P.batDongT>0?'#e8c07a':null,
    slashColor:D.PATHS[S.path].color});
  if(P.dashT>0){ ctx.strokeStyle='#bfe9ff88'; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(x,y,26,0,7); ctx.stroke(); }
  if(P.meditating){ ctx.strokeStyle='#bfe9ff66'; ctx.beginPath(); ctx.arc(x,y-28,18+Math.sin(time*4)*3,0,7); ctx.stroke(); }
  // khiên Hộ Thể
  if(P.shield>2){ ctx.strokeStyle='rgba(232,192,122,0.7)'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(x,y-6,34,0,7); ctx.stroke(); }
  // tên + cảnh giới
  ctx.font='bold 12px serif'; ctx.textAlign='center';
  ctx.fillStyle='#000'; ctx.fillText(S.name,x+1,y-33);
  ctx.fillStyle='#ffe9a8'; ctx.fillText(S.name,x,y-34);
}
function drawBeastEnt(){
  const be=window._beastEnt; if(!be) return;
  const x=be.x-cam.x, y=be.y-cam.y; if(x<-50||x>cvs.width+50) return;
  ctx.fillStyle='rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(x,y+12,16,5,0,0,7); ctx.fill();
  ctx.fillStyle=be.color; ctx.beginPath(); ctx.ellipse(x,y,17,12,0,0,7); ctx.fill();
  px(x+10,y-10,10,9,be.color); px(x+16,y-5,6,5,'#2b1d12'); // đầu/mõm
  px(x+9,y-17,4,8,be.color); px(x+16,y-17,4,8,be.color);  // tai
  ctx.fillStyle='#ffe9a8'; ctx.font='10px serif'; ctx.textAlign='center'; ctx.fillText(be.name,x,y-24);
}
function drawMinimap(){
  if(!S) return;
  mctx.clearRect(0,0,mm.width,mm.height);
  mctx.fillStyle='#122b20'; mctx.fillRect(0,0,mm.width,mm.height);
  const sx=mm.width/W, sy=mm.height/H;
  for(const z of D.ZONES){ mctx.fillStyle=z.ground; mctx.globalAlpha=0.85; mctx.fillRect(z.x*sx,z.y*sy,z.w*sx,z.h*sy); }
  mctx.globalAlpha=1;
  for(const e of enemies){ if(e.dead) continue; mctx.fillStyle=e.isBoss?'#ff2d2d':'#ff9a7a'; const s=e.isBoss?4:2; mctx.fillRect(e.x*sx-s/2,e.y*sy-s/2,s,s); }
  const qt=questTargetPos(); if(qt){ mctx.fillStyle='#ffd75e'; mctx.beginPath(); mctx.arc(qt.x*sx,qt.y*sy,3,0,7); mctx.fill(); }
  mctx.fillStyle='#fff'; mctx.beginPath(); mctx.arc(P.x*sx,P.y*sy,3.5,0,7); mctx.fill();
  mctx.strokeStyle='#ffd75e'; mctx.strokeRect(cam.x*sx,cam.y*sy,cvs.width*sx,cvs.height*sy);
}
/* ---------- Tuong tac / Thu linh thu / Bay ---------- */
const input={atkHeld:false, meditateHeld:false, _medFullToast:false};
function nearestNPC(){ let best=null,bd=90; for(const n of npcs){ const d=Math.hypot(n.x-P.x,n.y-P.y); if(d<bd){bd=d;best=n;} } return best; }
function interact(){
  if(!started||paused) return;
  Sfx.unlock();
  // Đá thức tỉnh (khởi động quest 0)
  const stone=decor.find(d=>d.type==='stone');
  if(stone && Math.hypot(stone.x-P.x,stone.y-P.y)<80){
    if(!S.questDone.q0){
      window.UI&&window.UI.dialog('Trưởng lão Vân Hạc',
        `Linh căn của con là ${S.rootName} (${S.rootEl}) — tốc độ tu luyện ×${S.rootSpeed}. ${S.rootKey==='gia5'?'Bị người đời coi là phế căn… nhưng ngũ hành đầy đủ là căn cơ Hóa Thần đấy.':''} Con hãy hái Thanh Tâm Thảo, rồi tới Trúc Hải diệt yêu thú. Đả tọa trên bồ đoàn (giữ nút Tu) để luyện hóa linh khí thành tu vi.`);
      S.questDone.q0=true; S.questIdx=Math.max(S.questIdx,1);
      addStones(20); checkQuests();
      return;
    }
  }
  const n=nearestNPC();
  if(n){
    if(n.role==='shop'){ window.UI&&window.UI.openPanel('shop'); window.UI&&window.UI.dialog(n.name,'Phường thị đây — linh thạch đổi mọi thứ hợp đạo. Phá Cảnh Đan (+20% đột phá) rất đáng tiền đấy.'); return; }
    const lines={
      van_hac:'Tu vi đầy sẽ dừng ở nút thắt — phải tự tay đột phá. Sợ thì dùng Phá Cảnh Đan, tích bảo hiểm thất bại +12% mỗi lần.',
      lac_tuyet:'Ngự Kiếm Quyết ở Luyện Khí tầng 2 đó. Lướt né (K) có vô địch ngắn — né lôi kiếp bằng cách đó!',
      shop:'Khách quan cần gì? Đan dược ở quầy bên này.',
    };
    window.UI&&window.UI.dialog(n.name, lines[n.role]||'Chào đạo hữu.');
    return;
  }
  // Bồ đoàn: bật đả tọa ngắn qua nút giữ - ở đây chỉ nhắc
  if(decor.some(d=>d.type==='mat'&&Math.hypot(d.x-P.x,d.y-P.y)<60)){
    toast('Giữ nút Tu (hoặc giữ E) để đả tọa luyện hóa tu vi. Yêu Đan trong túi sẽ được luyện cùng.','#7ec8ff');
  }
}
function tryCaptureBeast(){
  if(!started||paused) return;
  let best=null,bd=190;
  for(const e of enemies){ if(e.dead||!e.elite||!e.beastKey) continue; const d=Math.hypot(e.x-P.x,e.y-P.y); if(d<bd){bd=d;best=e;} }
  if(!best){ toast('Tới gần linh thú tinh anh (sao ★) và đánh nó yếu máu rồi bấm F','#ffe9a8'); return; }
  const pct=best.hp/best.maxHp;
  if(pct>0.25){ toast(`"${best.name}" còn ${Math.round(pct*100)}% máu — đánh yếu (<25%) mới thu phục được`,'#ff8a7a'); return; }
  const key=best.beastKey;
  best.dead=true; best.respawnT=90; best.hp=0;
  gainBeast(key,'Đã thu phục bằng F!');
  burst(best.x,best.y,'#ffd75e',36,300,0.7,4);
}
function toggleFly(){
  if(!started||paused) return;
  if(P.flying){ P.flying=false; return; }
  const hasMount = S.beastActive && ['xich_tuoc','thanh_vu','xich_long','thien_ma'].includes(S.beastActive);
  if(S.realm>=2 || hasMount){
    if(P.mp<0.1){ toast('Linh lực quá thấp để ngự kiếm/cưỡi thú','#ff8a7a'); return; }
    P.flying=true; Sfx.swing();
    toast(hasMount&&S.realm<2?'Cưỡi linh thú bay qua địa hình!':'Ngự kiếm phi hành — tốn linh lực','#bfe9ff');
  } else toast('Ngự kiếm cần Trúc Cơ (hoặc cưỡi Xích Hỏa Tước)','#ff8a7a');
}

/* ---------- Luu / Tai ---------- */
const SAVE_KEY='tienhiep_topdown_save_v2';
function saveGame(){
  if(!S||!started) return;
  try{ S.x=Math.round(P.x); S.y=Math.round(P.y);
    const data={...S, _hpPct:P.hp, _mpPct:P.mp, rage:P.rage};
    localStorage.setItem(SAVE_KEY,JSON.stringify(data));
  }catch(e){}
}
function loadSave(){
  try{ const raw=localStorage.getItem(SAVE_KEY); if(!raw) return null; return JSON.parse(raw); }catch(e){ return null; }
}
function hasSave(){ return !!loadSave(); }
function clearSave(){ try{localStorage.removeItem(SAVE_KEY);}catch(e){} }

/* ---------- Input: ban phim + cam ung ---------- */
window.addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();
  if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k)) e.preventDefault();
  if(e.repeat) return;
  keys.add(k);
  if(!started) return;
  if(k==='j'||k===' ') { input.atkHeld=true; tryAttack(); }
  if(k==='k') tryDash();
  if(k==='1') castSkill(S.activeSkills[0]);
  if(k==='2') castSkill(S.activeSkills[1]);
  if(k==='3') castSkill(S.activeSkills[2]);
  if(k==='r'){ const ult=D.SKILLS.find(s=>s.type==='T'&&s.path===S.path); if(ult&&skillUnlocked(ult.id)&&P.rage>=0.999) castSkill(ult.id); else castPhapTuong(); }
  if(k==='q') usePill('hoi_nguyen');
  if(k==='e'){ input.meditateHeld=true; interact(); }
  if(k==='f') tryCaptureBeast();
  if(k==='shift') toggleFly();
  if(k==='tab'){ e.preventDefault(); window.UI&&window.UI.togglePanel(); }
  if(k==='m') window.UI&&window.UI.openPanel('quest');
  if(k==='n'){ const on=!window._soundOn; window._soundOn=on; Sfx.setEnabled(on); toast(on?'🔊 Âm thanh bật':'🔇 Âm thanh tắt'); }
  if(k==='escape'){ window.UI&&window.UI.closeAll(); }
});
window.addEventListener('keyup',e=>{
  const k=e.key.toLowerCase(); keys.delete(k);
  if(k==='j'||k===' ') input.atkHeld=false;
  if(k==='e') input.meditateHeld=false;
});
function bindHold(el,down,up){
  if(!el) return;
  el.addEventListener('pointerdown',e=>{ e.preventDefault(); el.setPointerCapture&&e.pointerId!==undefined&&el.setPointerCapture(e.pointerId); down(e); });
  const end=e=>{ up&&up(e); };
  el.addEventListener('pointerup',end); el.addEventListener('pointercancel',end); el.addEventListener('lostpointercapture',end);
  el.addEventListener('contextmenu',e=>e.preventDefault());
}
function bindButtons(){
  bindHold($('btnAtk'),()=>{ input.atkHeld=true; tryAttack(); },()=>{ input.atkHeld=false; });
  bindHold($('btnDash'),()=>tryDash());
  bindHold($('btnSkill0'),()=>castSkill(S&&S.activeSkills[0]));
  bindHold($('btnSkill1'),()=>castSkill(S&&S.activeSkills[1]));
  bindHold($('btnSkill2'),()=>castSkill(S&&S.activeSkills[2]));
  bindHold($('btnUlt'),()=>castPhapTuong());
  bindHold($('btnPill'),()=>usePill('hoi_nguyen'));
  bindHold($('btnFly'),()=>toggleFly());
  bindHold($('btnInteract'),()=>interact());
  bindHold($('btnTu'),()=>{ input.meditateHeld=true; },()=>{ input.meditateHeld=false; });
  $('btnBreak').addEventListener('click',()=>window.UI&&window.UI.openBreak());
  $('btnAutoTop').addEventListener('click',()=>{ if(!S)return; S.auto=!S.auto; $('btnAutoTop').textContent=S.auto?'AUTO: BẬT — Farm':'AUTO: TẮT'; $('btnAutoTop').classList.toggle('on',S.auto); toast(S.auto?'Auto Farm: tự đánh, tự chiêu, tự uống đan (giữ nút thủ công để ưu tiên tay)':'Tắt Auto'); Sfx.ui(); });
  $('btnPanel').addEventListener('click',()=>window.UI&&window.UI.togglePanel());
  $('btnSound').addEventListener('click',()=>{ const on=!window._soundOn; window._soundOn=on; Sfx.setEnabled(on); if(on){Sfx.unlock(); Sfx.startMusic();} toast(on?'🔊 Âm thanh bật':'🔇 Âm thanh tắt'); });
  $('btnSave').addEventListener('click',()=>{ saveGame(); toast('💾 Đã lưu tiến trình','#7ee08a'); Sfx.ui(); });
  // Chuot: giu chuot trai de danh ve huong chuot
  cvs.addEventListener('pointerdown',e=>{
    if(!started||paused) return;
    const r=cvs.getBoundingClientRect();
    const mx=(e.clientX-r.left)*(cvs.width/r.width)+cam.x, my=(e.clientY-r.top)*(cvs.height/r.height)+cam.y;
    P.face=Math.atan2(my-P.y,mx-P.x);
  });
  // Joystick
  const jz=$('joyZone'), jb=$('joyBase'), jk=$('joyKnob');
  const setJoy=(id,x,y)=>{
    const r=jz.getBoundingClientRect();
    let dx=x-r.left, dy=y-r.top;
    // neo joystick tai diem cham (dynamic) neu chua active
    if(!joy.active){ joy.ox=dx; joy.oy=dy; jb.classList.remove('hidden'); jb.style.left=dx+'px'; jb.style.top=dy+'px'; }
    let vx=dx-joy.ox, vy=dy-joy.oy; const L=Math.hypot(vx,vy), max=52;
    if(L>max){ vx=vx/L*max; vy=vy/L*max; }
    jk.style.transform=`translate(calc(-50% + ${vx}px), calc(-50% + ${vy}px))`;
    joy.dx=vx/max; joy.dy=vy/max;
    if(L>8) input.meditateHeld=false;
  };
  jz.addEventListener('pointerdown',e=>{ if(!started||paused) return; joy.active=true; joy.id=e.pointerId; jz.setPointerCapture(e.pointerId); setJoy(e.pointerId,e.clientX,e.clientY); });
  jz.addEventListener('pointermove',e=>{ if(joy.active&&e.pointerId===joy.id) setJoy(e.pointerId,e.clientX,e.clientY); });
  const joyEnd=e=>{ if(e.pointerId!==joy.id) return; joy.active=false; joy.dx=0; joy.dy=0; jk.style.transform='translate(-50%,-50%)'; jb.classList.add('hidden'); };
  jz.addEventListener('pointerup',joyEnd); jz.addEventListener('pointercancel',joyEnd);
}

/* ---------- Khoi tao ---------- */
function initWorldOnce(){
  buildWorld();
  enemies=[]; projs=[]; parts=[]; floats=[]; telegraphs=[]; fxZones=[]; queue=[]; summons=[];
  spawnZonePacks();
}
function startGame(state){
  S=state;
  P=newRuntime(S);
  P.x=S.x||380; P.y=S.y||1420;
  if(S._hpPct) P.hp=S._hpPct; if(S._mpPct) P.mp=S._mpPct;
  P.rage=S.rage||0;
  initWorldOnce();
  recalc();
  if(P.hp>=1&&!S._hpPct) P.hp=1;
  started=true; paused=false;
  cam.x=clamp(P.x-cvs.width/2,0,W-cvs.width); cam.y=clamp(P.y-cvs.height/2,0,H-cvs.height);
  $('createModal').style.display='none';
  window.UI&&window.UI.renderAll();
  window.UI&&window.UI.refreshSkillButtons();
  window.UI&&window.UI.updateQuestHUD();
  Sfx.unlock(); Sfx.startMusic();
  centerMsg(`${S.name} nhập đạo!\n${realmName(S)} · ${S.rootName}`,2200);
  setTimeout(()=>{ if(started&&window.UI) window.UI.dialog('Trưởng lão Vân Hạc',`Chào ${S.name}. Con là ${S.rootName}. Hãy chạm bồ đoàn đá ở giữa thôn (dấu ! vàng), hái Thanh Tâm Thảo, rồi ra Trúc Hải phía đông. Đả tọa bằng nút Tu để luyện tu vi.`); },600);
  checkQuests();
}
function loop(ts){
  requestAnimationFrame(loop);
  const rawDt=Math.min(0.05,(ts-lastTs)/1000||0.016); lastTs=ts;
  if(hitstop>0){ hitstop=Math.max(0,hitstop-rawDt); draw(); return; }
  if(started&&!paused) update(rawDt);
  else if(S&&P){ /* vẫn vẽ nền phía sau modal */ drawGroundOnly(); }
  draw();
}
function drawGroundOnly(){ ctx.fillStyle='#2c5b2e'; ctx.fillRect(0,0,cvs.width,cvs.height); }

/* API noi bo cho ui.js */
window.Game = {
  get state(){return S;}, get player(){return P;}, get started(){return started;},
  startGame, saveGame, loadSave, hasSave, clearSave,
  recalc, realmName, isLastSub, cultNeed, breakthroughRate, startBreakthrough,
  castSkill, castPhapTuong, tryAttack, tryDash, usePill, toggleFly, interact, tryCaptureBeast,
  gainCultivation, checkQuests, gainBeast, giveGear, spawnProj, skillDef, skillUnlocked,
  get derived(){return DER;}, get enemies(){return enemies;}, damageEnemy, get trib(){return trib;}, get channel(){return channel;},
  set paused(v){paused=v;}, get paused(){return paused;},
  setMeditate(v){ input.meditateHeld=v; },
  centerMsg, toast,
  D, makeState: defaultState,
};
bindButtons();
window.UI && window.UI.init && window.UI.init();
requestAnimationFrame(loop);
})();
