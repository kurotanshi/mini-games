// 規則：純資料與計算，畫面和模擬共用
export const SYM=['香腸','彈珠汽水','燈籠','珍奶','糖葫蘆','星星'],STAR=5;
export const STRIP=[0,1,2,0,3,1,0,4,2,5];               // 底下六格的圖案帶，每射一顆左移一格
const BASE=[0,0,0,1,1,2,2,3,3,4,4,5];                      // 每個轉輪原本的十二格
export const FACES=BASE.length;
export const TRIPLE=[10,10,10,15,15,25],PAIR=3;
export const STALLS=[                                    // 六攤的目標分數
 {n:'香腸攤',goal:600},{n:'汽水攤',goal:1500},{n:'燈籠攤',goal:2500},{n:'珍奶攤',goal:3600},{n:'糖葫蘆攤',goal:4800},{n:'廟口大攤',goal:6200}];
export const ROUNDS=4,BALLS=3,LAMPS=6;
export const POINTS=[10,20,30,50,30,10];                  // 六格的落袋分數，同一輪再進同一格變 2 倍、3 倍
export const points=()=>POINTS.slice();
export const PARTS={                                      // d：卡片說明，s：裝上時的一句話
 lantern:{i:0,n:'燈籠座',d:'撞到會點火|落袋時圖案|塞 2 份',s:'點火的彈珠，圖案塞 2 份'},
 cap:{i:1,n:'汽水瓶蓋',d:'每撞一次|落袋多 20 分|最多加 60',s:'每撞一次，落袋多 20 分'},
 mochi:{i:2,n:'分身麻糬',d:'撞到變兩顆|都能得分|都塞圖案',s:'撞到就變成兩顆'},
 magnet:{i:3,n:'磁鐵釘',d:'每輪吸住一顆|直接甩進|最高分的格子',s:'每輪吸一顆，甩進最高分格'},
 rubber:{i:4,n:'橡皮筋球',d:'塞住一個|最低分的格子|彈開再落一次',s:'塞住最低分格，彈開再落'}};
// 塞圖案：同一種第一顆換 1 格、第二顆換 2 格、之後各換 1 格，三個轉輪一起換
export function faces(loads){const f=BASE.slice(),cnt={};
 for(const s of loads){cnt[s]=(cnt[s]||0)+1;for(let k=0;k<[0,1,2,1][Math.min(3,cnt[s])];k++){
  let best=-1,bv=1e9;f.forEach((x,i)=>{if(x===s)return;const v=(loads.includes(x)?100:0)+(x===STAR?50:0)-f.filter(y=>y===x).length*5+i*.01;if(v<bv){bv=v;best=i}});
  if(best>=0)f[best]=s}}
 return f}
export const spin=(f,rnd=Math.random)=>[0,1,2].map(()=>f[Math.floor(rnd()*f.length)]);
export function judge(r){const n=r.filter(x=>x!==STAR),c=new Set(n).size;
 if(!n.length)return{kind:3,sym:STAR,mul:TRIPLE[STAR],fever:true};
 if(c===1)return{kind:3,sym:n[0],mul:TRIPLE[n[0]]};
 if(n.length<3)return{kind:2,sym:n[0],mul:PAIR};
 if(c===2)return{kind:2,sym:n.find((x,i)=>n.indexOf(x)!==i),mul:PAIR};
 return{kind:1,mul:1}}
export const reach=(a,b)=>a===b;                          // 聽牌：前兩輪畫面上的圖案一樣才算（星星當百搭時不演出）
