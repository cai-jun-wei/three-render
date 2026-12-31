import json, re
V=json.load(open('05_audio/voice.json')); disp=V['disp']; W=V['words']
PHR=("水往低处流。|可这个轮子，|没有电，|也没有人推，|却把水|送上了高处。|"
"一个人踩一整天水车，|大约只能浇5亩田；|它昼夜不停，|能管100亩。|"
"它叫筒车。|一千多年前，|中国的河边|就转着它。|"
"拆开看，|它只有几样东西：|一个大木轮，|一圈竹筒，|一条接水的木槽。|"
"先在河里|筑一道低坝，|把水逼到轮子底下。|水流越急，|冲在叶板上，|轮子转得越有力。|"
"秘密在竹筒的角度。|它斜着绑在轮边：|在水里是勺子，|往上走是杯子，|转到最高处，|自己翻过来，|把水倒进槽里。|"
"不用水了，|插一根木栓卡住，|它就停下。|"
"水推着轮，|轮送着水。|下一集：|古人怎么用|一个木箱子，|把炉火吹到能熔铁？|关注我，|带你看更多|古人的巧思。")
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

dur=round(W[-1]['end']+0.9,3)
json.dump(dict(duration=dur,phrases=phrases),open('04_animation/src/timeline.json','w'),ensure_ascii=False,indent=0)
print(dur,len(phrases))
