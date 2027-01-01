import numpy as np, wave, json, subprocess
from scipy.ndimage import uniform_filter1d
SR=48000; TL=json.load(open('v3/timeline.json')); DUR=TL['duration']; N=int(SR*(DUR+0.05))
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

def s5(u): u=np.clip(u,0,1); return u*u*u*(u*(u*6-15)+10)
KEYS=[[0,0.9],[0.12,0.9],[0.95,-0.9],[1.5,-0.9],[2.35,0.15],[10.3,0.15],[14.9,-0.9],[15.4,-0.9],[20.6,0.9],[23.6,0.9],[27.0,-0.05],[28.4,-0.05],[29.3,-0.9],[29.45,-0.9],[30.5,0.6]]
_t,_d,_x=31.3,1.0,0.6
while _t<34.6:
    _nx=-0.9 if _x>0 else 0.9; KEYS+= [[_t+0.05,_x],[_t+_d,_nx]]; _t+=_d+0.05; _x=_nx; _d=max(0.28,_d*0.78)
KEYS.append([40,_x])
def pist(x):
    if x<=KEYS[0][0]: return KEYS[0][1]
    for i in range(len(KEYS)-1):
        t0,a=KEYS[i]; t1,b=KEYS[i+1]
        if x<=t1: return a+(b-a)*s5((x-t0)/(t1-t0))
    return KEYS[-1][1]
tt=np.arange(0,DUR+0.05,1/120); pp=np.array([pist(x) for x in tt]); vs=np.gradient(pp,tt); vv=np.abs(vs)
env=np.interp(t,tt,vv); env=np.clip(env/1.2,0,1)
ev=[]; d=1
for x,v in zip(tt,vs):
    if abs(v)>0.06 and np.sign(v)!=d: d=np.sign(v); ev.append(x)
gain=np.ones(N)*0.7
for a_,b_,g_ in [(0.1,2.92,1.3),(2.92,10.2,0.0),(21.05,23.55,0.0),(23.55,31.2,0.3),(31.2,35.0,0.9),(35.0,99,0)]: gain=np.where((t>=a_)&(t<b_),g_,gain)
wind=nz(N,250,2600)*0.8+nz(N,2600,6000)*0.25
sfx+=wind*uniform_filter1d(env*gain,int(0.03*SR))*0.9
# split-screen loop strokes
lp=np.where((t>=21.05)&(t<23.55),1,0)*np.abs(np.sin(np.pi*np.clip(((t-21.05)%1.25)/1.0,0,1)))
sfx+=wind*uniform_filter1d(lp,int(0.03*SR))*0.8
for k in range(2): click(21.05+k*1.25+0.04,0.7,1500,0.012); thud(21.05+k*1.25+0.04,0.25,180,0.04)
# fire crackle ramps up
fr=nz(N,900,4000)*(0.6+0.4*np.sin(2*np.pi*31*t)); fg=np.where((t>=31.2)&(t<35),1,0)*np.clip((t-31.2)/3.5,0.2,1)
sfx+=fr*uniform_filter1d(fg,int(0.05*SR))*0.3
for e in ev:
    if e<35: click(e+0.04,0.7,1500,0.012); thud(e+0.04,0.22,180,0.04)
whoosh(5.0,0.8,0.5,200,2500); thud(5.6,0.5,90,0.12)
whoosh(30.7,0.6,0.4,200,2500); thud(31.25,0.6,90,0.12)
for a_ in [5.9,6.45,7.05]: ding(a_,0.18,880)
for a_,g_ in [(7.85,0.5),(8.65,0.5),(9.3,0.85)]: click(a_,g_,800,0.025); thud(a_,g_*0.6,120,0.08); pop(a_,0.2)
pop(9.95,0.25)
click(17.55,1.0,700,0.03); thud(17.55,0.8,100,0.12)
hiss(24.2,3.5,0.5); ding(28.2,0.3,1318.5)
whoosh(27.05,0.7,0.35,1500,8000)
for k in range(40): pop(27.8+k*0.009,0.06)
thud(34.7,1.0,55,0.5); rumble(34.6,1.2,0.6); whoosh(34.55,0.6,0.6,100,3000)
for a_ in [35.05,35.8,36.55]: click(a_,0.8,600,0.03); thud(a_,0.6,110,0.07)
for c in [2.92,4.85,21.05,23.55,31.2,35.0]: whoosh(c,0.3,0.2)
sfx/=np.max(np.abs(sfx))+1e-9
# ---- music: pentatonic plucks, 84 BPM
BPM=100; beat=60/BPM; M0=0.0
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
subprocess.run(['ffmpeg','-y','-v','error','-i','v2/audio/voice.wav','-ar',str(SR),'-ac','1','/tmp/ep02v.wav'],check=True)
w=wave.open('/tmp/ep02v.wav'); v=np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768.0; w.close()
voice=np.zeros(N); voice[:min(N,len(v))]=v[:N]
win=int(0.05*SR); rms=np.sqrt(np.convolve(voice**2,np.ones(win)/win,'same'))
act=np.clip(rms/0.03,0,1); k=int(0.25*SR); act=np.convolve(act,np.ones(k)/k,'same'); duck=1-0.5*np.clip(act,0,1)
mix=voice*1.0+mus*0.16*duck+sfx*0.34
import pyloudnorm as pyln
from scipy.ndimage import minimum_filter1d, uniform_filter1d
meter=pyln.Meter(SR); L0=meter.integrated_loudness(mix); out=mix*10**((-14-L0)/20)
def limit(x,ceil=0.93):
    gr=np.minimum(1,ceil/(np.abs(x)+1e-9)); gr=minimum_filter1d(gr,int(0.006*SR)); gr=uniform_filter1d(gr,int(0.004*SR)); gr=minimum_filter1d(gr,int(0.004*SR)); return x*gr
for it in range(4):
    out=limit(out); out=out*10**((-14-meter.integrated_loudness(out))/20)
out=limit(out)
print('final',round(meter.integrated_loudness(out),2),'peak',round(np.max(np.abs(out)),3))
d=(np.clip(out,-1,1)*32767).astype(np.int16); o=wave.open('v3/audio/mix.wav','wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes(d.tobytes()); o.close()
