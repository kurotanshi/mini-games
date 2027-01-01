// 點陣跑馬燈：整個畫面是 192 顆燈寬的紅綠雙色 LED 字幕機，彈珠是白光燈點
// 沒有圖檔：所有圖案都由 matrix.js 一顆燈一顆燈畫出來，字來自 glyphs.js（授權見 OFL.txt）
import matrix from'./matrix.js?v=2';
const dir=new URL('.',import.meta.url).href;
export default{
 id:'led-marquee',v:3,title:'夜市彈珠霸',key:'led_',dir,matrix,
 images:['title','street','board','field','curtain','reel','sym','parts','sign','plate','button','spin','card','w-triple','w-fever','w-reach','w-clear','w-over','w-streak','w-endless','w-combo','gate','holds'],
 later:['d-scene','d-boss0','d-boss1','d-boss2','d-bowl','d-dice','w-18'],
 body:'pixel.woff2',small:'pixel.woff2',solidTop:true,
 env:['#ffffff','#c9ced6','#6d747e','#14161a','#6a6f78','#cfc2ac'],
 side:{b:'#060503f5',l:'#8a2208',c:'#ffa000',a:'#3dff3d',d:'#2a0d02',f:'"YMDZ Body",monospace',w:'2px',r:'0'},   // 寬螢幕兩側資訊欄
 focus:[.5,.5],ink:'#ffa000',cream:'#ffa000',gold:'#ffa000',paper:[0,0,0],btnInk:'#ffa000',
 tint:{'#3a120b':'#ffa000'},
 confetti:[[1,.1,.02],[1,.5,.03],[.05,1,.05]],
 say:[['夜市準備開張','跑馬燈開機中']]};
