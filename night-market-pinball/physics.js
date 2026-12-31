// 物理：planck（Box2D 的 JavaScript 版）。座標用檯面圖的像素，y 向下；100 px = 1 公尺
const S=100;
export const B={L:26,R:936,TOP:196,DIV:1352,LAND:1430,W:1024,H:1824,r:21,pin:9,lane:978};
export const DIV=[180,341,495,648,799],CELL=[101,261,418,572,724,870];
export const SOCK=[[245,618],[690,830],[470,512],[330,1010],[648,1130],[815,590],[150,930]];
export function pinLayout(parts){const o=[];
 for(let j=0;j<9;j++){const y=402+j*104;for(let i=0;i<9;i++){const x=88+i*112+(j%2?-50:6);if(x<56||x>B.R-44)continue;
  if(parts.some(p=>Math.hypot(p.x-x,p.y-y)<118))continue;o.push([x,y])}}
 return o}
export function makeTable(P,parts){
 const V=(x,y)=>P.Vec2(x/S,y/S),w=new P.World({gravity:P.Vec2(0,16)}),g=w.createBody(),balls=[];let ev=[];
 const pins=pinLayout(parts);
 pins.forEach((p,i)=>g.createFixture(P.Circle(V(...p),B.pin/S),{restitution:.42,friction:.05}).setUserData({k:'pin',i}));
 parts.forEach((p,i)=>g.createFixture(P.Circle(V(p.x,p.y),62/S),{restitution:{cap:.9,rubber:1.05,magnet:.2}[p.t]??.6}).setUserData({k:'part',i,t:p.t}));
 const line=(...q)=>{for(let i=0;i+3<q.length;i+=2)g.createFixture(P.Edge(V(q[i],q[i+1]),V(q[i+2],q[i+3])),{restitution:.35,friction:.05}).setUserData({k:'wall'})};
 line(B.L,1600,B.L,B.TOP,820,B.TOP,885,216,922,262,B.R,330,B.R,1600);
 for(const x of DIV){g.createFixture(P.Circle(V(x,B.DIV),8/S),{restitution:.25}).setUserData({k:'wall'});line(x-7,B.DIV,x-7,1600);line(x+7,B.DIV,x+7,1600)}
 w.on('begin-contact',c=>{let a=c.getFixtureA(),b=c.getFixtureB();if(a.getUserData()?.k==='ball')[a,b]=[b,a];
  const u=a.getUserData(),q=b.getUserData();if(q?.k!=='ball'||!u)return;if(u.k==='ball'){return}
  const v=b.getBody().getLinearVelocity();ev.push({...u,ball:q.b,v:Math.hypot(v.x,v.y)})});
 const T={w,balls,pins,parts,tilt:0,
  add(x,y,vx,vy,o={}){const body=w.createBody({type:'dynamic',position:V(x,y),bullet:true,linearVelocity:P.Vec2(vx,vy)}),b={body,x,y,px:x,py:y,t:0,slow:0,...o};
   body.createFixture(P.Circle(B.r/S),{density:1,restitution:.42,friction:.05,filterGroupIndex:o.ghost?-1:0}).setUserData({k:'ball',b});balls.push(b);return b},
  shoot(p,o){return T.add(858,222,-(1.5+p*15.5),.3,o)},                // p：0 到 1 的拉桿力道
  kill(b){w.destroyBody(b.body);balls.splice(balls.indexOf(b),1)},
  step(dt){ev=[];w.setGravity(P.Vec2(T.tilt*9,16));
   for(const b of balls){const c=b.body.getPosition();
    for(const p of parts)if(p.t==='magnet'){const dx=p.x/S-c.x,dy=p.y/S-c.y,d=Math.hypot(dx,dy);if(d<2.1&&d>.5&&dy>-.4){const f=b.body.getMass()*13*(1-d/2.1);b.body.applyForce(P.Vec2(dx/d*f,0),c,true)}}}
   w.step(dt,6,3);
   for(const b of balls){const c=b.body.getPosition(),v=b.body.getLinearVelocity();b.px=b.x;b.py=b.y;b.x=c.x*S;b.y=c.y*S;b.t+=dt;
    b.slow=Math.hypot(v.x,v.y)<.5?b.slow+dt:0;
    if(b.slow>.35){b.slow=0;b.body.applyLinearImpulse(P.Vec2((Math.random()-.5)*4*b.body.getMass(),-1.5*b.body.getMass()),c,true)}
    if(b.y>B.LAND&&!b.done){b.done=true;let k=0;while(k<5&&b.x>DIV[k])k++;ev.push({k:'land',cell:k,ball:b})}}
   return ev}};
 return T}
