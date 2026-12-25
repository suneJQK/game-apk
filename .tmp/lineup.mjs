import { JSDOM, VirtualConsole } from 'jsdom';
import { createCanvas, loadImage, Image as NImage } from '@napi-rs/canvas';
import fs from 'node:fs';
// Chụp thử giao diện game không cần trình duyệt: jsdom + @napi-rs/canvas.
//   npm i jsdom @napi-rs/canvas
//   python3 -m http.server 8099 --directory game &
//   node tools/render/preview.mjs /tmp/lineup.png
const PORT = process.env.PORT || 8099, URLB = `http://127.0.0.1:${PORT}`;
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
        const url = v.startsWith('http') ? v : (process.env.ROOT || '.') + '/' + v.replace(/^\.?\//, '');
        loadImage(url).then(img => {
          Object.defineProperties(this, { width: { value: img.width, configurable: true }, height: { value: img.height, configurable: true } });
          this._nc = img; this.onload && this.onload();
        }).catch(e => { console.log('IMG-ERR', v, e.message); this.onerror && this.onerror(e); });
      }
    }
    window.Image = Img;
    window.AudioContext = undefined; window.webkitAudioContext = undefined;
    window.Audio = class { constructor() { this.volume = 1; } play() { return Promise.resolve(); } pause() { } addEventListener() { } };
    window.requestAnimationFrame = cb => setTimeout(() => cb(performance.now()), 16);
    window.matchMedia = () => ({ matches: false, addEventListener() { }, addListener() { } });
  },
});
await new Promise(r => setTimeout(r, 1200));
const w = dom.window;
for (let i = 0; i < 40; i++) { if (!w.eval('MANIFEST.filter(k => !IMG[k]).length')) break; await new Promise(r => setTimeout(r, 300)); }

// gom nhân vật + quái quanh người chơi để so tỉ lệ
const setup = `(() => {
  G.resize();
  G.start(G.newState('SamuraiBlue'), 'start');
  G.manual = true;
  G.weather = []; G.mobs = []; G.npcs = [];
  const put = (type, dx, dy) => { const m = new Mob(type, 5, [0,0,1,1]); m.x = G.P.x + dx; m.y = G.P.y + dy; m.st = 'idle'; m.tt = 99; m.noRespawn = true; G.mobs.push(m); return m; };
  put('Bear', 90, 0); put('Slime2', -90, 4); put('Snake3', -130, -30); put('Skeleton', 130, 24); put('TRex', 70, -60);
  const npc = (id, dx, dy) => { const n = { x: G.P.x + dx, y: G.P.y + dy, dir: 0, t: 0, char: id, name: id, mv: false }; G.npcs.push(n); return n; };
  npc('Villager2', -34, 4); npc('Woman', -34, 40); npc('Princess', 34, 44); npc('Master', 34, -24);
  return G.mobs.length + ' mobs / ' + G.npcs.length + ' npcs';
})()`;
try { console.log(w.eval(setup)); } catch (e) { console.log('SETUP-ERR', e.message); }
try { for (let i = 0; i < 20; i++) w.eval('G.step(1/60)'); } catch (e) { console.log('STEP-ERR', e.stack.split('\n').slice(0,3).join(' | ')); }
try { w.eval('G.render()'); } catch (e) { console.log('RENDER-ERR', e.stack.split('\n').slice(0,4).join(' | ')); }
const cv = w.document.querySelector('#game');
fs.writeFileSync(process.argv[2] || '/tmp/pv/lineup.png', cv._nc.toBuffer('image/png'));
console.log('wrote');
process.exit(0);
