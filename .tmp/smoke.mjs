import { JSDOM, VirtualConsole } from 'jsdom';
import { createCanvas, Image as NImage } from '@napi-rs/canvas';
const ROOT = '/home/user/game-apk/game';
const NRC = Object.getPrototypeOf(createCanvas(2, 2).getContext('2d'));
const d0 = NRC.drawImage;
NRC.drawImage = function (im, ...a) { return d0.call(this, im && im.__nc ? im.__nc : im, ...a); };
class GImage extends NImage {
  set src(v) {
    const p = /^(https?:|data:)/.test(v) ? null : (v.startsWith('/') ? v : ROOT + '/' + v);
    try { super.src = p || ''; } catch (e) { }
    setTimeout(() => this.onload && this.onload(), 0);
  }
  get src() { return ''; }
}
process.on('unhandledRejection', e => { });
const vc = new VirtualConsole(); vc.on('jsdomError', e => { const m = String(e && e.message || e); if (!/Could not load|Not implemented/i.test(m)) console.log('[jsdom]', m.slice(0, 160)); });
const dom = await JSDOM.fromFile(ROOT + '/index.html', {
  virtualConsole: vc,
  runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true,
  beforeParse(w) {
    w.Image = GImage;
    w.HTMLCanvasElement.prototype.getContext = function (t) {
      if (t !== '2d') return null;
      if (!this.__nc) this.__nc = createCanvas(this.width || 1, this.height || 1);
      return this.__nc.getContext('2d');
    };
    w.document.fonts = { load: () => Promise.resolve([]) };
    w.fetch = () => Promise.reject(new Error('no fetch'));
    w.localStorage.setItem('x', '1');
  }
});
const g = dom.window;
await new Promise(r => setTimeout(r, 1200));
const T = (name, fn) => { try { const r = fn(); console.log((r === false ? 'FAIL ' : 'ok   ') + name + (r === false ? '' : ' → ' + JSON.stringify(r))); } catch (e) { console.log('FAIL ' + name + ' :: ' + e.message); } };
g.__e = null;
g.eval(`try{ G.resize(); G.start(G.newState('SamuraiBlue'),'start'); G.manual=true; }catch(e){ globalThis.__e = e.message; }`);
console.log('boot:', g.eval('globalThis.__e'), 'hasG:', g.eval('typeof G'), 'lvl:', g.eval('G.S && G.S.lvl'));
T('realm names', () => g.eval('[realmFull(1),realmFull(5),realmFull(12),realmFull(36),MAX_LEVEL]'));
T('isRealmEnd', () => g.eval('[isRealmEnd(3),isRealmEnd(4),stageIdx(3)]'));
T('exp gate', () => g.eval('(()=>{G.S.lvl=3;G.S.exp=0;G.gainExp(1e6);return [G.S.lvl,G.S.breakReady]})()'));
T('odds', () => g.eval('G.breakOdds()'));
T('breakThrough', () => g.eval('(()=>{G.breakThrough(7);return [G.S.lvl,realmFull(G.S.lvl),G.S.pin]})()'));
T('breakFail', () => g.eval('(()=>{G.S.dao=2;G.breakFail();return [G.S.dao]})()'));
T('hoanPhoi', () => g.eval('(()=>{G.S.coin=9999;G.S.inv.ore=99;const r=G.hoanPhoi("w_stick");return [r&&r.q,G.qName("w_stick").name]})()'));
T('quality calc', () => g.eval('(()=>{G.S.q={};G.calc();const a=G.st.atk;G.S.q={w_stick:4};G.calc();return [a,Math.round(G.st.atk)]})()'));
T('tier', () => g.eval('[tierOf(4),lvOf("Slime2")]'));
T('tab_me', () => g.eval('(()=>{G.S.breakReady=true;UI.menu("me");const h=document.querySelector("#layer .pane").innerHTML;return [h.includes("Đột phá"),h.includes("Khí vận"),h.includes(realmTitle(G.S.lvl))]})()'));
T('break window', () => g.eval('(()=>{UI.breakWindow();return [!!document.querySelector("#layer .bk"),!!document.querySelector("[data-kiep]")]})()'));
T('kiep game', () => g.eval('(()=>{document.querySelector("[data-kiep]").click();return [!!document.querySelector(".ktrack"),document.querySelectorAll(".kdots i").length]})()'));
T('kiep hit', () => g.eval('(()=>{for(let i=0;i<12;i++) UI.kiepHit(); return [document.querySelectorAll(".kdots i.on,.kdots i.no").length, !!document.querySelector(".kres").innerHTML]})()'));
T('bag hoan phoi', () => g.eval('(()=>{UI.menu("bag");return document.querySelector("#layer .pane").innerHTML.includes("Hoán Phôi")})()'));
T('dex tier', () => g.eval('(()=>{G.S.seen.Slime2=5;UI.menu("dex");return document.querySelector("#layer .pane").innerHTML.includes("bậc")})()'));
T('hud realm', () => g.eval('(()=>{G.S.lvl=14;UI.hud();return document.querySelector("#realm").textContent})()'));
