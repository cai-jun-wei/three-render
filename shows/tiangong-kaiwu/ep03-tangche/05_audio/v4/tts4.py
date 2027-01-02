import asyncio, json, subprocess, numpy as np, wave, edge_tts
V='zh-CN-XiaoxiaoNeural'
L=[('+12%','没有电，|古人只靠两根木头，|就把甘蔗榨干了，|怎么做到的？',0.15),
 ('+14%','如果你想要|一大桶甘蔗汁，|光靠嘴啃，|一天也啃不出一碗。',0.5),
 ('+14%','拿石头砸？|汁全溅到了地上。',0.5),
 ('+14%','于是你砍来两根粗木头，|并排竖起来，|中间只留一条|比甘蔗还细的缝。',0.7),
 ('+14%','顶上刻出木齿，|让它们咬在一起，|再插上长杆，|套上牛。',0.6),
 ('+14%','牛一走，|两根木头|就反着转起来。',0.5),
 ('+14%','你把甘蔗往缝里一塞，|它自己就被卷了进去，|一压就扁。',0.6),
 ('+14%','汁顺着木头流进石槽，|再流进|埋在地下的缸里。',0.5),
 ('+14%','可渣里还有汁，|所以你把渣折起来，|再塞一次，|再塞一次。',0.8),
 ('+14%','直到渣干得|能当柴烧。',0.5),
 ('+12%','恭喜你，|造出了一台糖车。',0.6),
 ('+10%','关注我，|带你看更多|古人的巧思。',0.9)]
SR=24000; PUN='，。？！：'
async def one(i,rate,text):
    c=edge_tts.Communicate(text,V,rate=rate,boundary='WordBoundary'); words=[]
    with open(f'/tmp/v4l{i}.mp3','wb') as f:
        async for ch in c.stream():
            if ch['type']=='audio': f.write(ch['data'])
            elif ch['type']=='WordBoundary': words.append(dict(word=ch['text'],start=ch['offset']/1e7,end=(ch['offset']+ch['duration'])/1e7))
    subprocess.run(['ffmpeg','-y','-v','error','-i',f'/tmp/v4l{i}.mp3','-ar',str(SR),'-ac','1',f'/tmp/v4l{i}.wav'],check=True)
    w=wave.open(f'/tmp/v4l{i}.wav'); a=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32); w.close(); return a,words
async def main():
    prev=0; segs=[]; lines=[]; subs=[]
    for i,(rate,txt,gap) in enumerate(L):
        text=txt.replace('|',''); a,words=await one(i,rate,text)
        lead=max(0,words[0]['start']-0.03); a=a[int(lead*SR):]; off=gap if i==0 else prev+gap
        # char times
        ct=[None]*len(text); pos=0
        for w in words:
            j=text.find(w['word'],pos); assert j>=0,(w,text); n=len(w['word'])
            for k in range(n): ct[j+k]=(off+w['start']-lead+(w['end']-w['start'])*k/n, off+w['start']-lead+(w['end']-w['start'])*(k+1)/n)
            pos=j+n
        p0=0
        for ph in txt.split('|'):
            idx=[k for k in range(p0,p0+len(ph)) if ct[k]]; subs.append(dict(t=ph.rstrip(PUN),s=round(ct[idx[0]][0],3),e=round(ct[idx[-1]][1],3),line=i)); p0+=len(ph)
        end=off+words[-1]['end']-lead; lines.append([round(off,3),round(end,3)]); segs.append((off,a)); prev=end
        print(i,round(off,2),round(end,2))
    dur=round(prev+1.6,2); N=int(dur*SR); out=np.zeros(N,np.float32)
    for off,a in segs: k=int(off*SR); out[k:k+len(a)]+=a[:N-k]
    o=wave.open('audio/voice.wav','wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes(np.clip(out,-32768,32767).astype(np.int16).tobytes()); o.close()
    json.dump(dict(duration=dur,lines=lines,subs=subs),open('src/timeline.json','w'),ensure_ascii=False,indent=0); print('dur',dur)
asyncio.run(main())
