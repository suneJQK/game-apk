/* ===== UI v2 — title/màn tạo, bảng, hội thoại, đột phá, kết cục ===== */
(() => {
'use strict';
const $=id=>document.getElementById(id);
const D=()=>window.GAME_DATA;
const G=()=>window.Game;
const A=()=>window.Sprites;
let settings={ auto:false, sound:true };
const ROOT_NAMES={ thien:'Thiên Linh Căn', hon_don:'Hỏa Linh Căn', bien_di:'Biến Dịch Linh Căn', gia5:'Giai Ngũ Hành Linh Căn' };
const VIET_NAMES=['Trương Vô Kiệt','Lâm Thanh Vũ','Tạ Lưu Vân','Bạch Tiểu Thanh','Mạnh Vô Song','Cố Trường Phong','Từ Vãn Hà','Hạ Ngưng Sương','Diệp Gia Hành','Thẩm Trúc Tuyết'];
const randName=()=>VIET_NAMES[Math.floor(Math.random()*VIET_NAMES.length)];

/* ---------- Toast ---------- */
function toast(msg,color){
  const c=$('toasts'); if(!c) return;
  const d=document.createElement('div'); d.className='toast'; d.style.color=color||'#ffe9a8'; d.textContent=msg;
  c.appendChild(d);
  while(c.children.length>5) c.removeChild(c.firstChild);
  setTimeout(()=>{ d.style.opacity='0'; setTimeout(()=>d.remove(),300); },3600);
}

/* ---------- HUD ---------- */
function refreshHUD(){
  const s=G().state, P=G().player, der=G().derived; if(!s||!P||!der) return;
  $('realmPill').textContent=G().realmName(s);
  $('hpFill').style.width=(P.hp*100).toFixed(1)+'%';
  $('mpFill').style.width=(P.mp*100).toFixed(1)+'%';
  const need=G().cultNeed(s);
  const pct=need>=999999?100:(s.cult/need*100);
  $('expFill').style.width=clamp(pct,0,100)+'%';
  $('rageFill').style.width=(P.rage*100).toFixed(0)+'%';
  $('rageWrap').style.opacity = P.rage>0.01?1:0.3;
  $('cultNeed').textContent = s.realm>=10 ? `${s.cult} (max)` : `${s.cult} / ${need} (Tiểu Cảnh ${s.sub+1}/${D().REALMS[s.realm].subNames.length})`;
  const z=zoneAt(P.x,P.y);
  $('zoneName').textContent = (z.key==='thanh_truc') ? 'Hồi I · Vạn Trúc Thôn' : z.name;
  $('coords').textContent = `${Math.round(P.x)},${Math.round(P.y)}`;
  $('btnAutoTop').textContent = s.auto?'AUTO: BẬT':'AUTO';
  $('btnAutoTop').classList.toggle('on',!!s.auto);
  $('autoMoveWrap').style.display='';
}
function zoneAt(x,y){ return D().ZONES.find(z=>x>=z.x&&x<z.x+z.w&&y>=z.y&&y<z.y+z.h)||D().ZONES[1]; }
function clamp(v,a,b){return v<a?a:v>b?b:v;}
function barVal(cur,max){ return `${cur} / ${max}`; }
function pctBar(cur,max,color){
  const p=clamp((cur/max)*100,0,100);
  return `<div class="bar" style="height:9px"><div style="width:${p}%;background:${color}"></div></div>`;
}

/* ---------- Bảng nhân vật ---------- */
function renderChar(){
  const s=G().state; if(!s) return;
  const r=D().REALMS[s.realm];
  const ageTxt = s.realm<3?'16–200': s.realm<5?'200–500': s.realm<7?'500–1000': s.realm<9?'1000–3000':'3000+';
  const st=parseInt(($('charStat')||{}).dataset?.st||0,10);
  const gradeTier=s.stones>=100000?'Tầng 4 (Tinh Hoa)':s.stones>=10000?'Tầng 3 (Tinh Anh)':s.stones>=1000?'Tầng 2 (Thượng Phẩm)':'Tầng 1 (Phàm)';
  const rows=[
    ['Người tu', s.name+' · '+s.gender, '#ffe9a8'],
    ['Cảnh giới', `${G().realmName(s)}`, '#ffd75e'],
    ['Tu vi', `${s.cult} / ${G().cultNeed(s)}`, '#7ec8ff'],
    ['Tuổi', `${s.age} (cảnh giới sống ${ageTxt})`, '#b8c4d8'],
    ['Linh căn', `${ROOT_NAMES[s.rootKey]} · ${s.rootEl} · tu luyện ×${s.rootSpeed}`, '#7ee08a'],
    ['Đạo lộ', `${D().PATHS[s.path].name}`, D().PATHS[s.path].color],
    ['Kim Đan', s.coreGrade? s.coreGrade : (s.realm>=3?'—':'chưa kết đan'), '#ffd75e'],
    ['Kính mạch', `${Math.round(s.kinhMach)}%`+(s.kinhMach<60?' ⚠ (sức sống kém → đột phá khó)':''), s.kinhMach<60?'#ff8a7a':'#7ee08a'],
    ['Đạo Tâm', `${Math.round(s.daoTam)}`+(s.daoTam>=90?' 💎 (Tu đạo)':''), '#bfe9ff'],
    ['Tâm Ma', `${Math.round(s.innerDemon)}%`+(s.innerDemon>=80?' ⚠ nguy hiểm!':''), s.innerDemon>=80?'#c792ff':'#b8c4d8'],
    ['Nghiệp', `${s.karma}`, '#ff9a7a'],
    ['Linh thạch', `${s.stones} (${gradeTier})`, '#ffd75e'],
    ['Thực chiến', `Giết ${s.kills} · Yêu thú Trúc Hải ${s.killsTruc}`, '#b8c4d8'],
    ['Linh thú', `${s.beasts.length} / 10`, '#7ee08a'],
  ];
  let html=rows.map(([k,v,c])=>`<div class="stat-row"><span class="stat-k">${k}</span><span class="stat-v" style="color:${c}">${v}</span></div>`).join('');
  html+=`<div class="stat-row"><span class="stat-k">Tiến độ đột phá</span><span class="stat-v">${pctBar(s.cult,Math.max(1,G().cultNeed(s)),'#7ec8ff')}</span></div>`;
  $('charStat').innerHTML=html;
}
function renderSkills(){
  const s=G().state; if(!s) return;
  const maxPassive = s.realm>=3?3 : s.realm>=2?2 : 1;
  const skillRow=(d,extraCls='')=>{
    const unlocked=G().skillUnlocked(d.id);
    const lv=s.skillLv[d.id]||1;
    const equipped=s.activeSkills.includes(d.id);
    const pass=s.passiveSkills.includes(d.id);
    return `<div class="card skill ${extraCls} ${equipped||pass?'eq':''} ${unlocked?'':'locked'}" data-skill="${d.id}">
      <div class="skill-name" style="color:${unlocked?d.color:'#78839b'}">${d.name} <span style="color:#8d98ad">Lv${lv}</span> ${equipped||pass?'<span style="color:#7ee08a">✓</span>':''}</div>
      <div class="skill-info">${unlocked?`${d.mult}×ATK · CD ${d.cd}s${d.cost?' · MP '+d.cost:''} · ${d.desc}`:`🔒 ${D().REALMS[d.realm].name} (đạt để học)`}</div>
    </div>`;
  };
  const act=s.activeSkills.map(id=>skillRow(G().skillDef(id),'small')).join('') || '<div class="empty">Chưa giao — bấm kỹ năng C để giao (tối đa 3)</div>';
  const actives=D().SKILLS.filter(d=>d.type==='C').map(skillRow).join('');
  const passives=D().SKILLS.filter(d=>d.type==='B').map(skillRow).join('');
  const ult=D().SKILLS.find(d=>d.type==='T'&&d.path===s.path);
  const ultHtml = ult? `<div class="card skill small" style="border-color:${ult.color}"><div class="skill-name" style="color:${ult.color}">${ult.name}</div><div class="skill-info">Chiêu cuối: nạp đầy Nộ (100%) rồi bấm Ⓡ hoặc nút Ultimate. ${G().skillUnlocked(ult.id)?'':'(Mở ở '+D().REALMS[ult.realm].name+')'}</div></div>`:'';
  $('skillsBox').innerHTML=`
    <div class="card"><h2>Kỹ năng đang giao (tối đa 3 · phím 1/2/3)</h2>${act}</div>
    <div class="card"><h2>Kỹ năng chủ động (C) — gỡ/bấm để giao</h2>${actives}</div>
    <div class="card"><h2>Kỹ năng bị động (B) — tối đa ${maxPassive}</h2>${passives}</div>
    <div class="card"><h2>Chiêu cuối & Hóa Pháp Tướng (R / nút ⓡ)</h2>${ultHtml}<div class="skill-info" style="margin-top:6px">Pháp Tướng: ở Kim Đan trở lên, nạp đầy Nộ để hóa dạng 10s (+60% ATK).</div></div>`;
  $('skillsBox').querySelectorAll('[data-skill]').forEach(el=>{
    el.addEventListener('click',()=>{
      const id=el.dataset.skill, d=G().skillDef(id);
      if(!G().skillUnlocked(id)){ toast(`Chưa mở: cần ${D().REALMS[d.realm].name}`,'#ff8a7a'); return; }
      if(d.type==='C'){
        const i=s.activeSkills.indexOf(id);
        if(i>=0){ s.activeSkills.splice(i,1); toast('Đã gỡ: '+d.name,'#bfe9ff'); }
        else if(s.activeSkills.length<3){ s.activeSkills.push(id); if(!s.skillLv[id])s.skillLv[id]=1; toast('Đã giao: '+d.name,'#7ee08a'); }
        else toast('Đã đủ 3 kỹ năng — gỡ cái khác trước','#ff8a7a');
      } else if(d.type==='B'){
        const i=s.passiveSkills.includes(id);
        if(i){ s.passiveSkills.splice(s.passiveSkills.indexOf(id),1); toast('Đã gỡ bị động: '+d.name,'#bfe9ff'); }
        else if(s.passiveSkills.length<maxPassive){ s.passiveSkills.push(id); toast('Học bị động: '+d.name,'#7ee08a'); }
        else toast(`Chỉ học ${maxPassive} bị động ở cảnh giới này`,'#ff8a7a');
      }
      G().recalc(); renderAll(); refreshSkillButtons(); Sfx.unlock();
    });
  });
}
function renderGongfa(){
  const s=G().state; if(!s) return;
  const list=D().GONGFA.map(g=>{
    const owned=s.gongfaOwned.includes(g.key), active=s.gongfa===g.key;
    const b=g.bonus; const bt=[];
    if(b.atk)bt.push('ATK +'+Math.round(b.atk*100)+'%'); if(b.def)bt.push('Giáp +'+Math.round(b.def*100)+'%');
    if(b.hp)bt.push('HP +'+Math.round(b.hp*100)+'%'); if(b.mp)bt.push('MP +'+Math.round(b.mp*100)+'%');
    if(b.crit)bt.push('Bạo +'+Math.round(b.crit*100)+'%'); if(b.heal)bt.push('Hồi máu +'+Math.round(b.heal*100)+'%');
    if(b.pierce)bt.push('Xuyên +'+Math.round(b.pierce*100)+'%'); if(b.range)bt.push('Tầm +'+Math.round(b.range*100)+'%');
    return `<div class="card gongfa ${active?'eq':''}" data-gf="${g.key}" style="${owned?'':'opacity:.55'}">
      <div class="gongfa-name" style="color:${active?'#ffd75e':'#bfe9ff'}">${g.name} <span class="tag">${active?'✅ ĐANG DÙNG':owned?'owned':'chưa có'}</span></div>
      <div class="gongfa-desc">Nguồn: ${g.source}${active?' · đang vận chuyển':''}</div>
      <div style="margin-top:4px">${bt.join(' · ')}</div></div>`;
  }).join('');
  $('gongfaBox').innerHTML=`<div class="card"><h2>Công pháp đã sở hữu — bấm để vận chuyển</h2>${list}</div>`;
  $('gongfaBox').querySelectorAll('[data-gf]').forEach(el=>el.addEventListener('click',()=>{
    const key=el.dataset.gf;
    if(!s.gongfaOwned.includes(key)){ toast('Chưa sở hữu công pháp này','#ff8a7a'); return; }
    s.gongfa=key; G().recalc(); toast('Đã vận chuyển: '+D().GONGFA.find(g=>g.key===key).name,'#ffd75e'); Sfx.unlock(); renderAll();
  }));
}
function renderBeasts(){
  const s=G().state; if(!s) return;
  let html='<div class="card"><h2>Linh thú (bấm để xuất trận · bấm lại để thu) — ★ F để thu phục khi yếu <25%</h2><div class="bag-grid" style="grid-template-columns:repeat(auto-fill,minmax(112px,1fr))">';
  for(let i=0;i<10;i++){
    const b=s.beasts[i];
    if(!b){ html+=`<div class="bag-item empty-slot"><div style="color:#4a5468">—</div></div>`; continue; }
    const bd=D().BEASTS.find(x=>x.key===b.key);
    const on=s.beastActive===b.key;
    html+=`<div class="bag-item beast ${on?'eq':''}" data-beast="${b.key}" style="border-color:${bd.color}">
      <div class="item-ico" style="background:${bd.color}22;color:${bd.color};font-size:17px">🐾</div>
      <div class="item-name" style="color:${bd.color}">${bd.name}</div>
      <div class="item-count">Lv${b.lv} · ★${b.star}${on?' · ĐANG RA':''}</div></div>`;
  }
  html+='</div></div>';
  $('beastBox').innerHTML=html;
  $('beastBox').querySelectorAll('[data-beast]').forEach(el=>el.addEventListener('click',()=>{
    const key=el.dataset.beast;
    s.beastActive = s.beastActive===key? null : key;
    G().recalc(); toast(s.beastActive?('Xuất trận: '+D().BEASTS.find(x=>x.key===key).name):'Đã thu linh thú về','#7ee08a'); Sfx.unlock(); renderAll();
  }));
}
function itemHtml(key,count){
  const it=D().ITEMS[key];
  const st=(key==='linh_thao'||key==='bang_nguyen'||key==='thanh_tam')?1:key==='kiem_poi'?3:key==='hon_pha'?4:2;
  const img=A().itemIcon(key);
  return `<div class="bag-item" data-item="${key}" style="border-color:${it.color}">
    <div class="item-ico" style="${img};color:${it.color};font-size:17px">${img?'':'✦'}</div>
    <div class="item-name" style="color:${it.color}">${it.name}</div><div class="item-count">×${count}</div></div>`;
}
function renderBag(){
  const s=G().state; if(!s) return;
  const eq=s.gearEquipped, bag=s.gearBag;
  let eqHtml=GEAR_SLOTS.map(slot=>{
    const it=eq[slot];
    return `<div class="stat-row gear-row" ${it?`data-geareq="${slot}"`:''} style="${it?'cursor:pointer':''}">
      <span class="stat-k">${slot}</span>
      <span class="stat-v" style="color:${it?gradeColor(it.grade):'#4a5468'}">${it?it.name:'—'} ${it?`<small>(A${it.atk}/G${it.def})</small>`:''}</span></div>`;
  }).join('');
  let bagHtml=bag.map((it,i)=>{
    return `<div class="bag-item" data-bagi="${i}" style="border-color:${gradeColor(it.grade)}">
      <div class="item-ico" style="color:${gradeColor(it.grade)};font-size:13px">⚔</div>
      <div class="item-name" style="color:${gradeColor(it.grade)}">${it.name}</div><div class="item-count">${it.slot}</div></div>`;
  }).join('')||'<div class="empty">Không có trang bị dự trữ — đánh yêu thú rớt đồ.</div>';
  const pills=['hoi_nguyen','tu_khi','pha_canh','thanh_tam','linh_thao','bang_nguyen','yeu_dan','ma_hach','kiem_poi','hon_pha','phuc_mach','bo_nguyen','thien_tho'];
  let pillHtml=pills.filter(k=>(s.items[k]||0)>0).map(k=>itemHtml(k,s.items[k])).join('')||'<div class="empty">Không có vật phẩm.</div>';
  const tier=s.stones>=100000?'Tầng 4':s.stones>=10000?'Tầng 3':s.stones>=1000?'Tầng 2':'Tầng 1';
  $('bagBox').innerHTML=`
    <div class="card"><h2>Vật phẩm — Linh thạch ${s.stones} (${tier} /4)</h2><div class="bag-grid">${pillHtml}</div></div>
    <div class="card"><h2>Trang bị đang mặc — bấm để tháo</h2>${eqHtml}</div>
    <div class="card"><h2>Trang bị dự trữ — bấm để so/swap</h2><div class="bag-grid">${bagHtml}</div></div>`;
  $('bagBox').querySelectorAll('[data-item]').forEach(el=>el.addEventListener('click',()=>openItemPopup({kind:'pill',key:el.dataset.item})));
  $('bagBox').querySelectorAll('[data-bagi]').forEach(el=>el.addEventListener('click',()=>openItemPopup({kind:'bag',idx:+el.dataset.bagi})));
  $('bagBox').querySelectorAll('[data-geareq]').forEach(el=>el.addEventListener('click',()=>openItemPopup({kind:'eq',slot:el.dataset.geareq})));
}
function gradeColor(g){ return g==='Tiên Phẩm'?'#c792ff':g==='Thiên Phẩm'?'#ff8fa3':g==='Địa Phẩm'?'#5eead4':g==='Huyền Phẩm'?'#ffd75e':g==='Linh Phẩm'?'#bfe9ff':'#9aa4b8'; }
const GEAR_SLOTS=['Vũ Khí','Đạo Bào','Phi Hài','Giới Chỉ','Ngọc Bội','Bản Mệnh'];
function openItemPopup(ref){
  const s=G().state; const pop=$('itemPopup');
  let it,title,body='',actions='';
  if(ref.kind==='pill'){
    const key=ref.key; it=D().ITEMS[key];
    const desc=key==='hoi_nguyen'?'Hồi 60% sinh lực':key==='tu_khi'?'Luyện hóa: +35% tu vi':key==='thanh_tam'?'Tâm Ma −25':key==='pha_canh'?'Cần mang trước khi đột phá (+20%)':key==='phuc_mach'?'Kính mạch +25 (tối đa 100)':key==='bo_nguyen'?'Hồi phục hoàn toàn':key==='thien_tho'?'Trẻ lại 15 năm':key==='linh_thao'?'Tài liệu luyện đan / luyện Yêu Đan':key==='bang_nguyen'?'Tử băng tinh thạch':key==='yeu_dan'?'Luyện hóa +tu vi khi đả tọa':key==='ma_hach'?'Bản mệnh Ma Tướng':key==='kiem_poi'?'Vật liệu tinh luyện Kiếm Phôi':'Tinh luyện trang bị';
    title=it.name; body=`×${s.items[key]||0} — ${desc}`;
    actions=`<button class="action-btn" data-act="use" data-key="${key}">Sử dụng</button>`;
  } else {
    const it2 = ref.kind==='eq'? s.gearEquipped[ref.slot] : s.gearBag[ref.idx];
    if(!it2){ pop.classList.add('hidden'); return; }
    it=it2; title=it2.name;
    body=`${it2.slot} · ${it2.grade}<br>⚔ +${it2.atk} · 🛡 +${it2.def} · ❤ +${it2.hp} · 💧 +${it2.mp}${it2.crit?' · Bạo +'+Math.round(it2.crit*100)+'%':''} · score ${Math.round(it2.score)}`;
    if(ref.kind==='bag'){
      const cur=s.gearEquipped[it2.slot];
      actions=`<button class="action-btn" data-act="equip" data-idx="${ref.idx}">Mặc${cur?' (đổi đồ đang mặc vào túi)':''}</button>`;
    } else actions=`<button class="action-btn" data-act="unequip" data-slot="${ref.slot}">Tháo ra</button>`;
  }
  pop.innerHTML=`<div class="title" style="color:${it.color||gradeColor(it.grade)}">${title}</div>
    <div class="skill-info" style="margin:8px 0">${body}</div>${actions}
    <button class="action-btn ghost" data-act="close">Đóng</button>`;
  pop.classList.remove('hidden');
  pop.querySelectorAll('[data-act]').forEach(b=>b.addEventListener('click',()=>{
    const act=b.dataset.act;
    if(act==='use'){ G().usePill(b.dataset.key); pop.classList.add('hidden'); }
    if(act==='equip'){ const idx=+b.dataset.idx; const item=s.gearBag[idx]; const cur=s.gearEquipped[item.slot];
      s.gearEquipped[item.slot]=item; s.gearBag.splice(idx,1); if(cur) s.gearBag.push(cur);
      G().recalc(); toast('Mặc: '+item.name,'#ffd75e'); pop.classList.add('hidden'); renderAll(); }
    if(act==='unequip'){ const slot=b.dataset.slot; const item=s.gearEquipped[slot];
      if(item){ s.gearBag.push(item); delete s.gearEquipped[slot]; G().recalc(); toast('Tháo: '+item.name,'#bfe9ff'); }
      pop.classList.add('hidden'); renderAll(); }
    if(act==='close') pop.classList.add('hidden');
  }));
}
function renderShop(){
  const s=G().state; if(!s) return;
  const ITEMS=[
    ['hoa_nguyen','Hồi Nguyên Đan','Hồi 60% HP',500],
    ['tu_khi','Tụ Khí Đan','+35% tu vi ngay',1200],
    ['pha_canh','Phá Cảnh Đan','+20% đột phá',1800],
    ['thanh_tam','Thanh Tâm Thảo','Tâm Ma −25',900],
    ['phuc_mach','Phục Mạch Đan','Kính mạch +25',6000],
    ['bo_nguyen','Bổ Nguyên Đan','Hồi phục hoàn toàn',20000],
    ['thien_tho','Thiên Thọ Đan','Trẻ lại 15 năm',10000],
    ['linh_thao','Linh Thảo',`Tài liệu luyện (${s.items.linh_thao||0} trong túi)`,60],
    ['bang_nguyen','Tử Băng Tinh Thạch',`Chế tạo băng phái (${s.items.bang_nguyen||0})`,350],
    ['hon_pha','Hồn Phá',`Tinh luyện trang bị (${s.items.hon_pha||0})`,12000],
  ];
  let gfHtml=D().GONGFA.map(g=>{
    if(s.gongfaOwned.includes(g.key)) return `<div class="card gongfa eq"><div class="gongfa-name" style="color:#7ee08a">✅ ${g.name} — đã sở hữu</div><div class="gongfa-desc">${g.source}</div></div>`;
    return `<div class="card gongfa" data-buygf="${g.key}"><div class="gongfa-name">${g.name} <span class="tag">2000 LT</span></div><div class="gongfa-desc">Nguồn: ${g.source} — bấm mua</div></div>`;
  }).join('');
  $('shopBox').innerHTML=`
    <div class="card"><h2>Cửa hàng Kim Bất Hoán — Linh thạch ${s.stones}</h2>
      ${ITEMS.map(([k,n,d,p])=>`<div class="card" data-buy="${k}" data-price="${p}" style="margin:8px 0;cursor:pointer">
        <div class="item-name" style="color:#ffe9a8">${n} — ${p} LT</div><div class="skill-info">${d} ${k==='linh_thao'||k==='bang_nguyen'?'(đang có: '+(s.items[k]||0)+')':''}</div></div>`).join('')}
    </div>
    <div class="card"><h2>Công pháp đặc thù — 2000 LT (một lần / cảnh giới)</h2>${gfHtml}</div>`;
  $('shopBox').querySelectorAll('[data-buy]').forEach(el=>el.addEventListener('click',()=>{
    const key=el.dataset.buy, price=+el.dataset.price;
    if(s.stones<price){ toast('Không đủ linh thạch','#ff8a7a'); return; }
    s.stones-=price; s.items[key]=(s.items[key]||0)+1;
    toast('Đã mua: '+D().ITEMS[key].name+' ('+(s.items[key])+')','#7ee08a'); Sfx.ui(); renderAll();
  }));
  $('shopBox').querySelectorAll('[data-buygf]').forEach(el=>el.addEventListener('click',()=>{
    const key=el.dataset.buygf;
    if(s.gongfaOwned.includes(key)) return;
    if(s.stones<2000){ toast('Cần 2000 linh thạch','#ff8a7a'); return; }
    s.stones-=2000; s.gongfaOwned.push(key);
    toast('Đã mua công pháp: '+D().GONGFA.find(g=>g.key===key).name,'#ffd75e'); Sfx.ui(); renderAll();
  }));
}
function questObjText(q){
  const n=q.need||{}, s=G().state;
  if(n.item) return `Cần ${n.n} ${D().ITEMS[n.item].name} (đang có ${s.items[n.item]||0})`;
  if(n.kill) return `Diệt ${n.kill} yêu thú Trúc Hải (đã ${s.killsTruc}/${n.kill})`;
  if(n.realm!==undefined) return `Cần ${D().REALMS[n.realm].name} (hiện: ${G().realmName(s)})`;
  if(n.boss) return `Đánh bại boss: ${D().QUESTS.find(x=>x.need&&x.need.boss===n.boss)?'':''}${n.boss.replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase())}`;
  return '';
}
function renderQuest(){
  const s=G().state; if(!s) return;
  const done=D().QUESTS.filter(q=>s.questDone[q.id]).map(q=>`<div class="quest done"><b>✅ ${q.title}</b><br><span>${q.desc}</span></div>`).join('');
  const cur=D().QUESTS[s.questIdx];
  let html=done;
  if(cur){
    const r=cur.reward||{};
    html+=`<div class="quest current"><b>📌 ${cur.title}</b> <small>[${cur.chapter}]</small><br><span>${cur.desc}</span>
      <br><b style="color:#bfe9ff">${questObjText(cur)||'Xem cốt truyện / tự do khám phá'}</b><br><small>Thưởng: ${r.text||''}</small>
      <br><button class="action-btn ghost" id="qStoryBtn">📖 Đọc truyện</button></div>`;
    const nxt=D().QUESTS[s.questIdx+1];
    if(nxt) html+=`<div class="quest"><b style="color:#4a5468">Tiếp: ${nxt.title}</b><br><span style="color:#4a5468">${nxt.desc}</span></div>`;
  } else html+=`<div class="quest current"><b>🏆 Đã hoàn thành toàn bộ Hồi V — Bổ Thiên!</b><br><span>Bạn có thể tiếp tục khám phá, luyện đến Hóa Thần viên mãn hoặc chuyển sinh.</span></div>`;
  $('questList').innerHTML=html;
  const b=$('qStoryBtn');
  if(b) b.addEventListener('click',()=>{
    const q=cur;
    if(D().STORY.chapters[q.id]) dialog('📖 '+q.chapter, D().STORY.chapters[q.id]);
    else dialog('📖 '+q.chapter, `${q.title}\n\n${q.desc}\n\n${D().STORY.chapters[q.id]||''}`);
  });
}
function updateQuestHUD(){
  const s=G().state; if(!s) return;
  const q=D().QUESTS[s.questIdx];
  const el=$('questLine');
  if(el) el.innerHTML = q? `📌 <b>${q.title}</b> — <span>${questObjText(q)||q.desc}</span>` : '🏆 Toàn bộ cốt truyện đã hoàn thành!';
}
function renderAll(){ renderChar(); renderSkills(); renderGongfa(); renderBeasts(); renderBag(); renderQuest(); renderShop(); refreshHUD(); updateQuestHUD(); }

/* ---------- Skill buttons ---------- */
function refreshSkillButtons(){
  const s=G().state, P=G().player; if(!s||!P) return;
  for(let i=0;i<3;i++){
    const b=$('btnSkill'+i); if(!b) continue;
    const id=s.activeSkills[i];
    b.classList.toggle('locked',!id);
    const cd=id?(s.skillCd[id]||0):0;
    const d=id?G().skillDef(id):null;
    b.querySelector('.cd').style.height = d&&d.cd? clamp(cd/d.cd*100,0,100)+'%':'0%';
    b.querySelector('.key').textContent = id? d.name.split(' ')[0] : '—';
    b.querySelector('.key').style.fontSize = (id&&d.name.length>7)?'9px':'12px';
  }
  const ult=$('btnUlt');
  if(ult){
    ult.classList.toggle('full',P.rage>=0.999);
    ult.style.borderColor = P.rage>=0.999? '#ff5a3c':'';
    const t=D().SKILLS.find(x=>x.type==='T'&&x.path===s.path);
    const ultReady = t&&G().skillUnlocked(t.id)&&P.rage>=0.999;
    ult.style.borderColor = ultReady? '#ff5a3c':'';
  }
}

/* ---------- Hội thoại ---------- */
function dialog(who,text){
  $('dlgWho').textContent=who;
  $('dlgText').textContent=text;
  $('dialogBox').classList.remove('hidden');
  Sfx.ui();
}
function closeDialog(){ $('dialogBox').classList.add('hidden'); }

/* ---------- Đột phá ---------- */
function openBreak(){
  const s=G().state; if(!s) return;
  if(G().cultNeed(s)>=999999){ toast('Đã Hóa Thần viên mãn — viên mãn viên mãn!','#ffd75e'); return; }
  if(s.cult<G().cultNeed(s)){ toast('Tu vi chưa đầy — hãy đả tọa để tích lũy','#ff8a7a'); return; }
  const info=G().breakthroughRate(false);
  const havePha=(s.items.pha_canh||0)>0;
  const pillOn=!(window._brPill===false)&&havePha;
  $('brRate').textContent=Math.round(info.rate*100)+'%';
  $('brNeed').textContent='Tu vi: '+s.cult+' / '+G().cultNeed(s)+(info.isMajor?' · ĐỘ KIẾP! · Kính mạch '+Math.round(s.kinhMach)+'%':' · tiểu cảnh +1');
  $('breakModal').classList.add('show');
  window._brPill=havePha;
}
function closeBreak(){ $('breakModal').classList.remove('show'); }

/* ---------- Kết cục ---------- */
function showEnding(key){
  const s=G().state; const e=D().STORY.endings[key];
  if(!e) return;
  let extra='';
  if(key==='bo_thien'){
    extra=`\n\n— Hồi ký ${s.name} —\nCảnh giới: ${G().realmName(s)} · ${s.age} tuổi · ${s.stones} linh thạch\nGiết ${s.kills} yêu thú · Linh thú ${s.beasts.length}/10 · Đạo Tâm ${Math.round(s.daoTam)} · Kính mạch ${Math.round(s.kinhMach)}%`;
  }
  $('endTitle').textContent=e.title;
  $('endText').textContent=(key==='bo_thien'? D().STORY.chapters.q12 : '')+extra+(key!=='bo_thien'?'\n\n'+e.text:'');
  $('endingOverlay').classList.remove('hidden');
  Sfx.level();
  G().saveGame();
}
function reloadToTitle(){ location.reload(); }

/* ---------- Màn hình tiêu đề / tạo nhân vật ---------- */
function openCreate(){
  $('createModal').classList.add('show');
  const inp=$('inName'); if(inp&&!inp.value) inp.value=randName();
  renderCreateChoices();
}
function renderCreateChoices(){
  const path=$('pathChoice').querySelector('.sel')?.dataset.path||'kiem';
  $('pathChoice').querySelectorAll('.card').forEach(c=>c.classList.toggle('sel',c.dataset.path===path));
  const root=$('rootChoice').querySelector('.sel')?.dataset.root||'thien';
  $('rootChoice').querySelectorAll('.card').forEach(c=>c.classList.toggle('sel',c.dataset.root===root));
}
function doCreate(){
  const name=($('inName').value||'').trim()||randName();
  const gender=$('genderChoice').querySelector('.sel')?.dataset.gender||'nam';
  const path=$('pathChoice').querySelector('.sel')?.dataset.path||'kiem';
  const rootKey=$('rootChoice').querySelector('.sel')?.dataset.root||'thien';
  const root=D().ROOTS.find(r=>r.key===rootKey)||D().ROOTS[0];
  const s=G().makeState(name,gender,path,root);
  G().clearSave();
  $('createModal').classList.remove('show');
  $('titleScreen').classList.add('hidden');
  G().startGame(s);
  toast(`Chào ${name} — ${root.name} (${root.el}) · ${D().PATHS[path].name}`,'#ffd75e');
}
function continueGame(){
  const s=G().loadSave();
  if(!s){ toast('Chưa có tiến trình — hãy Bắt đầu mới','#ff8a7a'); return; }
  $('titleScreen').classList.add('hidden');
  G().startGame(s);
  toast('Tiếp tục hành trình: '+s.name+' · '+G().realmName(s),'#7ee08a');
}

/* ---------- Bảng ---------- */
function togglePanel(){ const p=$('panel'); p.classList.contains('hidden')?openPanel():closeAll(); }
function openPanel(tab){
  $('panel').classList.remove('hidden');
  renderAll();
  const t=tab||'char';
  document.querySelectorAll('#panelTabs .tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===t));
  $('charBox').style.display=t==='char'?'':'none';
  $('skillsBox').style.display=t==='skills'?'':'none';
  $('gongfaBox').style.display=t==='gongfa'?'':'none';
  $('beastBox').style.display=t==='beast'?'':'none';
  $('bagBox').style.display=t==='bag'?'':'none';
  $('questBox').style.display=t==='quest'?'':'none';
  $('shopBox').style.display=t==='shop'?'':'none';
}
function closeAll(){
  $('panel').classList.add('hidden');
  $('itemPopup').classList.add('hidden');
  closeDialog();
}

function init(){
  window._soundOn=true;
  Sfx.setEnabled(true);
  Sfx.unlock();
  $('btnNewGame').addEventListener('click',()=>{ openCreate(); Sfx.ui(); });
  $('btnContinue').addEventListener('click',()=>{ continueGame(); Sfx.ui(); });
  $('btnContinue').classList.toggle('hidden',!G().hasSave());
  $('btnBackFromCreate').addEventListener('click',()=>{ $('createModal').classList.remove('show'); Sfx.ui(); });
  $('btnCreate').addEventListener('click',()=>{ doCreate(); Sfx.ui(); });
  $('btnRandomName').addEventListener('click',()=>{ $('inName').value=randName(); Sfx.ui(); });
  for(const kind of ['gender','path','root']){
    const box=$(kind+'Choice'); if(!box) continue;
    box.querySelectorAll('.card').forEach(c=>c.addEventListener('click',()=>{
      box.querySelectorAll('.card').forEach(x=>x.classList.remove('sel')); c.classList.add('sel'); Sfx.ui();
    }));
  }
  document.querySelectorAll('#panelTabs .tab').forEach(b=>b.addEventListener('click',()=>openPanel(b.dataset.tab)));
  $('panelClose').addEventListener('click',closeAll);
  $('btnClosePanel').addEventListener('click',closeAll);
  $('dlgContinue').addEventListener('click',closeDialog);
  $('btnBrGo').addEventListener('click',()=>{ G().startBreakthrough(false); Sfx.ui(); });
  $('btnBrPill').addEventListener('click',()=>{ G().startBreakthrough(true); Sfx.ui(); });
  $('brCancel').addEventListener('click',closeBreak);
  $('btnAgain').addEventListener('click',reloadToTitle);
  $('btnBackTitle').addEventListener('click',reloadToTitle);
  $('btnSetAuto').addEventListener('click',()=>{ const s=G().state; if(!s)return; s.auto=!s.auto; toast(s.auto?'Auto Farm: BẬT — tự đánh, tự chiêu':'Tắt Auto'); Sfx.ui(); refreshHUD(); });
  $('btnSetAutoMove').addEventListener('click',()=>{ const s=G().state; if(!s)return; s.autoMove=!s.autoMove; toast('Tự di chuyển theo nhiệm vụ: '+(s.autoMove?'BẬT':'TẮT')); Sfx.ui(); });
  $('btnSetSound').addEventListener('click',()=>{ window._soundOn=!window._soundOn; Sfx.setEnabled(window._soundOn); if(window._soundOn){Sfx.unlock();Sfx.startMusic();} toast(window._soundOn?'🔊 Âm thanh bật':'🔇 Âm thanh tắt'); Sfx.ui(); });
  $('btnSetClear').addEventListener('click',()=>{ if(!confirm('XÓA toàn bộ tiến trình? Không thể hoàn tác.')) return; G().clearSave(); toast('Đã xóa tiến trình','#ff8a7a'); setTimeout(()=>location.reload(),600); });
  $('charBtns').querySelectorAll('.action-btn').forEach(b=>b.addEventListener('click',()=>{ toast('Bấm nút tương ứng trên HUD (bản di động) hoặc phím: J đánh, K né, 1/2/3 chiêu, R nộ, Q đan, E tu, F thu, Shift bay','#bfe9ff'); }));
  renderCreateChoices();
  renderAll();
  refreshSkillButtons();
  toast('Thiên Khuyết Đạo Lộ — Asset Edition: dùng sprite pixel-art thật','#ffd75e');
}
window.UI = {
  init, toast, dialog, renderAll, renderChar, renderSkills, renderBag, renderQuest, renderShop, renderBeasts, renderGongfa,
  refreshHUD, refreshSkillButtons, updateQuestHUD,
  openPanel, togglePanel, closeAll, closeDialog, openBreak, closeBreak, showEnding,
};
})();
