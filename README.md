# 春庭之外 · 纸艺燕群

九只小纸燕沿着湖湾、春庭、双桥和河岸集市低飞。地形、建筑、人物和燕群由 JavaScript 和 Three.js 生成，Python 脚本负责打包网页和导出影片。

[观看 4K 短片（13.5 秒，60 fps）](https://230107202001.github.io/paper-swallows/)

## 源码

| 文件 | 用途 |
| --- | --- |
| [source/expanse.js](source/expanse.js) | 组装场景，控制渲染、纸张描边和播放 |
| [source/swallow.js](source/swallow.js) · [source/swallow-flight.js](source/swallow-flight.js) | 纸燕模型、拍翼、编队航线和跟拍镜头 |
| [source/flight-reveal.js](source/flight-reveal.js) | 沿飞行路线展开各个街区 |
| [source/craft.js](source/craft.js) | 生成纸张纤维纹理和纸模型常用几何 |
| [source/terrain.js](source/terrain.js) · [source/market.js](source/market.js) · [source/highlands.js](source/highlands.js) | 地形、运河集市、纸塔和土楼 |
| [source/street-life.js](source/street-life.js) · [source/sky-life.js](source/sky-life.js) | 街市人物与远景飞鸟 |

## 本地运行

在仓库根目录执行以下命令。需要 Node.js、npm 和 Python 3。首次安装会下载 Three.js r187。

```sh
cd source
npm ci
python3 build.py
```

用支持 WebGL 2 的浏览器打开生成的 `source/index.html`。打包后的网页可以离线运行，也可以切换全地图和拖动进度。

## 导出 MP4

在 `source/` 下执行以下命令。导出需要已安装的 Google Chrome、Python Playwright、FFmpeg 和 FFprobe，Chrome 需支持 WebCodecs 的 H.264 编码。

```sh
python3 -m pip install playwright
python3 export_film.py
```

脚本默认生成 3840 × 2160、60 fps 的 `paper-swallows-render.mp4`。

仓库根目录的 [index.html](index.html) 是 GitHub Pages 的视频播放页。它直接加载上传的成片。
