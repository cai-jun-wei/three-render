import json, re
V=json.load(open('audio/voice.json')); disp=V['disp']; W=V['words']
PHR='没有电，|古人只靠两根木头，|就把甘蔗榨干了，|怎么做到的？|道理跟压面条一样：|两根棍一夹，|东西就变扁。|牛绕着圈走，|拉着长杆，|木辊就转起来。|顶上的木齿|像两把梳子插在一起，|一根转，|另一根就反着转。|两根辊都往里卷，|甘蔗一碰，|就被卷了进去。|缝比甘蔗细，|一压就扁，|汁就被挤了出来。|汁顺着槽，|流进桶里。|可渣里|还藏着不少汁。|那就折起来再压，|就像拧毛巾|要多拧几下。|一遍又一遍，|直到渣干得|一滴不剩。|关注我，|带你看更多|古人的巧思。'
assert PHR.replace('|','')==disp
# char -> word index
cw=[-1]*len(disp)
for i,w in enumerate(W):
    for k in range(w['d0'],w['d1']): cw[k]=i
def ctime(k):  # start time of display char k (interpolated within word unless atomic latin/number)
    w=W[cw[k]]; n=w['d1']-w['d0']; tok=disp[w['d0']:w['d1']]
    if re.search(r'[0-9A-Za-z]',tok): return w['start']
    return w['start']+(w['end']-w['start'])*(k-w['d0'])/n
PUN='，。；：、——？！'
phrases=[]; pos=0
for p in PHR.split('|'):
    groups=[]  # (text, start)
    for k in range(pos,pos+len(p)):
        ch=disp[k]
        if ch in PUN: continue
        key=cw[k]
        if groups and groups[-1]['wi']==key: groups[-1]['text']+=ch
        else: groups.append(dict(wi=key,text=ch,start=round(ctime(k),3)))
    last=max(k for k in range(pos,pos+len(p)) if disp[k] not in PUN)
    w=W[cw[last]]
    # end = end of last char
    n=w['d1']-w['d0']; tok=disp[w['d0']:w['d1']]
    end = w['end'] if re.search(r'[0-9A-Za-z]',tok) else w['start']+(w['end']-w['start'])*(last-w['d0']+1)/n
    phrases.append(dict(txt=''.join(g['text'] for g in groups),g=[dict(text=g['text'],start=g['start']) for g in groups],start=groups[0]['start'],end=round(end,3)))
    pos+=len(p)

dur=42.6
json.dump(dict(duration=dur,phrases=phrases),open('src/timeline.json','w'),ensure_ascii=False,indent=0)
print(dur,len(phrases))
