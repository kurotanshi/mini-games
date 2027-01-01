const{chromium}=require('playwright');const{execFileSync}=require('child_process');
require('fs').mkdirSync('out',{recursive:true});
(async()=>{const b=await chromium.launch({args:['--allow-file-access-from-files']}),p=await b.newPage({viewport:{width:1160,height:900}});p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('file://'+__dirname+'/page.html');
await p.evaluate(()=>Promise.all(['Lub','Dela','Noto','Slab'].map(f=>document.fonts.load('40px '+f,'小BAR'))));
const ks=process.argv[2]?process.argv[2].split(','):await p.evaluate(()=>Object.keys(A));
for(const k of ks){const[w,h]=await p.evaluate(k=>{document.body.innerHTML=A[k][2]();return A[k].slice(0,2)},k);await p.evaluate(()=>document.fonts.ready);await p.locator('svg').screenshot({path:`out/${k}.png`,omitBackground:true})}
await b.close();
execFileSync('python3',['-c',`
import sys
from PIL import Image
for k in sys.argv[1].split(','):
    i=Image.open('out/'+k+'.png')
    a=i.getchannel('A').getextrema()[0] if i.mode=='RGBA' else 255
    (i if a<255 else i.convert('RGB')).save(sys.argv[2]+k+'.webp',quality=88,method=6)
`,ks.join(','),__dirname+'/../art/'],{stdio:'inherit'})})()
