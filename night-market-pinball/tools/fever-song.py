# 大放送配樂：電音三太子風格，原創旋律。150 BPM、16 小節無縫循環，只用 numpy 合成
import numpy as np,wave,subprocess,sys
SR=44100;BPM=150;B=60/BPM;BARS=16;L=round(BARS*4*B*SR);rng=np.random.default_rng(7)
mix={k:np.zeros((L,2)) for k in('kick','bass','chord','lead','perc','wet')}
N={n:i for i,n in enumerate(['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'])}
hz=lambda s:440*2**((N[s[:-1]]+12*int(s[-1])-57)/12)
def put(bus,sig,beat,g=1,pan=0,send=0):
    i=(round(beat*B*SR)+np.arange(len(sig)))%L;st=np.stack([sig*np.sqrt((1-pan)/2),sig*np.sqrt((1+pan)/2)],1)*g*1.41
    np.add.at(mix[bus],i,st)
    if send:np.add.at(mix['wet'],i,st*send)
T=lambda d:np.arange(int(d*SR))/SR
def filt(x,lo=0,hi=20000,peaks=()):
    n=len(x)*2;X=np.fft.rfft(x,n);f=np.fft.rfftfreq(n,1/SR);H=1/np.sqrt(1+(f/hi)**6)
    if lo:H=H*np.sqrt((f/lo)**4/(1+(f/lo)**4))
    if peaks:H=H*(.22+sum(a*np.exp(-((f-c)/w)**2) for c,w,a in peaks))
    return np.fft.irfft(X*H,n)[:len(x)]
def saw(f,t,ph=0):
    p=(np.cumsum(np.broadcast_to(f,t.shape))/SR+ph)%1;dt=np.broadcast_to(f,t.shape)/SR;y=2*p-1
    a=p<dt;q=p/dt;y=y-np.where(a,2*q-q*q-1,0);b=p>1-dt;q=(p-1)/dt;return y-np.where(b,q*q+2*q+1,0)
env=lambda t,a,d,r:np.minimum(1,t/a)*np.minimum(1,np.maximum(0,(d-t)/r))
# ---- 鼓 ----
t=T(.34);kick=np.tanh(3.4*np.sin(2*np.pi*(58*t+(330-58)/30*(1-np.exp(-30*t))))*np.exp(-10*t))+.45*filt(rng.normal(size=len(t)),1200,6000)*np.exp(-t*190);kick*=env(t,.0008,.34,.05)
nz=lambda d:rng.normal(size=int(d*SR))
t=T(.24);clap=filt(nz(.24),900,7500)*(np.exp(-26*t)+sum(np.exp(-((t-k)/.004)**2)*.9 for k in(.0,.011,.022)))
t=T(.16);oh=filt(nz(.16),7000)*np.exp(-20*t);t=T(.045);ch=filt(nz(.045),8500)*np.exp(-90*t)
t=T(.2);sn=filt(nz(.2),500,9000)*np.exp(-24*t)*.7+np.sin(2*np.pi*(185*t+6*(1-np.exp(-40*t))))*np.exp(-22*t)*.7
def drum(f,d=.5):t=T(d);return np.sin(2*np.pi*(f*t+f*.035*(1-np.exp(-26*t))))*np.exp(-8*t)+.25*filt(nz(d),100,900)*np.exp(-30*t)     # 堂鼓
def gong(f,d,up):t=T(d);g=f*(1+up*(1-np.exp(-7*t)));p=2*np.pi*np.cumsum(g)/SR;return sum(a*np.sin(p*r+i)*np.exp(-t*(3.2+i*1.3)) for i,(r,a) in enumerate([(1,1),(1.52,.6),(2.03,.55),(2.74,.4),(3.61,.3),(5.1,.2)]))*env(t,.002,d,.08)   # 小鑼，尾音上揚
def bo(d):t=T(d);return filt(nz(d),2500,13000)*np.exp(-t*(5/d))*.8+sum(np.sin(2*np.pi*f*t+f)*np.exp(-t*(7/d)) for f in(2310,3170,4230,5390))*.09    # 鈸
for b in range(BARS*4):
    bar,q=divmod(b,4);brk=bar in(7,15) and q>=2
    if not brk:put('kick',kick,b,.95)
    if q%2==1:put('perc',clap,b,.42,0,.25)
    put('perc',oh,b+.5,.30,.15)
    for k in(0,.25,.75):put('perc',ch,b+k,.16+.06*(k==.75),-.25)
for bar in range(BARS):
    o=bar*4
    for k,g in((0,1),(.75,.6),(1.5,.8),(2.75,.6),(3.5,.75)):put('perc',drum(92 if k in(0,1.5) else 124),o+k,.30*g,-.3,.12)
    if bar%2:[put('perc',gong(620,.5,.16),o+k,.13*g,.45,.2) for k,g in((1.5,.8),(2,1),(3,.7),(3.5,1))]
    if bar%4==0:put('perc',bo(1.7),o,.42,.2,.3)
    if bar in(7,15):
        for i in range(8):put('perc',sn,o+2+i*.25,.20+.055*i,0,.15);put('perc',drum(100+i*14,.3),o+2+i*.25,.2+.03*i,.3*(-1)**i)
    if bar in(3,11):[put('perc',bo(.25),o+k,.22,.3) for k in(3,3.25,3.5,3.75)]
# ---- 和弦：Am F G Am／F G C E ----
CH=dict(Am=('A','C','E'),F=('F','A','C'),G=('G','B','D'),C=('C','E','G'),E=('E','G#','B'),Dm=('D','F','A'))
PR='Am F G Am F G Am E Am F G Am F G E Am'.split()
def sup(f,d,n=7,det=.011,hi=7000,lo=0):t=T(d);return filt(sum(saw(f*(1+det*(i/(n-1)*2-1)),t,rng.random()) for i in range(n))/n**.5,lo,hi)*env(t,.004,d,.05)
for bar,c in enumerate(PR):
    o=bar*4;r=CH[c][0];f=hz(r+('1' if r in'AGBF' else '2'));f=f if f>40 else f*2
    for s in range(16):                                         # 滾動低音，讓出正拍給大鼓
        if s%4==0:continue
        d=.25*B*.92;t=T(d);ff=f*(2 if s%4==3 else 1);y=filt(saw(ff,t)+.6*saw(ff*1.006,t,.3),0,2600 if s%4==2 else 1700)+.9*np.sin(2*np.pi*ff*t);put('bass',np.tanh(1.5*y)*env(t,.003,d,.02),o+s/4,.34)
    for k,d in((0,.4),(.75,.4),(1.5,.45),(2.25,.4),(3,.4),(3.5,.4)) if bar>=8 else((.5,.3),(1.5,.3),(2.5,.3),(3.25,.2),(3.5,.35)):
        for j,nn in enumerate(CH[c]):
            f=hz(nn+('4' if N[nn]<8 else '3'));put('chord',sup(f,d*B,hi=6500,lo=220),o+k,.15,(-.5,0,.5)[j],.18)
            if bar>=8:put('chord',sup(2*f,d*B,5,hi=8000,lo=400),o+k,.07,(.5,0,-.5)[j],.15)
# ---- 嗩吶主旋律 ----
MEL={0:'A5 .5 A5 .25 G5 .25 E5 .5 G5 .5 A5 .5 C6 .5 A5 1|C6 .5 C6 .25 A5 .25 G5 .5 A5 .5 C6 .5 D6 .5 C6 1|D6 .5 D6 .25 C6 .25 B5 .5 G5 .5 D6 .5 E6 .5 D6 1|E6 .75 D6 .25 C6 .5 A5 .5 G5 .5 G5 .5 A5 1|'
 'A5 .5 C6 .25 D6 .25 C6 .5 A5 .5 F5 .5 A5 .5 C6 1|B5 .5 D6 .25 E6 .25 D6 .5 B5 .5 G5 .5 B5 .5 D6 1|C6 .5 E6 .5 D6 .5 C6 .5 A5 .5 C6 .5 E6 1|E6 .25 E6 .25 E6 .25 E6 .25 D6 .5 B5 .5 E6 2',
 8:'E6 .75 E6 .25 D6 .5 C6 .5 A5 .5 C6 .5 E6 1|F6 .5 E6 .5 C6 .5 A5 .5 C6 .5 E6 .5 C6 1|D6 .75 D6 .25 E6 .5 D6 .5 B5 .5 G5 .5 D6 1|C6 .25 D6 .25 E6 .5 A6 .5 G6 .5 E6 .5 D6 .5 E6 1|'
 'A6 .5 G6 .25 E6 .25 F6 .5 E6 .5 C6 .5 A5 .5 C6 1|D6 .5 E6 .25 D6 .25 B5 .5 D6 .5 G6 .5 E6 .5 D6 1|E6 .5 D6 .5 B5 .5 D6 .5 E6 .5 G#6 .5 B6 1|A6 .25 A6 .25 G6 .25 E6 .25 A6 .5 E6 .5 A6 2'}
SU=[(1050,380,1.0),(2500,650,.95),(3900,800,.5)]
for st,m in MEL.items():
    b=st*4
    for bar in m.split('|'):
        w=bar.split();tot=sum(map(float,w[1::2]));assert tot==4,(bar,tot)
        for nn,d in zip(w[::2],map(float,w[1::2])):
            f=hz(nn);dd=d*B*.94;t=T(dd+.03);vib=1+.011*np.sin(2*np.pi*6.4*t)*np.clip((t-.10)/.12,0,1);ff=f*vib*(1-.055*np.exp(-t*42))
            y=filt(np.tanh(1.6*(saw(ff,t)+.5*saw(ff*1.004,t,.4))),300,9000,SU)*env(t,.008,dd+.03,.04);put('lead',y,b,.40,.06,.30)
            put('lead',sup(f/2,dd,5,.009,6000,200),b,.17,-.2,.15)
            if st:put('lead',sup(f,dd,5,.012,9000,500),b,.10,.3,.2)
            b+=d
# ---- 側鏈、殘響、母帶 ----
tt=np.arange(L)/SR%B;duckv=(.28+.72*np.clip(tt/(.62*B),0,1)**1.4)[:,None]
n=int(1.1*SR);ir=rng.normal(size=(n,2))*np.exp(-np.arange(n)/SR*5.5)[:,None];ir[:int(.012*SR)]=0
IR=np.fft.rfft(ir,L,axis=0);wet=np.fft.irfft(np.fft.rfft(mix['wet'],axis=0)*IR,L,axis=0);wet/=np.abs(wet).max()+1e-9
dl=round(.75*B*SR);ld=mix['lead'];ld=ld+.22*np.roll(ld,dl,0)[:,::-1]+.09*np.roll(ld,2*dl,0)
out=mix['kick']*.78+(mix['bass']*1.25+mix['chord']*1.35)*duckv+ld*(.55+.45*duckv)*.95+mix['perc']*1.3+wet*.26*(.4+.6*duckv)
out=np.tanh(out*.72/np.percentile(np.abs(out),99.3))*.9
if __name__=='__main__':
    for k,v in mix.items():print(k,'rms',round(float(np.sqrt((v**2).mean())),3))
    full=np.concatenate([out[-int(.1*SR):],out,out[:int(.25*SR)]])   # 第一拍在 0.1 秒，和程式的循環起點對齊
    w=wave.open('fever.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((full*32767).astype('<i2').tobytes());w.close();print('loop',L/SR,'seam',np.abs(out[0]-out[-1]).max())
