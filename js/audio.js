/* Am thanh tong hop bang Web Audio API - khong can file MP3.
   Mau nhu repo Van Thien Luc: chuong dong, kiem kich, set bang song am. */
window.Sfx = (() => {
  let ctx = null, master = null, enabled = true;
  function ac(){
    if(!ctx){
      const AC = window.AudioContext || window.webkitAudioContext;
      if(!AC) return null;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.35; master.connect(ctx.destination);
    }
    if(ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur=0.15, type='triangle', vol=0.5, when=0, slideTo=null){
    if(!enabled) return; const c=ac(); if(!c) return;
    const t=c.currentTime+when, o=c.createOscillator(), g=c.createGain();
    o.type=type; o.frequency.setValueAtTime(freq,t);
    if(slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20,slideTo), t+dur);
    g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.001,t+dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t+dur+0.02);
  }
  function noise(dur=0.12, vol=0.4, freq=1200, when=0){
    if(!enabled) return; const c=ac(); if(!c) return;
    const t=c.currentTime+when, len=Math.floor(c.sampleRate*dur);
    const buf=c.createBuffer(1,len,c.sampleRate), d=buf.getChannelData(0);
    for(let i=0;i<len;i++) d[i]=(Math.random()*2-1)*(1-i/len);
    const src=c.createBufferSource(); src.buffer=buf;
    const f=c.createBiquadFilter(); f.type='bandpass'; f.frequency.value=freq;
    const g=c.createGain(); g.gain.value=vol;
    src.connect(f); f.connect(g); g.connect(master); src.start(t);
  }
  const penta = [523.25,587.33,659.25,783.99,880.0,1046.5]; // Do re mi sol la do
  let musicTimer=null, musicStep=0;
  return {
    setEnabled(v){ enabled=v; if(!v && musicTimer){clearInterval(musicTimer); musicTimer=null;} },
    unlock(){ ac(); },
    swing(){ noise(0.08,0.25,2600); },
    hit(){ noise(0.07,0.35,900); tone(180,0.06,'square',0.15,0,90); },
    crit(){ noise(0.1,0.4,3200); tone(880,0.12,'triangle',0.3,0,1760); },
    hurt(){ tone(140,0.15,'sawtooth',0.25,0,70); },
    pickup(){ tone(1046,0.1,'sine',0.3); tone(1568,0.14,'sine',0.25,0.06); },
    pill(){ tone(659,0.12,'sine',0.3); tone(784,0.12,'sine',0.3,0.09); tone(988,0.16,'sine',0.3,0.18); },
    level(){ penta.slice(0,5).forEach((f,i)=>tone(f,0.35,'triangle',0.3,i*0.09)); },
    breakthrough(){ penta.forEach((f,i)=>tone(f,0.5,'triangle',0.32,i*0.11)); tone(2093,0.6,'sine',0.2,0.6); },
    thunder(){ noise(0.5,0.7,300); tone(70,0.5,'sawtooth',0.4,0,35); },
    fire(){ noise(0.2,0.3,700); },
    ice(){ tone(1568,0.18,'sine',0.25,0,2093); noise(0.12,0.2,4000); },
    boss(){ tone(98,0.5,'sawtooth',0.4,0,65); tone(147,0.4,'sawtooth',0.3,0.15,98); },
    ui(){ tone(880,0.06,'sine',0.18); },
    pluck(note){ tone(note,0.5,'triangle',0.16); },
    startMusic(){
      if(musicTimer) return; ac();
      musicTimer=setInterval(()=>{
        if(!enabled) return;
        const seq=[0,-1,2,-1,3,2,1,-1,0,-1,2,4,3,2,1,-1];
        const idx=seq[musicStep % seq.length]; musicStep++;
        if(idx>=0) tone(penta[idx]/2, 0.8, 'triangle', 0.10);
        if(musicStep%8===0) tone(130.8,1.2,'sine',0.06);
      }, 620);
    },
    stopMusic(){ if(musicTimer){clearInterval(musicTimer); musicTimer=null;} }
  };
})();
