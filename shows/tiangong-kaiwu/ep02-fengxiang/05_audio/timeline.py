import json, re
V=json.load(open('05_audio/voice.json')); disp=V['disp']; W=V['words']
PHR=("推，|出风。|拉，|也出风。|那它到底|什么时候吸气？|一块木板，|把风箱隔成了两个房间。|机关就藏在|这三扇小木门里。|"
"往前推，|左边把空气挤出去。|看右边，|已经在吸气了！|往回拉，|气压把这扇小门一推。|现在，|右边吹，|左边吸。|"
"活塞来回走，|风只往一边走！|可木板和箱壁之间|有条缝，|漏风怎么办？|鸡毛！|沿着边扎一圈，|既能挡风，|又推得动。|"
"小时候，|你有没有|帮家里拉过风箱？")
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

dur=45.0
json.dump(dict(duration=dur,phrases=phrases),open('04_animation/src/timeline.json','w'),ensure_ascii=False,indent=0)
print(dur,len(phrases))
