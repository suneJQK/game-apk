import { JSDOM, VirtualConsole } from 'jsdom';
import { createCanvas, loadImage, Image as NImage } from '@napi-rs/canvas';
import fs from 'node:fs';
const URLB='http://127.0.0.1:8099', ROOT='/home/user/game-apk/game';
const vc=new VirtualConsole(); vc.on('jsdomError',e=>console.log('ERR',String(e.message).split('\n')[0]));
const ctxProto=Object.getPrototypeOf(createCanvas(4,4).getContext('2d')); const origDraw=ctxProto.drawImage;
ctxProto.drawImage=function(img,...r){const real=img&&(img._nc||img._img)?(img._nc||img._img):img; if(!real||real.constructor.name==='Img')return; return origDraw.call(this,real,...r);};
const dom=await JSDOM.fromURL(`${URLB}/index.html`,{runScripts:'dangerously',resources:'usable',pretendToBeVisual:true,virtualConsole:vc,
 beforeParse(w){ const m=new WeakMap(); w.HTMLCanvasElement.prototype.getContext=function(t){ if(t!=='2d')return null; let c=m.get(this); if(!c){ const nc=createCanvas(Math.max(1,this.width|0),Math.max(1,this.height|0)); c=nc.getContext('2d'); Object.defineProperty(this,'_nc',{value:nc,configurable:true}); m.set(this,c);} return c;};
 class Img extends NImage{constructor(){super();this._src='';} get src(){return this._src;} set src(v){this._src=v; const clean=v.split('?')[0]; const url=clean.startsWith('http')?clean:ROOT+'/'+clean.replace(/^\.?\//,''); loadImage(url).then(i=>{Object.defineProperties(this,{width:{value:i.width,configurable:true},height:{value:i.height,configurable:true}}); this._nc=i; this.onload&&this.onload();}).catch(e=>this.onerror&&this.onerror(e));}}
 w.Image=Img; w.AudioContext=undefined; w.webkitAudioContext=undefined; w.Audio=class{constructor(){this.volume=1;}play(){return Promise.resolve();}pause(){}addEventListener(){}};
 w.requestAnimationFrame=cb=>setTimeout(()=>cb(performance.now()),16); w.matchMedia=()=>({matches:false,addEventListener(){},addListener(){}});}});
await new Promise(r=>setTimeout(r,900)); const w=dom.window;
for(let i=0;i<40;i++){ if(!w.eval('MANIFEST.filter(k=>!IMG[k]).length'))break; await new Promise(r=>setTimeout(r,250)); }
w.eval(`G.resize(); G.start(G.newState('SamuraiBlue'),'start'); G.manual=true; G.enter('village','start');`);
const shots = [['idle','G.P.atkT=0;G.P.poseT=0;G.P.hurtT=0;G.P.dead=false;G.P.moving=false;G.P.t=0.1;'],
               ['walk','G.P.moving=true;G.P.t=0.35;'],
               ['atk','G.P.atkT=.2;G.P.atkDur=.4;'],
               ['cast','G.P.poseT=.1;G.P.poseDur=.4;'],
               ['hurt','G.P.hurtT=.2;'],
               ['dead','G.P.dead=true;G.P.dieT=.4;']];
for (let i = 0; i < 5; i++) w.eval('G.step(1/60)');
for (const [name, js] of shots) {
  w.eval(js);
  w.eval('G.render()');
  fs.writeFileSync(`/tmp/pv/p_${name}.png`, w.document.querySelector('#game')._nc.toBuffer('image/png'));
}
console.log('frames', w.eval('CHAR_ROWS'), w.eval('[G.P.frame()]'));
process.exit(0);
