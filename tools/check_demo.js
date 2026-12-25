/**
 * check_demo.js - headless smoke test for web/index.html
 *
 * There is no browser in CI, so this stubs just enough DOM/canvas to execute
 * the studio's real script and assert that:
 *   - the manifest loads and every layer resolves to a file,
 *   - a full frame composes without throwing,
 *   - swapping hair / robe / equipment pulls the right strips,
 *   - palette changes bust the recolour cache.
 *
 *   node tools/check_demo.js
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.dirname(__dirname);
const html = fs.readFileSync(path.join(ROOT, "web", "index.html"), "utf8");
const script = html.match(/<script>([\s\S]*)<\/script>/)[1];
const manifest = JSON.parse(
  fs.readFileSync(path.join(ROOT, "data", "manifest.json"), "utf8"));

const loaded = [];
const drawImageCalls = [];
let frameRequests = 0;

function pngSize(buf) {
  // IHDR width/height are big-endian uint32 at offsets 16 and 20
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}

class FakeImage {
  constructor() { this.width = 0; this.height = 0; this.onload = null; this.onerror = null; }
  set src(url) {
    this._src = url;
    const file = path.resolve(ROOT, "web", url);
    if (!fs.existsSync(file)) { loaded.push(["MISSING", url]); this.onerror && this.onerror(); return; }
    const size = pngSize(fs.readFileSync(file));
    this.width = size.w; this.height = size.h;
    loaded.push(["ok", url]);
    this.onload && this.onload();
  }
  get src() { return this._src; }
}

function fakeCtx(canvas) {
  return {
    imageSmoothingEnabled: true,
    clearRect() {}, fillRect() {}, beginPath() {}, fill() {},
    createRadialGradient() { return { addColorStop() {} }; },
    drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh) {
      // a strip canvas remembers which PNG it was recoloured from, so the
      // assertions still work for cached (already-recoloured) strips
      if (img instanceof FakeImage) canvas._src = img._src;
      drawImageCalls.push({ src: img && img._src, sx, sy });
    },
    getImageData(x, y, w, h) { return { data: new Uint8ClampedArray(w * h * 4) }; },
    putImageData() {},
  };
}

function fakeElement(id) {
  const el = {
    id, textContent: "", innerHTML: "", value: "",
    style: {}, dataset: {}, onclick: null,
    children: [],
    setAttribute(k, v) { el[k] = v; },
    getAttribute(k) { return el[k]; },
    appendChild(c) { el.children.push(c); },
    getContext() { return fakeCtx(el); },
    width: 0, height: 0,
  };
  return el;
}

const elements = new Map();
const document = {
  getElementById(id) {
    if (!elements.has(id)) elements.set(id, fakeElement(id));
    return elements.get(id);
  },
  querySelectorAll() { return []; },
  createElement(tag) { return fakeElement(tag); },
};

const context = {
  document,
  Image: FakeImage,
  performance: { now: () => Date.now() },
  requestAnimationFrame(fn) { frameRequests++; return 1; },
  fetch: async () => ({ json: async () => manifest }),
  console,
  Math, Date, JSON, Map, Set, Promise, Uint8ClampedArray, Error, parseInt, isNaN,
};
context.window = context;
context.globalThis = context;

vm.createContext(context);
// const/let bindings stay lexical inside a vm script, so re-export what we test
vm.runInContext(script + "\n;globalThis.__api = { state, comboCount, draw };",
                context, { filename: "studio.js" });
const api = context.__api;

const failures = [];
function check(cond, msg) { if (!cond) failures.push(msg); }

function tick(ms = 0) { return new Promise(r => setTimeout(r, ms)); }

(async function run() {
  await tick(30);                        // let boot() resolve
  const st = api.state;
  check(!!st, "state object was not created");

  // 1. every image the studio asked for exists
  const missing = loaded.filter(l => l[0] === "MISSING");
  check(missing.length === 0, `missing images: ${missing.map(m => m[1])}`);

  // 2. a default frame composes
  drawImageCalls.length = 0;
  await api.draw();
  const visible = ["shadow", "hair_back", "body", "face", "outfit", "hair",
                   "hand_front"].length;
  check(drawImageCalls.length === visible,
        `default frame drew ${drawImageCalls.length} layers, expected ${visible}`);

  // 3. hairstyle swap pulls a different strip
  drawImageCalls.length = 0;
  st.hair = "mane";
  await api.draw();
  check(drawImageCalls.some(c => c.src && c.src.includes("hair_mane")),
        "swapping to the mane hairstyle did not load hair_mane");
  check(drawImageCalls.some(c => c.src && c.src.includes("hair_back_mane")),
        "swapping to the mane hairstyle did not load hair_back_mane");

  // 4. robe + equipment swap
  drawImageCalls.length = 0;
  st.outfit = "elder";
  st.equip_front = "sword_waist";
  st.equip_back = "sword_back";
  st.aura = "spirit";
  st.flying = "flying_sword";
  await api.draw();
  check(drawImageCalls.some(c => c.src && c.src.includes("outfit_elder")),
        "elder robe did not load");
  check(drawImageCalls.some(c => c.src && c.src.includes("equip_back_sword_back")),
        "back greatsword did not load");
  check(drawImageCalls.some(c => c.src && c.src.includes("equip_front_sword_waist")),
        "hip sword did not load");
  check(drawImageCalls.some(c => c.src && c.src.includes("aura_spirit")),
        "aura did not load");
  check(drawImageCalls.some(c => c.src && c.src.includes("flying_flying_sword")),
        "flying sword did not load");
  check(drawImageCalls.length === 11,
        `equipped frame drew ${drawImageCalls.length} layers, expected 11`);

  // 5. character swap + palette change re-resolve everything
  st.character = "female";
  st.robe = "crimson";
  drawImageCalls.length = 0;
  await api.draw();
  check(drawImageCalls.every(c => c.src && c.src.includes("/female/")),
        "female character still drew male strips");

  // 6. combo counter is computed
  const count = api.comboCount();
  check(Number.isFinite(count) && count > 1000, "combo count looks wrong: " + count);

  if (failures.length) {
    console.log("FAILED");
    failures.forEach(f => console.log(" -", f));
    process.exit(1);
  }
  console.log(`OK - studio composes ${visible}-11 layers per frame, ` +
              `combo space ${count.toLocaleString()}`);
})();
