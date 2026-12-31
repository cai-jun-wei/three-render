"""v1 -> v2 retime map. v2 voice dropped the book lines; animation was keyed to v1 timing.
warp.json = [(v2_time, v1_time), ...]; the page renders apply(warp(t)) and captions(t)."""
import json
O=json.load(open('05_audio/v1/timeline_v1.json'))['phrases']; N=json.load(open('04_animation/src/timeline.json'))
anc=[(0,0),(6.0,6.0),(6.614,7.534),(8.477,9.25),(10.284,10.659),(11.352,11.727),(12.864,13.239)]
od={p['txt']:p['start'] for p in O}; seen=False
for p in N['phrases']:
    if p['txt']=='拆开看': seen=True
    if seen and p['txt'] in od: anc.append((p['start'],od[p['txt']]))
anc.append((N['duration'],55.514)); anc=sorted(set(anc))
json.dump(anc,open('04_animation/src/warp.json','w')); print(len(anc))
