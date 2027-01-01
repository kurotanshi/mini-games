// 用實際物理的落點樣本，模擬整局的過關率
import*as R from'../rules.js';import{bins}from'./sim.mjs';
const N=+process.argv[2]||16,RUN=4000,goals=process.argv[3]?process.argv[3].split(',').map(Number):R.STALLS.map(s=>s.goal);
const ORD=['mochi','magnet','rubber','cap','lantern'],PT=[0,1,2,3,4,5].map(i=>['lantern','cap',...Array.from({length:i},(_,k)=>ORD[k%5])]);const TB=PT.map(p=>bins(p,N));
const PV=R.points(),W=PV.map(v=>1+v/60);
for(const skill of[0,1]){const q=PT.map(()=>({s:[],tri:0,pair:0,n:0,rch:0}));let win=0;const reach=Array(7).fill(0);
 const E=TB.map(tb=>tb.map(b=>{const c=Array(6).fill(0);b.forEach(f=>f.land.forEach(l=>c[l.k]+=1/b.length));return c}));
 for(let g=0;g<RUN;g++){let o=Math.random()*10|0,lamps=0,st=0,nb=3,rev=1,bonus=0;for(;st<6;st++){reach[st]++;let tot=0,used=0,R4=4;for(let r=0;r<=R4&&tot<goals[st];r++){if(r===R4){if(!rev)break;rev=0;const d=R.duel();if(R.dicePoint(d.m.at(-1))<=R.dicePoint(d.b))break;tot=0;used=0;r=0;bonus=R.REVIVE_BALL}used++;let base=0;const loads=[],cn=Array(6).fill(0);
   for(let b=0;b<nb+bonus;b++){const vis=k=>R.STRIP[(o+k)%10];let bin=Math.random()*12|0;if(skill){let bs=-1;for(const w of loads.length?[loads[0]]:[0,1,2,3,4])E[st].forEach((c,i)=>{let v=0;c.forEach((p,k)=>{if(vis(k)===w)v+=p*W[k]});if(v>bs){bs=v;bin=i}})}
    const f=TB[st][bin][Math.random()*N|0];for(const l of f.land){base+=PV[l.k]*++cn[l.k]+l.plus;loads.push(vis(l.k));for(let z=0;z<l.lit;z++)loads.push(vis(l.k))}o++}
   const s=R.spin(R.faces(loads)),j=R.judge(s);const z=q[st];z.n++;if(j.kind===3)z.tri++;if(j.kind===2)z.pair++;if(R.reach(s[0],s[1]))z.rch++;tot+=base*j.mul;lamps=Math.min(6,lamps+(j.kind===3?3:j.kind===2?1:0));
   bonus=0;if(s.every(x=>x===R.STAR))nb=R.STAR_BALLS;if(j.fever||lamps>=6){tot+=(j.fever?2:1)*1000*(.85+.3*Math.random());lamps=0}}
  q[st].s.push(tot);if(tot<goals[st])break;lamps=Math.min(5,lamps+Math.max(0,4-used))}if(st===6)win++}
 console.log(skill?'AIM':'RANDOM','win',(win/RUN).toFixed(2),'reach',reach.slice(0,6).join(' '));q.forEach((z,i)=>{z.s.sort((a,b)=>a-b);console.log('  stall',i+1,'goal',goals[i],'triple',(z.tri/z.n).toFixed(2),'pair',(z.pair/z.n).toFixed(2),'reach',(z.rch/z.n).toFixed(2),'rounds',(z.n/z.s.length).toFixed(1),'p25/50/75',[.25,.5,.75].map(p=>Math.round(z.s[z.s.length*p|0])).join('/'))})}
