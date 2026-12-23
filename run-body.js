// 핏 런: 카메라 + 몸 인식 (index.html과 같은 도구·같은 기준) → 게임이 쓰는 입력 I 하나로 모음
const MP="https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3";
const MODELS=["https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task",
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task"];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const vid=document.getElementById("vid");
export const B={AR:4/3,camOn:false,camErr:"",state:"idle",info:"",err:"",fps:0,fake:null};
let stream=null,pl=null,lastVT=-1,lastTs=0,detN=0,detT0=0,lastDet=0;
export async function camStart(){
  if(B.camOn)return true;
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){B.camErr="none";return false;}
  try{
    stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:960},height:{ideal:720},facingMode:"user",frameRate:{ideal:30}},audio:false});
    vid.srcObject=stream;await vid.play().catch(()=>{});B.camOn=true;B.camErr="";
    const ar=()=>{if(vid.videoWidth&&vid.videoHeight)B.AR=vid.videoWidth/vid.videoHeight;};
    if(vid.readyState>=1)ar();else vid.addEventListener("loadedmetadata",ar,{once:true});
    poseInit();
  }catch(e){B.camOn=false;B.camErr=(e&&e.name)||"err";}
  return B.camOn;
}
export function camStop(){if(stream)for(const t of stream.getTracks())t.stop();stream=null;B.camOn=false;vid.srcObject=null;}
// 가벼운 모델 먼저: 내장 그래픽 노트북에서 재 보니 초당 50장면(정밀은 40). ?model=full 로 열면 정밀 모델
const MD=new URLSearchParams(location.search).get("model")==="full"?MODELS:[MODELS[1],MODELS[0]];
const count=()=>{const now=performance.now();detN++;if(now-detT0>1000){B.fps=detN*1000/(now-detT0);detN=0;detT0=now;}};
export async function poseInit(){
  if(B.state==="loading"||B.state==="ready")return;B.state="loading";
  try{
    const mp=await import(MP+"/vision_bundle.mjs"),fs=await mp.FilesetResolver.forVisionTasks(MP+"/wasm");
    const opt=(m,d)=>({baseOptions:{modelAssetPath:m,delegate:d},runningMode:"VIDEO",numPoses:1,minPoseDetectionConfidence:.5,minPosePresenceConfidence:.5,minTrackingConfidence:.5});
    const lim=(p,ms)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(new Error("timeout")),ms))]);let err=null;
    out:for(const m of MD)for(const d of["GPU","CPU"]){try{pl=await lim(mp.PoseLandmarker.createFromOptions(fs,opt(m,d)),40000);B.info=(m.includes("full")?"정밀":"가벼운")+" · "+d;break out;}catch(e){err=e;}}
    if(!pl)throw err;B.state="ready";
  }catch(e){B.state="fail";B.err=String(e&&e.message||e).slice(0,80);}
}
// 33점: 거울처럼 뒤집어 화면 왼쪽 = 내 왼쪽
export const L={X:new Float32Array(33),Y:new Float32Array(33),Z:new Float32Array(33),V:new Float32Array(33),t:-1e9};
function onLm(lm,now){
  const fresh=now-L.t>400,noVis=!lm.some(l=>l&&l.visibility>.05);
  for(let i=0;i<33;i++){const l=lm[i];if(!l)continue;const x=(1-l.x)*B.AR,y=l.y,z=(l.z||0)*B.AR;
    let v=noVis||l.visibility==null?1:l.visibility;if(l.x<-.02||l.x>1.02||l.y<-.02||l.y>1.02)v=Math.min(v,.2);
    const k=fresh?1:.7;L.X[i]+=(x-L.X[i])*k;L.Y[i]+=(y-L.Y[i])*k;L.Z[i]+=(z-L.Z[i])*(fresh?1:.45);L.V[i]=v;}
  L.t=now;
}
export function detect(now){
  if(B.fake){const p=B.fake(now);if(p)onLm(p,now);return;}
  if(!pl||!B.camOn||vid.readyState<2||vid.currentTime===lastVT||now-lastDet<38)return; // 초당 25번쯤이면 넉넉 (화면이 버벅이지 않게)
  lastVT=vid.currentTime;lastDet=now;let r=null;
  try{lastTs=Math.max(lastTs+1,Math.round(now));r=pl.detectForVideo(vid,lastTs);}catch(e){return;}
  count();
  if(r&&r.landmarks&&r.landmarks[0])onLm(r.landmarks[0],now);
}
export const F={vis:0,legs:0,sw:.2,shX:0,shY:0,hipX:0,hipY:0,noseY:0,torso:.3,q:1,qL:1,qR:1,energy:0};
export const CAL={R:1.25,cx:.66,hipY:.55,noseY:.15,ok:0};
// 게임 입력: dn 앉은 깊이, lx 옆으로 간 만큼(어깨너비), jump/punch 신호 시각, cad 초당 걸음, arm 팔 방향
export const I={dn:0,lx:0,up:0,jumpT:-9,pT:[-9,-9],cad:0,steps:0,punches:0,arm:[null,null],hand:[null,null],vis:0};
const S={leg:[0,0],pun:[0,0],air:0,st:[]};const prev=new Float32Array(14);let prevT=0;
const ang=(a,b,c)=>{const d=(i,j)=>[L.X[i]-L.X[j],L.Y[i]-L.Y[j],L.Z[i]-L.Z[j]],p=d(a,b),q=d(c,b),m=Math.hypot(...p)*Math.hypot(...q)||1;return Math.acos(clamp((p[0]*q[0]+p[1]*q[1]+p[2]*q[2])/m,-1,1))*57.3;};
export function resetInput(){Object.assign(I,{dn:0,lx:0,up:0,jumpT:-9,pT:[-9,-9],cad:0,steps:0,punches:0});S.st.length=0;S.leg=[0,0];S.pun=[0,0];S.air=0;}
export function read(now,T,loud){
  const{X,Y,Z,V}=L,v=i=>V[i]>.5;
  F.vis=now-L.t<700&&v(11)&&v(12)&&v(23)&&v(24);I.vis=F.vis;
  F.legs=F.vis&&v(25)&&v(26)&&Y[25]<1.01&&Y[26]<1.01;
  while(S.st.length&&T-S.st[0]>1.6)S.st.shift();I.cad=S.st.length/1.6;
  if(!F.vis)return;
  F.sw=Math.max(.03,Math.hypot(X[11]-X[12],Y[11]-Y[12]));F.shX=(X[11]+X[12])/2;F.shY=(Y[11]+Y[12])/2;F.hipX=(X[23]+X[24])/2;F.hipY=(Y[23]+Y[24])/2;F.noseY=Y[0];F.torso=Math.max(.05,F.hipY-F.shY);
  const th=CAL.R*F.sw;F.qL=(Y[25]-Y[23])/th;F.qR=(Y[26]-Y[24])/th;F.q=F.legs?(F.qL+F.qR)/2:1;
  if(F.legs){const c=F.q*CAL.R;if(c>CAL.R*.92)CAL.R+=(c-CAL.R)*(c>CAL.R?.05:.01);
    const lift=(CAL.hipY-F.hipY)/th;if(F.qL>.9&&F.qR>.9&&Math.abs(lift)<.1){CAL.hipY+=(F.hipY-CAL.hipY)*.03;CAL.noseY+=(F.noseY-CAL.noseY)*.03;}}
  // 앉기: 코와 엉덩이가 함께 내려가야 함 (고개만 숙이면 반만)
  const span=Math.max(.1,CAL.hipY-CAL.noseY),dn=(F.noseY-CAL.noseY)/span,dh=(F.hipY-CAL.hipY)/span;
  I.dn=clamp(Math.min(dn,dh+.14),0,.8);
  I.lx=((F.shX+F.hipX)/2-CAL.cx)/F.sw;CAL.cx+=(F.hipX-CAL.cx)*.0012;
  // 점프: 두 팔 번쩍(조용히) 또는 진짜로 뜸
  const wu=Math.max(Y[15],Y[16])<F.noseY-.01&&V[15]>.4&&V[16]>.4,lift=(CAL.hipY-F.hipY)/th,air=(loud&&lift>.14&&dn<-.03);
  if(wu||air){if(!S.air){S.air=1;I.jumpT=T;}}else if(Math.min(Y[15],Y[16])>F.shY-.02||(!wu&&loud&&lift<.05))S.air=0;
  // 걸음
  if(F.legs){const q=[F.qL,F.qR];for(let i=0;i<2;i++){if(!S.leg[i]){if(q[i]<.76&&q[1-i]>.84){S.leg[i]=1;I.steps++;S.st.push(T);}}else if(q[i]>.86)S.leg[i]=0;}}
  // 손·펀치 (0 = 화면 왼쪽 = 왼손)
  for(let i=0;i<2;i++){const s=11+i,e=13+i,w=15+i;if(V[w]<.35){I.hand[i]=null;I.arm[i]=null;continue;}
    const dx=X[w]-X[s],dy=Y[w]-Y[s],dz=Z[w]-Z[s],ext=Math.hypot(dx,dy,dz)/F.sw,up=Y[w]<F.shY+.5*F.torso&&Y[w]>F.noseY-.75*F.sw;
    I.hand[i]=[dx/F.sw,dy/F.sw,ext];I.arm[i]=Math.atan2(dy,dx);
    if(!S.pun[i]){if(ext>.95&&ang(s,e,w)>122&&up){S.pun[i]=1;I.pT[i]=T;I.punches++;}}else if(ext<.75||ang(s,e,w)<100||!up)S.pun[i]=0;}
  const J=[0,15,16,23,24,25,26],dt=Math.max(.016,(now-prevT)/1000);let s=0;for(let k=0;k<7;k++){const i=J[k];s+=Math.hypot(X[i]-prev[k*2],Y[i]-prev[k*2+1]);prev[k*2]=X[i];prev[k*2+1]=Y[i];}
  if(now-prevT<300)F.energy+=((s/F.sw)/dt-F.energy)*.1;prevT=now;
}
const BONES=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28]];
// 작은 거울
export function drawMe(cv,now,col,video){
  const g=cv.getContext("2d"),W=cv.width,H=cv.height;g.clearRect(0,0,W,H);let vw=W,vh=W/B.AR;if(vh>H){vh=H;vw=H*B.AR;}const ox=(W-vw)/2,oy=(H-vh)/2;
  if(video&&B.camOn&&vid.readyState>=2&&!B.fake){g.save();g.translate(ox+vw,oy);g.scale(-1,1);g.globalAlpha=.8;g.drawImage(vid,0,0,vw,vh);g.restore();}
  if(now-L.t<700)bones(g,i=>ox+L.X[i]/B.AR*vw,i=>oy+L.Y[i]*vh,F.sw/B.AR*vw,col,Math.max(5,vw*.018));
}
export function bones(g,px,py,sw,col,lw){
  g.lineCap=g.lineJoin="round";g.strokeStyle=g.fillStyle=col;g.lineWidth=lw;
  for(const[a,b]of BONES){if(L.V[a]<.4||L.V[b]<.4)continue;g.beginPath();g.moveTo(px(a),py(a));g.lineTo(px(b),py(b));g.stroke();}
  if(L.V[0]>.4){g.beginPath();g.arc(px(0),py(0),sw*.3,0,7);g.fill();}
}
// 몸 확인: 머리·무릎이 보이고 1.5초 가만히 → 기준 자세 저장
let okT=0,samp=[];
export function calReset(){okT=0;samp=[];}
export function calTick(now){
  if(!B.fake){if(!B.camOn)return{msg:B.camErr==="NotAllowedError"?"주소창 왼쪽에서 카메라를 허용해 주세요":B.camErr?"카메라를 켜지 못했어요":"카메라를 켜는 중"};
    if(B.state==="loading")return{msg:"몸 인식을 준비하는 중"};if(B.state==="fail")return{msg:"몸 인식을 불러오지 못했어요. 인터넷을 확인해 주세요"};}
  const v=i=>L.V[i]>.5,vis=now-L.t<700;let m="";
  if(!vis)m="화면 앞에 서 주세요";else if(!v(0)||L.Y[0]<.04)m="머리가 잘려요. 한 걸음 뒤로";else if(!v(25)||!v(26)||L.Y[25]>.97||L.Y[26]>.97)m="무릎까지 보이게 한 걸음 뒤로";
  else if(F.sw/B.AR>.42)m="조금만 뒤로";else if(F.sw/B.AR<.05)m="조금만 앞으로";else if(F.energy>6)m="가만히 서 볼까요";
  if(m){okT=0;samp=[];return{msg:m};}
  if(!okT)okT=now;samp.push([((L.Y[25]-L.Y[23])+(L.Y[26]-L.Y[24]))/2/F.sw,(F.shX+F.hipX)/2,F.hipY,F.noseY]);
  if(now-okT<1500)return{msg:"좋아요, 그대로"};
  const md=j=>samp.map(s=>s[j]).sort((a,b)=>a-b)[samp.length>>1];CAL.R=md(0);CAL.cx=md(1);CAL.hipY=md(2);CAL.noseY=md(3);CAL.ok=1;return{msg:"출발!",done:1};
}
