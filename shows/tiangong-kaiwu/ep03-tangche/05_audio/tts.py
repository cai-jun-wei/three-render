import asyncio, json, subprocess, numpy as np, wave, edge_tts
V='zh-CN-XiaoxiaoNeural'
LINES=[
 (0,'+12%','没有电，古人只靠两根木头，就把甘蔗榨干了，怎么做到的？'),
 (0,'+12%','道理跟压面条一样：两根棍一夹，东西就变扁。'),
 (0,'+12%','牛绕着圈走，拉着长杆，木辊就转起来。'),
 (0,'+12%','顶上的木齿像两把梳子插在一起，一根转，另一根就反着转。'),
 (0,'+12%','两根辊都往里卷，甘蔗一碰，就被卷了进去。'),
 (0,'+12%','缝比甘蔗细，一压就扁，汁就被挤了出来。'),
 (0,'+12%','汁顺着槽，流进桶里。'),
 (0,'+12%','可渣里还藏着不少汁。'),
 (0,'+12%','那就折起来再压，就像拧毛巾要多拧几下。'),
 (0,'+12%','一遍又一遍，直到渣干得一滴不剩。'),
 (0,'+8%','关注我，带你看更多古人的巧思。'),
]
SR=24000
GAP=[0,0.55,0.5,0.45,0.45,0.4,0.45,0.5,0.4,0.45,2.6]
async def one(i,rate,text):
    c=edge_tts.Communicate(text,V,rate=rate,boundary='WordBoundary'); words=[]
    with open(f'/tmp/tcl{i}.mp3','wb') as f:
        async for ch in c.stream():
            if ch['type']=='audio': f.write(ch['data'])
            elif ch['type']=='WordBoundary': words.append(dict(word=ch['text'],start=ch['offset']/1e7,end=(ch['offset']+ch['duration'])/1e7))
    subprocess.run(['ffmpeg','-y','-v','error','-i',f'/tmp/tcl{i}.mp3','-ar',str(SR),'-ac','1',f'/tmp/tcl{i}.wav'],check=True)
    w=wave.open(f'/tmp/tcl{i}.wav'); a=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32); w.close()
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
