// 可以選的主題。新增主題：在這個資料夾放一份主題包，再加一行；v 是 theme.js 的快取版本
export const THEMES=[{id:'night-market',name:'夜市彈珠霸',v:7},{id:'little-mary',name:'小瑪莉',v:1},{id:'led-marquee',name:'點陣跑馬燈',v:2}];
const ok=i=>THEMES.some(t=>t.id===i);let id=new URLSearchParams(location.search).get('theme');
if(!ok(id))try{id=localStorage.ymdz_theme}catch{}
export const themeId=ok(id)?id:THEMES[0].id;
export const useTheme=i=>{try{localStorage.ymdz_theme=i}catch{}const u=new URL(location.href);if(u.searchParams.has('theme')){u.searchParams.set('theme',i);location.replace(u)}else location.reload()};
