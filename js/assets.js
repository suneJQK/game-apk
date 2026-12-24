/* Sprites: nap sheet anh tu assets/pixel-tu-tien/scaled/ + cat frame bang manifest.
   V2: toan bo render entity/tile bang pixel art that (thay ve ve bang code).
   Moi sheet co grid cols x rows, moi o = cw x ch (da scale san cỡ game). */
window.Sprites = (() => {
  const BASE = 'assets/pixel-tu-tien/scaled/';
  // key: {f: file, c: cols, r: rows, cw: cell w, ch: cell h}
  const SHEETS = {
    'hero-nam':    { f:'hero-nam.png',    c:4, r:4, cw:72, ch:72 },   // hang: xuong/trai/phai/len | cot: 4 khung di
    'hero-nu':     { f:'hero-nu.png',     c:4, r:4, cw:72, ch:72 },
    'hero-anim':   { f:'hero-anim.png',   c:4, r:4, cw:72, ch:72 },   // hang: huong | cot: windup/strike/follow/recover
    'npc':         { f:'npc.png',         c:4, r:4, cw:72, ch:72 },   // hang: truong lao/dan su/thuong nhan/de tu | cot: truoc/sau/trai/phai
    'dao-lu':      { f:'dao-lu.png',      c:3, r:5, cw:72, ch:72 },   // hang: kiem/dan/ma/phu/the | cot: truoc/nghieng/sau
    'yeu-thu-1':   { f:'yeu-thu-1.png',   c:4, r:4, cw:72, ch:72 },   // hang: heo/truc/lang/bang
    'yeu-thu-2':   { f:'yeu-thu-2.png',   c:4, r:5, cw:72, ch:72 },   // hang: hoa ma/khoi lo/binh/cung/thac
    'bosses':      { f:'bosses.png',      c:4, r:4, cw:96, ch:96 },   // hang: huyet nha/bang tam/ho phap/tam ma
    'boss-2':      { f:'boss-2.png',      c:4, r:4, cw:96, ch:96 },   // hang: trieu vo cuc/co thu/kiem linh/te tu
    'linh-thu':    { f:'linh-thu.png',    c:3, r:6, cw:64, ch:64 },   // hang: 6 thu cu | cot: truoc/nghieng/sau
    'linh-thu-2':  { f:'linh-thu-2.png',  c:3, r:4, cw:64, ch:64 },   // hang: bach ho/xe long/huyen vu/thien ma
    'ground':      { f:'ground.png',      c:8, r:4, cw:48, ch:48 },
    'biomes':      { f:'biomes.png',      c:8, r:4, cw:48, ch:48 },
    'biomes-2':    { f:'biomes-2.png',    c:8, r:4, cw:48, ch:48 },
    'instances':   { f:'instances.png',   c:8, r:4, cw:48, ch:48 },
    'props':       { f:'props.png',       c:4, r:2, cw:96, ch:96 },   // truc/cay/da/bo doan/den/linh thao/da thuc tinh/bien bao
    'buildings':   { f:'buildings.png',   c:3, r:2, cw:160, ch:160 }, // nha/dien/thap/cang/cua hang/cong da
    'icons':       { f:'icons.png',       c:8, r:4, cw:48, ch:48 },
    'skill-icons': { f:'skill-icons.png', c:8, r:4, cw:48, ch:48 },
    'dac-trung':   { f:'dac-trung.png',   c:5, r:2, cw:64, ch:64 },
    'vfx':         { f:'vfx.png',         c:4, r:2, cw:96, ch:96 },
    'loi-kiep':    { f:'loi-kiep.png',    c:4, r:2, cw:96, ch:96 },
    'the-luc':     { f:'the-luc.png',     c:4, r:1, cw:96, ch:192 },
  };
  // anh to (khong cat o) — dung lam background
  const FULL = {
    title:'assets/pixel-tu-tien/bg/title.png',
    parallax:'assets/pixel-tu-tien/bg/parallax.png',
    ending_bo:'assets/pixel-tu-tien/bg/ket-thuc-bo-thien.png',
    ending_nghiach:'assets/pixel-tu-tien/bg/ket-thuc-nghich-thien.png',
    ending_quykhu:'assets/pixel-tu-tien/bg/ket-thuc-quy-khu.png',
  };
  // icon trong panel: key -> [sheet, cellIndex]
  const ITEM_ICON = {
    hoi_nguyen:[0], tu_khi:[1], pha_canh:[2], thanh_tam:[3], ma_hach:[4], yeu_dan:[5],
    linh_thao:[8], bang_nguyen:[9],
    kiem_poi:[29], hon_pha:[30], thien_nghe:[28], phuc_mach:[1], bo_nguyen:[0], thien_tho:[2],
  };
  const PATH_ROW = { kiem:0, dan:1, the:3, phu:3 };

  const imgs = {}, fulls = {};
  let total = 0, done = 0;

  function load(onProgress){
    const keys = Object.keys(SHEETS);
    total = keys.length + Object.keys(FULL).length; done = 0;
    // moi nguoi choi chi can load xong truoc khi vao game; trong moi truong khong co Image (test) → bo qua
    if(typeof Image === 'undefined'){ done = total; onProgress && onProgress(1); return Promise.resolve(); }
    const bump = ()=>{ done++; onProgress && onProgress(done/total); };
    const jobs = [];
    for(const k of keys){
      jobs.push(new Promise(res=>{ const im=new Image(); im.onload=()=>{ imgs[k]=im; bump(); res(); }; im.onerror=()=>{ bump(); res(); }; im.src=BASE+SHEETS[k].f; }));
    }
    for(const k of Object.keys(FULL)){
      jobs.push(new Promise(res=>{ const im=new Image(); im.onload=()=>{ fulls[k]=im; bump(); res(); }; im.onerror=()=>{ bump(); res(); }; im.src=FULL[k]; }));
    }
    return Promise.all(jobs);
  }

  /* Ve 1 o: draw(ctx, sheetKey, cellIndex, dx, dy, dw?, dh?, flip?) — toa do dx,dy = goc tren trai */
  function draw(ctx, key, idx, dx, dy, dw, dh, flip){
    const sh = SHEETS[key], im = imgs[key];
    if(!sh || !im) return false;
    const col = idx % sh.c, row = (idx / sh.c) | 0;
    const sx = col * sh.cw, sy = row * sh.ch;
    const w = dw || sh.cw, h = dh || sh.ch;
    if(flip){
      ctx.save(); ctx.translate(dx + w, dy); ctx.scale(-1, 1);
      ctx.drawImage(im, sx, sy, sh.cw, sh.ch, 0, 0, w, h); ctx.restore();
    } else ctx.drawImage(im, sx, sy, sh.cw, sh.ch, dx, dy, w, h);
    return true;
  }
  /* Ve theo tam diem (dx,dy = tam) */
  function drawC(ctx, key, idx, cx, cy, dw, dh, flip){
    const sh = SHEETS[key]; if(!sh) return false;
    const w = dw || sh.cw, h = dh || sh.ch;
    return draw(ctx, key, idx, Math.round(cx - w/2), Math.round(cy - h), w, h, flip);
  }
  function cell(key, idx){ return SHEETS[key] ? idx : 0; }
  function size(key){ return SHEETS[key]; }
  function full(key){ return fulls[key] || null; }

  /* CSS background-position % cho icon 8x4 (dung trong ui.js) */
  function iconStyle(sheetKey, idx){
    const sh = SHEETS[sheetKey]; if(!sh) return '';
    const col = idx % sh.c, row = (idx / sh.c) | 0;
    const px = sh.c > 1 ? (col / (sh.c - 1)) * 100 : 0;
    const py = sh.r > 1 ? (row / (sh.r - 1)) * 100 : 0;
    return `background-image:url(${BASE}${sh.f});background-size:${sh.c * 100}% ${sh.r * 100}%;background-position:${px.toFixed(2)}% ${py.toFixed(2)}%;`;
  }
  function itemIcon(key){
    const m = ITEM_ICON[key]; if(!m) return iconStyle('icons', 0);
    return iconStyle('icons', m[0]);
  }
  function skillIcon(id, path){
    const row = PATH_ROW[path] ?? 0;
    let h = 0; for(let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
    return iconStyle('skill-icons', row * 8 + (h % 8));
  }

  return { SHEETS, FULL, load, draw, drawC, cell, size, full, iconStyle, itemIcon, skillIcon };
})();
/* Nạp sớm ngay khi trang mở (màn hình tiêu đề hiển thị trong lúc tải);
   môi trường không có Image (smoke-test Node) → load() tự resolve. */
if (typeof Image !== 'undefined') window.Sprites.load();
