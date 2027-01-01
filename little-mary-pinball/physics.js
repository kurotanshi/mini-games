// 物理：planck（Box2D 的 JavaScript 版）。座標用檯面圖的像素，y 向下；100 px = 1 公尺
const S=100;
export const EXT=1400,GRAV=27;                           // 檯面比一個螢幕多出的高度、重力
export const B={L:26,R:936,TOP:196,DIV:1352+EXT,LAND:1430+EXT,W:1024,r:40,pin:11,part:54,sx:836,sy:248};
export const DIV=[180,341,495,648,799],CELL=[101,261,418,572,724,870];
export const GATE={x:491,y:1466,w:62,h:74,r:108};           // 中央入賞口：兩根柱子夾住的通道，彈珠穿過去就算入賞
export const shotV=p=>1.5+p*19.5;                        // 拉桿 0 到 1 → 出口速度
export const RAD={},rad=t=>RAD[t]??B.part;                     // 零件都一樣大（B.part）；要單獨改某一種就寫在 RAD
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
// 零件的位置：list 裡重複的是等級（lv），檯面上每種只放一個。橡皮筋球塞住分數最低的格子，其他隨機擺。同一個 seed 位置一樣；零件和牆、零件彼此之間都留得下一顆彈珠
export function place(list,pts,seed=Math.random()*1e9|0){const ts=[...new Set(list)],o=[],R=rng(seed),low=pts.map((v,i)=>[v,i]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);let c=0;const W=B.r*2+16;
 for(const t of ts){const r=rad(t);if(t==='rubber'){if(c<2){const k=low[c++][1];o.push({t,r,x:CELL[k],y:B.DIV+6,cell:k})}else o.push({t,r,off:1,x:0,y:-999});continue}
  const x0=B.L+W+r,x1=B.R-W-r,y0=t==='magnet'?1500:640,y1=2500;let best=null,bv=-1e9;
  for(let n=0;n<60;n++){const x=x0+R()*(x1-x0),y=y0+R()*(y1-y0),gap=Math.min(260,Math.hypot(GATE.x-x,GATE.y-y)-GATE.r-r+60,...o.filter(p=>p.cell==null&&!p.off).map(p=>Math.hypot(p.x-x,p.y-y)-p.r-r));if(gap>bv){bv=gap;best={t,r,x:Math.round(x),y:Math.round(y)}}if(gap>=170)break}
  o.push(best)}
 o.forEach(p=>p.lv=list.filter(t=>t===p.t).length);return o}   // 干擾物也放在 list 裡，hp 由呼叫的人填
export function pinLayout(parts){const o=[];
 for(let j=0;j<16;j++){const y=436+j*140;for(const x of j%2?DIV:[40,...CELL.slice(1,5),920]){
  if(Math.hypot(GATE.x-x,GATE.y-y)<GATE.r+B.pin+B.r*2)continue;if(parts.some(p=>!p.off&&p.cell==null&&Math.hypot(p.x-x,p.y-y)<p.r+B.pin+B.r*2+6))continue;o.push([x,y])}}
 return o}
export function makeTable(P,parts,gold=3,combo=[]){
 const C=Object.fromEntries(combo.map(k=>[k,1]));
 const V=(x,y)=>P.Vec2(x/S,y/S),w=new P.World({gravity:P.Vec2(0,GRAV)}),g=w.createBody(),balls=[];let ev=[];
 const pins=pinLayout(parts),capMax=60*(parts.find(p=>p.t==='cap')?.lv||0);
 pins.forEach((p,i)=>g.createFixture(P.Circle(V(...p),B.pin/S),{restitution:.4,friction:.05}).setUserData({k:'pin',i}));
 const fix=parts.map((p,i)=>{if(!p.off&&!p.dead){const f=g.createFixture(P.Circle(V(p.x,p.y),p.r/S),{restitution:{cap:.95,rubber:.7,magnet:0}[p.t]??.55});f.setUserData({k:'part',i,t:p.t,lv:p.lv||1});return f}});
 for(const d of[-1,1]){const x=GATE.x+d*(GATE.w+11);g.createFixture(P.Box(11/S,GATE.h/S,V(x,GATE.y),0),{restitution:.3,friction:.02}).setUserData({k:'wall'});for(const y of[-1,1])g.createFixture(P.Circle(V(x,GATE.y+y*GATE.h),13/S),{restitution:.4,friction:.02}).setUserData({k:'wall'})}
 const line=(...q)=>{for(let i=0;i+3<q.length;i+=2)g.createFixture(P.Edge(V(q[i],q[i+1]),V(q[i+2],q[i+3])),{restitution:.35,friction:.05}).setUserData({k:'wall'})};
 const F=1600+EXT;line(B.L,F,B.L,B.TOP,820,B.TOP,885,216,922,262,B.R,330,B.R,F);
 for(const x of DIV){g.createFixture(P.Circle(V(x,B.DIV),8/S),{restitution:.25}).setUserData({k:'wall'});line(x-7,B.DIV,x-7,F);line(x+7,B.DIV,x+7,F)}
 w.on('begin-contact',c=>{let a=c.getFixtureA(),b=c.getFixtureB();if(a.getUserData()?.k==='ball')[a,b]=[b,a];
  const u=a.getUserData(),q=b.getUserData();if(q?.k!=='ball'||!u)return;if(u.k==='ball'){return}
  const v=b.getBody().getLinearVelocity();ev.push({...u,ball:q.b,v:Math.hypot(v.x,v.y)})});
 const more=(b,n)=>{n=Math.min(n,capMax-b.cap);b.cap+=n;b.plus+=n},twin=[],send=(b,q,c=T.gold)=>{b.fly=q;b.sent=c===T.gold?1:2;b.body.getFixtureList().setSensor(true);b.body.setLinearVelocity(P.Vec2((CELL[c]-b.x)/S/q,(B.DIV+30-b.y)/S/q-GRAV*q/2))};   // 拋進最高分格
 const T={w,balls,pins,parts,tilt:0,gold,low:0,
  add(x,y,vx,vy,o={}){const body=w.createBody({type:'dynamic',position:V(x,y),bullet:true,linearVelocity:P.Vec2(vx,vy)}),b={body,x,y,px:x,py:y,t:0,slow:0,plus:0,cap:0,lit:0,...o};
   body.createFixture(P.Circle(B.r/S),{density:1,restitution:.42,friction:.05,filterGroupIndex:o.ghost?-1:0}).setUserData({k:'ball',b});balls.push(b);return b},
  shoot(p,o){return T.add(B.sx,B.sy,-shotV(p),.3,o)},
  kill(b){w.destroyBody(b.body);balls.splice(balls.indexOf(b),1)},
  step(dt){ev=[];w.setGravity(P.Vec2(T.tilt*14,GRAV));
   for(const b of balls)if(b.hold>0){b.hold-=dt;b.body.setLinearVelocity(P.Vec2(0,0));b.body.setGravityScale(0);
     if(b.hold<=0){b.body.setGravityScale(1);const bad=b.bad;b.bad=0;send(b,.62,bad?T.low:T.gold);ev.push({k:'throw',ball:b,bad});if(C.twin&&!b.twin&&!bad)twin.push(b)}}
   for(const b of twin.splice(0)){b.twin=1;const c=T.split(b);c.twin=1;send(c,.78);ev.push({k:'combo',c:'twin',ball:c})}
   for(const b of balls)if(b.fly>0&&(b.fly-=dt)<=0){b.fly=0;b.body.getFixtureList().setSensor(false);b.body.setLinearVelocity(P.Vec2(0,6))}
   w.step(dt,6,3);
   const out=[];for(const b of balls)if(b.kick===2){b.kick=0;send(b,.7)}else if(b.kick===3){b.kick=0;b.body.setLinearVelocity(P.Vec2((Math.random()-.5)*9,-20))}else if(b.kick){const v=b.body.getLinearVelocity();b.body.setLinearVelocity(P.Vec2(b.kick*(5+Math.random()*3),Math.min(v.y,-7)));b.kick=0}
   for(const e of ev){const b=e.ball;if(b.fly>0&&e.k!=='throw'&&e.k!=='combo')continue;if(e.k!=='part'){out.push(e);continue}
    // 零件效果。同一個零件對同一顆彈珠短時間內只算一次
    const c=(b.cd=b.cd||{});if(b.t-(c[e.i]??-9)<.25)continue;c[e.i]=b.t;e.fx=null;const p=parts[e.i];if(p.dead)continue;
    if(p.hp>0&&!b.ghost){                                           // 干擾物：最後一下直接打掉，不再吃虧
     if(--p.hp<=0){p.dead=1;g.destroyFixture(fix[e.i]);e.fx='broke'}else if(p.t==='bomb'){b.plus-=30;e.fx='minus'}else if(!(b.hold>0)){b.hold=.6;b.bad=1;e.fx='suck'}
     out.push(e);continue}
    if(!b.ghost){const u=b.u||(b.u={}),one=!u[e.i];                  // 同一個零件對同一顆彈珠只作用一次，二級效果更強
     if(e.t==='lantern'&&one){u[e.i]=1;b.lit+=e.lv;e.fx='lit'}
     if(e.t==='cap'&&b.cap<capMax){more(b,20*e.lv);e.fx='plus'}
     if(e.t==='mochi'&&one){u[e.i]=1;b.split=e.lv;e.fx='split';if(C.fire&&b.lit<3){b.lit++;e.combo='fire'}}
     if(e.t==='star'&&one){u[e.i]=1;b.bar=(b.bar||0)+e.lv;e.fx='bar'}
     if(e.t==='pig'&&(p.used||0)<e.lv&&one){u[e.i]=1;p.used=(p.used||0)+1;e.fx='coin'}
     if(e.t==='spring'&&(u[e.i]||0)<e.lv){u[e.i]=(u[e.i]||0)+1;b.kick=3;b.plus+=40;e.fx='spring';if(C.volt&&b.lit<3){b.lit++;e.combo='volt'}}
     if(e.t==='magnet'&&!parts[e.i].used&&!(b.hold>0)){parts[e.i].used=1;b.hold=.6;e.fx='hold'}}
    if(e.t==='rubber'){e.fx='bounce';if(!b.ghost){const u=b.u||(b.u={});if(C.soda&&b.cap<capMax){more(b,20);e.combo='soda'}if(C.pound&&!u['p'+e.i]&&balls.length<14){u['p'+e.i]=1;b.split=1;e.combo='pound'}}b.kick=e.lv>1&&!b.ghost?2:parts[e.i].x<480?1:-1}
    out.push(e)}
   for(const b of balls){const c=b.body.getPosition(),v=b.body.getLinearVelocity();b.px=b.x;b.py=b.y;b.x=c.x*S;b.y=c.y*S;b.t+=dt;if(!b.gate&&b.py<GATE.y+20&&b.y>=GATE.y+20&&Math.abs(b.x-GATE.x)<GATE.w&&!(b.fly>0)){b.gate=1;out.push({k:'gate',ball:b})}
    b.slow=!(b.hold>0)&&Math.hypot(v.x,v.y)<.6?b.slow+dt:0;
    if(b.slow>.3){b.slow=0;b.body.applyLinearImpulse(P.Vec2((Math.random()-.5)*6*b.body.getMass(),-2*b.body.getMass()),c,true)}
    if(b.y>B.LAND&&!b.done){b.done=true;let k=0;while(k<5&&b.x>DIV[k])k++;out.push({k:'land',cell:k,ball:b})}}
   return out},
  split(b){return T.add(b.x,b.y-4,(Math.random()<.5?-1:1)*(2+Math.random()*3),-5,{clone:1,u:{...b.u},lit:b.lit,plus:b.plus,cap:b.cap,bar:b.bar,gate:b.gate,hits:b.hits})}};
 return T}
