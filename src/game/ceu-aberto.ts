// @ts-nocheck
/* Céu Aberto — motor do jogo (portado do ficheiro HTML original). */
import * as THREE from "three";
import { PLANES, LIVERIES, buildAircraft } from "./aircraft";
import { makeJobs, finalPay, loadCareer, buyPlane } from "./career";
import { FLAP_MAX, FLAP_STALL, FLAP_DRAG, stepFlaps, leverToThrottle } from "./controls";

const KNOB = 30;

export function startGame() {
const T=THREE,ac=new AbortController(),sig={signal:ac.signal};let raf=0;
const $=id=>document.getElementById(id),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const cv=$('c'),R=new T.WebGLRenderer({canvas:cv,antialias:true});R.setPixelRatio(Math.min(devicePixelRatio,2));
const S=new T.Scene(),cam=new T.PerspectiveCamera(65,1,1,16000);
const skc=document.createElement('canvas');skc.width=2;skc.height=256;
const sx=skc.getContext('2d'),sg=sx.createLinearGradient(0,0,0,256);
sg.addColorStop(0,'#1d2a5c');sg.addColorStop(.5,'#e0957f');sg.addColorStop(1,'#e0957f');sx.fillStyle=sg;sx.fillRect(0,0,2,256);
S.background=new T.CanvasTexture(skc);S.fog=new T.Fog(0xe0957f,1500,12000);
S.add(new T.HemisphereLight(0xffd2b8,0x2f4a55,.95));
const sun=new T.DirectionalLight(0xffb27a,.9);sun.position.set(-1,.5,.3);S.add(sun);
/* helpers */
const mat=c=>new T.MeshLambertMaterial({color:c,flatShading:true});
const M=(g,c,x=0,y=0,z=0)=>{const m=new T.Mesh(g,mat(c));m.position.set(x,y,z);return m};
const box=(w,h,d,c,x,y,z)=>M(new T.BoxGeometry(w,h,d),c,x,y,z);
const cyl=(r1,r2,l,c,x,y,z)=>{const g=new T.CylinderGeometry(r1,r2,l,12);g.rotateX(Math.PI/2);return M(g,c,x,y,z)};
const wing=(g,s,len,ch,sw,y,z,c)=>{const geo=new T.BoxGeometry(len,.25,ch);geo.translate(s*len/2,0,0);const m=M(geo,c,0,y,z);m.rotation.y=-s*sw;g.add(m)};
const wings=(g,...a)=>{wing(g,1,...a);wing(g,-1,...a)};
const tri=(a,c)=>{const g=new T.BufferGeometry().setFromPoints(a.map(p=>new T.Vector3(...p)));g.computeVertexNormals();return new T.Mesh(g,new T.MeshLambertMaterial({color:c,side:T.DoubleSide,flatShading:true}))};
const cockpit=(g,z)=>{const c=M(new T.SphereGeometry(.7,10,8),0x5fb4ff,0,.7,z);c.scale.set(1,1,2.2);g.add(c)};
/* aeroportos e terreno */
const AP=[{n:'Lisboa',c:'LIS',x:-5200,z:-3800,a:.6},{n:'Porto',c:'OPO',x:4300,z:-5200,a:-1.2},{n:'Faro',c:'FAO',x:5800,z:3600,a:2.4},{n:'Funchal',c:'FNC',x:-3800,z:4600,a:-.4},{n:'Beja',c:'BJA',x:500,z:-600,a:1.1},{n:'Ponta Delgada',c:'PDL',x:700,z:7300,a:.3},{n:'Porto Santo',c:'PXO',x:-7500,z:500,a:1.9}],ah=6;
const sm=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)};
function hf(x,z){let h=40+Math.sin(x*.00045+1.3)*Math.cos(z*.0004)*340+Math.sin(x*.0012+z*.0009)*140+Math.cos(z*.0021-x*.0015)*60+Math.sin(x*.004)*Math.cos(z*.0037)*20;
for(const a of AP)h=ah+(h-ah)*sm(1100,2300,Math.hypot(x-a.x,z-a.z));return Math.max(h,0)}
function loc(a,x,z){const c=Math.cos(a.a),s=Math.sin(a.a),dx=x-a.x,dz=z-a.z;return{x:dx*c-dz*s,z:dx*s+dz*c}}
function paved(x,z){for(let i=0;i<AP.length;i++){const l=loc(AP[i],x,z);if((Math.abs(l.x)<34&&Math.abs(l.z)<920)||(l.x>20&&l.x<120&&l.z>-10&&l.z<310))return i}return -1}
const G=(x,z)=>paved(x,z)>=0?ah+.2:hf(x,z);
{const N=200,tg=new T.PlaneGeometry(20000,20000,N,N);tg.rotateX(-Math.PI/2);
const tp=tg.attributes.position,col=new Float32Array(tp.count*3),c=new T.Color();
for(let i=0;i<tp.count;i++){const x=tp.getX(i),z=tp.getZ(i),h=hf(x,z);tp.setY(i,h);
c.set(h<1?0x2a6f97:h<14?(AP.some(a=>Math.hypot(x-a.x,z-a.z)<1500)?0x6f9458:0xd9c58f):h<260?0x56804f:h<430?0x7d7468:0xf2f2f7);
const j=.9+.1*Math.sin(x*.011)*Math.cos(z*.013);col[i*3]=c.r*j;col[i*3+1]=c.g*j;col[i*3+2]=c.b*j}
tg.setAttribute('color',new T.BufferAttribute(col,3));tg.computeVertexNormals();
S.add(new T.Mesh(tg,new T.MeshLambertMaterial({vertexColors:true})));
const sea=new T.Mesh(new T.PlaneGeometry(60000,60000),mat(0x2a6f97));sea.rotation.x=-Math.PI/2;sea.position.y=-.3;S.add(sea)}
const rc=document.createElement('canvas');rc.width=64;rc.height=1024;const rx=rc.getContext('2d');
rx.fillStyle='#3a3d46';rx.fillRect(0,0,64,1024);rx.fillStyle='#fff';rx.fillRect(2,0,2,1024);rx.fillRect(60,0,2,1024);
for(let y=80;y<940;y+=44)rx.fillRect(31,y,2,26);
for(let i=0;i<6;i++){rx.fillRect(8+i*8,14,4,36);rx.fillRect(8+i*8,974,4,36)}
const rt=new T.CanvasTexture(rc);
AP.forEach(a=>{const g=new T.Group();g.position.set(a.x,ah,a.z);g.rotation.y=a.a;
const rw=new T.Mesh(new T.PlaneGeometry(60,1800),new T.MeshLambertMaterial({map:rt}));rw.rotation.x=-Math.PI/2;rw.position.y=.2;
g.add(rw,box(660,.3,1260,0x4c5059,-520,0,0),box(90,.4,300,0x6b6f78,75,.1,150),box(40,14,130,0xd9d2c5,150,7,180),box(41,4,131,0x2e3b5c,150,9,180),
M(new T.CylinderGeometry(4,5,40,10),0xcfc8bb,140,20,40),M(new T.CylinderGeometry(8,6,6,10),0x2e3b5c,140,43,40),box(50,18,40,0x8d939e,150,9,-80));S.add(g)});
const cgm=new T.SphereGeometry(1,8,6),cmt=new T.MeshLambertMaterial({color:0xffe6dc,emissive:0x40303a});
for(let i=0;i<40;i++){const g=new T.Group();for(let j=0;j<4;j++){const m=new T.Mesh(cgm,cmt),r=70+Math.random()*90;m.scale.set(r*1.4,r*.55,r);m.position.set((j-1.5)*r*1.1,Math.random()*30,Math.random()*60);g.add(m)}
g.position.set(Math.random()*18000-9000,600+Math.random()*700,Math.random()*18000-9000);S.add(g)}
const beam=new T.Mesh(new T.CylinderGeometry(25,25,600,12,1,true),new T.MeshBasicMaterial({color:0xffd166,transparent:true,opacity:.25,side:T.DoubleSide}));beam.visible=false;S.add(beam);
/* cidades */
const CITY=AP.map(()=>[]);
{const cls=[[4,10,24],[10,28,62],[20,70,150]],list=[[],[],[]],pal=[0xd8d2c6,0xb9c2cc,0xc9b8a6,0x9aa7b5,0xe3ddd2,0x8f99a6];
AP.forEach((a,ai)=>{for(let gx=-5;gx<=5;gx++)for(let gz=-10;gz<=10;gz++){if(Math.random()<.16)continue;
const d=Math.hypot(gx/5,gz/10),k=d<.4&&Math.random()<.6?2:d<.8&&Math.random()<.6?1:0,c=cls[k];
const b={x:-520+gx*58,z:gz*58,hw:13+Math.random()*10,hd:13+Math.random()*10,h:c[1]+Math.random()*(c[2]-c[1])};CITY[ai].push(b);list[k].push([a,b])}});
const o=new T.Object3D(),col=new T.Color(),top=mat(0x5a5f69);
cls.forEach((c,k)=>{const wc=document.createElement('canvas');wc.width=64;wc.height=c[0]*16;const x=wc.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,64,wc.height);
for(let r=0;r<c[0];r++)for(let q=0;q<4;q++){x.fillStyle=Math.random()<.25?'#ffe2a0':'#34425a';x.fillRect(q*16+3,r*16+4,10,8)}
const side=new T.MeshLambertMaterial({map:new T.CanvasTexture(wc)}),im=new T.InstancedMesh(new T.BoxGeometry(1,1,1),[side,side,top,top,side,side],list[k].length);
list[k].forEach(([a,b],i)=>{const cs=Math.cos(a.a),sn=Math.sin(a.a);o.position.set(a.x+b.x*cs+b.z*sn,ah+b.h/2,a.z-b.x*sn+b.z*cs);o.rotation.y=a.a;o.scale.set(b.hw*2,b.h,b.hd*2);o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,col.setHex(pal[Math.random()*pal.length|0]))});
im.frustumCulled=false;S.add(im)})}
/* aviões */
function gearG(g,gl,zn,zm,mx){const gg=new T.Group();
const add=(x,z)=>{gg.add(box(.18,gl,.18,0x9aa0aa,x,-gl/2,z));const w=new T.Mesh(new T.CylinderGeometry(.42,.42,.35,10),mat(0x1a1a22));w.rotation.z=Math.PI/2;w.position.set(x,-gl+.4,z);gg.add(w)};
add(0,zn);add(-mx,zm);add(mx,zm);g.add(gg);g.userData.gear=gg}
function build(i){const p=P[i];if(p.m){const a=buildAircraft(p.m,LIVERIES[liv]);a.rotation.order='YXZ';return a}
const g=new T.Group();g.rotation.order='YXZ';
if(p.old==2){const c=0x5b6b4a;g.add(cyl(.7,.7,9,c,0,0,.5),cyl(.7,.1,4,c,0,0,-6),cyl(.55,.45,1.2,0xffa24d,0,0,5.9));
g.add(tri([[0,0,-3],[-6,0,5],[6,0,5]],0x4d5a3e));g.add(box(.25,3.2,2.8,0x3b4252,0,1.8,4));cockpit(g,-2.2)}
else{const c=0x46557a;g.add(cyl(.7,.7,10,c,0,0,0),cyl(.7,.1,4,c,0,0,-7),cyl(.55,.45,1.2,0xffa24d,0,0,5.6));
wings(g,5.5,3,.8,0,1.5,0x56658a);wings(g,2.6,1.4,.7,0,5,0x56658a);
for(const s of[-1,1]){const f=box(.2,2.8,2.2,0x2f3a55,s*1.3,1.6,5);f.rotation.z=-s*.3;g.add(f);g.add(box(.6,.8,2.5,0x2f3a55,s,-.2,-1))}cockpit(g,-2.5)}
gearG(g,...p.gr);g.scale.setScalar(p.sc);return g}
const P=PLANES;
/* balões e balas */
const bals=[],balM=new T.MeshLambertMaterial({color:0xe4572e,emissive:0x661a0a});
for(let i=0;i<8;i++){const b=new T.Mesh(new T.SphereGeometry(14,12,10),balM);S.add(b);bals.push(b)}
const bul=[],bgeo=new T.SphereGeometry(.6,6,6),bmat=new T.MeshBasicMaterial({color:0xfff3c4});
/* estado */
let cur=0,mode='menu',gm='free',pl=null,st=null,best=0,keys={},drag=null,thrDrag=false,thrShown=-1,liv=0,mmT=0,yaw=0,pit=0,roll=0;const steer={s:0,p:0};
try{best=+localStorage.getItem('ceu-best')||0}catch(e){}
const pos=new T.Vector3(AP[0].x,60,AP[0].z),fwd=new T.Vector3(),cp=new T.Vector3(),eul=new T.Euler(0,0,0,'YXZ'),last0=performance.now();
const menu=$('menu'),hud=$('hud'),mk=$('mk'),thrEl=$('thr'),thrT=$('thrT'),mm=$('map'),livEl=$('livs'),go=$('go'),h1=document.querySelector('h1'),info=$('info'),cardsEl=$('cards');
function pick(i){cur=i;if(pl)S.remove(pl);pl=build(i);pl.position.copy(pos);S.add(pl);[...cardsEl.children].forEach((c,j)=>c.setAttribute('aria-pressed',j==i));livEl.style.display=P[i].m&&!P[i].m.ga?'':'none'}
cardsEl.textContent='';menu.style.display='flex';
P.forEach((p,i)=>{const b=document.createElement('button');b.className='card';b.innerHTML=`<b>${p.n}</b><span>${p.t}</span><span>${cap(p)}</span><span>Velocidade</span><div class="bar" style="--v:${p.bv}"><i></i></div><span>Agilidade</span><div class="bar" style="--v:${p.ba}"><i></i></div>`;b.onclick=()=>pick(i);cardsEl.appendChild(b)});
function intro(t){info.textContent=t}
function cap(p){return p.gun?'Sem carga':[p.seats?p.seats+' lugares':'',p.cargo?(p.cargo/1000).toLocaleString('pt-PT')+' t de carga':''].filter(Boolean).join(' · ')}
livEl.textContent='';LIVERIES.forEach((l,i)=>{const b=document.createElement('button');b.className='liv';b.style.setProperty('--c',l.tail);b.innerHTML='<i></i>'+l.n;b.setAttribute('aria-pressed',i==liv);
b.onclick=()=>{liv=i;[...livEl.children].forEach((c,j)=>c.setAttribute('aria-pressed',j==i));pick(cur)};livEl.appendChild(b)});
/* carreira */
const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
let car=loadCareer(lsGet('ceu-career'),P.length,AP.length);
const saveCar=()=>{try{localStorage.setItem('ceu-career',JSON.stringify(car))}catch(e){}};
const eur=n=>Math.round(n).toLocaleString('pt-PT')+' €';
const jobLabel=j=>j.type=='pax'?j.amount+' passageiros':j.amount.toLocaleString('pt-PT')+' kg de carga';
function hub(msg){gm='car';menu.className='s2';h1.textContent='Carreira';if(cur!=car.plane)pick(car.plane);
intro((msg?msg+' ':'')+'Saldo: '+eur(car.money)+' · Estás em '+AP[car.at].n+' · '+car.done+' trabalhos feitos.');
const p=P[car.plane],el=$('career');el.textContent='';
const sec=t=>{const h=document.createElement('h2');h.textContent=t;el.appendChild(h);const d=document.createElement('div');d.className='grid';el.appendChild(d);return d};
const jd=sec('Trabalhos a partir de '+AP[car.at].n+' com o '+p.n);
makeJobs(car.at,AP,p).forEach(j=>{const b=document.createElement('button');b.className='card job';
b.innerHTML=`<b>${j.type=='pax'?'👥':'📦'} ${jobLabel(j)}</b><span>${AP[car.at].c} → ${AP[j.to].n} · ${j.distKm.toFixed(1)} km</span><span class="pay">${eur(j.pay)}</span>`;b.onclick=()=>begin(j);jd.appendChild(b)});
const hd=sec('Hangar');
P.forEach((q,i)=>{if(q.gun)return;const own=car.owned.includes(i),b=document.createElement('button');b.className='card';b.setAttribute('aria-pressed',i==car.plane);
b.innerHTML=`<b>${q.n}</b><span>${cap(q)}</span><span class="pay">${own?(i==car.plane?'Em uso':'Usar'):'Comprar · '+eur(q.price)}</span>`;
if(!own&&car.money<q.price)b.disabled=true;
b.onclick=()=>{if(own)car={...car,plane:i};else car=buyPlane(car,i,q.price);saveCar();hub()};hd.appendChild(b)})}
/* mini-mapa */
const mx2=mm.getContext('2d'),MS=mm.width,mbg=document.createElement('canvas');mbg.width=mbg.height=MS;
{const c=mbg.getContext('2d'),im=c.createImageData(MS,MS);for(let j=0;j<MS;j++)for(let i=0;i<MS;i++){const h=hf((i/MS-.5)*20000,(j/MS-.5)*20000),
q=h<1?[42,111,151]:h<14?[190,186,140]:h<260?[86,128,79]:h<430?[125,116,104]:[242,242,247],k=(j*MS+i)*4;im.data[k]=q[0];im.data[k+1]=q[1];im.data[k+2]=q[2];im.data[k+3]=255}c.putImageData(im,0,0)}
function drawMap(ta){const w=v=>(v/20000+.5)*MS,px=w(pos.x),py=w(pos.z);mx2.drawImage(mbg,0,0);
mx2.strokeStyle='#ffd166';mx2.lineWidth=2;mx2.setLineDash([5,4]);mx2.beginPath();mx2.moveTo(px,py);mx2.lineTo(w(ta.x),w(ta.z));mx2.stroke();mx2.setLineDash([]);
mx2.font='bold 13px sans-serif';mx2.textAlign='center';mx2.lineJoin='round';
for(const a of AP){const X=w(a.x),Y=w(a.z),t=a==ta;mx2.fillStyle=t?'#ffd166':'#fff';mx2.strokeStyle='#10142a';mx2.lineWidth=3;mx2.beginPath();mx2.arc(X,Y,t?6:4.5,0,7);mx2.stroke();mx2.fill();mx2.strokeText(a.c,X,Y-9);mx2.fillText(a.c,X,Y-9)}
mx2.save();mx2.translate(px,py);mx2.rotate(-yaw);mx2.fillStyle='#ff5a4d';mx2.strokeStyle='#fff';mx2.lineWidth=2;mx2.beginPath();mx2.moveTo(0,-11);mx2.lineTo(7.5,8);mx2.lineTo(0,4);mx2.lineTo(-7.5,8);mx2.closePath();mx2.fill();mx2.stroke();mx2.restore()}
function toast(t){const m=$('msg');m.textContent=t;clearTimeout(toast.t);toast.t=setTimeout(()=>m.textContent='',3800)}
function hurtFx(){const f=$('fl');f.style.opacity=.45;setTimeout(()=>f.style.opacity=0,120)}
function step(n){menu.className='s'+n;h1.textContent='Céu Aberto';go.textContent='Descolar';
intro(!n?'Escolhe o modo de jogo.':gm=='free'?'Voo livre: escolhe o teu avião.':'Missões: escolhe o teu avião.'+(best?' Recorde: '+best+'.':''))}
document.querySelectorAll('.mode').forEach(b=>b.onclick=()=>{gm=b.dataset.m;if(gm=='car')hub();else step(1)});
$('back').onclick=()=>step(0);
function placeBal(b){const a=Math.random()*6.28,d=300+Math.random()*1500,x=pos.x+Math.cos(a)*d,z=pos.z+Math.sin(a)*d;b.position.set(x,hf(x,z)+120+Math.random()*350,z)}
function newMs(){let f,t;do f=Math.random()*AP.length|0;while(f==st.ap);do t=Math.random()*AP.length|0;while(t==f);st.ms={f,t,ph:0};toast('Nova missão: apanha passageiros em '+AP[f].n)}
function spawn(i){const a=AP[i],p=P[cur];st.ap=i;yaw=a.a;pit=roll=0;st.v=0;st.thr=0;st.flaps=0;st.gear=true;st.gp=1;st.onG=true;st.pc=0;
pos.set(a.x+Math.sin(a.a)*850,ah+.2+p.gr[0]*p.sc,a.z+Math.cos(a.a)*850);pl.position.copy(pos);pl.rotation.set(0,yaw,0);
eul.set(0,yaw,0,'YXZ');cam.position.copy(cp.set(0,p.cd*p.sc*.22,p.cd*p.sc).applyEuler(eul).add(pos))}
function crash(m){hurtFx();toast('💥 '+m+(gm=='car'?' · −20% no pagamento':''));if(gm=='car')st.cr++;if(gm=='mis')st.score=Math.max(0,st.score-300);spawn(st.ap)}
function begin(job){const p=P[cur];mode='play';st={score:0,n:0,flaps:0,gear:true,gp:1,onG:true,v:0,thr:0,pc:0,cd:0,ap:0,lq:0,dw:0,ms:null,cr:0,job:job||null};
spawn(gm=='car'?car.at:0);if(gm=='mis')newMs();else if(job)toast('Leva '+jobLabel(job)+' a '+AP[job.to].n+' · '+eur(job.pay));else toast('Pista livre: empurra a alavanca (W) e puxa o nariz (↑) acima de '+Math.round(p.vs*3.6)+' km/h.');
bals.forEach(b=>{placeBal(b);b.visible=!!p.gun});beam.visible=gm!='free';
menu.style.display='none';hud.style.display='flex';mk.style.display='block';$('ins').style.display='flex';$('exit').style.display='block';
thrEl.style.display='flex';mm.style.display='block';mmT=0}
function end(m){mode='over';const s=Math.floor(st.score);let nb='';
if(gm=='mis'&&s>best){best=s;nb=' Novo recorde!';try{localStorage.setItem('ceu-best',s)}catch(e){}}
menu.className='s1';h1.textContent='Céu Aberto';go.textContent='Descolar';
intro(gm=='mis'?`${st.n} missões · ${s} pontos.${nb} Recorde: ${best}.`:'Escolhe outro avião ou muda de modo.');
hud.style.display=mk.style.display=mm.style.display=thrEl.style.display=$('ins').style.display=$('exit').style.display='none';
$('warn').textContent=$('msg').textContent='';beam.visible=false;menu.style.display='flex';
bals.forEach(b=>b.visible=false);bul.forEach(b=>S.remove(b));bul.length=0;
pos.set(AP[0].x,60,AP[0].z);pl.position.copy(pos);pl.rotation.set(0,0,0);pl.userData.gear.scale.y=1;pl.userData.gear.visible=true;cam.fov=65;cam.updateProjectionMatrix();if(gm=='car')hub(m||'Trabalho abandonado.')}
go.onclick=()=>begin();
function play(dt){const p=P[cur],mis=gm=='mis';let wn='',s=steer.s,pi=steer.p;
if(keys.ArrowLeft||keys.a)s-=1;if(keys.ArrowRight||keys.d)s+=1;if(keys.ArrowUp)pi+=1;if(keys.ArrowDown)pi-=1;
s=clamp(s,-1,1);pi=clamp(pi,-1,1);st.pc+=(pi-st.pc)*Math.min(1,2.5*dt);
if(!thrDrag){if(keys.w)st.thr=Math.min(1,st.thr+.5*dt);if(keys.s)st.thr=Math.max(0,st.thr-.5*dt)}
const tp=Math.round(st.thr*100);if(tp!==thrShown){thrShown=tp;thrEl.style.setProperty('--t',st.thr);thrT.setAttribute('aria-valuenow',tp);$('thrP').textContent=tp+'%'}
const turbo=keys.Shift,brake=keys.b;
st.gp=clamp(st.gp+(st.gear?1:-1)*dt/1.5,0,1);const gg=pl.userData.gear;gg.scale.y=Math.max(.01,st.gp);gg.visible=st.gp>.03;
const vs=p.vs*(1-FLAP_STALL*st.flaps),lf=Math.min(1,st.v*st.v/(vs*vs));
const df=1+(st.gp>.5?.4:0)+st.flaps*FLAP_DRAG+(brake&&!st.onG?1:0);
st.v+=(st.thr*(turbo?1.7:1)*p.ac-p.ac*(st.v/p.vm)**2*df-6.9*Math.sin(pit))*dt;
if(st.onG)st.v-=(.8+(brake?9:0))*dt;st.v=Math.max(0,st.v);
if(st.onG){const tg=(st.pc>0&&lf>=.98)?st.pc*p.pm:0;pit+=(tg-pit)*Math.min(1,3*dt);roll-=roll*Math.min(1,6*dt);
yaw-=s*Math.min(1,st.v/10)*(1-Math.min(.8,st.v/120))*.5*dt}
else{roll+=(-s*1.1-roll)*Math.min(1,4*dt);pit+=(st.pc*p.pm*lf-(1-lf)*.5-pit)*Math.min(1,p.pr*1.2*dt);yaw+=roll*p.tr*.85*dt*Math.min(1,st.v/(vs*1.5))}
if(Math.hypot(pos.x,pos.z)>9000){let d=Math.atan2(pos.x,pos.z)-yaw;d=Math.atan2(Math.sin(d),Math.cos(d));yaw+=clamp(d,-1,1)*dt;wn='VOLTA PARA A ZONA DE VOO'}
pl.rotation.set(pit,yaw,roll);eul.set(pit,yaw,0,'YXZ');fwd.set(0,0,-1).applyEuler(eul);
pos.addScaledVector(fwd,st.v*dt);if(!st.onG)pos.y-=(1-lf)*45*dt;
const vz=fwd.y*st.v-(st.onG?0:(1-lf)*45);
if(st.onG&&pit>.03&&lf>=1)st.onG=false;
const gl=p.gr[0]*p.sc*st.gp,gz=G(pos.x,pos.z),pv=paved(pos.x,pos.z),agl=pos.y-gz-gl;
if(st.onG){pos.y=gz+gl;if(pv<0){crash('Saíste da pista');return}}
else if(agl<=0){if(vz>.3)pos.y=gz+gl;
else if(pv<0){crash(gz<1?'Caíste ao mar':'Colisão com o terreno');return}
else if(st.gp<.9){crash('Aterragem sem o trem em baixo');return}
else if(vz<-6||Math.abs(roll)>.3||pit>.35){crash('Aterragem demasiado dura');return}
else{st.onG=true;st.lq=-vz;st.ap=pv;pos.y=gz+gl;toast('Aterragem '+(st.lq<1.5?'perfeita':st.lq<3?'suave':'firme')+' em '+AP[pv].n+' ('+st.lq.toFixed(1)+' m/s)')}}
for(let i=0;i<AP.length;i++){const a=AP[i];if(Math.abs(pos.x-a.x)+Math.abs(pos.z-a.z)<2400){const l=loc(a,pos.x,pos.z);
if(l.x<-190&&l.x>-850)for(const b of CITY[i])if(Math.abs(l.x-b.x)<b.hw&&Math.abs(l.z-b.z)<b.hd&&pos.y<ah+b.h){crash('Colisão com um prédio');return}}}
pl.position.copy(pos);
/* tiros */
st.cd-=dt;if(p.gun&&keys[' ']&&st.cd<=0){st.cd=.1;const b=new T.Mesh(bgeo,bmat);b.position.copy(pos).addScaledVector(fwd,9*p.sc);
b.v=fwd.clone().multiplyScalar(st.v+500);b.l=2.5;b.scale.set(2,2,12);b.lookAt(b.position.clone().add(fwd));S.add(b);bul.push(b)}
for(let i=bul.length-1;i>=0;i--){const b=bul[i];b.position.addScaledVector(b.v,dt);b.l-=dt;
if(p.gun)for(const bl of bals)if(b.position.distanceTo(bl.position)<20){placeBal(bl);st.score+=40;b.l=0}
if(b.l<=0){S.remove(b);bul.splice(i,1)}}
for(const bl of bals)if(bl.position.distanceTo(pos)>2500)placeBal(bl);
/* missão */
let ta=AP[0];
if(mis){const ms=st.ms,ti=ms.ph?ms.t:ms.f;ta=AP[ti];
if(st.onG&&pv==ti&&st.v<1.5&&st.gp>.9){st.dw+=dt;wn=(ms.ph?'A desembarcar… ':'A embarcar… ')+Math.ceil(3-st.dw);
if(st.dw>=3){st.dw=0;if(!ms.ph){ms.ph=1;st.score+=100;toast('Passageiros a bordo! Leva-os a '+AP[ms.t].n)}
else{const b=st.lq<1.5?400:st.lq<3?250:100;st.score+=500+b;st.n++;toast('Missão cumprida! +'+(500+b)+' pontos');newMs()}}}else st.dw=0}
else if(gm=='car'){const jb=st.job;ta=AP[jb.to];
if(st.onG&&pv==jb.to&&st.v<1.5){st.dw+=dt;wn=(jb.type=='pax'?'A desembarcar… ':'A descarregar… ')+Math.ceil(3-st.dw);
if(st.dw>=3){const pay=finalPay(jb.pay,st.lq,st.cr);car={...car,money:car.money+pay,at:jb.to,done:car.done+1};saveCar();end('Trabalho concluído: +'+eur(pay)+'.');return}}else st.dw=0}
else{let bd=1e9;for(const a of AP){const d=Math.hypot(a.x-pos.x,a.z-pos.z);if(d<bd){bd=d;ta=a}}}
if(!wn){if(!st.onG&&lf<.97)wn='PERDA DE VELOCIDADE';else if(!st.onG&&st.gp<.9&&agl<120&&vz<0&&st.v<vs*1.6)wn='TREM RECOLHIDO!'}
$('warn').textContent=wn;
/* câmara */
eul.set(pit*.4,yaw,0,'YXZ');const d=p.cd*p.sc;cp.set(0,d*.22,d).applyEuler(eul).add(pos);
cam.position.lerp(cp,1-Math.exp(-6*dt));const mh=hf(cam.position.x,cam.position.z)+4;if(cam.position.y<mh)cam.position.y=mh;
cam.lookAt(pos.x+fwd.x*d*.6,pos.y+fwd.y*d*.6+d*.05,pos.z+fwd.z*d*.6);
cam.fov+=((turbo&&st.thr>0?76:65)-cam.fov)*Math.min(1,5*dt);cam.updateProjectionMatrix();
/* HUD */
const dist=Math.hypot(ta.x-pos.x,ta.z-pos.z);beam.position.set(ta.x,ah+300,ta.z);
cp.set(ta.x,ah+60,ta.z).project(cam);let x=cp.x,y=cp.y;const behind=cp.z>1;if(behind){x=-x;y=-y}
const k=Math.min(.9/Math.abs(x||1e-4),.82/Math.abs(y||1e-4));if(behind||k<1){x*=k;y*=k}
mk.style.left=(x*.5+.5)*innerWidth+'px';mk.style.top=(-y*.5+.5)*innerHeight+'px';mk.firstChild.textContent=ta.n+' · '+(dist/1000).toFixed(1)+' km';
$('tm').textContent=mis?(st.ms.ph?'Leva os passageiros a '+AP[st.ms.t].n:'Apanha passageiros em '+AP[st.ms.f].n):gm=='car'?'Leva '+jobLabel(st.job)+' a '+AP[st.job.to].n:'Voo livre';
$('ri').textContent=(dist/1000).toFixed(1)+' km';$('sc').textContent=gm=='car'?eur(st.job.pay):Math.floor(st.score)+' pts';
$('spd').textContent=Math.round(st.v*3.6);$('alt').textContent=Math.round(pos.y);$('vs').textContent=(vz>=0?'+':'')+Math.round(vz);
$('st').textContent=`ACEL ${Math.round(st.thr*100)}%${turbo?' · TURBO':''}\nTREM ${st.gp>.9?'▼':st.gp<.1?'▲':'⇅'} · FLAPS ${'▮'.repeat(st.flaps)+'▯'.repeat(FLAP_MAX-st.flaps)} ${st.flaps}/${FLAP_MAX}\n${brake?'TRAVÃO · ':''}RAD ${Math.max(0,Math.round(agl))} m`;
mmT-=dt;if(mmT<=0){mmT=.12;drawMap(ta)}}
function menuTick(dt){pl.rotation.y+=dt*.5;const d=P[cur].cd*P[cur].sc;cam.position.set(pos.x+d*.7,pos.y+d*.12,pos.z+d*1.1);cam.lookAt(pos)}
/* entrada */
function press(k){if(keys[k])return;keys[k]=1;if(mode!='play')return;
if(k=='g'){if(P[cur].fixed)toast('Esta avioneta tem trem fixo');else if(st.onG&&st.gear)toast('Não podes recolher o trem em terra');else st.gear=!st.gear}
if(k=='f')st.flaps=stepFlaps(st.flaps,1);if(k=='v')st.flaps=stepFlaps(st.flaps,-1);if(/^[0-4]$/.test(k))st.flaps=+k}
const kn=e=>e.key.length>1?e.key:e.key.toLowerCase();
addEventListener('keydown',e=>{const k=kn(e);press(k);if(k=='Escape'&&mode=='play')end();if(k==' '||k.startsWith('Arrow'))e.preventDefault()},sig);
addEventListener('keyup',e=>{keys[kn(e)]=0},sig);addEventListener('blur',()=>keys={},sig);
cv.addEventListener('pointerdown',e=>{if(mode=='play'&&!drag){drag={x:e.clientX,y:e.clientY};cv.setPointerCapture(e.pointerId)}},sig);
cv.addEventListener('pointermove',e=>{if(drag){steer.s=clamp((e.clientX-drag.x)/70,-1,1);steer.p=clamp((drag.y-e.clientY)/70,-1,1)}},sig);
const up=()=>{drag=null;steer.s=steer.p=0};cv.addEventListener('pointerup',up,sig);cv.addEventListener('pointercancel',up,sig);
/* alavanca de aceleração */
const thrSet=e=>{const r=thrT.getBoundingClientRect();st.thr=leverToThrottle(e.clientY,r.top,r.height,KNOB)};
thrT.addEventListener('pointerdown',e=>{if(mode!='play')return;thrDrag=true;thrT.setPointerCapture(e.pointerId);thrSet(e);e.preventDefault()},sig);
thrT.addEventListener('pointermove',e=>{if(thrDrag&&mode=='play')thrSet(e)},sig);
const thrUp=()=>{thrDrag=false};thrT.addEventListener('pointerup',thrUp,sig);thrT.addEventListener('pointercancel',thrUp,sig);
$('exit').onclick=()=>{if(mode=='play')end()};
function rs(){R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
addEventListener('resize',rs,sig);rs();
pick(0);bals.forEach(b=>b.visible=false);step(0);
let last=last0;
function loop(t){raf=requestAnimationFrame(loop);const dt=Math.min(.05,(t-last)/1000);last=t;if(mode=='play')play(dt);else menuTick(dt);
if(pl.userData.props)for(const q of pl.userData.props)q.rotation.z+=dt*(mode=='play'?6+st.thr*50:9);R.render(S,cam)}
raf=requestAnimationFrame(loop);

return()=>{cancelAnimationFrame(raf);ac.abort();clearTimeout(toast.t);R.dispose()};
}
