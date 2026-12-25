import { JSDOM, VirtualConsole } from 'jsdom';
import { createCanvas, loadImage, Image as NImage } from '@napi-rs/canvas';
import fs from 'node:fs';
const URLB = 'http://127.0.0.1:8099', ROOT = '/home/user/game-apk/game';
const vc = new VirtualConsole();
vc.on('jsdomError', e => console.log('JSDOM-ERR:', String(e.message).split('\n')[0]));
const ctxProto = Object.getPrototypeOf(createCanvas(4, 4).getContext('2d'));
const origDraw = ctxProto.drawImage;
ctxProto.drawImage = function (img, ...rest) {
  const real = img && (img._nc || img._img) ? (img._nc || img._img) : img;
  if (!real || real.constructor.name === 'Img') return;
  return origDraw.call(this, real, ...rest);
};
const dom = await JSDOM.fromURL(`${URLB}/index.html`, {
  runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, virtualConsole: vc,
  beforeParse(window) {
    const ctxMap = new WeakMap();
    window.HTMLCanvasElement.prototype.getContext = function (type) {
      if (type !== '2d') return null;
      let c = ctxMap.get(this);
      if (!c) {
        const nc = createCanvas(Math.max(1, this.width | 0), Math.max(1, this.height | 0));
        c = nc.getContext('2d');
        Object.defineProperty(this, '_nc', { value: nc, configurable: true });
        ctxMap.set(this, c);
      }
      return c;
    };
    class Img extends NImage {
      constructor() { super(); this._src = ''; this.onload = null; this.onerror = null; }
      get src() { return this._src; }
      set src(v) {
        this._src = v;
        const clean = v.split('?')[0];
        const url = clean.startsWith('http') ? clean : ROOT + '/' + clean.replace(/^\.?\//, '');
        loadImage(url).then(img => {
          Object.defineProperties(this, { width: { value: img.width, configurable: true }, height: { value: img.height, configurable: true } });
          this._nc = img; this.onload && this.onload();
        }).catch(e => { this.onerror && this.onerror(e); });
      }
    }
    window.Image = Img;
    window.AudioContext = undefined; window.webkitAudioContext = undefined;
    window.Audio = class { constructor() { this.volume = 1; } play() { return Promise.resolve(); } pause() { } addEventListener() { } };
    window.requestAnimationFrame = cb => setTimeout(() => cb(performance.now()), 16);
    window.matchMedia = () => ({ matches: false, addEventListener() { }, addListener() { } });
  },
});
await new Promise(r => setTimeout(r, 900));
const w = dom.window;
for (let i = 0; i < 40; i++) { if (!w.eval('MANIFEST.filter(k => !IMG[k]).length')) break; await new Promise(r => setTimeout(r, 250)); }
const hero = process.argv[3] || 'SamuraiBlue';
const look = process.argv[4] || '';
w.eval(`G.resize(); G.start(G.newState('${hero}'),'start'); G.manual=true; ${look ? `G.S.inv.o_${look}=1; G.S.eq.outfit='o_${look}'; G.calc();` : ''} G.enter('${process.argv[5]||'village'}','start'); G.P.x += ${+(process.env.SHOT_DX||4)}; G.P.y += ${+(process.env.SHOT_DY||-6)}; G.P.inv = 0; G.P.poseT = 0;`);
if (process.env.PLAIN_P) w.eval(`G.P.draw = function(g){ const im = G.look(), a = charFrame(im), FW = a[0], FH = a[1]; g.drawImage(IMG[im], (this.frame()[0])*FW, (this.frame()[1])*FH, FW, FH, Math.round(this.x-FW/2), Math.round(this.y+4-FH), FW, FH); };`);
if (process.env.NO_CLOUD) w.eval(`Vfx.cloudTex = () => { const c = document.createElement('canvas'); c.width = c.height = 1; return c; }`);
for (let i = 0; i < 40; i++) w.eval('G.step(1/60)');
w.eval('G.render()');
fs.writeFileSync(process.argv[2], w.document.querySelector('#game')._nc.toBuffer('image/png'));
console.log('wrote', process.argv[2]);
process.exit(0);
