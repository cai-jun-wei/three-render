// ---------------- headlines (times keyed to voice phrases) ----------------
const PS = (s) => { const p = TL.phrases.find(q => q.txt.includes(s)); if (!p) throw new Error('phrase ' + s); return p.start; };
const HL = [
  [PS('拉'), 3.0, '<div class="sm">推，出风</div><div class="mid">拉，<span class="r">也</span>出风</div>', 220],
  [PS('那它到底'), 5.95, '<div class="mid o">它什么时候吸气？</div>', 230],
  [PS('把风箱隔成'), 9.95, '<div class="sm">一块木板</div><div class="mid">隔出两个房间</div>', 220],
  [PS('这三扇'), 12.95, '<div class="sm">机关在</div><div class="mid o">三扇小木门</div>', 220],
  [PS('左边把空气'), 18.95, '<div class="mid"><span class="o">左吹</span> · <span class="b">右吸</span></div>', 240],
  [PS('右边吹'), 24.95, '<div class="mid"><span class="b">左吸</span> · <span class="o">右吹</span></div>', 240],
  [PS('活塞来回走'), PS('风只往'), '<div class="mid">活塞来回走</div>', 240],
  [PS('风只往'), 28.95, '<div class="sm">活塞来回走</div><div class="mid o">风只往一边走！</div>', 220],
  [PS('漏风怎么办'), 33.3, '<div class="mid r">漏风怎么办？</div>', 240],
  [PS('鸡毛'), PS('沿着边'), '<div class="big o">鸡毛！</div>', 220],
  [PS('沿着边'), 37.95, '<div class="big o">鸡毛</div><div class="sm">挡风 · 推得动</div>', 200],
  [PS('你有没有'), 42.95, '<div class="sm">小时候</div><div class="mid">你拉过风箱吗？</div>', 220],
  [43.15, 99, '<div class="sm">下集</div><div class="mid o">木织机怎么记住花纹？</div>', 220],
];
