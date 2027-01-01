// 寬螢幕的兩側資訊欄：左邊是這一關的目標和規則，右邊是零件和操作說明。手機直式畫面放不下，就不顯示
// 兩款彈珠台共用同一份，顏色由主題的 side 決定
const CSS=`.side{position:fixed;top:50%;transform:translateY(-50%);pointer-events:none;opacity:0;transition:opacity .35s;line-height:1.4;padding:1.15em 1.2em 1.25em;color:var(--sc);background:var(--sb);border:var(--sw,.28em) solid var(--sl);border-radius:var(--sr,.9em);font-weight:700}
.side.on{opacity:1}.side *{margin:0}.side h2{font:400 1.75em/1.25 var(--sf);color:var(--sa)}.side h3{font-size:1em;color:var(--sa);margin:1.15em 0 .4em}.side h3 b{float:right;color:var(--sc)}
.side .num{font-size:2.3em;line-height:1.15;font-variant-numeric:tabular-nums}.side .num small{font-size:.48em;opacity:.85}.side .bar{height:.55em;border-radius:1em;background:var(--sd);margin:.35em 0 .5em;overflow:hidden}.side .bar i{display:block;height:100%;background:var(--sa)}
.side dl{display:grid;grid-template-columns:1fr auto;gap:.15em .8em;margin-top:.5em}.side dd{text-align:right;font-variant-numeric:tabular-nums}
.side ol{list-style:none;padding:0;display:flex;gap:.35em;margin-top:.8em}.side ol li{flex:1;height:.5em;border-radius:1em;background:var(--sd)}.side ol li.ok{background:var(--sa)}.side ol li.now{background:var(--sc)}
.side .it{display:grid;grid-template-columns:3em 1fr;gap:0 .7em;align-items:center;min-height:3.1em;margin-top:.45em}.side .it canvas{width:3em;height:3em;display:block}.side .it b{color:var(--sa)}.side .it p{font-size:.88em}.side .it.no{opacity:.45}.side .it.no i{width:2.6em;height:2.6em;margin:.2em;border:.16em dashed currentColor;border-radius:50%}
.side kbd{font:inherit;color:var(--sa)}`;
const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[c]),fmt=n=>Math.round(n).toLocaleString('en-US');
// icon(k)：回傳 [圖, 第幾格]，六格一排
export function makeSide({theme,R,tx,view,icon,keys}){
 const st=document.createElement('style');st.textContent=CSS;document.head.append(st);
 const c=theme.side,box=['left','right'].map(k=>{const d=document.createElement('aside');d.className='side';d.setAttribute('aria-hidden','true');for(const q in c)d.style.setProperty('--s'+q,c[q]);document.body.insertBefore(d,document.getElementById('c').nextSibling);return d});
 const T=s=>esc(tx(s)),pic=document.createElement('canvas');let wide=false,old='';
 const item=(k,n,tag,s)=>`<div class="it"><canvas data-k="${k}" width="96" height="96"></canvas><div><b>${T(n)}</b>${tag?'　'+T(tag):''}<p>${T(s)}</p></div></div>`;
 function fit(){const w=innerWidth,h=innerHeight,half=512*view.k*1.13,free=w/2-half;wide=free>=180;   // 1.13：標題和十八啦的圖比檯面寬一點
  const W=Math.min(340,free-28),em=Math.max(8,Math.min(17,W/17.5,h/43)),x=w/2+half+Math.min(18,(free-W)/2);
  box.forEach((d,i)=>{d.style.width=W+'px';d.style.fontSize=em+'px';d.style[i?'left':'right']=x+'px'});tall()}
 // 內容比畫面高就再縮一點
 function tall(){box.forEach(d=>{if(!wide)return;let f=parseFloat(d.style.fontSize);const m=innerHeight-16;if(d.offsetHeight>m)d.style.fontSize=Math.max(7,f*m/d.offsetHeight)+'px'})}
 function draw(q){const s=R.stall(q.stall),u=R.RULES[s.r],ks=[...new Set(q.parts)],n=t=>q.parts.filter(p=>p===t).length,end=R.LAST||6,name=`第 ${q.stall+1} 攤`,foe=(R.foes?.(q.stall)||[]),left=t=>q.foes?.[t]??R.FOE_HP;
  box[0].innerHTML=`<h2>${T(s.n)}</h2>${s.n===name?'':`<p>${T(name)}</p>`}<h3>目標</h3><div class="num">${fmt(q.score)}<small> / ${fmt(s.goal)}</small></div><div class="bar"><i style="width:${Math.min(100,q.score/s.goal*100)}%"></i></div><dl><dt>剩下</dt><dd>${q.left} 輪</dd><dt>這一局總分</dt><dd>${fmt(q.total)}</dd><dt>最高紀錄</dt><dd>${fmt(q.best)}</dd></dl>`
   +(q.stall<end?`<ol>${Array.from({length:end},(_,i)=>`<li class="${i<q.stall?'ok':i===q.stall?'now':''}"></li>`).join('')}</ol>`:'')
   +(u?`<h3>${T('這一關的規則')}</h3><p>${T(u.t)}</p><p>${T(u.s)}</p>`:'')
   +(foe.length?`<h3>干擾物</h3>`+foe.map(t=>item(t,R.FOES[t].n,left(t)>0?`再撞 ${left(t)} 次打掉`:'打掉了',R.FOES[t].d)).join(''):'');
  const cb=R.combos(q.parts).map(k=>R.COMBOS[k]);
  box[1].innerHTML=`<h3 style="margin-top:0">你的零件${R.SLOTS?`<b>${ks.length} / ${R.SLOTS}</b>`:''}</h3>`+ks.map(t=>{const p=R.PARTS[t],v=n(t);return item(t,p.n,R.SLOTS?v+' 級':v>1?'× '+v:'',v>1&&p.s2||p.s)}).join('')
   +(R.SLOTS?Array.from({length:R.SLOTS-ks.length},()=>'<div class="it no"><i></i><p>過關後選一個零件</p></div>').join(''):'')
   +(cb.length?'<h3>組合技</h3>'+cb.map(k=>`<p><b>${T(k.n)}</b>　${T(k.s)}</p>`).join(''):'')
   +`<h3>操作</h3>`+(keys?'<p><kbd>滑鼠</kbd>　按住往下拉，放開發射</p><p><kbd>空白鍵</kbd>　按越久越大力，也能停轉輪</p><p><kbd>1 到 4</kbd>　選零件、選按鈕</p><p><kbd>左右鍵</kbd>　大放送時傾斜檯面</p>':'<p>按住畫面往下拉，放開發射</p><p>點一下畫面，停住轉輪</p><p>大放送時，按住左右拖，傾斜檯面</p>');
  box.forEach(d=>d.querySelectorAll('canvas').forEach(e=>{const[im,i]=icon(e.dataset.k),h=im.height,x=e.getContext('2d');if(h<96){x.imageSmoothingEnabled=false;e.style.imageRendering='pixelated'}x.drawImage(im,i*im.width/6,0,im.width/6,h,0,0,96,96)}));fit()}
 return{fit,tick(q){const on=wide&&q.on;box.forEach(d=>d.classList.toggle('on',on));if(!on)return;const k=JSON.stringify(q);if(k!==old){old=k;draw(q)}}}}
