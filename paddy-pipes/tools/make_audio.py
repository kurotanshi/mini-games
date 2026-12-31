"""引水開田的配樂與音效，全部由這支程式合成（原創旋律，沒有取樣素材）。用法：python3 make_audio.py 輸出資料夾"""
import numpy as np,sys,lameenc
SR=44100;out=sys.argv[1].rstrip('/')+'/';rng=np.random.default_rng(5)
hz=lambda m:440*2**((m-69)/12)
def pluck(m,dur,bright=.5):                       # 箏：Karplus-Strong 撥弦
    f=hz(m);n=int(SR*dur);P=SR/f-.5;p=int(P);x=rng.uniform(-1,1,p)
    for _ in range(int(6-bright*5)):x=(x+np.roll(x,1))/2
    x-=x.mean();x/=abs(x).max();k=.5**(1/(f*.9))   # 約 0.9 秒衰減一半
    rows=[x]
    for _ in range(n//p+1):
        y=rows[-1];rows.append(k*(.5*y+.5*np.r_[y[-1],y[:-1]]))
    y=np.concatenate(rows);t=np.arange(n)*p/(SR/f-.5)  # 校正音高
    y=np.interp(t,np.arange(len(y)),y);y*=np.minimum(1,np.arange(n)[::-1]/(SR*.05));return y
def flute(m,dur):                                 # 尺八：正弦泛音、氣音與漸入的抖音
    n=int(SR*(dur+.25));t=np.arange(n)/SR;f=hz(m)*(1-.03*np.exp(-t/.06))*(1+.006*np.sin(2*np.pi*4.8*t)*np.clip((t-.35)/.5,0,1))
    ph=2*np.pi*np.cumsum(f)/SR;e=np.clip(t/.09,0,1)*np.clip((dur+.25-t)/.28,0,1)
    br=np.convolve(rng.normal(size=n),np.ones(9)/9,'same')*np.sin(ph)
    return e*(np.sin(ph)+.28*np.sin(2*ph)+.10*np.sin(3*ph)+.16*br)
def drum(f=62,dur=.7):
    t=np.arange(int(SR*dur))/SR;return np.sin(2*np.pi*(f*t+f*.05*(1-np.exp(-t/.04))*1.6))*np.exp(-t/.16)
def reverb(x,wet=.25,sec=1.8):
    n=int(SR*sec);o=[]
    for c in x:
        ir=rng.normal(size=n)*np.exp(-np.arange(n)/SR*3.4);ir=np.convolve(ir,np.ones(6)/6,'same');ir/=np.sqrt((ir**2).sum())
        L=len(c)+n;o.append(np.fft.irfft(np.fft.rfft(c,L)*np.fft.rfft(ir,L),L)*wet+np.r_[c,np.zeros(n)])
    return np.array(o)
def mp3(name,x,kbps):
    x=np.atleast_2d(x);e=lameenc.Encoder();e.set_bit_rate(kbps);e.set_in_sample_rate(SR);e.set_channels(len(x));e.set_quality(2)
    open(out+name+'.mp3','wb').write(e.encode((np.clip(x,-1,1).T*32767).astype('<i2').tobytes())+e.flush())
    print(name,f'{x.shape[1]/SR:.2f}s peak {abs(x).max():.2f} rms {np.sqrt((x**2).mean()):.3f}')
# 配樂：每首是一段可無縫循環的曲子。旋律寫法是「音名 拍數」，r 是休止，- 是降記號，| 分小節
ST=dict(C=0,D=2,E=4,F=5,G=7,A=9,B=11)
def midi(n):return 12*(int(n[-1])+1)+ST[n[0]]-n.count('-')
CH=dict(G=(43,50,55,59,62),E=(40,47,52,55,59),C=(36,43,52,55,64),D=(38,45,50,57,62),g=(43,50,55,58,62),e=(39,46,51,55,58))
def song(name,bpm,form,key=0,arp=2,beat='calm',lead=1.):
    """form 是 (旋律, 每小節和弦, 樂器) 的清單，k 是箏，f 是笛"""
    q=60/bpm;L=int(round(sum(m.count('|')+1 for m,_,_ in form)*4*q*SR));mix=np.zeros((2,L))
    def put(t,x,g,pan=0):                          # 環狀寫入，讓曲尾殘響接回曲首
        i=(int(t*SR)+np.arange(len(x)))%L;np.add.at(mix[0],i,x*g*(1-pan)**.5);np.add.at(mix[1],i,x*g*(1+pan)**.5)
    t=0
    for mel,ch,who in form:
        bars=mel.split('|');assert len(bars)==len(ch),(name,len(bars),len(ch))
        for b,(bar,c) in enumerate(zip(bars,ch)):
            u=t;tk=bar.split();ds=[float(x) for x in tk[1::2]];assert abs(sum(ds)-4)<1e-6,(name,bar)
            for nt,d in zip(tk[::2],ds):
                if nt!='r':
                    m=midi(nt)+key
                    if 'k' in who:
                        put(u+rng.uniform(0,.012),pluck(m,2.6,.8),.42,.15)
                        if d>=2:put(u+.05,pluck(m-12,2.2,.6),.16,.15)
                    if 'f' in who:put(u,flute(m,d*q*.96),(.13 if who=='f' else .06)*lead,-.2)
                u+=d*q
            for k,s in enumerate((0,1,2,3,4,3,2,3) if arp==2 else (0,2,4,3)):put(t+k*q/arp+rng.uniform(0,.01),pluck(CH[c][s]+key,2,.35),(.26 if k==0 else .13),-.35)
            for o,fr,g in dict(calm=[(0,62,.20),(2.5,78,.09)],still=[(0,55,.16)] if b%2==0 else [],
                work=[(0,66,.22),(1.5,88,.10),(2,66,.15),(3.5,88,.10)],
                fest=[(0,62,.34),(1,92,.14),(1.5,62,.24),(2,92,.16),(3,62,.28),(3.5,92,.14)]+([(3.75,92,.12)] if b%4==3 else []))[beat]:put(t+o*q,drum(fr,.6),g)
            if beat in('work','fest'):             # 木魚
                x=T(.12);w=np.sin(2*np.pi*1040*x)*np.exp(-x/.018)
                for o in(1,3) if beat=='work' else (.5,1.5,2.5,3.5):put(t+o*q,w,.07,.4)
            t+=4*q
    w=reverb(mix,.34 if beat=='still' else .22);m=w[:,:L].copy();m[:,:w.shape[1]-L]+=w[:,L:]
    # 手機喇叭：切掉放不出來的低頻，壓縮動態，把平均音量拉高
    F=np.fft.rfft(m,axis=1);fr=np.fft.rfftfreq(L,1/SR);m=np.fft.irfft(F/(1+(95/np.maximum(fr,1))**4),L,axis=1)
    k=int(SR*.12);K=np.zeros(L);K[:k]=np.hanning(k);K/=K.sum();env=np.sqrt(np.maximum(np.fft.irfft(np.fft.rfft((m**2).mean(0))*np.fft.rfft(np.roll(K,-k//2)),L),0))
    m/=(env+.15*env.max())**.6;m/=np.sqrt((m**2).mean());m=.92*np.tanh(m*.2/.92)
    print(name,'loop',round(L/SR,5));mp3(name,np.c_[m,m[:,:SR]],96)  # 尾端多一秒，播放時在中段循環
T=lambda d:np.arange(int(SR*d))/SR
def lake():                                       # 湖畔：悠閒
    A='A4 1.5 B4 .5 D5 2|B4 1 A4 1 G4 1 E4 1|G4 1.5 A4 .5 B4 1 A4 1|E4 4|D4 1 E4 1 G4 1 A4 1|B4 1.5 D5 .5 E5 2|D5 1 B4 1 A4 1 G4 1|A4 4'
    A2=A.rsplit('|',2)[0]+'|A4 1 B4 .5 A4 .5 E4 1 A4 1|G4 4'
    B='D5 3 E5 1|B4 4|A4 2 B4 1 D5 1|E5 4|G5 2 E5 2|D5 3 B4 1|A4 1 B4 1 G4 1 E4 1|A4 4'
    song('music',76,[(A,'GECDEGCD','k'),(A2,'GECDEGDG','k'),(B,'EGDCCGED','f'),(A2,'GECDEGDG','kf')])
def planting():                                   # 插秧：輕快
    A='D5 1 B4 .5 A4 .5 B4 1 D5 1|E5 1 D5 .5 B4 .5 A4 2|G4 1 A4 .5 B4 .5 D5 1 B4 1|A4 3 r 1|B4 1 D5 .5 E5 .5 G5 1 E5 1|D5 1 B4 .5 D5 .5 E5 2|D5 .5 B4 .5 A4 .5 G4 .5 A4 1 B4 1|G4 3 r 1'
    B='E5 1.5 D5 .5 E5 1 G5 1|E5 .5 D5 .5 B4 1 D5 2|B4 1.5 A4 .5 B4 1 D5 1|A4 4|G4 1 A4 1 B4 1 D5 1|E5 1.5 G5 .5 E5 2|D5 1 E5 .5 D5 .5 B4 1 A4 1|G4 3 r 1'
    song('music2',104,[(A,'GCGDECDG','k'),(A,'GCGDECDG','kf'),(B,'CGEDGCDG','f'),(A,'GCGDECDG','kf')],key=2,beat='work')
def dusk():                                       # 夕照：都節音階，安靜
    A='A4 3 B-4 1|A4 2 G4 2|E-4 1 D4 3|r 1 D4 1 E-4 1 G4 1|A4 2 B-4 1 D5 1|E-5 2 D5 2|B-4 1 A4 1 G4 2|A4 4|D5 3 B-4 1|A4 2 G4 1 A4 1|B-4 1 A4 1 G4 1 E-4 1|D4 4|G4 2 A4 1 B-4 1|D5 2 A4 2|G4 1 E-4 1 D4 2|D4 4'
    song('music3',66,[(A,'DgDgDegDgDeDgDgD','f'),(A,'DgDgDegDgDeDgDgD','k')],arp=1,beat='still',lead=1.2)
def festival():                                   # 夏祭：熱鬧
    A='E5 .5 D5 .5 B4 1 D5 .5 E5 .5 B4 1|A4 .5 B4 .5 D5 1 B4 2|E5 .5 D5 .5 B4 1 D5 .5 E5 .5 G5 1|E5 3 r 1|G5 1 E5 .5 D5 .5 E5 1 D5 1|B4 .5 D5 .5 B4 .5 A4 .5 B4 2|A4 1 B4 .5 D5 .5 B4 .5 A4 .5 G4 1|E4 3 r 1'
    B='B4 1 B4 .5 D5 .5 E5 2|D5 1 B4 .5 A4 .5 B4 2|A4 1 A4 .5 B4 .5 D5 1 B4 1|A4 .5 G4 .5 E4 1 G4 2|A4 1 B4 1 D5 1 E5 1|G5 1.5 E5 .5 D5 2|B4 .5 D5 .5 E5 .5 D5 .5 B4 1 A4 1|B4 3 r 1'
    song('music4',116,[(A,'EDEEGEDE','kf'),(A,'EDEEGEDE','f'),(B,'EGDEDGEE','k'),(A,'EDEEGEDE','kf')],beat='fest',lead=1.5)
SONGS=dict(music=lake,music2=planting,music3=dusk,music4=festival)
if len(sys.argv)>2:                               # 只重做指定的曲子
    for n in sys.argv[2:]:SONGS[n]()
    sys.exit()
for fn in SONGS.values():fn()
# 音效
def sfx(name,x,pk=.8,wet=.12):
    y=reverb(np.atleast_2d(x),wet,.6)[0];y*=pk/abs(y).max();y[-2000:]*=np.linspace(1,0,2000);mp3(name,y,64)
def add(*ps):
    n=max(int(o*SR)+len(x) for o,x in ps);y=np.zeros(n)
    for o,x in ps:i=int(o*SR);y[i:i+len(x)]+=x
    return y
t=T(.4);nz=lambda k:np.convolve(rng.normal(size=len(t)),np.ones(k)/k,'same')
clank=sum(a*np.sin(2*np.pi*f*t)*np.exp(-t/d) for f,a,d in((620,.5,.05),(1490,.35,.07),(2370,.22,.05),(3810,.10,.03)))
sfx('place',clank+1.1*np.sin(2*np.pi*(120*t+3*(1-np.exp(-t/.02))))*np.exp(-t/.05)+.5*nz(3)*np.exp(-t/.008))
t=T(.22);sfx('drip',np.sin(2*np.pi*np.cumsum(520+900*(t/.22)**.6)/SR)*np.exp(-t/.05)*np.clip(t/.004,0,1),.6,.2)
t=T(.45);sfx('dig',nz(14)*np.exp(-((t-.06)/.05)**2)*2+nz(5)*.6*np.exp(-((t-.2)/.07)**2)+.5*np.sin(2*np.pi*95*t)*np.exp(-t/.07))
t=T(.12);sfx('tap',np.sin(2*np.pi*880*t)*np.exp(-t/.018)+.5*np.sin(2*np.pi*1760*t)*np.exp(-t/.01),.5)
sfx('tick',np.sin(2*np.pi*1250*t)*np.exp(-t/.012),.5)
t=T(.25);sfx('no',(np.sin(2*np.pi*150*t)+.4*np.sin(2*np.pi*225*t))*(np.exp(-t/.04)+np.where(t>.1,np.exp(-(t-.1)/.05),0)),.6)
sfx('win',add(*[(i*.09,pluck(n,1.8,.8)*.7) for i,n in enumerate((67,69,71,74,76,79))],(.62,pluck(83,2.2,.9)),(.62,pluck(79,2.2,.9)*.8),(.62,pluck(67,2.2,.7)*.8),(.62,drum()*1.1)),.85,.25)
sfx('lose',add((0,pluck(64,1.4,.5)),(.28,pluck(62,1.4,.5)),(.56,pluck(57,2,.4)),(.56,drum(55)*.6)),.7,.25)
