/* Âm thanh tổng hợp bằng Web Audio — không cần file nhạc */
window.SFX = (function(){
  let ctx = null;
  function ensure(){
    if(!ctx){ try{ ctx = new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} }
    if(ctx && ctx.state==='suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, slideTo, delay){
    if(!ensure()) return;
    const t = ctx.currentTime + (delay||0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type||'square'; o.frequency.setValueAtTime(freq, t);
    if(slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20,slideTo), t+dur);
    g.gain.setValueAtTime(vol||0.06, t);
    g.gain.exponentialRampToValueAtTime(0.001, t+dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t+dur+0.02);
  }
  function noise(dur, vol, freq){
    if(!ensure()) return;
    const t = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate*dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for(let i=0;i<len;i++) d[i]=Math.random()*2-1;
    const src = ctx.createBufferSource(); src.buffer=buf;
    const f = ctx.createBiquadFilter(); f.type='lowpass'; f.frequency.value=freq||800;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol||0.08,t);
    g.gain.exponentialRampToValueAtTime(0.001,t+dur);
    src.connect(f); f.connect(g); g.connect(ctx.destination); src.start(t);
  }
  return {
    unlock(){ ensure(); },
    hoe(){ noise(0.12,0.12,500); tone(140,0.1,'triangle',0.08,70); },
    water(){ noise(0.3,0.09,1600); },
    seed(){ tone(600,0.07,'square',0.05); tone(900,0.07,'square',0.05,null,0.06); },
    harvest(){ tone(523,0.09,'square',0.06); tone(659,0.09,'square',0.06,null,0.07); tone(784,0.14,'square',0.06,null,0.14); },
    chop(){ noise(0.08,0.14,900); tone(180,0.08,'triangle',0.1,90); },
    splash(){ noise(0.35,0.12,1200); tone(300,0.25,'sine',0.06,120); },
    bite(){ tone(880,0.1,'square',0.09); tone(1174,0.16,'square',0.09,null,0.09); },
    win(){ [523,659,784,1046].forEach((f,i)=>tone(f,0.16,'square',0.07,null,i*0.1)); },
    coin(){ tone(988,0.08,'square',0.06); tone(1319,0.2,'square',0.06,null,0.07); },
    pop(){ tone(400,0.08,'sine',0.09,800); },
    error(){ tone(220,0.15,'sawtooth',0.06,140); },
    levelup(){ [392,523,659,784,1046,1318].forEach((f,i)=>tone(f,0.18,'triangle',0.08,null,i*0.09)); },
    sleep(){ [659,587,523,440].forEach((f,i)=>tone(f,0.3,'sine',0.06,null,i*0.16)); },
    eat(){ noise(0.12,0.08,700); tone(300,0.1,'sine',0.06,500); },
  };
})();
