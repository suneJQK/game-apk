/* UI: tao nhan vat, HUD, panel (nhan vat/ky nang/cong phap/linh thu/tui/shop/quest),
   hoi thoai, modal dot pha, toast. Dieu khien qua window.Game (js/game.js). */
window.UI = (() => {
  const $=id=>document.getElementById(id);
  let curTab='char', dialogQueue=[];
  const G=()=>window.Game;
  const D=()=>window.Game.D;
  const S=()=>window.Game.state;

  function esc(s){ return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function toast(msg,color){
    const box=$('toasts'); const div=document.createElement('div');
    div.className='toast'; div.textContent=msg; if(color) div.style.borderLeftColor=color;
    box.appendChild(div);
    setTimeout(()=>{ div.style.opacity='0'; div.style.transition='opacity .4s'; setTimeout(()=>div.remove(),420); }, 3400);
    while(box.children.length>4) box.firstChild.remove();
  }
  function dialog(who,text){
    dialogQueue.push({who,text}); showDialog();
  }
  function showDialog(){
    if(!dialogQueue.length){ $('dialogBox').classList.add('hidden'); G().paused=false; return; }
    const d=dialogQueue[0];
    $('dialogWho').textContent=d.who; $('dialogText').textContent=d.text;
    $('dialogBox').classList.remove('hidden'); G().paused=true;
  }
  function nextDialog(){ dialogQueue.shift(); showDialog(); }

  /* ---------- HUD ---------- */
  let lastHud='';
  function refreshHUD(){
    const st=S(); if(!st||!G().started) return;
    const P=G().player, der=G().derived;
    $('pName').textContent=st.name;
    $('pRealm').textContent=G().realmName(st);
    $('avatarChar').textContent=(st.name||'T').slice(0,1).toUpperCase();
    $('avatarPath').textContent=D().PATHS[st.path].name.replace(' Tu','');
    const hp=Math.round(P.hp*der.maxHp), mp=Math.round(P.mp*der.maxMp);
    $('hpFill').style.width=(P.hp*100)+'%'; $('hpText').textContent=`HP ${hp}/${der.maxHp}`+(P.shield>2?` (+${Math.round(P.shield)} khiên)`:'');
    $('mpFill').style.width=(P.mp*100)+'%'; $('mpText').textContent=`MP ${mp}/${der.maxMp}`;
    const need=G().cultNeed(st), pct=st.realm>=10?100:st.cult/need*100;
    $('expFill').style.width=pct+'%';
    $('expText').textContent=st.realm>=10?'Chân Tiên viên mãn':`Tu vi ${Math.floor(st.cult)}/${need} (${Math.floor(pct)}%)`;
    $('rageFill').style.width=(P.rage*100)+'%';
    $('rageText').textContent=P.rage>=0.999?'NỘ 100% — bấm HÓA/R!':`Nộ ${Math.floor(P.rage*100)}%`;
    $('stonesText').textContent=st.stones;
    $('ageText').textContent=st.age;
    $('demonText').textContent=Math.round(st.innerDemon);
    $('demonText').style.color=st.innerDemon>=80?'#ff8a7a':st.innerDemon>=60?'#ffd75e':'#cfe8d2';
    if($('daoTamText')){ $('daoTamText').textContent=Math.round(st.daoTam??50); $('daoTamText').style.color=(st.kinhMach??100)<60?'#ff8a7a':(st.daoTam??50)>=70?'#7ee08a':'#cfe8d2'; }
    const full = st.realm<10 && st.cult>=need;
    $('btnBreak').classList.toggle('hidden',!full);
    // nút kỹ năng: tên + hồi chiêu
    refreshSkillButtons();
    updateQuestHUD();
  }
  function refreshSkillButtons(){
    const st=S(); if(!st) return;
    for(let i=0;i<3;i++){
      const btn=$( 'btnSkill'+i ), id=st.activeSkills[i];
      if(!id){ btn.textContent='—'; btn.classList.remove('cd'); btn.removeAttribute('data-cd'); continue; }
      const d=G().skillDef(id);
      btn.textContent=d? d.name.split(' ').slice(-2).join(' ') : id;
      btn.title=d? `${d.name} — ${d.desc}`:'';
      const cd=st.skillCd[id]||0;
      if(cd>0){ btn.classList.add('cd'); btn.setAttribute('data-cd', Math.ceil(cd)); }
      else { btn.classList.remove('cd'); btn.removeAttribute('data-cd'); }
    }
    const ult=$('btnUlt'), P=G().player;
    if(P&&P.rage>=0.999){ ult.classList.add('ready'); ult.textContent='HÓA!'; }
    else { ult.classList.remove('ready'); ult.textContent= st.realm>=3?'HÓA':'HÓA'; }
    $('btnFly').textContent = (P&&P.flying)?'Xuống đất':'Bay';
    $('btnPill').textContent='Đan×'+(st.items.hoi_nguyen||0);
  }
  function updateQuestHUD(){
    const st=S(); if(!st) return;
    const q=D().QUESTS[st.questIdx];
    if(!q){ $('questTitle').textContent='🌌 Tiên lộ viên mãn — Luân Hồi?'; $('questDesc').textContent='Đã hết chương hiện có. Tu tiếp tới Chân Tiên, hoặc chơi lại (giữ linh thú/công pháp/linh thạch).'; $('questDist').textContent=''; return; }
    $('questTitle').textContent=q.chapter+' · '+q.title;
    $('questDesc').textContent=q.desc;
    const P=G().player;
    if(P&&q.target){ const d=Math.round(Math.hypot(q.target.x-P.x,q.target.y-P.y)/10); $('questDist').textContent=`Cách ${d}m ${d<12?'— tới nơi rồi!':''}`; }
  }

  /* ---------- Panel ---------- */
  function openPanel(tab){
    $('panel').classList.remove('hidden');
    if(tab) { curTab=tab; }
    document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('active',b.dataset.tab===curTab));
    document.querySelectorAll('.tabPage').forEach(p=>p.classList.add('hidden'));
    $('tab-'+curTab).classList.remove('hidden');
    renderTab(curTab);
  }
  function closePanel(){ $('panel').classList.add('hidden'); }
  function togglePanel(){ $('panel').classList.contains('hidden')?openPanel(curTab):closePanel(); }
  function closeAll(){ closePanel(); $('breakModal').classList.add('hidden'); dialogQueue=[]; $('dialogBox').classList.add('hidden'); G().paused=false; }
  function renderAll(){
    if(S()) refreshHUD();
    if(!$('panel').classList.contains('hidden')) renderTab(curTab);
  }
  function statRows(st,der){
    const A=st.atkBase;
    const rows=[
      ['Cảnh giới',G().realmName(st)],['Kỳ tuổi thọ',`${st.age} / ${D().REALMS[st.realm].lifespan} năm`],
      ['Linh căn',`${st.rootName} (${st.rootEl}) · tốc ×${st.rootSpeed}`],
      ['Đạo lộ',D().PATHS[st.path].name+' — '+D().PATHS[st.path].perk],
      ['Kim Đan',st.coreGrade||'Chưa kết đan'],['Tâm Ma',Math.round(st.innerDemon)+' / 100'],['Nhân Quả',st.karma],
      ['Đạo Tâm',Math.round(st.daoTam??50)+' / 100'+((st.daoTam??50)>=70?' · (+tỉ lệ đột phá)':' · làm truyện/đả tọa để lên')],
      ['Độ bền kinh mạch',Math.round(st.kinhMach??100)+' / 100'+((st.kinhMach??100)<60?' · ⚠ áp lực kéo tỉ lệ đột phá':' · dùng Phục Mạch Đan để hồi')],
      ['— Chiến đấu —',''],['Công kích',der.atk],['Phòng thủ',der.def],
      ['Chí mạng',Math.round(der.crit*100)+'% (DMG ×'+der.critDmg.toFixed(2)+')'],
      ['HP / MP cực đại',`${der.maxHp} / ${der.maxMp}`],
      ['— Tiềm năng (điểm tu vi cộng) —',''],
      ['Căn cốt',A.canCot],['Linh mạch',A.linhMach],['Linh ý / Kiếm ý',A.linhY],
      ['Ngộ tính',A.ngoTinh],['Tâm cảnh',A.tamCanh],['Thân pháp',A.thanPhap],['Khí vận',A.khiVan],
    ];
    return '<table>'+rows.map(r=>`<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join('')+'</table>'
      + `<p><small>Tu vi: <b>${Math.floor(st.cult)}/${G().cultNeed(st)}</b> — đầy thì bấm <b>Đột phá</b>. Đả tọa giữ nút Tu/${'E'} trên bồ đoàn để luyện hóa (kèm Yêu Đan).</small></p>`;
  }
  function renderTab(tab){
    const st=S(); if(!st) return;
    const der=G().derived, el=$('tab-'+tab);
    if(tab==='char'){
      el.innerHTML=`<h3>☯ ${esc(st.name)}</h3>`+statRows(st,der)
        +`<h3>Trang bị đang mặc</h3>`+Object.entries(st.gearEquipped).map(([slot,g])=>g?`<div class="card"><h4>${esc(slot)}: ${esc(g.name)}</h4><small>Công ${g.atk||0} · Thủ ${g.def||0} · HP +${g.hp||0} · MP +${g.mp||0} · Chí mạng +${Math.round((g.crit||0)*100)}%</small></div>`:'').join('')||'<p>Chưa có trang bị. Đánh quái/boss sẽ rơi.</p>';
    }
    if(tab==='skills'){
      const owned=D().SKILLS.filter(sk=>sk.path==='all'||sk.path===st.path);
      const locked=D().SKILLS.filter(sk=>sk.path!== 'all'&&sk.path!==st.path);
      const card=(sk)=>{
        const unl=G().skillUnlocked(sk.id), lv=st.skillLv[sk.id]||1;
        const isAct=st.activeSkills.includes(sk.id), isPas=st.passiveSkills.includes(sk.id);
        const badge= sk.type==='B'?'':`<span class="badge ${sk.type==='T'?'ult':sk.type==='B'?'passive':''}">${sk.type==='T'?'TUYỆT KỸ':sk.type==='B'?'BỊ ĐỘNG':'CHỦ ĐỘNG'}</span>`;
        return `<div class="card ${unl?'':'locked'}"><h4>${esc(sk.name)}${badge}<span class="badge">Lv ${lv}</span></h4>
          <small>${esc(sk.desc)}<br>Mở: ${esc(D().REALMS[sk.realm].name)} · ${sk.cost?('Tốn '+sk.cost+' MP'):'Không tốn MP'}${sk.cd?' · CD '+sk.cd+'s':''}${sk.mult?' · Sát thương ×'+sk.mult:''}</small><br>
          ${sk.type==='C'?`<button data-act="active" data-id="${sk.id}" class="${isAct?'sec':''}">${isAct?'✓ Đang gắn ô chiêu':'Gắn ô chiêu'}</button>`:''}
          ${sk.type==='B'?`<button data-act="passive" data-id="${sk.id}" class="${isPas?'sec':''}">${isPas?'✓ Đang gắn bị động':'Gắn bị động'}</button>`:''}
          ${sk.type==='T'?`<button data-act="ult" data-id="${sk.id}">Dùng Tuyệt Kỹ (phím R khi 100% Nộ)</button>`:''}
          ${unl&&lv<10?`<button class="sec" data-act="up" data-id="${sk.id}">Nâng cấp (tốn Yêu Đan)</button>`:''}
          </div>`;
      };
      el.innerHTML=`<h3>⚔ Kỹ năng — ${esc(D().PATHS[st.path].name)}</h3>
        <p><small>Ô chiêu: <b>${st.activeSkills.length}/3</b> · Ô bị động: <b>${st.passiveSkills.length}/${st.realm>=3?3:st.realm>=2?2:1}</b> (mở thêm khi lên Trúc Cơ/Kim Đan). Auto-cast dùng đúng các ô chiêu đã gắn.</small></p>`
        + owned.map(card).join('')
        + `<h3>Đạo lộ khác (chọn lại khi luân hồi)</h3>`+locked.map(card).join('');
      bindTabButtons(el);
    }
    if(tab==='gongfa'){
      el.innerHTML=`<h3>📜 Công pháp</h3>`+ D().GONGFA.map(g=>{
        const owned=st.gongfaOwned.includes(g.key), eq=st.gongfa===g.key;
        return `<div class="card ${owned?'':'locked'}"><h4>${esc(g.name)} <span class="badge">${esc(g.grade)} phẩm</span></h4><small>${esc(g.desc)}<br>Cần: ${esc(D().REALMS[g.realmReq].name)} · Bonus: ${Object.entries(g.bonus).map(([k,v])=>k+' +'+Math.round(v*100)+'%').join(', ')}</small><br>
        ${owned?`<button data-act="gongfa" data-id="${g.key}" class="${eq?'sec':''}">${eq?'✓ Đang tu':'Tu công pháp này'}</button>`:'<small>Chưa có — rơi từ boss/bí cảnh.</small>'}</div>`;
      }).join('')
      +`<h3>🎒 Trang bị trong túi (bấm để mặc)</h3>`
      +(st.gearBag.length? st.gearBag.map((g,i)=>`<div class="card"><h4>${esc(g.name)}</h4><small>${esc(g.slot)} · Công ${g.atk||0} · Thủ ${g.def||0} · HP +${g.hp||0} · MP +${g.mp||0}</small><br><button data-act="equip" data-i="${i}">Mặc vào</button> <button class="sec" data-act="sell" data-i="${i}">Bán (${Math.round((g.score||10)*2)} LT)</button></div>`).join('') : '<p>Túi trống. Đánh quái tinh anh/boss để rơi Pháp Bảo.</p>');
      bindTabButtons(el);
    }
    if(tab==='beast'){
      el.innerHTML=`<h3>🐾 Linh thú</h3><p><small>Linh thú đi theo và tự đánh/hỗ trợ. Thú cưỡi (Xích Hỏa Tước) mở ngự không sớm. Đánh tinh anh (★) yếu máu-item rồi bấm <b>F</b> để thu phục.</small></p>`
      + D().BEASTS.map(b=>{
        const own=st.beasts.find(x=>x.key===b.key);
        return `<div class="card ${own?'':'locked'}"><h4>${esc(b.name)} <span class="badge">${esc(b.el)}</span> ${own?`<span class="badge">Lv ${own.lv} ★${own.star}</span>`:''}</h4>
        <small>${esc(b.kind)} · ${esc(b.role)}<br>${esc(b.desc)}<br>Chiêu: ${b.skills.join(', ')}<br>Nguồn: ${esc(b.catchFrom)}</small><br>
        ${own?`<button data-act="beast" data-id="${b.key}" class="${st.beastActive===b.key?'sec':''}">${st.beastActive===b.key?'✓ Đang theo':'Cho đi theo'}</button>`:''}</div>`;
      }).join('');
      bindTabButtons(el);
    }
    if(tab==='bag'){
      const rows=Object.entries(D().ITEMS).map(([k,it])=>{
        const n=st.items[k]||0;
        const usable=['hoi_nguyen','tu_khi','thanh_tam','phuc_mach','bo_nguyen','thien_tho'].includes(k);
        return `<div class="card"><h4>${esc(it.name)} × ${n}</h4><small>${esc(it.desc)}</small><br>
        ${usable&&n>0?`<button data-act="useitem" data-id="${k}">Dùng</button>`:''}
        ${n>0&&k!=='hoi_nguyen'?`<button class="sec" data-act="sellitem" data-id="${k}">Bán (${it.price} LT/vật)</button>`:''}</div>`;
      }).join('');
      el.innerHTML=`<h3>🎒 Túi đồ</h3><p>Linh thạch: <b>${st.stones}</b></p>`+rows;
      bindTabButtons(el);
    }
    if(tab==='quest'){
      el.innerHTML=`<h3>📜 Tiên lộ truyện</h3>`+D().QUESTS.map((q,i)=>{
        const done=st.questDone[q.id], cur=i===st.questIdx;
        return `<div class="card ${done?'':'locked'}"><h4>${done?'✅':cur?'👉':'🔒'} ${esc(q.chapter)} — ${esc(q.title)}</h4><small>${esc(q.desc)}<br>Thưởng: ${esc(q.reward.text||'')}</small></div>`;
      }).join('')+`<h3>🗺 Thế giới</h3>`+D().ZONES.map(z=>`<div class="card"><h4>${esc(z.name)}</h4><small>${esc(z.desc)}</small></div>`).join('');
    }
    if(tab==='shop'){
      el.innerHTML=`<h3>🏮 Phường thị — Kim Bất Hoán</h3><p>Linh thạch: <b>${st.stones}</b> · Mua đan dược & nguyên liệu tại quầy.</p>`
      + Object.entries(D().ITEMS).map(([k,it])=>`<div class="card"><h4>${esc(it.name)}</h4><small>${esc(it.desc)}<br>Giá: ${it.price} LT · Đang có: ${st.items[k]||0}</small><br><button data-act="buy" data-id="${k}">Mua</button></div>`).join('')
      +`<div class="card"><h4>Phá Cảnh Đan (đặc biệt)</h4><small>Giá 300 LT — dùng khi đột phá +20%.</small></div>`;
      bindTabButtons(el);
    }
  }
  function bindTabButtons(el){
    el.querySelectorAll('button[data-act]').forEach(btn=>{
      btn.addEventListener('click',()=>{
        const st=S(); if(!st) return;
        const act=btn.dataset.act, id=btn.dataset.id;
        if(act==='active'){
          const i=st.activeSkills.indexOf(id);
          if(i>=0) st.activeSkills.splice(i,1);
          else { if(st.activeSkills.length>=3){ toast('Đã đủ 3 ô chiêu — gỡ bớt 1 ô trước','#ff8a7a'); return; } st.activeSkills.push(id); }
        } else if(act==='passive'){
          const i=st.passiveSkills.indexOf(id);
          if(i>=0) st.passiveSkills.splice(i,1);
          else { const maxP=st.realm>=3?3:st.realm>=2?2:1; if(st.passiveSkills.length>=maxP){ toast('Chưa mở thêm ô bị động (Trúc Cơ: 2, Kim Đan: 3)','#ff8a7a'); return; } st.passiveSkills.push(id); }
        } else if(act==='up'){
          if((st.items.yeu_dan||0)<=0){ toast('Cần Yêu Đan để nâng kỹ năng','#ff8a7a'); return; }
          st.items.yeu_dan--; st.skillLv[id]=(st.skillLv[id]||1)+1; toast('Kỹ năng lên Lv '+st.skillLv[id],'#7ee08a');
        } else if(act==='ult'){ closePanel(); G().castSkill(id); }
        else if(act==='gongfa'){ if(st.realm>=D().GONGFA.find(g=>g.key===id).realmReq){ st.gongfa=id; G().recalc(); toast('Đã chuyển tu công pháp mới','#ffd75e'); } else { toast('Chưa đủ cảnh giới để tu công pháp này','#ff8a7a'); return; } }
        else if(act==='equip'){ const it=st.gearBag.splice(+btn.dataset.i,1)[0]; if(it) G().giveGear(it); }
        else if(act==='sell'){ const it=st.gearBag.splice(+btn.dataset.i,1)[0]; if(it){ st.stones+=Math.round((it.score||10)*2); toast('Đã bán +'+Math.round((it.score||10)*2)+' LT'); } }
        else if(act==='beast'){ st.beastActive=id; window._beastEnt=null; toast('Linh thú đi theo: '+id); }
        else if(act==='useitem'){ G().usePill(id); return; }
        else if(act==='sellitem'){ if((st.items[id]||0)>0){ st.items[id]--; st.stones+=D().ITEMS[id].price; } }
        else if(act==='buy'){ const price=D().ITEMS[id].price; if(st.stones<price){ toast('Không đủ linh thạch','#ff8a7a'); return; } st.stones-=price; st.items[id]=(st.items[id]||0)+1; toast('Mua '+D().ITEMS[id].name,'#7ee08a'); }
        renderTab(curTab); refreshHUD(); G().saveGame();
      });
    });
  }

  /* ---------- Dot pha modal ---------- */
  function openBreak(){
    const st=S(); if(!st) return;
    const need=G().cultNeed(st);
    if(st.cult<need){ toast(`Tu vi chưa đầy (${Math.floor(st.cult)}/${need}). Đả tọa / đánh quái thêm.`,'#ff8a7a'); return; }
    const info=G().breakthroughRate($('chkPhaCanh').checked&&(st.items.pha_canh||0)>0);
    const isMajor=info.isMajor;
    $('phaCount').textContent=st.items.pha_canh||0;
    $('breakInfo').innerHTML=`<p><b>${esc(G().realmName(st))}</b> → <b>${esc(isMajor?D().REALMS[st.realm+1].name:D().REALMS[st.realm].subNames[G().isLastSub(st)?0:st.sub+1]||'')}</b></p>
      <p>Tỉ lệ thành công hiện tại: <b style="color:#ffd75e">${Math.round(info.rate*100)}%</b><br>
      <small>Căn bản ${Math.round(info.base*100)}% + Ngộ tính/Tâm cảnh + bảo hiểm thất bại ${Math.round((st.failAdd||0)*100)}% + ${$('chkPhaCanh').checked?'Phá Cảnh Đan +20%':'chưa dùng đan'} · Đạo Tâm ${Math.round(st.daoTam??50)} (${((st.daoTam??50)-50)*0.25>=0?'+':''}${(((st.daoTam??50)-50)*0.25).toFixed(1)}%) · Kinh mạch ${Math.round(st.kinhMach??100)}${(st.kinhMach??100)<60?' (bị áp lực −'+(Math.max(0,60-(st.kinhMach??100))*0.4).toFixed(1)+'%)':''}</small></p>
      ${isMajor?'<p style="color:#bfe9ff">⚡ Đại cảnh có <b>Lôi Kiếp</b> thật trên map (~'+(5+st.realm*1.2).toFixed(0)+' giây) — sống sót rồi mới xét tỉ lệ. Nguyên Anh còn có <b>Tâm Ma</b>.</p>':'<p style="color:#bfe9ff">Tiểu cảnh: vận công 1 giây là đột phá.</p>'}
      <p><small>Thất bại: mất tu vi, Tâm Ma tăng. Thành công mở khóa kỹ năng/công pháp mới.</small></p>`;
    $('breakModal').classList.remove('hidden');
  }
  function closeBreak(){ $('breakModal').classList.add('hidden'); }

  /* ---------- Tao nhan vat ---------- */
  let selGender='nam', selPath='kiem', selRoot=null;
  function rollRoot(){
    const roots=D().ROOTS; const total=roots.reduce((s,r)=>s+r.weight,0);
    let x=Math.random()*total;
    for(const r of roots){ x-=r.weight; if(x<=0) return r; }
    return roots[0];
  }
  function initCreate(){
    const pg=$('pathPick'); pg.innerHTML='';
    Object.entries(D().PATHS).forEach(([key,p])=>{
      const b=document.createElement('button'); b.className='pathCard'+(key===selPath?' active':'');
      b.innerHTML=`<b style="color:${p.color}">🗡 ${esc(p.name)} (${esc(p.el)})</b><small>${esc(p.perk)}<br>${esc(p.desc)}</small>`;
      b.addEventListener('click',()=>{ selPath=key; pg.querySelectorAll('.pathCard').forEach(c=>c.classList.remove('active')); b.classList.add('active'); window.Sfx&&Sfx.ui(); });
      pg.appendChild(b);
    });
    $('genderNam').addEventListener('click',()=>{ selGender='nam'; $('genderNam').classList.add('active'); $('genderNu').classList.remove('active'); });
    $('genderNu').addEventListener('click',()=>{ selGender='nu'; $('genderNu').classList.add('active'); $('genderNam').classList.remove('active'); });
    $('btnRoot').addEventListener('click',()=>{
      selRoot=rollRoot();
      $('rootName').textContent=selRoot.name; $('rootEl').textContent='· '+selRoot.el;
      $('rootDesc').textContent=selRoot.desc+` Tốc tu luyện ×${selRoot.speed}.`;
      $('btnStart').disabled=false; $('btnRoot').textContent='🥋 Đo lại linh căn';
      window.Sfx&&Sfx.level();
    });
    $('btnStart').addEventListener('click',()=>{
      const name=($('inpName').value||'Lâm Phong').trim()||'Lâm Phong';
      const st=G().makeState(name,selGender,selPath,selRoot);
      // gan ky nang mac dinh theo dao lo
      const firstAct=D().SKILLS.find(s=>s.path===selPath&&s.type==='C');
      if(firstAct) st.activeSkills=[firstAct.id];
      const firstPas=D().SKILLS.find(s=>s.path===selPath&&s.type==='B'&&s.realm<=1);
      if(firstPas) st.passiveSkills=[];
      G().startGame(st);
      G().saveGame();
    });
    if(G().hasSave()){
      $('btnContinue').classList.remove('hidden');
      $('btnContinue').addEventListener('click',()=>{
        const data=G().loadSave(); if(!data) return;
        // khong co _hpPct thi bat dau day mau
        G().startGame(data);
      });
    }
    // bat dau voi linh can mau neu chua do (de nguoi choi bam thang)
    selRoot=rollRoot();
    $('rootName').textContent=selRoot.name; $('rootEl').textContent='· '+selRoot.el;
    $('rootDesc').textContent=selRoot.desc+` Tốc tu luyện ×${selRoot.speed}. (Bấm Đo lại nếu muốn đổi vận)`;
    $('btnStart').disabled=false;
  }

  function init(){
    initCreate();
    document.querySelectorAll('#tabs button').forEach(b=>b.addEventListener('click',()=>openPanel(b.dataset.tab)));
    $('panelClose').addEventListener('click',closePanel);
    $('dialogNext').addEventListener('click',nextDialog);
    $('btnBreak2').addEventListener('click',openBreak);
    $('chkPhaCanh').addEventListener('change',openBreak);
    $('breakCancel').addEventListener('click',closeBreak);
    $('breakGo').addEventListener('click',()=>{
      const use=$('chkPhaCanh').checked;
      closeBreak();
      G().startBreakthrough(use);
    });
    $('btnMeditatePanel').addEventListener('click',()=>{ closePanel(); G().setMeditate(true); toast('Đang đả tọa… thả nút Tu / di chuyển để dừng','#7ec8ff'); setTimeout(()=>smallHint(),100); });
    function smallHint(){ toast('Giữ nút Tu ở góc phải dưới để tiếp tục đả tọa','#bfe9ff'); }
    $('btnReset').addEventListener('click',()=>{
      if(!confirm('Chơi mới? Tiến trình đã lưu sẽ bị xóa.')) return;
      G().clearSave(); location.reload();
    });
    window._soundOn=true;
  }
  return { init, toast, dialog, refreshHUD, refreshSkillButtons, updateQuestHUD, openPanel, closePanel, togglePanel, closeAll, openBreak, closeBreak, renderAll };
})();
