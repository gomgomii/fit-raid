// 핏 런: 게임 흐름. 박자표(악보) → 장애물 → 몸으로 피했는지 → 화면·소리
import {T,World,thing,wallMesh,POSES,glove,boss,curve,THEME} from "./run-world.js";
import {arm,beat16,SX,M} from "./run-music.js";
import {B,L,F,CAL,I,camStart,camStop,detect,read,resetInput,drawMe,bones,calReset,calTick} from "./run-body.js";
const $=i=>document.getElementById(i),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k,R=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
/* ── 저장: 레이드·체이스와 같은 hf_v1 ── */
const KEY="hf_v1";const rd=()=>{try{const o=JSON.parse(localStorage.getItem(KEY)||"{}");return o&&typeof o==="object"&&!Array.isArray(o)?o:{};}catch(e){return{};}};
const wr=f=>{const o=rd();f(o);try{localStorage.setItem(KEY,JSON.stringify(o));return 1;}catch(e){return 0;}};
const okIn=(v,a,d)=>a.includes(v)?v:d,db0=rd(),o0=(db0.pov&&db0.pov.set)||{};
const SET={course:okIn(+o0.course,[4,7,10],4),lvl:okIn(+o0.lvl,[1,2,3],2),mode:okIn(o0.mode,["quiet","loud"],"quiet"),snd:o0.snd===0?0:1,voice:o0.voice===0?0:1};
const saveSet=()=>wr(o=>{o.pov=Object.assign({},o.pov,{set:{...SET}});});
const dkey=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");};
function say(t){if(!SET.voice||!window.speechSynthesis||demo)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang="ko-KR";u.rate=1.35;speechSynthesis.speak(u);}catch(e){}}

/* ── 악보 ── */
const COURSE={4:["city","neon","lava"],7:["city","beach","snow","neon","lava"],10:["city","beach","snow","neon","beach","neon","lava"]};
const TITLE={city:["아침 도시","제자리에서 달려요"],beach:["노을 바닷가","파도보다 빠르게"],snow:["눈 덮인 산","미끄러지지 말고"],neon:["네온의 밤","박자가 빨라져요"],lava:["용암 성","소파 대마왕이 길을 막았다!"]};
// 16박 한 마디 묶음: 글자+박. J 넘기 D 숙이기 L/R 비키기 P/Q 왼손/오른손 펀치 W 벽 구멍 c 동전
const PH={run:"c0 c4 c8 c12",jump:"J4 J8 J12",duck:"D4 D8 D12",side:"L2 R6 L10 R14",jd:"J2 D6 J10 D14",
  punch:"P0 Q2 P4 Q6 P8 Q9 P10 Q11 c14",box:"P0 Q1 P2 D5 Q8 P9 Q10 D13",wall:"c0 W7 W14",wj:"J1 W8 J12",mix1:"L2 J6 R10 D14",mix2:"P0 Q2 J5 L9 R12 c14",mix3:"D2 D4 J7 P10 Q11 P12 Q13",mix4:"R1 L4 R7 D10 J13",
  b1:"P2 Q4 P6 D10 J14",b2:"Q1 P3 L6 R9 Q12 P14",b3:"P0 Q1 P2 Q3 D7 P10 Q11 J14",b4:"J2 P5 Q7 D10 P13 Q14"};
const FIRST=["run","jump","duck","jd","side","mix1","punch","mix2"];
function chart(course,lvl){
  const ths=COURSE[course],st=[];let t=3.2;
  ths.forEach((th,i)=>{const last=i===ths.length-1,bpm=[0,120,128,134][lvl]+Math.min(i,4)*4,sp=60/bpm,v=[0,12,14,16.5][lvl]+Math.min(i,4)*1.1,ev=[];
    const n=last?6:8,seq=[];if(i===0)seq.push(...FIRST);else if(last)for(let k=0;k<n;k++)seq.push(["b1","b2","b3","b4"][k%4]);
    else{const mustW=[1,4,6],pool=["punch","box","mix1","mix2","mix3","mix4","jd","side"].sort(()=>Math.random()-.5);for(let k=0;k<n;k++)seq.push(k===0&&i===1?"wall":mustW.includes(k)?(Math.random()<.5?"wall":"wj"):pool[k%pool.length]);}
    let gap=-9;seq.forEach((p,k)=>PH[p].split(" ").forEach(x=>{const c=x[0],b=8+k*16+ +x.slice(1);if(lvl===1&&c!=="c"&&c!=="W"){const g=c==="P"||c==="Q"?2:4;if(b-gap<g||(i===0&&k<4&&x.slice(1)==="8"))return;}if(c!=="c")gap=b;ev.push({b,k:c});
      if(lvl===3&&(c==="J"||c==="D")&&i>0&&Math.random()<.3&&!PH[p].includes(" "+"JDLRPQW".split("").find(z=>PH[p].includes(z+(+x.slice(1)+2)))))ev.push({b:b+2,k:c==="J"?"D":"J"});}));
    const s0=8+n*16,s1=s0+16,end=last?s1+16:s1+8;
    st.push({th,i,last,bpm,sp,v,t0:t,sA:t+s0*sp,sB:t+s1*sp,t1:t+end*sp,ev:ev.sort((a,b)=>a.b-b.b).filter((e,j,a)=>!j||e.b!==a[j-1].b).map(e=>({k:e.k,ta:t+e.b*sp}))});t+=end*sp;});
  return{st,t1:t,cool:20};
}
/* ── 그림 신호 (몸짓 그림 하나 + 낱말 하나) ── */
const CV=$("cv"),W=new World(CV);const COL={J:"#ff7a35",D:"#9d63ff",L:"#2fa4ff",R:"#2fa4ff",P:"#ff3f94",Q:"#ff3f94",W:"#17c07a",run:"#ffb400",breath:"#4fb7d8"};
const FIGS={J:q=>({y:-.16,a:[-120,-60],l:[125,55]}),J2:q=>({y:.1,a:[-124,-56],l:[108,72],up:q}),D:q=>({y:.3,a:[150,30],l:[160,20],s:.62}),L:q=>({x:-.2,lean:-.22,a:[190,40],l:[130,70]}),R:q=>({x:.2,lean:.22,a:[140,-10],l:[110,50]}),P:q=>({a:[180,60],l:[110,70]}),Q:q=>({a:[120,0],l:[110,70]}),run:q=>({run:q>0?1:-1})};
function icon(k,ring,pose){const c=$("sign").firstElementChild,g=c.getContext("2d");g.clearRect(0,0,320,320);const col=COL[k==="J2"?"J":k]||COL.run;g.fillStyle=col;g.beginPath();g.arc(160,160,132,0,7);g.fill();
  g.lineWidth=16;g.strokeStyle="rgba(255,255,255,.35)";g.beginPath();g.arc(160,160,148,0,7);g.stroke();g.strokeStyle="#fff";g.beginPath();g.arc(160,160,148,-1.571,-1.571+6.283*clamp(ring,0,1));g.stroke();
  const q=Math.sin(performance.now()/90),f=pose?{a:pose.a.map(x=>x*57.3),l:pose.sq?[155,25]:[100,80],s:pose.sq?.7:1,y:pose.sq?.2:0}:(FIGS[k]||FIGS.run)(q),S=120,x=160+(f.x||0)*S,y=160+(f.y||0)*S,ln=(f.lean||0)*S,sc=f.s||1;
  g.strokeStyle=g.fillStyle="#fff";g.lineWidth=21;g.lineCap=g.lineJoin="round";const hx=x,hy=y+.2*S,sx=x+ln,sy=y-.28*S;const ray=(x0,y0,d,l)=>{const r=d*Math.PI/180;g.moveTo(x0,y0);g.lineTo(x0+Math.cos(r)*l,y0+Math.sin(r)*l);};
  if(f.run){const L1=(...p)=>{g.beginPath();p.forEach((v,i)=>g[i?"lineTo":"moveTo"](160+v[0],160+v[1]));g.stroke();},r=f.run>0;g.lineWidth=20;L1([10,-38],[-8,26]);
    L1([-8,26],r?[38,38]:[20,56],r?[30,82]:[4,92]);L1([-8,26],r?[-22,66]:[-30,58],r?[-66,72]:[-70,44]);L1([10,-34],r?[-28,-22]:[-20,-2],r?[-40,12]:[-50,-16]);L1([10,-34],r?[34,-4]:[42,-14],r?[66,-20]:[62,-46]);g.beginPath();g.arc(24,0,0,0,7);g.arc(182,90,21,0,7);g.fill();return;}
  if(f.up!=null){g.globalAlpha=.65;g.lineWidth=12;for(const sx of[-1,1]){const yy=150-f.up*8;g.beginPath();g.moveTo(160+sx*92-14,yy+14);g.lineTo(160+sx*92,yy);g.lineTo(160+sx*92+14,yy+14);g.stroke();}g.globalAlpha=1;g.lineWidth=21;}
  g.beginPath();g.moveTo(hx,hy);g.lineTo(sx,sy);ray(sx,sy+6,f.a[0],.52*S);ray(sx,sy+6,f.a[1],.52*S);if(f.r!=null){ray(hx,hy,90+42*f.r,.62*S);ray(hx,hy,90-42*f.r,.62*S);}else{ray(hx,hy,f.l[0],.62*S*sc);ray(hx,hy,f.l[1],.62*S*sc);if(sc<1){const r=.62*S*sc;g.moveTo(hx+Math.cos(f.l[0]/57.3)*r,hy+Math.sin(f.l[0]/57.3)*r);g.lineTo(hx+Math.cos(f.l[0]/57.3)*r+6,hy+r+20);g.moveTo(hx+Math.cos(f.l[1]/57.3)*r,hy+Math.sin(f.l[1]/57.3)*r);g.lineTo(hx+Math.cos(f.l[1]/57.3)*r-6,hy+r+20);}}g.stroke();
  g.beginPath();g.arc(sx+ln*.4,sy-.27*S,.17*S,0,7);g.fill();if(k==="P"||k==="Q"){const s=k==="P"?-1:1;g.beginPath();g.arc(sx+s*.6*S,sy+6,17,0,7);g.fill();}}
const word=k=>({J:SET.mode==="loud"?"점프!":"번쩍!",D:"숙여!",L:"왼쪽!",R:"오른쪽!",P:"왼손!",Q:"오른손!",W:"똑같이!",run:"달려!",hit:"마구 때려!",breath:"후우"})[k];
const TIP={J:SET.mode==="loud"?"":"",D:"무릎을 굽혀 쏙 앉아요",L:"옆으로 크게 한 걸음",R:"옆으로 크게 한 걸음",P:"공이 오는 쪽 주먹을 쭉!",Q:"공이 오는 쪽 주먹을 쭉!",W:"구멍과 똑같은 모양을 만들어요"};
const tipOf=k=>k==="J"?(SET.mode==="loud"?"폴짝 뛰어넘어요":"두 팔을 머리 위로 번쩍 들면 날아올라요"):TIP[k];
/* ── 판 ── */
let G=null,demo=true,paused=false,screen="home",speed=1;
const gl=[glove(),glove()];gl.forEach((m,i)=>{m.scale.x=i?-1:1;W.cam.add(m);});
const cam={x:0,y:1.62,vy:0,air:0,roll:0,fov:74,shake:0,bob:0};let punA=[0,0];
function start(isDemo){
  if(G)clear();demo=isDemo;resetInput();const ch=chart(isDemo?10:SET.course,isDemo?2:SET.lvl);
  G={...ch,t:0,dist:0,si:-1,ei:0,obj:[],coins:[],n16:-1,score:0,combo:0,best:0,ok:0,tot:0,coin:0,cad:0,kcal:0,seen:{},hist:{},bhp:100,boss:null,hits:0,end:0,v:14,reps:{J:0,D:0,L:0,R:0,P:0,W:0},pc:0,off:0,bossOut:0,sN:0};
  punA=[0,0];cam.air=0;cam.vy=0;$("bhp").style.display="none";$("combo").style.opacity=0;$("sign").style.opacity=0;$("tip").style.opacity=0;$("warn").style.display="none";setTheme(0);
  $("bar").innerHTML="<i></i>"+G.st.slice(1).map(s=>`<b style="left:${s.t0/G.t1*100}%"></b>`).join("");
}
function clear(){for(const o of G.obj)kill(o);for(const c of G.coins)W.sc.remove(c.m);if(G.boss)W.sc.remove(G.boss);G.obj=[];G.coins=[];}
function kill(o){W.sc.remove(o.m);if(o.m.userData.free)o.m.userData.free();}
function setTheme(i){G.si=i;const s=G.st[i];W.theme(s.th);G.ei=0;if(!demo){title(TITLE[s.th][0],TITLE[s.th][1]);if(i>0)say(TITLE[s.th][0]);}
  if(s.last){G.boss=boss();W.sc.add(G.boss);G.bx=0;SX.roar();if(!demo)$("bhp").style.display="block";}}
let tiT=0,popT=0,tipT=0;
function title(a,b){const e=$("title");e.firstElementChild.textContent=a;e.lastElementChild.textContent=b;tiT=2.8;}
function pop(t,c){const e=$("pop");e.textContent=t;e.style.color=c||"#fff";popT=.7;}
const NEAR=4.4; // 몇 초 앞부터 보이나
function spawn(e){
  if(e.k==="c"){const s=G.st[G.si],x=pick([-1,0,1]),a=Math.random()<.4;for(let i=0;i<5;i++)addCoin(e.ta+i*s.sp*.5,x*1.1,a?1.1+Math.sin(i/4*3.14)*1.1:1.15);return;}
  const o={k:e.k,ta:e.ta,st:0,got:0};
  if(e.k==="W"){let p;do p=pick(POSES);while(p===G.lp);G.lp=p;o.p=p;o.m=wallMesh(p,pick(["#17a86c","#1f8fe0","#f0592b","#d8348a"]));}
  else if(e.k==="P"||e.k==="Q"){o.m=thing(G.boss?"Q":"P");o.x=e.k==="P"?-.52:.52;}
  else o.m=thing(e.k);
  o.m.position.set(o.x||0,o.x?1.45:0,-200);W.sc.add(o.m);G.obj.push(o);
}
function addCoin(ta,x,y,wz){const m=thing("C");m.position.set(x,y,-200);W.sc.add(m);G.coins.push({m,ta,x,y,wz});}
const zOf=(ta)=>-(ta-G.t)*G.st[G.si].v;
/* 통과했나? 몸이 바로 그 순간 어디 있었는지로 봄 */
const need=()=>({D:[0,.2,.27,.36][SET.lvl],S:[0,.3,.36,.5][SET.lvl],A:[0,46,40,33][SET.lvl]/57.3});
function check(o,now){const n=need(),d=o.ta-G.t;
  if(demo)return d<.12;
  if(o.k==="J")return G.t-I.jumpT<.62&&I.jumpT>o.ta-.75;
  if(o.k==="D")return d<.34&&I.dn>n.D;
  if(o.k==="L")return d<.3&&I.lx<-n.S;if(o.k==="R")return d<.3&&I.lx>n.S;
  if(o.k==="P"||o.k==="Q"){const h=o.k==="P"?0:1;return[h,1-h].some(i=>I.pT[i]>o.ta-.36&&I.pT[i]!==G.used?.[i]);}
  if(o.k==="W")return d<1&&poseOK(o.p);return false;}
function poseOK(p){if(!I.vis)return false;const n=need();if(p.sq?I.dn<n.D*.75:I.dn>.3)return false;
  for(let i=0;i<2;i++){if(I.arm[i]==null||!I.hand[i]||Math.hypot(I.hand[i][0],I.hand[i][1])<.75)return false;let d=Math.abs(I.arm[i]-p.a[i])%6.2832;if(d>Math.PI)d=6.2832-d;if(d>n.A)return false;}return true;}
function good(o){
  o.st=1;G.ok++;G.combo++;G.best=Math.max(G.best,G.combo);const r=o.k==="Q"?"P":o.k;G.reps[r]=(G.reps[r]||0)+1;const pts=Math.round(100*(1+Math.min(G.combo,20)*.1));G.score+=pts;const s=G.st[G.si];
  if(o.k==="P"||o.k==="Q"){const h=o.k==="P"?0:1;G.used=[...I.pT];punA[h]=1;const p=o.m.position;kill(o);o.dead=1;W.burst(p.x,p.y,Math.max(p.z,-3.4),G.boss?["#b98cff","#ffd23d","#fff"]:["#ff3f94","#fff","#ffd23d"],20,1.1);SX.smash(G.combo,h?1:-1);cam.shake=.16;
    if(G.boss){G.bhp-=70/s.nP;G.bossHit=1;if(!demo)W.burst(G.boss.position.x,2.6,G.boss.position.z+1.5,["#ffd23d","#fff"],8);}}
  else if(o.k==="J"){if(demo)hop();SX.jump();W.burst(0,.3,-1.4,["#fff","#ffd23d"],6,.6);}
  else if(o.k==="D"){if(demo)G.dD=.55;SX.duck();}else if(o.k==="W"){SX.wall();W.burst(-1.6,2.2,-3,["#ffd23d","#fff","#17c07a"],16);W.burst(1.6,2.2,-3,["#ffd23d","#fff","#ff4fa3"],16);if(!demo)pop("딱 맞았다!","#fff");}
  else{SX.side(o.k==="L"?-1:1);}
  if(o.k!=="W"&&o.k!=="P"&&o.k!=="Q")SX.ok(G.combo);
  if(!demo&&(G.combo===10||G.combo===20||G.combo%30===0)){pop(G.combo===10?"불붙었다!":G.combo===20?"아무도 못 막아!":G.combo+" 연속!","#ffd23d");SX.portal();}
  cb();}
function bad(o){o.st=-1;G.combo=0;cb();if(o.k==="P"||o.k==="Q"){SX.crash();$("hurt").style.opacity=.6;cam.shake=.35;kill(o);o.dead=1;W.burst(o.x*.6,1.5,-1,["#ff3f94","#fff"],10);return;}
  SX.crash();cam.shake=.6;$("hurt").style.opacity=1;const c={J:["#ff6a2e","#fff"],D:["#8a4dff","#fff"],L:["#1f8fe0","#ffe14d"],R:["#1f8fe0","#ffe14d"],W:["#17a86c","#fff"]}[o.k];W.burst(0,o.k==="J"?.6:1.7,-1.6,c,34,1.3);kill(o);o.dead=1;}
function cb(){const e=$("combo");if(G.combo>=3&&!demo){e.innerHTML=G.combo+"<small>연속</small>";e.style.opacity=1;e.style.color=G.combo>=20?"#ff8ad8":G.combo>=10?"#ffd23d":"#fff";e.animate([{transform:"scale(1.28)"},{transform:"scale(1)"}],{duration:180});}else e.style.opacity=0;}
function hop(){if(cam.air<=0){cam.air=.74;}}
/* 한 걸음 */
function step(dt,now){
  G.t+=dt;const t=G.t;let s=G.st[G.si];
  // 다음 장 (문 통과)
  if(t>=s.t1&&G.si<G.st.length-1){flash();SX.portal();for(const o of G.obj)kill(o);G.obj=[];for(const c of G.coins)W.sc.remove(c.m);G.coins=[];setTheme(G.si+1);s=G.st[G.si];}
  s.nP??=Math.max(1,s.ev.filter(e=>e.k==="P"||e.k==="Q").length);
  const cool=t>=G.t1,sprint=!cool&&t>=s.sA&&t<s.sB,rush=s.last&&t>=s.sB&&t<G.t1;G.phase=cool?"cool":rush?"rush":sprint?"sprint":"run";
  // 음악: 16분음표마다 예약
  if(!demo){const base=t-s.t0+.12;if(!cool){const n=Math.floor(base/(s.sp/4));if(G.nS!==G.si){G.nS=G.si;G.n16=n-1;}while(G.n16<n){G.n16++;const at=s.t0+G.n16*s.sp/4-t;if(at>-.05&&s.t0+G.n16*s.sp/4<s.t1-.01)beat16(((G.n16%128)+128)%128,at,s.th,{lv:G.n16<0?0:G.combo>=10||sprint||rush?3:G.combo>=4||G.n16>128?2:1,sprint:sprint?(t-s.sA)/(s.sB-s.sA):0});}}
    else{const q=.2,n=Math.floor((t-G.t1+.12)/q);G.c16??=-1;while(G.c16<n){G.c16++;beat16(G.c16%64,G.t1+G.c16*q-t,"beach",{calm:1});}}}
  G.cad=lerp(G.cad,demo?2.4:I.cad,1-Math.pow(.05,dt));
  const eff=clamp(G.cad/2.4,0,1.25);G.v=lerp(G.v,cool?4.5:sprint?s.v*(.5+1.15*eff):rush?s.v*.7:s.v,1-Math.pow(.02,dt));G.dist+=G.v*dt;
  G.kcal+=(cool?2.5:3.2+5*Math.min(1,eff)+(I.dn>.2?1.5:0))*(rd0kg)*dt/3600;
  // 새로 나오기
  while(G.ei<s.ev.length&&s.ev[G.ei].ta-t<NEAR){const e=s.ev[G.ei++];if(e.ta-t>.5){spawn(e);}}
  if(sprint){if(t>(G.cN||0)){G.cN=t+.16;const x=Math.sin(G.sN++*.32)*1.2;if(s.sB-t>1)addCoin(0,x,1.15,G.dist+52);}}
  if(!s.last&&!s.gate&&!sprint&&t>s.sB){s.gate=1;const o={k:"gate",ta:s.t1,m:thing("gate"),st:9};W.sc.add(o.m);G.obj.push(o);}
  // 장애물
  let sign=null;
  for(const o of G.obj){const d=o.ta-t,z=-d*s.v;
    if(o.k==="P"||o.k==="Q"){const k=clamp(d/1.7,0,1);if(G.boss){const b=G.boss.position,q=clamp(d/1.5,0,1);if(d>1.5){o.m.visible=false;}else{o.m.visible=true;o.m.position.set(lerp(o.x,b.x,q),lerp(1.45,2.8,q)+Math.sin(q*3.14)*1.7,lerp(-1.2,b.z+1.5,q));}}else o.m.position.set(o.x+(o.x>0?1:-1)*k*1.6,1.45+Math.sin(k*3.14)*.8,z-1.2);o.m.rotation.x-=dt*6;o.m.rotation.z+=dt*3;}
    else o.m.position.z=z-(o.k==="W"?.4:0);
    if(o.k==="gate"){o.m.rotation.z=0;o.m.scale.setScalar(1+Math.sin(t*6)*.03);if(d<-.2)o.gone=1;continue;}
    if(o.k==="W"&&o.st>=0&&d<2.6)live(o,now);
    if(o.st===0){if(o.k==="W"){if(check(o,now))o.got+=dt;if(d<=0||(o.got>.12&&d<.05)){if(demo||o.got>.12)good(o);else if(d<-.22)bad(o);}}
      else if(check(o,now)){if(d<=(o.k==="P"||o.k==="Q"?.36:o.k==="J"?.1:.04))good(o);}else if(d<-.26)bad(o);
      if(o.st&&!o.cnt){o.cnt=1;G.tot++;}}
    if(!o.dead&&o.st===0&&d>-.1&&(!sign||o.ta<sign.ta))sign=o;
    if(!o.cue&&d<1.05&&o.st===0){o.cue=1;if(!demo){SX.cue({P:"PL",Q:"PR"}[o.k]||o.k);if(o.k!=="P"&&o.k!=="Q")say(word(o.k).replace("!",""));}}
    if(d<-.55)o.gone=1;}
  G.obj=G.obj.filter(o=>{if(o.gone&&!o.dead)kill(o);return!o.gone&&!o.dead;});
  // 동전
  for(const c of G.coins){const z=c.wz?-(c.wz-G.dist):-(c.ta-t)*s.v;c.m.position.z=z;c.m.rotation.y=t*4+(c.ta||c.wz);const near=z>-7,mag=near&&(eff>.45||demo);if(mag){c.m.position.x=lerp(c.m.position.x,cam.x,1-Math.pow(.004,dt));}
    if(z>-1.1){c.gone=1;if(Math.abs(c.m.position.x-cam.x)<.95){G.coin++;G.score+=10;SX.coin(G.coin);}}}
  G.coins=G.coins.filter(c=>{if(c.gone)W.sc.remove(c.m);return!c.gone;});
  if(G.boss)bossTick(dt,s,t,sprint,rush,cool);
  hud(dt,s,t,sprint,rush,cool,sign);
  // 카메라 = 내 몸
  if(!demo&&I.jumpT>(G.lj??-9)){G.lj=I.jumpT;hop();}
  cam.air=Math.max(0,cam.air-dt);const hopY=cam.air>0?Math.sin((1-cam.air/.74)*Math.PI)*1.5:0;G.dD=Math.max(0,(G.dD||0)-dt);let tx,ty;
  if(demo){const o=G.obj.find(o=>(o.k==="L"||o.k==="R")&&o.ta-t<.9);tx=o?(o.k==="L"?-1.7:1.7):0;const d=G.obj.find(o=>o.k==="D"&&o.ta-t<.35);ty=d||G.dD>.25?.95:1.62;const j=G.obj.find(o=>o.k==="J"&&o.ta-t<.36&&!o.h);if(j){j.h=1;hop();}}
  else{tx=clamp(I.lx*2.3,-2,2);ty=clamp(1.62-I.dn*1.75,.62,1.7);}
  const ox=cam.x;cam.x=lerp(cam.x,tx,1-Math.pow(demo?.01:.0004,dt));cam.y=lerp(cam.y,ty,1-Math.pow(demo?.002:.0002,dt));cam.bob+=dt*(cool?1:Math.max(1.1,G.cad))*Math.PI;const bw=cam.air>0?0:.03+.045*Math.min(1,eff);
  cam.shake=Math.max(0,cam.shake-dt*1.3);const sh=cam.shake*cam.shake*.5;cam.roll=lerp(cam.roll,-(cam.x-ox)/Math.max(dt,.001)*.022,.15);
  W.cam.position.set(cam.x+Math.sin(cam.bob)*bw*.6+R(-sh,sh),cam.y+hopY+Math.abs(Math.sin(cam.bob))*bw+R(-sh,sh),0);W.cam.rotation.set(-.035-(hopY*.05)-(1.62-cam.y)*-.05,0,cam.roll+R(-sh,sh)*.15);
  const wind=sprint?.45+.6*eff:cool?0:.3+.22*eff;cam.fov=lerp(cam.fov,(W.port?86:72)+wind*13,1-Math.pow(.05,dt));W.cam.fov=cam.fov;W.cam.updateProjectionMatrix();
  curve.x=lerp(curve.x,Math.sin(t*.21)*.0021+Math.sin(t*.083)*.0012,.02);curve.y=-.0011+Math.sin(t*.16)*.0007;
  // 주먹
  for(let i=0;i<2;i++){if(!demo&&I.pT[i]>G.t-.05&&!G["pa"+i]){punA[i]=1;G["pa"+i]=1;}if(G.t-I.pT[i]>.1)G["pa"+i]=0;punA[i]=Math.max(0,punA[i]-dt*5.5);
    const k=Math.sin(Math.min(1,punA[i])*Math.PI*.5),sd=i?1:-1,h=!demo&&I.vis?I.hand[i]:null,sw=Math.sin(cam.bob+(i?3.14:0))*.05*(1+eff);let x=sd*.33,y=-.4+sw,z=-.86+sw;
    if(h){x=sd*.3+clamp(h[0],-1.8,1.8)*.2;y=clamp(-.14-h[1]*.21,-.44,.46);z=-.86-clamp(h[2]-.5,0,.8)*.25;}
    const p=gl[i].position,q=1-Math.pow(.0002,dt);p.x=lerp(p.x,lerp(x,sd*.16,k),q);p.y=lerp(p.y,lerp(y,-.06,k),q);p.z=lerp(p.z,z-k*.75,q);gl[i].rotation.set(.42-k*.3,sd*.2,sd*.2);}
  W.update(dt,G.dist,G.v,wind);
  if(!demo){G.off=I.vis?0:G.off+dt;$("warn").style.display=G.off>1.6?"block":"none";if(G.off>1.6)$("warn").firstElementChild.textContent="몸이 안 보여요. 화면 앞으로!";}
  if(cool&&t>G.t1+G.cool)demo?start(true):finish();
}
function bossTick(dt,s,t,sprint,rush,cool){const b=G.boss,u=b.userData;G.bossHit=Math.max(0,(G.bossHit||0)-dt*4);
  if(G.bossOut){G.bossOut+=dt;b.position.y+=dt*9;b.position.z-=dt*34;b.rotation.x+=dt*5;b.rotation.y+=dt*7;b.visible=G.bossOut<2.2;return;}
  const tz=rush?-6.4:sprint?lerp(-19,-7,(t-s.sA)/(s.sB-s.sA)):-19;b.position.z=lerp(b.position.z||-60,tz,1-Math.pow(.05,dt));b.position.x=rush?Math.sin(t*2)*.25:Math.sin(t*.9)*2.1;b.position.y=Math.abs(Math.sin(t*Math.PI/s.sp))*.45;
  const h=G.bossHit;b.scale.set(1+h*.16,1-h*.2,1+h*.1);b.rotation.set(-h*.25,Math.sin(t*1.7)*.12,Math.sin(t*Math.PI/s.sp)*.05);u.p.position.x=clamp(cam.x*.1,-.2,.2);
  if(rush){const n=demo?0:I.punches-(G.pc||0);if(n>0){G.hits+=n;G.reps.P+=n;G.bhp-=n*3.5;G.bossHit=1;cam.shake=Math.max(cam.shake,.24);SX.smash(G.hits,G.hits%2?1:-1);W.burst(R(-1,1),R(1.6,3.4),-4.6,["#ffd23d","#fff","#b98cff"],10,1.2);G.score+=50*n;}
    if(demo&&G.bhp>0)G.bhp-=dt*20;if(G.bhp<=0){G.bossOut=.01;G.win=1;SX.win();cam.shake=.9;flash();W.burst(0,2.6,-5,["#ffd23d","#ff4fa3","#36d6ff","#fff","#b98cff"],150,1.9);if(!demo){pop("해치웠다!","#ffd23d");popT=2;say("해치웠다!");}G.score+=2000;}}
  if(cool&&!G.win){G.bossOut=.01;if(!demo){pop("소파 대마왕이 도망갔다!");popT=1.8;}}
  G.pc=I.punches;$("bhp").querySelector("i").style.width=clamp(G.bhp,0,100)+"%";}
function flash(){$("flash").style.opacity=1;}
/* 벽 구멍에 겹쳐 보이는 지금 내 모습 */
function live(o,now){const u=o.m.userData;if(now-(o.lv||0)<50||demo||!I.vis)return;o.lv=now;const g=u.c2.getContext("2d"),ok=poseOK(o.p);g.clearRect(0,0,512,512);const m=186,sc=.4/F.sw*m; // 어깨 너비 = 0.4m
  const base=512-1.42*m,shY=CAL.noseY+(F.shY-F.noseY);bones(g,i=>256+(L.X[i]-F.shX)*sc,i=>base+(L.Y[i]-shY)*sc,F.sw*sc,ok?"#ffe14d":"rgba(255,255,255,.92)",15);u.t2.needsUpdate=true;}
/* 화면 글자 */
function hud(dt,s,t,sprint,rush,cool,sign){
  const fade=(id,v,k=6)=>{const e=$(id),o=+e.style.opacity||0;const n=v>o?v:Math.max(v,o-dt*k);if(n!==o)e.style.opacity=n;};fade("flash",0,2);fade("hurt",0,2.6);
  if(demo)return;tiT-=dt;popT-=dt;tipT-=dt;$("title").style.opacity=clamp(Math.min(tiT*2,(2.8-tiT)*5),0,1);const p=$("pop");p.style.opacity=clamp(popT*4,0,1);p.style.transform=`scale(${1+Math.max(0,popT-.55)*2})`;$("tip").style.opacity=tipT>0?1:0;
  $("pts").textContent=G.score.toLocaleString();$("bar").firstElementChild.style.width=clamp(t/G.t1,0,1)*100+"%";
  let k=null,ring=0,w="";
  if(cool){k="breath";const q=((t-G.t1)%7)/7;ring=q<.5?q*2:2-q*2;w=q<.5?"들이쉬고":"내쉬고";}
  else if(rush&&!G.bossOut){k=Math.floor(t*4)%2?"P":"Q";ring=(G.t1-t)/(G.t1-s.sB);w=word("hit");}
  else if(sprint){k="run";ring=(s.sB-t)/(s.sB-s.sA);w=word("run");if(!G["sp"+G.si]){G["sp"+G.si]=1;say("달려!");}}
  else if(sign&&sign.ta-t<(sign.k==="W"?2.8:1.75)){k=sign.k;ring=(sign.ta-t)/(k==="W"?2.8:1.75);w=k==="W"?sign.p.n:word(k);if(!G.seen[k+(sign.ta|0)]){G.seen[k+(sign.ta|0)]=1;G.hist[k]=(G.hist[k]||0)+1;if(G.hist[k]<=2&&tipOf(k)){$("tip").textContent=tipOf(k);tipT=2.4;}}}
  else if(t<G.st[0].t0+9*G.st[0].sp){k="run";ring=1;w="달려!";}
  const e=$("sign");if(k){if(cool)drawBreath(ring);else icon(k==="J"&&SET.mode!=="loud"?"J2":k==="W"?"W":k,ring,k==="W"?sign.p:null);e.lastElementChild.textContent=w;e.style.opacity=1;}else e.style.opacity=0;const low=rush&&!cool;e.firstElementChild.style.display=low?"none":"";e.style.top=low?"auto":G.boss&&!cool?"80px":"46px";e.style.bottom=low?"6vh":"auto";
  if(cool){$("bhp").style.display="none";$("combo").style.opacity=0;}
}
function drawBreath(q){const g=$("sign").firstElementChild.getContext("2d");g.clearRect(0,0,320,320);g.fillStyle="rgba(255,255,255,.3)";g.beginPath();g.arc(160,160,150,0,7);g.fill();g.fillStyle="#fff";g.beginPath();g.arc(160,160,50+q*95,0,7);g.fill();}
/* ── 끝 ── */
const mine=()=>(rd().sessions||[]).filter(x=>x&&x.game==="pov"&&!x.part);
function finish(part){
  if(!G||demo)return;const g=G,sec=Math.round(g.t);if(window.speechSynthesis)speechSynthesis.cancel();if(part&&sec<45){home();return;}
  const same=mine().filter(x=>x.course===SET.course&&x.lvl===SET.lvl&&x.dmode===SET.mode),best=same.reduce((a,x)=>Math.max(a,x.score||0),0);
  const rec={game:"pov",t:Date.now(),d:dkey(),course:SET.course,mode:"pov-"+SET.mode,dmode:SET.mode,lvl:SET.lvl,sec,kcal:Math.round(g.kcal*10)/10,dist:Math.round(g.dist),dmg:Math.round(g.score/40),score:g.score,ok:g.ok,tot:g.tot,combo:g.best,coin:g.coin,steps:I.steps,boss:g.win?1:0,reps:g.reps};if(part)rec.part=1;
  wr(o=>{o.sessions=Array.isArray(o.sessions)?o.sessions:[];o.sessions.push(rec);if(o.sessions.length>800)o.sessions.splice(0,o.sessions.length-800);});
  const pc=g.tot?Math.round(g.ok/g.tot*100):0;$("rH").textContent=part?"여기까지!":g.win?"소파 대마왕 격파!":"완주!";
  $("rP").textContent=part?"":best&&g.score>best?"지금까지 중 가장 높은 점수예요":best?"가장 높은 점수까지 "+(best-g.score).toLocaleString()+"점":g.win?"첫 판부터 해냈어요":"마지막에 더 빨리 때리면 잡을 수 있어요";
  $("rB").innerHTML=[[g.score.toLocaleString(),"점수"],[pc+"%","피하고 부순 것"],[g.best,"최고 연속"],["약 "+Math.round(g.kcal),"kcal"]].map(a=>`<div><b>${a[0]}</b>${a[1]}</div>`).join("");
  wake(0);show("res");start(true);SX.win();}
/* ── 화면 바꾸기 ── */
function show(id){screen=id;for(const e of document.querySelectorAll(".lay"))e.classList.toggle("on",e.id===id||(id==="pauseL"&&e.id==="hud"));}
function home(){camStop();wake(0);show("home");start(true);menu();}
function menu(){for(const d of document.querySelectorAll(".opt"))for(const b of d.children){const on=String(SET[d.dataset.k])===b.dataset.v;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on);}
  $("snd").textContent=SET.snd?"소리 켜짐":"소리 꺼짐";$("voi").textContent=SET.voice?"말소리 켜짐":"말소리 꺼짐";M.on=SET.snd;const m=mine(),l=m[m.length-1];$("last").textContent=l?`지난번 ${(l.score||0).toLocaleString()}점 · 최고 ${Math.max(...m.map(x=>x.score||0)).toLocaleString()}점`:"";}
let wl=null;async function wake(on){try{if(on&&navigator.wakeLock)wl=await navigator.wakeLock.request("screen");else if(wl){wl.release();wl=null;}}catch(e){}}
let rd0kg=db0.kg>=30?db0.kg:60;
async function toCheck(){arm();SET.snd?M.on=1:M.on=0;calReset();ckDone=0;show("check");if(!B.fake)await camStart();}
let ckDone=0;function play(){start(false);show("hud");wake(1);rd0kg=rd().kg>=30?rd().kg:60;SX.count();setTimeout(()=>SX.count(1),900);}
for(const d of document.querySelectorAll(".opt"))d.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;SET[d.dataset.k]=d.dataset.k==="mode"?b.dataset.v:+b.dataset.v;saveSet();menu();});
$("go").onclick=toCheck;$("again").onclick=toCheck;$("ckBack").onclick=home;$("rHome").onclick=home;$("ckSkip").onclick=()=>{ckDone=1;play();};
$("snd").onclick=()=>{SET.snd=SET.snd?0:1;saveSet();menu();};$("voi").onclick=()=>{SET.voice=SET.voice?0:1;saveSet();menu();};
const pause=on=>{if(on&&screen==="hud"){paused=true;show("pauseL");if(window.speechSynthesis)speechSynthesis.cancel();}else if(!on&&screen==="pauseL"){paused=false;arm();G.n16+=0;show("hud");}};
$("pz").onclick=()=>pause(1);$("resume").onclick=()=>pause(0);$("stopB").onclick=()=>{paused=false;finish(1);if(screen!=="res")home();};
addEventListener("keydown",e=>{if(e.code==="Space"||e.key==="Escape"){if(screen==="hud"||screen==="pauseL"){e.preventDefault();pause(screen==="hud");}}});
document.addEventListener("visibilitychange",()=>{if(document.hidden)pause(1);});addEventListener("resize",()=>W.resize());
/* ── 큰 고리 ── */
let last=performance.now(),slow=0,meT=0;
function loop(now){requestAnimationFrame(loop);const rdt=Math.min(.1,(now-last)/1000);last=now;
  if(screen==="check"||screen==="hud"){detect(now);read(now,G&&!demo?G.t:now/1000,SET.mode==="loud");}
  if(screen==="check"){const c=calTick(now);if(!ckDone){$("ckMsg").textContent=c.msg;$("ckStat").textContent=B.state==="ready"&&!B.fake?`몸 인식 ${B.info} · 초당 ${Math.round(B.fps)}번`:B.err;}drawMe($("ckCv"),now,"#ffd23d",1);if(c.done&&!ckDone){ckDone=1;setTimeout(()=>{if(screen==="check")play();},500);}}
  if(screen==="hud"&&now-meT>60){meT=now;drawMe($("me"),now,"#fff",0);}
  if(!paused){let d=rdt*speed;while(d>1e-4){const s=Math.min(d,.034);step(s,now);d-=s;}W.render();}
  // 느린 기기: 선명도를 조금 낮춰 부드럽게
  slow=lerp(slow,rdt,.03);if(slow>.03&&W.pr>.7&&now-(loop.t||0)>3000){loop.t=now;W.pr=Math.max(.7,W.pr-.2);W.r.setPixelRatio(W.pr);W.resize();}
}
start(true);menu();requestAnimationFrame(loop);
window.__run={get G(){return G;},get demo(){return demo;},get screen(){return screen;},I,F,L,CAL,B,SET,W,cam,POSES,play,toCheck,start,poseOK,jump(i){if(i>0){for(const o of G.obj)o.gone=1;G.t=G.st[i-1].t1-.01;G.si=i-1;G.ei=1e9;}},set speed(v){speed=v;},get ms(){return slow*1000;}};
