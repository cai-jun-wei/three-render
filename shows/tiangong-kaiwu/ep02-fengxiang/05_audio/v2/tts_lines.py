# per-line TTS placed at shot slots; writes audio/voice.mp3/.wav + voice.json (disp, words)
import asyncio, json, subprocess, numpy as np, wave, edge_tts
V='zh-CN-XiaoxiaoNeural'
LINES=[ # (slot_start, rate, text)
 (0.15,'+18%','推，出风。拉，也出风。'),
 (3.05,'+12%','那它到底什么时候吸气？'),
 (6.1,'+10%','一块木板，把风箱隔成了两个房间。'),
 (10.1,'+10%','机关就藏在这三扇小木门里。'),
 (13.15,'+2%','往前推，左边把空气挤出去。看右边，已经在吸气了！'),
 (19.15,'+2%','往回拉，气压把这扇小门一推。现在，右边吹，左边吸。'),
 (25.15,'+12%','活塞来回走，风只往一边走！'),
 (29.1,'+10%','可木板和箱壁之间有条缝，漏风怎么办？'),
 (33.35,'+10%','鸡毛！'),
 (34.2,'+10%','沿着边扎一圈，既能挡风，又推得动。'),
 (38.4,'+0%','小时候，你有没有帮家里拉过风箱？'),
]
SR=24000
GAP=[0,0.35,0.3,0.15,0.2,0.25,0.25,0.3,0.4,0.12,0.45]
async def one(i,rate,text):
    c=edge_tts.Communicate(text,V,rate=rate,boundary='WordBoundary'); words=[]
    with open(f'/tmp/l{i}.mp3','wb') as f:
        async for ch in c.stream():
            if ch['type']=='audio': f.write(ch['data'])
            elif ch['type']=='WordBoundary': words.append(dict(word=ch['text'],start=ch['offset']/1e7,end=(ch['offset']+ch['duration'])/1e7))
    subprocess.run(['ffmpeg','-y','-v','error','-i',f'/tmp/l{i}.mp3','-ar',str(SR),'-ac','1',f'/tmp/l{i}.wav'],check=True)
    w=wave.open(f'/tmp/l{i}.wav'); a=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32); w.close()
    return a,words
async def main():
    disp=''; res=[]; segs=[]; prev=0
    for i,(slot,rate,text) in enumerate(LINES):
        a,words=await one(i,rate,text)
        # trim leading silence to first word
        lead=words[0]['start']-0.03 if words else 0
        a=a[int(max(0,lead)*SR):]
        off=slot if i==0 else prev+GAP[i]
        pos=0
        for w in words:
            j=text.find(w['word'],pos); assert j>=0,(w,text); pos=j+len(w['word'])
            res.append(dict(d0=len(disp)+j,d1=len(disp)+pos,start=round(off+w['start']-lead,3),end=round(off+w['end']-lead,3),word=w['word']))
        segs.append((off,a)); prev=off+(words[-1]['end']-lead); disp+=text
        print(i,round(off,2),round(prev,2),'slot',slot)
    N=int((prev+3)*SR); out=np.zeros(N,np.float32)
    for off,a in segs: i=int(off*SR); out[i:i+len(a)]+=a[:N-i]
    out=np.clip(out,-32768,32767).astype(np.int16)
    o=wave.open('v2/audio/voice.wav','wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes(out.tobytes()); o.close()
    subprocess.run(['ffmpeg','-y','-v','error','-i','v2/audio/voice.wav','-b:a','128k','v2/audio/voice.mp3'],check=True)
    json.dump(dict(disp=disp,words=res),open('v2/audio/voice.json','w'),ensure_ascii=False,indent=0)
asyncio.run(main())
