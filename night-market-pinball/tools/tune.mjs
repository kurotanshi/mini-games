import * as P from 'planck';import{makeTable,SOCK,B}from'../physics.js';import*as R from'../rules.js';
const G=()=>Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(6.283*Math.random());
const mode=process.argv[2]||'aim';const N=6;
function board(ts){return ts.map((t,i)=>({t,x:SOCK[i][0],y:SOCK[i][1]}))}
function fire(parts,p){const T=makeTable(P,parts);const main=T.shoot(p);let base=0,land=[],t=0,lan=0;const split=new Set();
 while(T.balls.length&&t<20){for(const e of T.step(1/120)){if(e.k==='pin')base++;else if(e.k==='part'){base+={lantern:3,cap:5,mochi:2,magnet:4,rubber:3}[e.t];if(e.t==='lantern')lan++;
   if(e.t==='mochi'&&!e.ball.sp){e.ball.sp=1;split.add(e.ball)}}else if(e.k==='land'){land.push(e.cell);e.ball.kill=1}}
  for(const b of split)T.add(b.x,b.y,2*(Math.random()-.5),-3,{sp:1});split.clear();for(const b of [...T.balls])if(b.kill)T.kill(b);t+=1/120}
 return{base,land,t,lan}}
function table(parts,n){const L=12,o=[];let ts=[],hs=[];for(let q=0;q<L;q++){const c=Array(N).fill(0);for(let i=0;i<n;i++){const f=fire(parts,Math.min(1,Math.max(0,q/(L-1)+G()*.025)));ts.push(f.t);hs.push(f.base);for(const k of f.land)c[k]+=1/n}o.push(c)}
 ts.sort((a,b)=>a-b);hs.sort((a,b)=>a-b);const at=(a,p)=>+a[Math.floor(a.length*p)].toFixed(1);return{o,t:[.1,.5,.9,.99].map(p=>at(ts,p)),h:[.1,.5,.9].map(p=>at(hs,p)),mean:hs.reduce((a,b)=>a+b)/hs.length}}
const PT=[['lantern','cap'],['lantern','cap','mochi'],['lantern','cap','mochi','magnet'],['lantern','cap','mochi','magnet','rubber'],['lantern','cap','mochi','magnet','rubber','cap'],['lantern','cap','mochi','magnet','rubber','cap','mochi']];
const TB=PT.map((p,i)=>{const r=table(board(p),i?22:50);if(!i||i==5)console.log('parts',p.length,'time p10/50/90/99',r.t,'base/ball',r.h,'mean',r.mean.toFixed(1),'best per cell',Array.from({length:6},(_,k)=>Math.max(...r.o.map(c=>c[k])).toFixed(2)).join(' '));return r});
for(const skill of [0,1]){const res=TB.map(()=>({s:[],tri:0,pair:0,n:0,lamp:0,reach:0}));
 let wins=0,reachSt=Array(7).fill(0);for(let g=0;g<6000;g++){let lamps=0,alive=true;let o=Math.random()*10|0;TB.forEach((tb,st)=>{if(!alive)return;let tot=0;const q=res[st];reachSt[st]++;for(let r=0;r<4;r++){if(tot>=R.STALLS[st].goal)break;let base=0;const loads=[],cn=Array(6).fill(0),PV=R.points(PT[st]);
  for(let b=0;b<3;b++){const vis=Array.from({length:6},(_,k)=>R.STRIP[(o+k)%10]);let row;if(!skill)row=tb.o[Math.random()*12|0];else{let bs=-1;const want=loads.length?[loads[0]]:[0,1,2,3,4];for(const w of want)for(const c of tb.o){let v=0;vis.forEach((y,k)=>{if(y===w)v+=c[k]*(1+PV[k]/60)});if(v>bs){bs=v;row=c}}}
   for(let k=0;k<6;k++){let e=row[k];while(e>0){if(Math.random()<e){loads.push(vis[k]);base+=PV[k]*++cn[k]}e-=1}}
   o++}
  const s=R.spin(R.faces(loads)),j=R.judge(s);q.n++;if(j.kind==3)q.tri++;if(j.kind==2)q.pair++;if(R.reach(s[0],s[1]))q.reach++;q.lamp+=j.kind==3?3:j.kind==2?1:0;tot+=base*j.mul;lamps+=j.kind==3?3:j.kind==2?1:0;if(j.fever||lamps>=6){q.fev=(q.fev||0)+1;tot+=(j.fever?2:1)*(30*1.33*PV.reduce((a,b)=>a+b)/6*.9)*(.85+.3*Math.random());if(!j.fever)lamps-=6}}if(tot<R.STALLS[st].goal)alive=false;else if(st==5)wins++;
  q.s.push(tot)})}
 console.log(skill?'AIM':'RANDOM','win',wins/6000,'reach stall',reachSt.join(' '));res.forEach((q,i)=>{q.s.sort((a,b)=>a-b);console.log(' stall',i+1,'triple',(q.tri/q.n).toFixed(2),'pair',(q.pair/q.n).toFixed(2),'reach',(q.reach/q.n).toFixed(2),'lamp/rd',(q.lamp/q.n).toFixed(2),'fever/stall',((q.fev||0)/q.s.length).toFixed(2),'score p10/25/50/75',[.1,.25,.5,.75].map(p=>Math.round(q.s[Math.floor(q.s.length*p)])).join('/'))})}
