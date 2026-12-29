# 海风小镇 · 坐完过山车，回家开饭！

[播放或下载 0.5.2 宣传片](SeaBreeze-0.5.2.mp4) · 64 秒 · 1920 × 1080 · 30 帧/秒 · H.264 / AAC 立体声

这支片子选取了 [0.4.5 之后的更新](../../src/game/news.js)。20 个实机镜头用游戏内的离线相机分场拍摄。过山车翻滚和回家开门的镜头放慢了播放速度。片尾使用[过山车主题封面](../coaster/prompts.md)，片头标志沿用游戏标题页的滤镜。

| 时间 | 画面 |
| --- | --- |
| 00:00–00:10 | 沿海电车、新名字和标志 |
| 00:10–00:13 | 0.5.1 修复触屏端小动物显示，岛民与小鹿打招呼 |
| 00:13–00:22 | 电车自动连线绕障碍、设站通车、跨过木栈桥 |
| 00:22–00:30 | 5 × 5 拆除笔刷与撤销、过山车闭环、调坡和动力设置 |
| 00:30–00:38 | 爬升、左翻滚和垂直回环 |
| 00:38–00:46.5 | 回到小屋，切换三档套内面积，移动和旋转二楼楼梯 |
| 00:46.5–00:56 | 两颗番茄和一条海鲈鱼煮成番茄鱼汤，餐桌陆续摆满四道菜 |
| 00:56–01:04 | 夕阳下的海岸和片尾封面 |

## 重拍和剪辑

在仓库根目录安装项目依赖，准备 Google Chrome、FFmpeg 和 ffprobe。定稿用 macOS 的苹方简体，需要 WebGL 2。拍摄时使用独立的内存存档。临时帧、排版小样和混音中间文件写在已忽略的 `.checks/tide/`。

```sh
node promo/tide/record.mjs proof
node promo/tide/record.mjs record
node promo/tide/export.mjs proof
node promo/tide/export.mjs
node --test tests/tide-trailer.test.js
```

- `cut.js` 定义各镜头的入点，`scenes.js` 控制布景、操作和机位。只重拍指定镜头时可运行 `node promo/tide/record.mjs record roll loop`。
- `record.mjs proof` 每段只拍五帧供构图检查。排版和导出需要先拍完整帧。
- `graphics.js` 绘制片头、字幕、食材和浪花转场。调整文案后运行 `node promo/tide/export.mjs proof` 查看 `.checks/tide/type/`，再不带参数运行导出脚本。成功后会替换本目录中的同名 MP4。
- `sound/` 保存用 Sound 为本片生成的原创纯音乐、海浪、电车和过山车音效，均为无损 FLAC。`export.mjs` 负责混音、编码和封装。
