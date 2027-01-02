import numpy as np, wave, json, subprocess
from scipy.ndimage import uniform_filter1d
SR=48000; TL=json.load(open('src/timeline.json')); DUR=TL['duration']; N=int(SR*(DUR+0.05))
t=np.arange(N)/SR; rng=np.random.default_rng(7)
import sys
def sst(a,b,x): u=np.clip((x-a)/(b-a),0,1); return u*u*(3-2*u)
def bp(x,lo,hi):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X[(f<lo)|(f>hi)]=0; return np.fft.irfft(X,len(x))
sfx=np.zeros(N); mus=np.zeros(N)

def put(buf,a,seg,g=1.0,raw=False):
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



def crunch(a,d,g):
    n=int(d*SR); x=np.linspace(0,1,n); s=nz(n,300,4000)*(0.5+0.5*(rng.random(n)>0.985)*3); put(sfx,a,s*np.sin(np.pi*x)**0.3,g)
    for k in range(int(d*12)): click(a+k/12+rng.random()*0.03,0.25*g/0.5,900+rng.random()*800,0.012)
def trickle(a,d,g):
    n=int(d*SR); x=np.linspace(0,1,n); s=nz(n,1500,6000)*(0.6+0.4*np.sin(2*np.pi*9*x*d)); put(sfx,a,s*np.sin(np.pi*x)**0.4,g)
def moo(a,g):
    L=int(1.3*SR); x=np.arange(L)/SR; f=110+25*np.sin(np.pi*x/1.3)-15*x; ph=2*np.pi*np.cumsum(f)/SR
    s=(np.sin(ph)+0.6*np.sin(2*ph)+0.35*np.sin(3*ph)+0.2*np.sin(4*ph))*np.sin(np.pi*x/1.3)**0.5; put(sfx,a,s,g)
def step(a,g):
    thud(a,g,140,0.04); L=int(0.05*SR); put(sfx,a,nz(L,800,4000)*np.exp(-np.arange(L)/SR/0.01),g*0.4)
def crackle(a,d,g):
    for k in range(int(d*25)): click(a+rng.random()*d,g*(0.3+rng.random()),2500+rng.random()*3000,0.004)
    rumble(a,d,g*0.5)
creakbed=nz(N,150,900)*(0.6+0.4*np.sin(2*np.pi*1.2*t))
on=np.where(((t>=0)&(t<4.7))|((t>=24.4)&(t<49.5)),1.0,0.0); sfx+=creakbed*uniform_filter1d(on,int(0.3*SR))*0.16
crunch(0.0,4.6,0.35); trickle(0.3,4.4,0.25)
whoosh(4.9,0.7,0.5,300,6000)
for k in range(14): crunch(5.3+k*0.28,0.12,0.5)
pop(9.2,0.35)
for a_ in (11.0,11.8): thud(a_,0.9,60,0.25); hiss(a_,0.35,0.35); trickle(a_,0.5,0.3)
for k in range(6): step(13.1+k*0.28,0.25)
rumble(14.8,1.8,0.7); thud(15.9,0.6,55,0.3); thud(16.3,0.6,55,0.3); thud(16.5,0.4,70,0.2)
pop(17.2,0.3)
for k in range(6): click(19.9+k*0.08,0.5,1100,0.02)
whoosh(21.3,0.5,0.35,400,4000); click(21.6,0.5,600,0.03)
for k in range(8): step(21.9+k*0.2,0.3)
moo(22.6,0.5)
pop(24.6,0.3)
for p0,p1 in ((27.6,32.9),(36.6,38.1),(38.95,40.2)):
    crunch(p0,p1-p0,0.45); thud(p0,0.35,110,0.08); trickle(p0+0.3,p1-p0+0.6,0.3)
trickle(29.0,6.5,0.22)
for k in range(8): click(33.6+k*0.22+rng.random()*0.05,0.12,3000,0.006)
whoosh(35.4,0.6,0.35,300,3000); whoosh(38.2,0.5,0.3,300,3000)
pop(36.7,0.3); pop(39.0,0.3)
whoosh(41.0,0.6,0.4,300,4000); crackle(41.6,3.5,0.35); thud(41.7,0.4,80,0.15)
ding(43.3,0.45,1046.5); ding(43.45,0.4,1318.5); ding(43.6,0.4,1568)
sfx/=np.max(np.abs(sfx))+1e-9
# ---- music: pentatonic plucks, 84 BPM
BPM=96; beat=60/BPM; M0=0.0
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

mus=mus/(np.max(np.abs(mus))+1e-9)*(sst(0.1,0.6,t))*(1-sst(DUR-1.5,DUR-0.1,t))
subprocess.run(['ffmpeg','-y','-v','error','-i','audio/voice.wav','-ar',str(SR),'-ac','1','/tmp/tcv4.wav'],check=True)
w=wave.open('/tmp/tcv4.wav'); v=np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768.0; w.close()
voice=np.zeros(N); voice[:min(N,len(v))]=v[:N]
env=uniform_filter1d(np.abs(voice),int(0.25*SR)); duck=1-0.55*np.clip(env/(env.max()*0.25+1e-9),0,1)
mix=voice*1.0+sfx*0.28+mus*0.12*duck
import pyloudnorm as pyln
m=pyln.Meter(SR)
import warnings; warnings.filterwarnings('ignore')
for _ in range(6):
    L=m.integrated_loudness(mix); mix=pyln.normalize.loudness(mix,L,-13.8); mix=0.93*np.tanh(mix/0.93)
print('LUFS',m.integrated_loudness(mix),'peak',np.max(np.abs(mix)))
o=wave.open('audio/mix.wav','wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((mix*32767).astype(np.int16).tobytes()); o.close()
