// Generative WebAudio: engine hum, wind, thermal chime, pickup/delivery stingers. No assets.
export class GameAudio{
  constructor(){this.ctx=null;this.muted=false;}
  ensure(){ if(this.ctx) { if(this.ctx.state==='suspended') this.ctx.resume(); return; }
    const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return;
    this.ctx=new AC();
    this.master=this.ctx.createGain(); this.master.gain.value=0.5; this.master.connect(this.ctx.destination);
    // Engine: sawtooth + lowpass, pitch follows throttle.
    this.engine=this.ctx.createOscillator(); this.engine.type='sawtooth'; this.engine.frequency.value=70;
    this.engineFilter=this.ctx.createBiquadFilter(); this.engineFilter.type='lowpass'; this.engineFilter.frequency.value=420;
    this.engineGain=this.ctx.createGain(); this.engineGain.gain.value=0.0;
    this.engine.connect(this.engineFilter).connect(this.engineGain).connect(this.master); this.engine.start();
    // Wind: filtered noise.
    const len=this.ctx.sampleRate*2, buf=this.ctx.createBuffer(1,len,this.ctx.sampleRate);
    const d=buf.getChannelData(0); for(let i=0;i<len;i++) d[i]=Math.random()*2-1;
    this.wind=this.ctx.createBufferSource(); this.wind.buffer=buf; this.wind.loop=true;
    this.windFilter=this.ctx.createBiquadFilter(); this.windFilter.type='bandpass'; this.windFilter.frequency.value=700;
    this.windGain=this.ctx.createGain(); this.windGain.gain.value=0.0;
    this.wind.connect(this.windFilter).connect(this.windGain).connect(this.master); this.wind.start();
  }
  update(w,flying){
    if(!this.ctx) return; const t=this.ctx.currentTime, p=w.plane;
    const eg=flying&&!this.muted?0.05+p.throttle*0.10:0;
    this.engineGain.gain.setTargetAtTime(eg,t,0.1);
    this.engine.frequency.setTargetAtTime(52+p.throttle*86+p.speed*0.22,t,0.1);
    this.windGain.gain.setTargetAtTime(flying&&!this.muted?clamp(p.speed/900,0.02,0.16)+(w.inStorm?0.12:0):0,t,0.15);
    this.windFilter.frequency.setTargetAtTime(500+p.speed*6,t,0.2);
  }
  tone(freq,dur=0.18,type='sine',vol=0.22,when=0){
    if(!this.ctx||this.muted) return; const t=this.ctx.currentTime+when;
    const o=this.ctx.createOscillator(),g=this.ctx.createGain();
    o.type=type;o.frequency.value=freq;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+0.02);
    g.gain.exponentialRampToValueAtTime(0.001,t+dur);
    o.connect(g).connect(this.master);o.start(t);o.stop(t+dur+0.05);
  }
  pickup(){[660,880,1320].forEach((f,i)=>this.tone(f,0.22,'triangle',0.24,i*0.09));}
  deliver(){[523,659,784,1046].forEach((f,i)=>this.tone(f,0.34,'triangle',0.26,i*0.12));}
  thermal(){this.tone(1174,0.3,'sine',0.14);this.tone(1568,0.36,'sine',0.11,0.1);}
  crash(){this.tone(90,0.7,'sawtooth',0.34);this.tone(55,0.9,'square',0.24,0.05);}
  click(){this.tone(840,0.07,'triangle',0.16);}
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
