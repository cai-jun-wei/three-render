# 制作规范 · PIPELINE STANDARD

参照影视制作的标准流程：**资料 → 策划 → 前期 → 制作 → 后期 → 质检 → 交付**，每个阶段有固定目录、产出物和过关标准。

## 1. 仓库结构

```
three-render/
├── docs/                         规范与偏好（所有项目通用）
│   ├── PIPELINE_STANDARD.md      本文件：目录、命名、版本、过关标准
│   ├── WORKFLOW.md               操作步骤
│   └── PREFERENCES.md            制作偏好
├── pipeline/                     通用工具（与具体剧集无关）
│   ├── tts.py                    配音 + 逐字时间戳
│   ├── render.py                 无头浏览器抽帧 / 逐帧渲染
│   ├── sheet.py                  联系表拼图
│   ├── timeline.py / sfx.py      模板（每集复制一份再改）
├── library/                      资料库（只放有权使用的资料）
│   └── tiangong-kaiwu/           《天工开物》公版全文 + 来源说明
└── shows/                        剧集
    └── tiangong-kaiwu/           系列
        ├── SHOW_BIBLE.md         系列设定：定位、风格、集数规划
        └── ep01-tongche/         单集
            ├── Makefile          一条命令跑每个阶段
            ├── 01_script/        剧本：配音稿、修改记录
            ├── 02_storyboard/    分镜：镜头表
            ├── 03_assets/        资产清单：字体、库版本、模型说明
            ├── 04_animation/     动画源码：Three.js 场景
            ├── 05_audio/         声音：时间轴、音效配乐混音、重定时
            ├── 06_render/        渲染设置与记录
            ├── 07_qa/            质检：联系表、质检报告
            └── 08_delivery/      交付规格（成片放 Release，不进 git）
```

## 2. 阶段与过关标准

| 阶段 | 目录 | 产出 | 过关标准 |
|---|---|---|---|
| 资料 | `library/` | 资料原文、来源与授权说明 | 只收公版或有授权的资料，不收盗版 |
| 策划 | `SHOW_BIBLE.md` | 系列定位、风格、选题表 | 每集一个能动起来的主体 |
| 剧本 | `01_script/` | 配音稿 `script.py` + `script.md` | 第一句是疑问句；3 秒钩子；口语短句；不提书名作者；用户确认 |
| 分镜 | `02_storyboard/` | 镜头表 `shotlist.md` | 每个镜头有编号、时间、画面、配音、标题 |
| 资产 | `03_assets/` | 字体、库版本、模型来源 | 全部有授权；模型代码自建 |
| 动画 | `04_animation/` | `src/` 分件 + `main.js` | 所有运动是时间的纯函数，可任意跳帧 |
| 声音 | `05_audio/` | `voice.json`、`timeline.json`、`mix.wav` | -14 LUFS，峰值 ≤ 0.93，背景低于人声约 15 dB |
| 渲染 | `06_render/` | 帧序列 | 1080×1920，30fps，帧数 = 时长 × 30 |
| 质检 | `07_qa/` | 联系表 + `QA_REPORT.md` | 文字不压主体、主体不被遮挡、不穿模 |
| 交付 | `08_delivery/` | 母版 mp4 | H.264 CRF19 + AAC 192k，+faststart |

## 3. 命名

- 剧集目录：`epNN-主题拼音`，如 `ep01-tongche`。
- 镜头编号：`EP01_SH010`、`EP01_SH020`……按 10 递增，便于中途插镜头（`SH015`）。
- 版本：`v1`、`v2`……每次改配音或画面升一版，写进 `01_script/REVISIONS.md`。
- 交付文件：`EP01_tongche_master_v2.mp4`。

## 4. 版本与改动

- 改配音导致时长变化时，不重排动画：用 `05_audio/make_warp.py` 生成新旧时间对照表 `warp.json`，画面按旧时间轴渲染，字幕按新时间轴走。
- 每次交付前在 `07_qa/` 留一张该版本的联系表。
- 成片和大文件（音频、帧、字体）不进 git，见 `.gitignore`；成片用 GitHub Release 发布。

## 5. 版权

- 资料库只放公版或有授权的文本；有版权的书只记录目录级信息，不放正文和插图。
- 成片里不出现书名、作者、书页和原文。
- 字体用 SIL OFL 的 Noto 系列；Three.js 为 MIT。
