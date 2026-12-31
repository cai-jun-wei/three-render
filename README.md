# three-render

用 Three.js 代码渲染竖屏科普短视频。全部画面由代码逐帧渲染，配音 edge-tts，音效配乐 numpy 合成，按影视流程分阶段管理。

- 规范：[docs/PIPELINE_STANDARD.md](docs/PIPELINE_STANDARD.md)（目录、命名、版本、过关标准）
- 步骤：[docs/WORKFLOW.md](docs/WORKFLOW.md)
- 偏好：[docs/PREFERENCES.md](docs/PREFERENCES.md)

## 目录

```
docs/        规范、步骤、偏好
pipeline/    通用工具：tts.py render.py sheet.py（timeline.py sfx.py 为模板）
library/     资料库：tiangong-kaiwu/《天工开物》公版全文
shows/       剧集
  tiangong-kaiwu/
    SHOW_BIBLE.md
    ep01-tongche/   01_script → 02_storyboard → 03_assets → 04_animation → 05_audio → 06_render → 07_qa → 08_delivery
```

## 快速开始

```bash
pip install edge-tts playwright pyloudnorm scipy numpy pillow
python -m playwright install chromium && python -m playwright install-deps chromium
cd shows/tiangong-kaiwu/ep01-tongche
npm i three@0.170.0                      # NODE_ROOT 默认是本集目录
# 按 03_assets/ASSETS.md 放好字体
make voice timeline build                # 配音、字幕时间轴、拼 main.js
make stills T=1,8,20,36,47               # 抽帧检查 → 07_qa/
make frames mix master                   # 渲染、混音、出母版
```

大陆网络下 edge-tts 失败时，Makefile 已经去掉代理变量再调用。
