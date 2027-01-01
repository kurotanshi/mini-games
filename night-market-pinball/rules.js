// 規則：純資料與計算，畫面和模擬共用
export const SYM=['香腸','彈珠汽水','燈籠','珍奶','糖葫蘆','星星'],STAR=5;
export const STRIP=[0,1,2,0,3,1,0,4,2,5];               // 底下六格的圖案帶，每射一顆左移一格
const BASE=[0,0,0,1,1,2,2,3,3,4,4,5];                      // 每個轉輪原本的十二格
export const FACES=BASE.length;
export const TRIPLE=[10,10,10,15,15,25],PAIR=3;
export const STALLS=[                                    // 六攤的目標分數
 {n:'香腸攤',goal:750},{n:'汽水攤',goal:2125},{n:'燈籠攤',goal:4000},{n:'珍奶攤',goal:6125},{n:'糖葫蘆攤',goal:8500},{n:'廟口大攤',goal:11250}];
export const ROUNDS=4,BALLS=3,STAR_BALLS=4,LAMPS=6,STARS=.05;   // 開出三顆星星後，每輪彈珠變 STAR_BALLS 顆，直到收攤
export const REVIVE_BALL=1;                              // 續命後同一攤歸零重打，第一輪多送幾顆
// ---- 十八啦：兩顆一樣，另外兩顆相加是點數；兩對算大的那對；四顆全同是一色（13，最大）；沒有剛好一對就重擲（0）----
export function dicePoint(v){const c={};v.forEach(x=>c[x]=(c[x]||0)+1);const k=Object.keys(c).map(Number);
 if(k.length===1)return 13;if(k.length===2)return c[k[0]]===2?2*Math.max(...k):0;
 return k.length===3?k.filter(x=>c[x]===1).reduce((a,b)=>a+b):0}
export const pointDice=v=>{const p=dicePoint(v),n=x=>v.filter(y=>y===x).length;if(!p)return[];if(p===13)return[0,1,2,3];const two=new Set(v).size===2,m=Math.max(...v);return[0,1,2,3].filter(i=>two?v[i]===m:n(v[i])===1)};
const die=rnd=>[0,1,2,3].map(()=>1+Math.floor(rnd()*6));
// 玩家最多擲 THROWS 次（沒點的重擲不算），任一次和老闆同點或更大就贏；玩家的骰子完全公平
// 難度只看老闆開幾點 [點數, 比重]：這組合計勝率約 30%。單一點數的三次合計勝率：9 點 67%、10 點 47%、11 點 28%、12 點 13%
export const THROWS=3,BOSS=[[11,.7],[10,.2],[12,.1]];
export function duel(rnd=Math.random){let q=rnd(),t=BOSS[0][0];for(const[p,w]of BOSS){if(q<w){t=p;break}q-=w}let b;do b=die(rnd);while(dicePoint(b)!==t);
 const m=[];for(let n=0;n<THROWS;){const v=die(rnd),p=dicePoint(v);m.push(v);if(p>=t)break;if(p)n++}return{b,m}}
export const POINTS=[10,20,30,50,30,10];                  // 六格的落袋分數，同一輪再進同一格變 2 倍、3 倍
export const points=()=>POINTS.slice();
export const PARTS={                                      // max：最多裝幾個；d、s 是第一個的說明，d2、s2 是第二個的
 lantern:{i:0,max:2,n:'燈籠座',d:'撞到會點火|落袋時圖案塞 2 份',s:'點火的彈珠，圖案塞 2 份',d2:'兩座都撞到|落袋時圖案塞 3 份',s2:'兩座都撞到，圖案塞 3 份'},
 cap:{i:1,max:2,n:'汽水瓶蓋',d:'每撞一次落袋多 20 分|最多加 60 分',s:'每撞一次，落袋多 20 分',d2:'多一個瓶蓋可以撞|加分上限變 120 分',s2:'落袋加分上限變 120'},
 mochi:{i:2,max:2,n:'分身麻糬',d:'撞到變成兩顆|都能得分、塞圖案',s:'撞到就變成兩顆',d2:'分身之後再分身|一顆最多變四顆',s2:'分身再分身，最多四顆'},
 magnet:{i:3,max:1,n:'磁鐵釘',d:'每輪吸住一顆彈珠|直接甩進最高分格',s:'每輪吸一顆，甩進最高分格'},
 rubber:{i:4,max:2,n:'橡皮筋球',d:'塞住一個最低分格|彈開再落一次',s:'塞住最低分格，彈開再落',d2:'再塞住一個低分格|左右兩邊都擋掉',s2:'兩個最低分格都塞住'}};
export const have=(ps,t)=>ps.filter(p=>p===t).length;
export const trim=ps=>ps.filter((t,i)=>PARTS[t]&&have(ps.slice(0,i),t)<PARTS[t].max);   // 舊存檔超過上限的拿掉
// 塞圖案：同一種第一顆換 1 格、第二顆換 2 格、之後各換 1 格，三個轉輪一起換
export function faces(loads){const f=BASE.slice(),cnt={};
 for(const s of loads){cnt[s]=(cnt[s]||0)+1;for(let k=0;k<[0,1,2,1][Math.min(3,cnt[s])];k++){
  let best=-1,bv=1e9;f.forEach((x,i)=>{if(x===s)return;const v=(loads.includes(x)?100:0)+(x===STAR?50:0)-f.filter(y=>y===x).length*5+i*.01;if(v<bv){bv=v;best=i}});
  if(best>=0)f[best]=s}}
 return f}
// 每次有 5% 直接開出三顆星星，其餘照轉輪上的圖案抽
export const spin=(f,rnd=Math.random)=>rnd()<STARS?[STAR,STAR,STAR]:[0,1,2].map(()=>f[Math.floor(rnd()*f.length)]);
export const odds=f=>{const n=c=>f.filter(x=>x===c).length/f.length,s=n(STAR);let p=s**3;for(let i=0;i<5;i++)p+=(n(i)+s)**3-s**3;return STARS+(1-STARS)*p};   // 三連線機率
export function judge(r){const n=r.filter(x=>x!==STAR),c=new Set(n).size;
 if(!n.length)return{kind:3,sym:STAR,mul:TRIPLE[STAR],fever:true};
 if(c===1)return{kind:3,sym:n[0],mul:TRIPLE[n[0]]};
 if(n.length<3)return{kind:2,sym:n[0],mul:PAIR};
 if(c===2)return{kind:2,sym:n.find((x,i)=>n.indexOf(x)!==i),mul:PAIR};
 return{kind:1,mul:1}}
export const reach=(a,b)=>a===b;                          // 聽牌：前兩輪畫面上的圖案一樣才算（星星當百搭時不演出）
