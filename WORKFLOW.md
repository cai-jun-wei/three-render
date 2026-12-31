# 制作流程

以 `examples/tongche/`（筒车，55 秒）为例。

## 1. 选题与分镜
- 选一个能"动起来"的东西：机械、结构、原理（斜面、筒车、风箱、榫卯……）。
- 先写钩子：一句反常识的话 + 一个最好看的镜头。
- 列分镜表：时间段 / 画面 / 配音，每段 4–10 秒，一共 7–9 段。
- 给用户确认节奏和口吻后再开做。

## 2. 脚本与配音
`audio/script.py`：

```python
SCENES = ["水往低处流。可这个轮子，……", ...]   # 每段一句或几句
SUBS = [("5亩","五亩"), ("100亩","一百亩")]     # 数字的中文读法
```

```bash
python3 pipeline/tts.py zh-CN-XiaoxiaoNeural +10% audio/voice
```
输出 `voice.mp3` 和 `voice.json`（每个词的起止时间，已对齐回显示文本）。

## 3. 字幕时间轴
在 `timeline.py` 的 `PHR` 里用 `|` 把全文切成字幕短语（每条 2–10 个字），运行后得到 `src/timeline.json`：总时长、每条短语的起止时间和逐词时间。脚本会 `assert` 切分后的文字与配音全文完全一致。

## 4. Three.js 场景
`src/` 下的 JS 拼成 `main.js`：

```bash
cat head.js body1.js overlay.js body2.js hlcap.js body3.js > main.js
```

- `head.js`：渲染器、相机、灯光、缓动函数（`s5`、`easeOutBack`、`win`）、黏土材质与 X 光 shader。
- `body1.js`：模型和动画状态。所有运动都写成 **时间 t 的纯函数**（角度可用预积分表），这样任意帧可以独立渲染、并行渲染。
- `overlay.js`：SVG 箭头、标签、折线（把 3D 坐标投影到屏幕）。
- `body2.js`：顶部大标题 `HL = [[开始, 结束, html, top], ...]`。
- `hlcap.js`：标题弹出和逐词高亮字幕。
- `body3.js`：`CUTS` 剪辑点、每个镜头的相机与动画、`window.seekTo(t)`。

改了配音（时长变了）但不想重排所有动画时，用 `warp.json`：新旧短语起始时间的对应表，`apply()` 里先把新时间映射回旧时间，字幕用新时间。

## 5. 抽帧检查
```bash
PROJ=$PWD python3 pipeline/render.py still 1.0,8.0,20.5,35.8,47
python3 pipeline/sheet.py qa/sheet.jpg qa/s_1.0.jpg qa/s_8.0.jpg ...
```
看联系表：文字是否压住主体、镜头是否被地形挡住、关键动作是否在画面里。改完再抽，直到每个镜头都过关。

## 6. 逐帧渲染
```bash
mkdir -p /tmp/frames
PROJ=$PWD FRAMES=/tmp/frames python3 pipeline/render.py frames 30 0 832 99999 &
PROJ=$PWD FRAMES=/tmp/frames python3 pipeline/render.py frames 30 832 1664 99999 &
```
无 GPU 时用 SwiftShader，约 0.8 秒/帧/进程；按 CPU 核数分段并行。帧数 = 时长 × 30。

## 7. 音效、配乐、混音
`sfx.py`：whoosh（切镜）、pop（标题）、ding（揭示）、thud/click（碰撞、木栓、齿）、环境噪声（流水）、五声音阶拨弦配乐；人声出现时配乐压低；`pyloudnorm` 归一到 -14 LUFS 并限幅。输出 `audio/mix.wav`。

## 8. 合成
```bash
ffmpeg -framerate 30 -i /tmp/frames/%05d.jpg -i audio/mix.wav \
  -c:v libx264 -preset medium -crf 19 -pix_fmt yuv420p \
  -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart /tmp/out.mp4
```
（网络盘上写 `+faststart` 可能报 I/O 错误，先写到 `/tmp` 再拷贝。）

## 9. 交付
- 抽 5–8 帧再看一遍成片。
- 说明没做的事：没试听音频、没在手机上看过。
