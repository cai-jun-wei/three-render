# 动画源码

`src/` 下分件编写，`./build_main.sh`（或 `make build`）拼成 `main.js`。

| 文件 | 内容 |
|---|---|
| `index.html` | 画布、SVG 叠加层、字幕与标题样式、角标 |
| `head.js` | 渲染器、相机、灯光、缓动、X 光材质、通用几何 |
| `body1.js` | 材质、河道、筒车（轮、辐条、叶板、16 个竹筒）、支架、木槽、稻田、石坝、木栓、水滴；稻田对比场景；轮子角度积分 `thetaAt()`、竹筒水量 `fillOf()` |
| `overlay.js` | 箭头、标签、折线（3D→屏幕投影） |
| `body2.js` | 顶部标题表 `HL` |
| `hlcap.js` | 标题弹出、逐词高亮字幕、相机工具 |
| `body3.js` | 剪辑点 `CUTS`、各镜头相机与动画、`warp()` 重定时、`seekTo(t)` |
| `timeline.json` / `warp.json` | 由 `05_audio` 生成 |

`body1.js` 里仍保留 v1 的古书页模型（v2 不再显示），方便以后需要时恢复。字体放到 `src/fonts/`，见 `../03_assets/ASSETS.md`。
