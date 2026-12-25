import { JSDOM } from 'jsdom';
import { createCanvas, Image as NImage } from '@napi-rs/canvas';
import fs from 'fs';
const ROOT = '/home/user/game-apk/game';
const NRC = Object.getPrototypeOf(createCanvas(2, 2).getContext('2d'));
const d0 = NRC.drawImage;
NRC.drawImage = function (im, ...a) { try { return d0.call(this, im && im.__nc ? im.__nc : im, ...a); } catch (e) { return undefined; } };
class GImage extends NImage { set src(v) { const p = /^(https?:|data:)/.test(v) ? null : (v.startsWith('/') ? v : ROOT + '/' + v); try { super.src = p || ''; } catch (e) { } setTimeout(() => this.onload && this.onload(), 0); } get src() { return ''; } }
const html = fs.readFileSync(ROOT + '/index.html', 'utf8').replace(/<script[^>]*><\/script>/g, '');
const dom = new JSDOM(html, { url: 'http://localhost/', runScripts: 'outside-only', pretendToBeVisual: true });
const g = dom.window;
g.Image = GImage;
g.HTMLCanvasElement.prototype.getContext = function (t) { if (t !== '2d') return null; if (!this.__nc) this.__nc = createCanvas(this.width || 1, this.height || 1); return this.__nc.getContext('2d'); };
g.document.fonts = { load: () => Promise.resolve([]) };
g.requestAnimationFrame = cb => setTimeout(() => cb(g.performance.now()), 16);
g.cancelAnimationFrame = id => clearTimeout(id);
g.matchMedia = q => ({ matches: false, addEventListener() { }, removeEventListener() { }, addListener() { }, removeListener() { } });
g.fetch = () => Promise.reject(new Error('x'));
const files = ['js/data.js', 'js/maps.js', 'js/manifest.js', 'js/core.js', 'js/world.js', 'js/vfx.js', 'js/entities.js', 'js/bosses.js', 'js/skills.js', 'js/game.js', 'js/story.js', 'js/ui.js'];
let code = '';
for (const f of files) {
  let c = fs.readFileSync(ROOT + '/' + f, 'utf8');
  c = c.replace(/^'use strict';\s*/m, '').replace(/^class ([\w$]+)([^{]*)\{/gm, 'var $1 = class $2 {').replace(/^(const|let) /gm, 'var ');
  code += c + '\n;\n';
}
g.eval(`globalThis.matchMedia = q => ({matches:false,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}});
globalThis.requestAnimationFrame = cb => setTimeout(() => cb(performance.now()), 16);
globalThis.cancelAnimationFrame = id => clearTimeout(id);
globalThis.fetch = () => Promise.reject(new Error('x'));
document.fonts = { load: () => Promise.resolve([]) }; Element.prototype.scrollIntoView = function(){};`);
try { g.eval(code); console.log('loaded; G:', typeof g.G, 'UI:', typeof g.UI); }
catch (e) { console.log('LOAD ERROR:', e.message); }
globalThis.__g = g;
await import('./tests.mjs');
await import('./flow.mjs');
process.exit(0);
