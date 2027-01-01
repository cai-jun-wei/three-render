# 制作流程

以 `shows/tiangong-kaiwu/ep01-tongche/` 为例。每一步对应该集目录下的一个阶段文件夹，也都能用该集的 `Makefile` 一条命令跑完（见 [PIPELINE_STANDARD.md](PIPELINE_STANDARD.md)）。

## 1. 选题与分镜
- 选一个能"动起来"的东西：机械、结构、原理（斜面、筒车、风箱、榫卯……）。
- 先写钩子：一句反常识的话 + 一个最好看的镜头。
- 列分镜表：时间段 / 画面 / 配音，每段 4–10 秒，一共 7–9 段。
- 给用户确认节奏和口吻后再开做。

## 2. 脚本与配音
`01_script/script.py`：

```python
SCENES = ["水往低处流。可这个轮子，……", ...]   # 每段一句或几句
SUBS = [("5亩","五亩"), ("100亩","一百亩")]     # 数字的中文读法
```

```bash
make voice      # = SCRIPT_DIR=01_script python3 ../../../pipeline/tts.py zh-CN-XiaoxiaoNeural +10% 05_audio/voice
```
输出 `voice.mp3` 和 `voice.json`（每个词的起止时间，已对齐回显示文本）。

## 3. 字幕时间轴
在 `05_audio/timeline.py` 的 `PHR` 里用 `|` 把全文切成字幕短语（每条 2–10 个字），`make timeline` 后得到 `04_animation/src/timeline.json`：总时长、每条短语的起止时间和逐词时间。脚本会 `assert` 切分后的文字与配音全文完全一致。

## 4. Three.js 场景
`04_animation/src/` 下的 JS 拼成 `main.js`（`make build`，只改分件，不直接改 main.js）：

- `head.js`：渲染器、相机、灯光、缓动函数（`s5`、`easeOutBack`、`win`）、黏土材质与 X 光 shader。
- `body1.js`：模型和动画状态。所有运动都写成 **时间 t 的纯函数**（角度可用预积分表），这样任意帧可以独立渲染、并行渲染。
- `overlay.js`：SVG 箭头、标签、折线（把 3D 坐标投影到屏幕）。
- `body2.js`：顶部大标题 `HL = [[开始, 结束, html, top], ...]`。
- `hlcap.js`：标题弹出和逐词高亮字幕。
- `body3.js`：`CUTS` 剪辑点、每个镜头的相机与动画、`window.seekTo(t)`。

改了配音（时长变了）但不想重排所有动画时，用 `warp.json`（`05_audio/make_warp.py` 生成）：新旧短语起始时间的对应表，`apply()` 里先把新时间映射回旧时间，字幕用新时间。

## 5. 抽帧检查
```bash
make stills T=1.0,8.0,20.5,35.8,47
python3 ../../../pipeline/sheet.py 07_qa/sheet.jpg 07_qa/s_1.0.jpg 07_qa/s_8.0.jpg ...
```
看联系表：文字是否压住主体、镜头是否被地形挡住、关键动作是否在画面里。改完再抽，直到每个镜头都过关。

## 5.5 低分辨率预览（必须先做）
```bash
make preview    # RS=0.5 FPS=15 POST=0，输出 06_render/preview/preview_vN.mp4
```
- 预览带正式配音、字幕和混音，只是画面降级。
- 发给用户人工校验：看得懂吗？节奏爽吗？有没有错？
- 用户确认后再 `make frames` 精渲；没确认不精渲。改了镜头或节奏，重新出预览。

## 6. 逐帧渲染（预览确认后）
```bash
make frames     # 两个进程各渲一半
```
无 GPU 时用 SwiftShader，约 0.8 秒/帧/进程；按 CPU 核数分段并行。帧数 = 时长 × 30。

## 7. 音效、配乐、混音
`sfx.py`：whoosh（切镜）、pop（标题）、ding（揭示）、thud/click（碰撞、木栓、齿）、环境噪声（流水）、五声音阶拨弦配乐；人声出现时配乐压低；`pyloudnorm` 归一到 -14 LUFS 并限幅。`make mix`，输出 `05_audio/mix.wav`。

## 8. 合成
```bash
make master     # → 08_delivery/out/EP01_tongche_master.mp4
```
（网络盘上写 `+faststart` 可能报 I/O 错误，先写到 `/tmp` 再拷贝。）

## 9. 交付
- 抽 5–8 帧再看一遍成片。
- 说明没做的事：没试听音频、没在手机上看过。


## 每集必查：开头引流句（2027-01-02）
写任何脚本前先定第一句：讲明本集主题 + 抛出悬念 + 疑问句收尾，≤4 秒。分镜和预览交付前都要对照检查。

## 每集必查：生动、人人看得懂（2027-01-02）
分镜定稿前逐镜问：不看字幕、不懂行的人能看懂吗？有没有生活类比？看不见的变化（汁、力、方向）画出来了吗？一个画面是不是只讲一件事？不满足就改画面，不靠加字。
