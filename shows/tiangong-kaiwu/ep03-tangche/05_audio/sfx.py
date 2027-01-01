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


ev=json.load(open('src/audio_events.json'))
def crunch(a,d,g):
    n=int(d*SR); x=np.linspace(0,1,n); s=nz(n,300,4000)*(0.5+0.5*(rng.random(n)>0.985)*3); put(sfx,a,s*np.sin(np.pi*x)**0.3,g)
    for k in range(int(d*14)): click(a+k/14+rng.random()*0.03,0.25*g/0.5,900+rng.random()*800,0.012)
def trickle(a,d,g):
    n=int(d*SR); x=np.linspace(0,1,n); s=nz(n,1500,6000)*(0.6+0.4*np.sin(2*np.pi*9*x*d)); put(sfx,a,s*np.sin(np.pi*x)**0.4,g)
# continuous roller creak (wood) while turning
creakbed=nz(N,150,900)*(0.6+0.4*np.sin(2*np.pi*1.7*t))
on=np.where(((t>=0)&(t<4.9))|((t>=10.0)&(t<38.5)),1.0,0.0); sfx+=creakbed*uniform_filter1d(on,int(0.2*SR))*0.18
for p in ev:
    a0=max(0,p['a']); d=p['b']-p['a']; crunch(a0,d,0.45 if d>1 else 0.35); trickle(a0+0.3,d+0.8,0.3)
    thud(a0,0.35,110,0.08)
whoosh(4.6,0.9,0.4,200,3000)
for a_ in [5.1,9.1,12.8,17.8,21.5,25.2,27.5,29.7,33.4]: pop(a_,0.35)
for k in range(10): click(13.2+k*0.42,0.35,1300,0.02)   # gear ticks
whoosh(19.7,0.35,0.6,800,7000); thud(19.75,0.6,90,0.1)
for k in range(8): click(25.3+k*0.2+rng.random()*0.05,0.15,3200,0.006)  # drips into bucket
for k in range(5): ding(27.6+k*0.0,0.0,1000)
ding(27.5,0.3,740); ding(27.75,0.3,740)
whoosh(29.9,0.8,0.35,300,3000); click(30.6,0.6,500,0.03)
ding(36.5,0.45,1046.5); ding(36.65,0.4,1318.5); ding(36.8,0.4,1568); thud(36.5,0.6,60,0.4)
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
mus=mus/(np.max(np.abs(mus))+1e-9)*(sst(0.1,0.6,t))*(1+0.6*sst(33.0,36.0,t)*(1-sst(37.8,38.6,t)))*(1-sst(DUR-1.2,DUR-0.1,t))
subprocess.run(['ffmpeg','-y','-v','error','-i','audio/voice.wav','-ar',str(SR),'-ac','1','/tmp/tcv.wav'],check=True)
w=wave.open('/tmp/tcv.wav'); v=np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768.0; w.close()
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
d=(np.clip(out,-1,1)*32767).astype(np.int16); o=wave.open('audio/mix.wav','wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes(d.tobytes()); o.close()
