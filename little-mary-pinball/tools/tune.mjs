// 用實際物理的落點樣本，模擬整局的過關率
// node tune.mjs fly 份數 檔名　　先算落點（慢，可以同時開好幾個寫到不同檔）
// node tune.mjs fit 檔名,檔名　　照 WANT 的過關比例反推九間的目標分數
// node tune.mjs play 檔名,檔名 [九間的目標分數]　　用算好的落點模擬整局（快，調分數時只跑這個）
import*as R from'../rules.js';import{flight}from'./sim.mjs';import{place}from'../physics.js';import theme from'../art/theme.js';import fs from'fs';
R.reskin(theme.rules);const ST=14,G=()=>Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(6.283*Math.random()),any=a=>a[Math.random()*a.length|0],[,,mode,A,B]=process.argv;
// 選零件的習慣：隨便選。換零件時隨便挑一種換掉
const next=ps=>{const o=any(R.offer(ps));return{ps:R.take(ps,o,any(R.kinds(ps))),coin:o.k==='coin'}};
if(mode==='fly'){const out=[];
 for(let v=0;v<+A;v++){const way=[];let ps=[],coin=false;for(let i=0;i<ST;i++){const fo=R.foes(i),fly=list=>Array.from({length:12},(_,q)=>Array.from({length:10},()=>{const f=flight(place(list,R.points(i)),Math.min(1,Math.max(0,q/11+G()*.025)),{own:ps});return{l:f.land,g:f.fx.gate||0,c:f.fx.coin||0,h:f.hit,t:+f.t.toFixed(1)}})),bin=fly([...ps,...fo]),clean=fo.length?fly(ps):bin;   // clean：干擾物都打掉之後
   way.push({n:R.kinds(ps).length,lv:ps.length,pig:R.have(ps,'pig'),rich:R.combos(ps).includes('rich'),coin,bin,clean});({ps,coin}=next(ps))}out.push(way)}
 fs.writeFileSync(B,JSON.stringify(out))}
else{const W=A.split(',').flatMap(f=>JSON.parse(fs.readFileSync(f))),goals=B?B.split(',').map(Number):R.STALLS.map(s=>s.goal),goal=i=>i<R.LAST?goals[i]:goals[R.LAST-1]*R.GROW**(i-R.LAST+1),RUN=6000,WANT=[.995,.985,.96,.9,.83,.75,.66,.52,.35];
 console.log('零件種類',W[0].map((_,i)=>(W.reduce((s,w)=>s+w[i].n,0)/W.length).toFixed(1)).join(' '),'總等級',W[0].map((_,i)=>(W.reduce((s,w)=>s+w[i].lv,0)/W.length).toFixed(1)).join(' '));
 // 每一間、每個力道落到各格的平均顆數（高手用來瞄準）
 const E=Array.from({length:ST},(_,i)=>Array.from({length:12},(_,q)=>{const c=Array(8).fill(0);let n=0;for(const w of W)for(const f of w[i].bin[q]){n++;for(const l of f.l)c[l.top?5+l.top:l.k]++}return c.map(x=>x/n)}));
 const T=W.flatMap(w=>w.flatMap(s=>s.bin.flat().map(f=>f.t))).sort((a,b)=>a-b);console.log('一顆彈珠的秒數：一半、九成、最久',T[T.length*.5|0],T[T.length*.9|0],T.at(-1));
 const sim=(skill,RUN,end=ST)=>{let down=0,seen=0,pass=0;const reach=Array(ST+1).fill(0),S=Array.from({length:ST},()=>[]);let win=0;
  for(let g=0;g<RUN;g++){const w=any(W);let o=Math.random()*10|0,lamps=0,st=0,nb=3,rev=1,bonus=0,holds=[0],streak=0;
   for(;st<end;st++){reach[st]++;if(w[st].coin)holds.push(1);const rule=R.stall(st).r;let tot=0,left=4,seal=-1;const hp=Object.fromEntries(R.foes(st).map(k=>[k,R.FOE_HP]));
    for(;;){if(tot>=goal(st))break;if(!left){if(!rev)break;rev=0;const d=R.duel();if(R.dicePoint(d.m.at(-1))<d.t[d.m.filter(v=>R.dicePoint(v)).length-1])break;tot=0;left=4;bonus=R.REVIVE_BALL}
     left--;if(rule==='boss'){let k;do k=Math.random()*6|0;while(k===seal);seal=k}if(rule==='coin'&&holds.length<R.HOLDS)holds.push(0);
     let pig=0;const pv=R.points(st,seal),cn=Array(6).fill(0),loads=[];let base=0,n=nb+bonus+(rule==='ball'?1:0);bonus=0;
     for(let b=0;b<n;b++){const vis=k=>R.STRIP[(o+k)%10],top=pv.indexOf(Math.max(...pv));let q=Math.random()*12|0;
      if(skill){let bs=-1;for(const s of loads.length?[loads[0]]:[0,1,2,3,4])E[st].forEach((c,i)=>{let v=0;c.forEach((p,k)=>{if(k===6)k=top;if(k===7)k=pv.indexOf(Math.min(...pv));if(vis(k)===s)v+=p*(1+pv[k]/60)});if(v>bs){bs=v;q=i}})}
      const alive=Object.values(hp).filter(x=>x>0).length/(R.foes(st).length||1),f=any(w[st][Math.random()<alive?'bin':'clean'][q]);
      for(const k in f.h||{})if(hp[k]>0){hp[k]-=f.h[k];if(hp[k]<=0&&holds.length<R.HOLDS)holds.push(0)}
      for(let z=0;z<f.c&&pig<w[st].pig;z++){pig++;if(holds.length<R.HOLDS)holds.push(Math.random()<(w[st].rich?.5:0)?1:0)}for(let z=0;z<f.g*(rule==='temple'?2:1);z++){if(holds.length>=R.HOLDS){if(rule!=='temple'||z%2===0)base+=50}else holds.push(Math.random()<R.RED?1:0)}
      for(const l of f.l){const k=l.top===1?top:l.top?pv.indexOf(Math.min(...pv)):l.k;base+=Math.max(0,pv[k]*R.cellMul(st,++cn[k])+l.plus);for(let z=0;z<l.bar;z++)loads.push(R.STAR);for(let z=0;z<=l.lit+(rule==='fire'&&b===0?1:0);z++)loads.push(vis(k))}
      o++;if(rule==='shift')pv.unshift(pv.pop())}
     const s=R.spin(R.faces(loads),Math.random,streak>0?R.STREAK_UP:0),j=R.judge(s);if(j.kind===3)streak=R.STREAK;else if(streak>0)streak--;
     tot+=base*j.mul;lamps=Math.min(6,lamps+(j.kind===3?3:j.kind===2?1:0));const star=!!j.fever;
     while(holds.length&&tot<goal(st)){const gold=holds.shift();let k;do k=R.RING[R.ringStop(gold)];while(k===7);if(k===6)lamps=Math.min(6,lamps+1);else tot+=base*R.RMUL[k]*(loads.includes(k)?R.BET:1)}
     if(star||lamps>=6){tot+=(star?2:1)*1000*(.85+.3*Math.random());lamps=0}if(star)nb=R.STAR_BALLS}
    S[st].push([tot,4-left]);for(const k in hp){seen++;if(hp[k]<=0)down++}if(tot<goal(st))break;lamps=Math.min(5,lamps+left)}
   if(st===end)pass++;
   if(st>=R.LAST)win++}
  return{pass:pass/RUN,reach,win,S,down,seen}};
 if(mode==='fit'){for(let i=0;i<R.LAST;i++){let a=500,b=200000;for(let n=0;n<11;n++){goals[i]=Math.sqrt(a*b);(sim(0,1500,i+1).pass+sim(1,1500,i+1).pass)/2>WANT[i]?a=goals[i]:b=goals[i]}goals[i]=Math.round(goals[i]/100)*100}console.log('目標分數',goals.join(','))}
 for(const skill of[0,1]){const{reach,win,S,down,seen}=sim(skill,RUN);console.log(skill?'會瞄準':'隨便射','全破',(win/RUN).toFixed(2),'走到',reach.map(x=>Math.round(x/RUN*100)).join(' '),'每間用幾輪',S.map(a=>a.length?(a.reduce((s,x)=>s+x[1],0)/a.length).toFixed(1):'-').join(' '),'打掉干擾物',(down/seen).toFixed(2))}}
