// 小瑪莉：老水果盤機台。圖全部由 tools/little-mary 的向量程式輸出，字型是開源字型的子集（授權見 OFL.txt）
const dir=new URL('.',import.meta.url).href;
export default{
 id:'little-mary',v:4,title:'小瑪莉彈珠台',key:'lm_',dir,
 images:['title','street','board','field','curtain','reel','sym','parts','parts2','sign','plate','button','hud','spin','card','w-triple','w-fever','w-reach','w-clear','w-over','w-streak','w-endless','w-combo','gate','holds','ring','ringon'],
 later:['d-scene','d-boss0','d-boss1','d-boss2','d-bowl','d-dice','w-18'],
 display:'display.woff2',body:'body.woff2',small:'small.woff2',env:['#ffffff','#dfe4ea','#8e97a3','#3c4454','#8d97a6','#e8d9b0'],
 music:{stall:dir+'stall.mp3',fever:dir+'fever.mp3'},
 ring:true,led:true,solidTop:true,           // 跑燈開獎、七段數字、檯子上緣不淡出
 side:{b:'#16264ff2',l:'#c6ccd2',c:'#fff3d6',a:'#ffc91f',d:'#0a1226',f:'"YMDZ Display","YMDZ Body",sans-serif'},   // 寬螢幕兩側資訊欄：底、框、字、重點、深色
 focus:[.5,.49],ink:'#1b1726',cream:'#fff3d6',gold:'#ffc91f',paper:[1,.953,.84],btnInk:'#1b1726',
 pin:{color:0xfff3d6,metalness:.1,roughness:.35,envMapIntensity:1.1},
 tint:{'#5a1410':'#1b1726','#3a0b08':'#1b1726','#2a0705e8':'#0e1a3af2','#d9a040':'#c6ccd2','#d9a04066':'#c6ccd266','#2b0806':'#050a1a','#3a120b':'#1b1726','#5a1008':'#1b1726','#6a0f08':'#7d1512','#4a0d08':'#6b1210'},
 confetti:[[1,.79,.12],[.89,.2,.17],[.16,.44,.82],[1,.95,.84],[.12,.6,.33]],
 say:[['夜市準備開張','機台插電中'],['開始擺攤','投幣開始'],
  ['彈珠穿過中間的門，多存一次免費開獎','彈珠穿過投幣孔，多一枚代幣<br>一枚代幣跑一次燈，停哪格就中哪格<br>停在落袋過的圖案，倍率加倍'],
  ['三顆星星加碼','三個 BAR 加碼'],['三顆星星','三個 BAR'],['星星','BAR '],
  ['入賞！','投幣！'],['紅燈籠！','金代幣！'],['大獎預告','只停 6 倍以上'],['多一次免費開獎','多跑一次燈'],['保留已滿','代幣已滿'],
  ['燈籠兩盞','代幣兩枚'],['送你兩次免費開獎','送你多跑兩次燈'],['點火！','通電！'],['火更旺！','更亮了！'],['瓶蓋 +','加分鈕 +'],
  ['無盡夜市','無盡挑戰'],['看你能擺到第幾攤','看你能打到第幾間'],['重新開攤','重新開機'],['收攤','收工'],['走到第','打到第'],[' 攤',' 間'],['老闆','機台']],
 rules:{goals:[1000,3000,4200,5600,9000,13000,16500,21000,25000],
  stalls:['柑仔店','冰果室','撞球間','漫畫店','紅茶店','電動間','遊藝場','頂樓樂園','魔王機台'],
  rules:{fire:{t:'第一顆通電',s:'每輪第一顆彈珠一開始就通電'},temple:{t:'代幣投一送一',s:'彈珠穿過投幣孔，一次拿兩枚代幣'}},
  parts:{lantern:{n:'燈泡座',d:'撞到會通電|落袋時圖案塞 2 份',s:'通電的彈珠，圖案塞 2 份',d2:'撞到電力更強|落袋時圖案塞 3 份',s2:'通電的彈珠，圖案塞 3 份'},cap:{n:'加分鈕',d:'每按一次落袋多 20 分|最多加 60 分',s:'每按一次，落袋多 20 分',d2:'每按一次落袋多 40 分|最多加 120 分',s2:'每按一次，落袋多 40 分'},mochi:{n:'雙胞櫻桃'},magnet:{n:'大磁鐵'},rubber:{n:'橡膠輪'},star:{n:'BAR 章',d:'撞到後落袋時|多塞一個 BAR',s:'撞到的彈珠，多塞一個 BAR',d2:'撞到後落袋時|多塞兩個 BAR',s2:'撞到的彈珠，多塞兩個 BAR'}},
  combos:{fire:{n:'通電櫻桃',s:'分出來的彈珠都會通電'},soda:{n:'連按',s:'撞到橡膠輪也加 20 分'},pound:{n:'彈彈櫻桃',s:'撞到橡膠輪也會分身'},volt:{s:'撞到彈簧也會通電'}}}};
