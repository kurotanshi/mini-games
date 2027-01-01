// 十八啦的骰子：四顆圓角方塊在碗裡的剛體模擬，純計算，不碰畫面
// 長度單位是骰子的邊長，z 朝上，碗底中心是原點。先把整段算完，再照時間播放。
const A=.5,RR=.11,IN=A-RR,DT=1/240,G=62,FLAT=1.6,RIM=3.0;        // IN：圓角內的半邊長
const surf=r=>r<=FLAT?[0,0]:[.5*(r-FLAT)**2,1*(r-FLAT)];       // 碗的剖面：高度、斜率
const PTS=[];for(let x=-1;x<2;x++)for(let y=-1;y<2;y++)for(let z=-1;z<2;z++){const n=Math.abs(x)+Math.abs(y)+Math.abs(z);if(n>=2)PTS.push([x*IN,y*IN,z*IN,n===3])}
const rot=(q,v)=>{const[x,y,z,w]=q,a=2*(y*v[2]-z*v[1]),b=2*(z*v[0]-x*v[2]),c=2*(x*v[1]-y*v[0]);return[v[0]+w*a+y*c-z*b,v[1]+w*b+z*a-x*c,v[2]+w*c+x*b-y*a]};
const inv=(q,v)=>rot([-q[0],-q[1],-q[2],q[3]],v),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const velAt=(d,r)=>{const c=cross(d.w,r);return[d.v[0]+c[0],d.v[1]+c[1],d.v[2]+c[2]]};
const push=(d,r,j,s)=>{for(let i=0;i<3;i++)d.v[i]+=j[i]*s;const t=cross(r,j);for(let i=0;i<3;i++)d.w[i]+=t[i]*s*6};   // 立方體轉動慣量 1/6，各方向相同
function once(side,rnd){
 const r=(a,b)=>a+rnd()*(b-a),D=[0,1,2,3].map(i=>{const q=[r(-1,1),r(-1,1),r(-1,1),r(-1,1)],l=Math.hypot(...q);return{p:[(i%2?.62:-.62)+r(-.06,.06),side*(1.75+(i>>1)*.1)+(i>>1?.55:-.55)*side,3.3+(i>>1)*1.15+r(0,.2)],q:q.map(v=>v/l),v:[r(-3,3)+(i%2?-1:1)*2,-side*r(7,11),r(-7,-3)],w:[r(-22,22),r(-22,22),r(-16,16)],still:0,end:0}});
 const spin=(rnd()<.5?-1:1)*r(1,5);D.forEach(d=>d.v[0]+=spin);
 const F=[],E=[];let t=0,quiet=0;
 for(let s=0;s<240*6;s++){t=s*DT;if(s%4===0)F.push(D.map(d=>[...d.p,...d.q]));
  for(const d of D)d.v[2]-=G*DT;
  const C=[];
  for(let a=0;a<4;a++){const d=D[a];
   for(const P of PTS){const k=rot(d.q,P),x=d.p[0]+k[0],y=d.p[1]+k[1],z=d.p[2]+k[2];
    if(P[3]){const R=Math.hypot(x,y),[h,m]=surf(R),l=Math.hypot(m,1),dep=RR-(z-h)/l;
     if(dep>0){const n=R>1e-6?[-m*x/R/l,-m*y/R/l,1/l]:[0,0,1];C.push({a:d,b:null,n,ra:k.map((v,i)=>v-n[i]*RR),dep})}
     if(R>RIM&&R>0){const n=[-x/R,-y/R,0];C.push({a:d,b:null,n,ra:k,dep:R-RIM,wall:1})}}
    for(let b=0;b<4;b++)if(b!==a){const o=D[b],e=[x-o.p[0],y-o.p[1],z-o.p[2]];if(dot(e,e)>2.2)continue;
     const L=inv(o.q,e),c=L.map(v=>Math.max(-IN,Math.min(IN,v))),g=sub(L,c),l=Math.hypot(...g);let n,dep;
     if(l>1e-5){dep=2*RR-l;n=g.map(v=>v/l)}else{let i=0,m=9;L.forEach((v,j)=>{if(IN-Math.abs(v)<m){m=IN-Math.abs(v);i=j}});n=[0,0,0];n[i]=Math.sign(L[i])||1;dep=2*RR+m}
     if(dep>0){n=rot(o.q,n);C.push({a:d,b:o,n,ra:k.map((v,i)=>v-n[i]*RR),rb:e.map((v,i)=>v-n[i]*(2*RR-dep/2)),dep})}}}}
  for(const c of C){const va=velAt(c.a,c.ra),vb=c.b?velAt(c.b,c.rb):[0,0,0],vn=dot(sub(va,vb),c.n),k=(r)=>1+6*(dot(r,r)-dot(r,c.n)**2);
   c.K=k(c.ra)+(c.b?k(c.rb):0);c.t=(vn<-1.6?-vn*(c.b?.42:.6):0)+Math.min(3,Math.max(0,c.dep-.008)*40);c.J=0;
   if(vn<-2.2&&!c.wall){const id=c.b?D.indexOf(c.a)*4+D.indexOf(c.b)+9:D.indexOf(c.a);if(!E.some(e=>e.id===id&&t-e.t<.045))E.push({t,id,k:c.b?1:0,v:Math.min(1,-vn/16),x:c.a.p[0],y:c.a.p[1]})}}
  for(let it=0;it<8;it++)for(const c of C){const rel=()=>{const va=velAt(c.a,c.ra);return c.b?sub(va,velAt(c.b,c.rb)):va};
   let v=rel(),j=(c.t-dot(v,c.n))/c.K;const J=Math.max(0,c.J+j);j=J-c.J;c.J=J;let im=c.n.map(x=>x*j);push(c.a,c.ra,im,1);if(c.b)push(c.b,c.rb,im,-1);
   v=rel();const vn=dot(v,c.n),tv=v.map((x,i)=>x-vn*c.n[i]),l=Math.hypot(...tv);if(l>1e-5){const f=Math.min(l/c.K,(c.b?.10:.10)*c.J*.5)/l;im=tv.map(x=>-x*f);push(c.a,c.ra,im,1);if(c.b)push(c.b,c.rb,im,-1)}}
  let mov=0;for(const d of D){const e=Math.hypot(...d.v)+Math.hypot(...d.w)*.5,f=e<2.2?.988:.9992;for(let i=0;i<3;i++){d.v[i]*=f;d.w[i]*=f;d.p[i]+=d.v[i]*DT}
   const[x,y,z,w]=d.q,[a,b,c]=d.w,h=DT/2,q=[x+h*(a*w+b*z-c*y),y+h*(b*w+c*x-a*z),z+h*(c*w+a*y-b*x),w-h*(a*x+b*y+c*z)],l=Math.hypot(...q);d.q=q.map(v=>v/l);
   if(e>.5){d.end=t;mov=1}}
  quiet=mov?0:quiet+DT;if(quiet>.12)break}
 // 每顆都要平躺、不疊在一起，否則這次不算
 const up=D.map(d=>{const u=inv(d.q,[0,0,1]),m=u.map(Math.abs),i=m.indexOf(Math.max(...m)),n=[0,0,0];n[i]=Math.sign(u[i]);return{n,c:m[i]}});
 F.push(D.map(d=>[...d.p,...d.q]));
 return{ok:quiet>.12&&up.every(u=>u.c>.965)&&D.every(d=>d.p[2]<.75),F,E,up:up.map(u=>u.n),end:D.map(d=>d.end),len:(F.length-1)*DT*4}}
// side：從哪一邊丟進來（1 是老闆那邊，-1 是玩家這邊）
export function toss(side,rnd=Math.random,max=60){let r,n=0;do r=once(side,rnd);while(!r.ok&&++n<max);r.tries=n+1;return r}
export const FPS=60;
