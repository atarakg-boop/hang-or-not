import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const $=i=>document.getElementById(i);
const Z=['ראש','כתפיים','גב','רגליים'],HAND=['ראש','כתף','מותן','ירך'];
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t;
const ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const win=(a,b,x,e=.8)=>ss(a,a+e,x)*(1-ss(b-e,b,x));

/* ---------- story ---------- */
const WHO=[['a','א׳'],['b','ב׳'],['c','ג׳'],['guest','אורחים']];
const TALL={a:1.66,b:1.8,c:1.56,guest:1.63},HN={a:0,b:1,c:2,guest:3};
const WHEN={morn:'בבוקר',eve:'בערב'},SEA={win:'בחורף',sum:'בקיץ'};
/* the program on each hook, per part of day and season.
   p = places in order with minutes, w = heat. fz,e,d = place, heat and minutes of the ending */
const MEM={a:{eve_win:{p:[[0,3],[2,4]],w:40,fz:0,e:36,d:1},morn_win:{p:[[1,4]],w:39,fz:1,e:39,d:.5},eve_sum:{p:[[0,2],[2,2]],w:37,fz:1,e:30,d:1}},b:{eve_win:{p:[[1,2],[2,5]],w:41,fz:2,e:41,d:1.5}},c:{}},PEND={};
const st={who:'a',time:'eve',sea:'win',pose:'stand',wall:false};
const slot=()=>st.time+'_'+st.sea,guest=()=>st.who==='guest',own=()=>guest()?null:MEM[st.who][slot()]||null;
/* no recipe for this season yet: borrow the one from the other season */
const mem=()=>guest()?null:own()||MEM[st.who][st.time+(st.sea==='win'?'_sum':'_win')]||null,day1=()=>st.time!=='eve';
const usable=i=>!(st.pose==='seat'&&i===3);
const ST=[{n:'המתלה',d:7},{n:'מוכן',d:11},{n:'רחצה',d:12},{n:'הגוף',f:'הגוף כממשק',d:9},{n:'סבון',d:6},{n:'חזרה',d:4},{n:'סיימתי',d:6},{n:'עוד רגע',d:17},{n:'אחרי',d:10}];
let acc=0;for(const x of ST){x.a=acc;acc+=x.d;x.b=acc}
const END=acc,A=i=>ST[i]?ST[i].a:END;
/* focus: the one place the water is on. seq: today's places in order, si: which one is on now, sec: seconds in each */
let focus=1,seq=[[1,0]],si=0,sec=[0],heatW=38,heatE=38,dur=1,cooled=0,handZ=1,handAt=-99,listenAt=-99,tapAt=-99,closeAt=0,mine=false,moved=true,frozen=false,hold=0,note='',saved=false,snapM=null;
const ASK=A(3)+.6,NEXT=A(2)+6,LAND=2.3,OPEN=A(1)+9;
/* every shower opens at the feet, and every ending climbs from the feet up. it settles on the place in the program and slowly weakens. no hand needed */
const fade=t=>{const x=clamp((t-A(7)-6.6)/9.8);return 1-x*(.4+.6*x)};
function wave(u){const b=(a,z)=>ss(a,a+.7,u)*(1-ss(z,z+1,u));const top=[3,2,1,0][focus];return[0,top<2?0:b(2.9,5),top<1?0:b(1.5,3.6),st.pose==='seat'?0:b(.1,2.2)]}
const late=()=>st.pose==='seat'?1.1:0;
function on(t){
  let w=ss(A(1)+6+late(),A(1)+6.7+late(),t);
  if(t>A(4)&&st.pose!=='seat')w=1-ss(A(4)+.6,A(4)+1.1,t);
  if(t>A(5))w=st.pose==='seat'?1:ss(A(5)+1.1,A(5)+1.6,t);
  if(t>A(6))w=1;if(t>A(7))w=fade(t);if(t>=A(8)-.3)w=0;return w}
const go0=()=>2.1;
/* warming up: the first cold water runs low, to the floor */
const pre=t=>win(go0()+.3,A(1)+4.2,t,.4);
/* the light: slow pulse = warming, steady = ready, brighter = listening, low = waiting, fading = the end */
const hears=()=>frozen?1:win(listenAt+.4,Math.max(listenAt+1.2,handAt+2),clock,.4);
const light=t=>t<A(1)-.6?ss(go0(),go0()+.6,t)*(.5+.3*Math.sin(clock*3)):t>A(7)?(t>=A(8)?0:.85*fade(t)):.72*(1-(st.pose==='seat'?0:.6*ss(A(4)+.6,A(4)+1.4,t)*(1-ss(A(5)+1,A(5)+1.6,t))))+.4*hears();
const flow=t=>{let f=[0,0,0,0];if(t>A(7)&&t<A(8)-.3){const u=t-A(7);f=wave(u);f[focus]=Math.max(f[focus],ss(...[[4.4,5.4],[2.9,3.6],[1.5,2.2],[.1,.8]][focus],u)*on(t))}else f[focus]=on(t);if(pre(t)>0)f[3]=.5*pre(t);return f};
const heat=t=>t>A(7)?mix(heatW,heatE,cooled=Math.max(cooled,ss(A(7)+1,A(7)+11,t))):heatW;
const demo=()=>focus===1?2:1;
const opening=()=>st.pose!=='seat';
function enter(){focus=seq[0][0]}
function finish(){const m=mem();cooled=0;focus=m&&usable(m.fz)?m.fz:1}
function begin(){const m=mem();seq=m?m.p.map(([z,d])=>[usable(z)?z:1,d]):[[1,0]];sec=seq.map(()=>0);si=0;focus=opening()?3:seq[0][0];heatW=m?m.w:38;heatE=m?Math.min(m.e,m.w):38;dur=m?m.d:1;cooled=0}
/* the program moves to its next place by itself */
function next(){if(mem()&&!mine&&si===0&&seq.length>1){si=1;focus=seq[1][0]}}
/* a hand on the body replaces the current place. without a program it is simply recorded */
function change(z){focus=z;if(mem())seq[si]=[z,seq[si][1]];else if(seq[si][0]!==z){seq.push([z,0]);sec.push(0);si=seq.length-1}}
/* rebuild the state for any point on the timeline */
function replay(T){begin();saved=false;handAt=listenAt=tapAt=-99;closeAt=0;mine=false;moved=true;note='';snapM=null;
  for(let x=0;x<T;x+=.1){const at=e=>x<=e&&e<x+.1;if(at(OPEN))enter();if(at(NEXT))next();if(at(ASK+LAND))change(demo());if(at(A(7)))finish();if(x<A(7)&&on(x)>.5)sec[si]+=.1}}

/* ---------- renderer ---------- */
const view=$('view'),R=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio,1.75));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
R.toneMapping=T.ACESFilmicToneMapping;view.prepend(R.domElement);
const S=new T.Scene();S.background=new T.Color('#0d3137');const cam=new T.PerspectiveCamera(33,1,.05,30);
const pm=new T.PMREMGenerator(R);S.environment=pm.fromScene(new RoomEnvironment(),.04).texture;S.environmentIntensity=.38;
const con=new OrbitControls(cam,R.domElement);con.enableDamping=true;con.enablePan=false;con.enableZoom=false;
con.minPolarAngle=.9;con.maxPolarAngle=1.66;con.minAzimuthAngle=-.35;con.maxAzimuthAngle=1.2;R.domElement.style.touchAction='pan-y';
let free=false;con.addEventListener('start',()=>free=true);

/* ---------- textures ---------- */
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
function canvas(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c}
function tex(c,srgb,rx=1,ry=1){const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;if(srgb)t.colorSpace=T.SRGBColorSpace;return t}
const TX=16,TY=5,cells=[...Array(TX*TY)].map(()=>[rnd(),rnd(),rnd()]);
function tiles(kind){return canvas(1024,1024,(g,w,h)=>{const a=w/TX,b=h/TY;
  g.fillStyle=kind==='c'?'#b9b3a2':'#303030';g.fillRect(0,0,w,h);
  cells.forEach(([r,s,q],n)=>{const x=(n%TX)*a,y=(n/TX|0)*b;
    if(kind==='c'){const L=24+r*13;const l=g.createLinearGradient(x,y,x+a*(s-.2),y+b);l.addColorStop(0,`hsl(${186+q*10} ${44+s*14}% ${L+4}%)`);l.addColorStop(1,`hsl(${190+q*8} 52% ${L-4}%)`);g.fillStyle=l}
    else{const v=150+r*60;const l=g.createLinearGradient(x,y,x+a,y+b*(s-.4));l.addColorStop(0,`rgb(${v+30},${v+30},${v+30})`);l.addColorStop(1,`rgb(${v-20},${v-20},${v-20})`);g.fillStyle=l}
    g.beginPath();g.roundRect(x+2,y+2,a-4,b-4,5);g.fill()})})}
const tc=tiles('c'),tb=tiles('b');
const terr=canvas(1024,1024,(g,w,h)=>{g.fillStyle='#d8cdbb';g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){g.fillStyle=['#b9a78c','#8d8475','#efe8da','#4c5f60','#c08a6c'][rnd()*5|0];g.globalAlpha=.75;g.beginPath();const x=rnd()*w,y=rnd()*h,r=2+rnd()*9;for(let k=0;k<6;k++){const an=k+rnd()*.7;g.lineTo(x+Math.cos(an)*r*(.5+rnd()*.6),y+Math.sin(an)*r*(.5+rnd()*.6))}g.fill()}});
const wood=canvas(512,512,(g,w,h)=>{g.fillStyle='#b08457';g.fillRect(0,0,w,h);for(let i=0;i<260;i++){g.strokeStyle=rnd()>.5?'#8d6440':'#c79c6d';g.globalAlpha=.25;g.beginPath();const y=rnd()*h;g.moveTo(0,y);g.bezierCurveTo(w*.3,y+8*rnd(),w*.6,y-8*rnd(),w,y+4);g.stroke()}});

/* ---------- room ---------- */
const std=(o)=>new T.MeshStandardMaterial(o),room=new T.Group();S.add(room);
function add(g,m,x=0,y=0,z=0,p=room,c=true){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=c;o.receiveShadow=true;p.add(o);return o}
const tm=(rx,ry)=>new T.MeshPhysicalMaterial({map:tex(tc,1,rx,ry),bumpMap:tex(tb,0,rx,ry),bumpScale:2.2,roughness:.24,clearcoat:.55,clearcoatRoughness:.14});
const LX=-.66,BZ=-.68;
add(new T.PlaneGeometry(3.4,2.75),tm(3.27,2.75),LX+1.7,1.375,BZ,room,false);
const plaster=std({color:'#e3d3bb',roughness:.93});
const lw=add(new T.PlaneGeometry(3.6,2.75),new T.MeshStandardMaterial({color:'#e3d3bb',roughness:.9,transparent:true}),LX,1.375,BZ+1.8,room,false);lw.rotation.y=Math.PI/2;
add(new T.PlaneGeometry(3.6,2.75),plaster,LX+3.4,1.375,BZ+1.8,room,false).rotation.y=-Math.PI/2;
const ceil=add(new T.PlaneGeometry(3.4,3.6),plaster,LX+1.7,2.75,BZ+1.8,room,false);ceil.rotation.x=Math.PI/2;
const fl=add(new T.PlaneGeometry(3.4,4.4),std({map:tex(terr,1,2.4,3),roughness:.42}),LX+1.7,0,BZ+2.2,room,false);fl.rotation.x=-Math.PI/2;
const tray=add(new RoundedBoxGeometry(1.3,.035,1.28,3,.012),std({map:tex(terr,1,1,1),color:'#cfd6d2',roughness:.16}),LX+.66,.008,BZ+.66);
const metal=std({color:'#b9b4aa',metalness:1,roughness:.26});
for(let i=0;i<9;i++)add(new T.BoxGeometry(.42,.004,.004),std({color:'#3d4242',roughness:.4}),.12,.0275,-.54+i*.009);
/* shelf, bottles */
const nz=BZ+.02;add(new RoundedBoxGeometry(.46,.022,.13,3,.008),std({color:'#efe7da',roughness:.4}),.70,1.16,nz+.055);
[['#c8643f',.045,.16],['#e8dcc6',.05,.2],['#33565b',.04,.13]].forEach(([c,r,h],i)=>{add(new T.CylinderGeometry(r*.72,r*.76,h,32),std({color:c,roughness:.35}),.58+i*.11,1.172+h/2,nz+.06);add(new T.CylinderGeometry(.011,.011,.03,16),metal,.58+i*.11,1.19+h,nz+.06)});
/* window on the back wall */
const wg=new T.Group();wg.position.set(1.62,1.84,BZ+.012);room.add(wg);
const pane=new T.Mesh(new T.PlaneGeometry(.62,.86),new T.MeshBasicMaterial({color:'#fff'}));wg.add(pane);
[[0,.44,.7,.035],[0,-.44,.7,.035],[-.33,0,.035,.9],[.33,0,.035,.9],[0,0,.02,.86]].forEach(([x,y,w,h])=>add(new T.BoxGeometry(w,h,.05),std({color:'#f3ece0',roughness:.6}),x,y,.02,wg));
/* towel */
const tg=new T.PlaneGeometry(.36,.72,40,30),tp=tg.attributes.position;for(let i=0;i<tp.count;i++){const x=tp.getX(i),y=tp.getY(i);tp.setZ(i,.018*Math.sin(x*42+y*2)*(1.1-y)+.01*Math.sin(x*17))}tg.computeVertexNormals();
const tw=canvas(256,256,(g,w,h)=>{g.fillStyle='#777';g.fillRect(0,0,w,h);for(let i=0;i<9000;i++){g.fillStyle=rnd()>.5?'#999':'#555';g.fillRect(rnd()*w,rnd()*h,2,2)}});
/* plant */
const pl=new T.Group();pl.position.set(2.2,0,BZ+.45);room.add(pl);add(new T.CylinderGeometry(.15,.12,.3,40),std({color:'#c07a57',roughness:.85}),0,.15,0,pl);
const leaf=new T.Shape();leaf.moveTo(0,0);leaf.quadraticCurveTo(.09,.2,0,.52);leaf.quadraticCurveTo(-.09,.2,0,0);const lg=new T.ShapeGeometry(leaf,14),lp=lg.attributes.position;for(let i=0;i<lp.count;i++){const y=lp.getY(i);lp.setZ(i,y*y*.9-Math.abs(lp.getX(i))*.5)}lg.computeVertexNormals();
for(let i=0;i<17;i++){const l=add(lg,std({color:new T.Color().setHSL(.36+rnd()*.05,.36,.2+rnd()*.1),roughness:.5,side:T.DoubleSide}),0,.28,0,pl);l.rotation.set(.1+rnd()*.5,i*2.4,0,'YXZ');l.scale.setScalar(.8+rnd()*.75)}
/* stool */
const stool=new T.Group();room.add(stool);const wm=std({map:tex(wood,1),roughness:.55});add(new RoundedBoxGeometry(.38,.04,.42,4,.015),wm,-.02,.4,0,stool);
for(const x of[-.16,.12])for(const z of[-.16,.16])add(new T.CylinderGeometry(.018,.014,.38,20),wm,x,.2,z,stool);

/* ---------- the column ---------- */
const CX=LX+.045,OY=[1.54,1.38,1.22,1.06,.90,.74,.58,.42];
const near=y=>OY.reduce((b,x,i)=>Math.abs(x-y)<Math.abs(OY[b]-y)?i:b,0);
function rows(seat,H){const top=H-(seat?.33*H/1.66:0),a=near(top-.24*H/1.66),b=near(top-.57*H/1.66);return seat?[a,b,-1,-1]:[a,b,near(.50*H/1.66),near(.74*H/1.66)]}
const white=new T.MeshPhysicalMaterial({color:'#f6f3ec',roughness:.3,clearcoat:.5,clearcoatRoughness:.2});
{const sh=new T.Shape(),w=.075,d=.022;sh.absellipse(0,0,d,w,0,Math.PI*2);
 const pts=[];for(let i=0;i<48;i++){const a=i/48*Math.PI*2,c=Math.cos(a),s=Math.sin(a);pts.push(new T.Vector2(Math.sign(c)*Math.abs(c)**.45*d,Math.sign(s)*Math.abs(s)**.45*w))}
 const path=[];for(let i=0;i<=20;i++)path.push([CX,.2+i/20*1.68]);for(let i=1;i<=18;i++){const a=i/18*Math.PI/2;path.push([CX+.26*(1-Math.cos(a)),1.88+.26*Math.sin(a)])}for(let i=1;i<=8;i++)path.push([CX+.26+i/8*.46,2.14]);
 const pos=[],ix=[],N=pts.length;path.forEach(([x,y],i)=>{const p=path[Math.max(0,i-1)],n=path[Math.min(path.length-1,i+1)],tx=n[0]-p[0],ty=n[1]-p[1],l=Math.hypot(tx,ty),nx=ty/l,ny=-tx/l;pts.forEach(q=>pos.push(x+nx*q.x,y+ny*q.x,q.y))});
 for(let i=0;i<path.length-1;i++)for(let j=0;j<N;j++){const a=i*N+j,b=i*N+(j+1)%N;ix.push(a,b,a+N,b,b+N,a+N)}
 for(const e of[0,path.length-1]){const c=pos.length/3;pos.push(path[e][0],path[e][1],0);for(let j=0;j<N;j++)e?ix.push(e*N+j,c,e*N+(j+1)%N):ix.push(j,(j+1)%N,c)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();white.side=T.DoubleSide;add(g,white)}
const outs=[],om=()=>std({color:'#26373a',roughness:.35,emissive:'#7fd8e6',emissiveIntensity:0});
OY.forEach(y=>{const m=om();for(const k of[-.02,.02])add(new RoundedBoxGeometry(.008,.014,.112,2,.004),m,CX+.0235,y+k,0);outs.push(m)});
const hm=om();add(new RoundedBoxGeometry(.24,.008,.115,2,.004),hm,CX+.575,2.1165,0);
/* handle on the side wall, reachable from outside and from the standing spot. press = start / finish, turn = heat */
const TY0=1.04,TX0=.20,tap=new T.Group();tap.position.set(TX0,TY0,BZ+.008);tap.scale.setScalar(1.35);room.add(tap);
{const c=add(new T.CylinderGeometry(.034,.034,.016,48),metal,0,0,.006,tap);c.rotation.x=Math.PI/2}
const knob=new T.Group();tap.add(knob);{const k=add(new T.CylinderGeometry(.029,.03,.042,48),white,0,0,.034,knob);k.rotation.x=Math.PI/2;add(new RoundedBoxGeometry(.013,.085,.016,3,.005),metal,0,.024,.06,knob)}
/* heat mark */
const mark=add(new T.SphereGeometry(.0055,20,14),std({color:'#d9482b',emissive:'#d9482b',emissiveIntensity:.25,roughness:.4}),-.034,.034,.004,tap);
/* hand shower stays on the column */
{const g=new T.Group();g.position.set(CX+.004,.60,.082);room.add(g);const h=add(new T.CapsuleGeometry(.0115,.15,8,24),white,0,0,.018,g);h.rotation.z=.12;const d=add(new T.CylinderGeometry(.036,.03,.018,48),white,.016,.10,.02,g);d.rotation.z=-1.15;add(new RoundedBoxGeometry(.03,.03,.03,3,.006),metal,0,.01,.004,g)}
/* one warm light behind the column. it fades together with the water */
const gt=new T.CanvasTexture(canvas(128,512,(g,w,h)=>{const d=g.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const a=Math.abs(x/w-.5)*2,b=clamp(Math.min(y,h-y)/(h*.16)),k=(y*w+x)*4;d.data[k]=d.data[k+1]=d.data[k+2]=255;d.data[k+3]=255*Math.pow(clamp(1-a),2.2)*b*b*(3-2*b)}g.putImageData(d,0,0)}));
const gCold=new T.Color().setRGB(.25,.55,1),gHot=new T.Color().setRGB(1,.68,.31),hot=t=>ss(A(1)-1.1,A(1)-.4,t);
const glow=new T.Mesh(new T.PlaneGeometry(.95,2.05),new T.MeshBasicMaterial({map:gt,transparent:true,depthWrite:false,opacity:0,blending:T.AdditiveBlending,toneMapped:false}));glow.renderOrder=.5;glow.rotation.y=Math.PI/2;glow.position.set(LX+.004,1.08,0);room.add(glow);
/* distance sensor on the side wall, right above the handle, so the back is never between it and the hand. no camera */
const EX=TX0,EY=TY0+.30;add(new RoundedBoxGeometry(.08,.08,.014,4,.006),metal,EX,EY,BZ+.012);const eye=add(new RoundedBoxGeometry(.056,.056,.012,4,.005),std({color:'#1b2b2e',roughness:.25,emissive:'#ff8a1e',emissiveIntensity:0}),EX,EY,BZ+.018);
/* towel hooks outside the shower */
const HX=[1.13,1.36,1.59,1.82],HY=1.22,hooks=HX.map((x,i)=>{const g=new T.Group();g.position.set(x,HY,BZ);room.add(g);const pl=add(new T.CylinderGeometry(.047,.047,.016,64),metal,0,0,.01,g);pl.rotation.x=Math.PI/2;
 const rot=new T.Group();g.add(rot);const w=std({map:tex(wood,1,.3,.3),roughness:.5});const d=add(new T.CylinderGeometry(.036,.038,.03,64),w,0,0,.03,rot);d.rotation.x=Math.PI/2;const p=add(new T.CapsuleGeometry(.0085,.05,8,20),w,0,.012,.07,rot);p.rotation.x=Math.PI/2-.35;
 const mk=add(new RoundedBoxGeometry(.007,.02,.004,2,.0015),std({color:'#3a2618',roughness:.5}),0,.022,.046,rot);
 for(let n=1;n<=i;n++){const a=n*.55,m=mk.clone();m.position.set(.022*Math.sin(a),.022*Math.cos(a),.046);m.rotation.z=-a;rot.add(m)}
 const gl=new T.Mesh(new T.TorusGeometry(.058,.006,14,64),new T.MeshBasicMaterial({color:'#ffdf9a',transparent:true,opacity:0,toneMapped:false}));gl.position.z=.01;g.add(gl);
 const tq=tg.clone();tq.scale(.52,[.95,.86,.98,.9][i],1);const tm=add(tq,std({color:['#e39a80','#e9e0cd','#4c7f86','#c9a14e'][i],roughness:1,bumpMap:tex(tw,0,3,6),bumpScale:3,side:T.DoubleSide}),0,-.36,.075,g);
 return{rot,gl,g,tq:tm}});
/* behind the wall */
const back=new T.Group();back.visible=false;room.add(back);const vm=[];
{const pipe=c=>std({color:c,metalness:.75,roughness:.3}),tube=(p,r,m)=>{const o=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(a=>new T.Vector3(...a)),false,'catmullrom',.05),60,r,14),m);back.add(o)};
 const px=LX-.07;[2.02,...OY].map(y=>[y]).forEach(([y],i)=>{const m=std({color:'#3d5054',emissive:'#5fd0e2',emissiveIntensity:0,roughness:.3});vm.push(m);
  tube([[px,y,.20],[px,y,.08],[LX+.02,y,.0]],.011,pipe('#c78a5c'));const v=new T.Mesh(new RoundedBoxGeometry(.045,.05,.07,3,.01),m);v.position.set(px,y,.14);back.add(v)});
 tube([[px,.14,.20],[px,1.1,.20],[px,2.02,.20]],.016,pipe('#c78a5c'));
 const box=new T.Mesh(new RoundedBoxGeometry(.05,.2,.14,3,.012),std({color:'#f1ede4',roughness:.5}));box.position.set(px,1.27,.42);back.add(box);
 vm.forEach((m,i)=>{const y=[2.02,...OY][i];tube([[px,y,.18],[px,mix(y,1.27,.5),.34],[px,1.27,.36]],.0035,std({color:'#d9482b',roughness:.6}))})}

/* ---------- lights ---------- */
const key=new T.SpotLight('#fff',60,9,.62,.6,2);key.position.set(2.3,2.6,2.6);key.target.position.set(-.1,.95,-.1);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0004;key.shadow.normalBias=.012;key.shadow.radius=6;S.add(key,key.target);
const fill=new T.PointLight('#ffd9ae',2,5,2);fill.position.set(.2,2.5,.7);S.add(fill);
const wl=new T.RectAreaLight?new T.PointLight('#dff0ff',4,5,2):0;wl.position.set(1.6,1.75,-.1);S.add(wl);
const hemi=new T.HemisphereLight('#fff6e8','#6d8a88',.5);S.add(hemi);

/* ---------- person ---------- */
const dec=(s,C)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new C(u.buffer)};
const BD=window.BODY,jp=BD.jp,V3=(a)=>new T.Vector3(...a);
const g0=new T.BufferGeometry();{const p=dec(BD.p,Int16Array),n=dec(BD.n,Int16Array);g0.setAttribute('position',new T.Float32BufferAttribute(Float32Array.from(p,x=>x/16000),3));g0.setAttribute('normal',new T.Float32BufferAttribute(Float32Array.from(n,x=>x/32000),3));
 g0.setAttribute('skinIndex',new T.Uint16BufferAttribute(Uint16Array.from(dec(BD.si,Uint8Array)),4));const w=Float32Array.from(dec(BD.sw,Uint8Array),x=>x/255);for(let i=0;i<w.length;i+=4){const s=w[i]+w[i+1]+w[i+2]+w[i+3]||1;for(let k=0;k<4;k++)w[i+k]/=s}g0.setAttribute('skinWeight',new T.Float32BufferAttribute(w,4));g0.setIndex(new T.Uint16BufferAttribute(dec(BD.i,Uint16Array),1))}
const bones=BD.bones.map(([n])=>{const b=new T.Bone();b.name=n;return b}),by={};BD.bones.forEach(([n,p],i)=>{by[n]=bones[i];const h=V3(jp[n]);if(p>=0){bones[p].add(bones[i]);h.sub(V3(jp[BD.bones[p][0]]))}bones[i].position.copy(h)});
const U={uF:{value:new T.Vector4()},uWet:{value:0},uMap:{value:0},uT:{value:0}};
const skin=new T.MeshPhysicalMaterial({color:'#b58467',roughness:.55,sheen:.25,sheenColor:new T.Color('#ffb999'),sheenRoughness:.5,clearcoat:.0,clearcoatRoughness:.18});
skin.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
 s.vertexShader='varying vec3 vR;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvR=position;');
 s.fragmentShader=`varying vec3 vR;uniform vec4 uF;uniform float uWet,uMap,uT;
 float hh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
 float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+1.),f.x),f.y);}
 vec4 zone(){float y=vR.y;float a=smoothstep(1.43,1.46,y),b=smoothstep(1.21,1.25,y),c=smoothstep(.83,.87,y);float arm=smoothstep(.19,.22,abs(vR.x));vec4 z=vec4(a,(1.-a)*b,(1.-b)*c,1.-c);return mix(z,vec4(0.,1.,0.,0.),arm*step(.8,y));}
 `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float ax=abs(vR.x),y=vR.y;float leg=smoothstep(0.,.006,y-(.80+.62*ax));float neck=1.235+.03*smoothstep(.0,.09,ax)-.03*smoothstep(.105,.15,ax);float top=1.-smoothstep(0.,.006,y-neck);
 float strap=smoothstep(.062,.067,ax)*(1.-smoothstep(.098,.103,ax))*step(1.2,y)*(1.-step(1.42,y));float side=1.-smoothstep(.152,.158,ax);
 float suit=leg*max(top,strap)*mix(1.,side,step(1.02,y))*step(ax,.24)*step(.76,y);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.085,.10),suit);
 float blush=smoothstep(.03,.0,length(vec2(ax-.045,y-1.525)))*step(.09,vR.z);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.24,.17),blush*.25);
 float lip=smoothstep(.024,.016,length(vec2(vR.x,(y-1.497)*2.4)))*step(.125,vR.z);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.12,.10),lip*.55);
 float run=max(max(uF.x,uF.y*step(y,1.45)),max(uF.z*step(y,1.2),uF.w*step(y,.85)));
 float st=smoothstep(.62,.86,nn(vec2(vR.x*75.+vR.z*60.,y*7.+uT*3.2)))*run;
 diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.10*uWet),vec3(.80,.88,.90),st*.11);
 vec4 zz=zone();float act=dot(zz,uF);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.36,.30,.26),vec3(.05,.42,.52),act)*(1.-.72*suit),uMap*.9);
 float ln=vR.z>.03?mix(1.535,1.615,smoothstep(.03,.115,vR.z)):mix(1.475,1.535,smoothstep(-.04,.03,vR.z));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.026,.011,.007),smoothstep(-.001,.004,y-ln)*step(vR.z,.14));`)
 .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.40-.16*st,uWet);')};
const ch=new T.Group();S.add(ch);bones[0].updateMatrixWorld(true);const skel=new T.Skeleton(bones);
const body=new T.SkinnedMesh(g0,skin);body.castShadow=body.receiveShadow=true;body.frustumCulled=false;ch.add(bones[0],body);body.updateMatrixWorld(true);body.bind(skel);
/* hair */
{const p=g0.attributes.position,n=g0.attributes.normal,q=new Float32Array(p.array),m=[];
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),line=z>.03?mix(1.535,1.615,ss(.03,.115,z)):mix(1.475,1.535,ss(-.04,.03,z));const e=y-line;m[i]=e;const k=.0005+.0145*ss(.004,.034,e);q[i*3]=x+n.getX(i)*k;q[i*3+1]=y+n.getY(i)*k;q[i*3+2]=z+n.getZ(i)*k}
 const ix=[],o=g0.index;for(let i=0;i<o.count;i+=3){const a=o.getX(i),b=o.getX(i+1),c=o.getX(i+2);if(Math.min(m[a],m[b],m[c])>.004&&p.getZ(a)<.135)ix.push(a,b,c)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(q,3));g.setAttribute('skinIndex',g0.attributes.skinIndex);g.setAttribute('skinWeight',g0.attributes.skinWeight);g.setIndex(ix);g.computeVertexNormals();
 const hb=canvas(512,512,(c,w,h)=>{c.fillStyle='#777';c.fillRect(0,0,w,h);for(let i=0;i<900;i++){c.strokeStyle=rnd()>.5?'#aaa':'#444';c.beginPath();const x=rnd()*w;c.moveTo(x,0);c.lineTo(x+rnd()*20,h);c.stroke()}});
 const hm=new T.MeshPhysicalMaterial({color:'#2c1b14',roughness:.42,clearcoat:.25,clearcoatRoughness:.35});const h=new T.SkinnedMesh(g,hm);h.castShadow=true;h.frustumCulled=false;ch.add(h);h.bind(skel,body.bindMatrix);
 const bun=new T.Mesh(new T.TorusKnotGeometry(.021,.017,120,20,2,3),hm);bun.position.set(0,1.655-jp.head[1],-.045-jp.head[2]);bun.castShadow=true;by.head.add(bun)}

const q1=new T.Quaternion,q2=new T.Quaternion,gq=new T.Quaternion,inv=new T.Matrix4;
const mq=b=>b.getWorldQuaternion(q1).premultiply(q2.copy(gq).invert()),mp=b=>b.getWorldPosition(new T.Vector3).applyMatrix4(inv);
function aim(b,from,to){const w=new T.Quaternion().setFromUnitVectors(from.clone().normalize(),to.clone().normalize()),p=mq(b.parent).clone();b.quaternion.copy(p.invert().multiply(w));b.updateWorldMatrix(false,true)}
const restD=(a,b)=>V3(jp[b]).sub(V3(jp[a]));
function ik(a,b,c,target,pole){const S0=mp(by[a]),l1=restD(a,b).length(),l2=restD(b,c).length(),d=target.clone().sub(S0),L=clamp(d.length(),Math.abs(l1-l2)+.01,l1+l2-.003);d.normalize();const x=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-x*x)),pp=pole.clone().addScaledVector(d,-pole.dot(d)).normalize(),E=S0.clone().addScaledVector(d,x).addScaledVector(pp,h),W=S0.clone().addScaledVector(d,L);aim(by[a],restD(a,b),E.clone().sub(S0));aim(by[b],restD(b,c),W.sub(E))}
const v=(x,y,z)=>new T.Vector3(x,y,z),rootY=jp.root[1];
let bodyX=0,headTop=1.66,clock=0,hw=0;const handW=new T.Vector3,handL=new T.Vector3,tv0=new T.Vector3,tv1=new T.Vector3;
const HP=[[v(.17,1.60,.05),v(1,.15,.25)],[v(-.055,1.285,.155),v(.8,-.5,.5)],[v(.15,1.01,.13),v(1,0,-.4)],[v(.13,.82,.15),v(1,-.1,-.5)]];
const HS=[[v(.17,1.265,.05),v(1,.15,.25)],[v(-.055,.95,.155),v(.8,-.5,.5)],[v(.15,.70,.13),v(1,0,-.4)],[v(.13,.58,.26),v(1,-.1,-.5)]];
function person(t){
  const H=TALL[st.who],sit=st.pose==='seat',seat=sit?ss(A(1)+5.5,A(1)+6.7,t)*(1-ss(A(8)+.3,A(8)+1.4,t)):0;
  const hx=HX[HN[st.who]],go=[ss(A(1)+.3,A(1)+3.4,t),ss(A(1)+3.3,A(1)+4.7,t),ss(A(8)+(sit?1.4:.4),A(8)+3.7,t),ss(A(8)+5.3,A(8)+9.4,t)];
  const face=ss(A(1)+4.1,A(1)+5.5,t),aside=ss(A(4)+.1,A(4)+1.3,t)*(1-ss(A(5)+.05,A(5)+1.15,t))*(sit?0:1),x0=sit?.34*(1-seat):0;
  const sens=win(listenAt,listenAt+1.7,clock,.55),tch=win(tapAt,tapAt+1.5,clock,.5),pr=win(A(6)+.7,A(6)+2.6,t,.75),reach=Math.max(tch,pr);
  ch.scale.setScalar(H/1.66);
  bodyX=mix(mix(mix(hx+.24,.50,go[0]),x0,go[1]),mix(hx-.20,2.7,go[3]),go[2])+.44*aside;ch.position.set(bodyX,.026,.06*aside);ch.rotation.y=mix(-Math.PI/2,Math.PI/2,face);
  const ph=bodyX*6.2,wk=clamp([...go,aside].reduce((m,x)=>m+Math.sin(Math.PI*clamp(x)),0)*1.4),hk=win(.5,2.9,t,.8);
  hooks.forEach((h,i)=>{const mine=i===HN[st.who],a=ss(1.4,2.1,t)*(1-ss(A(8)+4.3,A(8)+4.9,t));h.rot.rotation.z=mine?-.85*a:0;h.gl.material.color.copy(gCold).lerp(gHot,hot(t));h.gl.material.opacity=mine?a*Math.max((t<A(1)-.6?.6+.35*Math.sin(clock*3):1)*(1-ss(A(1)+2.2,A(1)+3.2,t)),ss(A(8)+.2,A(8)+1,t)):0;
    const held=mine?ss(A(8)+4.2,A(8)+4.7,t):0;h.tq.position.set(0,-.36,.075);h.tq.rotation.y=0;if(held>0){h.tq.position.lerp(tv0.copy(handL).sub(h.g.position).add(tv1.set(.05,-.34,.03)),held);h.tq.rotation.y=.75*held}});
  const push=Math.max(win(A(6)+1.5,A(6)+2.1,t,.2),closeAt?win(tapAt+.5,tapAt+1.1,clock,.2):0);knob.position.z=-.013*push;knob.rotation.z+=((38-heat(t))*.16-knob.rotation.z)*.2;mark.material.emissiveIntensity=.3+1.4*push;
  const u=frozen?1.5:clock-handAt;hw=ss(0,.6,u)*(1-ss(3.4,4.3,u))*(t<A(1)+6.3||t>A(8)?0:1);
  const scrub=win(A(2)+1,A(3)-.2,t,1)*(1-hw)*(1-sens)*(1-tch),soap=win(A(4)+1.4,A(5)-.2,t,1)*(sit?0:1),up=Math.max(win(A(7)-.5,A(8)+.2,t,1.4),focus===0&&t>A(3)&&t<A(6)?.45*on(t):0)*(focus<2?1:.35),br=Math.sin(clock*1.7)*.5+.5;
  bones.forEach(b=>b.quaternion.identity());
  by.root.position.y=rootY-.335*seat+Math.abs(Math.sin(ph))*.012*wk-.004;by.root.position.z=jp.root[2]-.03*seat;
  by.spine02.rotation.x=.02*br+.05*seat;by.spine01.rotation.x=-.03*br-.05*up;by.spine03.rotation.y=.06*Math.sin(ph)*wk;
  by.neck01.rotation.x=-.10*up+.06*(1-up);by.neck02.rotation.x=-.12*up;by.head.rotation.x=-.24*up+.05*(1-up)+.10*reach;
  ch.updateMatrixWorld(true);gq.copy(ch.quaternion);inv.copy(ch.matrixWorld).invert();
  for(const s of['L','R']){const k=s==='L'?1:-1,sw=Math.sin(ph)*k*wk;
    const an=v(k*mix(.098,.13,seat),jp['foot.L'][1]+Math.max(0,Math.cos(ph)*k)*.07*wk,mix(.005,.40,seat)+sw*.17);
    ik('upperleg01.'+s,'lowerleg01.'+s,'foot.'+s,an,v(k*.34,0,1));by['foot.'+s].quaternion.copy(mq(by['lowerleg01.'+s]).clone().invert());by['foot.'+s].updateWorldMatrix(false,true);
    const dy=-.335*seat,h=v(k*.235,.80,.05-sw*.18),pole=v(k*.6,-.35,mix(-1,-.35,Math.max(seat*.8,soap)));h.lerp(v(k*.13,.60,.30),seat);
    const rub=Math.sin(clock*3.1+(k>0?0:2.2));h.lerp(v(k*(.135+.02*Math.cos(clock*5+k)),1.60+.028*Math.sin(clock*5+k*2)+dy,.02+.03*Math.cos(clock*5)),scrub);pole.lerp(v(k,.1,.35),scrub);h.lerp(k>0?v(-.10+.03*rub,1.26+.05*rub+dy,.16):v(.05,1.02+.06*rub+dy,.17),soap);
    if(s==='R')h.lerp(ch.worldToLocal(v(hx+.05,HY-.02,BZ+.20)),hk);
    else{h.lerp(ch.worldToLocal(v(hx+.02,HY-.06,BZ+.17)),win(A(8)+3.1,A(8)+5.4,t,.9));h.lerp(v(.06,1.16,.27),ss(A(8)+4.6,A(8)+5.6,t));h.lerp(ch.worldToLocal(v(EX+.0,EY-.09-.10*seat,BZ+.19)),sens);h.lerp(ch.worldToLocal(v(TX0+.02,TY0-.03,BZ+.16)),reach);const p=(seat>.5?HS:HP)[handZ];h.lerp(p[0],hw);pole.lerp(p[1],hw)}
    ik('upperarm01.'+s,'lowerarm01.'+s,'wrist.'+s,h,pole);
    if(s==='L'){by['wrist.L'].getWorldPosition(handW);handL.copy(handW)}}
  headTop=mix(1.66,1.33,seat)*H/1.66+.026;stool.visible=st.pose==='seat';
  return{seat,soap}}

/* ---------- foam ---------- */
const cand=[];{const p=g0.attributes.position;for(let i=0;i<p.count;i++){const x=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i);if((y>1.12&&y<1.36&&x<.17)||(x>.2&&x<.38&&y>1.08))cand.push(i)}}
const FN=430,foam=new T.InstancedMesh(new T.SphereGeometry(1,12,10),new T.MeshPhysicalMaterial({color:'#fff',roughness:.35,transparent:true,opacity:.93,sheen:.4}),FN);foam.frustumCulled=false;S.add(foam);
const fi=[...Array(FN)].map(()=>[cand[rnd()*cand.length|0],.007+rnd()*rnd()*.024]);const fM=new T.Matrix4,fv=new T.Vector3;
function foamUp(a){foam.visible=a>.02;if(!foam.visible)return;fi.forEach(([i,r],n)=>{body.getVertexPosition(i,fv).applyMatrix4(ch.matrixWorld);fM.makeScale(r*a,r*a*.8,r*a).setPosition(fv);foam.setMatrixAt(n,fM)});foam.instanceMatrix.needsUpdate=true}

/* ---------- water ---------- */
const WN=8800,wgm=new T.InstancedBufferGeometry();wgm.index=new T.PlaneGeometry(1,1).index;wgm.setAttribute('position',new T.PlaneGeometry(1,1).attributes.position);
{const a=new Float32Array(WN*4);for(let i=0;i<WN;i++){a[i*4]=i%4;a[i*4+1]=rnd();a[i*4+2]=rnd();a[i*4+3]=rnd()}wgm.setAttribute('a',new T.InstancedBufferAttribute(a,4))}wgm.instanceCount=WN;
const WU={uF:U.uF,uT:U.uT,uY:{value:new T.Vector4()},uB:{value:0},uH:{value:1.66},uHX:{value:0},uC:{value:new T.Color('#e9fbff')},uO:{value:.62},uP:{value:0}};
const wmat=new T.ShaderMaterial({uniforms:WU,transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:`attribute vec4 a;uniform vec4 uF,uY;uniform float uT,uB,uH,uHX,uP;varying vec2 vU;varying float vA;
 float h(float x){return fract(sin(x*91.7)*4375.5);}
 void main(){float z=a.x,f=z<.5?uF.x:z<1.5?uF.y:z<2.5?uF.z:uF.w;float r1=a.y,r2=a.z,r3=a.w,r4=h(r1+r2*7.),r5=h(r3+r1*3.);
 vec3 p,V;float len=.05,w=.0030;vA=1.;
 if(z<.5){float ring=sqrt(r2)*.105;float an=r3*6.283;vec3 o=vec3(uHX+(floor(r2*14.)/14.-.5)*.215,2.11,(floor(r3*8.)/8.-.44)*.10);float rad=length(vec2(o.x-uB-.045,o.z));
   float yh=rad<.095?uH-.10*rad*rad/.009:uH-.29;float tt=fract(uT*1.25+r1)*.8;float v0=1.7,g=9.;float D=2.11-yh;float th=(-v0+sqrt(v0*v0+2.*g*D))/g;
   if(tt<th){V=vec3(0.,-v0-g*tt,0.);p=o+vec3(0.,-v0*tt-.5*g*tt*tt,0.);len=.085;}
   else{float s=tt-th;vec2 d=normalize(vec2(o.x-uB-.045,o.z)+vec2(r4-.5,r5-.5)*.1);float k=.25+.75*r4;vec3 q=vec3(d.x*k,.75*r5,d.y*k);p=vec3(o.x,yh,o.z)+q*s-vec3(0.,4.9*s*s,0.);V=q-vec3(0.,9.8*s,0.);len=.018;w=.0032;vA=.75;}}
 else{float y0=z<1.5?uY.x:z<2.5?uY.y:uY.z;if(z>2.5&&r4>.5)y0=uY.w;float zz=(floor(r2*9.)/8.-.5);vec3 o=vec3(${(CX+.028).toFixed(3)},y0+(r3>.5?.02:-.02),zz*.10);vec3 v0=vec3(2.6,.62+.06*r5,zz*.85);float g=7.;
   float dist=uB-(z>2.5?.075:.105)-o.x+zz*zz*.10;float th=dist/2.6;if(uP>.5){v0=vec3(.85+.2*r4,.1,zz*.5);th=9.;y0=0.;}float tt=fract(uT*1.45+r1)*.69;
   if(uB>.4&&uP<.5)f=0.;
   if(tt<th){p=o+v0*tt-vec3(0.,.5*g*tt*tt,0.);V=v0-vec3(0.,g*tt,0.);len=.06;}
   else{float s=tt-th;vec3 h0=o+v0*th-vec3(0.,.5*g*th*th,0.);vec3 q=vec3(-.15-.6*r4*r4,.9*r5-.1,(r4-.5)*1.5+zz*.8);p=h0+q*s-vec3(0.,4.9*s*s,0.);V=q-vec3(0.,9.8*s,0.);len=.017;w=.003;vA=.75;}}
 if(r5*.98+.01>f)vA=0.;if(p.y<.03)vA=0.;
 vec4 c=viewMatrix*vec4(p,1.);vec3 vv=(viewMatrix*vec4(normalize(V),0.)).xyz;vec2 d=normalize(vv.xy+1e-4);float fs=max(.25,length(vv.xy));
 c.xy+=d*position.y*len*fs+vec2(-d.y,d.x)*position.x*w*2.2;vU=position.xy*2.;gl_Position=projectionMatrix*c;if(vA<=0.)gl_Position=vec4(2.);}`,
 fragmentShader:`uniform vec3 uC;uniform float uO;varying vec2 vU;varying float vA;void main(){float e=1.-vU.x*vU.x;float l=1.-vU.y*vU.y;gl_FragColor=vec4(uC*(.72+.5*e*e),e*sqrt(max(l,0.))*uO*vA);
 #include <colorspace_fragment>
 }`});
const wat=new T.Mesh(wgm,wmat);wat.frustumCulled=false;wat.renderOrder=3;S.add(wat);
/* steam + floor rings */
const sg=new T.CanvasTexture(canvas(256,256,(g)=>{for(let i=0;i<26;i++){const x=60+rnd()*136,y=60+rnd()*136,r=30+rnd()*50,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(255,255,255,.10)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,256,256)}}));
const steam=[...Array(16)].map((_,i)=>{const s=new T.Sprite(new T.SpriteMaterial({map:sg,transparent:true,depthWrite:false,opacity:0}));s.userData=[rnd(),rnd()-.5,rnd()-.5,.7+rnd()*.7];s.renderOrder=4;S.add(s);return s});
const rings=[...Array(26)].map(()=>{const r=new T.Mesh(new T.RingGeometry(.86,1,40),new T.MeshBasicMaterial({color:'#fff',transparent:true,opacity:0,depthWrite:false}));r.rotation.x=-Math.PI/2;r.userData=[rnd(),rnd(),rnd()];S.add(r);return r});
const halo=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(canvas(128,128,g=>{g.strokeStyle='#fff';g.lineWidth=7;g.beginPath();g.arc(64,64,50,0,7);g.stroke();const q=g.createRadialGradient(64,64,0,64,64,50);q.addColorStop(0,'rgba(255,255,255,.35)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fill()})),transparent:true,depthTest:false,depthWrite:false,color:'#ffdf9a',opacity:0}));halo.renderOrder=6;S.add(halo);
const cW=new T.Color('#e9fbff'),cC=new T.Color('#8fcaff');let haze=0,wet=0,lum=0;const fs=[0,0,0,0];

/* ---------- ui ---------- */
let t=0,playing=false,cur=-1;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const stage=()=>{const i=ST.findIndex(s=>t<s.b);return i<0?8:i};
const jump=(x,keep)=>{if(!keep)replay(x);t=x;free=false;play(true);cur=-1;sync()};
function seg(id,o,k){$(id).innerHTML=o.map(([v,l])=>`<button type="button" data-v="${v}">${l}</button>`).join('');$(id).onclick=e=>{const b=e.target.closest('button');if(!b)return;st[k]=b.dataset.v;if(k==='pose'){if(!usable(focus))focus=1;seq=seq.map(([z,d])=>[usable(z)?z:1,d]);cur=-1;sync()}else jump(0)}}
seg('who',WHO,'who');seg('time',[['morn','בוקר'],['eve','ערב']],'time');seg('sea',[['win','חורף'],['sum','קיץ']],'sea');seg('pose',[['stand','בעמידה'],['seat','בישיבה']],'pose');
$('hand').innerHTML=HAND.map((h,i)=>`<button type="button" data-v="${i}">${h}</button>`).join('');
/* washing: first the hand goes near the sensor, then rests on the body. the same in the ending */
function place(z,now){handZ=z;moved=false;if(now)handAt=clock;else{listenAt=clock;handAt=clock+1.35}}
$('hand').onclick=e=>{const b=e.target.closest('button');if(!b)return;const z=+b.dataset.v;mine=true;
  place(z);if(stage()===7){dur=Math.min(3,dur+.5);hold=clock+6}else hold=clock+7;play(true);cur=-1;sync()};
$('step').onclick=()=>jump(stage()===4?A(5)+.02:A(4)+.05,true);
$('press').onclick=()=>{if(stage()===7){if(t<A(7)+11)dur=Math.max(.5,dur-.5);tapAt=clock;closeAt=clock+1;play(true)}else{hold=0;jump(A(6)+.6,true)}};
const turn=d=>{tapAt=clock;if(stage()===7)heatE=clamp(heatE+d,24,42);else{heatW=clamp(heatW+d,24,42);heatE=Math.min(heatE,heatW)}hold=Math.max(hold,clock+1.6);play(true);cur=-1;sync()};
$('cool').onclick=()=>turn(-1);$('warm').onclick=()=>turn(1);
$('forget').onclick=()=>{if(stage()===8&&snapM){MEM[st.who]=JSON.parse(snapM);for(const k in PEND)if(k[0]===st.who)delete PEND[k];snapM=null;note='היום לא נחשב. התוכנית נשארה כמו שהייתה.'}
  else{MEM[st.who]={};for(const k in PEND)if(k[0]===st.who)delete PEND[k];note='התוכנית נמחקה.'}cur=-1;sync()};
const mins=d=>({.5:'חצי דקה',1:'דקה',1.5:'דקה וחצי',2:'שתי דקות',2.5:'שתי דקות וחצי',3:'שלוש דקות'})[d];
const way=p=>p.map(x=>Z[x[0]]).join(' ← ');
const say=m=>`<b>${way(m.p)}</b>, סיום ב<b>${Z[m.fz]}</b>`;
/* learning: the first shower is the setup. later, a change must happen twice in a row */
function learn(){saved=true;if(guest()){note='מתלה של אורחים, ולכן לא נשמר כלום.';return}
  const m=own(),now={p:seq.map(([z,d],i)=>[z,d||Math.max(1,Math.round(sec[i]/4))]).filter((x,i,a)=>!i||x[0]!==a[i-1][0]),w:heatW,fz:focus,e:heatE,d:dur},k=st.who+slot(),J=JSON.stringify,w=WHEN[st.time]+' '+SEA[st.sea];snapM=J(MEM[st.who]);
  if(!m){const b=mem();MEM[st.who][slot()]=now;note=b?`התוכנית נשמרה גם ${SEA[st.sea]}: ${say(now)}.`:`המקלחת הראשונה ${w} היא ההגדרה: ${say(now)}.`}
  else if(J(m)===J(now)){delete PEND[k];snapM=null;note='כמו בפעם הקודמת. אין מה לעדכן.'}
  else if(PEND[k]===J(now)){MEM[st.who][slot()]=now;delete PEND[k];note=`פעם שנייה ברצף. התוכנית עודכנה: ${say(now)}.`}
  else{PEND[k]=J(now);note='היום היה אחרת. אם זה יחזור גם בפעם הבאה, התוכנית תתעדכן.'}
  sync()}
function play(p){playing=p;$('pi').setAttribute('d',p?'M6 4h4v16H6zM14 4h4v16h-4z':'M7 4l13 8-13 8z');$('play').setAttribute('aria-label',p?'השהיה':'ניגון')}
$('marks').innerHTML=ST.map((s,i)=>`<button type="button" style="--w:${s.d}" data-i="${i}">${s.n}</button>`).join('');
$('marks').onclick=e=>{const b=e.target.closest('button');if(b)jump(ST[b.dataset.i].a+.05)};
$('seek').oninput=e=>{t=e.target.value/1000*END;replay(t);cur=-1};
$('play').onclick=()=>{if(t>=END-.05)return jump(0);play(!playing)};
$('wall').onclick=()=>{st.wall=!st.wall;$('wall').setAttribute('aria-pressed',st.wall)};
function sync(){for(const k of['who','time','sea','pose'])for(const b of $(k).children)b.setAttribute('aria-pressed',st[k]===b.dataset.v);
  const i=stage(),wet=(i===1&&t>OPEN+.3)||i===2||i===3||(i===4&&st.pose==='seat')||(i===5&&t>A(5)+1.2);for(const b of $('hand').children){const z=+b.dataset.v;b.disabled=!usable(z)||!(wet||i===7);b.setAttribute('aria-pressed',z===focus&&on(t)>.05)}
  $('step').textContent=i===4?'לחזור למים':'צעד קדימה';$('step').disabled=st.pose==='seat'||!(wet||i===4);$('press').textContent=i===7?'לסגור מיד':'סיימתי';$('press').disabled=!(wet||i===4||i===7);$('cool').disabled=$('warm').disabled=!(wet||i===7);
  $('deg').textContent=Math.round(heat(t))+'°';
  $('ask').textContent=i<1?'המים מתחממים':i===8?'המקלחת הסתיימה':i===7?'סיום אחר היום? יד לחיישן, ואז על:':i===6?'לוחצת על הידית':'הגוף כממשק: יד לחיישן, ואז על:';
  const f=$('forget');f.hidden=guest();f.textContent=i===8&&snapM?'היום לא נחשב':'שכחי אותי';const m=mem();
  $('hab').innerHTML=note?note:guest()?'לא יישמר כלום.':m?`${own()?'':'תוכנית מהעונה השנייה. '}חום: <b>⁦${m.w}°⁩</b> ברחצה, <b>⁦${m.e}°⁩</b> בסיום.`:'עוד אין תוכנית. המקלחת הזו תהיה ההגדרה.';
  $('prog').innerHTML=`<b>${guest()?'אורחים, בלי תוכנית':m?`התוכנית שלה ${WHEN[st.time]} ${SEA[st.sea]}`:'פעם ראשונה: מקליטה'}</b>`+(opening()?`<span${i===1&&t<OPEN&&on(t)>.05?' class="on"':''}>רגליים</span>`:'')+seq.map(([z,d],n)=>`<span${n===si&&t>=OPEN&&i<7&&on(t)>.05?' class="on"':''}>${m&&m.p[n]&&usable(m.p[n][0])&&m.p[n][0]!==z?'היום: ':''}${Z[z]}${d?` ${d} דק׳`:''}</span>`).join('')+`<span${i===7?' class="on"':''}>${m&&i===7&&t>A(7)+.1&&focus!==m.fz?'היום, סיום':m?'הסיום שלה':'סיום'}: גל עד ה${Z[i===7?focus:m&&usable(m.fz)?m.fz:1]}, ⁦${i===7?heatE:m?m.e:heatE}°⁩</span>`}
function text(i){const G=guest(),seat=st.pose==='seat',L=Z[focus],m=mem();let p='',q='';
  if(i===0){p=G?'האורחת מסובבת את המתלה של האורחים.':'מסובבת את מתלה המגבת שלה. זה גם "זו אני" וגם "אפשר להתחיל".';q='המים הקרים יורדים לרצפה. הטבעת על המתלה פועמת בכחול: עוד מתחמם. היא מחכה בחוץ, יבשה.'}
  if(i===1){p='הטבעת והאור הפכו לכתום ויציבים: המים חמים. נכנסת, ולא נוגעת בכלום.';q=`המים מתחילים ${seat?'':'ברגליים, כדי שהגוף יתרגל, ואז עולים. '}${seat?`ב${Z[seq[0][0]]}`:m?`משם מתחילה התוכנית שלה`:`${G?'אין תוכנית':'פעם ראשונה'}, ולכן משם לכתפיים`}, ⁦${heatW}°⁩.`}
  if(i===2){p='מתרחצת. הידיים זזות כמו שבא לה, וזה לא משנה כלום.';q=si>0?`עברה לבד לשלב הבא בתוכנית: ${L}.`:`מריצה את התוכנית: ${L}. החיישן לא מגיב לידיים.`}
  if(i===3){p=(mine?handZ:t<ASK+LAND-.05?demo():focus)===1?'רק אם רוצים לשנות: היום בא לה מים בכתפיים. מקרבת יד לחיישן, ואז מניחה אותה על הכתף.':'רק אם רוצים לשנות: מקרבת יד לחיישן, ואז מניחה אותה על הגוף.';q=`החיישן התעורר. המים הולכים אחרי היד. עכשיו: ${L}.`}
  if(i===4){p=seat?'בישיבה אין צעד קדימה. מסתבנים עם המים, או מזיזים אותם לגב.':'צעד קדימה, והמים נעצרים. זו הפסקה, לא סיום.';q=seat?'ממשיכה כרגיל.':'האור נשאר חלש: מחכה לה.'}
  if(i===5){p=seat?'ממשיכה להתרחץ.':'חוזרת מתחת לטוש.';q=`אותו מקום ואותו חום: ${L}, ⁦${heatW}°⁩.`}
  if(i===6){p='סיימה להתרחץ. לוחצת על הידית. בדרך כלל זו הנגיעה היחידה בה.';q='עד הלחיצה הזו המים לא נגמרים לבד.'}
  if(i===7){p=`${m?'הסיום שלה':'סיום רגיל'}: גל עולה מהרגליים עד ה${L}, נשאר שם, ונחלש לאט. לא צריך לעשות כלום.`;q=`${m?'לכל אחד בבית יש סיום משלו':'בלי תוכנית, מסיימים בכתפיים'}: ${heatE<heatW?`מתקרר עד ⁦${heatE}°⁩`:`נשאר ⁦${heatE}°⁩`}, ${mins(dur)}. רוצה אחרת היום? יד לחיישן, ואז על הגוף.`}
  if(i===8){p='יוצאת ולוקחת את המגבת שלה. ברגע שהמגבת יורדת, המתלה חוזר למקומו.';q=note||'בודקת אם יש מה לעדכן בתוכנית.'}
  $('t').textContent=ST[i].f||ST[i].n;$('p').textContent=p;$('m').innerHTML='<b>המקלחת:</b> '+q;
  [...$('marks').children].forEach((b,k)=>k===i?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'));sync()}

/* name tags that follow the parts */
const TAGS=[['חיישן',()=>[EX,EY+.05,BZ+.05],i=>i>0&&i<8],['ידית',()=>[TX0,TY0-.06,BZ+.05],i=>i<8,1],['המתלה שלה',()=>[HX[Math.max(0,HN[st.who])],HY+.08,BZ+.05],i=>i===0||(i===1&&t<A(1)+2.4)||(i===8&&t<A(8)+4.4)]].map(([n,at,ok,under])=>{const e=document.createElement('span');e.className=under?'tag under':'tag';e.textContent=n;view.append(e);return{e,at,ok,under}}),tv=new T.Vector3;
function tags(i){for(const g of TAGS){tv.set(...g.at()).project(cam);g.e.style.opacity=g.ok(i)&&Math.abs(tv.x)<.97&&tv.y<.9?1:0;g.e.style.transform=`translate(${(tv.x+1)/2*view.clientWidth}px,${(1-tv.y)/2*view.clientHeight}px) translate(-50%,${g.under?35:-135}%)`}const h=TAGS[2].e,x=i===0&&t>go0()?(t<A(1)-.6?'מתחמם':'חם, אפשר להיכנס'):i===1?'חם, אפשר להיכנס':guest()?'מתלה אורחים':'המתלה שלה';if(h.textContent!==x)h.textContent=x}

/* ---------- camera ---------- */
const CAMS=[[[.45,1.45,3.4],[.62,1.06,-.2]],[[.35,1.45,3.35],[.12,1.05,-.1]],[[1.75,1.4,2.95],[-.08,1.08,0]],[[1.95,1.5,2.35],[.06,1.12,-.16]],[[1.9,1.45,2.9],[.12,1.05,0]],[[1.6,1.35,3.0],[-.06,1.04,0]],[[1.35,1.45,2.75],[-.02,1.08,-.1]],[[1.35,1.5,2.55],[-.08,1.3,0]],[[1.15,1.45,3.6],[.72,1.04,-.1]]];
const tp2=new T.Vector3,ct=new T.Vector3(...CAMS[0][1]);cam.position.set(...CAMS[0][0]);
function camera(i,dt,snap){let[p,l]=CAMS[i===1&&t<A(1)+1.6?0:i];const sit=st.pose==='seat'?-.2:0;if(i===7&&t<A(7)+5.6)l=[-.06,1.0,0];else if(i===7)l=[l[0],[1.42,1.28,1.08,.86][focus]+sit*1.4,0];
 const f=(cam.aspect<.9?1.42:1.27)*(i===7?.92:1);const L=tp2.set(l[0],l[1]+(i===7?0:.03),l[2]).clone(),P=new T.Vector3(...p).sub(L).multiplyScalar(f).add(L);
 if(st.wall)P.set(2.5*f,1.6,1.9*f);const k=snap?1:1-Math.exp(-dt*1.5);if(!free){cam.position.lerp(P,k);ct.lerp(L,k)}con.target.copy(ct);con.update()}
function size(){const w=view.clientWidth,h=view.clientHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();const d=innerWidth>820?70:60;cam.setViewOffset(w,h,0,(d-44)*.45,w,h)}
new ResizeObserver(size).observe(view);size();

/* ---------- loop ---------- */
const cM=new T.Color('#fff2dc'),cE=new T.Color('#ffc48a'),wM=new T.Color('#f3fbff'),wE=new T.Color('#2b4a66');let day=day1()?1:0,wa=0,vis=true,lastT=0,first=true;
new IntersectionObserver(e=>vis=e[0].isIntersecting).observe(view);
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-lastT)/1000||0);lastT=now;if(!vis&&!first)return;step(dt)}
function step(dt,snap){
 clock+=dt;
 if(playing){const t0=t;if(!(clock<hold&&(stage()<4||stage()===5||stage()===7)))t+=dt;
  if(t0<ASK&&t>=ASK&&clock>hold)place(demo());
  if(t0<OPEN&&t>=OPEN){enter();cur=-1}
  if(t0<NEXT&&t>=NEXT){next();cur=-1}
  if(t0<A(7)&&t>=A(7)){finish();cur=-1}
  if(t<A(7)&&on(t)>.5)sec[si]+=dt;
  if(closeAt&&clock>closeAt){closeAt=0;t=A(8)+.02}
  if(!saved&&t>=A(8)+.2){learn();cur=-1}
  if(t>=END){t=END;play(false)}}
 if(!moved&&clock-handAt>.95){moved=true;if(t<A(7))change(handZ);else{focus=handZ;t=A(7)+6.3}cur=-1}
 let i=stage();if(i!==cur){cur=i;text(i)}else if((clock*4|0)!==((clock-dt)*4|0))sync();
 $('seek').value=t/END*1000;
 const ft=flow(t),kf=snap?1:1-Math.exp(-dt*3.2);ft.forEach((x,k)=>fs[k]+=(x-fs[k])*kf);const f=fs,sum=f.reduce((a,b)=>a+b)/4;U.uF.value.set(...f);U.uT.value=clock;
 const P=person(t);halo.position.copy(handW);halo.material.opacity=hw*.9;halo.scale.setScalar(.17+.05*Math.sin(clock*5));eye.material.emissiveIntensity=hears()*1.8;foamUp(P.soap*1.0+(t>A(5)&&t<A(5)+2&&st.pose!=='seat'?1-ss(A(5)+1.2,A(5)+2.4,t):0)*(1-P.soap));
 const seat=P.seat;WU.uB.value=Math.max(-.12,bodyX);WU.uH.value=headTop+.012;WU.uHX.value=CX+.575;const rw=rows(seat>.5,TALL[st.who]);WU.uY.value.set(OY[rw[0]],OY[rw[1]],OY[Math.max(0,rw[2])],OY[Math.max(0,rw[3])]);const warm=pre(t)>0;WU.uP.value=warm?1:0;if(warm)WU.uY.value.z=WU.uY.value.w=OY[7];const chill=clamp((37-heat(t))/9);WU.uC.value.copy(cW).lerp(cC,chill);
 const k=snap?1:1-Math.exp(-dt*3);wet+=((t>A(1)+6.2&&t<END?1:0)-wet)*k*.5;U.uWet.value=wet;haze+=(Math.min(1,sum*3)*(1-.8*chill)-haze)*(snap?1:1-Math.exp(-dt*.8));
 wa+=((st.wall?1:0)-wa)*k;U.uMap.value=wa;lw.material.opacity=1-.88*wa;lw.material.depthWrite=wa<.5;back.visible=wa>.02;
 const lit=OY.map((y,j)=>Math.max(j===rw[0]?f[1]:0,j===rw[1]?f[2]:0,(warm?j===7:j===rw[2]||j===rw[3])?f[3]:0));outs.forEach((m,j)=>m.emissiveIntensity=lit[j]*.8);hm.emissiveIntensity=f[0]*.8;[f[0],...lit].forEach((x,j)=>{vm[j].emissiveIntensity=x*1.4});
 day+=((day1()?1:0)-day)*k;key.color.copy(cE).lerp(cM,day);key.intensity=mix(30,40,day);fill.intensity=mix(4.2,1.2,day);wl.intensity=mix(.5,7,day);hemi.intensity=mix(.22,.45,day);S.environmentIntensity=mix(.24,.45,day);pane.material.color.copy(wE).lerp(wM,day);R.toneMappingExposure=mix(1.12,.98,day);
 {const g=light(t);lum+=(g-lum)*k;glow.material.color.copy(gCold).lerp(gHot,hot(t));glow.material.opacity=lum*mix(.66,.42,day)*(1-.8*wa)}
 steam.forEach(s=>{const[a,x,z,q]=s.userData,p=(clock*.07*q+a)%1;s.position.set(x*.8+.05,.5+p*1.9,z*.7);s.scale.setScalar(.7+p*.9);s.material.opacity=Math.sin(p*Math.PI)*.34*haze});
 rings.forEach(r=>{const[a,x,z]=r.userData,p=(clock*1.7+a)%1;const n=Math.floor(clock*1.7+a);r.position.set(-.35+((x*7+n*.37)%1)*.7,.0275,-.38+((z*5+n*.61)%1)*.76);r.scale.setScalar(.008+p*.05);r.material.opacity=(1-p)*.5*sum*(sum>.02)});
 camera(i,dt,snap);R.render(S,cam);tags(i);if(first){first=false;$('load').remove()}}
begin();if(reduce){t=A(2)+4;replay(t)}else play(true);sync();
window.__sim={go(x,o={}){const{hand,...q}=o;Object.assign(st,q);replay(x);t=x;playing=false;frozen=hand!==undefined;if(frozen){handZ=hand;focus=hand;moved=true}cur=-1;free=false;for(let i=0;i<12;i++)step(.4*(i<11),true)},ST};
if(new URLSearchParams(location.search).get('still')===null)requestAnimationFrame(frame);
