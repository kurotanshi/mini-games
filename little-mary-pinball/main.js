import*as T from'./lib/vendor.js';import{planck}from'./lib/vendor.js';
import{makeTable,place,shotV,GATE,B,CELL,EXT,GRAV}from'./physics.js?v=7';import*as R from'./rules.js?v=11';
import{tween,wait,tick,ease,lerp,particles}from'./fx.js';import{S,snd,preload,tracks,unlock,toggle,music,duck,beatAt}from'./audio.js?v=3';import{gyro}from'./gyro.js?v=1';import{makeDuel}from'./duel.js?v=10';
import theme from'./art/theme.js?v=4';import{makeSide}from'./side.js?v=1';
R.reskin(theme.rules);tracks(theme.music);
// 主題可以換字和換色：say 是 [原文, 換成] 的清單，tint 是程式裡寫死的顏色對照
const tx=s=>{s=String(s);for(const[a,b]of theme.say||[])s=s.split(a).join(b);return s},TC=h=>theme.tint?.[h]??h;
{const d=document,e=d.documentElement.style;d.title=theme.title;e.setProperty('--btn',`url(${theme.dir}button.webp?v=${theme.v})`);if(theme.btnInk)e.setProperty('--btn-ink',theme.btnInk);if(theme.say){d.getElementById('say').firstChild.data=tx('夜市準備開張');d.querySelectorAll('#menu p,#menu button').forEach(n=>n.innerHTML=tx(n.innerHTML))}}
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,rand=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],fmt=n=>Math.round(n).toLocaleString('en-US');
const X=x=>x-512,Y=y=>912-y;                              // 檯面圖像素 → 世界座標
const GOLD=[1,.74,.24],HOT=[1,.9,.6],FONT=(theme.body?'"YMDZ Body",':'')+'"Noto Serif TC","Songti TC",serif',DISP='"YMDZ Display",'+FONT,SMALL='"YMDZ Small",'+FONT;
const KEY=theme.key||'';                                // lm_：還在夜市彈珠霸裡當主題時就用這組鍵，不要改，玩家的進度才接得上
let best=0,deep=0,save=null;try{best=+localStorage['ymdz_'+KEY+'best']||0;deep=+localStorage['ymdz_'+KEY+'deep']||0;save=JSON.parse(localStorage['ymdz_'+KEY+'run']||'null')}catch{}
const store=()=>{try{localStorage['ymdz_'+KEY+'best']=best;localStorage['ymdz_'+KEY+'deep']=deep;save?localStorage['ymdz_'+KEY+'run']=JSON.stringify(save):localStorage.removeItem('ymdz_'+KEY+'run')}catch{}};

// 點陣主題（theme.matrix）：貼圖、文字和最後的畫面都交給點陣引擎，其他主題不受影響
const MX=theme.matrix?.({T,lerp});

// ---- 載入 ----
const tex={},say=document.getElementById('say');
const loadTex=async k=>{if(MX){tex[k]=MX.tex(k);return}const b=await(await fetch(theme.dir+k+'.webp?v='+theme.v)).blob();const im=new Image();im.src=URL.createObjectURL(b);await im.decode();const t=new T.Texture(im);t.colorSpace=T.SRGBColorSpace;t.minFilter=k==='sym'?T.LinearFilter:T.LinearMipmapLinearFilter;t.generateMipmaps=k!=='sym';t.anisotropy=2;t.needsUpdate=true;tex[k]=t;};
async function loadAll(){let n=0;const all=theme.images.length+1;const up=()=>say.style.setProperty('--p',++n/all);
 await Promise.all([...theme.images.map(k=>loadTex(k).then(up)),
  theme.small?fetch(`${theme.dir+theme.small}?v=${theme.v}`).then(r=>r.arrayBuffer()).then(b=>new FontFace('YMDZ Small',b,{weight:'100 900'}).load()).then(f=>{document.fonts.add(f);document.documentElement.style.setProperty('--font-small','"YMDZ Small"')}).catch(()=>{}):0,
  theme.body?fetch(`${theme.dir+theme.body}?v=${theme.v}`).then(r=>r.arrayBuffer()).then(b=>new FontFace('YMDZ Body',b,{weight:'100 900'}).load()).then(f=>{document.fonts.add(f);document.documentElement.style.setProperty('--font','"YMDZ Body"')}).catch(()=>{}):0,
  theme.display?fetch(`${theme.dir+theme.display}?v=${theme.v}`).then(r=>r.arrayBuffer()).then(b=>new FontFace('YMDZ Display',b).load()).then(f=>document.fonts.add(f)).catch(()=>{}):0,
  Promise.race([Promise.all([700,900].map(w=>document.fonts.load(w+' 40px "Noto Serif TC"','0123456789,×/+% 　、一三上下不中之也亮以件任份低住何你來保個倍停備傾先免入全兩六再出分到剩功加動口可右合同吸告命四回圖塞多夜夠大奶始子存射就左差已市帶平幾座廟延張彈往後得從感成手技拉按掉接提搏搖搗搭撞擋擲擺攤收放數斜新早旺星是時更最會有格案標機橡檯次歸每水汽沒準滑滿火無燈獎率玩珍珠球瓶用甩留畫當發百的皮盞盡直看破碼磁移種穿第等筋算籠糖糬讓紀紅組結線繼續老聲胞能腸色莊落著葫蓋蘆袋裝變費賞贏走起身輪送這連進過遠選還邊都重釘錄鐵長門開間闆關限雙零霸面音預頭顆題香馬骰體高麻點！，：'))),new Promise(r=>setTimeout(r,3500))]).catch(()=>{}).then(up)]);
 preload()}
await loadAll();

// ---- 舞台 ----
const canvas=document.getElementById('c'),gl=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});gl.toneMapping=T.NoToneMapping;
const scene=new T.Scene(),FOV=26,cam=new T.PerspectiveCamera(FOV,1,100,20000),view={w:1,h:1,k:1,D:1,cy:0};
let dpr=Math.min(devicePixelRatio||1,2);
const fx=particles();
const IM=k=>tex[k].image;
function quad(w,h,uv){const g=new T.PlaneGeometry(w,h);if(uv){const a=g.attributes.uv;for(let i=0;i<4;i++)a.setXY(i,lerp(uv[0],uv[1],a.getX(i)),lerp(uv[2],uv[3],a.getY(i)))}return g}
function plane(map,w,h,o={}){const m=new T.Mesh(quad(w,h,o.uv),new T.MeshBasicMaterial({map,color:o.color??0xffffff,transparent:!o.solid,opacity:o.op??1,depthTest:false,depthWrite:false,blending:o.add?T.AdditiveBlending:T.NormalBlending}));if(MX&&o.add)MX.add(m.material);m.renderOrder=o.ro||0;m.position.set(o.x||0,o.y||0,o.z||0);(o.to||scene).add(m);if(o.to&&o.to.isField)m.layers.set(2);return m}
const cell=(i,n=6)=>[i/n,(i+1)/n,0,1];
function glowTex(){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new T.CanvasTexture(c)}
const GLOW=glowTex();
// 畫字的貼圖，只在內容改變時重畫
function label(w,h,draw,o={}){if(MX)return MX.label(w,h,draw,o,plane);const c=document.createElement('canvas'),q=o.q||1.5;c.width=w*q;c.height=h*q;const x=c.getContext('2d'),t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.minFilter=T.LinearFilter;t.generateMipmaps=false;const m=plane(t,w,h,o);m.redraw=(...a)=>{x.setTransform(q,0,0,q,0,0);x.clearRect(0,0,w,h);x.textAlign='center';x.textBaseline='middle';draw(x,...a);t.needsUpdate=true};return m}
// 描邊的大字用主題的標題字型，其他用內文字型
function txt(x,s,px,py,size,fill,o={}){s=tx(s);fill=TC(fill);if(o.st)o={...o,st:TC(o.st)};if(MX)return MX.txt(x,s,px,py,size,fill,o);const big=o.st&&size>=54,f=z=>x.font=big?`400 ${z}px ${DISP}`:`${o.w||900} ${z}px ${theme.small&&size<62?SMALL:FONT}`;f(size);if(o.max){const m=x.measureText(s).width;if(m>o.max)f(size*o.max/m)}x.textAlign=o.al||'center';if(o.st){x.lineJoin='round';x.lineWidth=o.sw||size*.18;x.strokeStyle=o.st;x.strokeText(s,px,py)}x.fillStyle=fill;x.fillText(s,px,py)}

// 紅色七段數字：right 是最右邊，cy 是中線；h 是字高
const SEG=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgedc','abc','abcdefg','abcdfg'];
function led(x,n,right,cy,h,len=0){const w=h*.54,t=h*.15,st=w+h*.24,d=String(Math.round(n)).padStart(len,' ');x.save();x.lineCap='round';x.lineWidth=t;const L={a:[0,0,1,0],g:[0,.5,1,.5],d:[0,1,1,1],f:[0,0,0,.5],b:[1,0,1,.5],e:[0,.5,0,1],c:[1,.5,1,1]};
 [...d].forEach((q,i)=>{const X0=right-(d.length-i)*st+h*.2;for(const on of[0,1])for(const k in L){if((q!==' '&&SEG[q].includes(k)?1:0)!==on)continue;const[a,b,c,e]=L[k],g=t*.62,hz=b===e;x.strokeStyle=on?'#ff4a2e':'#3b1115';x.beginPath();x.moveTo(X0+a*w+(hz?g:0)-(b-.5)*h*.1,cy+(b-.5)*h+(hz?0:g));x.lineTo(X0+c*w-(hz?g:0)-(e-.5)*h*.1,cy+(e-.5)*h-(hz?0:g));x.stroke()}});x.restore()}

// 星星是百搭：直接把名牌畫在圖案上，格子和轉輪都看得到
if(!MX){const im=IM('sym'),c=document.createElement('canvas'),h=im.height,x=c.getContext('2d');c.width=im.width;c.height=h;x.drawImage(im,0,0);const cx=h*(R.STAR+.5),y=h*.83,w=h*.62,t=h*.27;x.textBaseline='middle';
 x.fillStyle='#a3180e';x.strokeStyle='#ffd98a';x.lineWidth=h*.022;x.beginPath();x.roundRect(cx-w/2,y-t/2,w,t,t*.35);x.fill();x.stroke();txt(x,'百搭',cx,y+h*.008,h*.2,'#fff3d6');tex.sym.image=c;tex.sym.needsUpdate=true}
const world=new T.Group();scene.add(world);              // 檯子整組，可以傾斜與縮放
const field=new T.Group();field.isField=true;world.add(field);   // 會捲動的檯面；sc 是往下捲了多少
let sc=0,camTo=null,camHold=0,topHold=0;
const street=plane(tex.street,1024,1824,{ro:0,z:-500,solid:true});street.layers.set(1);
plane(tex.field,1024,2836,{ro:1,to:field,y:Y(1594),solid:true});
const board=plane(tex.board,1024,178,{ro:1,to:world,y:Y(89),uv:[0,1,1-178/1824,1]});
plane(tex.board,1024,212,{ro:1,to:world,y:Y(1718),uv:[0,1,0,212/1824]});
[[178,1],[1612,-1]].forEach(([y,d])=>{const m=label(1000,44,x=>{const g=x.createLinearGradient(0,d>0?0:44,0,d>0?44:0);g.addColorStop(0,'#1a0402b0');g.addColorStop(1,'#1a040200');x.fillStyle=g;x.fillRect(0,0,1000,44)},{ro:.5,to:world,y:Y(y+d*22)});m.redraw()});
{ // 檯面圖上緣的夜空淡出，和後面的街景接起來
 if(!theme.solidTop){board.material.transparent=true;board.material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <dithering_fragment>','gl_FragColor.a*=smoothstep(1.,.955,vMapUv.y);')}}}
// 金屬反射用的環境圖
{const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);(theme.env||['#fff3d8','#c9a070','#6b5a5c','#3a2c30','#8c2a18','#d8783a']).forEach((c,i)=>g.addColorStop([0,.22,.45,.55,.8,1][i],c));x.fillStyle=g;x.fillRect(0,0,512,256);
 for(let i=0;i<26;i++){x.fillStyle=i%4?'#fff1c8':'#ffb35c';x.beginPath();x.ellipse(i*20+rand(0,8),56+30*Math.sin(i),7,9,0,0,7);x.fill()}
 const t=new T.CanvasTexture(c);t.mapping=T.EquirectangularReflectionMapping;t.colorSpace=T.SRGBColorSpace;const pm=new T.PMREMGenerator(gl);const et=pm.fromEquirectangular(t);scene.environment=et.texture;if(MX)MX.RT=et.isWebGLCubeRenderTarget?Object.getPrototypeOf(et.constructor):et.constructor;pm.dispose();t.dispose()}
const sun=new T.DirectionalLight(0xfff0d0,2.4);sun.position.set(-300,700,900);sun.layers.enableAll();scene.add(sun);
// 影子、釘子、彈珠都用一次繪製
const M4=new T.Matrix4(),V3=(x,y,z)=>new T.Vector3(x,y,z),Q0=new T.Quaternion(),PINS=110,NB=40;
const inst=(g,m,n,ro)=>{const o=new T.InstancedMesh(g,m,n);o.count=0;o.renderOrder=ro;o.frustumCulled=false;o.layers.set(2);field.add(o);return o};
const shMat=()=>new T.MeshBasicMaterial({map:GLOW,color:0,transparent:true,opacity:.62,depthTest:false,depthWrite:false});
const pinSh=inst(new T.PlaneGeometry(60,40),shMat(),PINS,2),ballSh=inst(new T.PlaneGeometry(110,92),shMat(),NB,2);
const lathe=new T.LatheGeometry([[0,0],[5.5,0],[5.5,20],[9.5,22],[11.5,27],[11,32],[7,37],[0,39]].map(p=>new T.Vector2(...p)),14);
const pinMat=new T.MeshStandardMaterial({...(theme.pin||{color:0xffc35a,metalness:1,roughness:.24,envMapIntensity:2.1}),transparent:true,depthTest:false,depthWrite:false});
const pinM=inst(lathe,pinMat,PINS,3);const pinQ=new T.Quaternion().setFromUnitVectors(V3(0,1,0),V3(0,.62,.78).normalize());
const ballM=inst(new T.SphereGeometry(B.r+2,28,18),new T.MeshStandardMaterial({color:0xf4f7ff,metalness:1,roughness:.10,envMapIntensity:2.7,transparent:true,depthTest:false,depthWrite:false}),NB,5);
if(MX){pinM.geometry=new T.SphereGeometry(9,12,8);pinM.material=MX.pin(9);pinSh.visible=ballSh.visible=false;MX.balls.push(ballM);MX.back(field,plane,Y)}
world.add(fx.o);const ff=particles();ff.o.layers.set(2);field.add(ff.o);   // fx 在畫面上，ff 跟著檯面捲動
const col=new T.Color(),pinHot=new Float32Array(PINS);

// ---- 零件 ----
let partM=[];
const partT=i=>i<5?tex.parts:tex.parts2,partUV=i=>cell(i<5?i:i-5),DEF=t=>R.PARTS[t]||R.FOES[t];
const badge=(s,bad)=>{const m=label(112,58,x=>{x.fillStyle=bad?'#120d1c':'#ffc91f';x.strokeStyle=bad?'#e2332b':'#1b1726';x.lineWidth=6;x.beginPath();x.roundRect(4,4,104,50,25);x.fill();x.stroke();txt(x,s,56,31,36,bad?'#fff3d6':'#1b1726',{max:88})},{id:'badge',d:()=>({s}),ro:4.2,to:field,z:14});m.redraw();return m};   // 等級，或干擾物還要撞幾下
function setParts(list,drop=-1){partM.forEach(m=>{field.remove(m);field.remove(m.sh);if(m.bd)field.remove(m.bd)});partM=list.map((p,i)=>{const w=p.r*2.52,sh=plane(GLOW,w*1.4,w*1.2,{ro:2,color:0,op:.65,to:field,x:X(p.x)+8,y:Y(p.y)-14}),m=plane(partT(DEF(p.t).i),w,w,{uv:partUV(DEF(p.t).i),ro:4,to:field,x:X(p.x),y:Y(p.y),z:12});m.sh=sh;m.hit=0;if(p.hp||p.lv>1&&!p.off){m.bd=badge(p.hp?'剩 '+p.hp:p.lv+' 級',p.hp);m.bd.position.set(X(p.x)+44,Y(p.y)-50,14)}if(i===drop||p.off||p.dead){m.visible=sh.visible=false;if(m.bd)m.bd.visible=false}return m})}
const foeHit=i=>{const m=partM[i],p=parts[i];if(m.bd)field.remove(m.bd);m.bd=null;if(p.dead){const s=m.scale.x;m.sh.visible=false;tween(.35,k=>{m.scale.setScalar(s*(1+.6*k));m.material.opacity=1-k}).then(()=>m.visible=false)}else{m.bd=badge('剩 '+p.hp,1);m.bd.position.set(X(p.x)+44,Y(p.y)-50,14)}};
let table=null,parts=[];
function newTable(drop=-1){{const P=R.points(G.stall),fo=R.foes(G.stall);parts=place([...G.parts,...fo],P,G.seed);parts.forEach(p=>{if(!R.FOES[p.t])return;p.hp=G.foes?.[p.t]??R.FOE_HP;p.dead=p.hp<=0});table=makeTable(planck,parts,P.indexOf(Math.max(...P)),R.combos(G.parts))}setParts(parts,drop);
 table.pins.forEach((p,i)=>{pinSh.setMatrixAt(i,M4.makeTranslation(X(p[0])+6,Y(p[1])-9,1));pinM.setMatrixAt(i,M4.compose(V3(X(p[0]),Y(p[1])-9,2),pinQ,V3(1.6,1.45,1.6)));pinM.setColorAt(i,col.setRGB(1,1,1));pinHot[i]=0});
 pinSh.count=pinM.count=table.pins.length;pinSh.instanceMatrix.needsUpdate=pinM.instanceMatrix.needsUpdate=pinM.instanceColor.needsUpdate=true}

// ---- 中央入賞口和保留燈籠 ----
plane(GLOW,360,330,{ro:2,color:0,op:.6,to:field,x:X(GATE.x)+8,y:Y(GATE.y)-16});
const gateGlow=plane(GLOW,370,370,{ro:5.4,add:true,color:0xffa030,op:0,to:field,x:X(GATE.x),y:Y(GATE.y)});
const gateM=plane(tex.gate,222,222*IM('gate').height/IM('gate').width,{ro:5.6,to:field,x:X(GATE.x),y:Y(GATE.y)-4,z:24});gateM.hit=0;   // 蓋在彈珠上面，彈珠從門裡穿過去
const holdX=i=>50+i*42,holdM=[0,1,2,3].map(i=>{const m=[0,1].map(k=>plane(tex.holds,60,60,{uv:cell(k,2),ro:4,to:world,x:X(holdX(i)),y:Y(139),z:3}));const g=plane(GLOW,130,130,{ro:3.9,add:true,color:0xff5a20,op:0,to:world,x:X(holdX(i)),y:Y(140)});return{m,g}});
function drawHolds(){holdM.forEach((h,i)=>{const v=G.holds[i],on=v!=null;h.m[0].visible=v!==1;h.m[1].visible=v===1;h.m[0].material.color.setScalar(on?1:.2);h.m[0].material.opacity=on?1:.55;h.red=v===1})}
// 從檯面上飛進代幣格：存錢筒、打掉干擾物
async function coinFrom(x,y,red,a,b){popAt(x,y+(G.holds.length>=R.HOLDS?90:120),a,G.holds.length>=R.HOLDS?'代幣已滿，+50 分':b);S.pair();if(G.holds.length>=R.HOLDS){addBase(50);return}
 const i=G.holds.push(red?1:0)-1,y0=y+sc;pend++;const m=plane(tex.holds,150,150,{uv:cell(red?1:0,2),ro:14,to:world,z:60});await tween(.7,k=>{m.position.set(lerp(x,X(holdX(i)),k)-Math.sin(Math.PI*k)*120,lerp(y0,Y(139),k),60);m.scale.setScalar(lerp(1.2,.44,k))},ease.io);world.remove(m);pend--;drawHolds();S.lamp(4+i);ring(X(holdX(i)),Y(139),120,.4)}
async function addHold(b,more){if(more&&G.holds.length>=R.HOLDS)return;gateM.hit=1;ring(X(GATE.x),Y(GATE.y),330,.5,1);ff.burst(X(GATE.x),Y(GATE.y),34,1000,[GOLD,HOT],{k:1,s:44});S.pair();shake=Math.max(shake,10);
 if(G.holds.length>=R.HOLDS){base+=50;plate.redraw(base,1);popAt(X(GATE.x),Y(GATE.y)+170,'入賞！','保留已滿，+50 分');return}
 const red=Math.random()<R.RED?1:0,i=G.holds.push(red)-1,y0=Y(GATE.y)+sc;popAt(X(GATE.x),Y(GATE.y)+170,red?'紅燈籠！':'入賞！',red?'大獎預告':'多一次免費開獎');if(red){S.riser(.6);blast(.3,.5,0xff5020)}
 pend++;const m=plane(tex.holds,150,150,{uv:cell(red,2),ro:14,to:world,z:60});await tween(.7,k=>{m.position.set(lerp(X(GATE.x),X(holdX(i)),k)-Math.sin(Math.PI*k)*120,lerp(y0,Y(139),k),60);m.scale.setScalar(lerp(1.2,.44,k));if(Math.random()<.5)fx.add(m.position.x,m.position.y,30,0,0,.35,70,red?[1,.35,.1]:GOLD,.6)},ease.io);world.remove(m);pend--;drawHolds();S.lamp(4+i);ring(X(holdX(i)),Y(139),120,.4)}
const streakL=label(180,70,(x,n)=>{if(n)txt(x,'連莊 '+n,90,36,40,theme.gold,{st:"#8c120a",sw:11,max:140})},{ro:4,to:world,x:X(293),y:Y(140),z:3});
const drawStreak=()=>{streakL.redraw(G.streak);streakL.visible=G.streak>0};

// ---- 底下的圖案格 ----
const tiles=[];let offset=0;const vis=k=>R.STRIP[(offset+k)%R.STRIP.length];
const cellGlow=CELL.map(x=>plane(GLOW,230,330,{ro:2,add:true,color:0xff8420,op:0,to:field,x:X(x),y:Y(1478+EXT)}));
const beams=CELL.map(x=>plane(GLOW,150,1500,{ro:4,add:true,color:0xff9a2a,op:0,to:field,x:X(x),y:Y(1300+EXT)}));
const strings=[-1,1].flatMap(d=>[...Array(9)].map((_,i)=>{const m=plane(GLOW,150,150,{ro:7,add:true,color:[0xffb347,0xff6a4a,0x4fe0cf][i%3],op:0,to:world,x:d*(488-(i%2)*14),y:Y(250+i*140)});m.i=i+(d>0?1:0);return m}));
const TY=Y(1462+EXT);
let pts=[0,0,0,0,0,0],cellN=[0,0,0,0,0,0];               // 每格分數、這一輪進了幾顆
const ptsL=CELL.map(x=>label(130,58,(c,n,m,top)=>{c.fillStyle=top?'#ffc94d':TC('#5a1410');c.beginPath();c.roundRect(9,5,112,48,24);c.fill();c.lineWidth=4;c.strokeStyle=top?'#a3180e':TC('#d9a040');c.stroke();if(!n){c.fillStyle='#120d1c';c.fill();c.strokeStyle='#e2332b';c.stroke()}txt(c,n?String(n*m):'封住',65,31,n?38:34,!n?'#fff3d6':top?'#8c120a':m>1?'#ffc94d':theme.cream,{max:92})},{id:'pts',ro:4,to:field,x:X(x),y:Y(1558+EXT),z:5}));
function drawPts(k){stripD=true;const top=Math.max(...pts);(k==null?[0,1,2,3,4,5]:[k]).forEach(i=>{ptsL[i].redraw(pts[i],R.cellMul(G.stall,cellN[i]+1),pts[i]===top);if(cellN[i])tween(.4,q=>ptsL[i].scale.setScalar(1+.45*Math.sin(Math.PI*q)),ease.lin)})}
// 珍奶攤：分數每落一顆往右移一格，磁鐵也跟著換目標
const aim=()=>{if(table){table.gold=pts.indexOf(Math.max(...pts));table.low=pts.indexOf(Math.min(...pts))}};
let seal=-1;                                             // 魔王機台：這一輪封住的格子
function movePts(){if(R.stall(G.stall).r!=='shift')return;pts.unshift(pts.pop());aim();drawPts();ptsL.forEach((m,i)=>{const x=X(CELL[i]);tween(.3,k=>m.position.x=x-120*(1-k))})}
function resetPts(on){if(on&&R.stall(G.stall).r==='boss'){let k;do k=Math.random()*6|0;while(k===seal);seal=k}else seal=-1;pts=R.points(G.stall,seal);cellN=[0,0,0,0,0,0];aim();drawPts()}
function mkTile(k,s){const m=plane(tex.sym,136,136,{uv:cell(s),ro:3,to:field,x:X(CELL[k]),y:TY,z:3});m.s=s;return m}
// 看不到落袋格時，底部用一條小預覽顯示圖案和分數
const strip=label(904,112,x=>{x.fillStyle=TC('#2a0705e8');x.strokeStyle=TC('#d9a040');x.lineWidth=4;x.beginPath();x.roundRect(4,4,896,104,22);x.fill();x.stroke();const im=IM('sym'),h=im.height,top=Math.max(...pts);CELL.forEach((c,k)=>{const cx=(c-26)*904/910;if(tiles[k])x.drawImage(im,tiles[k].s*h,0,h,h,cx-68,20,72,72);txt(x,pts[k]?String(pts[k]*R.cellMul(G.stall,cellN[k]+1)):'封',cx+36,58,36,pts[k]===top?theme.gold:theme.cream,{max:62});if(k){x.fillStyle=TC('#d9a04066');x.fillRect((CELL[k-1]+c)/2*904/910-27,22,2,68)}})},{id:'strip',d:()=>({cx:CELL.map(c=>(c-26)*904/910),s:tiles.map(t=>t?.s),v:CELL.map((c,k)=>pts[k]*R.cellMul(G.stall,cellN[k]+1))}),ro:4.5,to:world,x:X(481),y:Y(1545),z:20});let stripD=true;
function resetTiles(){stripD=true;tiles.splice(0).forEach(m=>field.remove(m));for(let k=0;k<6;k++)tiles.push(mkTile(k,vis(k)))}
function shift(){stripD=true;offset=(offset+1)%R.STRIP.length;const a=tiles.shift();tween(.24,k=>{a.scale.setScalar(1-k);a.position.x=X(CELL[0])-60*k},ease.in).then(()=>field.remove(a));
 tiles.forEach((m,i)=>{const x0=m.position.x,x1=X(CELL[i]);tween(.42,k=>{m.position.x=lerp(x0,x1,k);m.position.y=TY+Math.sin(Math.PI*k)*34},ease.io)});
 const n=mkTile(5,vis(5));tiles.push(n);n.scale.setScalar(0);tween(.4,k=>n.scale.setScalar(k),ease.back)}

// ---- 轉輪：圓筒投影和動態模糊都在著色器裡，大小兩組共用 ----
function reelMesh(w,h,ang,step,ro,to,x,y){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,
 uniforms:{sym:{value:tex.sym},f:{value:new Float32Array(12)},o:{value:0},b:{value:0},A:{value:ang},s:{value:step},r:{value:w/(h/2/Math.sin(ang)*step)},p:{value:new T.Vector3(...theme.paper.map(v=>v**2.2))},hot:{value:0},dim:{value:1}},
 vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D sym;uniform float f[12];uniform float o,b,A,s,r,hot,dim;uniform vec3 p;varying vec2 v;
 vec3 one(float q){float i=floor(q);float y=fract(q);int n=int(mod(i,12.));vec2 u=vec2(v.x*.5*r,y-.5)/1.02+.5;vec3 c=p*(.97+.03*step(.02,y));c=mix(vec3(.34,.022,.008),c,smoothstep(.0,.018,min(y,1.-y)));
  if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){vec4 t=texture2D(sym,vec2((f[n]+u.x*.985+.0075)/6.,u.y));c=mix(c,t.rgb,t.a);}return c;}
 void main(){float a=asin(clamp(v.y*sin(A),-1.,1.));float q=o+.5-a/s;q=-q;vec3 c=vec3(0.);if(b<.02)c=one(q);else{float z=fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.2)))*43758.5);for(int i=0;i<12;i++)c+=one(q+((float(i)+z)/12.-.5)*b);c/=12.;}
  float l=cos(a);c*=mix(.16,1.08,pow(l,1.25));c+=hot*vec3(.30,.15,.02)*(.6+.4*l);gl_FragColor=vec4(c*dim,1.);
  #include <colorspace_fragment>
 }`}));m.renderOrder=ro;m.position.set(x,y,0);to.add(m);const u=m.material.uniforms;
 return{m,u,o:0,v:0,set(a){u.f.value.set(a)}}}
// 小窗
const mini=new T.Group();mini.position.set(X(497),Y(140),4);world.add(mini);
const minis=[417,497,576].map(x=>reelMesh(74,58,1.0,1.5,3,mini,x-497,0));
// 大的
const unit=new T.Group();world.add(unit);unit.visible=false;
const RW=[[173,418],[455,696],[734,978]];
const unitGlow=plane(GLOW,1700,1300,{ro:9,add:true,color:0xff9a30,op:0,to:unit});
const bigs=RW.map(([a,b])=>reelMesh(b-a,384,1.17,1.14,10,unit,(a+b)/2-576,384-372));
const winGlow=RW.map(([a,b])=>plane(GLOW,430,600,{ro:13,add:true,color:0xffb030,op:0,to:unit,x:(a+b)/2-576,y:12}));
const frame=plane(tex.reel,1152,768,{ro:12,to:unit});
const allReels=[...minis,...bigs];
let order=[...Array(12).keys()].map(i=>i*5%12);
function setFaces(f){const a=order.map(i=>f[i]);allReels.forEach(r=>r.set(a));minis.forEach((r,i)=>r.u.f.value.set(a))}
const odds=l=>R.odds(R.faces(l));

// ---- 燈泡、標示、分數牌、拉桿 ----
const lampX=i=>672+i*56;
const lamps=[...Array(R.LAMPS)].map((_,i)=>{const o={k:0,g:plane(GLOW,MX?76:150,MX?76:150,{ro:4,add:true,color:0xffa53a,op:0,to:world,x:X(lampX(i)),y:Y(140)}),c:label(48,48,(x)=>{const g=x.createRadialGradient(21,19,2,24,24,19);g.addColorStop(0,'#fffdf0');g.addColorStop(.45,'#ffd873');g.addColorStop(1,'#c26a14');x.fillStyle='#4a1a0c';x.beginPath();x.arc(24,25,20,0,7);x.fill();x.fillStyle=g;x.beginPath();x.arc(24,24,17,0,7);x.fill()},{id:'lamp',ro:4,to:world,x:X(lampX(i)),y:Y(140),z:3})};o.c.redraw();return o});
const drawLamps=()=>lamps.forEach(l=>{l.g.material.opacity=l.k*.85;const v=.24+.76*Math.min(1,l.k);l.c.material.color.setRGB(v*1.1,v,v*(.75+.25*l.k))});
const oddsL=label(330,70,(x,p)=>{txt(x,'三連線機率',100,36,29,theme.cream,{w:700,st:TC('#3a0b08'),sw:6,max:180});txt(x,Math.round(p*100)+'%',258,35,44,theme.gold,{st:TC('#3a0b08'),sw:7})},{ro:4,to:world,x:X(190),y:Y(140)});
oddsL.visible=false;                                     // 三連線機率不顯示給玩家；要看時改成 true
const hud=label(1024,104,(x,s)=>{const im=IM(tex.hud?'hud':'button'),W=im.width,H=im.height,c=110;x.drawImage(im,0,0,c,H,6,2,62,100);x.drawImage(im,c,0,W-2*c,H,68,2,888,100);x.drawImage(im,W-c,0,c,H,956,2,62,100);
 x.fillStyle=theme.cream;x.fillRect(62,33,10,38);x.fillRect(80,33,10,38);
 txt(x,R.stall(G.stall).n,206,52,36,theme.cream,{max:190});
 const k=Math.min(1,s/goal());x.fillStyle=TC('#2b0806');x.beginPath();x.roundRect(318,64,440,15,8);x.fill();x.fillStyle=theme.gold;x.beginPath();x.roundRect(320,66,Math.max(11,436*k),11,6);x.fill();
 if(theme.led){x.fillStyle='#14060a';x.beginPath();x.roundRect(336,14,194,46,8);x.fill();led(x,s,522,37,30,6)}else txt(x,fmt(s),528,40,40,theme.gold,{al:'right'});txt(x,' / '+fmt(goal()),528,41,31,theme.cream,{al:'left',w:700});
 txt(x,`剩 ${G.left} 輪`,872,52,36,theme.cream)},{id:'hud',d:()=>({n:R.stall(G.stall).n,left:G.left,goal:goal()}),ro:7,to:world,y:Y(48),z:6,q:1.6});
const plate=label(300,110,(x,a,m,hot)=>{if(theme.led){led(x,a,m==null||m===1?256:184,56,64,4);if(m!=null&&m!==1)txt(x,'×'+m,242,56,58,theme.gold,{max:92})}else if(m==null)txt(x,fmt(a),150,56,66,theme.ink);else{txt(x,fmt(a),104,56,64,theme.ink,{max:140});txt(x,'×',190,56,42,theme.ink);txt(x,m,246,56,64,hot?'#c8170d':theme.ink,{max:80})}},{id:'plate',ro:4,to:world,x:X(534),y:Y(1713),z:2});
const spare=[0,1,2,3].map(i=>{const o=new T.Mesh(ballM.geometry,ballM.material);o.renderOrder=4;o.scale.setScalar(.72);o.position.set(X(82+i*60),Y(1716),18);world.add(o);MX?.balls.push(o);return o});
const KX=880,KY=1712;                                     // 發射拉桿：銅座、彈簧、紅球
const knobSh=plane(GLOW,460,600,{ro:3,color:0,op:.6,to:world,x:X(KX),y:Y(1835)});
{const m=label(292,372,x=>{x.beginPath();x.roundRect(1,1,290,370,145);x.clip();const b=IM('board'),x0=839,y0=1639;x.drawImage(b,x0,y0,156,78,0,0,292,146);x.drawImage(b,x0,1715,156,3,0,145,292,82);x.drawImage(b,x0,1717,156,78,0,226,292,146)},{id:'knobBase',ro:4,to:world,x:X(KX),y:Y(1811),z:4});m.redraw()}
const knob=new T.Group();world.add(knob);
const ballPic=(d,ro,to,q)=>{const m=label(d,d,x=>{x.beginPath();x.arc(d/2,d/2,d/2-1,0,7);x.clip();x.drawImage(IM('parts'),1280+60.5,2,134,134,0,0,d,d)},{id:'knob',ro,to,q});m.redraw();return m};
ballPic(220,7,knob,2);
// 開獎大按鈕：銅圈不動，紅色按面會壓下去
const spinB=new T.Group();spinB.position.set(0,Y(1240),110);world.add(spinB);spinB.visible=false;
plane(GLOW,820,820,{ro:13.8,color:0,op:.6,to:spinB,y:-14});
const spinGlow=plane(GLOW,900,900,{ro:13.9,add:true,color:0xff8a2a,op:0,to:spinB});
const spinPic=(cap,ro)=>{const m=label(480,480,(x,n=0)=>{const c=240,R=cap?186:239;x.beginPath();x.arc(c,c,R,0,6.2832);if(!cap){x.moveTo(c+186,c);x.arc(c,c,186,0,6.2832,true)}x.save();x.clip();x.drawImage(IM('spin'),0,0,480,480);x.restore();
 if(cap){txt(x,'停',c,c-14,176,theme.cream,{st:TC('#6a0f08'),sw:24});for(let i=0;i<3&&n>=0;i++){x.beginPath();x.arc(c+(i-1)*48,c+112,15,0,7);x.fillStyle=i<n?'#ffd35c':TC('#4a0d08');x.fill();x.lineWidth=5;x.strokeStyle=TC('#6a0f08');x.stroke()}}else{x.globalCompositeOperation='destination-over';x.fillStyle='#1c0603';x.beginPath();x.arc(c,c,190,0,7);x.fill();x.globalCompositeOperation='source-over'}},{id:cap?'cap':'ring',ro,to:spinB,q:1.6});m.redraw();return m};
spinPic(false,14);const spinCap=spinPic(true,14.1);let press=0;                    // press：0 彈起、1 壓到底
function drawSpin(){const wait=tapCb?.5+.5*Math.sin(clock*6):0;spinCap.scale.setScalar(1-.085*press+.012*wait);spinCap.position.y=-9*press;const v=1-.3*press+.10*wait;spinCap.material.color.setRGB(v,v,v);spinGlow.material.opacity=.25+.45*wait}
const spinIn=(z=1,y=1240)=>{press=0;spinB.visible=true;spinB.z0=z;spinB.position.y=Y(y);return tween(.42,k=>spinB.scale.setScalar(Math.max(.001,k*z)),ease.back)};
const spinOut=()=>tween(.26,k=>spinB.scale.setScalar(Math.max(.001,(1-k)*(spinB.z0||1))),ease.in).then(()=>spinB.visible=false);
const spring=label(60,220,x=>{for(let i=0;i<12;i++){const g=x.createLinearGradient(8,0,52,0);g.addColorStop(0,'#3d2a20');g.addColorStop(.4,'#fff0d0');g.addColorStop(1,'#4a3020');x.strokeStyle=g;x.lineWidth=9;x.beginPath();x.moveTo(8,i*18+6);x.lineTo(52,i*18+16);x.stroke()}},{id:'spring',ro:6,to:world,x:X(917)});spring.redraw();
const laneBall=new T.Mesh(ballM.geometry,ballM.material);laneBall.renderOrder=6;laneBall.scale.setScalar(.8);world.add(laneBall);laneBall.visible=false;MX?.balls.push(laneBall);
const arrow=label(120,170,x=>{x.fillStyle=theme.gold;x.strokeStyle=TC('#5a1410');x.lineWidth=9;x.lineJoin='round';x.beginPath();x.moveTo(42,10);x.lineTo(78,10);x.lineTo(78,92);x.lineTo(108,92);x.lineTo(60,152);x.lineTo(12,92);x.lineTo(42,92);x.closePath();x.stroke();x.fill()},{id:'arrow',ro:14,to:world,x:X(917),y:Y(1560),op:0});arrow.redraw();
const tip=label(760,120,(x,s)=>{x.drawImage(IM('plate'),70,4,620,112);txt(x,s,380,60,theme.small?42:38,theme.ink,{max:theme.small?520:400})},{id:'tip',mw:1010,mh:96,ro:14,to:world,op:0});
const plusL=[...Array(4)].map(()=>label(110,56,(x,v)=>txt(x,'+'+v,55,29,40,theme.gold,{st:TC('#5a1410'),sw:10}),{ro:6.5,to:field}));
const aimDots=[...Array(9)].map(()=>plane(GLOW,34,34,{ro:6,add:true,color:0xffe0a0,op:0,to:field}));

// ---- 遮罩：聚光、停電、閃光 ----
const over=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{a:{value:0},c:{value:new T.Color(.02,.03,.07)},h:{value:new T.Vector2()},r:{value:0}},
 vertexShader:'varying vec3 w;void main(){w=position*1.;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
 fragmentShader:'varying vec3 w;uniform float a,r;uniform vec2 h;uniform vec3 c;void main(){float d=length(w.xy-h);float k=r>0.?smoothstep(r*.45,r,d):1.;gl_FragColor=vec4(c'+(MX?'*0.':'')+',a*k);}'}));over.renderOrder=8;over.position.z=30;scene.add(over);
const flash=plane(null,1,1,{ro:20,add:true,op:0,z:300,color:0xffe2a8});
const blast=(a,d=.5,c=0xffe2a8)=>{flash.material.color.set(c);tween(d,k=>flash.material.opacity=(calm?a*.35:a)*(1-k),ease.out)};
const rings=[...Array(5)].map(()=>{const m=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,uniforms:{k:{value:1},c:{value:new T.Color(1,.75,.35)}},vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float k;uniform vec3 c;void main(){float d=length(v);float w=mix(.3,.06,k);float a=smoothstep(w,0.,abs(d-k*.92))*(1.-k);gl_FragColor=vec4(c*a*1.6,a);}'}));m.renderOrder=14;m.visible=false;world.add(m);return m});let ri=0;
function ring(x,y,r,d=.6,fd=0){const m=rings[ri++%rings.length];(fd?field:world).add(m);m.layers.set(fd?2:0);m.visible=true;m.position.set(x,y,20);m.scale.setScalar(r);tween(d,k=>m.material.uniforms.k.value=k,ease.out).then(()=>m.visible=false)}
const words={};for(const k of['w-triple','w-fever','w-reach','w-clear','w-over','w-streak','w-endless','w-combo']){const i=IM(k),big=['w-triple','w-fever','w-endless','w-combo'].includes(k),w=big?(k==='w-combo'?800:900):620;words[k]=plane(tex[k],w,w*i.height/i.width,{ro:15,op:0,z:120});words[k].visible=false}
let shake=0;
async function slam(k,y,hold=.8,o={}){const m=words[k];m.visible=true;m.position.set(o.x||0,y,120);S.slam();await tween(.2,q=>{m.scale.setScalar(lerp(o.from||2.6,1,q));m.material.opacity=Math.min(1,q*1.6)},ease.in);shake=o.shake??22;ring(0,y,700,.55);fx.burst(0,y,26,900,[GOLD,HOT],{k:1,s:46,g:0,d:2.4});tween(.35,q=>m.scale.setScalar(1+Math.sin(q*9)*.06*(1-q)),ease.lin);
 await wait(hold);if(o.keep)return;tween(.28,q=>{m.material.opacity=1-q;m.scale.setScalar(1+q*.35);m.position.y=y+q*90},ease.in).then(()=>m.visible=false)}

// ---- 布簾 ----
const curT={value:0},curtains=[-1,1].map(d=>{const g=new T.PlaneGeometry(1,1,40,10),a=g.attributes.uv;for(let i=0;i<a.count;i++)a.setX(i,(d<0?0:.5)+a.getX(i)*.5);
 const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{map:{value:tex.curtain},k:{value:0},t:curT,d:{value:d},v:{value:0}},
  vertexShader:`uniform float k,t,d,v;varying vec2 u;varying float s;void main(){u=uv;vec3 p=position;float e=(p.x*d+.5);float g=e*mix(.16,1.,k);float lag=(.5-p.y)*v*.10;float n=mix(26.,15.,k);float f=sin(e*n+t*1.7+p.y*2.);s=f*mix(.9,.35,k);
   p.x=d*(.5-(1.-g)*1.)+d*lag;p.x=d*(-.5)+d*0.+d*( (1.-mix(.16,1.,k)*(1.-e)) )+d*lag*(1.-e);p.y+=.012*sin(e*9.+t*2.3)*(.5-p.y);p.z+=f*.02;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:'uniform sampler2D map;varying vec2 u;varying float s;void main(){vec4 c=texture2D(map,u);c.rgb*=.80+.34*s;gl_FragColor=vec4(c.rgb,1.);\n#include <colorspace_fragment>\n}'}));m.renderOrder=16;m.visible=false;m.frustumCulled=false;scene.add(m);return m});
async function curtain(on,d=.85){curtains.forEach(m=>m.visible=true);S.cloth();await tween(d,k=>{const e=on?k:1-k;curtains.forEach(m=>{m.material.uniforms.k.value=e;m.material.uniforms.v.value=Math.sin(Math.PI*k)*(on?1:-1)})},ease.io);if(!on)curtains.forEach(m=>m.visible=false)}

// ---- 招牌與選單 ----
const signG=new T.Group();signG.position.z=150;scene.add(signG);signG.visible=false;
{const i=IM('sign');const w=MX?i.width*MX.p:900;plane(tex.sign,w,w*i.height/i.width,{ro:18,to:signG})}
const signT=label(700,330,(x,a,b,c)=>{txt(x,a,350,b==null?148:66,b==null?88:60,theme.cream,{st:TC('#3a0b08'),max:540});if(b!=null)txt(x,b,350,168,120,theme.gold,{st:TC('#3a0b08'),sw:18,max:600});if(c)txt(x,c,350,b==null?232:262,33,theme.cream,{w:700,max:560})},{id:'sign',mw:970,ro:19,to:signG,y:MX?0:-55});
async function signIn(y){signG.visible=true;await tween(.75,k=>{signG.position.y=lerp(1500,y,k)},ease.bounce);tween(1.4,k=>signG.rotation.z=MX?0:(1-k)*.05*Math.sin(k*13),ease.lin)}
const signOut=()=>tween(.4,k=>signG.position.y=signG.position.y+k*170,ease.in).then(()=>signG.visible=false);
const buttons=[];                                        // 可以點的東西：{x,y,w,h,fn}
function button(s,y,fn,w=520){const h=w*.24,m=label(w,h,x=>{x.drawImage(IM('button'),0,0,w,h);txt(x,s,w/2,h*(theme.btnInk?.46:.5),h*.42,theme.btnInk||theme.cream,{max:w*.72})},{id:'btn',d:()=>({s:tx(s)}),ro:24,z:150,y,q:1.6});m.redraw();m.scale.setScalar(0);tween(.4,k=>m.scale.setScalar(k),ease.back);
 const o={m,x:0,y,w,h,fn,kill(){const i=buttons.indexOf(o);if(i>=0)buttons.splice(i,1);tween(.2,k=>m.scale.setScalar(1-k),ease.in).then(()=>scene.remove(m))}};buttons.push(o);return o}
const choose=list=>new Promise(r=>{const bs=list.map(([s,y,w],i)=>button(s,y,()=>{S.tap();bs.forEach(b=>b.kill());r(i)},w))});

// ---- 遊戲狀態 ----
const G={stall:0,left:4,streak:0,chain:0,holds:[],balls:R.BALLS,score:0,total:0,lamps:0,parts:[],foes:{},phase:'title'};
const newSeed=()=>Math.random()*1e9|0;                   // 零件位置的亂數種子，每一攤換一次
const balls=()=>G.balls+(G.bonus||0)+(R.stall(G.stall).r==='ball'?1:0);                   // 這一輪幾顆彈珠
const goal=()=>R.stall(G.stall).goal;
let base=0,mult=1,loads=[],timeScale=1,camPush=0,camY=0,pull=0,pulling=null,shots=0,leverCb=null,tapCb=null,moving=0,fever=null,paused=false;
const keep=()=>{save={stall:G.stall,left:G.left,score:G.score,total:G.total,lamps:G.lamps,parts:G.parts,rev:G.rev,balls:G.balls,bonus:G.bonus,seed:G.seed,foes:{...G.foes},streak:G.streak,chain:G.chain,holds:G.holds.slice(),offset};store()};
function addBase(n){base+=n;plate.redraw(base,mult);plate.pop=1}
function spares(n){const q=balls()>3;spare.forEach((o,i)=>{o.visible=i<n;o.scale.setScalar(q?.6:.72);o.position.x=X(q?72+i*48:82+i*60)})}

const comboPop=(k,x,y)=>{popAt(x,y,R.COMBOS[k].n+'！');ff.burst(x,y,20,800,[GOLD,HOT],{k:1,s:38});S.lamp(6)};
const FXT={split:['分身！','變兩顆'],hold:['吸住！','甩進高分格'],bounce:['彈開！','再落一次'],spring:['彈起！','落袋多 40 分'],minus:['爆炸！','落袋扣 30 分'],suck:['黑洞！','送進最低分格']};
function onHit(e){const b=e.ball;
 if(e.k==='pin'){pinHot[e.i]=1;const[x,y]=table.pins[e.i];ff.add(X(x),Y(y)+12,20,0,0,.28,110,GOLD,.8);if(fever){if(Math.random()<.5)ff.burst(X(x),Y(y)+12,2,420,GOLD,{s:22,k:1,l:.35})}else b.hits++;S.pin(fever?6+(fever.n++>>2)%11:b.hits,Math.min(1,.4+e.v/9))}
 else if(e.k==='combo')comboPop(e.c,X(b.x),Y(b.y)+150);
 else if(e.k==='gate'){if(fever){gateM.hit=.6;feverAdd(50,b)}else{addHold(b);if(R.stall(G.stall).r==='temple')wait(.35).then(()=>addHold(b,1))}}
 else if(e.k==='throw'){S.launch(1);partM.forEach((m,i)=>{if(parts[i].t===(e.bad?'hole':'magnet')&&(e.bad||parts[i].used))m.hit=1});ff.burst(X(b.x),Y(b.y),20,900,[GOLD,HOT],{k:1,s:40})}
 else if(e.k==='part'){const m=partM[e.i],p=parts[e.i];m.hit=1;ring(X(p.x),Y(p.y),e.fx?230:150,.45,1);ff.burst(X(p.x),Y(p.y),e.fx?22:8,e.fx?900:520,[GOLD,HOT],{k:1,s:38,l:.5});S.part();if(!fever||fever.n%3===0)shake=Math.max(shake,e.fx?9:5);
  if(R.FOES[e.t]&&e.fx)foeHit(e.i);if(e.fx==='broke'){(G.foes||(G.foes={}))[e.t]=0;S.boom();ff.burst(X(p.x),Y(p.y),40,1300,[GOLD,HOT],{k:1,s:50});coinFrom(X(p.x),Y(p.y),0,'打掉了！','得一枚代幣')}else if(e.fx==='coin')coinFrom(X(p.x),Y(p.y),R.combos(G.parts).includes('rich')&&Math.random()<.5,'存錢筒！','得一枚代幣');
  else if(R.FOES[e.t]&&e.fx){(G.foes||(G.foes={}))[e.t]=p.hp;S.miss();popAt(X(p.x),Y(p.y)+60,...FXT[e.fx])}
  else if(e.fx&&!fever){S.lamp(e.fx==='plus'?b.cap/20:3);const t=e.fx==='plus'?['+'+20*(p.lv||1),'落袋多 '+b.plus+' 分']:e.fx==='bar'?['BAR！',`多塞 ${b.bar} 個`]:e.fx==='split'&&p.lv>1?['分身！','變三顆']:e.fx==='bounce'&&p.lv>1?['彈開！','飛進高分格']:e.fx==='lit'?[b.lit>1?'火更旺！':'點火！',`塞 ${b.lit+1} 份`]:FXT[e.fx];popAt(X(p.x),Y(p.y)+(p.cell!=null?150:60),t[0],t[1]);if(e.combo)comboPop(e.combo,X(p.x),Y(p.y)+(p.cell!=null?330:240))}}
 else if(e.k==='land'){b.dead=1;camHold=.42;const k=e.cell;cellGlow[k].hot=1;
  if(fever){const h=fever.hot.includes(k),v=pts[k]*(h?2:1);feverAdd(v,b);if(h){popup(k,'+'+v);ff.burst(X(b.x),Y(1420+EXT),7,700,[GOLD,HOT],{k:1,s:36,up:500,l:.5})}if(fever.n%2)S.pin(8+k)}
  else{const s=tiles[k].s,c=R.cellMul(G.stall,++cellN[k]),v=Math.max(0,pts[k]*c+b.plus),top=pts[k]===Math.max(...pts);addBase(v);S.land();popup(k,'+'+v,!pts[k]?'這格封住了':c>1?c+' 倍':b.plus?`加分 ${b.plus>0?'+':''}${b.plus}`:'');drawPts(k);
   if(top||c>1){S.pair();shake=Math.max(shake,top?20:12);ring(X(CELL[k]),Y(1470+EXT),top?420:280,.6,1);ff.burst(X(CELL[k]),Y(1430+EXT),top?50:24,1100,[GOLD,HOT],{k:1,s:44,up:700,l:.8});if(top)blast(.35,.4)}ff.burst(X(CELL[k]),Y(1430+EXT),12,560,[GOLD,HOT],{k:1,s:34,up:320});const m=tiles[k];tween(.35,q=>m.scale.setScalar(1+.35*Math.sin(Math.PI*q)),ease.lin);loadSym(s,k);for(let q=1;q<=b.lit;q++){pend++;wait(.22*q).then(()=>{pend--;loadSym(s,k)})}for(let q=1;q<=(b.bar||0);q++){pend++;wait(.22*(q+b.lit)).then(()=>{pend--;loadSym(R.STAR,k)})}if(s===R.STAR&&!starTold){starTold=starHint=true;hint('星星是百搭，可當任何圖案',Y(1290),false);wait(3.2).then(()=>{tip.fade=0;starHint=false})}if(!b.clone){moving++;shiftQ=shiftQ.then(()=>wait(.2)).then(()=>{shift();movePts();return wait(.42)}).then(()=>{moving--})}}}}
let starHint=false,starTold=false,pend=0,shiftQ=Promise.resolve();
const popAt=(x0,y0,a,b)=>{const m=label(560,210,x=>{txt(x,a,280,66,96,theme.gold,{st:TC('#5a1410'),sw:18,max:520});if(b)txt(x,b,280,158,66,'#fff',{st:'#c8170d',sw:16,max:530})},{id:'pop',d:()=>({a,b}),mh:226,ro:15,to:field,z:60,x:Math.max(-235,Math.min(165,x0))});m.redraw();tween(1.05,q=>{m.position.y=y0+100*Math.min(1,q*2.2);m.scale.setScalar(q<.15?.5+q*4.6:1.19-.19*Math.min(1,(q-.15)*4));m.material.opacity=Math.min(1,(1-q)*4)},ease.lin).then(()=>{field.remove(m);m.material.map.dispose();m.material.dispose()})};
const popup=(k,a,b)=>popAt(X(CELL[k]),Y(1400+EXT),a,b);
function loadSym(s,k){pend++;const m=plane(tex.sym,118,118,{uv:cell(s),ro:14,to:world,z:40}),x0=X(CELL[k]),x1=X(497),y1=Y(140),s0=sc;
 tween(.62,q=>{m.position.set(lerp(x0,x1,q)+Math.sin(Math.PI*q)*(x0<0?-110:110),lerp(TY+s0,y1,q),40);m.scale.setScalar(lerp(1.15,.42,q));if(Math.random()<.6)fx.add(m.position.x,m.position.y,30,0,0,.35,60,GOLD,.6)},ease.io).then(()=>{world.remove(m);loads.push(s);pend--;setFaces(R.faces(loads));S.load(loads.length);minis.forEach((r,i)=>r.v+=9+i*2);fx.burst(x1,y1,14,480,[GOLD,HOT],{k:1,s:30});const a=mini.odds||odds([]),z=odds(loads);mini.odds=z;tween(.45,q=>{oddsL.redraw(lerp(a,z,q));oddsL.scale.setScalar(1+.16*Math.sin(Math.PI*q))},ease.lin)})}

// ---- 射一顆 ----
async function launch(p){G.phase='fly';shots++;spares(balls()-shots);pull=0;S.launch(p);laneBall.visible=true;tip.fade=arrow.fade=0;
 const path=[[978,1610],[978,420],[966,320],[925,262],[B.sx,B.sy]];
 await tween(lerp(.34,.22,p),k=>{let q,a,b;if(k<.72){q=k/.72;a=path[0];b=path[1]}else{const j=(k-.72)/.28*3,i=Math.min(2,j|0);q=j-i;a=path[1+i];b=path[2+i]}laneBall.position.set(X(lerp(a[0],b[0],q)),Y(lerp(a[1],b[1],q)),20);if(!MX)fx.add(laneBall.position.x,laneBall.position.y,18,0,0,.25,46,HOT,.5)},ease.lin);
 laneBall.visible=false;topHold=shots<balls()?.75:0;table.shoot(p,{hits:0,lit:shots===1&&R.stall(G.stall).r==='fire'?1:0})}
// 三顆都射完後，等檯面清空、圖案帶移完
async function settle(){while(table.balls.length>1)await wait(.03);
 const b=table.balls[0];let on=false;const top=Math.max(...pts),want=[0,1,2,3,4,5].filter(k=>pts[k]===top||cellN[k]);
 while(table.balls.length){if(!on&&b&&!b.dead&&b.y>1190+EXT&&want.some(k=>Math.abs(b.x-CELL[k])<100)){on=true;S.riser(1.1);duck(.35);tween(.22,k=>{timeScale=lerp(1,.3,k);camPush=.10*k;camY=Y(1400)*.10*k;over.material.uniforms.a.value=.5*k;over.material.uniforms.r.value=520})}await wait(.02)}
 if(on){await wait(.45);duck(1,.4);tween(.35,k=>{camPush=.10*(1-k);camY=Y(1400)*.10*(1-k);over.material.uniforms.a.value=.5*(1-k)}).then(()=>over.material.uniforms.r.value=0);timeScale=1;await wait(.36)}
 while(moving)await wait(.03);await wait(.1)}
function askPull(){return new Promise(r=>{G.phase='aim';laneBall.visible=true;spares(balls()-shots-1);laneBall.position.set(X(978),Y(1610),20);leverCb=p=>{leverCb=null;r(p)}})}
function hint(s,y=Y(1290),a=true){tip.redraw(s);tip.scale.setScalar(MX?1:1.3);tip.position.y=y;tip.fade=1;arrow.fade=a?1:0}

// ---- 拉霸開獎 ----
const miniAt={x:X(497),y:Y(140),s:.066};let unitOn=0;
async function unitIn(){unit.visible=true;mini.visible=false;S.whoosh();const x0=miniAt.x,y0=miniAt.y;bigs.forEach((r,i)=>{r.o=minis[i].o});
 tween(.5,k=>{over.material.uniforms.a.value=.66*k;camPush=.035*k;unitGlow.material.opacity=.34*k});
 await tween(.62,k=>{unit.position.set(lerp(x0,0,k),lerp(y0,Y(505),k),lerp(4,90,k));unit.scale.setScalar(lerp(.24,.84,k));unit.rotation.z=.07*Math.sin(Math.PI*k)},ease.soft);unitOn=1}
async function unitOut(){unitOn=0;S.whoosh(0);const y=unit.position.y,s=unit.scale.x;tween(.42,k=>{over.material.uniforms.a.value=.66*(1-k);camPush=.035*(1-k);unitGlow.material.opacity=.34*(1-k)});
 await tween(.42,k=>{unit.position.set(lerp(0,miniAt.x,k),lerp(y,miniAt.y,k),lerp(90,4,k));unit.scale.setScalar(lerp(s,.24,k))},ease.io);unit.visible=false;mini.visible=true;ring(miniAt.x,miniAt.y,190,.35);winGlow.forEach(w=>w.material.opacity=0);bigs.forEach(r=>r.u.hot.value=0)}
function stopReel(i,sym,d){const r=bigs[i];                                       // 從目前速度平順煞車到指定圖案
 const v=r.v,n=4,o=r.o;let L=Math.round(o+v*d/n);const f=r.u.f.value,at=((-L-1)%12+12)%12;if(f[at]!==sym){let j=[...f].findIndex((x,q)=>x===sym&&q!==at);if(j<0)j=(at+6)%12;const t=f[at];f[at]=sym;f[j]=t}
 r.v=0;r.lock=1;let last=Math.floor(o);return tween(d,k=>{r.o=o+(L-o)*k;const m=Math.floor(r.o);if(m!==last){last=m;S.tickr()}r.u.b.value=Math.min(1.7,(1-k)*v*.05)},x=>1-(1-x)**n).then(()=>{r.o=L;r.u.b.value=0;r.lock=0;S.stop(i);shake=Math.max(shake,9);r.u.hot.value=.9;tween(.4,k=>r.u.hot.value=.9*(1-k));const p=unit.scale.x*(((RW[i][0]+RW[i][1])/2)-576);fx.burst(p,unit.position.y,10,600,[GOLD,HOT],{k:1,s:34,g:0,l:.4})})}
// 百搭的星星當場翻成湊到的圖案
const wildT=label(700,150,x=>txt(x,'星星百搭！',350,78,104,theme.gold,{st:TC('#5a1410'),sw:20}),{ro:15,to:world,op:0,z:120,y:Y(925)});wildT.redraw();
async function morph(res,sym){const ids=[0,1,2].filter(i=>res[i]===R.STAR),pic=(i,k)=>plane(tex.sym,232,232,{uv:cell(k),ro:11,to:unit,x:(RW[i][0]+RW[i][1])/2-576,y:12});await wait(.22);S.whoosh();
 tween(.22,k=>{wildT.material.opacity=k;wildT.scale.setScalar(lerp(1.7,1,k))});
 const a=ids.map(i=>{const r=bigs[i],f=r.u.f.value,at=((-Math.round(r.o)-1)%12+12)%12;f[at]=6;winGlow[i].t=1;return{i,f,at,m:pic(i,R.STAR)}});
 await tween(.4,k=>a.forEach(o=>{o.m.scale.set(Math.max(.01,Math.abs(Math.cos(k*Math.PI*2.5))),1+.22*k,1)}),ease.in);
 S.part();shake=Math.max(shake,12);a.forEach(o=>{unit.remove(o.m);o.m=pic(o.i,sym);const x=unit.scale.x*o.m.position.x;fx.burst(x,unit.position.y,26,900,[GOLD,HOT],{k:1,s:42,g:0,l:.6});ring(x,unit.position.y,260,.45)});
 await tween(.34,k=>a.forEach(o=>o.m.scale.set(Math.max(.01,k),lerp(1.22,1,k),1)),ease.back);a.forEach(o=>{o.f[o.at]=sym;unit.remove(o.m)});
 await wait(.3);tween(.25,k=>wildT.material.opacity=1-k)}
let spinTold=false;
async function reels(res,stay){
 // 三輪一起轉，按一下停一輪；結果在開轉前就由機率抽好，按的快慢不影響
 let n=0,at=0;const hitB=()=>{if(n>=3)return;n++;at=clock;spinCap.redraw(n);S.lever();shake=Math.max(shake,8);tween(.06,k=>press=k).then(()=>tween(.2,k=>press=1-k,ease.back));ring(0,Y(1240),400,.4);fx.burst(0,Y(1240),14,800,[GOLD,HOT],{k:1,s:32,g:0})};
 const need=async i=>{at=clock;while(n<=i){if(clock-at>7)hitB();await wait(.02)}};
 bigs.forEach((r,i)=>tween(.5+i*.05,k=>{r.v=lerp(1.5,34+i*2.3,k)},ease.in));if(!stay)await unitIn();duck(.55);tip.fade=arrow.fade=0;if(!spinTold){spinTold=true;hint('按一下，停一輪',Y(925),false)}
 spinCap.redraw(0);await spinIn();tapCb=hitB;
 await need(0);tip.fade=0;await stopReel(0,res[0],.38);await need(1);await stopReel(1,res[1],.4);const j=R.judge(res),hot=R.reach(res[0],res[1]);
 if(hot){n=2;spinCap.redraw(2);winGlow[0].t=winGlow[1].t=.75;S.riser(2.5);duck(.18);slam('w-reach',Y(925),.6,{shake:10});tween(.9,k=>{camPush=lerp(.035,.115,k);camY=lerp(0,Y(505)*.10,k);over.material.uniforms.a.value=lerp(.66,.84,k)},ease.io);
  let go=true;(async()=>{while(go){S.beat();shake=Math.max(shake,4);await wait(.52)}})();await need(2);tapCb=null;spinOut();await stopReel(2,res[2],1.9);go=false}
 else{await need(2);tapCb=null;spinOut();await stopReel(2,res[2],.42)}
 duck(1,.4);if(hot)tween(.5,k=>{camPush=lerp(.115,.035,k);camY=lerp(Y(505)*.10,0,k);over.material.uniforms.a.value=lerp(.84,.66,k)});
 return j}
// ---- 跑燈開獎：主題有 ring 才會用到。一枚代幣跑一次，停在哪格就照那格給分 ----
let ringG=null,ringTick=()=>{},ringL=null;
function makeRing(){const g=new T.Group();g.position.set(0,2600,100);g.scale.setScalar(.965);g.visible=false;world.add(g);const W=1000,H=1330,c=153,d=6.4;
 plane(tex.ring,W,H,{ro:13.2,to:g});
 const at=k=>k<6?[k,0]:k<13?[5,k-5]:k<18?[17-k,7]:[0,24-k];
 const cells=R.RING.map((s,k)=>{const[i,j]=at(k),x=25+i*(c+d),y=30+j*(c+d),p=5,px=x+c/2-W/2,py=H/2-y-c/2;
  return{s,x:px,y:py,lv:0,win:0,on:plane(tex.ringon,c+2*p,c+2*p,{ro:13.3,to:g,x:px,y:py,op:0,uv:[(x-p)/W,(x+c+p)/W,1-(y+c+p)/H,1-(y-p)/H]}),gl:plane(GLOW,310,310,{ro:13.35,add:true,color:0xffc040,op:0,to:g,x:px,y:py})}});
 const info=label(600,240,(x,b)=>{txt(x,b.length?'落袋過的圖案，中了加倍':'停在哪格，就照那格給分',300,34,38,theme.cream,{max:560});const im=IM('sym'),h=im.height,z=124,w=Math.min(132,560/Math.max(1,b.length));b.forEach((s,i)=>x.drawImage(im,s*h,0,h,h,300+(i-(b.length-1)/2)*w-z/2,82,z,z))},{ro:13.4,to:g,y:205});
 const score=label(600,160,(x,v)=>{txt(x,'底分',122,80,56,theme.cream);x.fillStyle='#14060a';x.strokeStyle='#05060c';x.lineWidth=5;x.beginPath();x.roundRect(200,14,364,132,10);x.fill();x.stroke();led(x,v,540,80,88,4)},{ro:13.4,to:g,y:-10});
 const res=label(600,190,(x,a,b)=>{if(a)txt(x,a,300,b?66:95,b?104:112,theme.gold,{st:'#c8170d',sw:20,max:560});if(b)txt(x,b,300,156,40,theme.cream,{max:560})},{ro:13.45,to:g,y:-190});
 const coins=label(600,76,(x,n,gold)=>txt(x,gold?'金代幣：只停在 6 倍以上':n?`還有 ${n} 枚代幣`:'最後一枚代幣',300,38,44,gold?theme.gold:theme.cream,{max:560}),{ro:13.4,to:g,y:-340});
 ringG=g;ringL={cells,info,score,res,coins,pos:0,bets:[]};
 ringTick=dt=>cells.forEach(q=>{q.lv=Math.max(0,q.lv-dt*(q.hold?0:5));const b=ringL.bets.includes(q.s)?.34+.16*Math.sin(clock*5):0,v=q.win?.72+.28*Math.sin(clock*22):Math.max(q.lv,b);q.on.material.opacity=Math.max(0,v);q.gl.material.opacity=q.win?.5+.3*Math.sin(clock*22):q.lv*.55})}
async function ringAll(){if(!G.holds.length||G.score>=goal())return;if(!ringG)makeRing();const L=ringL;L.bets=[...new Set(loads)].sort();L.cells.forEach(q=>{q.lv=q.win=0;q.hold=0});L.info.redraw(L.bets);L.score.redraw(base);L.res.redraw('');L.coins.redraw(G.holds.length-1,G.holds[0]);plate.redraw(base,1);
 ringG.visible=true;fx.o.renderOrder=13.9;winGlow.forEach(w=>w.t=0);S.whoosh();await tween(.6,k=>ringG.position.y=lerp(2600,Y(773),k),ease.soft);S.land();shake=8;duck(.55);
 let first=true;while(G.holds.length&&G.score<goal()){const gold=G.holds[0];L.coins.redraw(G.holds.length-1,gold);await ringCoin(gold);G.holds.shift();drawHolds();while(await ringRun(gold,first))first=false;first=false}
 duck(1,.4);S.whoosh(0);await tween(.45,k=>ringG.position.y=lerp(Y(773),2600,k),ease.in);ringG.visible=false;fx.o.renderOrder=6}
// 代幣從左上角飛進盤面
async function ringCoin(gold){const m=plane(tex.holds,150,150,{uv:cell(gold,2),ro:14.5,to:world,z:120});await tween(.5,k=>{m.position.set(lerp(X(holdX(0)),0,k),lerp(Y(139),Y(1120),k)+Math.sin(Math.PI*k)*90,120);m.scale.set(Math.max(.05,Math.abs(Math.cos(k*9.42)))*lerp(.5,1.1,k),lerp(.5,1.1,k),1)},ease.io);world.remove(m);S.coin();if(gold){blast(.35,.4,0xffc040);shake=12}ring(0,Y(1120),320,.4)}
// 跑一次；停的位置開跑前就抽好，按的快慢不影響。回傳 true 表示停在「再跑一次」
async function ringRun(gold,slow){const L=ringL,C0=L.cells,end=self.__ring??R.ringStop(gold);self.__ring=undefined;C0.forEach(q=>q.win=q.hold=0);L.res.redraw('');
 let hit=false;const go=()=>{if(hit)return;hit=true;S.lever();shake=Math.max(shake,8);tween(.06,k=>press=k).then(()=>tween(.2,k=>press=1-k,ease.back))};
 const step=()=>{L.pos=(L.pos+1)%24;C0[L.pos].lv=1;S.run(L.pos)};
 spinCap.redraw(-1);spinIn(.6,1640);tapCb=go;let t=0;const t0=clock;
 for(let i=0;!hit||i<10;i++){step();await wait(Math.max(.036,.15-i*.014));if(clock-t0>5)go()}
 tapCb=null;spinOut();
 // 慢下來：剩下的步數剛好停在抽到的那格
 let n=(end-L.pos+24)%24;while(n<(slow?16:11))n+=24;if(slow)S.riser(1.6);
 for(let i=1;i<=n;i++){step();await wait(.036+(slow?.44:.30)*(i/n)**4)}
 const q=C0[end],s=q.s;q.hold=1;q.lv=1;q.win=1;const wx=q.x*.965,wy=Y(773)+q.y*.965;S.stop(2);shake=12;ring(wx,wy,300,.5);fx.burst(wx,wy,26,900,[GOLD,HOT],{k:1,s:42,g:0});
 if(s===7){L.res.redraw('再跑一次！','免費');S.pair();await wait(.9);q.hold=q.win=0;return true}
 if(s===6){L.res.redraw('亮一顆燈',G.lamps<R.LAMPS?'':'燈已經全亮');S.pair();await wait(.35);if(G.lamps<R.LAMPS){ringG.visible=true;await lightLamp(G.lamps++)}await wait(.55);q.hold=q.win=0;return false}
 const bet=L.bets.includes(s),m=R.RMUL[s]*(bet?R.BET:1);L.res.redraw('×'+m,bet?`落袋過，${R.RMUL[s]} 倍變 ${m} 倍`:'');tween(.4,k=>L.res.scale.setScalar(1+.35*Math.sin(Math.PI*k)),ease.lin);plate.redraw(base,m,1);plate.pop=2;
 if(R.RMUL[s]>=6){S.triple();blast(.7,.6);shake=24;for(let i=0;i<3;i++)wait(i*.15).then(()=>fx.burst(rand(-330,330),Y(700),44,1500,theme.confetti,{k:2,s:24,up:900,l:1.6,d:1.1}));if(s===R.STAR){S.boom();ring(0,Y(773),1200,.9)}await wait(.9)}else{S.pair();await wait(.55)}
 await pay(base*m);await wait(.25);q.hold=q.win=0;return false}
async function slot(){G.phase='slot';while(pend)await wait(.05);const f=R.faces(loads);let star=false;
 const a=await draw1(f,G.streak>0?R.STREAK_UP:0,0);star||=!!a.fever;if(a.kind!==3&&G.streak>0){G.streak--;drawStreak()}
 if(theme.ring){await ringAll();return{fever:star}}
 // 保留的免費開獎：用這一輪的底分再開，沒中不扣
 while(G.holds.length&&G.score<goal()){const red=G.holds.shift();drawHolds();winGlow.forEach(w=>w.t=0);plate.redraw(base,1);await freeIn(red);const j=await draw1(f,(G.streak>0?R.STREAK_UP:0)+(red?R.RED_UP:0),1);star||=!!j.fever}
 return{fever:star}}
const freeL=label(820,150,(x,t,red)=>txt(x,t,410,78,100,red?'#ffe9c0':theme.gold,{st:red?'#c8170d':TC('#5a1410'),sw:22,max:780}),{ro:15,to:world,z:120,op:0,y:Y(925)});
async function freeIn(red){freeL.redraw(red?'紅燈籠開獎！':'免費開獎',red);S.pair();if(red){blast(.4,.5,0xff5020);shake=14}ring(0,Y(925),600,.5);await tween(.25,k=>{freeL.material.opacity=k;freeL.scale.setScalar(lerp(1.8,1,k))},ease.out);await wait(.45);tween(.25,k=>freeL.material.opacity=1-k)}
// 分數飛上去並記到總分
async function pay(gain){const from=G.score;const fl=label(420,130,x=>txt(x,'+'+fmt(gain),210,66,92,theme.gold,{st:TC('#5a1410'),sw:16,max:380}),{ro:15,to:world,z:100});fl.redraw();S.whoosh();
 tween(.62,k=>{fl.position.set(lerp(X(534),X(480),k)+Math.sin(Math.PI*k)*190,lerp(Y(1713),Y(60),k),100);fl.scale.setScalar(lerp(.7,1,Math.sin(Math.PI*k*.9))*lerp(1,.6,k))},ease.io).then(()=>{world.remove(fl);fx.burst(X(500),Y(56),18,600,[GOLD,HOT],{k:1,s:34})});
 await wait(.56);G.score+=gain;G.total+=gain;let lc=0;await tween(.5,k=>{hud.redraw(lerp(from,G.score,k));if((lc++&3)===0)S.count(k)},ease.out);}
// 開一次獎並計分；free 是免費開獎，沒中就沒有分數
async function draw1(f,boost,free){setFaces(f);const res=self.__force||R.spin(f,Math.random,boost);self.__force=null;const j=await reels(res,free);
 if(j.kind>1&&j.sym!==R.STAR&&res.includes(R.STAR))await morph(res,j.sym);
 mult=j.mul;
 if(j.kind===3){winGlow.forEach(w=>w.t=1);S.triple();blast(.75,.6);shake=26;ring(0,Y(505),900,.8);for(let q=0;q<3;q++)wait(q*.16).then(()=>fx.burst(rand(-330,330),Y(505),44,1500,theme.confetti,{k:2,s:24,up:900,l:1.7,d:1.1}));plate.redraw(base,mult,1);plate.pop=2;await slam('w-triple',Y(960),1.05)}
 else if(j.kind===2){bigs.forEach((r,i)=>{if(res[i]===j.sym||res[i]===R.STAR)winGlow[i].t=.7});S.pair();plate.redraw(base,mult,1);plate.pop=1.4;await wait(.6)}
 else{S.miss();plate.redraw(base,1);await wait(.42)}
 if(j.kind===3)await startStreak();if(free&&j.kind===1)return j;
 await pay(base*mult);
 const add=j.kind===3?3:j.kind===2?1:0;for(let q=0;q<add&&G.lamps<R.LAMPS;q++){await lightLamp(G.lamps++)}
 return j}
// 連莊：接下來幾輪機率提高，再中就延長
async function startStreak(){G.chain=G.streak>0?G.chain+1:1;G.streak=R.STREAK;drawStreak();S.riser(.35);tween(.5,k=>streakL.scale.setScalar(1+.5*Math.sin(Math.PI*k)),ease.lin);chainL.redraw(G.chain>1?`${G.chain} 連莊！再延長 ${R.STREAK} 輪`:`接下來 ${R.STREAK} 輪機率提高`);tween(.3,k=>chainL.material.opacity=k);await slam('w-streak',Y(960),.55,{shake:16});tween(.25,k=>chainL.material.opacity=1-k)}
const chainL=label(820,110,(x,t)=>txt(x,t,410,56,62,theme.cream,{st:'#8c120a',sw:16,max:780}),{mw:1020,ro:15,to:world,z:120,op:0,y:Y(1205)});
async function lightLamp(i){const l=lamps[i],x0=0,y0=unit.visible?Y(330):Y(700),x1=X(lampX(i)),y1=Y(140);await tween(.24,k=>{fx.add(lerp(x0,x1,k)+Math.sin(Math.PI*k)*70,lerp(y0,y1,k),110,0,0,.3,80,GOLD,.9)},ease.io);S.lamp(i);ring(x1,y1,130,.4);tween(.4,k=>l.k=k<.5?k*3.2:lerp(1.6,1,(k-.5)*2),ease.lin)}

// ---- 體感：按「開始」時就要權限，大放送途中不再打斷；不同意就用手指 ----
let gesture=null;addEventListener('click',()=>{const f=gesture;gesture=null;f?.()});    // iOS 只接受在 click 裡要求權限，按下的當下不算
const inClick=f=>new Promise(r=>{const t=setTimeout(()=>{gesture=null;r(false)},1500);gesture=()=>{clearTimeout(t);f().then(r)}});

// ---- 夜市大放送 ----
function feverAdd(n,b){fever.sum+=n;fever.pop=1;fever.dirty=true}
async function runFever(dbl){if(seal>=0){seal=-1;pts=R.points(G.stall);drawPts()}G.phase='fever';tip.fade=arrow.fade=0;music(null,.05);
 // 1 停電
 S.off();const L=over.material.uniforms;over.renderOrder=11;L.r.value=0;const a0=L.a.value;lamps.forEach(l=>l.k=0);unitGlow.material.opacity=0;winGlow.forEach(w=>w.t=0);
 await tween(.14,k=>L.a.value=lerp(a0,.93,k));over.renderOrder=13.5;await wait(.55);
 // 2 燈一顆顆亮回來
 lamps.forEach(l=>{l.c.renderOrder=l.g.renderOrder=14});for(let i=0;i<R.LAMPS;i++){lamps[i].k=1.5;S.lamp(i+2);shake=4;await wait(.1)}
 S.riser(.7);bigs.forEach(r=>tween(.7,k=>r.v=22*k,ease.in));tween(.7,k=>shake=12*k,ease.lin);await wait(.68);
 // 3 爆開
 S.boom();blast(.95,.45);shake=40;L.c.value.set(.25,.05,.0);over.renderOrder=8;tween(.5,k=>L.a.value=lerp(.93,.06,k));
 for(let q=0;q<3;q++)wait(q*.1).then(()=>ring(0,Y(505),1300+q*200,.9));fx.burst(0,Y(505),130,2100,theme.confetti,{k:2,s:28,up:700,l:2.2,d:1.2});fx.burst(0,Y(505),46,1900,[GOLD,HOT],{k:1,s:56,g:0,l:.5});
 unitGlow.material.opacity=.5;music('fever');camPush=.07;tween(.9,k=>camPush=lerp(.07,0,k),ease.io);
 slam('w-fever',Y(980),.85,{from:.2,shake:20});
 const y=unit.position.y;await tween(.75,k=>{unit.position.y=lerp(y,Y(300),k);unit.scale.setScalar(lerp(.84,.5,k))},ease.soft);
 // 4 傾瀉
 const hot=[...Array(6).keys()].sort(()=>Math.random()-.5).slice(0,2);cellN=[0,0,0,0,0,0];drawPts();fever={cam:0,sum:0,n:0,hot,pop:0,t:0,dirty:true};gyro.zero();hint(gyro.ok()?'左右傾斜手機':'左右滑動，傾斜檯面',Y(1230),false);wait(2.4).then(()=>tip.fade=0);
 for(let i=0;i<30;i++){if(table.balls.length<NB-2){const x=pick(RW),q=((x[0]+x[1])/2-576)*.5+512+rand(-34,34);table.add(q,452,rand(-3,3),rand(1,4),{ghost:1});ff.burst(X(q),Y(450),3,300,GOLD,{s:30,l:.3});unit.kick=1}
  if(i===14){const n=[...Array(6).keys()].filter(k=>!fever.hot.includes(k)).sort(()=>Math.random()-.5).slice(0,2);fever.hot=n}
  await wait(.12)}
 while(table.balls.length>1)await wait(.05);
 // 5 最後一顆慢動作
 if(table.balls.length){const b=table.balls[0];while(!b.dead&&b.y<1120+EXT)await wait(.02);if(!b.dead){tween(.25,k=>timeScale=lerp(1,.28,k));duck(.3);while(table.balls.length)await wait(.02)}tween(.3,k=>timeScale=lerp(.28,1,k))}
 timeScale=1;tilt=0;const sum=fever.sum*(dbl?2:1);fever=null;plate.redraw(0,1);
 // 6 結算
 S.boom();blast(.6,.5);tween(.4,k=>L.a.value=lerp(.06,.55,k));signT.redraw('大放送',0,dbl?'三顆星星，加倍！':'');let live=true;(async()=>{for(let i=0;i<9&&live;i++){const x=rand(-380,380),yy=Y(rand(120,520)),c=pick(theme.confetti);S.pop();fx.burst(x,yy,34,900,[c,HOT],{k:1,s:52,g:-320,l:1.1,d:1.6});ring(x,yy,260,.5);await wait(rand(.16,.34))}})();
 await signIn(Y(800));let lc=0;await tween(1.1,k=>{signT.redraw('大放送',fmt(sum*k),dbl?'三顆星星，加倍！':'');signT.scale.setScalar(1+.05*Math.sin(k*30)*(1-k));if((lc++&3)===0)S.count(k)},ease.out);S.triple();fx.burst(0,Y(800),60,1300,theme.confetti,{k:2,s:26,up:600,l:1.8});
 const from=G.score;G.score+=sum;G.total+=sum;await Promise.race([wait(1.5),new Promise(r=>tapCb=r)]);tapCb=null;live=false;signOut();music('stall',.8);tween(.5,k=>hud.redraw(lerp(from,G.score,k)));
 tween(.5,k=>L.a.value=lerp(.55,.66,k));G.lamps=0;lamps.forEach(l=>{l.c.renderOrder=l.g.renderOrder=4;tween(.5,k=>l.k=1-k)});await wait(.2);await unitOut();L.c.value.set(.02,.03,.07)}

// ---- 最後一搏：每局第一次沒達標時，跟香腸攤老闆擲十八啦，贏了續命 ----
let duel=null,duelP=null,holdCb=null;
const loadDuel=()=>duelP??=Promise.all(theme.later.map(k=>tex[k]||loadTex(k))).then(()=>{const im=IM('w-18');words['w-18']=plane(tex['w-18'],860,860*im.height/im.width,{ro:15,op:0,z:120});words['w-18'].visible=false;
 duel=makeDuel({scene,tex,plane,label,txt,theme,view,fx,GLOW,GOLD,HOT,rand,bump:v=>shake=Math.max(shake,v)});covers.push(duel.fit);duel.fit();theme.later.forEach(k=>gl.initTexture(tex[k]))}).catch(()=>{duelP=null});
const tapOr=t=>Promise.race([wait(t),new Promise(r=>tapCb=r)]).then(()=>tapCb=null);
const holdThrow=down=>new Promise(r=>{let on=false;holdCb={down(){if(!on){on=true;down()}},up(){if(on){holdCb=null;r()}}}});
async function revive(){G.phase='revive';await loadDuel();if(!duel)await loadDuel();if(!duel)return false;                       // 圖載不到就照常收攤
 if(!G.rev?.m)G.rev=self.__duel||R.duel();keep();                                           // 骰子先擲好並存檔：中途離開再回來，結果一樣
 S.miss();music(null,.7);tween(.4,k=>over.material.uniforms.a.value=.66*k);signT.redraw('最後一搏',null,'擲骰子贏老闆就續命');await signIn(260);await tapOr(1.4);signOut();
 const{win,p}=await duel.run(G.rev,{tap:tapOr,hold:holdThrow,async enter(){await curtain(true,.7);duel.g.visible=true;fx.o.renderOrder=14.97;over.material.uniforms.a.value=0;music('stall',.8);duck(.45);S.sizzle();await curtain(false,.8);await slam('w-18',Y(700),.7)}});
 G.rev=true;if(win){G.total-=G.score;G.score=0;G.left=R.ROUNDS;G.bonus=R.REVIVE_BALL}keep();
 if(win){S.boom();S.triple();blast(.9,.6);shake=32;for(let q=0;q<4;q++)wait(q*.15).then(()=>fx.burst(rand(-340,340),Y(600),50,1600,theme.confetti,{k:2,s:26,up:900,l:1.9,d:1.1}));if(p>=12)await slam('w-18',Y(700),.9);else await wait(1.3);
  signT.redraw('續命成功','重新開攤',`分數歸零，第一輪多送 ${R.REVIVE_BALL} 顆彈珠`);await signIn(Y(1290));hud.redraw(G.score);S.pair();await tapOr(1.6);signOut()}
 else{S.miss();S.haha();await tapOr(2)}
 await curtain(true,.7);duel.g.visible=false;fx.o.renderOrder=6;duck(1);if(win){spares(balls()-1);plate.redraw(0,1)}await curtain(false,.8);if(win)await flyBall(Math.min(4,balls())-1);return win}

// ---- 三顆星星：往後每輪多一顆彈珠，直到收攤 ----
async function moreBalls(){G.balls=R.STAR_BALLS;tween(.4,k=>over.material.uniforms.a.value=.66*k);signT.redraw('三顆星星加碼',`${G.balls} 顆彈珠`,'往後每輪都多一顆，直到收攤');S.riser(.5);await signIn(260);S.triple();blast(.5);fx.burst(0,260,50,1300,theme.confetti,{k:2,s:26,up:600,l:1.8});await tapOr(1.9);
 signOut();tween(.4,k=>over.material.uniforms.a.value=.66*(1-k));await flyBall(G.balls-1)}
// 多送的彈珠從畫面中間飛進彈珠槽
async function flyBall(i){spares(i+1);const o=spare[i],x1=o.position.x,y1=o.position.y,z1=o.scale.x;S.whoosh();
 await tween(.6,k=>{o.position.set(lerp(0,x1,k),lerp(260,y1,k)+Math.sin(Math.PI*k)*220,18);o.scale.setScalar(lerp(2.2,z1,k));fx.add(o.position.x,o.position.y,20,0,0,.35,90,GOLD,.9)},ease.io);S.land();ring(x1,y1,170,.4);fx.burst(x1,y1,20,600,[GOLD,HOT],{k:1,s:36})}

// ---- 一攤、換攤 ----
let told=-1;
async function stallSign(){const q=R.stall(G.stall),u=R.RULES[q.r];told=G.stall;if(!u||G.score||G.left<R.ROUNDS)return;let bm=null;if(q.r==='boss'){await Promise.race([loadDuel(),wait(3)]);if(tex['d-boss2']){bm=plane(tex['d-boss2'],760,760,{ro:19,y:-1500,z:150});S.boom();tween(.7,k=>bm.position.y=lerp(-1500,-330,k),ease.soft)}}
 tween(.35,k=>over.material.uniforms.a.value=.6*k);signT.redraw(q.n,u.t,u.s);S.whoosh();await signIn(260);S.pair();await tapOr(bm?3:2.2);signOut();if(bm){tween(.4,k=>bm.position.y=lerp(-330,-1500,k),ease.in).then(()=>scene.remove(bm));await wait(.35)}await foeSign();await tween(.3,k=>over.material.uniforms.a.value=.6*(1-k))}
// 第 7 間起：開打前說明這一間的干擾物
async function foeSign(){const fo=R.foes(G.stall).filter(t=>(G.foes[t]??1)>0);if(!fo.length)return;signT.redraw('小心干擾物',null,`撞 ${R.FOE_HP} 次打掉，送一枚代幣`);await signIn(520);S.miss();
 const cs=fo.map((t,i)=>bigCard({n:R.FOES[t].n,f:[R.FOES[t].d],i:R.FOES[t].i,bad:true},i,fo.length));await wait(.5);await tapOr(3);signOut();await Promise.all(cs.map(c=>tween(.35,k=>{c.g.position.x=c.d*1300*k},ease.in).then(()=>scene.remove(c.g))))}
async function playStall(){if(told!==G.stall)await stallSign();while(G.left>0&&G.score<goal()){
  keep();parts.forEach(p=>p.used=0);base=0;mult=1;loads=[];if(R.stall(G.stall).r==='coin'&&G.holds.length<R.HOLDS){const i=G.holds.push(0)-1;drawHolds();S.lamp(4+i);ring(X(holdX(i)),Y(139),160,.5)}resetPts(true);if(seal>=0){S.slam();hint(`魔王封住第 ${seal+1} 格`,Y(1290),false);wait(1.8).then(()=>tip.fade=0)}shots=0;mini.odds=odds([]);setFaces(R.faces([]));oddsL.redraw(mini.odds);plate.redraw(0,1);hud.redraw(G.score);spares(balls());G.left--;hud.redraw(G.score);
  for(let i=0;i<balls();i++){if(G.stall===0&&G.left===3&&i<3&&!G.rev)hint(['按住畫面往下拉，放開就發射','不用等，馬上可以射下一顆','再進同一格，分數加倍'][i],Y(1290),i===0);
   const p=await askPull();await launch(p)}
  await settle();
  const j=await slot();if(j.fever||G.lamps>=R.LAMPS)await runFever(j.fever);else await unitOut();plate.redraw(0,1);G.bonus=0;if(j.fever&&G.balls<R.STAR_BALLS)await moreBalls()}
 return G.score>=goal()}
const newCombos=ps=>{const a=R.combos(G.parts);return R.combos(ps).filter(k=>!a.includes(k))};
// 橫式大卡：左邊圖、右邊名稱和說明。o：n 名稱、f 說明（一或兩行）、tag 右上角標籤、i 第幾個圖、coin 金代幣、combo 湊成的組合技、bad 干擾物
function bigCard(o,i,n){const z=n>3?.8:1,g=new T.Group(),W=960,H=318,y=-255-(i-(n-1)/2)*(n>3?266:340),d=i%2?1:-1;g.position.set(d*1300,y,160);g.scale.setScalar(z);scene.add(g);
 const l=label(W,H,x=>{const im=IM('card'),w=im.width,h=im.height,c=w*.13,C=46,sy=h*.13,ey=h*.60;                 // 直式卡切九塊，拉成橫式
   const ys=[[0,c,0,C],[sy,ey-sy,C,H-2*C],[h-c,c,H-C,C]],xs=[[0,c,0,C],[c,w-2*c,C,W-2*C],[w-c,c,W-C,C]];
   for(const[a,b,e,f]of ys)for(const[q,u,z,v]of xs)x.drawImage(im,q,a,u,b,z,e,v+.5,f+.5);
   if(o.bad){x.fillStyle='#1b1726';x.beginPath();x.roundRect(20,20,W-40,H-40,16);x.fill();x.strokeStyle='#e2332b';x.lineWidth=8;x.stroke()}
   txt(x,o.n,318,82,64,o.bad?'#ffc91f':'#a3180e',{al:'left',max:o.tag?360:560});o.f.forEach((q,n)=>txt(x,q,318,166+n*74,60,o.bad?'#fff3d6':TC('#3a120b'),{al:'left',max:596}));
   if(o.tag){x.fillStyle='#b5190f';x.strokeStyle='#ffd98a';x.lineWidth=5;x.beginPath();x.roundRect(W-218,48,168,64,32);x.fill();x.stroke();txt(x,o.tag,W-134,81,38,'#fff3d6',{max:140})}},{id:'card',d:()=>o,ro:18,to:g,q:1.3});l.redraw();
 const ic=o.coin?[tex.holds,cell(1,2)]:[partT(o.i),partUV(o.i)];plane(ic[0],258,258,{uv:ic[1],ro:19,to:g,x:-W/2+170,y:0});
 if(o.combo?.length){const q=o.combo.map(k=>R.COMBOS[k]),m=label(780,66,x=>{x.fillStyle='#b5190f';x.strokeStyle='#ffd98a';x.lineWidth=5;x.beginPath();x.roundRect(4,4,772,58,29);x.fill();x.stroke();txt(x,q.length>1?'組合技　'+q.map(c=>c.n).join('、'):`組合技　${q[0].n}：${q[0].s}`,390,34,36,'#fff3d6',{max:730})},{id:'combo',d:()=>({s:q.map(c=>c.n+'：'+c.s).join('　')}),mw:860,mh:80,ro:20,to:g,x:40,y:-H/2+8,q:1.3});m.redraw()}
 wait(i*.09).then(()=>{S.whoosh();tween(.55,k=>{g.position.x=d*1300*(1-k);g.rotation.z=(1-k)*d*-.18},ease.soft)});return{g,W:W*z,H:H*z,d,y}}
// 排出幾張卡讓玩家點一張，回傳第幾張；其他張滑出去
async function pickCard(list){const cards=list.map((o,i)=>bigCard(o,i,list.length));await wait(.75);
 const n=await new Promise(r=>cards.forEach((c,i)=>{c.b={x:0,y:c.y,w:c.W,h:c.H,fn:()=>{cards.forEach(q=>buttons.splice(buttons.indexOf(q.b),1));r(i)}};buttons.push(c.b)}));
 S.part();cards.forEach((q,i)=>{if(i!==n)tween(.4,k=>{q.g.position.x=q.d*1300*k;q.g.rotation.z=k*q.d*-.2},ease.in).then(()=>scene.remove(q.g))});return{n,c:cards[n]}}
async function toPick(){G.phase='menu';for(let i=0;i<4;i++)wait(i*.12).then(()=>fx.burst(rand(-350,350),Y(500),40,1500,theme.confetti,{k:2,s:26,up:700,l:1.8,d:1.1}));S.triple();blast(.5);await slam('w-clear',Y(760),.9);
 if(G.stall===R.LAST-1){S.boom();await slam('w-endless',Y(760),.9)}
 const left=G.left,opts=R.offer(G.parts);G.stall++;G.left=R.ROUNDS;G.score=0;G.foes={};
 await curtain(true);for(let i=0;i<left&&G.lamps<R.LAMPS-1;i++){lamps[G.lamps++].k=1}
 signT.redraw(R.kinds(G.parts).length<R.SLOTS?'選一個零件':'零件裝滿了',null,left?`提早過關，多亮 ${left} 顆燈`:'最多四種，重複拿就升級');signG.scale.setScalar(MX?1:.82);signIn(520);await wait(.3);
 const line=(t,lv)=>R.PARTS[t][lv>1&&R.PARTS[t].d2?'d2':'d'].split('|');
 let{n,c}=await pickCard(opts.map(o=>o.k==='coin'?{n:'金代幣',f:['多跑一次燈','只停 6 倍以上'],coin:true}:{n:R.PARTS[o.t].n,i:R.PARTS[o.t].i,f:line(o.t,o.k==='up'?2:1),tag:o.k==='up'?'升 2 級':o.k==='swap'?'換零件':'',combo:o.k==='swap'?[]:newCombos(R.take(G.parts,o))})),o=opts[n],out=null;
 if(o.k==='swap'){tween(.4,k=>c.g.scale.setScalar(1-k),ease.in).then(()=>scene.remove(c.g));signT.redraw('選一個換掉',null,`換成${R.PARTS[o.t].n}，等級照舊`);await wait(.3);const own=R.kinds(G.parts);({n,c}=await pickCard(own.map(t=>({n:R.PARTS[t].n,i:R.PARTS[t].i,f:line(t,R.have(G.parts,t)),tag:R.have(G.parts,t)+' 級',combo:newCombos(R.take(G.parts,o,t))}))));out=own[n]}
 if(o.k==='coin'){fx.burst(-310,c.y,20,700,[GOLD,HOT],{k:1,s:40});tween(.4,k=>c.g.scale.setScalar(1-k),ease.in).then(()=>scene.remove(c.g));signOut();const z=G.holds.indexOf(0),i=G.holds.length<R.HOLDS||z<0?G.holds.push(1)-1:(G.holds[z]=1,z);
  G.seed=newSeed();newTable();resetTiles();resetPts();hud.redraw(0);plate.redraw(0,1);spares(balls());setFaces(R.faces([]));keep();await wait(.4);signG.scale.setScalar(1);await curtain(false,.9);drawHolds();S.riser(.4);ring(X(holdX(Math.min(3,i))),Y(139),260,.6);return}
 const x0=-310,y0=c.y;fx.burst(x0,y0,20,700,[GOLD,HOT],{k:1,s:40});const all=R.take(G.parts,o,out),nc=newCombos(all),pi=R.kinds(all).indexOf(o.t);G.parts=all;G.seed=newSeed();newTable(pi);resetTiles();resetPts();hud.redraw(0);plate.redraw(0,1);spares(balls());oddsL.redraw(odds([]));setFaces(R.faces([]));keep();
 signOut();const z=parts[pi];camTo=sc=Math.max(0,Math.min(EXT,z.y-900));const zy=Y(z.y)+sc,part=plane(partT(R.PARTS[o.t].i),190,190,{uv:partUV(R.PARTS[o.t].i),ro:21,x:x0,y:y0,z:200});
 tween(.4,k=>{c.g.scale.setScalar(1-k);c.g.rotation.y=k*2.4},ease.in).then(()=>scene.remove(c.g));await tween(.5,k=>{part.position.set(lerp(x0,0,k),lerp(y0,120,k),200);part.scale.setScalar(lerp(1,1.9,k));part.rotation.z=-.3*Math.sin(Math.PI*k)},ease.soft);
 tween(.9,k=>{world.scale.setScalar(lerp(1.10,1,k))},ease.out);const open=curtain(false,.95);await wait(.34);await tween(.42,k=>{part.position.set(lerp(0,X(z.x),k),lerp(120,zy,k),lerp(200,12,k));part.scale.setScalar(lerp(1.9,z.r*2.52/190,k))},ease.in);
 scene.remove(part);const m=partM[pi];m.visible=m.sh.visible=true;if(m.bd)m.bd.visible=true;m.hit=1.6;S.slam();shake=16;ring(X(z.x),zy,300,.5);fx.burst(X(z.x),zy,26,800,[GOLD,HOT],{k:1,s:40});hint(R.have(G.parts,z.t)>1&&R.PARTS[z.t].s2?R.PARTS[z.t].s2:R.PARTS[z.t].s,Y(1290),false);await open;signG.scale.setScalar(1);await Promise.race([wait(1.7),new Promise(r=>tapCb=r)]);tapCb=null;tip.fade=0;
 for(const k of nc){chainL.redraw(`${R.COMBOS[k].n}：${R.COMBOS[k].s}`);tween(.3,q=>chainL.material.opacity=q);S.riser(.3);await slam('w-combo',Y(960),.9,{shake:16});await tween(.25,q=>chainL.material.opacity=1-q)}
 camTo=null}
// 九間全破：可以收攤，也可以進無盡夜市
async function cleared(){G.phase='menu';S.triple();blast(.7);for(let i=0;i<6;i++)wait(i*.2).then(()=>{S.pop();fx.burst(rand(-380,380),Y(rand(200,700)),44,1300,theme.confetti,{k:2,s:28,up:600,l:2})});await slam('w-clear',Y(760),.9);if(G.total>best){best=G.total;store()}
 tween(.4,k=>over.material.uniforms.a.value=.7*k);signT.redraw('九間全破！',fmt(G.total),'零件帶著走，看你能擺到第幾攤');await signIn(260);S.pair();const k=await choose([['進無盡夜市',-170],['收攤結算',-320,400]]);signOut();await tween(.3,q=>over.material.uniforms.a.value=.7*(1-q));return k===0}
async function ending(win){G.phase='menu';if(G.total>best)best=G.total;const far=G.stall>=R.LAST?G.stall+1:0;if(far>deep)deep=far;save=null;store();
 if(!win){S.miss();music(null,.6);await slam('w-over',Y(760),.9)}
 tween(.4,k=>over.material.uniforms.a.value=.7*k);signT.redraw(win?'九間全破！':`${R.stall(G.stall).n}　還差 ${fmt(goal()-G.score)} 分`,fmt(G.total),(far?`走到第 ${far} 攤，`:'')+(G.total>=best&&G.total?'新紀錄！':far?`最遠第 ${deep} 攤`:`最高紀錄 ${fmt(best)}`));await signIn(260);S.pair();
 await choose([['再玩一次',-170]]);signOut();await curtain(true,.7);over.material.uniforms.a.value=0;fresh();music('stall');tween(.9,k=>world.scale.setScalar(lerp(1.10,1,k)));await curtain(false,.9)}
function fresh(o){told=-1;Object.assign(G,{stall:0,left:R.ROUNDS,score:0,total:0,lamps:0,rev:false,streak:0,chain:0,holds:theme.ring?[0]:[],balls:R.BALLS,bonus:0,seed:newSeed(),parts:[],foes:{}},o||{});if(R.kinds(G.parts).length>R.SLOTS&&G.holds.length<R.HOLDS)G.holds=[...G.holds,1];G.parts=R.trim(G.parts);G.foes={...G.foes};G.holds=[...G.holds];drawHolds();drawStreak();offset=o?.offset??(Math.random()*10|0);newTable();resetTiles();resetPts();lamps.forEach((l,i)=>l.k=i<G.lamps?1:0);loads=[];setFaces(R.faces([]));mini.odds=odds([]);oddsL.redraw(mini.odds);hud.redraw(G.score);plate.redraw(0,1);spares(balls())}
async function game(){wait(2).then(loadDuel);for(;;){const ok=await playStall();if(!ok&&G.rev!==true&&await revive())continue;if(!ok)await ending(false);else if(G.stall===R.LAST-1&&!await cleared())await ending(true);else await toPick()}}

// ---- 輸入 ----
const ray=new T.Vector3();
function toWorld(e){const r=canvas.getBoundingClientRect();ray.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2,.5);return{x:ray.x*view.w/2,y:view.cy+ray.y*view.h/2}}
let tilt=0,keyTilt=0,knobAuto=0;
addEventListener('pointerdown',e=>{unlock();if(!document.getElementById('menu').hidden)return;const p=toWorld(e);
 for(const b of buttons)if(Math.abs(p.x-b.x)<b.w/2+12&&Math.abs(p.y-b.y)<b.h/2+12){b.fn();return}
 if(G.phase!=='title'&&G.phase!=='menu'&&p.x<X(130)&&p.y>Y(110)){menu(true);return}
 if(holdCb){holdCb.down();return}
 if(tapCb){const f=tapCb;f();return}
 pulling={y:p.y,x:p.x,id:e.pointerId,n:0}});
addEventListener('pointermove',e=>{if(!pulling||e.pointerId!==pulling.id)return;const p=toWorld(e);if(fever){tilt=Math.max(-1,Math.min(1,(p.x-pulling.x)/260));return}
 if(leverCb&&G.phase==='aim'){const v=Math.max(0,Math.min(1,(pulling.y-p.y-14)/330)),n=v*14|0;if(n!==pulling.n){pulling.n=n;S.pull()}pull=v}});
const up=()=>{holdCb?.up();if(!pulling)return;pulling=null;tilt=0;if(G.phase==='aim'&&leverCb){if(pull>.05)leverCb(pull);else pull=0}};
addEventListener('pointerup',up);addEventListener('pointercancel',()=>{holdCb?.up();pulling=null;pull=0;tilt=0});
document.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});addEventListener('contextmenu',e=>e.preventDefault());
const menuOpen=()=>!document.getElementById('menu').hidden;
addEventListener('keydown',e=>{if(e.repeat)return;if(e.code==='Escape'&&G.phase!=='title'&&G.phase!=='menu'){menu(!menuOpen());return}if(menuOpen())return;
 if(fever&&/^Arrow(Left|Right)$/.test(e.code)){tilt=keyTilt=e.code==='ArrowLeft'?-1:1;return}
 const n=e.code==='Enter'?1:+(/^(?:Digit|Numpad)([1-9])$/.exec(e.code)||[])[1],bs=buttons.slice().sort((a,b)=>b.y-a.y);if(n&&bs[n-1]){e.preventDefault();unlock();bs[n-1].fn();return}
 if(e.code!=='Space')return;e.preventDefault();if(holdCb){unlock();holdCb.down();addEventListener('keyup',()=>holdCb?.up(),{once:true})}else if(tapCb)tapCb();else if(G.phase==='aim'&&leverCb){unlock();const t0=performance.now();const f=()=>{pull=Math.min(1,(performance.now()-t0)/1100)};const iv=setInterval(f,16);addEventListener('keyup',()=>{clearInterval(iv);if(leverCb&&pull>.05)leverCb(pull)},{once:true})}});
addEventListener('keyup',e=>{if(/^Arrow/.test(e.code))tilt=keyTilt=0});
addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const p=toWorld(e);canvas.style.cursor=buttons.some(b=>Math.abs(p.x-b.x)<b.w/2+12&&Math.abs(p.y-b.y)<b.h/2+12)?'pointer':''});
const menuEl=document.getElementById('menu'),sndB=document.getElementById('snd'),gyB=document.getElementById('gy'),gyT=()=>{gyB.hidden=!gyro.has;gyB.textContent=gyro.on()?'體感：開':'體感：關'};
gyB.onclick=async()=>{if(gyro.on())gyro.set('off');else await gyro.request();gyT()};
function menu(on){paused=on;gyT();{const q=R.stall(G.stall),u=R.RULES[q.r],c=R.combos(G.parts).map(k=>R.COMBOS[k].n+'：'+R.COMBOS[k].s);document.getElementById('rule').innerHTML=tx([u?q.n+'：'+u.s:'',...c].filter(Boolean).join('<br>'))}menuEl.hidden=!on;sndB.textContent=snd.on?'聲音：開':'聲音：關';if(on)duck(.25);else duck(1)}
document.getElementById('go').onclick=()=>menu(false);sndB.onclick=()=>{toggle();sndB.textContent=snd.on?'聲音：開':'聲音：關'};
document.getElementById('re').onclick=()=>{save=null;store();location.reload()};
addEventListener('visibilitychange',()=>{if(document.hidden&&G.phase!=='title')menu(true)});

// ---- 版面 ----
const covers=[],FOOT=180,HEAD=18;                               // 檯面下方留給發射拉桿的高度
function fit(){const w=innerWidth,h=innerHeight;gl.setPixelRatio(dpr);gl.setSize(w,h,false);const k=Math.min(w/1024,h/(1824+FOOT+HEAD));view.k=k;view.w=w/k;view.h=h/k;const ex=view.h-1824;view.cy=912+HEAD+(ex-FOOT-HEAD)*.35-view.h/2;view.D=view.h/2/Math.tan(FOV/2*Math.PI/180);
 cam.aspect=w/h;cam.near=view.D*.2;cam.far=view.D*3;cam.updateProjectionMatrix();fx.m.uniforms.px.value=ff.m.uniforms.px.value=MX?1/MX.p:k*dpr;
 const s=Math.max(view.w/1024,view.h/1824)*(1+500/view.D)*1.06;street.scale.setScalar(s);street.position.y=view.cy;over.scale.set(view.w*1.3,view.h*1.3,1);over.position.y=view.cy;flash.scale.set(view.w*1.3,view.h*1.3,1);flash.position.y=view.cy;
 curtains.forEach((m,i)=>{m.scale.set(view.w*.53,view.h*1.06,900);m.position.set((i?1:-1)*view.w*.26,view.cy,120*.0+60)});covers.forEach(f=>f())}
addEventListener('resize',fit);
// 整頁的圖：手機上填滿畫面；寬螢幕改成照高度放，標題才不會被切掉
const fill=()=>{const a=view.w/1024,b=view.h/1824;return a>b*1.15?b:Math.max(a,b)};
const side=makeSide({theme,R,tx,view,keys:matchMedia('(hover:hover)').matches,icon:t=>{const i=DEF(t).i;return i<5?[IM('parts'),i]:[IM('parts2'),i-5]}});covers.push(side.fit);
let sideT=0;const sideTick=()=>{if(sideT++%6)return;side.tick({on:G.phase!=='title',stall:G.stall,score:G.score,left:G.left,total:G.total,best:Math.max(best,G.total),parts:G.parts,foes:G.foes})};

// ---- 每格更新 ----
let skip=0,last=0,acc=0,slow=0,clock=0;const e3=V3(1,1,1);
function frameLoop(now){requestAnimationFrame(frameLoop);let raw=(now-last)/1000;last=now;if(raw>.25||raw<=0)raw=1/60;step(raw)}
function step(raw){const dt=Math.min(raw,.05);
 if(raw>.022){if(++slow>90&&dpr>1){dpr=Math.max(1,dpr-.25);slow=0;fit()}}else slow=Math.max(0,slow-1);
 if(!paused){if(fever&&!pulling&&!keyTilt&&gyro.ok())tilt=gyro.value();clock+=dt;curT.value=clock;tick(dt);
  if(table){table.tilt=lerp(table.tilt,tilt,1-Math.exp(-dt*9));acc+=dt*timeScale;while(acc>=1/120){acc-=1/120;for(const e of table.step(1/120))onHit(e);
    for(const b of[...table.balls]){if(b.split){while(b.split-->0)table.split(b);b.split=0;ff.burst(X(b.x),Y(b.y),12,600,[[1,.7,.8],HOT],{k:1,s:36})}if(b.dead)table.kill(b)}}}
  draw(dt);sideTick();fx.tick(dt);ff.tick(dt);if(MX){MX.name(R.stall(G.stall).n);MX.tick(clock,k=>k==='title'?title.visible:k==='reel'?unit.visible:k==='sign'?signG.visible:true)}}
 if(!self.__g?.fast||++skip%30===0)paint()}
// 三層：街景、裁切在框內的捲動檯面、其他
const P3=V3(0,0,0);function paint(){if(MX)return MX.paint(Y(178),Y(1612));cam.updateMatrixWorld();world.updateMatrixWorld();gl.autoClear=false;gl.setScissorTest(false);gl.clear();cam.layers.set(1);gl.render(scene,cam);
 const h=innerHeight,py=y=>(1-world.localToWorld(P3.set(0,Y(y),0)).project(cam).y)/2*h,a=py(160),b=py(1626);gl.setScissor(0,h-b,innerWidth,Math.max(1,b-a));gl.setScissorTest(true);cam.layers.set(2);gl.render(scene,cam);gl.setScissorTest(false);cam.layers.set(0);gl.render(scene,cam)}
// 鏡頭：瞄準時看上面，射完跟著最低的那顆往下
function follow(dt){const L=table?table.balls.filter(b=>!b.dead):[];camHold-=dt;topHold-=dt;let to=sc,k=6.5;
 if(camTo!=null)to=camTo;else if(G.phase==='title'||G.phase==='menu')to=0;
 else if(fever){L.forEach(b=>fever.cam=Math.max(fever.cam,b.y-900));to=fever.cam}
 else if(G.phase==='fever')to=0;
 else if(G.phase==='aim'&&(pulling||topHold>0||!L.length&&camHold<=0)){to=0;k=9}
 else if(L.length&&camHold<=0){const b=L.reduce((a,c)=>c.y>a.y?c:a);to=b.y+b.body.getLinearVelocity().y*10-860}
 else if(L.length===0||camHold>0)to=sc;
 if(sc>420&&G.phase==='aim'&&!starHint)tip.fade=arrow.fade=0;to=Math.max(0,Math.min(EXT,to));sc+=(to-sc)*(1-Math.exp(-dt*k));field.position.y=sc;
 if(stripD){stripD=false;strip.redraw()}const o=Math.max(0,Math.min(1,(EXT-260-sc)/240))*(G.phase==='aim'||G.phase==='fly'?1:0);strip.material.opacity=lerp(strip.material.opacity,o,1-Math.exp(-dt*12));strip.visible=strip.material.opacity>.01}
function draw(dt){follow(dt);if(ringG?.visible)ringTick(dt);duel?.tick(dt);
 const al=acc*120;let n=0,pl=0;for(const b of table?table.balls:[]){const x=X(lerp(b.px,b.x,al)),y=Y(lerp(b.py,b.y,al)),z=b.fly>0?1+.5*Math.sin(Math.PI*b.fly/.62):1;ballM.setMatrixAt(n,M4.makeScale(z,z,z).setPosition(x,y,20));ballSh.setMatrixAt(n,M4.makeTranslation(x+12*z*z,y-22*z*z,1));ballM.setColorAt(n,b.lit?col.setRGB(2.2,.85,.3):col.setRGB(1,1,1));n++;
  if(MX)MX.mark(b,x,y,z,b.lit,clock);else ff.add(x,y,14,0,0,fever?.16:.24,fever?50:62,b.lit?[1,.45,.12]:fever?GOLD:[.9,.92,1],fever?.5:.34);if(b.lit&&!fever)ff.add(x+rand(-14,14),y+rand(0,20),24,rand(-30,30),rand(60,220),.4,rand(40,80),pick([HOT,[1,.4,.1],GOLD]),.8);
  if(b.plus&&pl<plusL.length){const m=plusL[pl++];if(m.v!==b.plus){m.v=b.plus;m.redraw(b.plus)}m.visible=true;m.position.set(x,y+58,40)}
  if(n===1&&!fever){over.material.uniforms.h.value.set(x,y+sc)}}
 while(pl<plusL.length)plusL[pl++].visible=false;if(ballM.instanceColor)ballM.instanceColor.needsUpdate=true;partM.forEach((m,i)=>{m.dim=parts[i]?.used>=(parts[i]?.t==='pig'?parts[i].lv:1)?.5:1});
 ballM.count=ballSh.count=n;ballM.instanceMatrix.needsUpdate=ballSh.instanceMatrix.needsUpdate=true;
 let ch=false;for(let i=0;i<pinM.count;i++)if(pinHot[i]>0){pinHot[i]=Math.max(0,pinHot[i]-dt*3.2);const h=pinHot[i];pinM.setColorAt(i,col.setRGB(1+h*3,1+h*2.6,1+h*1.6));ch=true}if(ch)pinM.instanceColor.needsUpdate=true;
 gateM.hit=Math.max(0,gateM.hit-dt*1.6);gateM.scale.setScalar(1+.10*gateM.hit*Math.sin(gateM.hit*16));gateGlow.material.opacity=Math.max(gateM.hit,.10+.07*Math.sin(clock*2.4));holdM.forEach((h,i)=>{h.g.material.opacity=h.red?.5+.35*Math.sin(clock*8+i):0});if(G.streak)streakL.material.opacity=.82+.18*Math.sin(clock*7);
 partM.forEach(m=>{m.hit=Math.max(0,m.hit-dt*3.4);m.scale.setScalar(1+.24*m.hit*Math.sin(m.hit*9+1.5));const v=(m.dim||1)*(1+m.hit*.8);m.material.color.setRGB(v,v,v)});
 cellGlow.forEach((g,k)=>{g.hot=Math.max(0,(g.hot||0)-dt*2);const f=fever?.hot.includes(k)?.75+.25*Math.sin(clock*11):0;g.material.opacity=Math.max(g.hot*.9,f);const b=beams[k].material;b.opacity=lerp(b.opacity,f*.8,1-Math.exp(-dt*9))});
 const fo=1-Math.exp(-dt*5),bt=fever?beatAt(clock):0;strings.forEach(m=>{m.lv=lerp(m.lv||0,fever?1:G.streak?.5:0,fo);m.material.opacity=m.lv*(fever?.3+.7*Math.exp(-3.2*((bt+(m.i%2)*.5)%1)):.62)});
 minis.forEach((r,i)=>{r.v=lerp(r.v,G.phase!=='slot'&&!fever&&table?.balls.length?3.2:.35,1-Math.exp(-dt*3));r.o+=r.v*dt;r.u.o.value=r.o;r.u.b.value=Math.min(.8,Math.max(0,r.v-2.5)*.06)});
 bigs.forEach(r=>{if(!r.lock){r.o+=r.v*dt;r.u.b.value=r.v>3?Math.min(1.7,r.v*.05):0}r.u.o.value=r.o});
 winGlow.forEach((w,i)=>{w.t=unit.visible?w.t||0:0;w.material.opacity=lerp(w.material.opacity,w.t*(.42+.16*Math.sin(clock*10+i)),1-Math.exp(-dt*12))});
 if(unit.kick>0){unit.kick=Math.max(0,unit.kick-dt*9);unit.position.x=Math.sin(clock*60)*4*unit.kick}
 if(fever){fever.t+=dt;if(fever.dirty){fever.dirty=false;plate.redraw(fever.sum);plate.pop=.8}lamps.forEach((l,i)=>l.k=.45+1.15*Math.exp(-3*((bt+(i%2)*.5)%1)));if(Math.random()<dt*18)fx.add(rand(-500,500),Y(rand(180,1300)),20,0,-60,.7,rand(30,70),pick(theme.confetti),.8,1)}
 plate.pop=Math.max(0,(plate.pop||0)-dt*5);plate.scale.setScalar(1+.12*plate.pop);drawLamps();
 const pk=pull*78+knobAuto;const ky=KY+pk*2.05;knob.position.set(X(KX),Y(ky),26);const s0=ky+85,s1=Math.max(s0+24,1925);spring.scale.set(1.5,(s1-s0)/220,1);spring.position.set(X(KX),Y((s0+s1)/2),20);if(spinB.visible)drawSpin();spring.visible=true;if(G.phase==='aim')laneBall.position.set(X(978),Y(1590+pull*24),20);
 const v0=shotV(pull);aimDots.forEach((d,i)=>{const t=.03+i*.045,x=B.sx-v0*t*100,y=B.sy+(.3*t+GRAV/2*t*t)*100;d.material.opacity=G.phase==='aim'&&pull>.05&&x>40?.85*(1-i/11):0;d.position.set(X(x),Y(y),16)});
 for(const o of[tip,arrow])o.material.opacity=lerp(o.material.opacity,o.fade||0,1-Math.exp(-dt*11));arrow.position.x=X(KX);arrow.position.y=Y(1735)-34*(.5+.5*Math.sin(clock*6));
 shake=calm?0:Math.max(0,shake-dt*shake*7-dt*4);const D=view.D*(1-camPush);
 const cy=G.phase==='slot'||G.phase==='fever'?Math.max(camY,camPush*view.h/2):camY;   // 推近時讓上緣不動，資訊列才不會被切掉
 cam.position.set((Math.random()-.5)*shake,view.cy+cy+(Math.random()-.5)*shake,D);cam.rotation.set(0,0,0);const tl=table?table.tilt:0;world.rotation.set(0,tl*.10,-tl*.035);
 street.position.x=-tl*40+Math.sin(clock*.3)*6}

// ---- 標題 ----
resetTiles();fresh();fit();
const title=plane(tex.title,1024,MX?tex.title.image.height*MX.p:1824,{ro:22,z:250});covers.push(()=>{const s=fill()*(1-250/view.D)*1.02;title.base=MX?1:s;title.scale.setScalar(title.base);title.position.set(0,view.cy,250)});fit();
MX?.init({gl,scene,cam,world,view,v3:V3(0,0,0)});
unit.visible=true;curtains.forEach(m=>m.visible=true);Object.values(words).forEach(m=>m.visible=true);signG.visible=true;cam.layers.enableAll();gl.compile(scene,cam);Object.values(tex).forEach(t=>gl.initTexture(t));paint();unit.visible=false;curtains.forEach(m=>m.visible=false);Object.values(words).forEach(m=>m.visible=false);signG.visible=false;
self.__g={MX,theme,ringRun:()=>ringG,gyro,G,words,step,table:()=>table,launch:p=>leverCb?.(p),buttons,view,fx,lamps,get tap(){return tapCb},get hold(){return holdCb},setLamps(n){G.lamps=n;lamps.forEach((l,i)=>l.k=i<n?1:0)},info:()=>gl.info.render,pause(v){paused=v},draw(){paint()},get sc(){return sc},parts:()=>parts};
requestAnimationFrame(t=>{last=t;frameLoop(t)});say.remove();
if(!new URLSearchParams(location.search).has('manual'))0;
const yb=()=>view.cy-view.h*.36;
const opts=save?[['繼續 · '+R.stall(save.stall).n,yb()+75,520],['從頭開始',yb()-60,400]]:[['開始擺攤',yb(),540]];
for(const o of[0])covers.push(()=>buttons.forEach((b,i)=>{if(G.phase==='title'){b.y=b.m.position.y=save?yb()+(i?-60:75):yb()}}));
const c=await choose(opts);buttons.length=0;if(gyro.ask())await inClick(gyro.request);
{ // 進場：鏡頭衝進檯子裡，標題和檯面在同一個動作中接起來
 const run=save&&c===0?save:null;if(!run){save=null;store()}fresh(run?{...run}:undefined);S.whoosh();S.lever();music('stall',.6);
 const fy=(.5-theme.focus[1])*1824;for(let i=0;i<70;i++){const a=rand(0,6.283),r=rand(60,260);wait(rand(0,.5)).then(()=>fx.add(Math.cos(a)*r,Math.sin(a)*r,60,Math.cos(a)*rand(700,1900),Math.sin(a)*rand(700,1900),.8,rand(40,130),pick([GOLD,HOT,[1,.5,.25]]),.9))}
 fx.o.renderOrder=23;tween(1.05,k=>{const s=title.base*(1+1.5*k);title.scale.setScalar(s);title.position.y=view.cy*(1)-fy*s*k},ease.io);tween(1.05,k=>world.scale.setScalar(lerp(.62,1,k)),ease.io);
 await wait(.42);await tween(.5,k=>title.material.opacity=1-k,ease.io);title.visible=false;scene.remove(title);await wait(.15);fx.o.renderOrder=6;ring(0,0,1100,.6);S.land()}
game();
