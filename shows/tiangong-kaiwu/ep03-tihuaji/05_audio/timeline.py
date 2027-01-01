import json, re
V=json.load(open('audio/voice.json')); disp=V['disp']; W=V['words']
PHR='没有电，|也没有芯片，|一台木头织机，|凭什么|记住上千行花纹？|竖着的叫经线，|横着穿过去的|叫纬线。|想织出花，|每穿一次，|都得先抬起|某几根经线。|哪几根抬，|每行都不一样，|上千行，|谁记得住？|古人把花纹|编成一束线，|挂在织机上，|叫花本。|花本里的|一根横线，|就是一行花纹。|它勾住的，|正好是|这一行要抬的经线。|楼上拉起一根，|对应的经线|一起升起，|楼下把梭子|穿过去，|松手，|坠子把经线|拉回原位。|一行，|就织好了。|再拉一根，|再穿一梭，|花纹一行一行|长出来。|这束线，|其实就是|一份程序。|后来它|变成了打孔卡，|早期的计算机，|读的也是|打孔卡。|关注我，|带你看更多|古人的巧思。'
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

dur=50.6
json.dump(dict(duration=dur,phrases=phrases),open('src/timeline.json','w'),ensure_ascii=False,indent=0)
print(dur,len(phrases))
