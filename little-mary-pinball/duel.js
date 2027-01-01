// 十八啦：跟香腸攤老闆比點數，贏了就續命。畫面、操作和演出都在這裡，點數規則在 rules.js
import*as T from'./lib/vendor.js';import*as R from'./rules.js?v=11';import{toss,FPS}from'./dice.js?v=1';
import{tween,wait,ease,lerp}from'./fx.js';import{S}from'./audio.js?v=3';
const U=118,CY=1290,BW=700,FY=78,DEPTH=250,TILT=-.30;                 // 一顆骰子的大小、碗的位置（場景圖像素）、碗底往下偏多少
// 圓角骰子：六面各切 9×9，再把角磨圓；貼圖是 3×2 的六面圖
const NV=[[0,0,1],[0,1,0],[1,0,0],[-1,0,0],[0,-1,0],[0,0,-1]];       // 1 到 6 點的朝向，對面相加是 7
function dieGeo(){const P=[],N=[],V=[],I=[],n=9,r=.13,h=.5-r;NV.forEach((f,k)=>{const z=new T.Vector3(...f),x=new T.Vector3(f[1],f[2],f[0]),y=new T.Vector3().crossVectors(z,x),b=P.length/3;
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const e=t=>t<=1?-.5+t*r*.0+[0,.05][t]:t>=n-1?.5-[.05,0][t-n+1]:lerp(-.5+r,.5-r,(t-2)/(n-4)),a=e(i),c=e(j),p=new T.Vector3().addScaledVector(z,.5).addScaledVector(x,a).addScaledVector(y,c),q=new T.Vector3(...p.toArray().map(v=>Math.max(-h,Math.min(h,v)))),m=p.clone().sub(q).normalize();q.addScaledVector(m,r);P.push(...q.toArray());N.push(...m.toArray());
   V.push((k%3+.5+a*.98)/3,1-((k/3|0)+.5-c*.98)/2)}
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=b+j*(n+1)+i;I.push(a,a+1,a+n+2,a,a+n+2,a+n+1)}});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(P),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(N),3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(V),2));g.setIndex(new T.BufferAttribute(new Uint16Array(I),1));return g}

export function makeDuel(E){                                         // E：主程式借過來的工具
 const{scene,tex,plane,label,txt,theme,view,fx,GLOW,GOLD,HOT,rand}=E,g=new T.Group(),P=y=>912-y,X=x=>x-512;g.visible=false;scene.add(g);g.position.z=40;
 const W=1024,H=1824,EDGE=934;
 plane(tex['d-scene'],W,H,{ro:14.2,to:g});
 const boss=new T.Group();boss.position.set(0,P(EDGE+24),0);g.add(boss);
 const faces=[0,1,2].map(i=>{const m=plane(tex['d-boss'+i],650,650,{ro:14.3,to:boss,y:325});m.visible=!i;return m});
 plane(tex['d-scene'],W,H-EDGE,{ro:14.35,to:g,y:P((H+EDGE)/2),uv:[0,1,0,1-EDGE/H]});
 plane(GLOW,1000,860,{ro:14.4,to:g,color:0,op:.75,x:14,y:P(CY+40)});
 const bowl=new T.Group();bowl.position.set(0,P(CY),0);g.add(bowl);const im=tex['d-bowl'].image;plane(tex['d-bowl'],BW,BW*im.height/im.width,{ro:14.45,to:bowl});
 const pit=new T.Group();pit.position.set(0,-FY,-DEPTH*.2);pit.rotation.x=TILT;bowl.add(pit);
 const mat=()=>new T.MeshStandardMaterial({map:tex['d-dice'],metalness:0,roughness:.8,envMapIntensity:.55,transparent:true,emissiveMap:tex['d-dice'],emissive:0x4a4640}),geo=dieGeo();
 const dice=[0,1,2,3].map(()=>{const sh=plane(GLOW,U*1.75,U*1.75,{ro:14.5,to:pit,color:0x1a0500,op:0}),glow=plane(GLOW,U*2.5,U*2.5,{ro:14.52,add:true,to:pit,color:0xffa020,op:0}),m=new T.Mesh(geo,mat());m.renderOrder=14.6;m.scale.setScalar(U);m.visible=false;pit.add(m);return{m,sh,glow}});
 const tag=(x,who)=>{const m=label(370,124,(c,v,hot)=>{c.drawImage(tex.plate.image,0,0,370,124);txt(c,who,112,62,42,theme.ink,{max:110});txt(c,v,238,60,v.length>2?46:62,hot?'#c8170d':theme.ink,{max:150})},{id:'tag',d:()=>({who}),ro:14.7,to:g,x:X(x),y:P(892),q:1.6});m.redraw('');return m},bossT=tag(300,'老闆'),meT=tag(724,'你');
 const msg=label(880,150,(c,s)=>{c.drawImage(tex.plate.image,20,0,840,150);txt(c,s,440,75,56,theme.ink,{max:575})},{id:'msg',ro:14.75,to:g,y:P(236),q:1.5});
 const say=(s)=>{msg.redraw(s);msg.visible=true;tween(.3,k=>msg.scale.setScalar(lerp(.7,1,k)),ease.back)};
 const ask=label(760,182,c=>{c.drawImage(tex.button.image,0,0,760,182);txt(c,'按住搖，放開擲',380,92,76,theme.cream,{st:'#5a1008',sw:14,max:600})},{id:'btn',d:()=>({s:'按住搖，放開擲'}),ro:14.77,to:g,y:P(1722),q:1.5});ask.redraw();ask.visible=false;
 const pause=label(70,70,c=>{c.fillStyle='#2a0705c0';c.beginPath();c.arc(35,35,33,0,7);c.fill();c.fillStyle=theme.cream;c.fillRect(23,19,8,32);c.fillRect(39,19,8,32)},{id:'none',ro:14.76,to:g});pause.redraw();
 // 場景鋪滿畫面，下緣對齊，按鈕不會被切掉
 const fit=()=>{const s=theme.matrix?1:(view.w/W>view.h/H*1.15?view.h/H:Math.max(view.w/W,view.h/H))*1.02*(1-40/view.D);g.scale.setScalar(s);g.position.y=view.cy-view.h/2*(1-40/view.D)+(H/2-8)*s;pause.position.set((-Math.min(view.w,W*s)/2+50)/s,(view.cy+view.h/2-60-g.position.y)/s,0)};
 let face=0,bob=0,hop=0;const mood=i=>{face=i;faces.forEach((m,k)=>m.visible=k===i);hop=1};
 const qa=new T.Quaternion(),qb=new T.Quaternion(),up=new T.Vector3(),nv=new T.Vector3();
 let play=null,held=null,clock=0;
 const place=(d,p,q,fix)=>{d.m.visible=true;d.m.position.set(p[0]*U,p[1]*U,p[2]*U);d.m.quaternion.set(...q);if(fix)d.m.quaternion.multiply(fix);const r=Math.hypot(p[0],p[1]),f=r<1.6?0:.5*(r-1.6)**2,h=Math.max(0,p[2]-f-.5);d.sh.position.set(p[0]*U+5+h*16,p[1]*U-9-h*16,f*U+2);d.sh.scale.setScalar(1+h*.22);d.sh.material.opacity=.8/(1+h*1.1);d.glow.position.set(p[0]*U,p[1]*U,f*U+4)};
 // 每張圖：老闆呼吸、骰子照軌跡走、按住時在手裡搖
 function tick(dt){if(!g.visible)return;clock+=dt;bob+=dt;if(ask.visible)ask.scale.setScalar(1+.03*Math.sin(clock*6));hop=Math.max(0,hop-dt*2.6);const lau=face===1?Math.abs(Math.sin(bob*11))*12:0,sk=face===2?Math.sin(bob*46)*3:0;
  boss.position.x=sk;boss.position.y=P(EDGE+24)+lau+70*Math.sin(Math.PI*hop)*(hop>0?1:0)*.5;boss.scale.set(1+.006*Math.sin(bob*2),1+.012*Math.sin(bob*2+.6),1);
  if(Math.random()<dt*5)fx.add(rand(-470,-380)*g.scale.x,g.position.y+(P(960))*g.scale.y,20,rand(-10,20),rand(70,150),1.6,rand(90,170),[.5,.42,.38],.10);
  if(play){const o=play;o.t+=dt*o.rate(o.t);const f=Math.min(o.r.F.length-1,o.t*FPS),i=Math.floor(f),j=Math.min(i+1,o.r.F.length-1),k=f-i;
   dice.forEach((d,n)=>{const a=o.r.F[i][n],b=o.r.F[j][n];qa.set(a[3],a[4],a[5],a[6]);qb.set(b[3],b[4],b[5],b[6]);qa.slerp(qb,k);place(d,[0,1,2].map(q=>lerp(a[q],b[q],k)),qa.toArray(),o.fix[n])});
   while(o.e<o.r.E.length&&o.r.E[o.e].t<=o.t){const e=o.r.E[o.e++];e.k?S.clack(e.v):S.bowl(e.v,e.x/2.6);if(!e.k&&e.v>.5)E.bump(e.v*5)}
   if(f>=o.r.F.length-1){play=null;o.done()}}
  if(held){held.t+=dt;const a=Math.min(1,held.t*5);dice.forEach((d,n)=>{const t=clock*(21+n*2.3)+n*1.9;place(d,[(n%2?.58:-.58)+.24*Math.sin(t),-1.55+(n>>1?-.5:.5)+.2*Math.cos(t*1.13),3.0+(n>>1)*.25+.28*Math.sin(t*1.31)],[0,0,0,1]);d.m.quaternion.set(Math.sin(t*.61+n),Math.cos(t*.47),Math.sin(t*.53+2*n),Math.cos(t*.39+n)).normalize();d.m.scale.setScalar(U*a);d.sh.material.opacity*=a});
   if((held.n-=dt)<0){held.n=rand(.035,.085);S.clack(rand(.12,.4))}}}
 // 先把軌跡算好；一張圖只試一次，不會卡住畫面
 async function ready(side){for(let n=0;n<80;n++){const r=toss(side,Math.random,1);if(r.ok)return r;await wait(.016)}return toss(side)}
 const clear=()=>dice.forEach(d=>{d.glow.op=0;tween(.18,k=>d.glow.material.opacity*=1-k);d.m.material.color.setRGB(1,1,1);d.m.material.emissive.setHex(0x4a4640)});
 function roll(r,vals,slow){dice.forEach(d=>d.m.scale.setScalar(U));const fix=vals.map((v,i)=>new T.Quaternion().setFromUnitVectors(nv.set(...NV[v-1]),up.set(...r.up[i])));const end=r.end.slice().sort((a,b)=>a-b),hold=end[2]-.12;
  return new Promise(done=>play={r,fix,t:0,e:0,done,rate:t=>slow&&t>hold?.42:.75})}
 // 算點數時把不算的那對變暗，算分的兩顆發亮
 async function read(v,p){const on=R.pointDice(v);if(!p)return;S.pair();dice.forEach((d,i)=>{const o=on.includes(i);if(!o)tween(.3,k=>{const c=lerp(1,.42,k);d.m.material.color.setRGB(c,c,c);d.m.material.emissive.setRGB(.07*(1-k),.06*(1-k),.05*(1-k))});else tween(.35,k=>{d.glow.material.opacity=.95*k;d.m.material.color.setRGB(1+.25*k,1+.2*k,1+.08*k);d.m.scale.setScalar(U*(1+.1*k+.12*Math.sin(Math.PI*k)))})})}
 const name=p=>p===13?'一色':p+' 點';
 async function run(rev,input){                                      // rev：{b 老闆的骰子, m 玩家每一擲, t 每一次要求的點數}
  const T0=R.dicePoint(rev.b),need=k=>rev.t?.[k]??T0;let bp=T0;mood(0);bossT.redraw('');meT.redraw('');clear();dice.forEach(d=>{d.m.visible=false;d.sh.material.opacity=d.glow.material.opacity=0});msg.visible=ask.visible=false;const pre=ready(1);
  await input.enter();await wait(.15);say('老闆先擲');hop=1;await wait(.55);S.whoosh();await roll(await pre,rev.b);let next=ready(-1);
  await read(rev.b,bp);bossT.redraw(name(bp),1);tween(.4,k=>bossT.scale.setScalar(1+.25*Math.sin(Math.PI*k)),ease.lin);say(`老闆 ${name(bp)}，平手算你贏`);S.slam();await input.tap(1.7);
  let p=0,n=0,again=false;for(let i=0;i<rev.m.length;i++){const v=rev.m[i];p=R.dicePoint(v);clear();dice.forEach(d=>tween(.2,k=>d.m.scale.setScalar(U*Math.max(.001,1-k))));await wait(.2);dice.forEach(d=>{d.m.visible=false;d.sh.material.opacity=0});
   say(again?'沒點，不算次數，再擲':i?`第 ${n+1} 次，${bp} 點以上就贏`:`有 ${R.THROWS} 次，${bp} 點以上就贏`);ask.visible=true;meT.redraw('');const r=await next;if(i<rev.m.length-1)next=ready(-1);
   await input.hold(()=>{held={t:0,n:0};ask.visible=false});while(held&&held.t<.45)await wait(.03);held=null;S.whoosh();
   await roll(r,v,true);again=!p;if(p){n++;await read(v,p);meT.redraw(name(p),1);const last=p>=bp||i===rev.m.length-1;if(!last){S.miss();await wait(.35);const q=need(n);if(q<bp){say(`老闆讓你，${name(q)}就贏`);bossT.redraw(name(q),1);tween(.4,k=>bossT.scale.setScalar(1+.25*Math.sin(Math.PI*k)),ease.lin);S.pair()}else say(`${name(p)}不夠，還有 ${R.THROWS-n} 次`);bp=q;hop=1;await input.tap(1.6)}}else{S.miss();meT.redraw('沒點');say('沒點，再擲一次');await wait(.75)}}
  tween(.4,k=>meT.scale.setScalar(1+.25*Math.sin(Math.PI*k)),ease.lin);const win=p>=bp;await wait(.45);say(win?p===bp?'平手，算你贏！':`${name(p)}，贏老闆！`:`${name(p)}不夠，老闆贏`);mood(win?2:1);return{win,p}}
 return{g,fit,tick,run,dice,boss,pit}}
