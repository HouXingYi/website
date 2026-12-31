import * as T from 'three';
import {mergeGeometries,mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const pad=document.querySelector('.pad'),canvas=pad.querySelector('canvas'),fig=pad.parentElement;
const {PI,sin,cos,abs,max,min,sqrt,pow,exp,hypot}=Math,TAU=PI*2,V=(...a)=>new T.Vector3(...a),clamp=(v,l=0,h=1)=>min(h,max(l,v));
const scene=new T.Scene(),cam=new T.OrthographicCamera(-2.76,2.76,2.76,-2.76,.01,30);
cam.position.set(0,0,9);
const group=(parent)=>{let o=new T.Group();parent.add(o);return o}
const pose=group(scene),pivot=group(pose),body=group(pivot),head=group(body),tail=group(body),leaves=[],lights=[];
pivot.rotation.z=.55;body.rotation.z=-.55;
body.position.set(-.02,.02,0)
const hot={value:0},clock={value:0};
function material(color,metal=0,shine=.4,lit=0){
 const col=new T.Color(color);col.convertLinearToSRGB();
 const mat=new T.ShaderMaterial({uniforms:{color:{value:col},metal:{value:metal},shine:{value:shine},lit:{value:lit},hot,clock},side:T.DoubleSide,
 vertexShader:`varying vec3 norm;varying vec3 p;
 void main(){norm=normalMatrix*normal;p=(modelViewMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*vec4(p,1.);}`,
 fragmentShader:`varying vec3 norm;varying vec3 p;
 uniform vec3 color;
 uniform float metal,shine,lit,hot,clock;
 float gloss(vec3 n, vec3 l, float sharp){return pow(max(0.,dot(n,normalize(l))),sharp);}
 float panel(vec3 r,vec3 side,vec3 up,vec3 norm,float w,float h,float blur){
 float d=dot(r,norm);
 vec2 t=abs(vec2(dot(side,r),dot(up,r)))/max(d,.001);
 return (1.-smoothstep(w-blur,w+blur,t.x))*(1.-smoothstep(h-blur,h+blur,t.y))*smoothstep(0.,.35,d);}
 void main(){
 vec3 n=normalize(norm); if(n.z<0.)n=-n;
 vec3 r=reflect(vec3(0,0,-1),n);
 float top=dot(n,normalize(vec3(-.46,.8,.46)));
 float floorLight=max(0.,dot(n,normalize(vec3(-.32,-.86,.14))));
 float edge=pow(1.-max(0.,n.z),2.35);
 float key=smoothstep(-.62,.98,top);
 vec3 base=color*(vec3(.31,.20,.19)+key*vec3(.84,.95,.95)+floorLight*floorLight*vec3(.22,.15,.11));
 float b=.13+(1.-shine)*.13;
 float a=panel(r,vec3(.707,.707,0.),vec3(0.,0.,1.),vec3(-.707,.707,0.),1.37,.23,b);
 float strip=panel(r,vec3(.8,-.6,0.),vec3(0.,0.,1.),vec3(.6,.8,0.),.65,.25,b);
 float reflection=.54*gloss(n,vec3(-.55,.48,.75),13.)+.29*gloss(n,vec3(.3,.87,.32),22.)+.55*gloss(n,vec3(.85,-.09,.32),32.);
 float spec=.52*a+.56*strip+.49*gloss(n,vec3(-.53,.27,.81),120.)+.65*gloss(n,vec3(-.84,.51,.1),9.);
 float f=.5+.5*sin(7.5*r.y+1.75*r.x);
 vec3 polished=color*(.24+.3*key+f*.6+.32*reflection)+vec3(1.,.95,.86)*(.55*spec+.15*edge);
 vec3 finalColor=mix(base+vec3(1.,.92,.87)*shine*(reflection*.48+spec)+edge*vec3(.46,.35,.29),polished,metal);
 float ripple=pow(max(0.,cos(p.x*3.8+p.y*3.-clock*5.6)),5.);
 finalColor+=hot*vec3(.32,.115,.045)*(edge+.75*ripple);
 finalColor=mix(finalColor,color*(1.+.21*hot+.07*sin(clock*4.+p.x*6.)),lit);
 gl_FragColor=vec4(finalColor,1.);}`})
 return mat
}
const red=material(0xe92810,0,.61),darkRed=material(0xd2240e,0,.43),scarlet=material(0xff7c42,0,.54),
 steel=material(0x424248,.9,.6),gun=material(0x22202a,.56,.2),black=material(0x140f14,.18,.11),
 brass=material(0xffac48,1),silver=material(0xe8e4d4,1),green=material(0x357737,0,.49),leaf=material(0x619636,0,.44),emerald=material(0x214f2b,.28,.37),yellow=material(0xffe37c,0,0,1),energy=material(0xff7927,0,0,1),white=material(0xfffae2,0,.3,.72);
const shellCurve=new T.CubicBezierCurve3(V(-2.06,-.68,0),V(-1.59,-1.86,0),V(.58,-1.10,0),V(.91,.72,0));
const stemCurve=new T.CubicBezierCurve3(V(.91,.72,0),V(1.02,1.44,0),V(1.54,1.85,0),V(2.07,1.49,0));
const profile=[[0,.007],[.08,.069],[.23,.153],[.4,.268],[.55,.383],[.71,.518],[.81,.603],[.89,.657],[.94,.637],[.98,.566],[1,.43]];
function width(t){
 let i=1;while(i<profile.length-1&&profile[i][0]<t)i++;
 let [a,b]=profile[i-1],[c,d]=profile[i],q=clamp((t-a)/(c-a));
 function slope(i){let l=profile[max(0,i-1)],r=profile[min(profile.length-1,i+1)];return (r[1]-l[1])/(r[0]-l[0])}
 return b*(1-q*q*(3-2*q))+d*q*q*(3-2*q)+(c-a)*q*(1-q)*(slope(i-1)*(1-q)-q*slope(i));
}
function frame(t,a,stem=false){
 const curve=stem?stemCurve:shellCurve,d=curve.getTangent(t),o=curve.getPoint(t);
 const n=V(-d.y*sin(a),d.x*sin(a),cos(a)),side=V(-d.y*cos(a),d.x*cos(a),-sin(a));
 return {d,n,side,o}
}
function mesh(parent,g,m){const x=new T.Mesh(g,m);parent.add(x);return x}
function surface(p,m,cols,rows,fn){
 let pos=[],index=[];
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
 const point=fn(i/cols,j/rows);pos.push(point.x,point.y,point.z);
 if(j&&i){const a=j*(cols+1)+i;index.push(a-cols-2,a-cols-1,a,a-cols-2,a,a-1)}
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(index);g.computeVertexNormals();return mesh(p,g,m)
}
function tube(p,m,t1,t2,r,stem=false,steps=5){
 return surface(p,m,56,steps,(u,v)=>{
 const t=t1+(t2-t1)*v,{o,n}=frame(t,u*TAU,stem);
 let radius=typeof r==='number'?r:r(t,u*TAU,v);return o.addScaledVector(n,radius)
 })
}
function pointAt(p,t,a,r,stem=false){
 const {o,n,d,side}=frame(t,a,stem);let x=group(p);
 x.position.copy(o.addScaledVector(n,r));
 x.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(d,side,n));return x
}
function bead(p,m,x,y,z,w,h=w,b=w){
 let piece=mesh(p,new T.SphereGeometry(1,20,12),m);piece.position.set(x,y,z);piece.scale.set(w,h,b);return piece
}
function disk(p,m,r,z,h,seg=32){
 let piece=mesh(p,new T.CylinderGeometry(r,r,h,seg),m);piece.rotation.x=PI/2;piece.position.z=z;return piece
}
function rim(p,m,r,s,z){
 const item=mesh(p,new T.TorusGeometry(r,s,8,44),m);item.position.z=z;return item
}
function screw(p,t,a,size){
 let h=pointAt(p,t,a,width(t)-.003);
 disk(h,black,size,0,.016);disk(h,silver,size*.76,.009,.015,16);disk(h,gun,size*.35,.018,.004,6)
}
function stripe(p,m,t,a,wt,wa,h){
 surface(p,m,10,4,(u,v)=>{
 let angle=a+(u-.5)*wa,at=t+(v-.5)*wt+u*.004;
 const {o,n}=frame(at,angle);
 return o.addScaledVector(n,width(at)+h)
 })
}
function lamp(p,t,a,r){
 let h=pointAt(p,t,a,r);
 bead(h,brass,0,0,.012,.17,.104,.075);
 bead(h,energy,0,0,.05,.156,.09,.07);
 bead(h,yellow,0,0,.071,.132,.063,.066);
 bead(h,white,0,0,.112,.097,.036,.033);
 lights.push(h)
}
tube(body,black,.17,1,t=>width(t)*.49,false,40);
for(let i=0;i<40;i++){
 let t=.16+i*.021;tube(body,i%3===0?brass:steel,t,t+.008,(x,a,v)=>width(x)*(.54+.04*sin(v*PI)),false,3);
}
for(let i=0;i<4;i++)surface(body,i%2?brass:energy,5,96,(u,v)=>{
 let t=.195+v*.795,a=i*1.571+v*4+(u-.5)*.065;
 let {o,n}=frame(t,a);return o.addScaledVector(n,width(t)*.58)
})
tube(tail,red,0,.255,(t,a,v)=>width(t)-.016*pow(v,24),false,26);
tube(tail,brass,.252,.262,t=>width(t)*.92);
tube(tail,gun,.26,.276,t=>width(t)*.87);
const splits=[.274,.415,.535,.64,.741,.836,.925,.997];
for(let i=0;i<splits.length-1;i++){
 const lo=splits[i],hi=splits[i+1],mid=(lo+hi)/2,rad=width(mid);
 tube(body,gun,lo-.022,lo+.017,t=>width(t)*.89);
 tube(body,brass,lo-.011,lo-.007,t=>width(t)*.945);
 tube(body,steel,lo-.005,lo+.004,t=>width(t)*.92);
 if(i>1)for(let k=0;k<3;k++)lamp(body,mid,k*TAU/3,rad*.56);
 for(let k=0;k<3;k++){
 let p=group(body),center=k*TAU/3-.04+.105*sin(i*.9),arc=TAU/3-.015;
 const f=frame(mid,center);
 leaves.push({p,axis:f.d,side:f.side,normal:f.n,mid:f.o,rad,idx:i,k,t:mid});
 function patch(u,v,deep){
 let a=center+(u-.5)*arc;
 let t=lo+(hi-lo-.009)*v;
 let {o,n}=frame(t,a);
 let edge=min(min(u,1-u)*rad*arc,min(v,1-v)*(hi-lo-.009)*4.6);
 let r=width(t)-.021*pow(max(0,1-edge/.032),2)+.009*sin(v*PI)-deep;
 return o.addScaledVector(n,r)
 }
 surface(p,i===6?darkRed:red,32,16,(u,v)=>patch(u,v,0))
 surface(p,gun,18,5,(u,v)=>patch(u,v,.041))
 for(let end of [0,1]){
 surface(p,darkRed,32,1,(u,v)=>patch(u,end,v*.041))
 surface(p,darkRed,1,16,(u,v)=>patch(end,v,u*.041))
 }
 if(i>0){screw(p,hi-.024,center+.83,.024);screw(p,hi-.024,center-.83,.024)}
 if(i===1){stripe(p,white,hi-.028,center,.0035,1.5,.013);stripe(p,white,hi-.038,center,.0017,1.5,.013)} if(i===3){for(let j=0;j<5;j++)stripe(p,j===4?white:darkRed,mid+.007*j,center+.49,.003,.18,.014)}
 if(i===4){
 for(let j=-1;j<=1;j++){
 let h=pointAt(p,mid+j*.019,center-.035,width(mid+j*.019)+.006);
 bead(h,gun,0,0,0,.026,.16,.014);bead(h,brass,0,0,.007,.011,.117,.012);bead(h,energy,0,0,.013,.005,.102,.008);
 }}
 if(i===5){
 let h=pointAt(p,mid,center,width(mid)+.002);
 disk(h,gun,.153,0,.034);rim(h,brass,.127,.016,.018);disk(h,steel,.101,.021,.02);
 rim(h,black,.087,.013,.035);disk(h,energy,.071,.035,.008);bead(h,yellow,0,0,.043,.06,.06,.019);bead(h,white,.016,.018,.057,.02,.026,.007);
 }
 }
}
tube(head,brass,.983,1,t=>width(t)*.965);
tube(head,emerald,.0,.12,(t,a,v)=>.421-.20*v+.013*cos(a*6),true)
tube(head,green,0,.145,(t,a,v)=>.27*pow(1-v,1.65)+.173+.018*cos(a*7)*sin(PI*v),true,20)
for(let j=0;j<7;j++){
 const phi=j*TAU/7+.08;
 surface(head,j%3===0?leaf:green,22,20,(u,v)=>{
 let ta=.942+.058*v+.016*(1-sin(PI*u))*(1-v);
 let a=phi+(u-.5)*.913*sqrt(v),{o,n}=frame(ta,a);
 return o.addScaledVector(n,width(ta)+.014+.047*sin(PI*u)*sin(v*PI))
 })
}
tube(head,emerald,.13,.982,(t,a)=>.14-.063*t+.008*sin(a*4+t*5),true,34);
tube(head,gun,.10,.195,(t,a,v)=>.196+.015*sin(v*PI),true,6);
for(let i of [.094,.154,.182])tube(head,brass,i,i+.018,(t,a,v)=>.206+.008*sin(v*PI),true);
for(let i=0;i<7;i++){
 let lo=.195+.111*i;
 tube(head,i%3===0?leaf:green,lo,lo+.105,(t,a,v)=>.162-.082*t+.008*sin(a*4+t*5)+.009*sin(PI*v),true,10);
 if(i===0||i===6)tube(head,brass,lo-.014,lo+.003,(t,a,v)=>.168-.082*t+.005*sin(v*PI),true);
}
const tip=stemCurve.getPoint(.968);
bead(head,green,tip.x,tip.y,0,.086,.077,.08);
function bake(parent){
 parent.updateWorldMatrix(true,true);let inv=parent.matrixWorld.clone().invert(),mats=new Map();
 parent.traverse(o=>{
 if(!o.isMesh)return;
 let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
 g.deleteAttribute('uv');g.applyMatrix4(inv.clone().multiply(o.matrixWorld));
 if(!mats.has(o.material))mats.set(o.material,[]);
 mats.get(o.material).push(g)
 });
 parent.clear();for(const [mat,gs]of mats)mesh(parent,mergeGeometries(gs),mat)
}
for(let item of leaves)bake(item.p);
bake(head);bake(tail);
let core=group(body);
for(const child of [...body.children])if(child!==core&&child!==tail&&child!==head&&!leaves.some(l=>l.p===child))core.add(child)
bake(core);
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
let renderer;
function init(){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:true});
 if(!gl)return;
 renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,context:gl});
 renderer.setClearColor(0x000000,0);
}
init();
function resize(){
 const n=clamp(Math.round(canvas.getBoundingClientRect().width*min(2,devicePixelRatio*1.4)),350,1400);
 if(renderer)renderer.setSize(n,n,false);else canvas.width=canvas.height=Math.min(n,620);
}
resize();new ResizeObserver(resize).observe(pad);
let now=0,prev=0,drag=null,over=false,x=0,y=0,dx=0,dy=0,spin=0,speed=0,aim=0,temp=0,phase=0,open=false,intro=-100,sweep=0,finger=.5,active=true,freeze=false;
let timer=0;
 window.addEventListener('blur',()=>{drag=null;speed=0;pad.classList.remove('holding');leave()})
function enter(e){
 const b=pad.getBoundingClientRect();
 x=clamp((e.clientX-b.left)/b.width*2-1,-1,1);y=clamp((e.clientY-b.top)/b.height*2-1,-1,1);
 finger=clamp((x*.89-y*.45)*.5+.57);over=true
}
function leave(){if(!drag){over=false;x=y=0}}
function toggle(){
 charge=-100;open=!open;pad.setAttribute('aria-pressed',String(open));intro=now;speed+=open?.54:-.61
}
pad.onpointerenter=e=>{if(e.pointerType!=='touch')enter(e)};
pad.onpointermove=e=>{
 if(!drag&&e.pointerType==='touch')return;
 enter(e);if(!drag)return;
 let delta=e.clientX-drag.x;
 if(hypot(delta,e.clientY-drag.y)>5)drag.moved=true;
 if(drag.moved){
 aim=drag.spin+(delta+(e.clientY-drag.y)*.24)*TAU/pad.clientWidth;
 speed=clamp((e.clientX-drag.last)/max(10,e.timeStamp-drag.at)*10,-9,9);drag.last=e.clientX;drag.at=e.timeStamp
 }
};
pad.onpointerleave=leave;
pad.onpointerdown=e=>{
 if(e.button!==0||drag)return;enter(e);pad.setPointerCapture(e.pointerId);
 drag={x:e.clientX,y:e.clientY,spin:aim,last:e.clientX,at:e.timeStamp,moved:false};speed=0;pad.classList.add('holding')
};
function done(e){
 if(!drag)return;
 const tap=!drag.moved&&e.type==='pointerup';
 if(e.timeStamp-drag.at>90)speed=0;
 drag=null;pad.classList.remove('holding');if(tap)toggle();
 if(e.pointerType==='touch'||!pad.matches(':hover'))leave()
}
for(let ev of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(ev,done);
pad.onclick=e=>{if(e.detail===0)toggle()};
pad.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){aim+=e.key==='ArrowRight'?.58:-.58;e.preventDefault()}if(e.key==='Escape'&&open)toggle();if(e.key.toLowerCase()==='p')freeze=!freeze};
document.addEventListener('spark',()=>{intro=charge=now;speed=0;temp=1.1;})
document.addEventListener('sweep',e=>{sweep=e.detail});
const fx=document.createElement('canvas');fx.setAttribute('aria-hidden','true');pad.append(fx);const g=fx.getContext('2d');
let charge=-100;
function fxLayer(expansion,age,sparkAge){
 if(fx.width!==canvas.width){fx.width=fx.height=canvas.width}
 let size=fx.width;
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,size,size);
 if(reduced.matches||freeze||expansion<.02&&sparkAge>3&&age>1)return;
 const u=size/5.52;
 g.translate(size/2,size/2);g.scale(u,u);
 const pulse=clamp(1-abs(.96-sparkAge)*.74);
 function glow(x,y,r,a){
 let grad=g.createRadialGradient(x,y,0,x,y,r);
 grad.addColorStop(0,'rgba(255,247,132,'+a+')');grad.addColorStop(.28,'rgba(255,169,18,'+a*.61+')');grad.addColorStop(1,'rgba(255,71,0,0)');
 g.fillStyle=grad;g.fillRect(x-r,y-r,r*2,r*2)
 }
 const pos=V();
 for(let i=2;i<7;i++){
 const t=leaves[i*3].t,r=width(t)*.56+.11;
 for(let k=0;k<3;k++){
 let f=frame(t,k*TAU/3);
 pos.copy(f.o).addScaledVector(f.n,r).applyMatrix4(body.matrixWorld);
 let a=(.30+sin(phase*3.4-i)*.11+pulse*.53)*clamp(expansion)*clamp(pos.z*5);
 if(a>.015)glow(pos.x,-pos.y,.26+pulse*.21,a)
 }}
 const air=(open?age:sparkAge);
 if(air<2.48&&air>.08){
 for(let i=0;i<64;i++){
 const life=air-.1-(i%9)*.038;
 if(life<=0||life>=1.46)continue;
 const t=.36+.59*(i%7)/7;pos.copy(shellCurve.getPoint(t)).applyMatrix4(body.matrixWorld);
 const ang=i*2.4,r=(.49+.14*(i%5))*(.35+1.3*(1-exp(-life*2.75)));
 const x=pos.x+cos(ang)*r,y=-pos.y+sin(ang)*r-life*.29-life*life*.11;
 const alpha=min(1,life*6)*pow(1-life/1.46,1.25)*clamp(2.57-max(abs(x),abs(y)),0,.45)*2;
 if(alpha<.02)continue;
 g.globalAlpha=alpha;
 g.save();g.translate(x,y);g.rotate(ang+life*(i%4+1));
 g.fillStyle=i%3===0?'#ffdd80':i%3===1?'#F45724':'#FF9B21';
 g.beginPath();g.ellipse(0,0,.012+.018*(1-life/1.46),.011,0,0,TAU);g.fill();g.restore()
 }
 g.globalAlpha=1
 }
}

pad.setAttribute('aria-pressed','false');
function frameTick(stamp){
 if(!active){timer=0;return}
 timer=requestAnimationFrame(frameTick);
 if(prev&&stamp-prev<(renderer?14:33))return;
 const dt=prev?min(.06,(stamp-prev)/1000):.016;prev=stamp;now+=dt;
 let still=reduced.matches,follow=still?1:1-exp(-dt*8),age=now-intro;
 if(!freeze&&!still)phase+=dt;
 const sparkAge=now-charge;
 const beta=clamp((sparkAge-.17)/1.97),boost=still?0:pow(sin(PI*clamp(sparkAge/2.35)),.8);
 const whirl=still?0:TAU*(beta*beta*(3-2*beta));
 if(!drag){
 aim+=speed*dt;speed*=exp(-dt*3.6);
 if(!over&&!still&&Math.abs(speed)<.42)aim+=(TAU*Math.round(aim/TAU)-aim)*(1-exp(-dt*2.65))
 }
 dx+=(x-dx)*follow;dy+=(y-dy)*follow;spin+=(aim-spin)*(still?1:1-exp(-dt*13));
 temp+=(Number(over)*.63-temp)*follow;sweep*=exp(-dt*3);
 const flare=still?0:exp(-age*2.3)*sin(min(age*5,PI));
 hot.value=temp*.41+boost*.44+flare*.85+(open?.28:0);clock.value=phase;
 pose.rotation.set(-dy*.17+.05*sin(phase*.57),dx*.20,.043*sin(phase*.74)+dx*.069-.075*dy+flare*.11);
 pose.position.y=.059*sin(phase*1.38)+.07*flare-dy*.038;
 pivot.rotation.x=spin+whirl+.17*sin(phase*.78)-dy*.37+dx*.29+sweep*.31;
 pivot.rotation.y=.07*sin(phase*.74)+dx*.14;
 let expansion=0;
 for(const l of leaves){
 const z=clamp((age-(6-l.idx)*.046)/.55);
 const near=exp(-pow((l.t-finger)*7,2));
 const a=open?1:0;
 const goal=still?a:boost*(open?.18:.98)+a*(1.0+.09*sin(phase*1.8+l.idx*.6))+.57*near*temp+(age<2?.48*exp(-z*1.9)*sin(z*PI):0);
 l.open=(l.open||0)+(goal-(l.open||0))*((still?1:1-exp(-dt*(open?12:9)))*(still?1:age>2?1:clamp(z*6)));
 const f=l.open;
 expansion=max(expansion,f);
 const q=new T.Quaternion().setFromAxisAngle(l.side,-f*.51);
 q.multiply(new T.Quaternion().setFromAxisAngle(l.axis,.16*f));
 l.p.quaternion.copy(q);
 l.p.position.copy(l.mid).sub(l.mid.clone().applyQuaternion(q)).addScaledVector(l.normal,(.215+l.rad*.64)*f).addScaledVector(l.axis,(l.idx-2.6)*.041*f);
 }
 pose.scale.setScalar(.992-.076*expansion-.04*boost);
 const h=expansion;
 head.position.set(h*.008,h*.029,0);
 tail.position.set(-.021*h,.016*h,0);
 fig.style.setProperty('--shade-x',dx*10+'%');fig.style.setProperty('--shade-y',(-pose.position.y*80)+'%');fig.style.setProperty('--shade-alpha',.77-.35*expansion);
 if(renderer)renderer.render(scene,cam);
 else raster();
 fxLayer(expansion,age,sparkAge);
 pad.classList.add('live')
}
new IntersectionObserver(entries=>{active=entries[0].isIntersecting;if(active&&!timer){prev=0;timer=requestAnimationFrame(frameTick)}}).observe(fig)
let X,Y,depth,buf,screen,ctx,table,proj;
function tri(a,b,c){
let ax=a[0],ay=a[1],bx=b[0],by=b[1],cx=c[0],cy=c[1], inv=1/((bx-ax)*(cy-ay)-(by-ay)*(cx-ax));if(!isFinite(inv))return
let left=max(0,Math.ceil(min(ax,bx,cx))),right=min(X-1,max(ax,bx,cx)),top=max(0,Math.ceil(min(ay,by,cy))),bottom=min(Y-1,max(ay,by,cy))
for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
let f=((x-ax)*(cy-ay)-(y-ay)*(cx-ax))*inv,g=((y-ay)*(bx-ax)-(x-ax)*(by-ay))*inv,e=1-f-g
if(f<-.00001||g<-.00001||e<-.00001)continue
let idx=y*X+x,z=e*a[2]+f*b[2]+g*c[2]
if(z<depth[idx])continue;depth[idx]=z;idx*=4
for(let j=0;j<3;j++)buf[idx+j]=e*a[j+3]+f*b[j+3]+g*c[j+3]
buf[idx+3]=255}}


function materialTable(m){
 const k=m.uniforms,albedo=k.color.value,u=k.shine.value,f=k.metal.value,light=k.lit.value;
 const palette=new Uint8ClampedArray(128*128*3);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
 const a=x/63.5-1,b=y/63.5-1,c=sqrt(max(0,1-a*a-b*b));
 const nd=-.46*a+.8*b+.46*c, key=clamp((nd+.62)/1.6),shade=key*key*(3-2*key),low=max(0,-.32*a-.86*b+.14*c)**2;
 let edge=pow(1-c,2.35),ripple=.5+.5*sin(15*b*c+3.5*a*c);
 const spec=(l,m,n,q)=>pow(max(0,(a*l+b*m+c*n)/hypot(l,m,n)),q);
 let shine=spec(-.53,.27,.81,86)*.64+spec(-.55,.48,.75,14)*.31+spec(.85,-.09,.32,30)*.58+spec(-.84,.51,.1,9)*.61+max(0,1-abs(2*c*c-1)*3.2)*clamp(b+.1)*.72;
 [albedo.r,albedo.g,albedo.b].forEach((component,i)=>{
 const base=component*([.31,.20,.19][i]+shade*[.84,.95,.95][i]+low*[.22,.15,.11][i])+u*shine+edge*.36;
 const metal=component*(.24+.3*shade+.6*ripple)+shine*.55+edge*.15;
 palette[(y*128+x)*3+i]=255*((base*(1-f)+f*metal)*(1-light)+light*component)
 })
 }
 return palette
}
function raster(){
 if(!ctx){
 ctx=canvas.getContext('2d');table=new Map();proj=[];
 scene.traverse(m=>{
 if(!m.isMesh)return;
 if(!table.has(m.material))table.set(m.material,materialTable(m.material));
 let g=mergeVertices(m.geometry,0.00005);m.geometry=g;
 const points=Array.from({length:g.attributes.position.count},()=>[0,0,0,0,0,0]);
 proj.push({m,g,points,pal:table.get(m.material)})
 })
 }
 if(X!==canvas.width){
 X=Y=canvas.width;depth=new Float32Array(X*X);screen=ctx.createImageData(X,X);buf=screen.data
 }
 depth.fill(-1000);buf.fill(0);scene.updateMatrixWorld(true);
 const scale=X/5.52;
 for(const {m,g,points,pal} of proj){
 const a=m.matrixWorld.elements,v=g.attributes.position.array,n=g.attributes.normal.array,id=g.index.array;
 for(let i=0,j=0;i<points.length;i++,j+=3){
 const p=points[i],l=v[j],r=v[j+1],s=v[j+2];
 p[0]=X*.5+scale*(l*a[0]+r*a[4]+s*a[8]+a[12]);p[1]=Y*.5-scale*(l*a[1]+r*a[5]+s*a[9]+a[13]);p[2]=l*a[2]+r*a[6]+s*a[10]+a[14];
 const x=n[j],y=n[j+1],z=n[j+2],sgn=(x*a[2]+y*a[6]+z*a[10])<0?-1:1;
 let u=clamp(64+62*sgn*(x*a[0]+y*a[4]+z*a[8]),0,127)|0, w=clamp(64+62*sgn*(x*a[1]+y*a[5]+z*a[9]),0,127)|0;
 const q=3*(w*128+u);p[3]=pal[q];p[4]=pal[q+1];p[5]=pal[q+2];
 }
 for(let i=0;i<id.length;i+=3)tri(points[id[i]],points[id[i+1]],points[id[i+2]]);
 }
 ctx.putImageData(screen,0,0)
}
