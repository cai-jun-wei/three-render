# 渲染设置

- 引擎：Playwright 无头 Chromium + SwiftShader（无 GPU），WebGL 内部分辨率 0.667×，输出 1080×1920 JPEG q94。
- 色调映射 ACES Filmic，曝光 1.05；PCF 软阴影 1024²。
- 帧率 30，帧数 1664（55.46 s）。两个进程各渲一半，约 0.8 s/帧/进程，共约 11 分钟。
- 命令：`make frames`（帧输出到 `FRAMES`，默认 `/tmp/ep01_frames`），然后 `make mix`、`make master`。
