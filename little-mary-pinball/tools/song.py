# 小瑪莉的配樂：方波旋律加三角波低音，像老機台的音源。長度和拍速跟夜市版一樣，程式才能對拍
import numpy as np,subprocess,sys
SR=44100;rng=np.random.default_rng(7);NN={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def hz(n):
    k=NN[n[0]]+12*(int(n[-1])+1)+n.count('#')-n.count('b');return 440*2**((k-69)/12)
def sq(f,d,duty,vib=0):
    t=np.arange(int(d*SR))/SR;ph=f*t+(vib*np.sin(2*np.pi*6*t)*f*.0008)
    o=sum(np.sin(2*np.pi*k*ph)*2/(k*np.pi)*np.sin(np.pi*k*duty)*(1-(k*f/9000)**2) for k in range(1,26) if k*f<9000);return o
def tri(f,d):t=np.arange(int(d*SR))/SR;return 2/np.pi*np.arcsin(np.sin(2*np.pi*f*t))
def env(x,a=.004,dec=.25,s=.45,r=.03):
    n=len(x);t=np.arange(n)/SR;e=np.minimum(1,t/a)*(s+(1-s)*np.exp(-t/dec));k=int(min(r*SR,n/2));e[-k:]*=np.linspace(1,0,k);return x*e
CH={'C':('C','E','G'),'G':('G','B','D'),'F':('F','A','C'),'Am':('A','C','E'),'Dm':('D','F','A'),'Em':('E','G','B'),'E':('E','G#','B'),'D':('D','F#','A'),'Bb':('Bb','D','F')}
def render(name,bpm,beats,sect,form,busy):
    b=60/bpm;L=int(round(beats*b*SR));M=np.zeros((2,L))
    def put(t,x,g,p=0):
        i=(int(t*b*SR)+np.arange(len(x)))%L;np.add.at(M[0],i,x*g*(1-p)**.5);np.add.at(M[1],i,x*g*(1+p)**.5)
    T=0
    for key,oct2 in form:
        mel,ch=sect[key];bars=mel.split('|');chs=ch.split();assert len(bars)==len(chs),(key,len(bars),len(chs))
        for bi,(bar,c) in enumerate(zip(bars,chs)):
            q=bar.split();t=0
            for n,d in zip(q[::2],map(float,q[1::2])):
                if n!='r':
                    f=hz(n)*(2 if oct2 else 1);x=env(sq(f,d*b*.94,.25 if not oct2 else .5,1));put(T+t,x,.20,.12);put(T+t+.375,x,.045,-.6)
                t+=d
            assert abs(t-4)<1e-6,(name,key,bi,t)
            tr=CH[c];root=tr[0]
            for k in range(8):put(T+k*.5,env(tri(hz(root+'2')*(2 if k%2 else 1),b*.42),dec=.2,s=.6),.34)
            for k in range(16):
                if busy or k%4!=3:put(T+k*.25,env(sq(hz(tr[k%3]+('5' if k%4==2 else '4')),b*.2,.125),dec=.06,s=.2),.06,-.45 if k%2 else .45)
            for k in range(16):
                def nz(d,g,hp,tt=T+k*.25):
                    n=int(.2*SR);x=np.repeat(rng.uniform(-1,1,n//hp+1),hp)[:n]*np.exp(-np.arange(n)/SR/d);put(tt,x,g,.1)
                if k%2==0 or busy:nz(.018,.05,1)
                if k in(4,12):nz(.07,.15,3)
                if k in((0,4,8,12)if busy else(0,8,10)):
                    t0=np.arange(int(.16*SR))/SR;put(T+k*.25,np.sin(2*np.pi*(48*t0+14*(1-np.exp(-t0/.03))*1.4))*np.exp(-t0/.07),.42)
            if bi==len(bars)-1:
                for k in(13,14,15):x=rng.uniform(-1,1,int(.1*SR));x*=np.exp(-np.arange(len(x))/SR/.05);put(T+k*.25,x,.10)
            T+=4
    assert T==beats,(name,T)
    M=np.tanh(M*1.25);M*=.80/np.abs(M).max();pad=int(.1*SR);o=np.concatenate([M[:,-pad:],M,M[:,:int(.4*SR)]],1)
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-b:a','112k',f'{sys.argv[1]}/{name}.mp3'],input=(o.T*32767).astype('<i2').tobytes(),check=True);print(name,L/SR)
S={'A':('E5 .5 G5 .5 E5 .5 C5 .5 D5 1 E5 1|G5 .5 A5 .5 G5 .5 E5 .5 D5 2|F5 .5 A5 .5 F5 .5 D5 .5 E5 1 C5 1|D5 .5 E5 .5 D5 .5 B4 .5 G4 1 r 1|E5 .5 G5 .5 E5 .5 C5 .5 D5 1 E5 1|G5 .5 A5 .5 B5 .5 G5 .5 C6 2|A5 .5 G5 .5 F5 .5 D5 .5 E5 .5 D5 .5 B4 1|C5 1.5 G4 .5 C5 1 r 1','C G F G C Am G C'),
'B':('A4 1 C5 .5 E5 .5 A5 1 G5 1|F5 .5 E5 .5 F5 .5 A5 .5 G5 2|E5 1 G5 .5 B5 .5 A5 1 G5 1|D5 .5 E5 .5 F5 .5 E5 .5 D5 2|A4 1 C5 .5 E5 .5 A5 1 B5 1|C6 .5 B5 .5 A5 .5 G5 .5 F5 1 A5 1|G5 .5 F5 .5 E5 .5 D5 .5 E5 1 D5 1|G5 .5 G5 .5 r .5 G5 .5 G5 1 r 1','Am F Em G Am F Dm G')}
render('stall',116,128,S,[('A',0),('A',0),('B',0),('A',1)],0)
F={'A':('C5 .25 E5 .25 G5 .25 C6 .25 G5 .5 E5 .5 G5 1 C6 1|B5 .5 G5 .5 D5 .5 G5 .5 B5 .5 D6 .5 B5 1|A5 .5 C6 .5 A5 .5 F5 .5 A5 1 C6 1|B5 .5 A5 .5 G5 .5 F5 .5 D5 .5 E5 .5 F5 .5 G5 .5|C5 .25 E5 .25 G5 .25 C6 .25 G5 .5 E5 .5 G5 1 E6 1|D6 .5 B5 .5 G5 .5 B5 .5 D6 1 B5 1|A5 .5 C6 .5 F6 .5 C6 .5 B5 .5 D6 .5 G6 .5 D6 .5|C6 .5 C6 .5 r .5 C6 .5 C6 1 r 1','C G F G C G F C')}
render('fever',150,64,F,[('A',0),('A',0)],1)
