/* ===== THIÊN KHUYẾT ĐẠO LỘ — engine v2 (Asset Edition) =====
   Xây dựng lại từ đầu: render bằng pixel-art sheet (js/assets.js),
   cốt truyện 5 hồi từ GAME_DATA.STORY, logic combat/đột phá/quest đã kiểm thử.
   V1 (vẽ bằng code Canvas) còn ở commit 12280db. */
(() => {
'use strict';
const D = window.GAME_DATA, Sfx = window.Sfx, A = window.Sprites;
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
function hash2(x,y){ let h=Math.sin(x*127.1+y*311.7)*43758.5453; return h-Math.floor(h); }
/* Huong thanh phan: 0=xuong 1=trai 2=phai 3=len */
function dirIdx(ang){ const dx=Math.cos(ang), dy=Math.sin(ang); return Math.abs(dy)>=Math.abs(dx) ? (dy>0?0:3) : (dx>0?2:1); }

/* ---------- Trang thai ---------- */
let started=false, paused=true;
let S=null, P=null;
const keys=new Set();
let cam={x:0,y:0}, shakeAmt=0, hitstop=0, time=0, lastTs=0;
let enemies=[], projs=[], parts=[], floats=[], telegraphs=[], fxZones=[], queue=[], summons=[], spriteFx=[];
let herbs=[], decor=[], obstacles=[], npcs=[];
let bossCam=null, trib=null, channel=null, tribPending=null;
const joy={active:false,id:-1,ox:0,oy:0,dx:0,dy:0};
const input={atkHeld:false, meditateHeld:false, _medFullToast:false};

function defaultState(name,gender,path,root){
  return {
    v:2, name, gender, path, rootKey:root.key, rootName:root.name, rootEl:root.el, rootSpeed:root.speed,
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
    x:380, y:1420, facing:0, auto:false, storySeen:{},
  };
}
function newRuntime(st){
  return { x:st.x, y:st.y, vx:0, vy:0, r:18, face:0, walkT:0, moving:false,
    hp:1, mp:1, stamina:100, rage:0, atkCd:0, combo:0, comboT:0, dashT:0, dashCd:0,
    swingT:0, atkAnim:0, hurtT:0, ifrT:0, shield:0, lastHurtT:-99,
    flying:false, canKhiT:0, haoKietT:0, batDongT:0, phapTuongT:0,
    meditating:false, meditateSec:0, castT:0, aaHold:false,
    lungeT:0, trail:[], dustCd:0 };
}
function realmName(st){ const r=D.REALMS[st.realm]; return r.name+' · '+r.subNames[clamp(st.sub,0,r.subNames.length-1)]; }
function isLastSub(st){ return st.sub >= D.REALMS[st.realm].subNames.length-1; }
function cultNeed(st){
  if(st.realm>=10) return 999999;
  return Math.round(120*(st.sub+1)*Math.pow(st.realm+1,1.5));
}
function rootObj(st){ return D.ROOTS.find(x=>x.key===st.rootKey) || D.ROOTS[0]; }

/* ---------- Chỉ số ---------- */
let DER=null;
function recalc(){
  if(!S||!P) return;
  const st=S, A2=st.atkBase, gf=D.GONGFA.find(g=>g.key===st.gongfa);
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
  const maxHp=Math.round((95 + st.realm*150 + st.sub*35 + A2.canCot*7) * (1+(pathBonus.hp||0)) * (1+(gfB.hp||0)) + gearB.hp);
  const maxMp=Math.round((70 + st.realm*90 + st.sub*22 + A2.linhMach*7) * (1+(gfB.mp||0)) + gearB.mp);
  let atk=(12 + st.realm*20 + st.sub*6 + A2.linhY*0.9 + A2.linhMach*0.4 + gearB.atk) * (1+(gfB.atk||0)+(pathBonus.atk||0));
  if(P.phapTuongT>0) atk*=1.6;
  if(P.haoKietT>0) atk*=0.7;
  let crit=0.05 + (pathBonus.crit||0) + (gfB.crit||0) + gearB.crit + st.realm*0.008 + beastCrit;
  if(has('kiem_tam')) crit+=0.10;
  if(has('thien_co')) crit+=0.12;
  const critDmg=1.5 + (has('kiem_tam')?0.30:0);
  let def=(3 + st.realm*6 + A2.canCot*0.45 + gearB.def) * (1+(pathBonus.def||0)) * (1+beastDef);
  if(has('tho_giap')) def*=1.15;
  const speedBase=(208 + A2.thanPhap*2.2)*(1+beastSpeed)*(P.phapTuongT>0?1.3:1);
  DER={ maxHp,maxMp,atk:Math.round(atk),def:Math.round(def),crit,critDmg,speed:speedBase,
        beastAtk, pierce:(gfB.pierce||0) };
  P.hp=clamp(P.hp,0.001,1); P.mp=clamp(P.mp,0,1);
  P.shield=clamp(P.shield,0,maxHp*0.5);
}

/* ---------- Thế giới ---------- */
const ZT={ // [sheet, cell] chọn nền theo zone (ma_dien = tím tối, van_hai = biển mây xanh)
  thanh_truc:[['ground',0],['ground',12]], truc_hai:[['biomes',0],['biomes',1]],
  bang_coc:[['biomes',2],['biomes',3]],    hoa_coc:[['biomes',6],['biomes',7]],
  ma_dien:[['biomes',16],['biomes',17]],   van_hai:[['biomes',4],['biomes',5]],
  van_kiem:[['instances',4],['biomes-2',2]], quy_khu:[['instances',9],['biomes-2',4]],
};
function zoneAt(x,y){ return D.ZONES.find(z=>x>=z.x&&x<z.x+z.w&&y>=z.y&&y<z.y+z.h) || D.ZONES[1]; }

/* ---------- Địa hình: noise mượt, đường đi, nước, vách đá ---------- */
function vnoise(x,y){ // value noise 2D mượt (dùng cho vệt cỏ/đá loang)
  const xi=Math.floor(x), yi=Math.floor(y), xf=x-xi, yf=y-yi;
  const u=xf*xf*(3-2*xf), v=yf*yf*(3-2*yf);
  const a=hash2(xi,yi), b=hash2(xi+1,yi), c=hash2(xi,yi+1), d=hash2(xi+1,yi+1);
  return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;
}
const POND={x:700,y:1640,rx:120,ry:78};            // ao làng
const STREAM={y0:1080,y1:1560};                    // suối Trúc Hải uốn lượn (cầu ở y≈1337)
function streamCx(y){ return 1090 + Math.sin(y*0.017)*26 + Math.sin(y*0.043+2)*12; } //đường cong suối
function streamHalf(y){ //thu nhỏ về 2 đầu → suối cạn dần, không cắt cụt
  const taper=Math.min(clamp((y-STREAM.y0)/90,0,1), clamp((STREAM.y1-y)/90,0,1));
  return (46 + Math.sin(y*0.031+1)*9) * taper;
}
function inWater(x,y){
  if(y>STREAM.y0 && y<STREAM.y1 && Math.abs(x-streamCx(y))<streamHalf(y)) return true;
  const dx=(x-POND.x)/POND.rx, dy=(y-POND.y)/POND.ry;
  return dx*dx+dy*dy<1;
}
/* Mạng đường: mỗi đoạn {pts, w(bán rộng px)} — vẽ thành TẢI ĐẤT/ĐÁ theo zone */
const ROADS=[
  {w:42, pts:[{x:380,y:1420},{x:700,y:1400},{x:1130,y:1330},{x:1420,y:1230},{x:1540,y:1170}]}, // Làng → Bí Cảnh Huyết Nha
  {w:34, pts:[{x:380,y:1420},{x:420,y:1100},{x:450,y:800},{x:450,y:480},{x:450,y:310}]},       // Làng → Băng Cốc
  {w:30, pts:[{x:450,y:700},{x:800,y:560},{x:1100,y:470},{x:1250,y:430}]},                     // Ngã ba → Vạn Hải
  {w:34, pts:[{x:1150,y:1330},{x:1500,y:1380},{x:1800,y:1330},{x:2000,y:1250},{x:2000,y:1080}]}, // → Ma Điện
  {w:30, pts:[{x:2000,y:1150},{x:2150,y:850},{x:2350,y:560},{x:2550,y:445},{x:2780,y:420}]},   // → Vạn Kiếm Mộ Địa
  {w:30, pts:[{x:2000,y:1250},{x:2300,y:1310},{x:2600,y:1335},{x:2850,y:1350}]},               // → Quy Khư
  {w:26, pts:[{x:2850,y:430},{x:2870,y:900},{x:2850,y:1350}]},                                 // Mộ Địa ↔ Quy Khư
  {w:26, pts:[{x:2850,y:1350},{x:3040,y:1560}]},                                               // Nhánh đền Quy Khư
];
function roadClear(x,y){ // <0 = nằm trên đường; trả khoảng cách tới đường gần nhất
  let best=1e9;
  for(const R of ROADS){ const p=R.pts;
    for(let i=0;i<p.length-1;i++){
      const a=p[i], b=p[i+1];
      const vx=b.x-a.x, vy=b.y-a.y, len2=vx*vx+vy*vy||1;
      let t=((x-a.x)*vx+(y-a.y)*vy)/len2; t=clamp(t,0,1);
      const d=Math.hypot(x-(a.x+vx*t), y-(a.y+vy*t));
      if(d-R.w<best) best=d-R.w;
    }
  }
  return best;
}
function nearRoad(x,y,margin){ return roadClear(x,y)<margin; }
function alongRoad(pts,spacing,fn){ // duyệt dọc đường mỗi spacing px, bên trái/phải xen kẽ
  const segs=[]; let total=0;
  for(let i=0;i<pts.length-1;i++){ const l=Math.hypot(pts[i+1].x-pts[i].x,pts[i+1].y-pts[i].y); segs.push(l); total+=l; }
  let side=1;
  for(let s=spacing*0.5;s<total;s+=spacing){
    let rem=s;
    for(let i=0;i<segs.length;i++){
      if(rem<=segs[i]){
        const t=rem/segs[i], a=pts[i], b=pts[i+1];
        const x=a.x+(b.x-a.x)*t, y=a.y+(b.y-a.y)*t;
        const nx=-(b.y-a.y)/segs[i], ny=(b.x-a.x)/segs[i];
        fn({x,y}, side, {nx,ny}); side*=-1; break;
      }
      rem-=segs[i];
    }
  }
}
const ROAD_T={ // đường lát theo zone: [ô chính, ô phụ (loang màu)]
  thanh_truc:['ground',2,14], truc_hai:['ground',2,10],
  bang_coc:['biomes',21,22],  hoa_coc:['ground',9,14],
  ma_dien:['instances',10,3], van_hai:['instances',1,10],
  van_kiem:['biomes-2',10,3], quy_khu:['biomes-2',10,30],
};
function roadTile(zk,tx,ty){
  const t=ROAD_T[zk]||ROAD_T.thanh_truc;
  return [t[0], vnoise(tx/5+11,ty/5+5)<0.32 ? t[2] : t[1]]; //vệt phụ gộp cụm — đường sạch, không lốm đốm
}
function tileAt(tx,ty){
  const gx=tx*TILE+24, gy=ty*TILE+24;
  const MT=Math.floor(W/TILE), MH=Math.floor(H/TILE);
  if(tx<2||ty<2||tx>MT-3||ty>MH-3) return ['ground', vnoise(tx/3,ty/3)>0.5?8:13]; // vách đá gộp cụm (hết hạt tiêu)
  const z=zoneAt(gx,gy);
  if(roadClear(gx,gy)<0) return roadTile(z.key,tx,ty);      // đường đi (thắng nước — chỗ đó là CẦU)
  if(inWater(gx,gy)) return ['ground', vnoise(tx/4+3,ty/4+9)>0.5?6:5];              // nước: vùng sâu/nông loang mượt
  const pdx=(gx-POND.x)/(POND.rx+54), pdy=(gy-POND.y)/(POND.ry+54);
  if(pdx*pdx+pdy*pdy<1) return ['ground', vnoise(tx/5+2,ty/5+6)>0.45?7:4];          // cát quanh ao
  const pair=(ZT[z.key]||ZT.truc_hai);
  const th = z.key==='hoa_coc' ? 0.74 : 0.68;   // vệt loang ít + cụm to (bán kính ~9 ô)
  return vnoise(tx/9+7, ty/9+3)>th ? pair[1] : pair[0];
}
function buildWorld(){
  decor=[]; obstacles=[]; herbs=[]; npcs=[];
  const R=mulberry(777);
  /* — Làng: nhà quay mặt ra đường cái — */
  const houses=[{x:180,y:1220,w:130,h:90},{x:520,y:1180,w:120,h:85},{x:300,y:1560,w:140,h:95},{x:545,y:1480,w:110,h:80},{x:140,y:1480,w:100,h:80}];
  houses.forEach(h=>{ decor.push({type:'house',...h}); obstacles.push({x:h.x+h.w/2,y:h.y+h.h-14,r:52}); });
  decor.push({type:'stone',x:380,y:1380},
    {type:'mat',x:330,y:1500},{type:'mat',x:1150,y:1560},{type:'mat',x:530,y:780},{type:'mat',x:1330,y:470},
    {type:'mat',x:1930,y:1295},{type:'mat',x:2000,y:430},{type:'mat',x:2720,y:270},{type:'mat',x:3110,y:1620});
  npcs=[
    {name:'Trưởng lão Vân Hạc',x:430,y:1395,color:'#e8e3c8',role:'van_hac',row:0},
    {name:'Sư tỷ Lạc Tuyết',x:350,y:1465,color:'#ffd7ec',role:'lac_tuyet',row:3},
    {name:'Kim Bất Hoán',x:610,y:1330,color:'#ffe066',role:'shop',row:2},
    {name:'Đan Đường Thanh Liên',x:250,y:1600,color:'#a6ff7e',role:'shop',row:1},
  ];
  /* — Đèn đường dọc trục Làng → Bí Cảnh & Làng → Ma Điện — */
  const lampAt=(p,side,n)=>{
    const lx=p.x+n.nx*side*56, ly=p.y+n.ny*side*56;
    decor.push({type:'lantern',x:lx,y:ly});
    obstacles.push({x:lx,y:ly+8,r:8});
  };
  alongRoad(ROADS[0].pts,240,lampAt);
  alongRoad(ROADS[3].pts,330,lampAt);
  /* — Bảng chỉ đường các ngã rẽ — */
  decor.push({type:'sign',x:505,y:695,label:'↑ Băng Cốc · Vạn Hải'},
    {type:'sign',x:1215,y:1305,label:'→ Bí Cảnh Huyết Nha'},
    {type:'sign',x:1958,y:1128,label:'↑ Ma Điện'});
  obstacles.push({x:505,y:706,r:10},{x:1215,y:1316,r:10},{x:1958,y:1139,r:10});
  /* — Cổng đá 4 cửa ải — */
  decor.push({type:'arch',x:450,y:545},{type:'arch',x:1250,y:478},{type:'arch',x:2475,y:458},{type:'arch',x:2625,y:1342});
  /* — Cầu tre qua suối Trúc Hải (đường lát tự phủ lên nước = mặt cầu) — */
  decor.push({type:'bridge',x:streamCx(1337),y:1337});
  /* — Địa hình chặn di chuyển: ao làng đặc + suối có lối عبر cầu — */
  for(let x=POND.x-POND.rx;x<=POND.x+POND.rx;x+=46)
    for(let y=POND.y-POND.ry;y<=POND.y+POND.ry;y+=46){
      const dx=(x-POND.x)/(POND.rx-14), dy=(y-POND.y)/(POND.ry-14);
      if(dx*dx+dy*dy<1) obstacles.push({x,y,r:26});
    }
  for(let y=STREAM.y0+30;y<STREAM.y1;y+=44){ //chướng ngại bám theo đường cong suối
    const cx=streamCx(y), hw=streamHalf(y);
    if(hw<16) continue; //đầu mút suối cạn → đi qua được
    if(roadClear(cx,y)<70) continue; // giữ lối qua cầu
    const r=Math.max(15,hw*0.55);
    obstacles.push({x:cx-hw*0.6,y,r},{x:cx,y,r},{x:cx+hw*0.6,y,r});
  }
  /* — Rừng/cây: không mọc lên đường — */
  const addTrees=(zone,type,n,avoid)=>{
    for(let i=0;i<n;i++){
      const x=zone.x+50+R()*(zone.w-100), y=zone.y+50+R()*(zone.h-100);
      if(avoid&&avoid.some(a=>Math.hypot(a.x-x,a.y-y)<130)) continue;
      if(nearRoad(x,y,66)) continue;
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
  decor.push({type:'cave',x:1520,y:1120},{type:'ma_gate',x:2000,y:1050});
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

/* ---------- Quái & Boss ---------- */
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
  sword_ghost:{name:'Kiếm Linh',hp:520,dmg:34,spd:115,r:19,color:'#cfe4ee',range:'ranged'},
  tomb_guard:{name:'Mộ Vệ',hp:640,dmg:40,spd:75,r:24,color:'#8a82a8',range:'melee'},
  rift_stalker:{name:'Vực Nhung',hp:820,dmg:46,spd:120,r:21,color:'#b48cff',range:'melee'},
  void_shooter:{name:'Hư Không Tiễn Thủ',hp:600,dmg:44,spd:85,r:19,color:'#7ec8ff',range:'ranged'},
};
/* [sheet, row] — cột = hướng (0 xuong,1 trai,2 phai,3 len) */
const ENEMY_SPR={
  boar:['yeu-thu-1',0], bamboo:['yeu-thu-1',1], wolf:['yeu-thu-1',2], ice:['yeu-thu-1',3],
  imp:['yeu-thu-2',0], golem:['yeu-thu-2',1], ma_soldier:['yeu-thu-2',2], ma_archer:['yeu-thu-2',3], crane:['yeu-thu-2',4],
  sword_ghost:['boss-2',2], tomb_guard:['yeu-thu-2',2], rift_stalker:['boss-2',3], void_shooter:['yeu-thu-2',3],
};
const BOSS_SPR={ huyet_nha:['bosses',0], bang_tam:['bosses',1], ho_phap:['bosses',2], tam_ma:['bosses',3], trieu_vo_cuc:['boss-2',0] };
function spawnEnemy(type,x,y,opts={}){
  const t=ETYPES[type]||ETYPES.boar;
  const scale=1+(opts.realm||1)*0.28;
  const e={type,x,y,ax:x,ay:y,vx:0,vy:0,
    name:opts.name||t.name, maxHp:Math.round(t.hp*scale*(opts.hpMul||1)), hp:0,
    dmg:Math.round(t.dmg*scale*(opts.dmgMul||1)), spd:t.spd, r:opts.r||t.r, color:opts.color||t.color,
    range:t.range, isBoss:!!opts.boss, bossKey:opts.bossKey||null, beastKey:opts.beastKey||null,
    phase:1, elite:!!opts.elite,
    atkCd:rnd(0.4,1.2), wanderT:rnd(0,2), burnT:0, burnDps:0, poisonT:0, poisonDps:0,
    slowT:0, freezeT:0, stunT:0, dead:false, respawnT:0, flashT:0, patternT:2, patternI:0,
    chargeT:0, chargeDx:0, chargeDy:0, homingProj:null, face:0,
    animT:rnd(0,2), attackT:0, spawnT:0.45, _moving:false };
  e.hp=e.maxHp; e.baseSpd=e.spd; e.baseDmg=e.dmg;
  enemies.push(e); return e;
}
function spawnZonePacks(){
  const R=mulberry(4242);
  const put=(z,type,n)=>{ for(let i=0;i<n;i++){ const x=z.x+90+R()*(z.w-180), y=z.y+90+R()*(z.h-180); spawnEnemy(type,x,y,{realm:z.realm||1}); } };
  put(D.ZONES[1],'boar',16); put(D.ZONES[1],'bamboo',10);
  const z2=D.ZONES[2]; z2.realm=2; put(z2,'wolf',14); put(z2,'ice',8);
  const z3=D.ZONES[3]; z3.realm=3; put(z3,'imp',12); put(z3,'golem',6);
  const z4=D.ZONES[4]; z4.realm=3; put(z4,'ma_soldier',14); put(z4,'ma_archer',8);
  const z5=D.ZONES[5]; z5.realm=4; put(z5,'crane',10);
  put(D.ZONES[0],'boar',3);
  put(D.ZONES[6],'sword_ghost',12); put(D.ZONES[6],'tomb_guard',8);
  put(D.ZONES[7],'rift_stalker',12); put(D.ZONES[7],'void_shooter',8);
  spawnEnemy('bamboo',1000,1500,{name:'Thanh Vũ Linh Hồ',beastKey:'thanh_vu',elite:true,hpMul:3,realm:2});
  spawnEnemy('wolf',700,650,{name:'Tuyết Bối Tiểu Quy',beastKey:'tuyet_quy',elite:true,hpMul:3,realm:2});
  spawnEnemy('imp',1250,500,{name:'Xích Hỏa Tước',beastKey:'xich_tuoc',elite:true,hpMul:3,realm:3});
  spawnEnemy('boar',900,1350,{name:'Dao Quang Lộc',beastKey:'dao_quang',elite:true,hpMul:2.5,realm:1});
  spawnEnemy('sword_ghost',2650,700,{name:'Bạch Hổ Kim Thú',beastKey:'bach_ho',elite:true,hpMul:3,realm:4});
  spawnEnemy('rift_stalker',3050,1450,{name:'Xích Long Hỏa Long',beastKey:'xich_long',elite:true,hpMul:3.5,realm:5});
  spawnEnemy('void_shooter',2550,1150,{name:'Huyền Vũ Thần Quy',beastKey:'huyen_vu',elite:true,hpMul:3,realm:5});
  spawnEnemy('void_shooter',3100,1000,{name:'Thiên Mã Lôi Vân',beastKey:'thien_ma',elite:true,hpMul:3,realm:5});
  spawnBosses();
}
function spawnBosses(){
  const mk=(key,name,type,x,y,color,realm,hpMul,r)=>{
    spawnEnemy(type,x,y,{name,boss:true,bossKey:key,color,realm,hpMul,dmgMul:1.5,r:r||38});
  };
  mk('huyet_nha','Huyết Nha — Chúa tể Bí Cảnh','bamboo',1540,1250,'#c73e3e',1,9,40);
  mk('bang_tam','Băng Tâm Yêu Vương','ice',450,300,'#bfe9ff',2,12,44);
  mk('ho_phap','Hộ Pháp Ma Tướng','ma_soldier',2000,1250,'#8a2be2',3,16,48);
  mk('trieu_vo_cuc','Triệu Vô Cực — Chưởng Ngự Hạch Quy Khư','rift_stalker',2850,1350,'#e8e3c8',5,22,50);
}

/* ---------- Hiệu ứng ---------- */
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
/* flash sprite vfx tại vị trí (dùng sheet vfx/loi-kiep) */
function spriteBurst(key,idx,x,y,size=96){ spriteFx.push({key,idx,x,y,size,t:0,life:0.38}); if(spriteFx.length>24) spriteFx.shift(); }

/* ---------- Sat thương ---------- */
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
  if(src.friendly!==false && S.passiveSkills.includes('han_tam') && Math.random()<0.15) e.freezeT=Math.max(e.freezeT,0.8);
  if(src.friendly!==false && S.passiveSkills.includes('doc_khi') && Math.random()<0.15){ e.poisonT=3; e.poisonDps=Math.max(e.poisonDps, raw*0.25); addFloat(e.x,e.y-34,'Độc','#a6ff7e'); }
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
  if(S.passiveSkills.includes('ho_the') && P.shield>0){ const absorb=Math.min(P.shield,dmg); P.shield-=absorb; dmg-=absorb; }
  if(P.phapTuongT>0) dmg*=0.8;
  P.hp=clamp(P.hp - dmg/DER.maxHp,0,1);
  P.hurtT=0.25; P.lastHurtT=time; addFloat(P.x,P.y-52,'-'+Math.round(dmg),'#ff8a7a');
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

/* ---------- Đạn ---------- */
function spawnProj(x,y,ang,dmg,o={}){
  projs.push({x,y,vx:Math.cos(ang)*(o.speed||560),vy:Math.sin(ang)*(o.speed||560),ang,
    dmg, friendly:o.friendly!==false, color:o.color||'#ffd75e', type:o.type||'bolt',
    r:o.r||7, life:o.life||1.6, pierce:o.pierce||0, hitIds:new Set(), homing:o.homing||0,
    effect:o.effect||{}, src:o.src&&{x:o.src.x,y:o.src.y}});
  if(projs.length>260) projs.shift();
}
function nearestEnemy(x,y,maxD){
  let best=null,bd=maxD;
  for(const e of enemies){ if(e.dead) continue; const d=Math.hypot(e.x-x,e.y-y); if(d<bd){bd=d;best=e;} }
  return best;
}
function enemiesIn(x,y,r){ return enemies.filter(e=>!e.dead&&Math.hypot(e.x-x,e.y-y)<=r+e.r); }
function lightningStrike(x,y,dmg,radius=70){
  parts.push({lightning:{x,y,t:0},x,y,vx:0,vy:0,t:0,life:0.3,color:'#cfe8ff',size:3});
  burst(x,y,'#bfe9ff',18,280,0.45,4);
  spriteBurst('loi-kiep',2,x,y,120);
  Sfx.thunder();
  for(const e of enemiesIn(x,y,radius)) damageEnemy(e,dmg,{friendly:true,color:'#bfe9ff'});
}
function aoeDamage(x,y,r,raw,opts={}){
  burst(x,y,opts.color||'#ffd75e',26,320,0.6,4);
  for(const e of enemiesIn(x,y,r)) damageEnemy(e,raw*(opts.falloff?rnd(0.8,1.1):1),opts);
}

/* ---------- Đánh thường / Né ---------- */
function tryAttack(){
  if(!started||paused) return;
  if(P.atkCd>0||P.meditating) return;
  if(P.haoKietT>0 && Math.random()<0.3) return;
  const rangeBonus = S.path==='phu'?1.35:S.path==='kiem'?1.15:1;
  const R=300*rangeBonus;
  let target=nearestEnemy(P.x,P.y,R);
  const ang = target? angTo(P,target) : P.face;
  P.face=ang; P.swingT=0.22; P.atkAnim=0.22; P.lungeT=0.14; Sfx.swing();
  P.combo = (time-P.comboT<0.9)? (P.combo+1)%3 : 0; P.comboT=time;
  const isThird = P.combo===2;
  const mult = (1 + P.combo*0.15) * (isThird?1.35:1);
  const dmg=DER.atk*mult*(P.phapTuongT>0?1.6:1);
  if(S.path==='the'){
    let hitAny=false;
    for(const e of enemiesIn(P.x,P.y,95)){ const a=Math.atan2(e.y-P.y,e.x-P.x); let da=Math.abs(((a-ang+Math.PI*3)%(Math.PI*2))-Math.PI); if(da<1.3){ damageEnemy(e,dmg,{friendly:true,color:'#ffb066',knock:P}); hitAny=true; } }
    if(hitAny){ P.rage=clamp(P.rage+0.07,0,1); addShake(3); }
    burst(P.x+Math.cos(ang)*50,P.y+Math.sin(ang)*50,'#ffb066',6,180,0.3);
    spriteBurst('vfx',0,P.x+Math.cos(ang)*54,P.y+Math.sin(ang)*54,80);
  } else {
    spawnProj(P.x,P.y-10,ang,dmg,{color:D.PATHS[S.path].color,type:S.path==='phu'?'fu':'sword',speed:620,life:0.75});
    spriteBurst('vfx',0,P.x+Math.cos(ang)*46,P.y+Math.sin(ang)*46,80);
    if(isThird && P.phapTuongT>0) spawnProj(P.x,P.y-10,ang+0.25,dmg*0.7,{color:'#ffffff',type:'sword',speed:620});
    P.rage=clamp(P.rage+0.05,0,1);
  }
  P.atkCd=Math.max(0.18, 0.34 - S.realm*0.012);
  if(P.phapTuongT>0) P.atkCd*=0.65;
  if(S.passiveSkills.includes('phong_kiem')) P.atkCd*=0.9;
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

/* ---------- Kỹ năng ---------- */
const SKILL_VFX={ // id → [sheet, cell] (mặc định theo path)
  hoi_xuan:['vfx',3], van_kiem:['vfx',4], thien_loi:['loi-kiep',4], loi_phu:['loi-kiep',2],
  bang_phong:['vfx',5], bang_tran:['vfx',5], doc_vong:['vfx',6], quan_doc:['vfx',6],
  nhat_kiem:['vfx',0], tru_tien:['vfx',0], thien_bang:['vfx',7], van_moc:['vfx',3],
};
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
  const vf=SKILL_VFX[id] || (d.type==='B'?null : ({kiem:['vfx',0],the:['vfx',1],dan:['vfx',6],phu:['vfx',5]}[d.path]||['vfx',0]));
  if(vf && d.type==='C') spriteBurst(vf[0],vf[1], target?target.x:P.x+Math.cos(ang)*70, target?target.y:P.y+Math.sin(ang)*70, 110);
  switch(id){
    case 'ngu_kiem_quyet': spawnProj(P.x,P.y-12,ang,baseDmg,{color:col,type:'sword',homing:1,pierce:1,speed:760}); P.rage=clamp(P.rage+0.06,0,1); break;
    case 'phong_loi_kiem': for(let i=-1;i<=1;i++) spawnProj(P.x,P.y-12,ang+i*0.28,baseDmg,{color:col,type:'sword',effect:{stun:0.3}}); burst(P.x,P.y-14,col,14,240,0.4); break;
    case 'van_kiem': { const tx=target?target.x:P.x+Math.cos(ang)*180, ty=target?target.y:P.y+Math.sin(ang)*180; telegraph(tx,ty,150,0.55); after(0.55,()=>{ aoeDamage(tx,ty,150,baseDmg,{color:col}); spriteBurst('vfx',4,tx,ty,170); for(let i=0;i<10;i++) after(i*0.08,()=>burst(tx+rnd(-130,130),ty+rnd(-110,110),col,7,260,0.4,3)); addShake(5); }); break; }
    case 'tru_tien': P.rage=0; spawnProj(P.x,P.y-12,ang,baseDmg,{color:'#fff',type:'sword',pierce:99,speed:980,r:12,life:0.9}); spriteBurst('vfx',0,P.x+Math.cos(ang)*90,P.y+Math.sin(ang)*90,150); addShake(8); hitstopT(0.12); centerMsg('⚔ TRU TIÊN NHẤT KIẾM ⚔',900); break;
    case 'nhat_kiem': spawnProj(P.x,P.y-12,ang,baseDmg,{color:col,type:'sword',pierce:99,speed:1000,r:14,life:1.1}); addShake(6); hitstopT(0.06); centerMsg('⚔ NHẤT KIẾM PHÁ VẠN PHÁP ⚔',900); break;
    case 'kim_cuong_quyen': aoeDamage(P.x+Math.cos(ang)*62,P.y+Math.sin(ang)*62,85,baseDmg,{color:col,knock:P}); addShake(4); break;
    case 'chan_dia': aoeDamage(P.x,P.y,150,baseDmg,{color:col,slow:2,slowF:0.45}); addShake(6); break;
    case 'thien_thu': for(let i=0;i<5;i++) after(i*0.12,()=>{ aoeDamage(P.x,P.y,110,baseDmg*0.6,{color:col,knock:P}); }); addShake(4); break;
    case 'bat_dong': P.batDongT=3; addFloat(P.x,P.y-56,'Bất Động Như Sơn','#e8c07a',true); break;
    case 'thien_bang': P.rage=0; telegraph(P.x,P.y,220,0.6); after(0.6,()=>{ aoeDamage(P.x,P.y,220,baseDmg,{color:col,knock:P}); spriteBurst('vfx',7,P.x,P.y-40,220); }); addShake(10); centerMsg('💥 THIÊN BĂNG ĐỊA LIỆT 💥',1200); break;
    case 'hoi_xuan': { const amt=DER.maxHp*0.30*lvM; healPlayer(amt); spriteBurst('vfx',3,P.x,P.y-30,120); burst(P.x,P.y-20,'#7ee08a',18,140,0.6); Sfx.pill(); P.rage=clamp(P.rage+0.04,0,1); break; }
    case 'quan_doc': fxZones.push({type:'poison',x:P.x,y:P.y,r:135,t:0,life:4,dps:baseDmg*0.7}); burst(P.x,P.y,'#a6ff7e',20,200,0.6); break;
    case 'doc_vong': fxZones.push({type:'poison',x:P.x,y:P.y,r:185,t:0,life:5,dps:baseDmg*0.9}); burst(P.x,P.y,col,26,240,0.7,4); Sfx.pill(); break;
    case 'moc_linh': summons.push({x:P.x+30,y:P.y,name:'Mộc Linh',hp:DER.maxHp*0.8,maxHp:DER.maxHp*0.8,dmg:DER.atk*0.9,t:30,atkCd:0,r:17,color:'#7ee08a',cdMax:1.2}); addFloat(P.x,P.y-56,'Mộc Linh xuất hiện!','#7ee08a',true); break;
    case 'van_moc': P.rage=0; telegraph(P.x,P.y,240,0.5); after(0.5,()=>{ aoeDamage(P.x,P.y,240,baseDmg,{color:col,slow:3,slowF:0.4,poison:true}); fxZones.push({type:'poison',x:P.x,y:P.y,r:220,t:0,life:4,dps:baseDmg*0.5}); spriteBurst('vfx',3,P.x,P.y-40,220); }); centerMsg('🌿 VẠN MỘC TRIỀU SINH 🌿',1200); break;
    case 'loi_phu': { const tx=target?target.x:P.x+Math.cos(ang)*260, ty=target?target.y:P.y+Math.sin(ang)*260; lightningStrike(tx,ty,baseDmg,80); break; }
    case 'bang_phong': aoeDamage(P.x,P.y,230,baseDmg,{color:col,slow:3,slowF:0.5,freeze:0.35}); Sfx.ice(); break;
    case 'bang_tran': { const tx=target?target.x:P.x+Math.cos(ang)*200, ty=target?target.y:P.y+Math.sin(ang)*200; telegraph(tx,ty,160,0.5,'rgba(120,200,255,'); after(0.5,()=>{ aoeDamage(tx,ty,160,baseDmg,{color:col,freeze:0.6,slow:3,slowF:0.5}); Sfx.ice(); }); break; }
    case 'van_phu': P.rage=0; for(let i=0;i<8;i++) after(i*0.14,()=>{ const tt=nearestEnemy(P.x,P.y,620); const aa=tt?angTo(P,tt):P.face+rnd(-0.6,0.6); spawnProj(P.x,P.y-14,aa,baseDmg*0.55,{color:col,type:'fu',homing:0.9,speed:700}); }); centerMsg('📜 VẠN PHÙ QUY NHẤT 📜',1000); break;
    case 'thien_loi': P.rage=0; for(let i=0;i<9;i++) after(i*0.22,()=>{ lightningStrike(P.x+rnd(-260,260),P.y+rnd(-200,200),baseDmg,95); }); addShake(7); centerMsg('🌩 THIÊN LÔI CHÍNH PHÁP 🌩',1200); break;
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
  burst(P.x,P.y,D.PATHS[S.path].color,50,420,0.9,5); spriteBurst('vfx',7,P.x,P.y-40,170); Sfx.level(); addShake(6);
  after(10,()=>{ if(P.phapTuongT>0){ P.phapTuongT=0; P.haoKietT=3; recalc(); addFloat(P.x,P.y-56,'Hao Kiệt 3s','#ff8a7a'); }});
}

/* ---------- Tu vi / Đột phá / Độ kiếp ---------- */
function gainCultivation(amount){
  if(S.realm>=10) return;
  S.cult=Math.min(cultNeed(S), S.cult+amount);
}
function loseCultivation(pct){ S.cult=Math.max(0, S.cult - cultNeed(S)*pct); }
function breakthroughRate(usePha){
  const nextRealm=S.realm, isMajor = isLastSub(S) && S.realm>=1;
  let base;
  if(!isMajor) base=0.92;
  else base = D.BREAK_BASE[clamp(nextRealm+1,0,9)] ?? 0.5;
  let r=base + clamp(S.atkBase.ngoTinh*0.008,0,0.12) + clamp(S.atkBase.tamCanh*0.005,0,0.06)
      + (usePha?0.20:0) + (S.failAdd||0)
      + ((S.daoTam??50)-50)*0.0025 - Math.max(0,60-(S.kinhMach??100))*0.004;
  if((S.rootKey==='thien'||S.rootKey==='bien_di') && S.realm===2 && isMajor) r+=0.10;
  if(S.rootKey==='hon_don') r+=0.05;
  return {rate:clamp(r,0.05,0.97), isMajor, base};
}
function startBreakthrough(usePha){
  if(S.cult<cultNeed(S)){ toast('Tu vi chưa đầy','#ff8a7a'); return; }
  const info=breakthroughRate(usePha);
  if(usePha && (S.items.pha_canh||0)>0){ S.items.pha_canh--; }
  else if(usePha){ toast('Không còn Phá Cảnh Đan','#ff8a7a'); return; }
  if(info.isMajor && S.realm>=1){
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
      if(S.realm===3){
        const roll=Math.random();
        S.coreGrade = roll<0.15?'Thượng Phẩm (vàng thuần)': roll<0.55?'Trung Phẩm':'Hạ Phẩm (hãy kết đan lại)';
        if(S.rootKey==='hon_don') S.coreGrade='Thiên Kiếp Đan (hoa văn kiếp vân)';
      }
      S.atkBase.canCot+=2; S.atkBase.ngoTinh+=2; S.atkBase.tamCanh+=2;
      S.kinhMach=clamp((S.kinhMach??100)+4,0,100);
      centerMsg(`🎉 ĐỘT PHÁ: ${realmName(S)} 🎉\n${S.coreGrade?'Kim Đan: '+S.coreGrade:''}`,2800);
    } else {
      S.sub++;
      centerMsg(`🎉 ${realmName(S)} 🎉`,1600);
    }
    const pts = wasMajor?3:1;
    for(let i=0;i<pts;i++){ const ks=['canCot','linhMach','linhY','ngoTinh','tamCanh','thanPhap','khiVan']; S.atkBase[pickR(ks)]++; }
    S.cult=0; S.age=Math.max(S.age,16);
    P.hp=1; P.mp=1;
    Sfx.breakthrough(); burst(P.x,P.y-20,'#ffd75e',60,420,1.0,5); spriteBurst('loi-kiep',5,P.x,P.y-40,160); addShake(7);
    toast(`Đột phá thành công → ${realmName(S)}`,'#7ee08a');
    checkQuests();
  } else {
    const major=isLastSub(S)&&S.realm>=1;
    loseCultivation(major?rnd(0.3,0.6):0.25);
    S.innerDemon=clamp(S.innerDemon+(major?8:5),0,100);
    S.kinhMach=clamp((S.kinhMach??100)-(major?12:6),0,100);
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
  if(t.nextRealm===4 && !S._tamMaDone){
    spawnTamMa(); tribPending=t;
    toast('TÂM MA tiền thế xuất hiện! Đánh bại nó để kết Anh.','#c792ff');
    centerMsg('👹 TÂM MA KIẾP 👹\nĐánh bại bản sao của chính bạn!',2600);
    return;
  }
  finishBreakthrough(Math.random()<t.rate, t.rate);
}
function spawnTamMa(){
  const b=spawnEnemy('ma_soldier',P.x+180,P.y-120,{name:'Tâm Ma · '+S.name+' tiền thế',boss:true,bossKey:'tam_ma',color:'#3b2b4d',hpMul:10,realm:3,r:22});
  b.mirror=true; b.dmgMul=1.3;
  return b;
}

/* ---------- Rơi đồ / Trang bị / Linh thú ---------- */
const GEAR_NAMES={ kiem:['Phi Kiếm','Kiếm Khí Hoàn','Trường Kiếm','Trảm Linh Kiếm','Vạn Tượng Kiếm'], the:['Kim Cương Quyền Sáo','Thổ Giáp','Ích Địa Ấn','Bất Hoại Chuy','Trấn Nhạc Ấn'], dan:['Đan Hoàn','Mộc Linh Châu','Thanh Tâm Ngọc Bội','Huyết Sát Đan Lô','Chân Nguyên Châu'], phu:['Lôi Phù Bút','Hàn Băng Phù','Thần Phù','Vạn Phù Ấn','Huyền Minh Phù'] };
const GEAR_SLOTS=['Vũ Khí','Đạo Bào','Phi Hài','Giới Chỉ','Ngọc Bội','Bản Mệnh'];
function rollGear(gradeMul=1, fromBoss=false){
  // 6 bậc theo GDD mục 6
  const grades=[['Phàm Phẩm',0.7],['Linh Phẩm',1.1],['Huyền Phẩm',1.8],['Địa Phẩm',3],['Thiên Phẩm',5],['Tiên Phẩm',9]];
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
  if(!isBoss && Math.random()<0.35) addItem('yeu_dan',1);
  gainCultivation(cultGain);
  if(S.path==='dan') gainCultivation(Math.round(cultGain*0.15));
  S.kills++;
  if(zone.key==='truc_hai') S.killsTruc++;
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
    after(0.8,()=>{ finishBreakthrough(Math.random()<t.rate, t.rate); });
  }
  if(e.bossKey){
    S.bossesDown[e.bossKey]=true;
    if(e.bossKey==='huyet_nha'){ gainBeast('tieu_hoa','Tiểu Hỏa được cứu!'); checkQuests(); }
    if(e.bossKey==='bang_tam'){ gainBeast('tuyet_quy'); if(!S.gongfaOwned.includes('huyen_o')){S.gongfaOwned.push('huyen_o'); toast('Nhận công pháp: Huyền Âm Hàn Quyết','#ffd75e');} checkQuests(); }
    if(e.bossKey==='ho_phap'){ gainBeast('ngu_loi_hau'); checkQuests(); }
    if(e.bossKey==='trieu_vo_cuc') checkQuests();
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

/* ---------- Nhiệm vụ / Truyện ---------- */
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
      S.daoTam=clamp((S.daoTam??50)+2,0,100);
      S.questIdx++;
      advanced=true;
      // Truyện: mở thoại chương mới
      const nq=D.QUESTS[S.questIdx];
      if(nq && D.STORY.chapters[nq.id] && !S.storySeen[nq.id]){
        S.storySeen[nq.id]=true;
        const who = nq.chapter.includes('Quy Khư')||nq.chapter.includes('Hóa Thần') ? 'Tàn Phiến Đạo Thư' : 'Trưởng lão Vân Hạc';
        window.UI&&window.UI.dialog(who, D.STORY.chapters[nq.id]);
      }
      // Kết thúc Hồi V
      if(q.id==='q12'){ window.UI&&window.UI.showEnding('bo_thien'); }
    }
  }
  window.UI&&window.UI.updateQuestHUD();
}
function storyIntro(){
  if(S.storySeen.intro) return;
  S.storySeen.intro=true;
  window.UI&&window.UI.dialog('📖 Hồi I · Tro Tàn Linh Mạch', D.STORY.intro);
}

/* ---------- AI ---------- */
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
  if(e.patternI===0){
    const n=e.phase===3?16:10;
    for(let i=0;i<n;i++){ const aa=a + (i/n)*Math.PI*2; spawnProj(e.x,e.y-10,aa,e.dmg*0.8,{friendly:false,color:e.color,type:'bolt',speed:360}); }
    Sfx.fire();
  } else if(e.patternI===1){
    telegraph(e.x+Math.cos(a)*170,e.y+Math.sin(a)*170,60,0.7,'rgba(255,120,0,');
    after(0.7,()=>{ if(!e.dead){ e.chargeT=0.45; e.chargeDx=Math.cos(a); e.chargeDy=Math.sin(a); Sfx.swing(); }});
  } else if(e.patternI===2){
    telegraph(e.x,e.y,e.phase===2?190:150,0.8);
    after(0.8,()=>{ if(!e.dead){ burst(e.x,e.y,e.color,30,320,0.5,4); if(Math.hypot(P.x-e.x,P.y-e.y)<(e.phase===2?190:150)+20) damagePlayer(e.dmg*1.4,e.x,e.y); addShake(5); }});
  } else {
    for(let i=0;i<2;i++){ const t=e.bossKey==='bang_tam'?'wolf':e.type; spawnEnemy(t,e.x+rnd(-160,160),e.y+rnd(-120,120),{realm:S.realm}); }
    addFloat(e.x,e.y-70,'Triệu hồi!','#ff8a7a',true);
  }
}
function updateEnemy(e,dt){
  if(e.dead){ e.respawnT-=dt; return; }
  e.flashT=Math.max(0,e.flashT-dt);
  e.spawnT=Math.max(0,e.spawnT-dt);
  e.attackT=Math.max(0,e.attackT-dt);
  e._moving=false;
  if(e.freezeT>0) e.freezeT-=dt;
  else {
    if(e.burnT>0){ e.burnT-=dt; e.hp-=e.burnDps*dt; if(Math.random()<dt*8) burst(e.x,e.y-8,'#ff8a3d',2,120,0.3,3); if(e.hp<=0){killEnemy(e,{});return;} }
    if(e.poisonT>0){ e.poisonT-=dt; e.hp-=e.poisonDps*dt; if(e.hp<=0){killEnemy(e,{});return;} }
  }
  if(e.slowT>0) e.slowT-=dt;
  if(e.stunT>0){ e.stunT-=dt; return; }
  if(e.freezeT>0) return;
  const d=dist(e,P);
  const dHome=Math.hypot(e.x-e.ax,e.y-e.ay);
  const aggroR = e.isBoss? 620 : 330;
  const leash = e.isBoss? 700 : 460; //dây xích: không được kéo quái khỏi khu của nó
  if(e.aggro){
    if(dHome>leash || d>(e.isBoss?880:560)) e.aggro=false; //mục tiêu chạy mất quá xa → bỏ cuộc
  } else if(d<aggroR && dHome<leash*0.8){ e.aggro=true; }   //chỉ dính khi còn trong vùng
  e.atkCd-=dt;
  if(e.chargeT>0){
    e.chargeT-=dt; tryMove(e,e.chargeDx*620*dt,e.chargeDy*620*dt);
    e.animT+=dt*5.5; e._moving=true; //bước chân lúc lao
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
      e.attackT=0.3; e.face=angTo(e,P); //anim lao ra / giật tay bắn + quay mặt về mục tiêu
      if(e.range==='ranged') enemyShoot(e,P);
      else { const aa=angTo(e,P); burst(e.x+Math.cos(aa)*30,e.y+Math.sin(aa)*30,e.color,6,150,0.25); damagePlayer(e.dmg,e.x,e.y); }
    }
  } else if(dHome>130){ //chưa về tới trạm → lết về vị trí canh gác
    const a=Math.atan2(e.ay-e.y, e.ax-e.x);
    mx=Math.cos(a)*e.spd*0.85; my=Math.sin(a)*e.spd*0.85;
  } else {
    e.wanderT-=dt;
    if(e.wanderT<=0){ e.wanderT=rnd(1.0,2.8); const a=rnd(0,6.28); e.wx=Math.cos(a)*70; e.wy=Math.sin(a)*70; }
    mx=(e.wx||0); my=(e.wy||0);
    if(dHome>170){ mx=0;my=0; } //quanh quẩn quanh trạm, không đi lung tung
  }
  if(mx||my){
    const L=Math.hypot(mx,my)||1; const sp=Math.hypot(mx,my);
    tryMove(e,mx/L*Math.min(sp,e.spd*slowMul)*dt, my/L*Math.min(sp,e.spd*slowMul)*dt);
    e.face=Math.atan2(my,mx);
    e.animT+=dt*Math.min(2.8, e.spd/48); //đếm bước chân (~2 bước/giây ở spd100)
    e._moving=true;
  }
  if(e.isBoss && d<760) bossCam=e; else if(bossCam===e && d>=760) bossCam=null;
}
/* Linh thú: row theo key, cột theo hướng */
const BEAST_ROW={ tieu_hoa:['linh-thu',0], thanh_vu:['linh-thu',1], tuyet_quy:['linh-thu',2],
  xich_tuoc:['linh-thu',3], ngu_loi_hau:['linh-thu',4], dao_quang:['linh-thu',5],
  bach_ho:['linh-thu-2',0], xich_long:['linh-thu-2',1], huyen_vu:['linh-thu-2',2], thien_ma:['linh-thu-2',3] };
function updateBeast(dt){
  const bd=S.beasts.find(b=>b.key===S.beastActive);
  if(!bd){ window._beastEnt=null; return; } //thu thú về → biến mất ngay
  const def=D.BEASTS.find(b=>b.key===bd.key);
  if(!window._beastEnt) window._beastEnt={x:P.x-50,y:P.y+24,atkCd:0,color:def.color,name:def.name,key:null,animT:0,atkAnim:0,spawnT:0.5,face:0};
  const be=window._beastEnt;
  if(be.key && be.key!==bd.key) be.spawnT=0.5; //đổi thú → hiệu ứng xuất hiện
  be.color=def.color; be.name=def.name; be.key=bd.key;
  be.spawnT=Math.max(0,be.spawnT-dt);
  be.atkAnim=Math.max(0,be.atkAnim-dt);
  be.animT+=dt*1.6; //nhịp bước ~2 lần/giây
  const tx=P.x+Math.cos(time*0.9)*46, ty=P.y+30+Math.sin(time*1.3)*10;
  be.x+=(tx-be.x)*Math.min(1,dt*4); be.y+=(ty-be.y)*Math.min(1,dt*4);
  be.atkCd-=dt;
  if((bd.key==='tuyet_quy'||bd.key==='huyen_vu') && Math.random()<dt*(bd.key==='huyen_vu'?0.10:0.08)){ P.shield=clamp(P.shield+DER.maxHp*(bd.key==='huyen_vu'?0.09:0.06),0,DER.maxHp*0.5); }
  if(bd.key==='tieu_hoa' && Math.random()<dt*0.05) healPlayer(DER.maxHp*0.02,true);
  const target=nearestEnemy(be.x,be.y,360);
  if(target && be.atkCd<=0){
    be.atkCd=2.0 - Math.min(0.8,bd.star*0.15);
    const dmg=DER.atk*DER.beastAtk*2.2*(1+(bd.lv-1)*0.1);
    const a=angTo(be,target);
    spawnProj(be.x,be.y-8,a,Math.max(4,dmg),{friendly:true,color:def.color,type:(bd.key==='tieu_hoa'||bd.key==='xich_long')?'fire':'bolt',speed:560,src:be});
    be.atkAnim=0.25; be.face=a;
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

/* ---------- Auto ---------- */
function updateAuto(dt){
  if(!S.auto || P.meditating) return;
  const manual = keys.size>0 || joy.active;
  if(P.hp<0.30 && (S.items.hoi_nguyen||0)>0){ usePill('hoi_nguyen'); }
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
  if(key==='pha_canh'){ toast('Đã mang Phá Cảnh Đan — sẽ +20% ở lần đột phá tới','#ffd75e'); S.items[key]++; }
  if(key==='phuc_mach'){ S.kinhMach=clamp((S.kinhMach??100)+25,0,100); toast('Độ bền kinh mạch +25 → '+Math.round(S.kinhMach),'#7ee08a'); }
  if(key==='bo_nguyen'){ healPlayer(DER.maxHp); toast('Bổ Nguyên Đan — hồi phục hoàn toàn!','#ff8fa3'); }
  if(key==='thien_tho'){ S.age=Math.max(16,S.age-15); toast('Thiên Thọ Đan — tuổi trẻ lại 15 năm!','#ffd75e'); }
  Sfx.pill(); burst(P.x,P.y-16,'#ff8fa3',14,150,0.5,3);
  window.UI&&window.UI.renderAll();
}

/* ---------- Vòng lặp ---------- */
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
  if(ageAcc>=60){ ageAcc=0; S.age++; if(S.age>=D.REALMS[S.realm].lifespan) reincarnate(); }
  if(saveAcc>=8){ saveAcc=0; saveGame(); }
  P.atkCd=Math.max(0,P.atkCd-dt); P.dashCd=Math.max(0,P.dashCd-dt);
  P.swingT=Math.max(0,P.swingT-dt); P.atkAnim=Math.max(0,(P.atkAnim||0)-dt);
  P.lungeT=Math.max(0,(P.lungeT||0)-dt);
  if(P.dashT>0) P.trail.push({x:P.x,y:P.y,t:0}); //vệt gió lướt
  for(const g of P.trail) g.t+=dt;
  P.trail=P.trail.filter(g=>g.t<0.28);
  if(P.moving && !P.meditating){ //bụi đường theo nhịp bước
    P.dustCd-=dt;
    if(P.dustCd<=0){ P.dustCd=0.17;
      parts.push({x:P.x+rnd(-10,10),y:P.y+13,vx:rnd(-18,18),vy:-rnd(10,24),t:0,life:0.45,color:'#cbb894',size:3}); }
  } else P.dustCd=0;
  P.ifrT=Math.max(0,P.ifrT-dt); P.hurtT=Math.max(0,P.hurtT-dt);
  P.haoKietT=Math.max(0,P.haoKietT-dt);
  P.batDongT=Math.max(0,P.batDongT-dt);
  if(P.phapTuongT>0){ P.phapTuongT-=dt; if(P.phapTuongT<=0){ P.haoKietT=3; recalc(); } }
  P.stamina=clamp(P.stamina+dt*26,0,100);
  if(P.mp<1) P.mp=clamp(P.mp + dt*(0.012 + S.realm*0.002 + (P.meditating?0.02:0)),0,1);
  if(S.path==='the' && S.passiveSkills.includes('ho_the') && time-P.lastHurtT>5) P.shield=clamp(P.shield+dt*DER.maxHp*0.04,0,DER.maxHp*0.18);
  if(P.flying){
    P.mp=clamp(P.mp-dt*0.055,0,1);
    if(P.mp<=0){ P.flying=false; P.canKhiT=2; toast('Cạn khí! Rơi xuống — hồi linh lực trên đất.','#ff8a7a'); Sfx.hurt(); }
  }
  if(P.canKhiT>0) P.canKhiT-=dt;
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
  } else if(P.dashT>0){ movePlayerRaw(P.vx*dt,P.vy*dt); }
  else P.moving=false;
  if(P.dashT>0) P.dashT-=dt;
  const z=zoneAt(P.x,P.y);
  if((z.hazard==='lava'||z.hazard==='void') && !P.flying){
    if(Math.random()<dt*2){ damagePlayer((z.hazard==='void'?18:14)+z.realm*4,P.x,P.y); P.ifrT=Math.max(P.ifrT,0.4); addFloat(P.x,P.y-54,z.hazard==='void'?'Vực nứt đạo hồn!':'Dung nham!',z.hazard==='void'?'#c792ff':'#ff9a4d',true); }
  }
  const wantMeditate = input.meditateHeld;
  const onMat = decor.some(d=>d.type==='mat'&&Math.hypot(d.x-P.x,d.y-P.y)<46) || zoneAt(P.x,P.y).safe;
  P.meditating = wantMeditate && !manualMove && onMat && P.hp>0;
  if(P.meditating){
    P.meditateSec+=dt;
    const density = onMat?1.6:0.7;
    S.daoTam=clamp((S.daoTam??50)+dt*0.03,0,100);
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
  if(channel){ channel.t+=dt; if(Math.random()<dt*20) burst(P.x+rnd(-30,30),P.y+rnd(-30,10),'#ffd75e',2,120,0.4,3); if(channel.t>=channel.dur){ const ok2=Math.random()<channel.rate; const cc=channel; channel=null; finishBreakthrough(ok2,cc.rate); } }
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
  updateAuto(dt);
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
  for(const e of enemies){ if(e.dead){ e.respawnT-=dt; if(e.respawnT<=0){ e.dead=false; e.hp=e.maxHp; e.x=e.ax; e.y=e.ay; e.aggro=false; e.phase=1; e.spd=e.baseSpd||e.spd; e.dmg=e.baseDmg||e.dmg; e.burnT=e.poisonT=0; e.spawnT=0.45; } } }
  for(const h of herbs){
    if(!h.taken && Math.hypot(h.x-P.x,h.y-P.y)<42){
      h.taken=true; addItem(h.kind,1); addFloat(h.x,h.y-24,'+'+D.ITEMS[h.kind].name,D.ITEMS[h.kind].color); Sfx.pickup(); checkQuests();
      after(20,()=>{h.taken=false;});
    }
  }
  for(const p of parts){ p.t+=dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.vx*=0.92; p.vy*=0.92; }
  parts=parts.filter(p=>p.t<p.life);
  for(const f of floats){ f.t+=dt; f.y-=dt*42; }
  floats=floats.filter(f=>f.t<f.life);
  for(const t of telegraphs) t.t+=dt;
  telegraphs=telegraphs.filter(t=>t.t<t.dur);
  for(const s of spriteFx) s.t+=dt;
  spriteFx=spriteFx.filter(s=>s.t<s.life);
  shakeAmt=Math.max(0,shakeAmt-dt*26); hitstop=Math.max(0,hitstop-dt);
  cam.x=clamp(P.x-cvs.width/2+rnd(-shakeAmt,shakeAmt),0,Math.max(0,W-cvs.width));
  cam.y=clamp(P.y-cvs.height/2+rnd(-shakeAmt,shakeAmt),0,Math.max(0,H-cvs.height));
  window.UI&&window.UI.refreshHUD();
  if(bossCam && !bossCam.dead){
    $('bossBar').classList.remove('hidden');
    $('bossName').textContent=bossCam.name;
    $('bossFill').style.width=clamp(bossCam.hp/bossCam.maxHp*100,0,100)+'%';
    $('bossPhase').textContent=bossCam.phase===3?'CUỒNG NỘ!':bossCam.phase===2?'Phase 2 — gọi thuộc hạ':'';
  } else $('bossBar').classList.add('hidden');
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
    if(p.homing){ const tgt=p.friendly? nearestEnemy(p.x,p.y,420) : null; if(tgt){ const want=angTo(p,tgt); let diff=((want-p.ang+Math.PI*3)%(Math.PI*2))-Math.PI; p.ang+=clamp(diff,-dt*7*p.homing,dt*7*p.homing); } }
    const sp=Math.hypot(p.vx,p.vy)||1; p.vx=Math.cos(p.ang)*sp; p.vy=Math.sin(p.ang)*sp;
    p.x+=p.vx*dt; p.y+=p.vy*dt;
    if(Math.random()<0.6) parts.push({x:p.x,y:p.y,vx:rnd(-20,20),vy:rnd(-20,20),t:0,life:0.25,color:p.color,size:2});
    if(p.x<0||p.x>W||p.y<0||p.y>H){ projs.splice(i,1); continue; }
    if(p.friendly){
      let consumed=false;
      for(const e of enemies){
        if(e.dead||p.hitIds.has(e)) continue;
        if(Math.hypot(e.x-p.x,e.y-p.y)<e.r+p.r+4){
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

/* ================= RENDER (sprite) ================= */
function px(x,y,w,h,c){ ctx.fillStyle=c; ctx.fillRect(Math.round(x),Math.round(y),w,h); }
function drawGround(){
  const x0=Math.floor(cam.x/TILE)-1, y0=Math.floor(cam.y/TILE)-1;
  const x1=Math.ceil((cam.x+cvs.width)/TILE)+1, y1=Math.ceil((cam.y+cvs.height)/TILE)+1;
  for(let ty=y0;ty<=y1;ty++) for(let tx=x0;tx<=x1;tx++){
    const t=tileAt(tx,ty);
    const dx=tx*TILE-cam.x, dy=ty*TILE-cam.y;
    if(!A.draw(ctx,t[0],t[1],dx,dy,TILE,TILE)){
      ctx.fillStyle = t[0]==='ground' ? (t[1]===6||t[1]===5?'#1b6bb8': t[1]===4?'#d8b878':'#3f6b33') : '#26303f';
      ctx.fillRect(dx,dy,TILE+1,TILE+1);
    }
  }
  ctx.strokeStyle='#0d1f18'; ctx.lineWidth=6; ctx.strokeRect(-cam.x,-cam.y,W,H);
}
/* decor: type → [sheet, cell, w, h(cao tinh tu w), anchorBottom] */
const DECOR_SPR={
  stone:['props',6,96], mat:['props',3,80], bamboo:['props',0,88], pine:['props',1,96],
  tree:['props',1,96], rock:['props',2,80], lantern:['props',4,72], herb:['props',5,72],
};
function drawDecor(d){
  const x=d.x-cam.x, y=d.y-cam.y;
  if(x<-220||x>cvs.width+220||y<-240||y>cvs.height+240) return;
  if(d.type==='house'){
    const dw=d.w+46, dh=d.w+46;
    A.draw(ctx,'buildings',0, Math.round(x+d.w/2-dw/2), Math.round(y+d.h-dh), dw, dh);
    return;
  }
  if(d.type==='cave'){
    A.draw(ctx,'buildings',3,x-80,y-130,160,160);
    ctx.fillStyle='#ff5a3c'; ctx.font='bold 13px serif'; ctx.textAlign='center';
    ctx.fillText('BÍ CẢNH HUYẾT NHA',x,y-138);
    return;
  }
  if(d.type==='ma_gate'){
    A.draw(ctx,'buildings',5,x-80,y-140,160,160);
    ctx.fillStyle='#c792ff'; ctx.fillRect(x-3,y-96+Math.sin(time*3)*3,6,52);
    return;
  }
  if(d.type==='lantern'){ // đèn đường — phát sáng về đêm
    A.draw(ctx,'props',4,x-36,y-66,72,72);
    const night=(Math.sin(time*0.02)+1)/2<0.35;
    if(night){
      ctx.fillStyle='rgba(255,196,92,0.15)'; ctx.beginPath(); ctx.arc(x,y-34,56,0,7); ctx.fill();
      ctx.fillStyle='rgba(255,214,120,'+(0.5+Math.sin(time*6)*0.15)+')'; ctx.fillRect(x-3,y-42,6,10);
    }
    return;
  }
  if(d.type==='sign'){ // bảng chỉ đường
    A.draw(ctx,'props',7,x-32,y-62,64,64);
    ctx.fillStyle='#ffe9a8'; ctx.font='bold 12px serif'; ctx.textAlign='center';
    ctx.fillText(d.label||'',x,y-70);
    return;
  }
  if(d.type==='arch'){ // cổng đá cửa ải
    A.draw(ctx,'buildings',5,x-80,y-146,160,160);
    return;
  }
  if(d.type==='bridge'){ // cầu tre qua suối (trụ + lan can)
    px(x-54,y-38,9,44,'#6e4f2e'); px(x+45,y-38,9,44,'#6e4f2e');
    px(x-58,y-42,112,7,'#96703f'); px(x-58,y-22,112,5,'#7d5c33');
    return;
  }
  if(d.type==='pillar'){ // cột ma điện — vẽ tay (không có sheet phù hợp)
    px(x-10,y-66,20,76,'#4a3a63'); px(x-14,y-72,28,10,'#6b548f'); px(x-4,y-40,8,8,'#c792ff');
    return;
  }
  if(d.type==='cloud') return; // mây nhỏ — để tile lo
  const sp=DECOR_SPR[d.type]; if(!sp) return;
  const s=d.s||1, w=sp[2]*s;
  if(d.type==='mat'){
    A.draw(ctx,sp[0],sp[1],x-w/2,y-w*0.42,w,w);
    if(P && P.meditating && Math.hypot(d.x-P.x,d.y-P.y)<46){
      ctx.strokeStyle='#bfe9ff88'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(x,y-30,26+Math.sin(time*4)*3,0,7); ctx.stroke();
    }
    return;
  }
  if(d.type==='bamboo'){
    const sway=Math.sin(time*1.4+(d.ph||0))*3;
    ctx.save(); ctx.translate(sway,0);
    A.draw(ctx,sp[0],sp[1],x-w/2,y-w*0.86,w,w);
    ctx.restore(); return;
  }
  A.draw(ctx,sp[0],sp[1],x-w/2,y-w*0.82,w,w); // cây/đá/đá thức tỉnh neo đáy
}
function drawHerb(h){
  if(h.taken) return;
  const x=h.x-cam.x, y=h.y-cam.y; if(x<-30||x>cvs.width+30||y<-30||y>cvs.height+30) return;
  const bob=Math.sin(time*3+h.ph)*2;
  ctx.fillStyle=h.kind==='bang_nguyen'?'#bfe9ff':'#7ee08a';
  ctx.globalAlpha=0.35+Math.sin(time*5+h.ph)*0.2;
  ctx.beginPath(); ctx.arc(x,y-26+bob,14,0,7); ctx.fill(); ctx.globalAlpha=1;
  A.draw(ctx,'props',5,x-32,y-70+bob,64,64);
}
function drawNPC(n){
  const x=n.x-cam.x, y=n.y-cam.y; if(x<-60||x>cvs.width+60||y<-90||y>cvs.height+60) return;
  const bob=Math.sin(time*2+n.x*0.05)*2.2; //thở nhẹ
  const sway=Math.sin(time*1.6+n.x*0.07)*0.035; //lắc người qua lại
  const shK=1-Math.max(0,bob)/14;
  ctx.fillStyle='rgba(0,0,0,0.24)'; ctx.beginPath(); ctx.ellipse(x,y+11,15*shK,5*shK,0,0,7); ctx.fill();
  ctx.save();
  ctx.translate(x,y+8); ctx.rotate(sway); ctx.translate(-x,-(y+8));
  A.draw(ctx,'npc',(n.row||0)*4+0,x-36,y-64+bob,72,72);
  ctx.restore();
  ctx.fillStyle='#ffe9a8'; ctx.font='11px serif'; ctx.textAlign='center';
  ctx.fillText(n.name,x,y-70+bob);
  ctx.fillStyle='#ffd75e'; ctx.font='bold '+Math.round(13+Math.sin(time*4)*1.5)+'px serif';
  ctx.fillText('!',x,y-84+bob);
}
function questTargetPos(){ const q=D.QUESTS[S?S.questIdx:0]; return q?q.target:null; }

function drawEnemySprite(e){
  const x=e.x-cam.x, y=e.y-cam.y;
  if(e.dead) return;
  if(x<-120||x>cvs.width+120||y<-140||y>cvs.height+140) return;
  const dIdx = (e.face!==undefined)? dirIdx(e.face) : 0;
  let sheet,row,cell,w,h;
  const bs = e.isBoss && BOSS_SPR[e.bossKey];
  if(bs){ sheet=bs[0]; row=bs[1]; w=h=120; }
  else { const es=ENEMY_SPR[e.type]||['yeu-thu-1',0]; sheet=es[0]; row=es[1]; w=h=e.r>22?96:76; }
  cell=row*4+dIdx;
  /* — chuyển động: spawn hiện dần, BƯỚC CHÂN (nhún+lắc thân+sang ngang),
       lao tấn công, cuồngộ co giãn — sheet quái chỉ có hướng nên làm procedural — */
  const spawnP=e.spawnT>0? e.spawnT/0.45 : 0;
  const sc=(1-spawnP*0.45);
  const squash=e.chargeT>0? 0.9 : 1;
  const alpha=1-spawnP*0.6;
  const moving=e._moving && e.freezeT<=0 && e.stunT<=0;
  const resting=!moving && e.freezeT<=0 && e.stunT<=0; //đứng tại chỗ → có động tác thở
  const step=e.animT*Math.PI; //mỗi π = 1 bước chân
  const bob = moving ? Math.abs(Math.sin(step))*3.0 //nhún TẬN — bàn chân đạp đất, không bay lơ
             : (resting? Math.sin(time*2.0+e.x*0.13)*2.4 :0); //đứng nghỉ: thở chậm, rõ mắt
  const breathe = resting? 1+Math.sin(time*2.0+e.x*0.07)*0.022 :1; //ngực phập phồng ±2.2%
  const waddle = moving ? Math.sin(step*2)*0.10 : 0;  //lắc thân trái–phải theo nhịp bước
  const sway   = moving ? Math.sin(step*2)*3.4 : 0;   //sang ngang vuông góc hướng nhìn
  /* bóng tối co theo độ nhún → quái bao giờ cũng TẬN đất, không "bay" */
  const shK = 1-Math.max(0,bob)/14;
  ctx.fillStyle='rgba(0,0,0,0.30)'; ctx.beginPath(); ctx.ellipse(x,y+e.r*0.7,e.r*0.95*shK,e.r*0.32*shK,0,0,7); ctx.fill();
  const lunge=e.attackT>0? Math.sin((1-e.attackT/0.3)*Math.PI)*14 : 0;
  const attackPop=e.attackT>0? 1+Math.sin((1-e.attackT/0.3)*Math.PI)*0.07 :1;
  const dirV=e.face!==undefined?{x:Math.cos(e.face),y:Math.sin(e.face)}:{x:0,y:1};
  const ox=dirV.x*lunge - dirV.y*sway;
  const oy=dirV.y*lunge*0.45 + dirV.x*sway;
  ctx.save();
  ctx.globalAlpha=alpha;
  ctx.translate(x+ox, y+oy+bob);
  if(waddle) ctx.rotate(waddle);
  if(e.chargeT>0) ctx.scale(1.14,squash*breathe); //nghiêng người lao tới
  else ctx.scale(sc*attackPop*(1-(breathe-1)*0.5), sc*attackPop*squash*breathe);
  A.draw(ctx,sheet,cell,-w/2,-h+8,w,h);
  if(e.flashT>0){ ctx.fillStyle='rgba(255,255,255,0.45)'; ctx.fillRect(-w/2,-h+8,w,h); }
  if(e.freezeT>0){ ctx.fillStyle='rgba(160,220,255,0.35)'; ctx.fillRect(-w/2,-h+6,w,h); }
  if(e.poisonT>0){ ctx.fillStyle='#a6ff7e'; ctx.fillRect(-6,-h-4,4,4); ctx.fillRect(4,-h+2,4,4); }
  ctx.restore();
  const yTop=y-h+8+bob;
  if(e.hp<e.maxHp && !e.isBoss){
    ctx.fillStyle='#000a'; ctx.fillRect(x-20,yTop-6,40,5);
    ctx.fillStyle='#ff5a3c'; ctx.fillRect(x-19,yTop-5,38*clamp(e.hp/e.maxHp,0,1),3);
  }
  if(e.elite){ ctx.fillStyle='#ffd75e'; ctx.font='bold 12px serif'; ctx.textAlign='center'; ctx.fillText('★',x,yTop-10); }
}
function drawPlayer(){
  const x=P.x-cam.x, y=P.y-cam.y;
  const female=S.gender==='nu';
  const sheet=female?'hero-nu':'hero-nam';
  const row=dirIdx(P.face);
  const stepF=P.walkT/22; //~9 khung/giây — chu kỳ đi ~2 lần/giây, mắt thấy rõ
  const frame=P.moving?Math.floor(stepF)%4:0;
  const baseCell=row*4+frame;
  /* vệt gió khi lướt (bóng mờ đuôi theo) */
  if(P.trail&&P.trail.length){
    for(const g of P.trail){
      const a=(1-g.t/0.28)*0.38;
      ctx.globalAlpha=a;
      A.draw(ctx,sheet,baseCell,g.x-cam.x-36,g.y-cam.y-60,72,72);
    }
    ctx.globalAlpha=1;
  }
  /* đi: nhún theo nhịp bước + lắc thân; đứng: thở; bay: lơ lửng; đánh: lunge */
  const lunge=P.lungeT>0? Math.sin((1-P.lungeT/0.14)*Math.PI)*10 :0;
  const walking=P.moving&&!P.meditating;
  const walkBob=walking? Math.abs(Math.sin(stepF*Math.PI/2))*3.6 :0; //nhún mạnh — bàn chân đạp rõ
  const waddle=walking? Math.sin(stepF*Math.PI)*0.065 :0;            //lắc trái–phải theo từng bước
  const squashY=walking? 1-Math.abs(Math.sin(stepF*Math.PI/2))*0.04 :1; //nén người lúc dồn trọng lượng
  /* ĐỨNG NGHỈ: thở chậm — nhún người, phồng ngực, lửng nhẹ (kể cả lúc thiền) */
  const rest=!P.moving&&P.swingT<=0&&!P.flying;
  const idle=rest? Math.sin(time*2.3)*2.6 :0;
  const idleX=rest? Math.sin(time*1.1)*0.9 :0;
  const breathe=rest? 1+Math.sin(time*2.3)*0.024 :1; //ngực phập phồng ±2.4%
  const fly=P.flying? Math.sin(time*4.5)*2.5 :0;
  const ox=Math.cos(P.face)*lunge, oy=Math.sin(P.face)*lunge*0.5;
  const dx=x+ox+idleX, dy=y+oy+idle+walkBob+fly+(P.meditating?10:0);
  let cellI;
  ctx.save();
  if(!P.flying){ //bóng chạm đất — co theo độ nhún để chân không "bay"
    const shK=1-Math.max(0,walkBob+idle)/16;
    ctx.fillStyle='rgba(0,0,0,0.26)';
    ctx.beginPath(); ctx.ellipse(x,y+13,15*shK,5*shK,0,0,7); ctx.fill();
  }
  if(waddle||squashY<1||breathe!==1){ ctx.translate(dx,dy+10); if(waddle) ctx.rotate(waddle); ctx.scale(1-(breathe-1)*0.5,squashY*breathe); ctx.translate(-dx,-(dy+10)); }
  if(P.swingT>0){
    const ph=1-P.swingT/0.22;
    cellI=row*4+clamp(Math.floor(ph*4),0,3);
    A.draw(ctx,'hero-anim',cellI,dx-36,dy-62,72,72);
  } else {
    cellI=baseCell;
    A.draw(ctx,sheet,cellI,dx-36,dy-62,72,72);
  }
  ctx.restore();
  if(P.dashT>0){ ctx.strokeStyle='#bfe9ff88'; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(x,y,26,0,7); ctx.stroke(); }
  if(P.flying){ ctx.fillStyle='#e8e3c8'; ctx.fillRect(x-16,y+6,32,4); }
  if(P.shield>2){ ctx.strokeStyle='rgba(232,192,122,0.7)'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(x,y-24,34,0,7); ctx.stroke(); }
  if(P.phapTuongT>0){ ctx.strokeStyle=D.PATHS[S.path].color; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(x,y-24,38+Math.sin(time*5)*2,0,7); ctx.stroke(); }
  if(P.hurtT>0){ ctx.fillStyle='rgba(255,90,60,0.3)'; ctx.fillRect(x-34,y-60,68,64); }
  ctx.font='bold 12px serif'; ctx.textAlign='center';
  ctx.fillStyle='#000'; ctx.fillText(S.name,x+1,y-68);
  ctx.fillStyle='#ffe9a8'; ctx.fillText(S.name,x,y-69);
}
function drawBeastEnt(){
  const be=window._beastEnt; if(!be) return;
  const x=be.x-cam.x, y=be.y-cam.y; if(x<-60||x>cvs.width+60) return;
  const spr=BEAST_ROW[be.key]||['linh-thu',0];
  const d=P?dirIdx(Math.atan2(P.y-be.y,P.x-be.x)):0;
  const col = d===3?2 : (d===1||d===2)?1 : 0; // sau/nghieng/truoc
  /* nhún theo nhịp bước + lắc thân + lao cắn khi đánh + xuất hiện */
  const spawnP=be.spawnT>0? be.spawnT/0.5 :0;
  const sc=1-spawnP*0.45;
  const step=be.animT*Math.PI; //nhịp chạy ~1.6 lần/giây — chậm, không rung
  const bob=Math.abs(Math.sin(step))*3.0; //nhún thấp — chân chạm đất
  const waddle=Math.sin(step*2)*0.09;
  const shK=1-Math.max(0,bob)/14;
  ctx.fillStyle='rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(x,y+10,16*shK,5*shK,0,0,7); ctx.fill();
  const lunge=be.atkAnim>0? Math.sin((1-be.atkAnim/0.25)*Math.PI)*11:0;
  const ox=Math.cos(be.face||0)*lunge, oy=Math.sin(be.face||0)*lunge*0.5;
  ctx.save();
  ctx.globalAlpha=1-spawnP*0.6;
  ctx.translate(x+ox, y+oy+bob);
  if(waddle) ctx.rotate(waddle);
  if(spawnP>0) ctx.scale(sc,sc);
  A.draw(ctx,spr[0],spr[1]*3+col,-32,-54,64,64);
  ctx.restore();
  ctx.fillStyle='#ffe9a8'; ctx.font='10px serif'; ctx.textAlign='center'; ctx.fillText(be.name,x,y-58+bob*0.4);
}
function drawSummon(s){
  const x=s.x-cam.x, y=s.y-cam.y;
  A.draw(ctx,'yeu-thu-1',1*4+0,x-28,y-52,56,56); // trúc linh = Mộc Linh
}
function draw(){
  ctx.clearRect(0,0,cvs.width,cvs.height);
  if(!S||!P){ ctx.fillStyle='#0f141f'; ctx.fillRect(0,0,cvs.width,cvs.height); return; }
  drawGround();
  for(const t of telegraphs){
    const x=t.x-cam.x,y=t.y-cam.y,p=t.t/t.dur;
    ctx.fillStyle=t.color+'0.28)'; ctx.beginPath(); ctx.arc(x,y,t.r,0,7); ctx.fill();
    ctx.strokeStyle=t.color+'0.9)'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(x,y,t.r*p,0,7); ctx.stroke();
  }
  for(const fz of fxZones){
    const x=fz.x-cam.x,y=fz.y-cam.y;
    ctx.fillStyle='rgba(120,255,110,0.16)'; ctx.beginPath(); ctx.arc(x,y,fz.r,0,7); ctx.fill();
    ctx.strokeStyle='rgba(166,255,126,0.5)'; ctx.stroke();
  }
  for(const h of herbs) drawHerb(h);
  const draws=[];
  for(const d of decor) draws.push({y:d.y+(d.h||60),f:()=>drawDecor(d)});
  for(const n of npcs) draws.push({y:n.y+16,f:()=>drawNPC(n)});
  for(const e of enemies) if(!e.dead) draws.push({y:e.y+e.r,f:()=>drawEnemySprite(e)});
  for(const s of summons) draws.push({y:s.y+16,f:()=>drawSummon(s)});
  draws.push({y:P.y+18,f:drawPlayer});
  if(window._beastEnt) draws.push({y:window._beastEnt.y+14,f:drawBeastEnt});
  draws.sort((a,b)=>a.y-b.y).forEach(d=>d.f());
  // đạn
  for(const p of projs){
    const x=p.x-cam.x,y=p.y-cam.y;
    ctx.save(); ctx.translate(x,y); ctx.rotate(p.ang);
    if(p.type==='sword'){ px(-14,-2,22,4,p.color); px(6,-1,8,2,'#fff'); }
    else if(p.type==='fire'){ ctx.fillStyle=p.color; ctx.beginPath(); ctx.arc(4,0,8,0,7); ctx.fill(); ctx.fillStyle='#ffd75e'; ctx.beginPath(); ctx.arc(6,0,4,0,7); ctx.fill(); }
    else if(p.type==='fu'){ px(-4,-8,9,16,'#fff6d8'); px(-2,-4,5,8,p.color); }
    else { ctx.fillStyle=p.color; ctx.beginPath(); ctx.arc(0,0,p.r*0.8,0,7); ctx.fill(); ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(2,-2,p.r*0.35,0,7); ctx.fill(); }
    ctx.restore();
  }
  // sprite vfx (sheet)
  for(const s of spriteFx){
    const p=s.t/s.life, sz=s.size*(0.7+p*0.5);
    ctx.globalAlpha=1-p*p;
    A.draw(ctx,s.key,s.idx,s.x-cam.x-sz/2,s.y-cam.y-sz/2,sz,sz);
    ctx.globalAlpha=1;
  }
  // particles (gồm sét)
  for(const p of parts){
    const x=p.x-cam.x,y=p.y-cam.y,a=1-p.t/p.life;
    ctx.globalAlpha=a;
    if(p.lightning){
      ctx.strokeStyle='#dff4ff'; ctx.lineWidth=3; ctx.beginPath();
      let lx=x-14,ly=y-90; ctx.moveTo(lx,ly);
      for(let i=1;i<=4;i++){ lx+=rnd(-16,16); ctx.lineTo(lx,y-90+i*(90/4)); }
      ctx.stroke(); ctx.strokeStyle='#7ec8ff'; ctx.lineWidth=1; ctx.stroke();
    } else { ctx.fillStyle=p.color; ctx.fillRect(x-p.size/2,y-p.size/2,p.size,p.size); }
  }
  ctx.globalAlpha=1;
  ctx.textAlign='center';
  for(const f of floats){
    const x=f.x-cam.x,y=f.y-cam.y;
    ctx.font=f.big?'900 19px serif':'bold 14px serif';
    ctx.fillStyle='#000'; ctx.fillText(f.text,x+1,y+1);
    ctx.fillStyle=f.color; ctx.fillText(f.text,x,y);
  }
  const dayCycle=(Math.sin(time*0.02)+1)/2;
  if(dayCycle<0.35){ ctx.fillStyle=`rgba(8,12,44,${(0.35-dayCycle)*0.55})`; ctx.fillRect(0,0,cvs.width,cvs.height); }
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
function drawMinimap(){
  if(!S) return;
  mctx.clearRect(0,0,mm.width,mm.height);
  mctx.fillStyle='#122b20'; mctx.fillRect(0,0,mm.width,mm.height);
  const sx=mm.width/W, sy=mm.height/H;
  for(const z of D.ZONES){ mctx.fillStyle=z.ground; mctx.globalAlpha=0.85; mctx.fillRect(z.x*sx,z.y*sy,z.w*sx,z.h*sy); }
  mctx.globalAlpha=1;
  // nước (suối uốn + ao)
  mctx.strokeStyle='#2a6fd6'; mctx.lineWidth=Math.max(1.5,95*sx); mctx.lineCap='round';
  mctx.beginPath();
  for(let y=STREAM.y0;y<=STREAM.y1;y+=36){ const cx=streamCx(y); if(y===STREAM.y0) mctx.moveTo(cx*sx,y*sy); else mctx.lineTo(cx*sx,y*sy); }
  mctx.stroke();
  mctx.fillStyle='#2a6fd6';
  mctx.beginPath(); mctx.ellipse(POND.x*sx,POND.y*sy,POND.rx*sx,POND.ry*sy,0,0,7); mctx.fill();
  // mạng đường đi
  mctx.strokeStyle='#e0c88f'; mctx.lineWidth=1.6;
  for(const R of ROADS){ mctx.beginPath(); R.pts.forEach((p,i)=> i? mctx.lineTo(p.x*sx,p.y*sy) : mctx.moveTo(p.x*sx,p.y*sy)); mctx.stroke(); }
  for(const e of enemies){ if(e.dead) continue; mctx.fillStyle=e.isBoss?'#ff2d2d':'#ff9a7a'; const s=e.isBoss?4:2; mctx.fillRect(e.x*sx-s/2,e.y*sy-s/2,s,s); }
  const qt=questTargetPos(); if(qt){ mctx.fillStyle='#ffd75e'; mctx.beginPath(); mctx.arc(qt.x*sx,qt.y*sy,3,0,7); mctx.fill(); }
  mctx.fillStyle='#fff'; mctx.beginPath(); mctx.arc(P.x*sx,P.y*sy,3.5,0,7); mctx.fill();
  mctx.strokeStyle='#ffd75e'; mctx.strokeRect(cam.x*sx,cam.y*sy,cvs.width*sx,cvs.height*sy);
}

/* ---------- Tương tác / Thu thú / Bay ---------- */
function nearestNPC(){ let best=null,bd=90; for(const n of npcs){ const d=Math.hypot(n.x-P.x,n.y-P.y); if(d<bd){bd=d;best=n;} } return best; }
function interact(){
  if(!started||paused) return;
  Sfx.unlock();
  const stone=decor.find(d=>d.type==='stone');
  if(stone && Math.hypot(stone.x-P.x,stone.y-P.y)<80){
    if(!S.questDone.q0){
      window.UI&&window.UI.dialog('Trưởng lão Vân Hạc',
        `Linh căn của con là ${S.rootName} (${S.rootEl}) — tốc độ tu luyện ×${S.rootSpeed}. ${S.rootKey==='gia5'?'Bị coi là phế căn… nhưng ngũ hành đầy đủ là căn cơ Hóa Thần đấy.':''} Con hãy hái Thanh Tâm Thảo, rồi tới Trúc Hải diệt yêu thú. Đả tọa trên bồ đoàn (giữ nút Tu) để luyện hóa linh khí thành tu vi.`);
      S.questDone.q0=true; S.questIdx=Math.max(S.questIdx,1);
      addStones(20); checkQuests();
      return;
    }
  }
  const n=nearestNPC();
  if(n){
    if(n.role==='shop'){ window.UI&&window.UI.openPanel('shop'); window.UI&&window.UI.dialog(n.name, D.STORY.npc.shop); return; }
    window.UI&&window.UI.dialog(n.name, D.STORY.npc[n.role]||'Chào đạo hữu.');
    return;
  }
  if(decor.some(d=>d.type==='mat'&&Math.hypot(d.x-P.x,d.y-P.y)<60)){
    toast('Giữ nút Tu (hoặc giữ E) để đả tọa luyện hóa tu vi. Yêu Đan trong túi sẽ được luyện cùng.','#7ec8ff');
  }
}
function tryCaptureBeast(){
  if(!started||paused) return;
  let best=null,bd=190;
  for(const e of enemies){ if(e.dead||!e.elite||!e.beastKey) continue; const d=Math.hypot(e.x-P.x,e.y-P.y); if(d<bd){bd=d;best=e;} }
  if(!best){ toast('Tới gần linh thú tinh anh (sao ★) và đánh nó yếu rồi bấm F','#ffe9a8'); return; }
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

/* ---------- Lưu / Tải ---------- */
const SAVE_KEY='tienhiep_topdown_save_v2';
function saveGame(){
  if(!S||!started) return;
  try{ S.x=Math.round(P.x); S.y=Math.round(P.y);
    const data={...S, _hpPct:P.hp, _mpPct:P.mp, rage:P.rage};
    localStorage.setItem(SAVE_KEY,JSON.stringify(data));
  }catch(e){}
}
function loadSave(){ try{ const raw=localStorage.getItem(SAVE_KEY); if(!raw) return null; return JSON.parse(raw); }catch(e){ return null; } }
function hasSave(){ return !!loadSave(); }
function clearSave(){ try{localStorage.removeItem(SAVE_KEY);}catch(e){} }

/* ---------- Input ---------- */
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
  el.addEventListener('pointerdown',e=>{ e.preventDefault(); el.setPointerCapture&&el.pointerId!==undefined&&el.setPointerCapture(e.pointerId); down(e); });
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
  $('btnAutoTop').addEventListener('click',()=>{ if(!S)return; S.auto=!S.auto; $('btnAutoTop').textContent=S.auto?'AUTO: BẬT':'AUTO'; $('btnAutoTop').classList.toggle('on',S.auto); toast(S.auto?'Auto Farm: tự đánh, tự chiêu, tự đan':'Tắt Auto'); Sfx.ui(); });
  $('btnPanel').addEventListener('click',()=>window.UI&&window.UI.togglePanel());
  $('btnSound').addEventListener('click',()=>{ const on=!window._soundOn; window._soundOn=on; Sfx.setEnabled(on); if(on){Sfx.unlock(); Sfx.startMusic();} toast(on?'🔊 Âm thanh bật':'🔇 Âm thanh tắt'); });
  $('btnSave').addEventListener('click',()=>{ saveGame(); toast('💾 Đã lưu tiến trình','#7ee08a'); Sfx.ui(); });
  cvs.addEventListener('pointerdown',e=>{
    if(!started||paused) return;
    const r=cvs.getBoundingClientRect();
    const mx=(e.clientX-r.left)*(cvs.width/r.width)+cam.x, my=(e.clientY-r.top)*(cvs.height/r.height)+cam.y;
    P.face=Math.atan2(my-P.y,mx-P.x);
  });
  const jz=$('joyZone'), jb=$('joyBase'), jk=$('joyKnob');
  const setJoy=(id,x,y)=>{
    const r=jz.getBoundingClientRect();
    let dx=x-r.left, dy=y-r.top;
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

/* ---------- Khởi tạo ---------- */
function initWorldOnce(){
  buildWorld();
  enemies=[]; projs=[]; parts=[]; floats=[]; telegraphs=[]; fxZones=[]; queue=[]; summons=[]; spriteFx=[];
  spawnZonePacks();
}
function startGame(state){
  S=state;
  if(!S.storySeen) S.storySeen={};
  P=newRuntime(S);
  P.x=S.x||380; P.y=S.y||1420;
  if(S._hpPct) P.hp=S._hpPct; if(S._mpPct) P.mp=S._mpPct;
  P.rage=S.rage||0;
  initWorldOnce();
  recalc();
  if(P.hp>=1&&!S._hpPct) P.hp=1;
  started=true; paused=false;
  cam.x=clamp(P.x-cvs.width/2,0,W-cvs.width); cam.y=clamp(P.y-cvs.height/2,0,H-cvs.height);
  $('gameWrap').classList.remove('hidden');
  window.UI&&window.UI.renderAll();
  window.UI&&window.UI.refreshSkillButtons();
  window.UI&&window.UI.updateQuestHUD();
  Sfx.unlock(); Sfx.startMusic();
  centerMsg(`${S.name} nhập đạo!\n${realmName(S)} · ${S.rootName}`,2200);
  setTimeout(storyIntro,700);
  checkQuests();
}
function loop(ts){
  requestAnimationFrame(loop);
  const rawDt=Math.min(0.05,(ts-lastTs)/1000||0.016); lastTs=ts;
  if(hitstop>0){ hitstop=Math.max(0,hitstop-rawDt); draw(); return; }
  if(started&&!paused) update(rawDt);
  draw();
}
window.Game = {
  get state(){return S;}, get player(){return P;}, get started(){return started;},
  startGame, saveGame, loadSave, hasSave, clearSave,
  recalc, realmName, isLastSub, cultNeed, breakthroughRate, startBreakthrough,
  castSkill, castPhapTuong, tryAttack, tryDash, usePill, toggleFly, interact, tryCaptureBeast,
  gainCultivation, checkQuests, gainBeast, giveGear, spawnProj, skillDef, skillUnlocked,
  get derived(){return DER;}, get enemies(){return enemies;}, damageEnemy,
  get trib(){return trib;}, get channel(){return channel;},
  set paused(v){paused=v;}, get paused(){return paused;},
  setMeditate(v){ input.meditateHeld=v; },
  centerMsg, toast,
  D, makeState: defaultState,
  resize(){ cvs.width=Math.floor(innerWidth); cvs.height=Math.floor(innerHeight); ctx.imageSmoothingEnabled=false; },
};
window.addEventListener('resize',()=>window.Game.resize());
window.Game.resize();
bindButtons();
window.UI && window.UI.init && window.UI.init();
requestAnimationFrame(loop);
})();
