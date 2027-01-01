import asyncio, json, subprocess, numpy as np, wave, edge_tts
V='zh-CN-XiaoxiaoNeural'
LINES=[ # slot, rate, text
 (0.15,'+18%','没有电，也没有芯片，一台木头织机，凭什么记住上千行花纹？'),
 (4.2,'+18%','竖着的叫经线，横着穿过去的叫纬线。'),
 (6.7,'+18%','想织出花，每穿一次，都得先抬起某几根经线。'),
 (9.2,'+18%','哪几根抬，每行都不一样，上千行，谁记得住？'),
 (12.2,'+18%','古人把花纹编成一束线，挂在织机上，叫花本。'),
 (14.7,'+18%','花本里的一根横线，就是一行花纹。'),
 (17.2,'+18%','它勾住的，正好是这一行要抬的经线。'),
 (19.7,'+12%','楼上拉起一根，对应的经线一起升起，'),
 (21.7,'+12%','楼下把梭子穿过去，'),
 (23.7,'+12%','松手，坠子把经线拉回原位。'),
 (26.2,'+12%','一行，就织好了。'),
 (28.2,'+18%','再拉一根，再穿一梭，花纹一行一行长出来。'),
 (35.2,'+18%','这束线，其实就是一份程序。'),
 (38.0,'+18%','后来它变成了打孔卡，早期的计算机，读的也是打孔卡。'),
 (41.3,'+18%','关注我，带你看更多古人的巧思。'),
]
SR=24000
GAP=[0,0.45,0.3,0.3,0.45,0.3,0.3,0.45,0.25,0.3,0.35,0.5,2.3,0.35,0.6]
async def one(i,rate,text):
    c=edge_tts.Communicate(text,V,rate=rate,boundary='WordBoundary'); words=[]
    with open(f'/tmp/e3l{i}.mp3','wb') as f:
        async for ch in c.stream():
            if ch['type']=='audio': f.write(ch['data'])
            elif ch['type']=='WordBoundary': words.append(dict(word=ch['text'],start=ch['offset']/1e7,end=(ch['offset']+ch['duration'])/1e7))
    subprocess.run(['ffmpeg','-y','-v','error','-i',f'/tmp/e3l{i}.mp3','-ar',str(SR),'-ac','1',f'/tmp/e3l{i}.wav'],check=True)
    w=wave.open(f'/tmp/e3l{i}.wav'); a=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32); w.close()
    return a,words
async def main():
    disp=''; res=[]; segs=[]; prev=0; lines=[]
    for i,(slot,rate,text) in enumerate(LINES):
        a,words=await one(i,rate,text)
        lead=max(0,words[0]['start']-0.03); a=a[int(lead*SR):]
        off=0.15 if i==0 else prev+GAP[i]
        pos=0
        for w in words:
            j=text.find(w['word'],pos); assert j>=0,(w,text); pos=j+len(w['word'])
            res.append(dict(d0=len(disp)+j,d1=len(disp)+pos,start=round(off+w['start']-lead,3),end=round(off+w['end']-lead,3),word=w['word']))
        end=off+(words[-1]['end']-lead); nxt=LINES[i+1][0] if i+1<len(LINES) else 45
        print(i,round(off,2),round(end,2),'next',nxt,'OVER' if end>nxt else '')
        lines.append([round(off,3),round(end,3)])
        segs.append((off,a)); prev=end; disp+=text
    N=int((prev+2.6)*SR); out=np.zeros(N,np.float32)
    for off,a in segs: i=int(off*SR); out[i:i+len(a)]+=a[:N-i]
    out=np.clip(out,-32768,32767).astype(np.int16)
    o=wave.open('audio/voice.wav','wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes(out.tobytes()); o.close()
    json.dump(dict(disp=disp,words=res,lines=lines),open('audio/voice.json','w'),ensure_ascii=False,indent=0)
asyncio.run(main())
