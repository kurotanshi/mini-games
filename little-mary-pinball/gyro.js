// 體感：用重力方向算出手機往左右傾斜多少。沒有感測器、沒有權限或沒有資料時 ok() 是 false，改用手指
const E=self.DeviceOrientationEvent,touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0,need=typeof E?.requestPermission==='function',RANGE=.30,DEAD=.025;   // RANGE：傾斜約 17 度就到底
let pref=null,granted=!need,side=0,zero=0,last=-1e9,listening=false;try{pref=localStorage.ymdz_gyro||null}catch{}
function on(e){if(e.beta==null||e.gamma==null)return;const r=Math.PI/180,b=e.beta*r,g=e.gamma*r,a=(screen.orientation?.angle??self.orientation??0)*r;side=Math.cos(b)*Math.sin(g)*Math.cos(a)+Math.sin(b)*Math.sin(a);last=performance.now()}
const listen=()=>{if(!listening&&E){listening=true;addEventListener('deviceorientation',on)}};
const has=!!E&&touch,isOn=()=>has&&granted&&pref!=='off'&&(!need||pref==='on');
export const gyro={has,on:isOn,
 ok:()=>isOn()&&performance.now()-last<600,                 // 真的有收到資料才算
 ask:()=>has&&need&&!granted&&pref!=='off',                // 進遊戲時要不要跳同意視窗；拒絕過就不再問，可從暫停選單打開
 set(v){pref=v;try{localStorage.ymdz_gyro=v}catch{}},
 async request(){let a=need?'':'granted';try{a=a||await E.requestPermission()}catch{}
  if(a==='granted'){granted=true;listen();gyro.set('on')}else if(a==='denied')gyro.set('off');return a==='granted'},
 zero(){zero=side},                                          // 大放送開始時的握法當作水平
 value(){const d=side-zero,m=Math.abs(d);return m<DEAD?0:Math.sign(d)*Math.min(1,(m-DEAD)/RANGE)}};
if(has&&!need)listen();
