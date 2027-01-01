// 用實際物理的落點樣本，模擬整局的過關率
import*as R from'../rules.js';import{bins}from'./sim.mjs';
import theme from'../art/theme.js';R.reskin(theme.rules);
const RING=1;const N=+process.argv[2]||16,RUN=4000,goals=process.argv[3]?process.argv[3].split(',').map(Number):R.STALLS.map(s=>s.goal);
import{flight}from'./sim.mjs';import{place}from'../physics.js';
const ST=12,TYPES=['mochi','magnet','rubber','cap','lantern'],gs=i=>i<6?goals[i]:Math.round(goals[5]*R.GROW**(i-5)),G=()=>Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(6.283*Math.random());
// 每一攤準備幾組不同的零件組合（隨機選），每顆重新擺位置
const VAR=5,build=n=>{const ps=['lantern','cap'];while(ps.length<n+2){const k=TYPES.filter(x=>R.have(ps,x)<R.PARTS[x].max);if(!k.length)break;ps.push(k[Math.random()*k.length|0])}return ps};
const t0=Date.now(),TB=Array.from({length:ST},(_,i)=>{const o=Array.from({length:12},()=>[]);for(let v=0;v<VAR;v++){const own=build(i),ts=[...own,...R.extra(i)];for(let q=0;q<12;q++)for(let n=0;n<N/VAR;n++)o[q].push(flight(place(ts,R.POINTS),Math.min(1,Math.max(0,q/11+G()*.025)),{own}))}return o});
const PV=R.points(),W=PV.map(v=>1+v/60);
for(const skill of[0,1]){const q=TB.map(()=>({s:[],tri:0,pair:0,n:0,rch:0}));let win=0;const z9={g:0,b:0,st:0,r:0};const reach=Array(ST+1).fill(0);
 const E=TB.map(tb=>tb.map(b=>{const c=Array(6).fill(0);b.forEach(f=>f.land.forEach(l=>c[l.k]+=1/b.length));return c}));
 for(let g=0;g<RUN;g++){let o=Math.random()*10|0,lamps=0,st=0,nb=3,rev=1,bonus=0,holds=RING?[0]:[],streak=0;for(;st<ST;st++){reach[st]++;const goal=gs(st),rule=R.stall(st).r;let tot=0,used=0,R4=4;for(let r=0;r<=R4&&tot<goal;r++){if(r===R4){if(!rev)break;rev=0;const d=R.duel();if(R.dicePoint(d.m.at(-1))<d.t[d.m.filter(v=>R.dicePoint(v)).length-1])break;tot=0;used=0;r=0;bonus=R.REVIVE_BALL}used++;let base=0;const loads=[],cn=Array(6).fill(0);
   for(let b=0;b<nb+bonus;b++){const vis=k=>R.STRIP[(o+k)%10];let bin=Math.random()*12|0;if(skill){let bs=-1;for(const w of loads.length?[loads[0]]:[0,1,2,3,4])E[st].forEach((c,i)=>{let v=0;c.forEach((p,k)=>{if(vis(k)===w)v+=p*W[k]});if(v>bs){bs=v;bin=i}})}
    const f=TB[st][bin][Math.random()*TB[st][bin].length|0],pv=rule==='shift'?PV.map((_,k)=>PV[((k-b)%6+6)%6]):PV,more=rule==='fire'&&b===0?1:0;for(let z=0;z<(f.fx.gate||0)*(rule==='temple'?2:1);z++){if(holds.length>=R.HOLDS)base+=50;else holds.push(Math.random()<R.RED?1:0);z9.g++}z9.b++;for(const l of f.land){base+=pv[l.k]*R.cellMul(st,++cn[l.k])+l.plus;loads.push(vis(l.k));for(let z=0;z<l.lit+more;z++)loads.push(vis(l.k))}o++}
   const z=q[st];z.n++;let star=false,main=1;const F=R.faces(loads);do{const red=main?0:holds.shift(),s=R.spin(F,Math.random,(streak>0?R.STREAK_UP:0)+(red?R.RED_UP:0)),j=R.judge(s);if(main&&streak>0)z9.st++;z9.r+=main;
    if(j.kind===3){z.tri++;streak=R.STREAK}else if(main&&streak>0)streak--;if(j.kind===2)z.pair++;if(main||j.kind>1)tot+=base*j.mul;lamps=Math.min(6,lamps+(j.kind===3?3:j.kind===2?1:0));if(s.every(x=>x===R.STAR)){nb=R.STAR_BALLS;star=true}main=0}while(!RING&&holds.length&&tot<goal);if(RING)while(holds.length&&tot<goal){const gold=holds.shift();let k;do{k=R.RING[R.ringStop(gold)]}while(k===7);z9.k=(z9.k||0)+1;if(k===6)lamps=Math.min(6,lamps+1);else tot+=base*R.RMUL[k]*(loads.includes(k)?R.BET:1)}bonus=0;const j={fever:star};
   if(j.fever||lamps>=6){tot+=(j.fever?2:1)*1000*(.85+.3*Math.random());lamps=0}}
  q[st].s.push(tot);if(tot<goal)break;lamps=Math.min(5,lamps+Math.max(0,4-used))}if(st>=6)win++}
 console.log('gate/ball',(z9.g/z9.b).toFixed(2),'in streak',(z9.st/z9.r).toFixed(2));console.log(skill?'AIM':'RANDOM','win',(win/RUN).toFixed(2),'reach',reach.map(x=>(x/RUN*100).toFixed(0)).join(' '));q.forEach((z,i)=>{if(!z.s.length)return;z.s.sort((a,b)=>a-b);console.log('  stall',i+1,'goal',gs(i),'triple',(z.tri/z.n).toFixed(2),'pair',(z.pair/z.n).toFixed(2),'reach',(z.rch/z.n).toFixed(2),'rounds',(z.n/z.s.length).toFixed(1),'p25/50/75',[.25,.5,.75].map(p=>Math.round(z.s[z.s.length*p|0])).join('/'))})}
