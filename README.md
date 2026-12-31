# three-render

用 Three.js 代码渲染竖屏科普短视频的方法和工具。不用录屏、不用 AI 生图，全部画面由代码逐帧渲染，配音用 edge-tts，音效和配乐用 numpy 合成。

- 制作偏好（做视频前先看）：[PREFERENCES.md](PREFERENCES.md)
- 制作流程（一步步怎么做）：[WORKFLOW.md](WORKFLOW.md)
- 通用脚本：`pipeline/`
- 完整示例（筒车，55 秒）：`examples/tongche/`

## 流水线一图看懂

```
脚本 script.py
  └─ tts.py        edge-tts 配音 + 逐字时间戳 → voice.mp3 / voice.json
  └─ timeline.py   按短语切字幕 → src/timeline.json
Three.js 场景 src/*.js（seekTo(t) 可跳到任意时刻）
  └─ render.py     Playwright 无头 Chromium 逐帧截图 → frames/00000.jpg …
  └─ sfx.py        合成音效 + 配乐 + 环境声，侧链压低，响度 -14 LUFS → mix.wav
ffmpeg 合成 → 1080×1920 / 30fps / H.264 + AAC
```

## 环境

```bash
pip install edge-tts playwright pyloudnorm scipy numpy pillow
python -m playwright install chromium
python -m playwright install-deps chromium   # Linux 缺 libatk 等库时
npm i three                                  # 放到项目根 node_modules/
```

字体放在 `src/fonts/`（仓库未附带，体积太大）：
- `NotoSansSC-Black.otf`、`NotoSansSC-Bold.otf`：字幕和大标题
- `serif.otf`（Noto Serif SC Bold）：需要书法/古风文字时用

在中国大陆网络下调用 edge-tts，如果有代理变量导致失败，用
`env -u http_proxy -u https_proxy -u HTTP_PROXY -u HTTPS_PROXY -u all_proxy -u ALL_PROXY python3 ...`。
