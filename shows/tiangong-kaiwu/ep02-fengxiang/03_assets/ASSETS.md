# 资产清单

| 资产 | 来源 | 授权 | 位置 |
|---|---|---|---|
| Three.js 0.170.0 | npm `three` | MIT | `NODE_ROOT/node_modules/three`（不进 git） |
| Noto Sans SC Black / Bold | Google Fonts / notofonts | SIL OFL 1.1 | `04_animation/src/fonts/NotoSansSC-Black.otf`、`NotoSansSC-Bold.otf` |

| 全部 3D 模型 | 代码生成（风箱、活塞、三扇小木门、侧风道、鸡毛、灶台、手臂、织机） | 原创 | `04_animation/src/body1.js` |
| 背景渐变、空气粒子 | 代码生成 | 原创 | `body1.js` / `body3.js` |
| 配音 | edge-tts 晓晓 | 微软在线 TTS | `05_audio/voice.mp3`（不进 git，`make voice` 重新生成） |
| 音效、配乐 | numpy 合成 | 原创 | `05_audio/sfx.py` |

字体和 node_modules 体积大，不进仓库，按上表下载后放到对应位置。
