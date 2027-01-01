// 規則：純資料與計算，畫面和模擬共用
export const SYM=['香腸','彈珠汽水','燈籠','珍奶','糖葫蘆','星星'],STAR=5;
export const STRIP=[0,1,2,0,3,1,0,4,2,5];               // 底下六格的圖案帶，每射一顆左移一格
const BASE=[0,0,0,1,1,2,2,3,3,4,4,5];                      // 每個轉輪原本的十二格
export const FACES=BASE.length;
export const TRIPLE=[10,10,10,15,15,25],PAIR=3;
export const STALLS=[                                    // 九間的目標分數和各間的規則，名稱和分數由 art/theme.js 換掉
 {n:'香腸攤',goal:900},{n:'汽水攤',goal:3500,r:'ball'},{n:'燈籠攤',goal:8000,r:'fire'},{n:'珍奶攤',goal:15000,r:'shift'},{n:'糖葫蘆攤',goal:24000,r:'sweet'},{n:'廟口大攤',goal:36000,r:'temple'},
 {n:'遊藝場',goal:48000,r:'flip'},{n:'頂樓樂園',goal:62000,r:'coin'},{n:'魔王機台',goal:80000,r:'boss'}];
export const LAST=STALLS.length;
export const RULES={                                      // t：招牌大字，s：說明
 ball:{t:'多一顆彈珠',s:'這一間每輪多一顆彈珠'},fire:{t:'第一顆點火',s:'每輪第一顆彈珠一開始就著火'},shift:{t:'分數會移動',s:'每落一顆，格子的分數往右移一格'},
 sweet:{t:'同格 3 倍起',s:'再進同一格，變 3 倍、5 倍、7 倍'},temple:{t:'燈籠存兩盞',s:'彈珠穿過中間的門，一次存兩盞燈籠'},
 flip:{t:'高分在兩邊',s:'兩邊分數高，中間分數低'},coin:{t:'每輪送代幣',s:'每一輪開始，先送一枚代幣'},boss:{t:'每輪封一格',s:'封住的格子沒有分數，圖案照樣塞'}};
// 第 i 攤（從 0 開始）；九間之後是無盡挑戰，目標每間多四成，規則輪流出現
export const GROW=1.4;
export const stall=i=>i<LAST?STALLS[i]:{n:`第 ${i+1} 攤`,goal:Math.round(STALLS[LAST-1].goal*GROW**(i-LAST+1)/100)*100,r:['sweet','flip','ball','coin','shift','temple','fire','boss'][(i-LAST)%8]};
export const cellMul=(i,n)=>stall(i).r==='sweet'?2*n-1:n;             // 同一輪第 n 次進同一格的倍數
// 組合技：兩種零件都裝了就生效，效果寫在 physics.js
export const COMBOS={
 fire:{need:['lantern','mochi'],n:'火種麻糬',s:'分出來的彈珠都會點火'},soda:{need:['cap','rubber'],n:'彈彈汽水',s:'撞到橡皮筋也加 20 分'},
 pound:{need:['mochi','rubber'],n:'搗麻糬',s:'撞到橡皮筋也會分身'},volt:{need:['lantern','spring'],n:'彈簧發電',s:'撞到彈簧也會點火'},rich:{need:['pig','star'],n:'金豬報到',s:'存錢筒的代幣，一半是金的'},twin:{need:['magnet','mochi'],n:'雙胞磁鐵',s:'吸住一顆，甩出兩顆'}};
export const combos=ps=>Object.keys(COMBOS).filter(k=>COMBOS[k].need.every(t=>ps.includes(t)));
export const ROUNDS=4,BALLS=3,STAR_BALLS=4,LAMPS=6,STARS=.05;   // 開出三顆星星後，每輪彈珠變 STAR_BALLS 顆，直到收攤
export const REVIVE_BALL=1;                              // 續命後同一攤歸零重打，第一輪多送幾顆
// ---- 十八啦：兩顆一樣，另外兩顆相加是點數；兩對算大的那對；四顆全同是一色（13，最大）；沒有剛好一對就重擲（0）----
export function dicePoint(v){const c={};v.forEach(x=>c[x]=(c[x]||0)+1);const k=Object.keys(c).map(Number);
 if(k.length===1)return 13;if(k.length===2)return c[k[0]]===2?2*Math.max(...k):0;
 return k.length===3?k.filter(x=>c[x]===1).reduce((a,b)=>a+b):0}
export const pointDice=v=>{const p=dicePoint(v),n=x=>v.filter(y=>y===x).length;if(!p)return[];if(p===13)return[0,1,2,3];const two=new Set(v).size===2,m=Math.max(...v);return[0,1,2,3].filter(i=>two?v[i]===m:n(v[i])===1)};
const die=rnd=>[0,1,2,3].map(()=>1+Math.floor(rnd()*6));
// 玩家最多擲 THROWS 次（沒點的重擲不算），任一次和當次要求的點數相同或更大就贏
// 每一次的勝率寫在 CHANCE，改這裡就好。骰子不動手腳，靠老闆讓點：沒贏一次，要求的點數就降一點
// 單次擲出至少 t 點的機率是 AT[t]；勝率落在兩個點數之間時，照比例抽其中一個。現在大多是 9 → 8 → 6 點
export const CHANCE=[.33,.45,.75],THROWS=CHANCE.length;
const AT=(()=>{const c=Array(15).fill(0);let n=0;for(let i=0;i<1296;i++){const p=dicePoint([i%6,(i/6|0)%6,(i/36|0)%6,i/216|0].map(x=>x+1));if(p){c[p]++;n++}}for(let t=13;t>=0;t--)c[t]+=c[t+1];return c.map(x=>x/n)})();
const need=(w,r)=>{let t=13;while(t>3&&AT[t]<w)t--;return t<13&&r<(AT[t]-w)/(AT[t]-AT[t+1])?t+1:t};
export function duel(rnd=Math.random){const t=CHANCE.map(w=>need(w,rnd()));let b;do b=die(rnd);while(dicePoint(b)!==t[0]);
 const m=[];for(let n=0;n<THROWS;){const v=die(rnd),p=dicePoint(v);m.push(v);if(p>=t[n])break;if(p)n++}return{b,m,t}}
// 連莊：三連線後 STREAK 輪內，每次開獎多 STREAK_UP 的機率直接三連線；再中就重新算
// 中央入賞口：最多存 HOLDS 次免費開獎；RED 的機率是紅燈籠，多 RED_UP 的機率直接三連線
export const STREAK=3,STREAK_UP=.12,HOLDS=4,RED=.2,RED_UP=.5;
export const POINTS=[10,20,30,50,30,10];                  // 六格的落袋分數，同一輪再進同一格變 2 倍、3 倍
const FLIP=[50,30,10,10,20,30];                            // flip 規則的落袋分數
export const points=(i=0,seal=-1)=>(stall(i).r==='flip'?FLIP:POINTS).map((v,k)=>k===seal?0:v);   // seal：魔王這一輪封住的格子
export const PARTS={                                      // max：最高幾級；d、s 是一級的說明，d2、s2 是二級的
 lantern:{i:0,max:2,n:'燈籠座',d:'撞到會點火|落袋時圖案塞 2 份',s:'點火的彈珠，圖案塞 2 份',d2:'撞到燒得更旺|落袋時圖案塞 3 份',s2:'點火的彈珠，圖案塞 3 份'},
 cap:{i:1,max:2,n:'汽水瓶蓋',d:'每撞一次落袋多 20 分|最多加 60 分',s:'每撞一次，落袋多 20 分',d2:'每撞一次落袋多 40 分|最多加 120 分',s2:'每撞一次，落袋多 40 分'},
 mochi:{i:2,max:2,n:'分身麻糬',d:'撞到變成兩顆|都能得分、塞圖案',s:'撞到就變成兩顆',d2:'撞到變成三顆|都能得分、塞圖案',s2:'撞到就變成三顆'},
 magnet:{i:3,max:1,n:'磁鐵釘',d:'每輪吸住一顆彈珠|直接甩進最高分格',s:'每輪吸一顆，甩進最高分格'},
 rubber:{i:4,max:2,n:'橡皮筋球',d:'塞住一個最低分格|彈開再落一次',s:'塞住最低分格，彈開再落',d2:'塞住一個最低分格|彈開後飛進最高分格',s2:'彈開後飛進最高分格'},
 spring:{i:5,max:2,n:'彈簧',d:'把彈珠彈回上面|落袋多 40 分',s:'彈回上面，落袋多 40 分',d2:'同一顆可以彈兩次|每次多 40 分',s2:'同一顆可以彈兩次，每次多 40 分'},
 star:{i:6,max:2,n:'百搭章',d:'撞到後落袋時|多塞一顆星星',s:'撞到的彈珠，多塞一顆星星',d2:'撞到後落袋時|多塞兩顆星星',s2:'撞到的彈珠，多塞兩顆星星'},
 pig:{i:7,max:2,n:'存錢筒',d:'每輪第一次撞到|得一枚代幣',s:'每輪第一次撞到，得一枚代幣',d2:'每輪最多|得兩枚代幣',s2:'每輪最多得兩枚代幣'}};
// 干擾物：第 7 間起由關卡放在檯面上，撞 FOE_HP 次就打掉，這一間不再出現，還送一枚代幣
export const FOES={bomb:{i:8,n:'炸彈',d:'撞到扣落袋分 30'},hole:{i:9,n:'黑洞',d:'吸住彈珠，送進最低分格'}},FOE_HP=3,FOE_FROM=6;
export const foes=i=>i<FOE_FROM?[]:[['bomb'],['hole'],['bomb','hole']][(i-FOE_FROM)%3];
export const have=(ps,t)=>ps.filter(p=>p===t).length;
// 零件清單裡同一種出現幾次就是幾級；檯面上每種只放一個，最多 SLOTS 種
export const SLOTS=4,kinds=ps=>[...new Set(ps)];
export const trim=ps=>{const k=kinds(ps.filter(t=>PARTS[t])).slice(0,SLOTS);return k.flatMap(t=>Array(Math.min(PARTS[t].max,have(ps,t))).fill(t))};   // 舊存檔：重複的變成升級，超過四種的拿掉
// 過關後的三個選項。還沒滿四種：新零件和升級；滿了：升級、換掉一種、拿一枚金代幣
export function offer(ps,rnd=Math.random){const mix=a=>a.map(t=>[rnd(),t]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]),own=kinds(ps),add=mix(Object.keys(PARTS).filter(t=>!own.includes(t))),up=mix(own.filter(t=>have(ps,t)<PARTS[t].max)).slice(0,1).map(t=>({k:'up',t}));
 return own.length<SLOTS?[...add.slice(0,3-up.length).map(t=>({k:'new',t})),...up]:[...up,{k:'swap',t:add[0]},{k:'coin'}]}
// 選了之後的零件清單；換零件時等級照舊
export const take=(ps,o,out)=>o.k==='coin'?ps.slice():o.k==='swap'?[...ps.filter(t=>t!==out),...Array(Math.min(PARTS[o.t].max,have(ps,out))).fill(o.t)]:[...ps,o.t];
// 塞圖案：同一種第一顆換 1 格、第二顆換 2 格、之後各換 1 格，三個轉輪一起換
export function faces(loads){const f=BASE.slice(),cnt={};
 for(const s of loads){cnt[s]=(cnt[s]||0)+1;for(let k=0;k<[0,1,2,1][Math.min(3,cnt[s])];k++){
  let best=-1,bv=1e9;f.forEach((x,i)=>{if(x===s)return;const v=(loads.includes(x)?100:0)+(x===STAR?50:0)-f.filter(y=>y===x).length*5+i*.01;if(v<bv){bv=v;best=i}});
  if(best>=0)f[best]=s}}
 return f}
// 每次有 5% 直接開出三顆星星，其餘照轉輪上的圖案抽
export const spin=(f,rnd=Math.random,boost=0)=>{if(rnd()<STARS)return[STAR,STAR,STAR];if(rnd()<boost){const n=f.filter(x=>x!==STAR),s=n.length?n[Math.floor(rnd()*n.length)]:STAR;return[s,s,s]}return[0,1,2].map(()=>f[Math.floor(rnd()*f.length)])};
export const odds=f=>{const n=c=>f.filter(x=>x===c).length/f.length,s=n(STAR);let p=s**3;for(let i=0;i<5;i++)p+=(n(i)+s)**3-s**3;return STARS+(1-STARS)*p};   // 三連線機率
export function judge(r){const n=r.filter(x=>x!==STAR),c=new Set(n).size;
 if(!n.length)return{kind:3,sym:STAR,mul:TRIPLE[STAR],fever:true};
 if(c===1)return{kind:3,sym:n[0],mul:TRIPLE[n[0]]};
 if(n.length<3)return{kind:2,sym:n[0],mul:PAIR};
 if(c===2)return{kind:2,sym:n.find((x,i)=>n.indexOf(x)!==i),mul:PAIR};
 return{kind:1,mul:1}}
export const reach=(a,b)=>a===b;                          // 聽牌：前兩輪畫面上的圖案一樣才算（星星當百搭時不演出）
// ---- 換主題時換掉名稱、說明和目標分數；機率和規則不變 ----
export function reskin(o){if(!o)return;STALLS.forEach((s,i)=>{if(o.stalls)s.n=o.stalls[i];if(o.goals)s.goal=o.goals[i]});for(const[a,b]of[[RULES,o.rules],[PARTS,o.parts],[COMBOS,o.combos]])for(const k in b||{})Object.assign(a[k],b[k])}
// ---- 跑燈開獎（小瑪莉主題）：24 格順時針一圈，每格機會一樣；金代幣只停在 GOLD_MIN 倍以上的格子 ----
// 0 到 5 是圖案，6 亮一顆燈，7 再跑一次；這一輪落袋過的圖案倍率乘 BET
export const RING=[1,0,5,6,2,0,3,1,2,7,0,4,6,1,2,3,0,4,1,6,2,7,3,0],RMUL=[2,3,4,6,10,25],BET=2,GOLD_MIN=6;
export const ringStop=(gold,rnd=Math.random)=>{const a=RING.map((_,i)=>i).filter(i=>!gold||RMUL[RING[i]]>=GOLD_MIN);return a[Math.floor(rnd()*a.length)]};
