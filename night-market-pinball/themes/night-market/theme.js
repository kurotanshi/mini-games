// 主題包：換主題時複製這個資料夾，換掉圖片和下面的文字即可
export default{
 id:'night-market',v:2,title:'夜市彈珠霸',
 dir:new URL('.',import.meta.url).href,
 images:['title','street','board','field','curtain','reel','sym','parts','sign','plate','button','spin','card','w-triple','w-fever','w-reach','w-clear','w-over','w-streak','w-endless','w-combo','gate','holds'],
 later:['d-scene','d-boss0','d-boss1','d-boss2','d-bowl','d-dice','w-18'],   // 進遊戲後才在背景載入
 display:'display.woff2',                  // 標題和大字的字型（Reggae One 子集，授權見 display-OFL.txt）
 side:{b:'#3a0b08f2',l:'#c98f38',c:'#ffeccb',a:'#ffc94d',d:'#1c0504',f:'"YMDZ Display","Noto Serif TC",serif'},   // 寬螢幕兩側資訊欄：底、框、字、重點、深色、標題字型
 focus:[.5,.52],                          // 標題圖裡檯子的位置，進場時鏡頭往這裡推
 ink:'#5a1410',cream:'#ffeccb',gold:'#ffc94d',paper:[.98,.88,.70],
 confetti:[[1,.78,.25],[1,.35,.28],[.25,.85,.78],[1,.92,.75]]};
