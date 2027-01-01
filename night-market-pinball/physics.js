// 物理：planck（Box2D 的 JavaScript 版）。座標用檯面圖的像素，y 向下；100 px = 1 公尺
const S=100;
export const EXT=1400,GRAV=27;                           // 檯面比一個螢幕多出的高度、重力
export const B={L:26,R:936,TOP:196,DIV:1352+EXT,LAND:1430+EXT,W:1024,r:40,pin:11,part:78,sx:836,sy:248};
export const DIV=[180,341,495,648,799],CELL=[101,261,418,572,724,870];
export const SOCK=[[330,760],[660,1040],[250,1330],[700,1610],[330,1890],[660,2170],[400,2440]];
export const shotV=p=>1.5+p*19.5;                        // 拉桿 0 到 1 → 出口速度
// 零件的位置：橡皮筋球塞住分數最低的格子，其他依序裝上插座
export function place(ts,pts){const o=[],low=pts.map((v,i)=>[v,i]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);let s=0,r=0,m=SOCK.length-1;
 for(const t of ts){if(t==='rubber'){if(r<2){const k=low[r++][1];o.push({t,x:CELL[k],y:B.DIV+6,cell:k})}else o.push({t,off:1,x:0,y:-999})}else if(t==='magnet'&&m>=s)o.push({t,x:SOCK[m][0],y:SOCK[m--][1]});else o.push(s<=m?{t,x:SOCK[s][0],y:SOCK[s++][1]}:{t,off:1,x:0,y:-999})}
 return o}
export function pinLayout(parts){const o=[];
 for(let j=0;j<16;j++){const y=436+j*140;for(const x of j%2?DIV:[40,...CELL.slice(1,5),920]){
  if(parts.some(p=>!p.off&&p.cell==null&&Math.hypot(p.x-x,p.y-y)<B.part+B.pin+B.r*2+6))continue;o.push([x,y])}}
 return o}
export function makeTable(P,parts,gold=3){
 const V=(x,y)=>P.Vec2(x/S,y/S),w=new P.World({gravity:P.Vec2(0,GRAV)}),g=w.createBody(),balls=[];let ev=[];
 const pins=pinLayout(parts),capMax=60*parts.filter(p=>p.t==='cap').length;
 pins.forEach((p,i)=>g.createFixture(P.Circle(V(...p),B.pin/S),{restitution:.4,friction:.05}).setUserData({k:'pin',i}));
 parts.forEach((p,i)=>{if(!p.off)g.createFixture(P.Circle(V(p.x,p.y),(p.cell!=null?66:B.part)/S),{restitution:{cap:.95,rubber:.7,magnet:0}[p.t]??.55}).setUserData({k:'part',i,t:p.t})});
 const line=(...q)=>{for(let i=0;i+3<q.length;i+=2)g.createFixture(P.Edge(V(q[i],q[i+1]),V(q[i+2],q[i+3])),{restitution:.35,friction:.05}).setUserData({k:'wall'})};
 const F=1600+EXT;line(B.L,F,B.L,B.TOP,820,B.TOP,885,216,922,262,B.R,330,B.R,F);
 for(const x of DIV){g.createFixture(P.Circle(V(x,B.DIV),8/S),{restitution:.25}).setUserData({k:'wall'});line(x-7,B.DIV,x-7,F);line(x+7,B.DIV,x+7,F)}
 w.on('begin-contact',c=>{let a=c.getFixtureA(),b=c.getFixtureB();if(a.getUserData()?.k==='ball')[a,b]=[b,a];
  const u=a.getUserData(),q=b.getUserData();if(q?.k!=='ball'||!u)return;if(u.k==='ball'){return}
  const v=b.getBody().getLinearVelocity();ev.push({...u,ball:q.b,v:Math.hypot(v.x,v.y)})});
 const T={w,balls,pins,parts,tilt:0,
  add(x,y,vx,vy,o={}){const body=w.createBody({type:'dynamic',position:V(x,y),bullet:true,linearVelocity:P.Vec2(vx,vy)}),b={body,x,y,px:x,py:y,t:0,slow:0,plus:0,lit:0,...o};
   body.createFixture(P.Circle(B.r/S),{density:1,restitution:.42,friction:.05,filterGroupIndex:o.ghost?-1:0}).setUserData({k:'ball',b});balls.push(b);return b},
  shoot(p,o){return T.add(B.sx,B.sy,-shotV(p),.3,o)},
  kill(b){w.destroyBody(b.body);balls.splice(balls.indexOf(b),1)},
  step(dt){ev=[];w.setGravity(P.Vec2(T.tilt*14,GRAV));
   for(const b of balls)if(b.hold>0){b.hold-=dt;b.body.setLinearVelocity(P.Vec2(0,0));b.body.setGravityScale(0);
     if(b.hold<=0){b.body.setGravityScale(1);const q=.62,dx=(CELL[gold]-b.x)/S,dy=(B.DIV+30-b.y)/S;b.fly=q;b.body.getFixtureList().setSensor(true);b.body.setLinearVelocity(P.Vec2(dx/q,dy/q-GRAV*q/2));ev.push({k:'throw',ball:b})}}
   for(const b of balls)if(b.fly>0&&(b.fly-=dt)<=0){b.fly=0;b.body.getFixtureList().setSensor(false);b.body.setLinearVelocity(P.Vec2(0,6))}
   w.step(dt,6,3);
   const out=[];for(const b of balls)if(b.kick){const v=b.body.getLinearVelocity();b.body.setLinearVelocity(P.Vec2(b.kick*(5+Math.random()*3),Math.min(v.y,-7)));b.kick=0}
   for(const e of ev){const b=e.ball;if(b.fly>0&&e.k!=='throw')continue;if(e.k!=='part'){out.push(e);continue}
    // 零件效果。同一個零件對同一顆彈珠短時間內只算一次
    const c=(b.cd=b.cd||{});if(b.t-(c[e.i]??-9)<.25)continue;c[e.i]=b.t;e.fx=null;
    if(!b.ghost){const u=b.u||(b.u={}),one=!u[e.i];                  // 同一個零件對同一顆彈珠只作用一次，兩個就能疊加
     if(e.t==='lantern'&&one){u[e.i]=1;b.lit++;e.fx='lit'}
     if(e.t==='cap'&&b.plus<capMax){b.plus+=20;e.fx='plus'}
     if(e.t==='mochi'&&one){u[e.i]=1;b.split=1;e.fx='split'}
     if(e.t==='magnet'&&!parts[e.i].used){parts[e.i].used=1;b.hold=.6;e.fx='hold'}}
    if(e.t==='rubber'){e.fx='bounce';b.kick=parts[e.i].x<480?1:-1}
    out.push(e)}
   for(const b of balls){const c=b.body.getPosition(),v=b.body.getLinearVelocity();b.px=b.x;b.py=b.y;b.x=c.x*S;b.y=c.y*S;b.t+=dt;
    b.slow=!(b.hold>0)&&Math.hypot(v.x,v.y)<.6?b.slow+dt:0;
    if(b.slow>.3){b.slow=0;b.body.applyLinearImpulse(P.Vec2((Math.random()-.5)*6*b.body.getMass(),-2*b.body.getMass()),c,true)}
    if(b.y>B.LAND&&!b.done){b.done=true;let k=0;while(k<5&&b.x>DIV[k])k++;out.push({k:'land',cell:k,ball:b})}}
   return out},
  split(b){return T.add(b.x,b.y-4,(Math.random()<.5?-1:1)*(2+Math.random()*3),-5,{clone:1,u:{...b.u},lit:b.lit,plus:b.plus,hits:b.hits})}};
 return T}
