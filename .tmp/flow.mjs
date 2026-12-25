const g = globalThis.__g;
const E = s => g.eval(s);
const wait = ms => new Promise(r => setTimeout(r, ms));
await wait(300);
E(`G.busy=0; G.S.lvl=7; G.S.exp=expNeed(7); G.S.breakReady=true; G.S.hp=G.st.hp; UI.menu('me');`);
let html = E(`document.querySelector('#layer .pane').innerHTML.includes('Đột phá')`);
console.log('nút Đột phá trong tab Nhân vật:', html);
E(`document.querySelector('[data-break]').click(); document.querySelector('[data-kiep]').click();`);
const n = E(`document.querySelectorAll('.kdots i').length`);
console.log('số đạo sét:', n);
for (let i = 0; i < n + 2; i++) { await wait(150); E('UI.kiepHit()'); }
await wait(200);
console.log('kết quả:', E(`document.querySelector('.kres') ? document.querySelector('.kres').textContent : 'none'`));
console.log('sau kiếp:', E(`[realmFull(G.S.lvl), G.S.breakReady, G.S.pin, G.S.dao, Math.round(G.S.exp)]`));
console.log('lỗi js:', E(`typeof G.P === 'object'`));
