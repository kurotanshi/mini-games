# 依遊戲裡實際用到的字取子集
import glob,subprocess,sys
G=sys.argv[1];t=''.join(open(f).read() for f in [*glob.glob(G+'/*.js'),G+'/index.html',G+'/art/theme.js'])
t=''.join(sorted({c for c in t if ord(c)>0x2000}))+''.join(map(chr,range(32,127)))+'×·　'
for src,out in(('DelaGothicOne','display'),('WDXLLubrifontTC','body'),('NotoSansTCwght900','small')):
    subprocess.run(['pyftsubset',src+'.ttf','--text='+t,'--flavor=woff2','--layout-features=','--output-file='+G+'/art/'+out+'.woff2'],check=True)
from fontTools.ttLib import TTFont
for src in('DelaGothicOne','WDXLLubrifontTC'):
    c=TTFont(src+'.ttf').getBestCmap();print(src,''.join(x for x in t if ord(x) not in c));n=TTFont(src+'.ttf')['name'];print(n.getDebugName(0),n.getDebugName(13))
