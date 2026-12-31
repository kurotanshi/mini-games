import*as T from'./lib/vendor.js';
// ---- 補間：全部以時間計算，掉格時不會變慢 ----
const list=[];
export const ease={lin:x=>x,in:x=>x*x*x,out:x=>1-(1-x)**3,io:x=>x<.5?4*x*x*x:1-(-2*x+2)**3/2,quart:x=>1-(1-x)**4,
 back:x=>1+2.4*(x-1)**3+1.4*(x-1)**2,soft:x=>1+1.9*(x-1)**3+.9*(x-1)**2,bounce:x=>{const n=7.5625,d=2.75;return x<1/d?n*x*x:x<2/d?n*(x-=1.5/d)*x+.75:x<2.5/d?n*(x-=2.25/d)*x+.9375:n*(x-=2.625/d)*x+.984375}};
export const tween=(d,fn,e=ease.out)=>new Promise(r=>{list.push({t:0,d,fn,e,r});fn(e(0))});
export const wait=d=>tween(d,()=>{},ease.lin);
export function tick(dt){for(let i=0;i<list.length;i++){const a=list[i];a.t+=dt;const k=Math.min(1,a.t/a.d);a.fn(a.e(k));if(k>=1){list.splice(i--,1);a.r()}}}
export const lerp=(a,b,k)=>a+(b-a)*k;
// ---- 粒子：一次繪製 ----
const N=1100;
export function particles(){
 const pos=new Float32Array(N*3),col=new Float32Array(N*4),inf=new Float32Array(N*3),p=Array.from({length:N},()=>({l:0}));let head=0;
 const g=new T.BufferGeometry();const A=(n,a,s)=>{const b=new T.BufferAttribute(a,s);b.setUsage(T.DynamicDrawUsage);g.setAttribute(n,b);return b};
 const ap=A('position',pos,3),ac=A('col',col,4),ai=A('inf',inf,3);
 const m=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:5,blendSrc:201,blendDst:205,uniforms:{px:{value:1}},
  vertexShader:`attribute vec4 col;attribute vec3 inf;varying vec4 c;varying vec2 k;uniform float px;void main(){c=col;k=inf.yz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=inf.x*px;}`,
  fragmentShader:`varying vec4 c;varying vec2 k;void main(){vec2 p=gl_PointCoord*2.-1.;float s=sin(k.y),o=cos(k.y);vec2 q=mat2(o,-s,s,o)*p;float a;float solid=0.;
   if(k.x<.5){float d=length(p);a=max(0.,1.-d);a=a*a+smoothstep(.35,.0,d)*.6;}
   else if(k.x<1.5){float d=max(0.,1.-length(p));a=d*d*.5+max(0.,1.-abs(q.x)*14.)*max(0.,1.-abs(q.y))+max(0.,1.-abs(q.y)*14.)*max(0.,1.-abs(q.x));}
   else{a=step(abs(q.x),.62)*step(abs(q.y),.34);solid=1.;}
   a*=c.a;gl_FragColor=vec4(c.rgb*a,a*solid);}`});
 const o=new T.Points(g,m);o.frustumCulled=false;o.renderOrder=6;
 const F={o,m,
  add(x,y,z,vx,vy,l,s,c,a=1,k=0,gr=0,dr=0){const q=p[head];head=(head+1)%N;Object.assign(q,{x,y,z,vx,vy,l,L:l,s,c,a,k,gr,dr,r:Math.random()*6.3,w:(Math.random()-.5)*12})},
  burst(x,y,n,v,c,o={}){for(let i=0;i<n;i++){const a=Math.random()*6.283,u=v*(.25+Math.random()*.75);F.add(x,y,20,Math.cos(a)*u,Math.sin(a)*u+(o.up||0),(o.l||.6)*(.6+Math.random()*.6),(o.s||26)*(.5+Math.random()),Array.isArray(c[0])?c[i%c.length]:c,o.a??1,o.k||0,o.g??-900,o.d??1.5)}},
  tick(dt){for(let i=0;i<N;i++){const q=p[i];if(q.l<=0){inf[i*3]=0;col[i*4+3]=0;continue}
   q.l-=dt;q.vy+=q.gr*dt;const f=Math.exp(-q.dr*dt);q.vx*=f;q.vy*=f;q.x+=q.vx*dt;q.y+=q.vy*dt;q.r+=q.w*dt;const k=Math.max(0,q.l/q.L);
   pos[i*3]=q.x;pos[i*3+1]=q.y;pos[i*3+2]=q.z;col[i*4]=q.c[0];col[i*4+1]=q.c[1];col[i*4+2]=q.c[2];col[i*4+3]=q.a*(q.k===2?Math.min(1,k*4):k);inf[i*3]=q.k===2?q.s:q.s*(.4+.6*k);inf[i*3+1]=q.k;inf[i*3+2]=q.k===0?0:q.r}
   ap.needsUpdate=ac.needsUpdate=ai.needsUpdate=true}};
 return F}
