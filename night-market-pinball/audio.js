// 音效即時合成；配樂是兩段原創循環
let ac,master,mus,sfx,noise;const buf={},LOOP={stall:66.20689,fever:25.6},BPM=150;let cur=null,want=null;
export const snd={on:true};let src={};export const tracks=o=>{src=o||{}};       // 主題可以換配樂；長度和拍速要跟原本一樣
// 下載和解碼分開：不管是先下載完還是先點畫面，兩個都齊了就解碼；失敗會重試
const decode=n=>{const d=buf[n];if(!ac||!(d instanceof ArrayBuffer))return;buf[n]=null;ac.decodeAudioData(d,b=>{buf[n]=b;if(want===n)music(n)},()=>{})};
export const preload=()=>Promise.all(Object.keys(LOOP).map(async n=>{for(let k=0;k<4;k++)try{const q=await fetch(src[n]||`snd/${n}.mp3?v=2`);if(!q.ok)throw 0;buf[n]=await q.arrayBuffer();decode(n);return}catch{await new Promise(z=>setTimeout(z,1500*(k+1)))}}));
export function unlock(){
 try{if(navigator.audioSession)navigator.audioSession.type=snd.on?'playback':'ambient'}catch{}
 if(ac){if(ac.state!=='running')ac.resume();return}
 const C=window.AudioContext||window.webkitAudioContext;if(!C)return;ac=new C();ac.resume();
 master=ac.createDynamicsCompressor();master.threshold.value=-14;master.ratio.value=5;const v=ac.createGain();v.gain.value=1;master.connect(v);v.connect(ac.destination);
 mus=ac.createGain();mus.gain.value=snd.on?.5:0;mus.connect(master);sfx=ac.createGain();sfx.gain.value=snd.on?.9:0;sfx.connect(master);
 noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 for(const n in buf)decode(n)}
export function toggle(v=!snd.on){snd.on=v;unlock();if(ac){const t=ac.currentTime;mus.gain.setTargetAtTime(v?.5:0,t,.05);sfx.gain.setTargetAtTime(v?.9:0,t,.02)}}
export function music(n,fade=.5){want=n;if(!ac)return;const t=ac.currentTime;
 if(cur&&cur.n!==n){cur.g.gain.setTargetAtTime(0,t,fade/3);cur.s.stop(t+fade*2);cur=null}
 if(!n||cur||!(buf[n]instanceof AudioBuffer))return;
 const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[n];s.loop=true;s.loopStart=.1;s.loopEnd=.1+LOOP[n];g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+.15);s.connect(g);g.connect(mus);s.start(t,.1);cur={n,s,g,t}}
// 大放送的拍點：一拍內走到哪裡（0 到 1）；沒有聲音時用畫面時間代替
export const beatAt=c=>((ac&&cur?.n==='fever'?ac.currentTime-cur.t:c)*BPM/60)%1
export function duck(v,d=.1){if(ac&&snd.on)mus.gain.setTargetAtTime(.5*v,ac.currentTime,d)}
const live=()=>ac&&snd.on&&ac.state==='running';
function osc(f,d,g,o={}){if(!live())return;const t=ac.currentTime+(o.at||0),s=ac.createOscillator(),a=ac.createGain();s.type=o.type||'sine';s.frequency.setValueAtTime(f,t);if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,t+d);
 a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+(o.a||.003));a.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(a);a.connect(sfx);s.start(t);s.stop(t+d+.02)}
function hiss(d,g,f0,f1,o={}){if(!live())return;const t=ac.currentTime+(o.at||0),s=ac.createBufferSource(),b=ac.createBiquadFilter(),a=ac.createGain();s.buffer=noise;s.loop=true;b.type=o.type||'bandpass';b.Q.value=o.q||1;b.frequency.setValueAtTime(f0,t);b.frequency.exponentialRampToValueAtTime(f1,t+d);
 a.gain.setValueAtTime(.0001,t);a.gain.linearRampToValueAtTime(g,t+(o.a||.01));a.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b);b.connect(a);a.connect(sfx);s.start(t,Math.random());s.stop(t+d+.02)}
const PENTA=[0,2,4,7,9],note=(i,b=523.25)=>b*2**((PENTA[i%5]+12*Math.floor(i/5))/12);let lastPin=0;
export const S={
 pin(i,v=1){if(!live()||ac.currentTime-lastPin<.022)return;lastPin=ac.currentTime;const f=note(Math.min(i,16));osc(f,.32,.13*v);osc(f*2.76,.12,.05*v)},
 part(){osc(180,.16,.35,{to:90,type:'triangle'});osc(1046,.35,.12);osc(1568,.3,.09,{at:.04})},
 pull(){osc(150,.05,.05,{type:'square'})},
 launch(p){hiss(.28,.25+.25*p,500,2600);osc(110+90*p,.18,.4,{to:60,type:'triangle'})},
 land(){osc(130,.22,.5,{to:60});osc(784,.3,.12,{at:.02});osc(1175,.4,.12,{at:.09})},
 load(i){[0,1,2].forEach(k=>osc(note(5+i*2+k),.2,.1,{at:k*.05}))},
 whoosh(up=1){hiss(.42,.32,up?300:2200,up?2400:300,{a:.12})},
 lever(){osc(90,.2,.5,{to:50,type:'triangle'});hiss(.12,.3,1800,600)},
 tickr(){osc(1500,.02,.05,{type:'square'})},
 run(i){osc([988,1175,1319,1568][i%4],.05,.07,{type:'square'});osc(180,.03,.10,{type:'triangle'})},
 coin(){osc(1319,.08,.14,{type:'square'});osc(1760,.35,.14,{type:'square',at:.08})},
 stop(i){osc(95+i*12,.2,.7,{to:45,type:'triangle'});hiss(.06,.4,2600,900);osc(660*(1+i*.25),.25,.14)},
 beat(){osc(62,.22,.8,{to:40});osc(56,.2,.55,{to:38,at:.17})},
 riser(d){osc(180,d,.10,{to:900,type:'sawtooth',a:d*.7});hiss(d,.16,400,5000,{a:d*.8})},
 miss(){osc(330,.22,.14,{to:262,type:'triangle'});osc(262,.4,.14,{to:196,type:'triangle',at:.18})},
 pair(){[4,6,7].forEach((n,i)=>osc(note(n),.35,.17,{at:i*.08}))},
 triple(){[0,2,3,5,7,8,10].forEach((n,i)=>{osc(note(n),.6,.2,{at:i*.065});osc(note(n)*1.5,.4,.08,{at:i*.065})});hiss(.9,.2,3000,9000,{type:'highpass',at:.1});osc(70,.5,.8,{to:35})},
 lamp(i){osc(note(i+3),.4,.2);osc(note(i+3)*2,.25,.08)},
 off(){osc(220,.35,.35,{to:38,type:'triangle'})},
 boom(){osc(80,1.1,1,{to:26});hiss(1.3,.6,900,120,{type:'lowpass'});[0,3,5,8,10].forEach((n,i)=>osc(note(n),1.2,.16,{at:.03*i}))},
 slam(){osc(120,.3,.8,{to:40,type:'triangle'});hiss(.12,.4,1400,300)},
 count(k){osc(500+900*k,.05,.08,{type:'triangle'})},
 pop(){hiss(.35,.3,1200,200);osc(100,.3,.4,{to:40})},
 cloth(){hiss(.7,.28,350,1100,{a:.25,q:.6})},
 // 骰子撞瓷碗：高而不成調的泛音；x 是左右位置，音高略有不同
 bowl(v=.5,x=0){if(!live()||v<.1)return;const f=1720*(1+.05*x+(Math.random()-.5)*.09),g=.20*v**1.2;osc(f,.34,g);osc(f*1.83,.24,g*.7);osc(f*2.71,.15,g*.5);osc(f*4.1,.06,g*.35);hiss(.03,.35*v,5200,2600,{a:.001})},
 // 骰子互撞：短、乾
 clack(v=.5){if(!live())return;const f=2500*(1+(Math.random()-.5)*.3);osc(f,.035,.16*v,{type:'triangle',a:.001});osc(f*.43,.03,.14*v,{a:.001});hiss(.022,.38*v,3800,2200,{a:.001})},
 sizzle(){hiss(2.4,.10,6500,5200,{type:'highpass',a:.5})},
 haha(){for(let i=0;i<5;i++)osc(250-i*13,.13,.16,{to:170-i*8,type:'sawtooth',at:i*.17,a:.02})},
 tap(){osc(880,.08,.15);osc(1320,.1,.1,{at:.04})}};
