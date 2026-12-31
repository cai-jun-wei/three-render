import asyncio, json, sys, re, os, edge_tts
sys.path.insert(0,os.environ.get('SCRIPT_DIR','audio')); from script import SCENES, SUBS
voice, rate, out = sys.argv[1], sys.argv[2], sys.argv[3]
disp=''.join(SCENES)
# build spoken text with char map spoken->display span
pat=re.compile('|'.join(re.escape(a) for a,_ in SUBS)); sub=dict(SUBS)
spoken=''; smap=[]  # per spoken char: (d0,d1,atomic)
i=0
for m in pat.finditer(disp):
    for k in range(i,m.start()): spoken+=disp[k]; smap.append((k,k+1,False))
    for ch in sub[m.group()]: spoken+=ch; smap.append((m.start(),m.end(),True))
    i=m.end()
for k in range(i,len(disp)): spoken+=disp[k]; smap.append((k,k+1,False))
async def main():
    c = edge_tts.Communicate(spoken, voice, rate=rate, boundary="WordBoundary")
    words=[]
    with open(out+'.mp3','wb') as f:
        async for ch in c.stream():
            if ch['type']=='audio': f.write(ch['data'])
            elif ch['type']=='WordBoundary':
                words.append(dict(word=ch['text'],start=ch['offset']/1e7,end=(ch['offset']+ch['duration'])/1e7))
    # align
    pos=0; res=[]
    for w in words:
        j=spoken.find(w['word'],pos); assert j>=0,(w,pos,spoken[pos:pos+20]); pos=j+len(w['word'])
        d0=min(smap[k][0] for k in range(j,pos)); d1=max(smap[k][1] for k in range(j,pos))
        if res and d0<res[-1]['d1']:  # same atomic token -> merge
            res[-1]['d1']=max(res[-1]['d1'],d1); res[-1]['end']=w['end']; continue
        res.append(dict(d0=d0,d1=d1,start=w['start'],end=w['end'],sp=w['word']))
    for r in res: r['word']=disp[r['d0']:r['d1']]
    json.dump(dict(disp=disp,spoken=spoken,words=res), open(out+'.json','w'), ensure_ascii=False, indent=0)
    print(spoken); print(len(res), res[-1])
asyncio.run(main())
