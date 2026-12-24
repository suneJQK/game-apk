/* ===== UI v2 — title, tạo nhân vật, bảng (7 tab), hội thoại, đột phá, kết cục
   Khớp đúng ID/class trong index.html (dialogBox, breakModal, endingOverlay,
   tabs + tabPage, pathPick, genderNam/Nu, btnRoot/btnStart...). ===== */
(() => {
'use strict';
const $=id=>document.getElementById(id);
const D=()=>window.GAME_DATA;
const G=()=>window.Game;
let selRoot=null, selPath='kiem';
const VIET_NAMES=['Trương Vô Kiệt','Lâm Thanh Vũ','Tạ Lưu Vân','Bạch Tiểu Thanh','Mạnh Vô Song','Cố Trường Phong','Từ Vãn Hà','Hạ Ngưng Sương','Diệp Gia Hành','Thẩm Trúc Tuyết'];
const randName=()=>VIET_NAMES[Math.floor(Math.random()*VIET_NAMES.length)];
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

/* ---------- Toast ---------- */
function toast(msg,color){
  const c=$('toasts'); if(!c) return;
  const d=document.createElement('div'); d.className='toast'; d.style.color=color||'#ffe9a8'; d.textContent=msg;
  c.appendChild(d);
  while(c.children.length>5) c.removeChild(c.firstChild);
  setTimeout(()=>{ d.style.opacity='0'; setTimeout(()=>d.remove(),300); },3600);
}
function zoneAt(x,y){ return D().ZONES.find(z=>x>=z.x&&x<z.x+z.w&&y>=z.y&&y<z.y+z.h)||D().ZONES[1]; }

/* ---------- HUD ---------- */
function refreshHUD(){
  const s=G().state, P=G().player, der=G().derived; if(!s||!P||!der) return;
  $('pName').textContent=s.name;
  $('pRealm').textContent=G().realmName(s)+' · '+zoneAt(P.x,P.y).name;
  $('hpFill').style.width=clamp(P.hp*100,0,100).toFixed(1)+'%';
  $('hpText').textContent='HP '+Math.round(P.hp*100)+'%';
  $('mpFill').style.width=clamp(P.mp*100,0,100).toFixed(1)+'%';
  $('mpText').textContent='MP '+Math.round(P.mp*100)+'%';
  const need=G().cultNeed(s);
  const full=need>=999999;
  $('expFill').style.width=full?'100%':clamp(s.cult/need*100,0,100).toFixed(1)+'%';
  $('expText').textContent=full?'Tu vi viên mãn':`Tu vi ${s.cult}/${need}`;
  $('rageFill').style.width=clamp(P.rage*100,0,100).toFixed(0)+'%';
  $('rageText').textContent='Nộ '+Math.round(P.rage*100)+'%';
  $('stonesText').textContent=s.stones;
  $('ageText').textContent=s.age;
  $('demonText').textContent=Math.round(s.innerDemon);
  $('daoTamText').textContent=Math.round(s.daoTam);
  $('avatarChar').textContent=(s.name||'?').charAt(0);
  $('avatarPath').textContent=(D().PATHS[s.path]||{}).name||'';
  $('btnPill').textContent='ĐAN×'+(s.items.hoi_nguyen||0);
  $('btnBreak').classList.toggle('hidden', full || s.cult<need);
}
function questObjText(q){
  const n=q.need||{}, s=G().state; if(!s) return '';
  if(n.item) return `Cần ${n.n} ${D().ITEMS[n.item].name} (đang có ${s.items[n.item]||0})`;
  if(n.kill) return `Diệt ${n.kill} yêu thú Trúc Hải (đang có ${s.killsTruc}/${n.kill})`;
  if(n.realm!==undefined) return `Cần ${D().REALMS[n.realm].name} (hiện: ${G().realmName(s)})`;
  if(n.boss) return `Hạ boss ${n.boss.replace(/_/g,' ')}`;
  return '';
}
function updateQuestHUD(){
  const s=G().state, P=G().player; if(!s||!P) return;
  const q=D().QUESTS[s.questIdx];
  if(!q){ $('questTitle').textContent='🏆 Hoàn thành toàn bộ tiên lộ!'; $('questDesc').textContent='Tiếp tục khám phá / chuyển sinh.'; $('questDist').textContent=''; return; }
  $('questTitle').textContent='📌 '+q.title;
  $('questDesc').textContent=questObjText(q)||q.desc;
  if(q.target){ $('questDist').textContent='▸ '+Math.round(Math.hypot(q.target.x-P.x,q.target.y-P.y)/10)+'m'; }
  else $('questDist').textContent='';
}

/* ---------- Nút chiêu ---------- */
function refreshSkillButtons(){
  const s=G().state, P=G().player; if(!s||!P) return;
  for(let i=0;i<3;i++){
    const b=$('btnSkill'+i); if(!b) continue;
    const id=s.activeSkills[i];
    if(!id){ b.textContent='—'; b.style.color=''; continue; }
    const d=G().skillDef(id); const cd=s.skillCd[id]||0;
    b.textContent = cd>0 ? d.name.split(' ')[0]+' '+cd.toFixed(1) : d.name.split(' ')[0];
    b.style.color = cd>0? '#78839b' : (d.color||'#ffe9a8');
  }
  const ult=$('btnUlt');
  if(ult){
    const t=D().SKILLS.find(x=>x.type==='T'&&x.path===s.path);
    const ready=P.rage>=0.999;
    ult.style.borderColor = ready? '#ff5a3c':'';
    ult.style.color = ready? '#ff5a3c':'';
    ult.title = ready ? (t&&G().skillUnlocked(t.id)? 'Ultimate '+t.name+' (R)' : 'Hóa Pháp Tướng (R)') : 'Cần Nộ 100%';
  }
}

/* ---------- Nhân vật ---------- */
function renderChar(){
  const s=G().state; if(!s) return;
  const need=G().cultNeed(s);
  const pct=need>=999999?100:Math.round(s.cult/need*100);
  const tier=s.stones>=100000?'Tầng 4':s.stones>=10000?'Tầng 3':s.stones>=1000?'Tầng 2':'Tầng 1';
  const ageTxt = s.realm<3?'16–200': s.realm<5?'200–500': s.realm<7?'500–1000': s.realm<9?'1000–3000':'3000+';
  const rows=[
    ['Cảnh giới', G().realmName(s), '#ffd75e'],
    ['Tu vi', need>=999999?'viên mãn':`${s.cult} / ${need} (${pct}%)`, '#7ec8ff'],
    ['Tuổi', `${s.age} (sống ${ageTxt})`, '#b8c4d8'],
    ['Linh căn', `${s.rootName} · ${s.rootEl} · ×${s.rootSpeed}`, '#7ee08a'],
    ['Đạo lộ', (D().PATHS[s.path]||{}).name, (D().PATHS[s.path]||{}).color],
    ['Kim Đan', s.coreGrade|| (s.realm>=3?'—':'chưa kết đan'), '#ffd75e'],
    ['Kính mạch', Math.round(s.kinhMach)+'%'+(s.kinhMach<60?' ⚠':''), s.kinhMach<60?'#ff8a7a':'#7ee08a'],
    ['Đạo Tâm', Math.round(s.daoTam)+(s.daoTam>=90?' 💎':''), '#bfe9ff'],
    ['Tâm Ma', Math.round(s.innerDemon)+'%'+(s.innerDemon>=80?' ⚠':''), s.innerDemon>=80?'#c792ff':'#b8c4d8'],
    ['Nghiệp', s.karma, '#ff9a7a'],
    ['Linh thạch', `${s.stones} (${tier}/4)`, '#ffd75e'],
    ['Thực chiến', `Giết ${s.kills} · Trúc Hải ${s.killsTruc}`, '#b8c4d8'],
    ['Linh thú', `${s.beasts.length}/10`, '#7ee08a'],
    ['Công pháp', (D().GONGFA.find(g=>g.key===s.gongfa)||{}).name||'—', '#bfe9ff'],
  ];
  const statHtml=rows.map(([k,v,c])=>`<div class="stat-row"><span class="stat-k">${k}</span><span class="stat-v" style="color:${c}">${v}</span></div>`).join('');
  $('tab-char').innerHTML=`
    <div class="card"><h4>⚙ Cài đặt</h4>
      <div class="row-btns">
        <button data-set="auto">Auto Farm: ${s.auto?'BẬT':'TẮT'}</button>
        <button data-set="automove">Tự đi nhiệm vụ: ${s.autoMove?'BẬT':'TẮT'}</button>
        <button data-set="sound" class="sec">Âm thanh: ${window._soundOn?'BẬT':'TẮT'}</button>
        <button data-set="clear" class="sec">🗑 Xóa tiến trình</button>
      </div></div>
    <div class="card" style="margin-top:10px"><h4>👤 ${s.name}</h4>${statHtml}</div>`;
  $('tab-char').querySelectorAll('[data-set]').forEach(b=>b.addEventListener('click',()=>{
    const k=b.dataset.set;
    if(k==='auto'){ s.auto=!s.auto; toast(s.auto?'Auto Farm: BẬT — tự đánh, tự chiêu, tự đan':'Tắt Auto'); }
    if(k==='automove'){ s.autoMove=!s.autoMove; toast('Tự đi theo nhiệm vụ: '+(s.autoMove?'BẬT':'TẮT')); }
    if(k==='sound'){ window._soundOn=!window._soundOn; Sfx.setEnabled(window._soundOn); if(window._soundOn){Sfx.unlock();Sfx.startMusic();} toast(window._soundOn?'🔊 Âm thanh bật':'🔇 Âm thanh tắt'); }
    if(k==='clear'){ if(confirm('XÓA toàn bộ tiến trình? Không thể hoàn tác.')){ G().clearSave(); toast('Đã xóa tiến trình','#ff8a7a'); setTimeout(()=>location.reload(),600); } }
    Sfx.ui(); renderAll();
  }));
}

/* ---------- Kỹ năng ---------- */
function renderSkills(){
  const s=G().state; if(!s) return;
  const maxPassive = s.realm>=3?3 : s.realm>=2?2 : 1;
  const row=(d)=>{
    const unlocked=G().skillUnlocked(d.id);
    const lv=s.skillLv[d.id]||1;
    const eq=s.activeSkills.includes(d.id)||s.passiveSkills.includes(d.id);
    return `<div class="q-item ${eq?'q-cur':''} ${unlocked?'':'q-done'}" data-skill="${d.id}">
      <b style="color:${unlocked?d.color:'#78839b'}">${d.name}</b> <small>Lv${lv} ${eq?'✓':''}</small>
      <div class="q-desc">${unlocked?`${d.mult}×ATK · CD ${d.cd}s${d.cost?' · MP '+d.cost:''} — ${d.desc}`:`🔒 ${D().REALMS[d.realm].name}`}</div></div>`;
  };
  const equipped=s.activeSkills.map(id=>row(G().skillDef(id))).join('')||'<div class="empty">Chưa giao — bấm một chiêu C để giao (tối đa 3)</div>';
  const actives=D().SKILLS.filter(d=>d.type==='C').map(row).join('');
  const passives=D().SKILLS.filter(d=>d.type==='B').map(row).join('');
  const ult=D().SKILLS.find(d=>d.type==='T'&&d.path===s.path);
  $('tab-skills').innerHTML=`
    <div class="card"><h4>🎯 Đang giao (phím 1 / 2 / 3)</h4>${equipped}</div>
    <div class="card" style="margin-top:10px"><h4>⚔ Kỹ năng chủ động (C) — bấm để gỡ/giao</h4>${actives}</div>
    <div class="card" style="margin-top:10px"><h4>🛡 Bị động (B) — tối đa ${maxPassive}</h4>${passives}</div>
    <div class="card" style="margin-top:10px"><h4>🔥 Chiêu cuối & Pháp Tướng (R)</h4>
      <div class="q-desc">${ult?`<b style="color:${ult.color}">${ult.name}</b> — nạp đầy Nộ rồi bấm R / nút HÓA. ${G().skillUnlocked(ult.id)?'':'(Mở ở '+D().REALMS[ult.realm].name+')'}`:''}<br>Pháp Tướng (Kim Đan+): hóa dạng 10s, +60% ATK.</div></div>`;
  $('tab-skills').querySelectorAll('[data-skill]').forEach(el=>el.addEventListener('click',()=>{
    const id=el.dataset.skill, d=G().skillDef(id);
    if(!G().skillUnlocked(id)){ toast(`Chưa mở: cần ${D().REALMS[d.realm].name}`,'#ff8a7a'); return; }
    if(d.type==='C'){
      const i=s.activeSkills.indexOf(id);
      if(i>=0){ s.activeSkills.splice(i,1); toast('Đã gỡ: '+d.name,'#bfe9ff'); }
      else if(s.activeSkills.length<3){ s.activeSkills.push(id); if(!s.skillLv[id])s.skillLv[id]=1; toast('Đã giao: '+d.name,'#7ee08a'); }
      else toast('Đã đủ 3 kỹ năng — gỡ cái khác trước','#ff8a7a');
    } else if(d.type==='B'){
      if(s.passiveSkills.includes(id)){ s.passiveSkills.splice(s.passiveSkills.indexOf(id),1); toast('Đã gỡ: '+d.name,'#bfe9ff'); }
      else if(s.passiveSkills.length<maxPassive){ s.passiveSkills.push(id); toast('Học bị động: '+d.name,'#7ee08a'); }
      else toast(`Chỉ học ${maxPassive} bị động ở cảnh giới này`,'#ff8a7a');
    }
    G().recalc(); renderAll(); refreshSkillButtons(); Sfx.unlock();
  }));
}

/* ---------- Công pháp ---------- */
function renderGongfa(){
  const s=G().state; if(!s) return;
  const list=D().GONGFA.map(g=>{
    const owned=s.gongfaOwned.includes(g.key), active=s.gongfa===g.key;
    const b=g.bonus, bt=[];
    if(b.atk)bt.push('ATK +'+Math.round(b.atk*100)+'%'); if(b.def)bt.push('Giáp +'+Math.round(b.def*100)+'%');
    if(b.hp)bt.push('HP +'+Math.round(b.hp*100)+'%'); if(b.mp)bt.push('MP +'+Math.round(b.mp*100)+'%');
    if(b.crit)bt.push('Bạo +'+Math.round(b.crit*100)+'%'); if(b.heal)bt.push('Hồi máu +'+Math.round(b.heal*100)+'%');
    if(b.pierce)bt.push('Xuyên +'+Math.round(b.pierce*100)+'%'); if(b.range)bt.push('Tầm +'+Math.round(b.range*100)+'%');
    return `<div class="q-item ${active?'q-cur':''} ${owned?'':'q-done'}" data-gf="${g.key}">
      <b style="color:${active?'#ffd75e':'#bfe9ff'}">${g.name}</b> <small>${active?'✅ ĐANG DÙNG':owned?'đã sở hữu':'chưa có'}</small>
      <div class="q-desc">${bt.join(' · ')} — ${g.source}</div></div>`;
  }).join('');
  $('tab-gongfa').innerHTML=`<div class="card"><h4>📖 Công pháp — bấm để vận chuyển</h4>${list}</div>`;
  $('tab-gongfa').querySelectorAll('[data-gf]').forEach(el=>el.addEventListener('click',()=>{
    const key=el.dataset.gf;
    if(!s.gongfaOwned.includes(key)){ toast('Chưa sở hữu — mua ở Tiệm (2000 LT) hoặc nhận từ boss','#ff8a7a'); return; }
    s.gongfa=key; G().recalc(); toast('Đã vận chuyển: '+D().GONGFA.find(g=>g.key===key).name,'#ffd75e'); Sfx.unlock(); renderAll();
  }));
}

/* ---------- Linh thú ---------- */
function renderBeasts(){
  const s=G().state; if(!s) return;
  let html='';
  for(let i=0;i<10;i++){
    const b=s.beasts[i];
    if(!b){ html+=`<div class="bag-item bag-empty">—</div>`; continue; }
    const bd=D().BEASTS.find(x=>x.key===b.key);
    const on=s.beastActive===b.key;
    html+=`<div class="bag-item ${on?'eq':''}" data-beast="${b.key}" style="border-color:${bd.color}">
      <div class="item-ico" style="color:${bd.color}">🐾</div>
      <div class="item-name" style="color:${bd.color}">${bd.name}</div>
      <div class="item-count">Lv${b.lv} ★${b.star}${on?' · RA trận':''}</div></div>`;
  }
  $('tab-beast').innerHTML=`<div class="card"><h4>🐾 Linh thú — bấm xuất trận / thu · ★ F để thu phục khi yếu &lt;25%</h4>
    <div class="bag-grid">${html}</div>
    <div class="q-desc" style="margin-top:8px">Các loài cưỡi bay: Xích Hỏa Tước, Xích Long, Thiên Mã, Thanh Vũ. Thiên Mã thu ở Quy Khư.</div></div>`;
  $('tab-beast').querySelectorAll('[data-beast]').forEach(el=>el.addEventListener('click',()=>{
    const key=el.dataset.beast;
    s.beastActive = s.beastActive===key? null : key;
    G().recalc(); toast(s.beastActive?('Xuất trận: '+D().BEASTS.find(x=>x.key===key).name):'Đã thu linh thú về','#7ee08a'); Sfx.unlock(); renderAll();
  }));
}

/* ---------- Túi ---------- */
function renderBag(){
  const s=G().state; if(!s) return;
  const pills=['hoi_nguyen','tu_khi','pha_canh','thanh_tam','phuc_mach','bo_nguyen','thien_tho','linh_thao','bang_nguyen','yeu_dan','ma_hach','kiem_poi','hon_pha','thien_nghe'];
  let pillHtml=pills.filter(k=>(s.items[k]||0)>0).map(k=>{
    const it=D().ITEMS[k];
    return `<div class="bag-item" data-pill="${k}" style="border-color:${it.color}">
      <div class="item-ico" style="color:${it.color}">✦</div>
      <div class="item-name" style="color:${it.color}">${it.name}</div><div class="item-count">×${s.items[k]} — bấm dùng</div></div>`;
  }).join('')||'<div class="empty">Không có vật phẩm — mua ở Tiệm hoặc đánh rơi.</div>';
  const SLOTS=['Vũ Khí','Đạo Bào','Phi Hài','Giới Chỉ','Ngọc Bội','Bản Mệnh'];
  let eqHtml=SLOTS.map(slot=>{
    const it=s.gearEquipped[slot];
    return `<div class="stat-row" ${it?`data-unequip="${slot}" style="cursor:pointer"`:''}>
      <span class="stat-k">${slot}</span>
      <span class="stat-v" style="color:${it?gradeColor(it.grade):'#4a5468'}">${it?it.name+' <small>A'+it.atk+'/G'+it.def+'</small>':'—'}</span></div>`;
  }).join('');
  let bagHtml=s.gearBag.map((it,i)=>`<div class="bag-item" data-equip="${i}" style="border-color:${gradeColor(it.grade)}">
      <div class="item-ico" style="color:${gradeColor(it.grade)}">⚔</div>
      <div class="item-name" style="color:${gradeColor(it.grade)}">${it.name}</div><div class="item-count">${it.slot} — bấm mặc</div></div>`).join('')
    ||'<div class="empty">Không có trang bị dự trữ — đánh yêu tế rớt đồ (6 phẩm theo GDD).</div>';
  const tier=s.stones>=100000?'Tầng 4':s.stones>=10000?'Tầng 3':s.stones>=1000?'Tầng 2':'Tầng 1';
  $('tab-bag').innerHTML=`
    <div class="card"><h4>💎 Linh thạch ${s.stones} (${tier}/4)</h4><div class="bag-grid">${pillHtml}</div></div>
    <div class="card" style="margin-top:10px"><h4>🛡 Đang mặc — bấm tháo</h4>${eqHtml}</div>
    <div class="card" style="margin-top:10px"><h4>🎒 Dự trữ — bấm để so/swap</h4><div class="bag-grid">${bagHtml}</div></div>`;
  $('tab-bag').querySelectorAll('[data-pill]').forEach(el=>el.addEventListener('click',()=>{ G().usePill(el.dataset.pill); renderAll(); }));
  $('tab-bag').querySelectorAll('[data-unequip]').forEach(el=>el.addEventListener('click',()=>{
    const slot=el.dataset.unequip, it=s.gearEquipped[slot];
    if(it){ s.gearBag.push(it); delete s.gearEquipped[slot]; G().recalc(); toast('Tháo: '+it.name,'#bfe9ff'); Sfx.ui(); renderAll(); }
  }));
  $('tab-bag').querySelectorAll('[data-equip]').forEach(el=>el.addEventListener('click',()=>{
    const idx=+el.dataset.equip, it=s.gearBag[idx];
    if(!it) return;
    const cur=s.gearEquipped[it.slot];
    s.gearEquipped[it.slot]=it; s.gearBag.splice(idx,1); if(cur) s.gearBag.push(cur);
    G().recalc(); toast('Mặc: '+it.name,'#ffd75e'); Sfx.ui(); renderAll();
  }));
}
function gradeColor(g){ return g==='Tiên Phẩm'?'#c792ff':g==='Thiên Phẩm'?'#ff8fa3':g==='Địa Phẩm'?'#5eead4':g==='Huyền Phẩm'?'#ffd75e':g==='Linh Phẩm'?'#bfe9ff':'#9aa4b8'; }

/* ---------- Nhiệm vụ ---------- */
function renderQuest(){
  const s=G().state; if(!s) return;
  let html=D().QUESTS.filter(q=>s.questDone[q.id]).map(q=>`<div class="q-item q-done"><b>✅ ${q.title}</b><div class="q-desc">${q.desc}</div></div>`).join('');
  const cur=D().QUESTS[s.questIdx];
  if(cur){
    const r=cur.reward||{};
    html+=`<div class="q-item q-cur"><b>📌 ${cur.title}</b> <small>[${cur.chapter}]</small>
      <div class="q-desc">${cur.desc}</div>
      <div class="q-desc" style="color:#bfe9ff">${questObjText(cur)||'Tự do khám phá'}</div>
      <div class="q-desc">Thưởng: ${r.text||''}</div>
      <button class="q-story" data-story="${cur.id}">📖 Đọc truyện</button></div>`;
    const nxt=D().QUESTS[s.questIdx+1];
    if(nxt) html+=`<div class="q-item q-done"><b style="color:#5a6478">Tiếp: ${nxt.title}</b><div class="q-desc">${nxt.desc}</div></div>`;
  } else html+=`<div class="q-item q-cur"><b>🏆 Hoàn thành Hồi V — Bổ Thiên!</b><div class="q-desc">Có thể tiếp tục khám phá hoặc chơi lại.</div></div>`;
  $('tab-quest').innerHTML=`<div class="card"><h4>📜 Lịch sử tiên lộ</h4>${html}</div>`;
  $('tab-quest').querySelectorAll('[data-story]').forEach(b=>b.addEventListener('click',()=>{
    const id=b.dataset.story;
    const q=D().QUESTS.find(x=>x.id===id);
    if(D().STORY.chapters[id]) dialog('📖 '+(q?q.chapter:id), D().STORY.chapters[id]);
    else if(q) dialog('📖 '+q.chapter, q.desc);
  }));
}

/* ---------- Tiệm ---------- */
function renderShop(){
  const s=G().state; if(!s) return;
  const ITEMS=[
    ['hoi_nguyen','Hồi Nguyên Đan','Hồi 60% HP',500],
    ['tu_khi','Tụ Khí Đan','+35% tu vi ngay',1200],
    ['pha_canh','Phá Cảnh Đan','+20% đột phá (mang trước)',1800],
    ['thanh_tam','Thanh Tâm Thảo','Tâm Ma −25',900],
    ['phuc_mach','Phục Mạch Đan','Kính mạch +25',6000],
    ['bo_nguyen','Bổ Nguyên Đan','Hồi phục hoàn toàn',20000],
    ['thien_tho','Thiên Thọ Đan','Trẻ lại 15 năm',10000],
    ['linh_thao','Linh Thảo',`Tài liệu (${s.items.linh_thao||0} trong túi)`,60],
    ['bang_nguyen','Tử Băng Tinh Thạch',`Băng phái (${s.items.bang_nguyen||0})`,350],
    ['hon_pha','Hồn Phá',`Tinh luyện trang bị (${s.items.hon_pha||0})`,12000],
  ];
  let gfHtml=D().GONGFA.map(g=>{
    if(s.gongfaOwned.includes(g.key)) return `<div class="q-item q-cur"><b style="color:#7ee08a">✅ ${g.name}</b><div class="q-desc">Đã sở hữu — ${g.source}</div></div>`;
    return `<div class="q-item" data-buygf="${g.key}" style="cursor:pointer"><b>${g.name}</b> <small>2000 LT</small><div class="q-desc">${g.source} — bấm mua</div></div>`;
  }).join('');
  $('tab-shop').innerHTML=`
    <div class="card"><h4>🏪 Kim Bất Hoán — <span style="color:#ffd75e">${s.stones} LT</span></h4>
      ${ITEMS.map(([k,n,d,p])=>`<div class="q-item" data-buy="${k}" data-price="${p}" style="cursor:pointer">
        <b>${n}</b> <small style="color:#ffd75e">${p} LT</small><div class="q-desc">${d}</div></div>`).join('')}
    </div>
    <div class="card" style="margin-top:10px"><h4>📖 Công pháp đặc thù — 2000 LT</h4>${gfHtml}</div>`;
  $('tab-shop').querySelectorAll('[data-buy]').forEach(el=>el.addEventListener('click',()=>{
    const key=el.dataset.buy, price=+el.dataset.price;
    if(s.stones<price){ toast('Không đủ linh thạch','#ff8a7a'); return; }
    s.stones-=price; s.items[key]=(s.items[key]||0)+1;
    toast('Đã mua: '+D().ITEMS[key].name+' (còn '+(s.items[key])+')','#7ee08a'); Sfx.ui(); renderAll();
  }));
  $('tab-shop').querySelectorAll('[data-buygf]').forEach(el=>el.addEventListener('click',()=>{
    const key=el.dataset.buygf;
    if(s.gongfaOwned.includes(key)) return;
    if(s.stones<2000){ toast('Cần 2000 linh thạch','#ff8a7a'); return; }
    s.stones-=2000; s.gongfaOwned.push(key);
    toast('Đã mua: '+D().GONGFA.find(g=>g.key===key).name,'#ffd75e'); Sfx.ui(); renderAll();
  }));
}
function renderAll(){ renderChar(); renderSkills(); renderGongfa(); renderBeasts(); renderBag(); renderQuest(); renderShop(); refreshHUD(); updateQuestHUD(); }

/* ---------- Hội thoại / Đột phá / Kết cục ---------- */
function dialog(who,text){ $('dialogWho').textContent=who; $('dialogText').textContent=text; $('dialogBox').classList.remove('hidden'); Sfx.ui(); }
function closeDialog(){ $('dialogBox').classList.add('hidden'); }
function openBreak(){
  const s=G().state; if(!s) return;
  if(G().cultNeed(s)>=999999){ toast('Đã Hóa Thần viên mãn!','#ffd75e'); return; }
  if(s.cult<G().cultNeed(s)){ toast('Tu vi chưa đầy — đả tọa để tích lũy (E trên bồ đoàn)','#ff8a7a'); return; }
  const info=G().breakthroughRate(false);
  const have=s.items.pha_canh||0;
  $('breakInfo').innerHTML=
    `Tỉ lệ: <b style="color:#ffd75e">${Math.round(info.rate*100)}%</b> · Tu vi ${s.cult}/${G().cultNeed(s)}`+
    (info.isMajor?`<br><b style="color:#ff8a7a">ĐẠI KIẾP ${D().REALMS[Math.min(s.realm+1,10)].name} — né sét trên bản đồ!</b>`:`<br>Tiểu cảnh ${s.sub+1} → ${s.sub+2} (an toàn)`)+
    `<br>Kính mạch ${Math.round(s.kinhMach)}%${s.kinhMach<60?' ⚠ (-tỉ lệ)':''} · Đạo Tâm ${Math.round(s.daoTam)}${(s.daoTam??50)>=90?' 💎 (+tỉ lệ)':''}`+
    (s.failAdd?`<br><span style="color:#7ec8ff">Bảo hiểm thất bại: +${Math.round(s.failAdd*100)}%</span>`:'');
  $('phaCount').textContent=have;
  $('chkPhaCanh').checked=have>0; $('chkPhaCanh').disabled=!have;
  $('breakModal').classList.remove('hidden');
  Sfx.ui();
}
function closeBreak(){ $('breakModal').classList.add('hidden'); }
const ENDING_TITLES={ bo_thien:'🏆 KẾT — BỔ THIÊN', nghich_thien:'🌪 KẾT — NGHỊCH THIÊN', quy_khu:'🕳 KẾT — QUY KHƯ' };
function showEnding(key){
  const s=G().state; const e=D().STORY.endings[key];
  if(!e||!s) return;
  let body = typeof e==='string' ? e : (e.text||'');
  body += `\n\n— Hồi ký ${s.name} —\n${G().realmName(s)} · ${s.age} tuổi · ${s.stones} LT · Giết ${s.kills} · Linh thú ${s.beasts.length}/10 · Đạo Tâm ${Math.round(s.daoTam)} · Kính mạch ${Math.round(s.kinhMach)}%`;
  $('endingTitle').textContent=(typeof e==='string'?ENDING_TITLES[key]:(e.title||ENDING_TITLES[key]||'KẾT'));
  $('endingBody').textContent=body;
  $('endingOverlay').classList.remove('hidden');
  Sfx.level(); G().saveGame();
}

/* ---------- Màn hình tiêu đề / tạo nhân vật ---------- */
function setGender(g){
  $('genderNam').classList.toggle('active',g==='nam');
  $('genderNu').classList.toggle('active',g==='nu');
  Sfx.ui();
}
function renderPathCards(){
  const P=D().PATHS;
  $('pathPick').innerHTML=Object.keys(P).map(k=>{
    const p=P[k];
    return `<div class="pathCard ${k===selPath?'active':''}" data-path="${k}">
      <b style="color:${p.color}">${p.name}</b> <small style="color:${p.el}">· ${p.el}</small>
      <small>${p.perk}</small></div>`;
  }).join('');
  $('pathPick').querySelectorAll('[data-path]').forEach(el=>el.addEventListener('click',()=>{ selPath=el.dataset.path; renderPathCards(); Sfx.ui(); }));
}
function rollRoot(){
  const R=D().ROOTS;
  const total=R.reduce((a,r)=>a+(r.weight||1),0);
  let x=Math.random()*total, picked=R[0];
  for(const r of R){ x-=(r.weight||1); if(x<=0){ picked=r; break; } }
  selRoot=picked.key;
  $('rootName').textContent=`${picked.name} — ${picked.el}`;
  $('rootDesc').textContent=`${picked.desc} · Tu luyện ×${picked.speed}`;
  Sfx.ui();
}
function openCreate(){
  $('createModal').classList.remove('hidden');
  renderPathCards();
  if(!selRoot) rollRoot();
  $('btnStart').disabled=false;
  Sfx.ui();
}
function doCreate(){
  const name=($('inpName').value||'').trim()||randName();
  const gender=$('genderNam').classList.contains('active')?'nam':'nu';
  if(!selRoot) rollRoot();
  const root=D().ROOTS.find(r=>r.key===selRoot)||D().ROOTS[0];
  const s=G().makeState(name,gender,selPath,root);
  G().clearSave();
  $('createModal').classList.add('hidden');
  $('titleScreen').classList.add('hidden');
  G().startGame(s);
  toast(`Chào ${name} — ${root.name} (${root.el}) · ${(D().PATHS[selPath]||{}).name}`,'#ffd75e');
}
function continueGame(){
  const s=G().loadSave();
  if(!s){ toast('Chưa có tiến trình — hãy Vào tiên lộ mới','#ff8a7a'); return; }
  $('titleScreen').classList.add('hidden');
  G().startGame(s);
  toast('Tiếp tục: '+s.name+' · '+G().realmName(s),'#7ee08a');
}

/* ---------- Panel ---------- */
function openPanel(tab){
  $('panel').classList.remove('hidden');
  renderAll();
  const t=tab||'char';
  document.querySelectorAll('#tabs [data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===t));
  document.querySelectorAll('.tabPage').forEach(sec=>sec.classList.toggle('hidden', sec.id!=='tab-'+t));
  Sfx.ui();
}
function togglePanel(){ $('panel').classList.contains('hidden')?openPanel('char'):closeAll(); }
function closeAll(){ $('panel').classList.add('hidden'); closeDialog(); }

/* ---------- Init ---------- */
function init(){
  window._soundOn=true;
  Sfx.setEnabled(true);
  Sfx.unlock();
  try{ $('titleStory').textContent=D().STORY.intro; }catch(e){}
  $('btnNewGame').addEventListener('click',()=>openCreate());
  $('btnContinue').addEventListener('click',()=>continueGame());
  $('btnContinue').classList.toggle('hidden',!G().hasSave());
  $('genderNam').addEventListener('click',()=>setGender('nam'));
  $('genderNu').addEventListener('click',()=>setGender('nu'));
  $('btnRoot').addEventListener('click',()=>rollRoot());
  $('btnStart').addEventListener('click',()=>{ doCreate(); Sfx.ui(); });
  document.querySelectorAll('#tabs [data-tab]').forEach(b=>b.addEventListener('click',()=>openPanel(b.dataset.tab)));
  $('panelClose').addEventListener('click',()=>closeAll());
  $('dialogNext').addEventListener('click',()=>closeDialog());
  $('breakCancel').addEventListener('click',()=>closeBreak());
  $('breakGo').addEventListener('click',()=>{
    const s=G().state;
    const use=$('chkPhaCanh').checked && s && (s.items.pha_canh||0)>0;
    G().startBreakthrough(!!use); Sfx.ui();
  });
  $('endingClose').addEventListener('click',()=>location.reload());
  renderAll();
  refreshSkillButtons();
}
window.UI = {
  init, toast, dialog, closeDialog, renderAll, renderChar, renderSkills, renderBag, renderQuest,
  renderShop, renderBeasts, renderGongfa, refreshHUD, refreshSkillButtons, updateQuestHUD,
  openPanel, togglePanel, closeAll, openBreak, closeBreak, showEnding, openCreate,
};
})();
