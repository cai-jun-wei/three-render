import numpy as np, wave, json, subprocess
from scipy.ndimage import uniform_filter1d
SR=48000; TL=json.load(open('04_animation/src/timeline.json')); DUR=TL['duration']; N=int(SR*(DUR+0.05))
t=np.arange(N)/SR; rng=np.random.default_rng(7)
def sst(a,b,x): u=np.clip((x-a)/(b-a),0,1); return u*u*(3-2*u)
def bp(x,lo,hi):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X[(f<lo)|(f>hi)]=0; return np.fft.irfft(X,len(x))
sfx=np.zeros(N); mus=np.zeros(N)
WA=json.load(open('04_animation/src/warp.json')); WN=np.array([a for a,b in WA]); WO=np.array([b for a,b in WA])
to=np.interp(t,WN,WO)
inv=lambda x: float(np.interp(x,WO,WN))
def put(buf,a,seg,g=1.0,raw=False):
    if not raw and buf is sfx: a=inv(a)
    i=int(a*SR); j=min(N,i+len(seg))
    if 0<=i<N and j>i: buf[i:j]+=seg[:j-i]*g
def nz(n,lo,hi): s=bp(rng.standard_normal(n),lo,hi); return s/(np.max(np.abs(s))+1e-9)
def whoosh(t0,dur,g,lo=300,hi=5000):
    n=int(dur*SR); x=np.linspace(0,1,n); put(sfx,t0-dur*0.6,nz(n,lo,hi)*np.sin(np.pi*x**0.6)**2,g)
def click(a,g,fr=2200,dec=0.01):
    L=int(0.1*SR); x=np.arange(L)/SR; c=(np.sin(2*np.pi*fr*x)*0.5+nz(L,1500,8000)*0.9)*np.exp(-x/dec)+np.sin(2*np.pi*140*x)*np.exp(-x/0.03)*0.4
    put(sfx,a,c,g)
def thud(a,g,f0=70,dec=0.18):
    L=int(0.8*SR); x=np.arange(L)/SR; f=f0*(1+1.5*np.exp(-x/0.03)); c=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-x/dec)+nz(L,80,900)*np.exp(-x/0.04)*0.5
    put(sfx,a,c,g)
def ding(a,g,f=1318.5):
    L=int(1.2*SR); x=np.arange(L)/SR; c=(np.sin(2*np.pi*f*x)+0.4*np.sin(2*np.pi*2*f*x)+0.2*np.sin(2*np.pi*3.01*f*x))*np.exp(-x/0.35)
    put(sfx,a,c,g)
def pop(a,g):
    L=int(0.12*SR); x=np.arange(L)/SR; f=np.linspace(380,900,L); put(sfx,a,np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-x/0.035),g)
def hiss(a,d,g):
    n=int(d*SR); x=np.linspace(0,1,n); s=nz(n,2500,9000)*(0.6+0.4*np.sin(2*np.pi*23*x*d)); put(sfx,a,s*np.sin(np.pi*x)**0.5,g)
def rumble(a,d,g):
    n=int(d*SR); x=np.linspace(0,1,n); put(sfx,a,nz(n,40,260)*np.sin(np.pi*x)**0.7,g)
CUTS=[6.6,13.2,17.93,23.85,31.85,41.9,45.6]
for c in CUTS: whoosh(c,0.45,0.5)
HLS=[2.8,4.67,7.53,9.25,10.66,11.73,13.24,16.93,17.96,20.19,21.15,22.16,23.9,27.88,31.9,35.3,36.74,38.06,41.97,45.65,48.06,52.6]
for h in HLS: pop(h,0.32)
ding(16.95,0.5); ding(11.75,0.35,1568)
for k in range(20): pop(10.75+k*0.055,0.12); 
for k in range(20): pop(11.75+k*0.04,0.1)
for k in range(28): thud(24.7+(k%14)/13*0.9+(0.02 if k>13 else 0),0.25,80,0.12)
thud(43.75,0.9,90,0.15); click(43.75,0.7,700,0.03)
# wood creak per spoke pass, scaled by omega; recompute omega like JS
def om(tt):
    if tt<30.2: return 0.55
    if tt<31.85: u=min(1,(tt-30.2)/0.9); return 0.55+0.4*u*u*u*(u*(u*6-15)+10)
    if tt<41.9: return 0.6
    if tt<45.6: return 0.6 if tt<43.75 else 0.6*max(0,1-(tt-43.75)/0.55)
    return 0.55*min(1,max(0,(tt-45.7)/0.8))
ph=0; tt=0; dt=1/480
river=lambda tt: (13.2>tt or tt>17.93 and not (6.6<=tt<13.2)) 
while tt<DUR:
    ph+=om(np.interp(tt,WN,WO))*dt*16/(2*np.pi)
    if ph>=1:
        ph-=1
        tto=float(np.interp(tt,WN,WO))
        if not (6.6<=tto<13.2 or 17.93<=tto<23.85): click(tto,0.18,420+rng.random()*120,0.02)
    tt+=dt
sfx/=np.max(np.abs(sfx))+1e-9
amb=nz(N,150,2500)*0.5+nz(N,2500,7000)*0.25
lvl=np.ones(N)*0.22
lvl*= (1-sst(6.5,6.7,to)*(1-sst(17.8,18.0,to)))  # quiet for people/book/explode
lvl*= (1-0.0*t); lvl+= 0.0
lvl=np.where(((to>=6.6)&(to<13.2))|((to>=17.93)&(to<23.85)),0.03,lvl); lvl=np.where((to>=23.85)&(to<31.85),0.22+0.12*sst(27.8,28.6,to),lvl)
lvl=uniform_filter1d(lvl,int(0.3*SR))
sfx=sfx+amb*lvl
# pour trickles
pour=nz(N,1800,9000)*(0.6+0.4*np.sin(2*np.pi*7*t))
pl=np.where((to<6.6)|((to>=13.2)&(to<17.93))|((to>=23.85)&(to<44.2))|(to>46.3),0.10,0.0); pl=np.where((to>=39.2)&(to<41.9),0.22,pl)
sfx=sfx+pour*uniform_filter1d(pl,int(0.2*SR))
# ---- music: pentatonic plucks, 84 BPM
BPM=84; beat=60/BPM; M0=0.2
def zheng(a,f,g,d=1.2):
    L=int(d*SR); x=np.arange(L)/SR; vib=1+0.004*np.sin(2*np.pi*5.5*x)*np.clip(x/0.3,0,1)
    ph_=2*np.pi*f*np.cumsum(vib)/SR; s=(np.sin(ph_)+0.5*np.sin(2*ph_)+0.25*np.sin(3*ph_)+0.12*np.sin(4*ph_))*np.exp(-x/(d*0.28))
    s[:int(0.004*SR)]*=np.linspace(0,1,int(0.004*SR)); put(mus,a,s,g)
def hat(a,g):
    L=int(0.06*SR); x=np.arange(L)/SR; put(mus,a,nz(L,6000,14000)*np.exp(-x/0.015),g)
def drum(a,g):
    L=int(0.4*SR); x=np.arange(L)/SR; f=70+60*np.exp(-x/0.05); put(mus,a,np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-x/0.18),g)
P=[293.66,329.63,392.0,440.0,523.25,587.33,659.26]  # D pentatonic-ish (D E G A C D E)
mel=[4,3,2,3, 4,5,4,2, 1,2,3,2, 0,1,2,0, 4,5,6,5, 4,3,2,3, 1,2,4,3, 2,1,0,0]
bass=[146.83,130.81,110.0,98.0]
i=0; tb=M0
while tb<DUR-1.0:
    bar=i//8; b=i%8; a=tb
    if b==0: zheng(a,bass[bar%4],0.55,2.0); drum(a,0.5)
    if b==4: drum(a,0.35)
    if b in (0,2,3,5,6): zheng(a,P[mel[(i//1)%32]],0.33 if b!=0 else 0.4,1.0)
    if b in (1,7): hat(a,0.08)
    tb+=beat/2; i+=1
mus=mus/(np.max(np.abs(mus))+1e-9)*(sst(0.1,0.6,t))*(1-sst(DUR-1.2,DUR-0.1,t))
subprocess.run(['ffmpeg','-y','-v','error','-i','05_audio/voice.mp3','-ar',str(SR),'-ac','1','05_audio/voice.wav'],check=True)
w=wave.open('05_audio/voice.wav'); v=np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768.0; w.close()
voice=np.zeros(N); voice[:min(N,len(v))]=v[:N]
win=int(0.05*SR); rms=np.sqrt(np.convolve(voice**2,np.ones(win)/win,'same'))
act=np.clip(rms/0.03,0,1); k=int(0.25*SR); act=np.convolve(act,np.ones(k)/k,'same'); duck=1-0.5*np.clip(act,0,1)
mix=voice*1.0+mus*0.13*duck+sfx*0.32
import pyloudnorm as pyln
from scipy.ndimage import minimum_filter1d, uniform_filter1d
meter=pyln.Meter(SR); L0=meter.integrated_loudness(mix); out=mix*10**((-14-L0)/20)
def limit(x,ceil=0.93):
    gr=np.minimum(1,ceil/(np.abs(x)+1e-9)); gr=minimum_filter1d(gr,int(0.006*SR)); gr=uniform_filter1d(gr,int(0.004*SR)); gr=minimum_filter1d(gr,int(0.004*SR)); return x*gr
for it in range(4):
    out=limit(out); out=out*10**((-14-meter.integrated_loudness(out))/20)
out=limit(out)
print('final',round(meter.integrated_loudness(out),2),'peak',round(np.max(np.abs(out)),3))
d=(np.clip(out,-1,1)*32767).astype(np.int16); o=wave.open('05_audio/mix.wav','wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes(d.tobytes()); o.close()
