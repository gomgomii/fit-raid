// 핏 런: 음악. 게임 시계 t를 따라 박자마다 소리를 예약 → 장애물이 늘 박자에 맞춰 옴
let ac=null,out=null,rev=null,nz=null;export const M={on:1};
export function arm(){if(!ac){try{ac=new(window.AudioContext||window.webkitAudioContext)();const c=ac.createDynamicsCompressor();c.threshold.value=-16;c.ratio.value=5;out=ac.createGain();out.gain.value=.75;out.connect(c);c.connect(ac.destination);
    const d=ac.createDelay(1),f=ac.createGain(),w=ac.createGain();d.delayTime.value=.33;f.gain.value=.32;w.gain.value=.24;rev=ac.createGain();rev.connect(d);d.connect(f);f.connect(d);d.connect(w);w.connect(out);
    nz=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const a=nz.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;}catch(e){ac=null;}}
  if(ac&&ac.state==="suspended")ac.resume();}
const hz=n=>440*Math.pow(2,(n-69)/12);
function osc(type,f,at,d,vol,o={}){if(!ac||!M.on)return;const t=ac.currentTime+Math.max(0,at),s=ac.createOscillator(),g=ac.createGain();s.type=type;s.frequency.setValueAtTime(f,t);if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,t+(o.sw||d));
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+(o.a||.004));g.gain.exponentialRampToValueAtTime(.0008,t+d);let n=s;
  if(o.lp){const l=ac.createBiquadFilter();l.type="lowpass";l.Q.value=o.q||4;l.frequency.setValueAtTime(o.lp,t);l.frequency.exponentialRampToValueAtTime(Math.max(120,o.lp*.3),t+d);n.connect(l);n=l;}
  n.connect(g);let e=g;if(o.pan){const p=ac.createStereoPanner();p.pan.value=o.pan;g.connect(p);e=p;}e.connect(out);if(o.wet)e.connect(rev);s.start(t);s.stop(t+d+.05);}
function noise(at,d,vol,hp,o={}){if(!ac||!M.on)return;const t=ac.currentTime+Math.max(0,at),s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nz;f.type=o.bp?"bandpass":"highpass";f.frequency.setValueAtTime(hp,t);if(o.to)f.frequency.exponentialRampToValueAtTime(o.to,t+d);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(f);f.connect(g);g.connect(out);if(o.wet)g.connect(rev);s.start(t,Math.random()*.5);s.stop(t+d+.02);}
// 곡: 화음 진행 + 가락 (장마다 다름)
const SONGS={city:{ch:[[60,64,67],[67,71,74],[69,72,76],[65,69,72]],mel:[7,9,7,4,2,4,7,-1,9,11,9,7,4,2,4,-1],key:72},
  beach:{ch:[[62,65,69],[67,70,74],[60,64,67],[65,69,72]],mel:[9,-1,7,9,12,-1,9,7,5,-1,7,9,7,5,2,-1],key:72},
  snow:{ch:[[65,69,72],[67,71,74],[64,67,71],[69,72,76]],mel:[4,7,12,11,7,-1,4,7,9,7,4,2,4,-1,7,-1],key:72},
  neon:{ch:[[57,60,64],[53,57,60],[60,64,67],[55,59,62]],mel:[9,-1,9,12,-1,16,14,12,9,-1,7,9,-1,4,7,-1],key:72},
  lava:{ch:[[57,60,64],[57,60,65],[53,57,60],[56,59,64]],mel:[9,9,-1,12,9,-1,8,9,-1,9,14,12,11,8,-1,4],key:72}};
export function beat16(n,at,song,o){ // n = 16분음표 번호, o:{lv 음악 두께 0~3, sprint, calm}
  const S=SONGS[song],bar=Math.floor(n/16),s=n%16,c=S.ch[bar%4],root=c[0]-24;
  if(o.calm){if(s===0)c.forEach((k,i)=>osc("triangle",hz(k),at+i*.05,2.6,.09,{a:.3,wet:1}));if(s%8===4)osc("sine",hz(c[(bar+s/4)%3|0]+12),at,1.2,.07,{wet:1});return;}
  if(s%4===0)osc("sine",150,at,.24,.62,{to:44,sw:.11});
  if(s===4||s===12){noise(at,.15,.2,1500,{wet:1});osc("triangle",210,at,.09,.13,{to:120});}
  if(s%4===2)noise(at,.05,.1,8000);if(o.lv>0&&s%2===1)noise(at,.025,.04,9500);
  if(s%4===2||(o.lv>1&&s%4===3))osc("sawtooth",hz(root+(s===14?7:0)),at,.17,.2,{lp:900,q:7});
  if(o.lv>0&&(s===0||s===3||s===6||s===10||s===12))c.forEach((k,i)=>osc("sawtooth",hz(k),at,.16,.042,{lp:2600,pan:(i-1)*.5,wet:1}));
  if(o.lv>1&&s%2===0){const m=S.mel[(s/2+(bar%2)*8)];if(m>=0)osc("square",hz(S.key+m-12),at,.2,.06,{lp:3800,wet:1});}
  if(o.lv>2){const k=c[(n*2)%3]+12+(s%4===3?12:0);osc("triangle",hz(k),at,.1,.07,{pan:s%2?.6:-.6,wet:1});}
  if(o.sprint&&(s%2===0||o.sprint>.6))noise(at,.05,.05+.1*o.sprint,2400);
  if(bar%8===0&&s===0)noise(at,1.4,.12,5000,{wet:1});
}
export const SX={
  jump(){osc("sine",300,0,.3,.22,{to:980});},duck(){osc("triangle",700,0,.26,.2,{to:170});},side(p){noise(0,.24,.16,700,{bp:1,to:3200});osc("sine",520,0,.14,.12,{pan:p*.7,to:820});},
  smash(n,p){noise(0,.2,.36,500,{to:4000});osc("square",190,0,.14,.26,{to:52});osc("triangle",hz(76+[0,2,4,7,9][n%5]+(n%10>4?12:0)),.02,.22,.2,{pan:p*.5,wet:1});},
  coin(n){osc("square",hz(83+[0,2,4,7,9,12][n%6]),0,.09,.05);osc("square",hz(88+[0,2,4,7,9,12][n%6]),.045,.13,.045);},
  ok(n){osc("triangle",hz(72+[0,2,4,7,9][n%5]+12*Math.min(1,Math.floor(n/5)%2)),0,.2,.16,{wet:1});},wall(){[0,4,7,12].forEach((k,i)=>osc("triangle",hz(76+k),i*.05,.3,.15,{wet:1}));noise(0,.5,.16,1200,{to:7000});},
  crash(){noise(0,.4,.42,160,{to:900});osc("sawtooth",130,0,.36,.26,{to:36,lp:900});},portal(){noise(0,.9,.24,400,{to:9000,wet:1});[0,7,12,19,24].forEach((k,i)=>osc("triangle",hz(64+k),i*.06,.5,.13,{wet:1}));},
  cue(k){const p=k==="L"||k==="PL"?-.8:k==="R"||k==="PR"?.8:0;osc("square",hz(k==="J"?88:k==="D"?76:83),0,.06,.06,{pan:p});},roar(){osc("sawtooth",150,0,.9,.32,{to:46,lp:1100});osc("sawtooth",97,.04,.9,.26,{to:40,lp:800});},
  win(){[0,4,7,12,16,19,24].forEach((k,i)=>osc("triangle",hz(67+k),i*.09,.5,.2,{wet:1}));},count(l){osc("square",l?1046:523,0,l?.4:.12,.13,{wet:1});}};
