// 規則：純資料與計算，畫面和模擬共用
export const SYM=['香腸','彈珠汽水','燈籠','珍奶','糖葫蘆','星星'],STAR=5;
export const STRIP=[0,1,2,0,3,1,0,4,2,5];               // 底下六格的圖案帶，每射一顆左移一格
const BASE=[0,0,0,1,1,2,2,3,3,4,4,5];                      // 每個轉輪原本的十二格
export const FACES=BASE.length;
export const TRIPLE=[10,10,10,15,15,25],PAIR=3;
export const STALLS=[                                    // 六攤的目標分數
 {n:'香腸攤',goal:250},{n:'汽水攤',goal:600},{n:'燈籠攤',goal:1000},{n:'珍奶攤',goal:1500},{n:'糖葫蘆攤',goal:2000},{n:'廟口大攤',goal:2600}];
export const ROUNDS=4,BALLS=3,LAMPS=6;
export const POINTS=[10,20,30,50,30,10];                  // 六格的落袋分數，同一輪再進同一格變 2 倍、3 倍
export const points=ps=>POINTS.map((v,i)=>v+ps.filter(p=>p==='cap').length*(i===2||i===3?5:0)+ps.filter(p=>p==='rubber').length*(i===0||i===5?10:0));
export const PARTS={
 lantern:{i:0,n:'燈籠座',d:'撞到就多變一格|你塞最多的圖案'},
 cap:{i:1,n:'汽水瓶蓋',d:'中間兩格加 5 分|彈得又高又遠'},
 mochi:{i:2,n:'分身麻糬',d:'撞到變成兩顆|都能得分|也都能塞圖案'},
 magnet:{i:3,n:'磁鐵釘',d:'會吸引附近的|彈珠'},
 rubber:{i:4,n:'橡皮筋球',d:'最旁邊兩格|各加 10 分|超強反彈'}};
// 塞圖案：同一種第一顆換 1 格、第二顆起各換 3 格，三個轉輪一起換
export function faces(loads){const f=BASE.slice(),cnt={};
 for(const s of loads){cnt[s]=(cnt[s]||0)+1;for(let k=0;k<[0,1,3,3][Math.min(3,cnt[s])];k++){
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
