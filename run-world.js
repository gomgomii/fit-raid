// 핏 런: 3D 세상 (길이 휘어지는 로우폴리). 카메라는 z=0에 있고 세상이 다가옴
import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
export {T};
const U={c:{value:new T.Vector2(0,-.0012)}};export const curve=U.c.value;
const PV=`vec4 mvPosition=vec4(transformed,1.);
#ifdef USE_INSTANCING
mvPosition=instanceMatrix*mvPosition;
#endif
mvPosition=modelViewMatrix*mvPosition;float cz=min(0.,mvPosition.z);mvPosition.xy+=uC*cz*cz;gl_Position=projectionMatrix*mvPosition;`;
export function bend(m){m.onBeforeCompile=s=>{s.uniforms.uC=U.c;s.vertexShader="uniform vec2 uC;\n"+s.vertexShader.replace("#include <project_vertex>",PV);};m.customProgramCacheKey=()=>"bend";return m;}
export const SOLID=bend(new T.MeshLambertMaterial({vertexColors:true,flatShading:true}));
export const OBJ=bend(new T.MeshLambertMaterial({vertexColors:true,flatShading:true})); // 달려오는 것: 어두운 장에서도 또렷하게
export const GLOW=bend(new T.MeshBasicMaterial({vertexColors:true}));
export const flat=(o)=>bend(new T.MeshBasicMaterial(o));
const C=new T.Color(),MX=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler();
export function part(g,col,p=[0,0,0],s=[1,1,1],r=[0,0,0]){g=g.index?g.toNonIndexed():g;g.applyMatrix4(MX.compose(new T.Vector3(...p),Q.setFromEuler(E.set(...r)),new T.Vector3(...(typeof s==="number"?[s,s,s]:s))));
  g.deleteAttribute("uv");g.computeVertexNormals();const n=g.attributes.position.count,a=new Float32Array(n*3);C.set(col);for(let i=0;i<n;i++){a[i*3]=C.r;a[i*3+1]=C.g;a[i*3+2]=C.b;}g.setAttribute("color",new T.BufferAttribute(a,3));return g;}
const box=(c,p,s,r)=>part(new T.BoxGeometry(1,1,1),c,p,s,r),cyl=(c,p,s,r,n=8,top=1)=>part(new T.CylinderGeometry(top,1,1,n),c,p,s,r),cone=(c,p,s,r,n=7)=>part(new T.ConeGeometry(1,1,n),c,p,s,r),ball=(c,p,s,d=1)=>part(new T.IcosahedronGeometry(1,d),c,p,s);
export const P={box,cyl,cone,ball,merge:a=>mergeGeometries(a)};
const R=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
function windows(w,h,d,cols,x0=0){const a=[];for(let y=1.6;y<h-1;y+=1.7)for(let z=-d/2+.9;z<d/2-.5;z+=1.5)if(Math.random()<.72)for(const s of[-1,1])a.push(box(pick(cols),[x0+s*(w/2+.02),y,z],[.06,.95,.8]));
  for(let y=1.6;y<h-1;y+=1.7)for(let x=-w/2+.9;x<w/2-.5;x+=1.5)if(Math.random()<.72)a.push(box(pick(cols),[x0+x,y,d/2+.02],[.8,.95,.06]));return a;}
// 장마다: 하늘·길 색 + 길가에 서는 것들 (near 가까운 줄, far 먼 줄) → {s:모양, g:빛나는 것}
const TH={
  city:{sky:["#2f8df5","#a8dcff","#fff1d6"],fog:"#cfeaff",road:"#5b6390",dash:"#ffffff",edge:"#ffd23d",gr:"#7fd06a",gr2:"#74c660",hemi:["#ffffff","#9ab8e8",2.1],sun:["#fff0d0",2.2,[-6,10,6]],orb:"#fff6c8",cloud:"#ffffff",accent:"#ff6b5e",
    near(){const k=Math.random();if(k<.42){const c=pick(["#ff8f70","#ffc94d","#5cc8e8","#f28bb4","#8f9cf5"]),h=R(5,9);return{s:P.merge([box(c,[0,h/2,0],[5,h,5.4]),box("#fff8ea",[0,h+.18,0],[5.4,.36,5.8]),box("#fff8ea",[0,2.9,2.95],[4.4,.22,1]),box("#4a3f78",[1.2,1.1,2.72],[1.1,2.2,.1]),...windows(5,h,5.4,["#e9f7ff","#cdeaff","#5b78b8"])])};}
      if(k<.8){const h=R(2.4,3.4),g=pick(["#3fae5a","#57c24e","#2f9e63"]);return{s:P.merge([cyl("#8a5a3a",[0,h/2,0],[.2,h,.2]),ball(g,[0,h+.8,0],1.5),ball(g,[.8,h+.3,.3],1),ball("#74d65f",[-.6,h+1.2,.2],.9)])};}
      return{s:P.merge([cyl("#46507e",[0,2.4,0],[.09,4.8,.09]),box("#46507e",[.6,4.7,0],[1.3,.1,.1]),box("#fff3b0",[1.1,4.55,0],[.6,.2,.3]),box("#ff6b5e",[-.5,3.5,0],[.8,1.4,.06])])};},
    far(){const c=pick(["#8fb6ee","#a9c6f5","#b9b2f2","#93cbe8"]),h=R(12,28);return{s:P.merge([box(c,[0,h/2,0],[7,h,7]),box("#dcecff",[0,h+.4,0],[4,.8,4]),...windows(7,h,7,["#dff1ff","#7f9fdc"]).filter(()=>Math.random()<.55)])};}},
  beach:{sky:["#3d4fc4","#ff8f7a","#ffdf8a"],fog:"#ffb58c",road:"#c98a62",dash:"#fff3d0",edge:"#fff3d0",gr:"#f6d391",gr2:"#eec67f",hemi:["#ffe2c4","#c07a86",1.9],sun:["#ffc890",2.3,[6,6,4]],orb:"#fff0a8",orbS:16,cloud:"#ffc7b0",accent:"#17b8b0",sea:"#2fa9c4",
    near(){const k=Math.random();if(k<.6){const h=R(4.5,7),l=R(-.8,.8),a=[];for(let i=0;i<5;i++)a.push(cyl(i%2?"#a5683e":"#8f5732",[l*Math.pow((i+.5)/5,2),h*(i+.5)/5,0],[.26-.02*i,h/5+.05,.26-.02*i],[0,0,-l*.12]));
        for(let i=0;i<7;i++){const q=i/7*6.28;a.push(box(i%2?"#2f9e63":"#46b866",[l+Math.cos(q)*1.2,h+.05,Math.sin(q)*1.2],[2.6,.1,.6],[0,-q,-.42]));}a.push(ball("#8a4b2a",[l+.2,h-.25,.2],.24,0));return{s:P.merge(a)};}
      if(k<.85){const c=pick(["#ff5d6c","#17b8b0","#ffd23d"]),a=[cyl("#fff",[0,1.3,0],[.06,2.6,.06])];for(let i=0;i<8;i++){const g=new T.ConeGeometry(1.9,.8,3,1,false,i/8*6.283,.7854);a.push(part(g,i%2?"#fff":c,[0,2.6,0]));}a.push(box(c,[1.3,.3,.4],[.8,.14,2]));return{s:P.merge(a)};}
      return{s:P.merge([box("#fff8ea",[0,1.4,0],[3.4,2.8,3]),box("#ff5d6c",[0,3,.4],[4,.24,4]),box("#17b8b0",[0,1.3,1.6],[2.6,.9,.3]),box("#ffd23d",[0,3.8,0],[1.6,1.2,.2])])};},
    far(){const h=R(5,13);return{s:P.merge([cone(pick(["#8e5a94","#a8628c","#74508f"]),[0,h/2-1,0],[R(7,11),h,R(6,9)],[0,R(0,3),0],6)])};}},
  snow:{sky:["#4b7fd1","#a9d0f2","#f7e6ee"],fog:"#dcecf8",road:"#a9cbe8",dash:"#ffffff",edge:"#3c78c8",gr:"#f7fbff",gr2:"#eaf4fc",hemi:["#ffffff","#9db8e0",2.2],sun:["#ffe9e0",1.7,[5,8,5]],orb:"#ffffff",cloud:"#ffffff",accent:"#e2465c",snow:1,
    near(){const k=Math.random();if(k<.75){const h=R(3.5,7),a=[cyl("#7a4f3a",[0,.5,0],[.24,1,.24])];for(let i=0;i<4;i++){const w=1.9-i*.42;a.push(cone(i%2?"#2f7a68":"#266b5e",[0,1+h*.2*i+.6,0],[w,h*.34,w]),cone("#ffffff",[0,1+h*.2*i+.6+h*.09,0],[w*.62,h*.17,w*.62]));}return{s:P.merge(a)};}
      return{s:P.merge([ball("#fff",[0,.8,0],1),ball("#fff",[0,2,0],.7),cone("#ff8a3d",[0,2,.85],[.1,.6,.1],[1.57,0,0]),box("#e2465c",[0,1.5,0],[1.15,.24,1.15]),cyl("#33406b",[0,2.8,0],[.45,.6,.45]),cyl("#33406b",[0,2.52,0],[.72,.08,.72]),ball("#22294a",[-.24,2.2,.6],.08,0),ball("#22294a",[.24,2.2,.6],.08,0)])};},
    far(){const h=R(14,30),w=R(9,14);return{s:P.merge([cone("#7f9fce",[0,h/2-1,0],[w,h,w],[0,R(0,3),0],5),cone("#ffffff",[0,h*.82-1,0],[w*.38,h*.37,w*.38],[0,0,0],5)])};}},
  neon:{sky:["#070a2c","#2a1670","#c2388f"],fog:"#35186f",road:"#171a4a",dash:"#36f0ff",edge:"#ff4fc3",gr:"#12123a",gr2:"#17184a",hemi:["#8a7cff","#281a6a",1.7],sun:["#ff7ad0",1.4,[-6,6,3]],orb:"#ffd0f0",cloud:0,accent:"#36f0ff",star:1,
    near(){const h=R(6,13),k=Math.random(),c=pick(["#ff4fc3","#36f0ff","#ffd23d","#8dff6a"]);if(k<.7){const g=[...windows(5,h,5.4,["#ffd98a","#36f0ff","#ff8ad8","#5b52b8"]).filter(()=>Math.random()<.6),box(c,[0,h+.1,2.75],[5.1,.16,.1]),box(c,[-2.55,h/2,2.75],[.12,h,.1]),box(c,[2.55,h/2,2.75],[.12,h,.1])];if(k<.35)g.push(box(c,[0,3.6,3],[2.6,1.1,.12]));return{s:P.merge([box("#26226b",[0,h/2,0],[5,h,5.4]),box("#17184a",[0,3.6,2.9],[3,1.5,.16])]),g:P.merge(g)};}
      return{s:P.merge([cyl("#3a3590",[0,2.6,0],[.1,5.2,.1])]),g:P.merge([ball(c,[0,5.3,0],.45),box(c,[0,2.6,.12],[.06,4.6,.04])])};},
    far(){const h=R(16,38);return{s:P.merge([box(pick(["#231c66","#2e2080","#1b1a58"]),[0,h/2,0],[7,h,7])]),g:P.merge([...windows(7,h,7,["#ffcf7a","#7f6bff","#ff7ad0"]).filter(()=>Math.random()<.35),box("#ff4fc3",[0,h+.2,0],[.2,1.6,.2])])};}},
  lava:{sky:["#1a0820","#6d1427","#ff7a2e"],fog:"#7a1f28",road:"#3b2538",dash:"#ffb02e",edge:"#ff6a1f",gr:"#ff5a1a",gr2:"#ff8a24",glowGr:1,hemi:["#ffb68a","#7a1f34",1.7],sun:["#ffd0a0",2.3,[3,6,8]],orb:"#ffd98a",cloud:0,accent:"#ffb02e",ember:1,
    near(){const k=Math.random();if(k<.6){const a=[],n=3;for(let i=0;i<n;i++)a.push(cone(pick(["#3a1c30","#4c2338","#2c1628"]),[R(-1.3,1.3),R(1,2.6),R(-1.3,1.3)],[R(.8,1.5),R(4,8),R(.8,1.5)],[R(-.15,.15),R(0,3),R(-.15,.15)],5));return{s:P.merge(a),g:P.merge([ball("#ffb02e",[1.2,.1,1.2],[.7,.2,.7],0)])};}
      return{s:P.merge([cyl("#4c2338",[0,2.6,0],[.8,5.2,.8],[0,0,0],8),box("#63304a",[0,5.4,0],[2.2,.6,2.2]),box("#63304a",[0,.3,0],[2.2,.6,2.2])]),g:P.merge([cone("#ffb02e",[0,6.6,0],[.6,1.8,.6]),cone("#fff0b0",[0,6.3,.1],[.32,1,.36])])};},
    far(){const h=R(14,28),w=R(8,13);return{s:P.merge([cyl("#401a30",[0,h/2-1,0],[w,h,w],[0,R(0,3),0],7,.24)]),g:P.merge([cyl("#ff8a24",[0,h-1,0],[w*.25,.5,w*.25],[0,0,0],7),box("#ff6a1f",[w*.42,h*.5,w*.42],[.5,h*.7,.5],[-.35,.78,0])])};}}
};
export const THEME=TH;
function tex(w,h,f){const c=document.createElement("canvas");c.width=w;c.height=h;f(c.getContext("2d"),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t;}
export class World{
  constructor(cv){
    this.r=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:"high-performance"});this.pr=Math.min(1.5,devicePixelRatio||1);this.r.setPixelRatio(this.pr);
    this.sc=new T.Scene();this.cam=new T.PerspectiveCamera(74,1,.1,420);this.sc.add(this.cam);this.sc.fog=new T.Fog("#fff",45,150);
    this.hemi=new T.HemisphereLight();this.sun=new T.DirectionalLight();this.sc.add(this.hemi,this.sun,this.sun.target);
    this.skyG=new T.SphereGeometry(360,24,24);this.skyG.setAttribute("color",new T.BufferAttribute(new Float32Array(this.skyG.attributes.position.count*3),3));
    this.sc.add(this.sky=new T.Mesh(this.skyG,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,fog:false,depthWrite:false})));this.sky.renderOrder=-9;
    this.orb=new T.Mesh(new T.CircleGeometry(1,40),new T.MeshBasicMaterial({fog:false,transparent:true,depthWrite:false}));this.orb.position.set(-40,46,-330);this.orb.renderOrder=-8;this.sc.add(this.orb);
    const st=[];for(let i=0;i<420;i++){const a=R(-1.5,1.5),e=R(.06,1.2);st.push(Math.sin(a)*Math.cos(e)*340,Math.sin(e)*340,-Math.cos(a)*Math.cos(e)*340);}
    this.stars=new T.Points(new T.BufferGeometry().setAttribute("position",new T.Float32BufferAttribute(st,3)),new T.PointsMaterial({color:"#fff",size:2,sizeAttenuation:false,fog:false}));this.sc.add(this.stars);
    this.clouds=[];const cg=P.merge([ball("#fff",[0,0,0],[6,3,4]),ball("#fff",[6,-.6,0],[4.4,2.2,3]),ball("#fff",[-6,-.8,1],[4.6,2,3]),ball("#fff",[2,2,0],[4,2.4,3])]);
    this.cloudM=new T.MeshBasicMaterial({color:"#fff",fog:false,transparent:true,opacity:.9});for(let i=0;i<9;i++){const m=new T.Mesh(cg,this.cloudM);m.position.set(R(-190,190),R(48,105),R(-300,-190));m.scale.setScalar(R(1.2,2.8));m.renderOrder=-7;this.clouds.push(m);this.sc.add(m);}
    const strip=(w,x,y,seg)=>{const g=new T.PlaneGeometry(w,190,seg||1,70);g.rotateX(-Math.PI/2);g.translate(x,y,-88);return g;};
    this.roadM=flat({color:"#fff"});this.grM=flat({color:"#fff"});this.road=new T.Mesh(strip(7.4,0,0,4),this.roadM);this.gr=new T.Mesh(strip(260,0,-.06,40),this.grM);
    this.seaM=flat({color:"#2fa9c4"});this.sea=new T.Mesh(strip(120,-74,.02,20),this.seaM);this.sc.add(this.gr,this.road,this.sea);
    // 길가
    this.slots=[];const add=(n,gap,x0,x1,far)=>{for(let i=0;i<n;i++)for(const s of[-1,1]){const m=new T.Mesh(undefined,SOLID),g=new T.Mesh(undefined,GLOW);m.add(g);m.frustumCulled=g.frustumCulled=false;this.sc.add(m);this.slots.push({m,g,s,far,x0,x1,wz:i*gap+(s>0?gap/2:0),rg:n*gap});}};
    add(18,8.4,7.6,9.4,0);add(12,12.6,17,30,1);
    // 바람 줄기, 떠다니는 것, 조각
    const lg=new T.BufferGeometry();this.LN=110;lg.setAttribute("position",new T.BufferAttribute(new Float32Array(this.LN*6),3));this.lines=new T.LineSegments(lg,new T.LineBasicMaterial({color:"#fff",transparent:true,opacity:0,fog:false,depthWrite:false}));this.lines.frustumCulled=false;this.sc.add(this.lines);
    this.ld=[...Array(this.LN)].map(()=>({a:R(0,6.28),r:R(2.6,9),z:R(-70,0),l:R(1.5,5)}));
    this.air=new T.InstancedMesh(new T.IcosahedronGeometry(.07,0),new T.MeshBasicMaterial({color:"#fff",fog:false}),150);this.air.frustumCulled=false;this.sc.add(this.air);this.ad=[...Array(150)].map(()=>[R(-14,14),R(0,10),R(-50,0),R(.4,1.4)]);
    this.SN=240;this.sh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshLambertMaterial({flatShading:true,fog:false}),this.SN);this.sh.frustumCulled=false;this.sc.add(this.sh);this.sd=[...Array(this.SN)].map(()=>({t:0}));this.si=0;
    for(let i=0;i<this.SN;i++)this.sh.setColorAt(i,C.set("#fff"));
    this.o3=new T.Object3D();this.cache={};this.resize();
  }
  resize(){const w=innerWidth,h=innerHeight;this.r.setSize(w,h,false);this.cam.aspect=w/h;this.port=w<h;this.cam.updateProjectionMatrix();}
  variants(n){if(this.cache[n])return this.cache[n];const t=TH[n],mk=f=>[...Array(9)].map(f);const tr=tex(256,512,(g,w,h)=>{g.fillStyle=t.road;g.fillRect(0,0,w,h);g.globalAlpha=.06;g.fillStyle="#fff";for(let i=0;i<8;i+=2)g.fillRect(0,i*64,w,64);g.globalAlpha=1;g.fillStyle=t.edge;g.fillRect(6,0,12,h);g.fillRect(w-18,0,12,h);g.fillStyle=t.dash;for(const x of[88,168])for(let i=0;i<2;i++)g.fillRect(x-4,i*256+40,8,130);});
    tr.repeat.set(1,190/16);const gr=tex(64,256,(g,w,h)=>{g.fillStyle=t.gr;g.fillRect(0,0,w,h);g.fillStyle=t.gr2;g.fillRect(0,0,w,h/2);});gr.repeat.set(1,190/16);
    return this.cache[n]={near:mk(()=>t.near()),far:mk(()=>t.far()),road:tr,gr};}
  theme(n){const t=TH[n],v=this.variants(n);this.th=t;this.tn=n;OBJ.color.setScalar(t.star||t.ember?1.9:1.08);const a=this.skyG.attributes,c=t.sky.map(k=>new T.Color(k));
    for(let i=0;i<a.position.count;i++){const y=clamp(a.position.getY(i)/360,0,1);C.copy(y<.22?c[2]:c[1]);if(y<.22)C.lerp(c[1],y/.22);else C.lerp(c[0],Math.min(1,(y-.22)/.5));a.color.setXYZ(i,C.r,C.g,C.b);}a.color.needsUpdate=true;
    this.sc.fog.color.set(t.fog);this.r.setClearColor(t.fog);this.hemi.color.set(t.hemi[0]);this.hemi.groundColor.set(t.hemi[1]);this.hemi.intensity=t.hemi[2];this.sun.color.set(t.sun[0]);this.sun.intensity=t.sun[1];this.sun.position.set(...t.sun[2]);
    this.orb.material.color.set(t.orb);this.orb.scale.setScalar(t.orbS?42:20);this.orb.position.set(t.orbS?30:-70,t.orbS?34:90,-330);this.stars.visible=!!t.star;for(const k of this.clouds)k.visible=!!t.cloud;if(t.cloud)this.cloudM.color.set(t.cloud);
    this.roadM.map=v.road;this.grM.map=v.gr;this.roadM.needsUpdate=this.grM.needsUpdate=true;this.sea.visible=!!t.sea;if(t.sea)this.seaM.color.set(t.sea);
    this.air.visible=!!(t.snow||t.ember||t.star);this.air.material.color.set(t.ember?"#ffb02e":t.star?"#ff9ae0":"#ffffff");for(const s of this.slots)this.dress(s);}
  dress(s){const v=this.variants(this.tn),k=pick(s.far?v.far:v.near);s.m.geometry=k.s;s.g.visible=!!k.g;if(k.g)s.g.geometry=k.g;const sea=this.th.sea&&s.s<0;s.m.position.x=s.s*R(s.x0,s.x1)*(s.far?1.15:1);s.m.rotation.y=s.far?0:(s.s>0?-.5:.5)+R(-.15,.15);s.m.visible=!(sea&&s.far);}
  burst(x,y,z,cols,n,pw=1){for(let i=0;i<n;i++){const d=this.sd[this.si=(this.si+1)%this.SN];Object.assign(d,{t:R(.7,1.3),x:x+R(-.2,.2),y:y+R(-.2,.2),z:z+R(-.2,.2),vx:R(-4,4)*pw,vy:R(0,6)*pw,vz:R(-7,1)*pw,s:R(.05,.17)*Math.sqrt(pw),a:R(0,6),va:R(-9,9)});this.sh.setColorAt(this.si,C.set(pick(cols)));}this.sh.instanceColor.needsUpdate=true;}
  update(dt,dist,v,wind){const t=performance.now()/1000,o=this.o3;
    const off=(dist/16)%1;if(this.roadM.map){this.roadM.map.offset.y=off;this.grM.map.offset.y=off;}
    for(const s of this.slots){let k=s.wz-dist;if(k<-9||k>s.rg){s.wz=dist-9+((((s.wz-dist+9)%s.rg)+s.rg)%s.rg);k=s.wz-dist;this.dress(s);}s.m.position.z=-k;}
    for(const c of this.clouds)c.position.x+=dt*1.2;
    const p=this.lines.geometry.attributes.position;this.lines.material.opacity=clamp((wind-.25)*.75,0,.6);
    for(let i=0;i<this.LN;i++){const d=this.ld[i];d.z+=dt*v*2.3;if(d.z>2){d.z=R(-80,-50);d.a=R(0,6.28);d.r=R(2.6,9);}const x=Math.cos(d.a)*d.r,y=1.8+Math.sin(d.a)*d.r;p.setXYZ(i*2,x,y,d.z);p.setXYZ(i*2+1,x,y,d.z-d.l*(1+wind));}p.needsUpdate=true;
    if(this.air.visible){for(let i=0;i<150;i++){const a=this.ad[i];a[2]+=dt*v*.8;a[1]+=dt*(this.th.snow?-1.6:1.1)*a[3];if(a[2]>1)a[2]-=50;if(a[1]<0)a[1]+=10;if(a[1]>10)a[1]-=10;o.position.set(a[0]+Math.sin(t*a[3]+i)*.5,a[1],a[2]);o.scale.setScalar(a[3]);o.rotation.set(0,0,0);o.updateMatrix();this.air.setMatrixAt(i,o.matrix);}this.air.instanceMatrix.needsUpdate=true;}
    for(let i=0;i<this.SN;i++){const d=this.sd[i];if(d.t>0){d.t-=dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;d.vy-=12*dt;d.a+=d.va*dt;o.position.set(d.x,d.y,d.z);o.rotation.set(d.a,d.a*.7,0);o.scale.setScalar(d.s*Math.min(1,d.t*3));}else o.scale.setScalar(0);o.updateMatrix();this.sh.setMatrixAt(i,o.matrix);}this.sh.instanceMatrix.needsUpdate=true;
  }
  render(){this.r.render(this.sc,this.cam);}
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// ── 달려오는 것들 ── 색은 어느 장이나 같게: 넘기=주황, 숙이기=보라, 비키기=파랑, 펀치=분홍
const stripe=(a,b,w,y,h,d,n)=>[...Array(n)].map((_,i)=>box(i%2?a:b,[-w/2+w*(i+.5)/n,y,0],[w/n,h,d]));
const G3={};
export function geo(k){if(G3[k])return G3[k];let s,g=null;
  if(k==="J"){s=P.merge([...stripe("#ffffff","#ff6a2e",7,.52,.42,.5,9),box("#b83c10",[-2.9,.25,0],[.5,.5,.9]),box("#b83c10",[2.9,.25,0],[.5,.5,.9]),box("#b83c10",[0,.25,0],[.5,.5,.9])]);}
  if(k==="D"){s=P.merge([...stripe("#ffffff","#8a4dff",7.4,2.25,.95,.7,9),box("#5a24c8",[-3.7,1.4,0],[.6,2.8,.9]),box("#5a24c8",[3.7,1.4,0],[.6,2.8,.9]),box("#ffd23d",[0,1.76,0],[7,.09,.74])]);}
  if(k==="L"||k==="R"){const d=k==="L"?1:-1,x=d*1.75,a=[box("#1f8fe0",[x,1.5,-1.4],[3.9,3,3]),box("#0f5fae",[x,.2,-1.4],[4.1,.4,3.2]),box("#e8f6ff",[x,2.98,-1.4],[4.1,.16,3.2])];s=P.merge(a);
    const w=[];for(let i=0;i<3;i++){const cx=x+d*(1.1-i*1.05);for(const q of[-1,1])w.push(box("#ffe14d",[cx,1.55+q*.36,.13],[.96,.24,.06],[0,0,q*d*.8]));}g=P.merge(w);}
  if(k==="P"){s=P.merge([ball("#ff3f94",[0,0,0],.44,1),...[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[.7,.7,.3],[-.7,.7,.3],[.7,-.7,.3],[-.7,-.7,.3]].map(d=>{const n=new T.Vector3(...d).normalize(),e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),n));return cone("#fff",[n.x*.5,n.y*.5,n.z*.5],[.12,.26,.12],[e.x,e.y,e.z],5);})]);}
  if(k==="Q"){s=P.merge([box("#b98cff",[0,0,0],[.82,.82,.4]),box("#8b57e8",[0,0,.21],[.5,.5,.06]),...[[1,1],[1,-1],[-1,1],[-1,-1]].map(([x,y])=>ball("#ffd23d",[x*.42,y*.42,0],.1,0))]);}
  if(k==="C"){s=P.merge([cyl("#ffc21f",[0,0,0],[.3,.09,.3],[1.57,0,0],14),cyl("#fff0a0",[0,0,0],[.2,.11,.2],[1.57,0,0],14)]);}
  if(k==="gate"){const a=[];for(let i=0;i<22;i++){const q=i/22*6.283;a.push(box(["#ff4fa3","#ffd23d","#36d6ff","#ffffff"][i%4],[Math.cos(q)*4.2,2.4+Math.sin(q)*4.2,0],[1.3,.7,.7],[0,0,q+1.57]));}g=P.merge(a);s=box("#fff",[0,-9,0],[.1,.1,.1]);}
  return G3[k]={s,g};}
export function thing(k){const q=geo(k),m=new T.Mesh(q.s,OBJ);if(q.g)m.add(new T.Mesh(q.g,GLOW));m.traverse(o=>o.frustumCulled=false);return m;}
// 벽 구멍 자세: 팔 방향 (라디안, 화면 기준 0=오른쪽, 위=-90°), sq=앉기
const D=Math.PI/180;
export const POSES=[{n:"만세",a:[-115*D,-65*D]},{n:"양팔 옆으로",a:[180*D,0]},{n:"왼팔 위로",a:[-95*D,0]},{n:"오른팔 위로",a:[180*D,-85*D]},{n:"비스듬히",a:[-135*D,45*D]},{n:"반대로 비스듬히",a:[135*D,-45*D]},{n:"앉아서 양팔 옆",a:[180*D,0],sq:1}];
export function wallMesh(p,col){
  const W=1024,H=512,S=186; // 1m = 128px, 폭 8m × 높이 4m, 사람은 1.45배로 크게
  const c=document.createElement("canvas");c.width=W;c.height=H;const g=c.getContext("2d");
  g.fillStyle=col;g.fillRect(0,0,W,H);g.fillStyle="rgba(255,255,255,.16)";for(let i=-H;i<W;i+=110){g.beginPath();g.moveTo(i,H);g.lineTo(i+55,H);g.lineTo(i+55+H,0);g.lineTo(i+H,0);g.fill();}
  g.fillStyle="#fff";g.fillRect(0,0,W,14);g.fillRect(0,0,14,H);g.fillRect(W-14,0,14,H);
  const X=W/2,dy=p.sq?.55*S:0,sy=H-1.42*S+dy,hy=H-.92*S+dy,A=.62*S;
  const body=()=>{g.lineCap=g.lineJoin="round";g.beginPath();g.arc(X,sy-.36*S,.2*S,0,7);g.fill();
    g.beginPath();g.moveTo(X-.17*S,sy+.04*S);g.lineTo(X+.17*S,sy+.04*S);g.lineTo(X+.12*S,hy);g.lineTo(X-.12*S,hy);g.closePath();g.fill();g.stroke();
    for(const s of[0,1]){const sx=X+(s?1:-1)*.2*S;g.beginPath();g.moveTo(sx,sy);g.lineTo(sx+Math.cos(p.a[s])*A,sy+Math.sin(p.a[s])*A);g.stroke();
      g.beginPath();g.moveTo(X+(s?1:-1)*.12*S,hy);if(p.sq)g.lineTo(X+(s?1:-1)*.42*S,hy+.1*S);g.lineTo(X+(s?1:-1)*(p.sq?.36:.17)*S,H+20);g.stroke();}};
  g.strokeStyle=g.fillStyle="#fff";g.lineWidth=.36*S;body();g.globalCompositeOperation="destination-out";g.lineWidth=.25*S;body();
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const pg=new T.PlaneGeometry(8,4,10,2);pg.translate(0,2,0);
  const m=new T.Mesh(pg,flat({map:t,alphaTest:.5,side:T.DoubleSide}));
  // 구멍 앞에 지금 내 모습
  const c2=document.createElement("canvas");c2.width=512;c2.height=512;const t2=new T.CanvasTexture(c2);t2.colorSpace=T.SRGBColorSpace;const g2=new T.PlaneGeometry(4,4);g2.translate(0,2,.12);const me=new T.Mesh(g2,flat({map:t2,transparent:true,depthWrite:false,fog:false}));me.renderOrder=5;m.add(me);m.frustumCulled=me.frustumCulled=false;
  m.userData={c2,t2,free(){t.dispose();t2.dispose();pg.dispose();g2.dispose();m.material.dispose();me.material.dispose();}};return m;}
export function glove(){return new T.Mesh(P.merge([ball("#ff3b4f",[0,0,0],[.1,.095,.12],2),ball("#ff3b4f",[.066,.02,-.02],[.036,.042,.07],1),cyl("#ffffff",[0,-.004,.125],[.066,.07,.066],[1.57,0,0],14),cyl("#2b3a9a",[0,-.004,.46],[.082,.62,.062],[1.57,0,0],14,.76)]),new T.MeshLambertMaterial({vertexColors:true,fog:false,emissive:"#30141c"}));}
export function boss(){const g=new T.Group(),v="#7a3fe0",d="#5a24c0",l="#9a62ff";
  const s=new T.Mesh(P.merge([box(v,[0,1.5,0],[5.4,1.7,2.2]),box(l,[0,3.3,-.6],[5.4,2.6,1.1]),box(d,[-3,2,.1],[1,2.6,2.5]),box(d,[3,2,.1],[1,2.6,2.5]),ball(d,[-3,3.3,.1],[.66,.5,1.3]),ball(d,[3,3.3,.1],[.66,.5,1.3]),box("#3b1590",[0,1.12,1.14],[4,.55,.1]),
    ...[-2.2,2.2].flatMap(x=>[box("#ffb02e",[x,.35,.6],[.4,.7,.4])]),...[-1.7,1.7].map(x=>cone("#ffd23d",[x,5.3,-.6],[.4,1.6,.4],[0,0,x>0?-.35:.35])),
    ...[0,1,2,3,4].map(i=>cone("#ffd23d",[-.8+i*.4,5.1+(i%2?0:.15),-.6],[.24,.8,.24],[0,0,0],4)),box("#ffd23d",[0,4.72,-.6],[2.1,.3,.5]),...[-1.15,-.4,.4,1.15].map(x=>cone("#fff",[x,1.1,1.24],[.17,.42,.1],[3.14,0,0],4))]),OBJ);
  const e=new T.Mesh(P.merge([...[-1.1,1.1].flatMap(x=>[ball("#fff",[x,3.35,-.02],[.66,.7,.24],2)]),box("#3b1590",[-1.1,4.12,.12],[1.5,.24,.2],[0,0,-.35]),box("#3b1590",[1.1,4.12,.12],[1.5,.24,.2],[0,0,.35])]),GLOW);
  const p=new T.Mesh(P.merge([-1.1,1.1].map(x=>ball("#1c0b46",[x,3.25,.2],[.28,.32,.1],1))),GLOW);g.add(s,e,p);g.traverse(o=>o.frustumCulled=false);g.userData={p};return g;}
