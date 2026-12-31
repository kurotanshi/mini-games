"""五種主題的配樂，全部由程式合成（原創旋律，沒有取樣素材）。
用法：python3 make_theme_music.py 輸出資料夾 [曲目檔名 ...]，需要 numpy 與 lameenc"""
import numpy as np,sys,zlib
from functools import lru_cache
SR=44100;ST=dict(C=0,D=2,E=4,F=5,G=7,A=9,B=11)
hz=lambda m:440*2**((m-69)/12);T=lambda d:np.arange(int(SR*d))/SR;ex=lambda t,d:np.exp(-t/d)
def midi(n):return 12*(int(n[-1])+1)+ST[n[0]]-n.count('-')+n.count('#')
QU={'':(0,4,7),'m':(0,3,7),'M':(0,4,7,11),'5':(0,7,12)}
def chord(c):
    k=2 if c[1:2] in('b','#') else 1;r=ST[c[0]]+{'b':-1,'#':1}.get(c[1:2],0);return r,QU[c[k:]]
def voices(c,lo=48,n=6):                          # 從 lo 往上排 n 個和弦音
    r,q=chord(c);o=[m for m in range(lo,lo+48) if (m-r)%12 in{x%12 for x in q}];return o[:n]
RNG=np.random.default_rng(7);noise=RNG.normal(size=SR*2)
# ---- 樂器 ----
@lru_cache(None)
def pluck(m,dur=2.4,bright=.6,dec=.9):            # 撥弦：箏、烏德琴、撥奏
    f=hz(m);n=int(SR*dur);P=SR/f-.5;p=int(P);x=np.random.default_rng(m).uniform(-1,1,p)
    for _ in range(int(6-bright*5)):x=(x+np.roll(x,1))/2
    x-=x.mean();x/=abs(x).max();k=.5**(1/(f*dec));R=[x]
    for _ in range(n//p+1):y=R[-1];R.append(k*.5*(y+np.r_[y[-1],y[:-1]]))
    y=np.concatenate(R);y=np.interp(np.arange(n)*p/P,np.arange(len(y)),y);return y*np.minimum(1,np.arange(n)[::-1]/(SR*.05))
def parts(m,ps,dur):
    t=T(dur);f=hz(m);y=sum(a*np.sin(2*np.pi*f*r*t)*ex(t,d) for r,a,d in ps if f*r<16000);return y*np.clip(t/.002,0,1)*np.clip((dur-t)/.05,0,1)
koto=lambda m,d:pluck(m,2.6,.8)
oud=lambda m,d:pluck(m,1.6,.45,.35)
pizz=lambda m,d:pluck(m,.6,.5,.10)
@lru_cache(None)
def bell(m,d=0):return parts(m,((1,.8,.9),(2.76,.22,.4),(5.4,.10,.15)),2.6)
@lru_cache(None)
def box(m,d=0):return parts(m,((1,.8,.55),(2,.12,.4),(4.0,.20,.12),(9.2,.06,.04)),1.8)   # 音樂盒
@lru_cache(None)
def kalimba(m,d=0):return parts(m,((1,.9,.40),(2,.08,.2),(5.4,.16,.05)),1.4)
def flute(m,d,br=.16,vib=4.8):
    t=T(d+.25);n=len(t);f=hz(m)*(1-.03*ex(t,.06))*(1+.006*np.sin(2*np.pi*vib*t)*np.clip((t-.35)/.5,0,1));ph=2*np.pi*np.cumsum(f)/SR
    e=np.clip(t/.09,0,1)*np.clip((d+.25-t)/.28,0,1);b=np.convolve(np.resize(noise,n),np.ones(9)/9,'same')*np.sin(ph)
    return .33*e*(np.sin(ph)+.28*np.sin(2*ph)+.10*np.sin(3*ph)+br*b)
ney=lambda m,d:flute(m,d,.4,5.4)
def lead(m,d):                                    # 柔和的合成器主音
    t=T(d+.35);f=hz(m)*(1+.005*np.sin(2*np.pi*5.2*t)*np.clip((t-.25)/.4,0,1));ph=2*np.pi*np.cumsum(f)/SR
    return .30*np.clip(t/.03,0,1)*np.clip((d+.35-t)/.4,0,1)*(np.sin(ph)-.22*np.sin(3*ph)+.10*np.sin(5*ph)+.18*np.sin(2*ph))
def pad(m,d):
    t=T(d+1.);y=0
    for c in(-.07,0,.08):
        f=hz(m+c)
        for h in range(1,7):y=y+np.sin(2*np.pi*f*h*t+h*c*40)/h**1.7
    return .16*y*np.clip(t/.8,0,1)*np.clip((d+1-t)/1.,0,1)
def bass(m,d):
    t=T(min(d,1.6)+.1);f=hz(m);return (np.sin(2*np.pi*f*t)+.5*np.sin(4*np.pi*f*t)+.2*np.sin(6*np.pi*f*t))*ex(t,.45)*np.clip(t/.005,0,1)*np.clip((t[-1]-t)/.05,0,1)
# ---- 打擊 ----
def drum(f,d=.16):t=T(.6);return np.sin(2*np.pi*(f*t+f*.08*(1-ex(t,.04))))*ex(t,d)
def hp(d,k):t=T(.6);x=noise[:len(t)];return (x-np.convolve(x,np.ones(k)/k,'same'))*ex(t,d)
PER={'o':lambda:drum(62),'d':lambda:drum(78,.12),'D':lambda:drum(88,.22),'t':lambda:.5*hp(.025,6)+.4*drum(620,.02),'k':lambda:.35*hp(.012,4)+.2*drum(900,.012),
 'h':lambda:.25*hp(.02,3),'s':lambda:.22*hp(.05,4),'c':lambda:.6*hp(.045,12),'w':lambda:.5*drum(1040,.018),'j':lambda:.3*(bell(96)[:int(SR*.6)]+bell(101)[:int(SR*.6)])*ex(T(.6),.15)}
def reverb(x,wet,sec=2.):
    n=int(SR*sec);o=[];g=np.random.default_rng(3)
    for c in x:
        ir=np.convolve(g.normal(size=n)*ex(np.arange(n)/SR,.32*sec/2),np.ones(6)/6,'same');ir/=np.sqrt((ir**2).sum());L=len(c)+n
        o.append(np.fft.irfft(np.fft.rfft(c,L)*np.fft.rfft(ir,L),L)*wet+np.r_[c,np.zeros(n)])
    return np.array(o)
def render(out,name,S):
    import lameenc
    rng=np.random.default_rng(zlib.crc32(name.encode()));bpb=S.get('meter',4);q=60/S['bpm'];form=S['form']
    L=int(round(sum(len(S[a][1].split()) for a,_ in form)*bpb*q*SR));mix=np.zeros((2,L));echo=np.zeros((2,L))
    def put(b,t,x,g,p=0):i=(int(t*SR)+np.arange(len(x)))%L;np.add.at(b[0],i,x*g*(1-p)**.5);np.add.at(b[1],i,x*g*(1+p)**.5)
    t=0;bad=[]
    for a,insts in form:
        mel,ch=S[a];bars=mel.split('|');ch=ch.split();assert len(bars)==len(ch),(name,a,len(bars),len(ch))
        for b,(bar,c) in enumerate(zip(bars,ch)):
            tk=bar.split();ds=[float(x) for x in tk[1::2]];assert abs(sum(ds)-bpb)<1e-6,(name,bar);u=t;pcs={(chord(c)[0]+x)%12 for x in chord(c)[1]}
            for nt,d in zip(tk[::2],ds):
                if nt!='r':
                    m=midi(nt)
                    if d>=2 and m%12 not in pcs and any((m-x)%12 in(1,11) for x in pcs):bad.append((a,b+1,nt,c))
                    for f,g,tr,p in insts:put(echo,u+rng.uniform(0,.008),f(m+tr,d*q*.96),g,p)
                u+=d*q
            v=voices(c,S.get('lo',50))
            for f,g,pat,p in S.get('arp',[]):
                for k,s in enumerate(pat):
                    if s!='.':put(mix,t+k*bpb*q/len(pat)+rng.uniform(0,.008),f(v[int(s)],q),g*(1.3 if k==0 else 1),p)
            if 'pad' in S:
                for i,m in enumerate(voices(c,55,3)):put(mix,t,pad(m,bpb*q),S['pad'],(-.4,0,.4)[i])
            if 'bass' in S:
                r=voices(c,36,1)[0] if 0 else 36+(chord(c)[0]-0)%12
                for o in S['bass'][1]:put(mix,t+o*q,bass(r+(7 if o==2 and bpb==4 else 0),q*1.5),S['bass'][0])
            for k,s in enumerate(S.get('perc','')):
                if s!='.':put(mix,t+k*bpb*q/len(S['perc']),PER[s](),S.get('pg',.2)*(1 if k==0 else .75),.3 if s in'hskw' else 0)
            t+=bpb*q
    if S.get('echo'):                              # 節拍延遲，環狀所以循環不斷
        e=echo
        for k in(1,2,3):mix+=np.roll(e[::-1] if k%2 else e,int(k*.75*q*SR),1)*S['echo']**k
    mix+=echo;w=reverb(mix,S.get('wet',.25));m=w[:,:L].copy();m[:,:w.shape[1]-L]+=w[:,L:]
    F=np.fft.rfft(m,axis=1);fr=np.fft.rfftfreq(L,1/SR);m=np.fft.irfft(F/(1+(95/np.maximum(fr,1))**4),L,axis=1)
    k=int(SR*.12);K=np.zeros(L);K[:k]=np.hanning(k);K/=K.sum();env=np.sqrt(np.maximum(np.fft.irfft(np.fft.rfft((m**2).mean(0))*np.fft.rfft(np.roll(K,-k//2)),L),0))
    m/=(env+.15*env.max())**.6;m/=np.sqrt((m**2).mean());m=.92*np.tanh(m*.2/.92)
    y=np.c_[m,m[:,:SR]];e=lameenc.Encoder();e.set_bit_rate(96);e.set_in_sample_rate(SR);e.set_channels(2);e.set_quality(2)
    open(f'{out}/{name}.mp3','wb').write(e.encode((np.clip(y,-1,1).T*32767).astype('<i2').tobytes())+e.flush())
    seam=abs(m[:,0]-m[:,-1]).max()/np.abs(np.diff(m)).max()
    print(f'{name} loop {L/SR:.5f} peak {abs(m).max():.2f} rms {np.sqrt((m**2).mean()):.3f} seam {seam:.2f} clash {bad}')
# ---- 曲譜：'音名 拍數'，r 休止，| 分小節；form 是 (段落, [(樂器, 音量, 移調, 左右)]) ----
SONGS={
'snow-1':dict(bpm=63,wet=.4,echo=.15,arp=[(koto,.13,'0.2.4.3.',-.3)],perc='o.......',pg=.12,
 A=('E5 2 F5 1 E5 1|C5 3 B4 1|A4 2 B4 1 C5 1|E5 4|F5 2 E5 1 C5 1|B4 3 C5 1|B4 1 A4 1 F4 1 E4 1|A4 4','Am Am F Am F E5 E5 Am'),
 B=('A5 2 F5 2|E5 3 C5 1|B4 2 C5 1 E5 1|F5 4|E5 1 C5 1 B4 1 A4 1|C5 2 E5 2|F5 1 E5 1 C5 1 B4 1|A4 4','F Am E5 F Am Am F Am'),
 form=[('A',[(flute,.45,0,-.1)]),('B',[(koto,.4,0,.2),(bell,.07,12,.4)]),('A',[(flute,.4,0,-.1),(koto,.16,0,.3)])]),
'snow-2':dict(bpm=100,meter=3,wet=.38,echo=.18,arp=[(koto,.14,'024',-.3)],perc='..j...',pg=.05,pad=.10,
 A=('A4 2 C5 1|D5 2 C5 1|A4 1 G4 1 F4 1|G4 3|A4 2 C5 1|F5 2 D5 1|C5 1 A4 1 G4 1|F4 3','F Bb F C F Bb C F'),
 B=('D5 2 F5 1|C5 3|D5 1 C5 1 A4 1|G4 3|A4 1 C5 1 D5 1|F5 2 G5 1|F5 1 D5 1 C5 1|C5 3','Bb F Dm C F Dm Bb C'),
 form=[('A',[(box,.4,12,.1)]),('A',[(box,.32,12,.1),(koto,.2,0,-.1)]),('B',[(flute,.4,0,-.1)]),('B',[(box,.36,12,.1),(flute,.16,0,-.2)]),('A',[(box,.4,12,.1)])]),
'mars-1':dict(bpm=96,wet=.28,echo=.35,pad=.22,bass=(.32,(0,1.5,2.5)),arp=[(kalimba,.12,'0123424310243423',.35)],perc='o.h.t.h.o.hot.hh',pg=.22,
 A=('D5 1.5 A4 .5 C5 1 D5 1|F5 2 E5 1 D5 1|D5 1.5 B4 .5 D5 1 G5 1|E5 4|D5 1.5 A4 .5 C5 1 D5 1|A5 2 G5 1 F5 1|E5 1 D5 1 B4 1 G4 1|A4 4','Dm Dm G Am Dm F G Am'),
 B=('C5 3 A4 1|B4 2 D5 2|C5 1 D5 1 E5 1 G5 1|A5 4|G5 2 E5 2|F5 2 D5 2|E5 1 D5 1 C5 1 B4 1|D5 4','F G Am F C Dm G Dm'),
 form=[('A',[(lead,.30,0,0)]),('A',[(lead,.26,0,0),(bell,.06,12,.4)]),('B',[(bell,.22,0,.1),(lead,.12,-12,-.2)]),('A',[(lead,.30,0,0)])]),
'mars-2':dict(bpm=70,wet=.5,echo=.4,pad=.34,bass=(.24,(0,)),arp=[(bell,.05,'..2...4...5...3.',.4)],
 A=('E5 4|F#5 2 D5 2|B4 4|D5 2 E5 2|G5 4|F#5 2 E5 2|D5 3 B4 1|A4 4','CM D Em G CM D Em D'),
 B=('B4 2 D5 2|A5 3 F#5 1|G5 2 E5 2|D5 4|C5 2 E5 2|D5 2 F#5 2|E5 4|E5 4','G D Em G CM D Em Em'),
 form=[('A',[(lead,.28,0,-.1)]),('B',[(bell,.28,0,.1)]),('A',[(lead,.24,0,-.1),(bell,.08,12,.3)])]),
'desert-1':dict(bpm=92,wet=.22,echo=.12,lo=45,arp=[(oud,.20,'0.0.20.0',-.35)],perc='D.t.kDt.D.tkD.tk',pg=.30,
 A=('D5 1 E-5 .5 D5 .5 C5 1 B-4 1|A4 1.5 B-4 .5 A4 2|G4 .5 A4 .5 B-4 1 A4 1 G4 1|F#4 2 D4 2|F#4 .5 G4 .5 A4 1 B-4 1 A4 1|C5 1 B-4 .5 A4 .5 G4 2|F#4 .5 G4 .5 F#4 .5 E-4 .5 F#4 1 E-4 1|D4 4','Gm D Gm D D Cm D D'),
 B=('A4 1 D5 1 D5 2|E-5 .5 D5 .5 C5 1 D5 2|F#5 1 E-5 1 D5 1 C5 1|B-4 1 A4 1 B-4 2|A4 .5 B-4 .5 C5 1 B-4 1 A4 1|G4 1 A4 .5 G4 .5 F#4 2|E-4 1 F#4 1 G4 1 F#4 1|D4 4','D Gm D Gm Cm D D D'),
 form=[('A',[(oud,.5,0,.1)]),('A',[(oud,.42,0,.1),(ney,.22,0,-.2)]),('B',[(ney,.45,0,-.1)]),('A',[(oud,.45,0,.1),(ney,.25,0,-.2)])]),
'desert-2':dict(bpm=66,wet=.42,echo=.2,lo=45,pad=.12,arp=[(oud,.18,'0.2.3.2.',-.3)],perc='D.....t.D...t...',pg=.16,
 A=('A4 2 D5 2|F5 1.5 E5 .5 D5 2|C#5 1 D5 1 E5 1 C#5 1|D5 4|B-4 2 D5 2|A4 3 G4 1|F4 1 G4 1 A4 1 F4 1|E4 4','Dm Dm A Dm Gm Dm Dm A'),
 B=('F5 2 E5 1 D5 1|G5 2 F5 2|E5 1 F5 1 E5 1 D5 1|C#5 4|D5 2 B-4 2|A4 2 G4 1 F4 1|E4 1 F4 1 E4 1 C#4 1|D4 4','Dm Gm A A Gm Dm A Dm'),
 form=[('A',[(ney,.45,0,-.1)]),('B',[(oud,.5,0,.15)]),('A',[(ney,.4,0,-.1),(oud,.2,0,.25)])]),
'candy-1':dict(bpm=126,wet=.18,echo=.1,bass=(.34,(0,2)),arp=[(pizz,.22,'.2.4.3.4',-.35)],perc='o.hsc.hso.hsc.ss',pg=.22,
 A=('G5 .5 E5 .5 G5 .5 E5 .5 C5 1 E5 1|F5 .5 D5 .5 F5 .5 D5 .5 B4 1 r 1|C5 .5 D5 .5 E5 .5 F5 .5 G5 1 A5 1|G5 2 r 2|A5 .5 F5 .5 A5 .5 F5 .5 C5 1 F5 1|G5 .5 E5 .5 G5 .5 E5 .5 C5 1 r 1|D5 .5 E5 .5 F5 .5 D5 .5 G5 1 B4 1|C5 2 r 2','C G C C F C G C'),
 B=('A4 1 C5 1 E5 2|D5 .5 C5 .5 B4 1 G4 2|A4 1 C5 1 F5 2|E5 .5 D5 .5 C5 1 G4 2|A4 1 C5 1 E5 1 A5 1|G5 1 E5 1 C5 2|D5 1 F#5 1 A5 1 F#5 1|G5 2 r 2','Am G F C Am C D G'),
 form=[('A',[(box,.42,0,.1)]),('A',[(box,.36,0,.1),(pizz,.4,0,-.1)]),('B',[(lead,.24,0,-.1),(box,.14,12,.3)]),('A',[(box,.42,0,.1),(pizz,.3,-12,-.1)])]),
'candy-2':dict(bpm=132,meter=3,wet=.26,echo=.12,bass=(.34,(0,)),arp=[(pizz,.24,'.24',-.3)],perc='o.s.s.',pg=.16,
 A=('C5 1 F5 1 A5 1|G5 2 E5 1|D5 1 F5 1 B-5 1|A5 3|B-5 1 A5 1 G5 1|A5 1 F5 1 C5 1|D5 1 G5 1 E5 1|F5 3','F C Bb F Gm F C F'),
 B=('A5 2 F5 1|E5 1 F5 1 G5 1|F5 2 D5 1|C5 3|D5 1 E5 1 F5 1|G5 2 D5 1|C5 1 E5 1 B-5 1|G5 3','Dm C Bb F Bb Gm C C'),
 form=[('A',[(box,.44,0,.1)]),('A',[(box,.34,0,.1),(flute,.16,0,-.2)]),('B',[(flute,.38,0,-.1)]),('A',[(box,.42,0,.1)]),('A',[(box,.3,12,.2),(pizz,.4,0,-.1)]),('B',[(flute,.32,0,-.1),(box,.12,12,.3)]),('A',[(box,.44,0,.1)])]),
'glow-1':dict(bpm=84,wet=.36,echo=.32,pad=.18,bass=(.22,(0,2.5)),arp=[(kalimba,.13,'0.3.2.4.1.3.2.4.',-.35)],perc='o...k...d...k.k.',pg=.13,
 A=('A4 .5 C5 .5 E5 1 D5 .5 C5 .5 E5 1|G5 1 E5 1 D5 2|C5 .5 D5 .5 E5 1 C5 .5 A4 .5 C5 1|D5 3 r 1|A4 .5 C5 .5 E5 1 G5 .5 E5 .5 A5 1|G5 1 E5 1 C5 2|D5 1 C5 .5 D5 .5 E5 1 G4 1|A4 3 r 1','Am C F G Am C G Am'),
 B=('C5 2 E5 2|D5 1 E5 1 G5 2|A5 2 G5 1 E5 1|D5 4|E5 2 C5 2|D5 1 C5 1 A4 2|C5 1 D5 1 E5 1 G5 1|E5 4','FM G Am G C Dm C Am'),
 form=[('A',[(kalimba,.5,0,.1)]),('A',[(kalimba,.42,0,.1),(bell,.08,12,.4)]),('B',[(flute,.38,0,-.1)]),('A',[(kalimba,.46,0,.1),(flute,.12,0,-.3)])]),
'glow-2':dict(bpm=66,wet=.5,echo=.35,pad=.28,arp=[(bell,.06,'0..3..2..4..1...',.35)],
 A=('B4 3 D5 1|E5 4|G5 2 F#5 1 E5 1|D5 4|B4 2 E5 2|D5 1 B4 1 A4 2|G4 2 A4 1 B4 1|E4 4','Em C CM D Em G C Em'),
 B=('E5 2 G5 2|F#5 3 D5 1|E5 2 B4 2|D5 4|C5 2 E5 2|D5 2 A4 2|B4 2 D5 1 B4 1|B4 4','CM D Em G Am D G Em'),
 form=[('A',[(flute,.4,0,-.1)]),('B',[(kalimba,.4,0,.15),(bell,.1,12,.4)]),('A',[(flute,.36,0,-.1),(kalimba,.12,12,.3)])]),
}
if __name__=='__main__':
    for n in sys.argv[2:] or SONGS:render(sys.argv[1].rstrip('/'),n,SONGS[n])
