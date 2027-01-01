// 點陣引擎：遊戲先畫進一張很小的圖（一個像素＝一顆燈），再放大成一顆顆燈點，彈珠是白光燈點（透明度當記號，0 就是彈珠）
// 燈只有紅、綠兩種，兩種一起亮是橘色，每種四段亮度。p 是一顆燈佔幾個世界單位
import{G,W as WORD}from'./glyphs.js?v=1';
const COLS=192,p=1024/COLS,C={R:'#ff0000',G:'#00ff00',A:'#ffa000',K:'#000000'},DIM=[0,.25,.5,.75,1];
const hyp=Math.hypot,TAU=Math.PI*2;
// 顏色：只看色相，轉成三種燈色之一；l 是亮度（四段）
const col=(c,l=1)=>{const h=C[c]||c,n=parseInt(h.slice(1),16),r=n>>16,g=n>>8&255;const q=g/Math.max(1,r),b=q<.42?[255,0]:q<1.05?[255,160]:[0,255];return h===C.K?h:`rgb(${b[0]*l|0},${b[1]*l|0},0)`};
const canv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const bits=(x,[w,R],X,Y,k=1)=>{R.forEach((h,j)=>{let s=-1;const b=[...h].map(q=>parseInt(q,16).toString(2).padStart(4,'0')).join('').padStart(w,'0').slice(-w);for(let i=0;i<=w;i++){const on=b[i]==='1';if(on&&s<0)s=i;if(!on&&s>=0){x.fillRect(X+s*k,Y+j*k,(i-s)*k,k);s=-1}}})};
// ---- 在燈點座標上畫圖的小工具 ----
function pen(x){const W=x.canvas.width,H=x.canvas.height,P={x,W,H,
 w:(s,z)=>[...String(s)].reduce((a,c)=>a+(G[z][c]?.[0]??(z==='B'?10:z/2))+(z==='B'?2:0),z==='B'?-2:0),
 fit:(s,zs,max)=>zs.find(z=>P.w(s,z)<=max)??zs[zs.length-1],
 h:z=>z==='B'?G.B['國']?.[1].length??28:z,
 text(s,X,Y,z,c='A',o={}){s=String(s);const w=P.w(s,z);X=Math.round(o.al==='mid'?X-w/2:o.al==='right'?X-w:X);Y=Math.round(Y);
  const go=(dx,dy)=>{let q=X+dx;for(const ch of s){const g=G[z][ch];if(g&&q<W&&q+g[0]>0)bits(x,g,q,Y+dy);q+=(g?.[0]??(z==='B'?10:z/2))+(z==='B'?2:0)}};
  if(o.out){x.fillStyle=C.K;for(const[a,b]of[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,1],[1,-1],[-1,1]])go(a,b)}x.fillStyle=col(c,o.l);go(0,0);return X+w},
 rect(X,Y,w,h,c,l){x.fillStyle=col(c,l);x.fillRect(Math.round(X),Math.round(Y),Math.round(w),Math.round(h))},
 box(X,Y,w,h,c,l,t=1){P.rect(X,Y,w,t,c,l);P.rect(X,Y+h-t,w,t,c,l);P.rect(X,Y,t,h,c,l);P.rect(X+w-t,Y,t,h,c,l)},
 dot(X,Y,c,l){x.fillStyle=col(c,l);x.fillRect(Math.round(X),Math.round(Y),1,1)},
 disc(X,Y,r,c,l){x.fillStyle=col(c,l);for(let j=Math.floor(-r-1);j<=r+1;j++){const w=r*r-j*j;if(w>=0){const a=Math.round(X-Math.sqrt(w)),b=Math.round(X+Math.sqrt(w));x.fillRect(a,Math.round(Y)+j,b-a+(Number.isInteger(X)?1:0),1)}}},
 fn(X,Y,w,h,f){for(let j=0;j<h;j++)for(let i=0;i<w;i++){const c=f((i+.5)/w*2-1,(j+.5)/h*2-1,i,j);if(c)Array.isArray(c)?P.dot(X+i,Y+j,c[0],c[1]):P.dot(X+i,Y+j,c)}},
 // 一圈會跑的燈
 chase(X,Y,w,h,n,c='A'){let k=0;const f=(a,b)=>{const q=(((k++-n)%6)+6)%6<3;P.dot(a,b,q?c:'R',q?1:.5)};for(let i=0;i<w;i++)f(X+i,Y);for(let i=1;i<h;i++)f(X+w-1,Y+i);for(let i=w-2;i>=0;i--)f(X+i,Y+h-1);for(let i=h-2;i>0;i--)f(X,Y+i)},
 run(s,Y,z,c,t,v=26,x0=0,x1=W){x.save();x.beginPath();x.rect(x0,Y,x1-x0,P.h(z));x.clip();const w=P.w(s,z)+28;for(let q=x0-Math.floor(t*v)%w;q<x1;q+=w)P.text(s,q,Y,z,c);x.restore()},
 clear(){x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,H)}};return P}
// ---- 圖案：每顆燈各自判斷亮不亮，u、v 是 -1 到 1，e 是一顆燈的大小 ----
const rot=(u,v,a)=>[u*Math.cos(a)+v*Math.sin(a),-u*Math.sin(a)+v*Math.cos(a)];
const SY=[
 (u,v,e)=>{[u,v]=rot(u,v,.7);if(Math.abs(u)<e*.9&&v>.6&&v<1.25)return'A';const d=hyp(u,Math.max(0,Math.abs(v+.2)-.52));if(d>.44)return;return Math.abs(((v+u*.5+9)%.36)-.18)<e*.55&&Math.abs(u)<.3?'A':'R'},
 (u,v,e)=>{if(v<-.66)return Math.abs(u)<.26&&v>-.98?'R':0;const w=v<-.5?.22:v<-.22?.34:v<-.05?.24:.44;if(Math.abs(u)>w||v>.96)return;if(hyp(u,v+.36)<.16)return'A';return Math.abs(u)>w-e*1.1||v>.96-e*1.1||v>.34?'G':0},
 (u,v,e)=>{if(Math.abs(u)<.3&&(Math.abs(v+.8)<e*.8||Math.abs(v-.48)<e*.8))return'A';if(v>.5)return Math.abs(u)<(v>.68?.17:e*.6)&&v<1?'R':0;const d=hyp(u/.86,(v+.16)/.58);if(d>1)return;return Math.abs(Math.abs(u/Math.sqrt(1-Math.min(.99,((v+.16)/.58)**2)))-.44)<e*.62?'A':'R'},
 (u,v,e)=>{if(v<-.5&&Math.abs(u-.1-(-.5-v)*.35)<e*.95&&v>-1)return'R';if(Math.abs(v+.5)<e*.8)return Math.abs(u)<.68?'A':0;const w=.56-(v+.5)*.13;if(v<-.5||v>.95||Math.abs(u)>w)return;if(v>.28&&v<.86){const r=Math.floor((v-.28)/.29),m=((u+9+(r%2)*.16)%.32)-.16;if(hyp(m,(v-.28-r*.29)-.145)<.115)return 0}return Math.abs(u)>w-e||v>.95-e||v>-.16?'A':0},
 (u,v,e)=>{[u,v]=rot(u,v,.7);for(const c of[-.82,-.2,.42])if(hyp(u,v-c)<.33)return hyp(u+.12,v-c+.11)<e*.75?'A':'R';return Math.abs(u)<e*.9&&v>.6&&v<1.3?'A':0},
 (u,v)=>{const r=hyp(u,v-.06),s=TAU/5,a=Math.atan2(u,-(v-.06)),q=Math.abs(((a+s*5.5)%s)-s/2);return r*(Math.sin(q)*.95+Math.cos(q)*.309)<.309?'A':0}];
// 零件：外圈一圈燈點，中間是圖案
const cup=(f)=>(u,v,e)=>{const r=hyp(u,v),a=Math.atan2(v,u);if(r>.86&&r<.99)return((a/TAU*20+40)%1)<.55?'A':0;return f(u/.74,v/.74,e*1.3)};
const PA=[cup((u,v,e)=>SY[2](u,v,e)),
 cup((u,v)=>{const a=Math.atan2(v,u),r=hyp(u,v);if(r>.86+.1*Math.cos(a*12))return;return r>.62?'G':r<.34?'G':0}),
 cup((u,v)=>hyp(u+.38,v-.12)<.5?(hyp(u+.52,v+.06)<.13?'A':'R'):hyp(u-.42,v+.14)<.46&&hyp(u+.38,v-.12)>.62?(hyp(u-.3,v+.3)<.12?'R':'A'):0),
 cup((u,v)=>{const r=hyp(u,v+.1);if(v<-.1?r<.82&&r>.38:Math.abs(u)>.38&&Math.abs(u)<.82&&v<.82)return v>.42?'A':'R'}),
 cup((u,v)=>{const r=hyp(u,v);if(r>.9)return;const b=Math.floor((u*.8+v*.6+3)*4.2),c=Math.floor((u*.5-v*.9+3)*3.4);return b%3===0?'R':c%3===0?'G':b%3===1?'A':0}),
 (u,v)=>hyp(u,v)<.98?'R':0];
const atlas=(fs,z,e=2/24)=>{const c=canv(fs.length*z,z),P=pen(c.getContext('2d'));fs.forEach((f,i)=>P.fn(i*z,0,z,z,(u,v)=>f(u,v,e)));return c};
// 老闆的臉：粗線條，三種表情（等你擲、大笑、抱頭）
const face=m=>(u,v)=>{const x=Math.abs(u),L=.05;
 if(v>.62){const s=.62+(v-.62)*.9;if(x<s)return x<.34&&v<.7?0:x>.3&&x<.4?0:'R';return}                 // 背心
 if(m===2&&v<.62){const a=x-.64,b=v+.26;if(b>-.42&&b<.14&&Math.abs(a)<.23){if(Math.abs(a)>.2||b>.1&&a<-.1)return 0;const f=Math.floor((a+.2)/.1),top=-.38+[.05,0,.02,.1][Math.min(3,f)];return b<top?0:b<-.08&&((a+.2)%.1)<.03?0:'A'}if(b>=.14&&Math.abs(a-.02-(b-.14)*.16)<.13)return Math.abs(a-.02-(b-.14)*.16)<.095?'A':0}
 const r=hyp(u/.60,(v+.04)/.72);if(hyp((x-.63)/.11,(v-.02)/.17)<1)return'A';if(r>1)return;if(r>.915)return'A';
 if(v<-.46&&x<.07+.0*v&&v>-.66)return'A';                                                                  // 頭頂一根毛
 const by=m===0?-.26-x*.10:m===1?-.34+x*.16:-.30-x*.0+(x-.26)*.55;if(Math.abs(v-by)<.045&&x>.11&&x<.42)return'R';   // 眉毛
 if(m===1){if(Math.abs(v+.10+Math.cos((x-.26)*11)*.07)<.035&&x>.13&&x<.39)return'A'}                       // 瞇眼笑
 else{const d=hyp(x-.26,v+.08);if(m===2?d<.15&&d>.09||d<.035:d<.075)return'A'}
 if(hyp(u/.12,(v-.14)/.085)<1)return'R';                                                                   // 鼻子
 if(m===1){if(v>.28&&v<.28+.30*Math.sqrt(Math.max(0,1-(x/.36)**2))&&x<.36)return v<.35&&!(u>.04&&u<.13)?'A':'R'}   // 大笑缺一顆牙
 else if(m===2){const d=hyp(u/.17,(v-.42)/.13);if(d<1)return d>.7?'R':0}
 else if(Math.abs(v-.38-.05*Math.cos(u*7))<.03&&x<.22)return'R'};
export default function matrix({T,lerp}){
 const wav=(x,a,b)=>{const g=x.createLinearGradient(0,a,0,b);return g};
 // ---- 貼圖：名字對應到畫法，不用下載圖檔 ----
 const words=k=>{const[w,R]=WORD[k],c=canv(w+4,R.length+4),x=c.getContext('2d'),two={'w-clear':['G','G'],'w-over':['R','R'],'w-endless':['G','A'],'w-combo':['A','G']}[k]||['A','R'];
  x.fillStyle=C.K;for(let a=0;a<5;a++)for(let b=0;b<5;b++)if(a%4===0||b%4===0||a+b<4)bits(x,[w,R],a,b);
  const cut=Math.round(R.length*.5);x.fillStyle=col(two[0]);bits(x,[w,R.slice(0,cut)],2,2);x.fillStyle=col(two[1]);bits(x,[w,R.slice(cut)],2,2+cut);return c};
 const fy=y=>Math.round((y-176)/p),fx=x=>Math.round(x/p);
 const IMG={
  street:()=>{const c=canv(8,8);c.getContext('2d').fillRect(0,0,8,8);return c},
  title:()=>{const c=canv(192,420);c.anim=(t,P)=>titleArt(P,t);return c},
  board(){const c=canv(192,342),P=pen(c.getContext('2d'));P.rect(0,0,192,342,'K');P.rect(0,32,192,1,'R');P.rect(0,302,192,1,'R');
   P.box(2,311,52,21,'A',.5);P.box(70,311,60,21,'R',.75);for(let i=0;i<6;i++)P.rect(57+i*2-(i>2?0:0),321,1,1,'A',.5);return c},
  field(){const c=canv(192,532),P=pen(c.getContext('2d'));P.rect(0,0,192,532,'K');
   const L=fx(26)-1,R=fx(936)+1,B=fy(2752);P.rect(L,fy(196),1,532,'R');P.rect(L,fy(196)-1,fx(820)-L,1,'R');P.rect(R,fy(330),1,532,'R');
   const cv=[[820,196],[885,216],[922,262],[936,330]];for(let i=0;i<3;i++)for(let k=0;k<30;k++)P.dot(fx(lerp(cv[i][0],cv[i+1][0],k/30))+1,fy(lerp(cv[i][1],cv[i+1][1],k/30))-1,'R');
   for(let y=8;y<532;y+=6)P.rect(fx(978),y,2,2,'A',.5);                                                     // 發射道
   for(const x of[180,341,495,648,799]){const q=fx(x);P.rect(q-1,B,3,532-B,'R');P.disc(q,B,1,'A')}
   for(let y=40;y<B-20;y+=44){for(let k=0;k<4;k++){P.dot(L+3+k,y+k,'G',.5);P.dot(L+3+k,y+6-k+1,'G',.0);P.dot(R-3-k,y+k,'G',.5)}}
   return c},
  curtain(){const c=canv(192,342),P=pen(c.getContext('2d'));P.fn(0,0,192,342,(u,v,i,j)=>{const a=Math.min(i,191-i),q=((j+a)%24+24)%24;return q<8?['R',1]:q<10?'A':q<18?['R',.25]:'K'});P.rect(95,0,2,342,'A');return c},
  reel(){const c=canv(216,144);c.anim=(t,P)=>{P.clear();const n=Math.floor(t*9);P.rect(20,14,176,116,'K');[[173,418],[455,696],[734,978]].forEach(([a,b])=>P.x.clearRect(Math.round(a*.1875),35,Math.round((b-a)*.1875),74));
    P.chase(20,14,176,116,n);P.chase(22,16,172,112,-n);P.box(25,19,166,106,'R',.5);[[173,418],[455,696],[734,978]].forEach(([a,b])=>P.box(Math.round(a*.1875)-1,34,Math.round((b-a)*.1875)+2,76,'R',1));
    for(let k=0;k<5;k++)for(const s of[0,1])for(let j=-2;j<3;j++){const X=8+k*3-Math.abs(j);P.dot(s?215-X:X,72+j,'A',(n+k)%5===0?1:.25)}};return c},
  sym:()=>{const c=atlas(SY,240);return c},parts:()=>atlas(PA,240),
  holds:()=>atlas([(u,v,e)=>{const c=SY[2](u,v,2/12);return c&&'A'},(u,v,e)=>SY[2](u,v,2/12)],96),
  gate(){const c=canv(42,44);c.anim=(t,P)=>{P.clear();for(let j=0;j<4;j++)P.rect(1-(j<2?1:0),2+j,40+(j<2?2:0),1,'R');P.rect(3,9,36,2,'R');P.rect(4,6,4,38,'R');P.rect(34,6,4,38,'R');P.rect(19,6,4,3,'A');
    const k=Math.floor(t*6)%4;for(let j=0;j<3;j++)for(let i=0;i<5;i++)for(const s of[0,1])P.dot(s?24-4+i-3:17+4-i+3-0-3,0,'K',0);
    for(let j=0;j<3;j++)for(let i=0;i<7;i++){P.dot(14+i,16+j*8+Math.round(i*.7),'G',j===k?1:.25);P.dot(27-i,16+j*8+Math.round(i*.7),'G',j===k?1:.25)}};return c},
  sign(){const c=canv(188,76);c.anim=(t,P)=>{P.rect(0,0,188,76,'K');P.chase(1,1,186,74,Math.floor(t*9));P.box(4,4,180,68,'R',.5)};return c},
  plate:()=>canv(4,4),button(){const c=canv(96,24),P=pen(c.getContext('2d'));P.rect(0,0,96,24,'K');P.box(0,0,96,24,'A');return c},
  spin:()=>canv(4,4),card:()=>canv(4,4),
  'd-scene'(){const c=canv(192,342),P=pen(c.getContext('2d'));P.rect(0,0,192,342,'K');
   P.fn(0,62,192,104,(u,v,i,j)=>{const d=Math.floor((Math.abs(i-95.5)+Math.abs(j-58))/5)%4;return d===0&&(i+j)%2?['R',.5]:d===1&&(i+j)%2?['A',.25]:0});
   P.rect(0,175,192,2,'A');P.rect(0,178,192,1,'R');for(let i=0;i<12;i++)for(let j=0;j<4;j++)P.rect(i*16+j*2,181+j,8,1,'R',.5);P.rect(0,186,192,1,'R');return c},
  'd-boss0':()=>boss(0),'d-boss1':()=>boss(1),'d-boss2':()=>boss(2),
  'd-bowl'(){const c=canv(131,102),P=pen(c.getContext('2d'));P.fn(0,0,131,102,(u,v)=>{const r=hyp(u,v);if(r>1)return;if(r>.965)return'A';if(r>.90)return'K';if(r>.875)return'R';const q=hyp(u/.5,(v-.12)/.5);return q>.97&&q<1.03?['R',.25]:'K'});return c},
  'd-dice'(){const z=96,c=canv(z*3,z*2),P=pen(c.getContext('2d')),q=.25,D=[[[.5,.5]],[[q,q],[1-q,1-q]],[[q,q],[.5,.5],[1-q,1-q]],[[q,q],[1-q,q],[q,1-q],[1-q,1-q]],[[q,q],[1-q,q],[.5,.5],[q,1-q],[1-q,1-q]],[[q,.22],[q,.5],[q,.78],[1-q,.22],[1-q,.5],[1-q,.78]]];
   D.forEach((d,i)=>{const X=i%3*z,Y=(i/3|0)*z;P.rect(X,Y,z,z,'A');for(const[a,b]of d)P.disc(X+a*z,Y+b*z,i?10.5:17,i===0||i===3?'R':'K')});return c}};
 const boss=m=>{const c=canv(122,122),P=pen(c.getContext('2d'));P.fn(0,0,122,122,(u,v)=>hyp(u/.72,(v+.04)/.82)<1||v>.58&&Math.abs(u)<.95?'K':0);P.fn(0,0,122,122,face(m));return c};
 // 標題畫面
 const titleArt=(P,t)=>{P.rect(0,0,192,420,'K');P.x.save();P.x.translate(0,14);P.run('歡迎光臨　夜市彈珠霸　今日開攤　香腸　彈珠汽水　燈籠　珍奶　糖葫蘆',26,16,'R',t,34);
  const n=Math.floor(t*9);P.chase(2,46,188,164,n);P.chase(4,48,184,160,-n);
  P.x.fillStyle=col('G');bits(P.x,WORD.t1,42,54);const[w,R]=WORD.t2,f=Math.floor(t*2)%4,cut=f===3?R.length:R.length>>1;P.x.fillStyle=col('A');bits(P.x,[w,R.slice(0,cut)],10,130);P.x.fillStyle=col('R');bits(P.x,[w,R.slice(cut)],10,130+cut);
  for(let i=0;i<3;i++){const X=33+i*44,o=Math.round(Math.max(0,1-((t*.3+i*.12)%1)*2.2)*6*40);P.box(X-2,216,42,42,'A',.5);P.x.save();P.x.beginPath();P.x.rect(X-1,217,40,40);P.x.clip();for(let k=-1;k<8;k++){const y=219-o%240+k*40;if(y>170&&y<260)P.x.drawImage(tex.sym.image,((5-i*2+k)%6+6)%6*240,0,240,240,X+1,y,36,36)}P.x.restore()}
  P.run('三顆星星大放送　落同一格分數加倍　彈珠穿過門多開一次獎',274,16,'G',t,26);P.x.restore()};
 // ---- 文字標籤各自的排版（w、h 都是燈點） ----
 const fmt=n=>String(Math.round(n));
 const LAY={
  hud(P,d,s){P.rect(0,0,192,19,'K');P.rect(3,4,2,9,'A');P.rect(7,4,2,9,'A');P.text(d.n,14,1,P.fit(d.n,[16,12],62),'G');P.text('剩'+d.left+'輪',190,1,16,'A',{al:'right'});
   const a=fmt(s),b='/'+fmt(d.goal),w=P.w(a+b,12),X=Math.round(113-w/2);P.text(a,X,0,12,'A');P.text(b,X+P.w(a,12),0,12,'A',{l:.5});const k=Math.min(1,s/d.goal);for(let i=0;i<16;i++)P.rect(81+i*4,14,3,3,k*16>i?'G':'R',k*16>i?1:.5);P.rect(0,18,192,1,'R')},
  plate(P,d,a,m,hot){const s=fmt(a),e=m==null||m===1?'':'×'+m,z=P.w(s+e,16)<=P.W-2?16:12,w=P.w(s+e,z),X=Math.round((P.W-w)/2),y=Math.round((P.H-z)/2);P.text(s,X,y,z,'A');if(e)P.text(e,X+P.w(s,z),y,z,hot?'G':'R')},
  pts(P,d,n,m,top){const s=String(n*m);if(top)P.rect(1,0,P.W-2,P.H,'A');else P.rect(1,0,P.W-2,P.H,'K');P.text(s,P.W/2,-0.5,12,top?'K':m>1?'G':'A',{al:'mid'})},
  strip(P,d){P.rect(0,0,P.W,P.H,'K');P.box(0,0,P.W,P.H,'R');const top=Math.max(...d.v);d.cx.forEach((c,k)=>{const X=Math.round(c/p);if(d.s[k]!=null)P.x.drawImage(tex.sym.image,d.s[k]*240,0,240,240,X-13,4,13,13);P.text(d.v[k],X+1,4,12,d.v[k]===top?'G':'A');if(k)P.rect(X-15,3,1,P.H-6,'R',.5)})},
  tip(P,d,s){const z=P.fit(s,[12],P.W),w=P.w(s,z);P.rect((P.W-w)/2-6,0,w+12,P.H,'K');P.box(Math.round((P.W-w)/2-6),0,w+12,P.H,'G');P.text(s,P.W/2,(P.H-12)/2-.5,z,'A',{al:'mid'})},
  pop(P,{a,b}){const z=P.fit(a,['B',16,12],P.W-2);P.text(a,P.W/2,z==='B'?1:10,z,'A',{al:'mid',out:1});if(b)P.text(b,P.W/2,P.H-14,P.fit(b,[12],P.W),'G',{al:'mid',out:1})},
  sign(P,d,a,b,c){const B=P.h('B');if(b==null){P.text(a,P.W/2,c?4:12,P.fit(a,['B',16,12],P.W-6),'A',{al:'mid'});if(c)P.text(c,P.W/2,42,12,'G',{al:'mid'})}
   else{P.text(a,P.W/2,0,P.fit(a,[16,12],P.W-6),'R',{al:'mid'});const z=P.fit(b,['B',16,12],P.W-6);P.text(b,P.W/2,z==='B'?18:24,z,'A',{al:'mid'});if(c)P.text(c,P.W/2,49,12,'G',{al:'mid'})}},
  btn(P,d){P.rect(0,0,P.W,P.H,'A');P.rect(0,0,1,1,'K');const z=P.fit(d.s,[16,12],P.W-4);P.text(d.s,P.W/2,(P.H-z)/2,z,'K',{al:'mid'})},
  card(P,d){P.rect(0,0,P.W,P.H,'K');P.box(0,0,P.W,P.H,'R');P.box(2,2,P.W-4,P.H-4,'A',.5);P.text(d.n,58,5,16,'G');d.f.forEach((q,i)=>P.text(q,58,25+i*14,12,'A'));if(d.two){P.rect(P.W-46,6,40,14,'R');P.text('第2個',P.W-26,6.5,12,'K',{al:'mid'})}},
  combo(P,d){P.rect(0,0,P.W,P.H,'R');P.rect(1,1,P.W-2,P.H-2,'K');P.text('組合技',3,1,12,'G');P.run(d.s+'　',1,12,'A',clock,30,42,P.W-2)},
  tag(P,d,v,hot){P.rect(0,0,P.W,P.H,'K');P.box(0,0,P.W,P.H,hot?'A':'R');P.text(d.who,4,(P.H-12)/2-.5,12,'G');if(v)P.text(v,P.W-4,(P.H-(P.w(v,16)>P.W-32?12:16))/2,P.w(v,16)>P.W-32?12:16,'A',{al:'right'})},
  msg(P,d,s){P.rect(0,0,P.W,P.H,'K');P.box(0,0,P.W,P.H,'G');const z=P.fit(s,[16,12],P.W-6);P.text(s,P.W/2,(P.H-z)/2,z,'A',{al:'mid'})},
  knobBase(P){P.rect(0,0,P.W,P.H,'K');P.box(0,0,P.W,P.H+9,'A',.75);for(let i=0;i<6;i++)for(let k=0;k<5;k++){P.dot(P.W/2-k-1,24+i*7-k*.6+2,'A',.25);P.dot(P.W/2+k,24+i*7-k*.6+2,'A',.25)}},
  knob(P){const c=P.W/2;P.disc(c,c,c-.5,'K');P.disc(c,c,c-2,'R');P.text('發',c-12,c-6.5,12,'K');P.text('射',c,c-6.5,12,'K')},
  ring(P){const c=P.W/2;P.disc(c,c,c-.5,'K');for(let a=0;a<72;a++)P.dot(c+Math.cos(a/72*TAU)*(c-2.5),c+Math.sin(a/72*TAU)*(c-2.5),'A',a%6<3?1:.25)},
  cap(P,d,n=0){const c=P.W/2;P.disc(c,c,37,'R');P.x.fillStyle=C.K;const[w,R]=WORD.stop;bits(P.x,[w,R],Math.round(c-w/2),Math.round(c-R.length/2)-(n>=0?5:0));for(let i=0;i<3&&n>=0;i++){P.disc(c+(i-1)*12,c+30.5,4,'K');P.disc(c+(i-1)*12,c+30.5,2.6,i<n?'G':'R',i<n?1:.5)}},
  spring(P){for(let i=0;i<14;i++)P.rect(0,i*3,P.W,1,'A',.75)},
  lamp(P){const c=P.W/2;P.disc(c,c,c-1,'A')},
  arrow(P){const c=P.W/2;P.rect(c-3,0,6,17,'G');for(let i=0;i<10;i++)P.rect(c-10+i,17+i,20-i*2,1,'G')},
  none(){}};
 // ---- 給主程式用的接口 ----
 const TN=8,hist=new Map(),m4=new T.Matrix4(),cl=new T.Color(),tex={},anims=[],lives=[];let clock=0,eng=null,step=0;
 const mk=c=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.minFilter=t.magFilter=1003;t.generateMipmaps=false;return t};
 const U={t:{value:null},n:{value:new T.Vector2()},a:{value:new T.Vector2()},b:{value:new T.Vector2()},s:{value:new T.Vector2()}};
 // 圓的東西（彈珠、釘子）：圓心和大小都對齊燈點，移動時形狀不會一直變
 const round=(R,frag)=>new T.ShaderMaterial({transparent:true,blending:0,depthTest:false,depthWrite:false,uniforms:{n:U.n,R:{value:R}},
    vertexShader:`uniform vec2 n;uniform float R;varying vec3 c;varying vec2 k;void main(){mat4 m=modelViewMatrix;k=vec2(1.);
 #ifdef USE_INSTANCING
  m=m*instanceMatrix;
 #endif
 #ifdef USE_INSTANCING_COLOR
  k=instanceColor.rg;
 #endif
  vec4 o=projectionMatrix*m*vec4(0.,0.,0.,1.),e=projectionMatrix*m*vec4(R,0.,0.,1.);vec2 q=(o.xy/o.w*.5+.5)*n;float r=floor((e.x/e.w-o.x/o.w)*.5*n.x+.5);c=vec3(floor(q)+.5,r);
  vec2 v=c.xy+normalize(position.xy+vec2(1e-5))*length(position.xy)/R*(r+4.);gl_Position=vec4(v/n*2.-1.,0.,1.);}`,
    fragmentShader:`varying vec3 c;varying vec2 k;`+frag});
 const M={p,env:null,U,pin:R=>round(R,'void main(){if(length(gl_FragCoord.xy-c.xy)>c.z+.3)discard;gl_FragColor=vec4(vec3(.50,.17,0.)*k.x,1.);}'),balls:[],
  tex(k){const c=k.startsWith('w-')?words(k):IMG[k](),t=mk(c);tex[k]=t;if(c.anim){const P=pen(c.getContext('2d'));const go=()=>{c.anim(clock,P);t.needsUpdate=true};anims.push({k,go});if(k!=='title')go()}return t},
  ready(){anims.forEach(a=>a.go())},
  // 標籤的畫布就是燈點；有 id 的走自己的排版
  label(w,h,draw,o,plane){const cw=Math.max(1,Math.round((o.mw||w)/p)),ch=Math.max(1,Math.round((o.mh||h)/p)),c=Object.assign(canv(cw,ch),{ox:((o.mw||w)-w)/2/p}),x=c.getContext('2d',{willReadFrequently:!o.id}),t=mk(c),m=plane(t,cw*p,ch*p,o),P=pen(x),q=1/p,lay=LAY[o.id];
   m.redraw=(...a)=>{P.clear();if(lay)lay(P,o.d?.()||{},...a);else{x.setTransform(q,0,0,q,0,0);x.textAlign='center';x.textBaseline='middle';draw(x,...a);const d=x.getImageData(0,0,cw,ch),v=d.data;for(let i=3;i<v.length;i+=4)v[i]=v[i]<128?0:255;x.putImageData(d,0,0)}t.needsUpdate=true};
   if(o.id==='combo')lives.push(m);return m},
  txt(x,s,px,py,size,fill,o={}){const P=pen(x),t=size/p,zs=t>=14.5?['B',16,12]:t>=10?[16,12]:[12],z=P.fit(s,zs,P.W-2),w=P.w(s,z),h=P.h(z),X=px/p+(x.canvas.ox||0),al=o.al||'center';let a=al==='center'?X-w/2:al==='right'?X-w:X;if(al==='center')a=Math.max(1,Math.min(P.W-1-w,a));x.save();x.setTransform(1,0,0,1,0,0);P.text(s,a,py/p-h/2,z,fill,{out:o.st?1:0});x.restore()},
  // 加亮的圖層不要動到透明度，那是用來認出彈珠的記號
  add(m){m.blending=5;m.blendSrc=204;m.blendDst=201;m.blendSrcAlpha=200;m.blendDstAlpha=201},
  // 背景：攤名放大，暗暗地捲過檯面
  back(field,plane,Y){const K=3,V=170,HB=G.B['國'][1].length,c=canv(64,HB),P=pen(c.getContext('2d')),t=mk(c);t.wrapS=1000;const ms=[1000,1760,2460].map(y=>plane(t,V*p,HB*K*p,{ro:1.5,to:field,x:-31,y:Y(y),uv:[0,1,0,1]}));let old='',w=64;
   M.name=s=>{if(s===old)return;old=s;w=P.w(s,'B')+14;c.width=w;pen(c.getContext('2d')).text(s,7,0,'B','R',{l:.25});t.dispose();t.needsUpdate=true;ms.forEach(q=>{const a=q.geometry.attributes.uv;for(const i of[1,3])a.setX(i,V/K/w);a.needsUpdate=true})};
   const f=canv(128,16),fp=pen(f.getContext('2d')),ft=mk(f);f.hold=plane(ft,128*p,16*p,{ro:4,to:field.parent,x:-512+70*p,y:Y(1852)});anims.push({k:'foot',go(){fp.clear();fp.run(`歡迎光臨${old}　落同一格分數加倍　三顆星星大放送　`,0,16,'G',clock,22);ft.needsUpdate=true}});
   M.scroll=s=>t.offset.x=Math.floor(s*10*K)/K/w},
  init(E){eng=E;const{scene}=E;const key=round(M.balls[0].geometry.parameters.radius,`void main(){vec2 v=gl_FragCoord.xy-c.xy;float d=length(v),r=c.z+.3;bool tr=k.y<.1;if(d>r+(tr?0.:1.1))discard;if(d>r){gl_FragColor=vec4(0.,0.,0.,1.);return;}
  float h=length(v-c.z*vec2(-.28,.30))/c.z,l=tr?k.x:h<.62?1.:h<1.02?.75:.5;l=pow(l,2.2);gl_FragColor=k.x>1.5?vec4(l,l*.35,0.,1.):vec4(vec3(l),0.);}`);M.key=key;
   scene.traverse(o=>{if(o.material?.blending===2)M.add(o.material);if(o.material?.map&&o.material.map===tex.title)M.tt=o;if(o.material?.map&&o.material.map===tex.reel)M.re=o});
   if(M.re){const g=M.re.geometry.parameters,k=new T.Mesh(new T.PlaneGeometry((g.width||216*p)*.8,(g.height||144*p)*.78),new T.MeshBasicMaterial({color:0,transparent:true,depthTest:false,depthWrite:false}));k.renderOrder=9.5;M.re.add(k)}   // 轉輪後面墊黑，鋼珠不會從縫裡露出來
   if(M.tt){const k=new T.Mesh(new T.PlaneGeometry(1400,420*p),new T.MeshBasicMaterial({color:0,transparent:true,depthTest:false,depthWrite:false}));k.renderOrder=21.9;k.onBeforeRender=()=>{k.material.opacity=M.tt.material.opacity};M.tt.add(k)}
   M.balls.forEach(o=>o.material=key);
   // 拖尾：沿著剛剛走過的路，越來越小、越來越暗。畫在釘子底下
   M.tails=[M.balls[0],M.balls[M.balls.length-1]].map(b=>{const o=new T.InstancedMesh(b.geometry,key,48*TN);o.count=0;o.frustumCulled=false;o.renderOrder=2.5;o.layers.mask=b.layers.mask;b.parent.add(o);return o});
   const q=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:U,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`uniform sampler2D t;uniform vec2 n,a,b,s;
 float qt(float m,float d){return floor(min(m,1.)*4.+.5+d)/4.;}
 vec3 led(ivec2 c){if(c.x<0||c.y<0||c.x>=int(n.x)||c.y>=int(n.y))return vec3(0.);vec4 T=texelFetch(t,c,0);vec2 v=pow(max(T.rg,0.),vec2(.4545));float m=max(v.r,v.g);
  if(T.a<.95)return vec3(1.,.93,.80)*qt(m,0.)*1.08;
  int bx=c.x&1,by=c.y&1;float d=(float((bx^by)*2+by)+.5)/4.-.5,l=qt(m,d*.6);if(m<.2||l<.2)return vec3(0.);float q=v.g/max(v.r,.001);return l*(q<.42?vec3(1.,.13,.06):q<1.1?vec3(1.,.60,.05):vec3(.20,1.,.10));}
 void main(){vec2 f=(gl_FragCoord.xy/s*b+a);ivec2 c=ivec2(floor(f));vec2 q=fract(f)-.5;float w=b.x/s.x;
  float r=length(q),m=smoothstep(.43+w*.6,.43-w*.6,r);vec3 v=led(c);float on=step(.01,max(v.r,v.g));vec3 o=mix(vec3(.020,.017,.014),mix(vec3(.105,.090,.078),v*(1.06-.35*r),on),m);
  vec3 g=vec3(0.);for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 e=q-vec2(i,j);g+=led(c+ivec2(i,j))*exp(-dot(e,e)*2.2);}
  gl_FragColor=vec4(o+g*.085,1.);}`}));q.frustumCulled=false;M.quad=new T.Scene();M.quad.add(q);
  },
  size(){const v=eng.view,N=2*Math.ceil(v.w/2/p),t=Math.ceil((v.cy+v.h/2)/p),b=Math.floor((v.cy-v.h/2)/p),H=t-b;if(!M.rt||M.rt.width!==N||M.rt.height!==H){M.rt?.dispose();M.rt=new M.RT(N,H,{minFilter:1003,magFilter:1003,depthBuffer:false})}
   M.r=[-N/2*p,N/2*p,b*p,t*p];M.U.t.value=M.rt.texture;M.U.n.value.set(N,H);M.U.a.value.set((-v.w/2+N/2*p)/p,(v.cy-v.h/2)/p-b);M.U.b.value.set(v.w/p,v.h/p);eng.gl.getDrawingBufferSize(M.U.s.value)},
  // 平行投影：每顆燈剛好對到一個像素，字才不會缺筆畫；鏡頭推近時整個畫面在燈點底下放大
  proj(l,r,b,t,e=0){const{cam,view}=eng,s0=view.D/cam.position.z,s=s0<1.04?1:s0;cam.projectionMatrix.set(2*s/(r-l),0,0,-(r+l)/(r-l)+e*.13/(r-l)*p*2,0,2*s/(t-b),0,(2*view.cy-t-b)/(t-b)+e*.11/(t-b)*p*2,0,0,-1e-4,-1,0,0,0,1);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()},
  paint(a,b){const{gl,scene,cam,world,view}=eng;M.size();const rt=M.rt,[l,r,bo,to]=M.r;cam.updateMatrixWorld();world.updateMatrixWorld();gl.autoClear=false;M.proj(l,r,bo,to,1);
   const go=(n,sc)=>{rt.scissorTest=!!sc;if(sc)rt.scissor.set(0,sc[0],rt.width,sc[1]);else rt.scissor.set(0,0,rt.width,rt.height);gl.setRenderTarget(rt);if(n===1){gl.setClearColor(0,1);gl.clear()}cam.layers.set(n);gl.render(scene,cam)};
   const row=y=>Math.round(((world.localToWorld(eng.v3.set(0,y,0)).y-cam.position.y)*view.D/cam.position.z+view.cy-bo)/p);go(1);const y0=Math.max(0,row(b)),y1=Math.min(rt.height,row(a));if(y1>y0)go(2,[y0,y1-y0]);go(0);
   gl.setRenderTarget(null);gl.setScissorTest(false);gl.render(M.quad,cam);cam.layers.set(0)},
  // 記下每顆彈珠走過的位置，拖尾用
  mark(b,x,y,z,lit,t){let h=hist.get(b);const l=h?.[0];if(!h||Math.hypot(l.x-x,l.y-y)>420||t<l.t)hist.set(b,h=[]);h.unshift({x,y,t});if(h.length>24)h.pop();h.z=z;h.lit=lit;h.at=t},
  trails(c){const lane=M.balls[M.balls.length-1],n=[0,0];if(lane.visible)M.mark(lane,lane.position.x,lane.position.y,lane.scale.x,0,c);
   for(const[b,h]of hist){if(h.at<c-.05||b===lane&&!lane.visible){hist.delete(b);continue}const w=b===lane?1:0,o=M.tails[w];let j=0;
    for(let k=1;k<=TN;k++){const t=c-k*.016;while(j<h.length-1&&h[j].t>t)j++;const a=h[j],e=h[Math.max(0,j-1)],q=a.t>t?0:e.t>a.t?(t-a.t)/(e.t-a.t):0;if(n[w]>=o.instanceMatrix.count)break;const s=h.z*(1-k/(TN+2)),i=n[w]++;o.setMatrixAt(i,m4.makeScale(s,s,s).setPosition(lerp(a.x,e.x,q),lerp(a.y,e.y,q),19));o.setColorAt(i,cl.setRGB(h.lit?1.6:k<3?.75:k<6?.5:.25,h.lit?.5:0,0))}}
   M.tails.forEach((o,i)=>{o.count=n[i];o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true})},
  tick(c,on){clock=c;M.trails(c);M.scroll?.(c);if(c-step<.07&&c>=step)return;step=c;for(const a of anims)if(on(a.k))a.go();for(let i=lives.length;i--;){let o=lives[i];while(o.parent)o=o.parent;if(o.isScene)lives[i].redraw();else if(lives[i].was)lives.splice(i,1);if(lives[i])lives[i].was=o.isScene}}};
 // 選單用一般網頁元素，只換字型和顏色
 const st=document.createElement('style');st.textContent='body{background:#050403;color:#ffa21a;font-weight:400}#say{background:#050403}#say i{border-radius:0;background:linear-gradient(90deg,#ff3a1a calc(var(--p)*100%),#2a1a10 0)}#menu{background:#050403e6;font-size:18px;line-height:1.7}#menu button{background:#120c06;border:2px solid #ffa21a;font-weight:400;font-size:24px}';document.head.append(st);
 return M}
