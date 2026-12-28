# 逐浪飞驰 · BREAKWAVE

原创 3D 海岛驾驶游戏。使用 HTML、CSS、JavaScript 和本地 Three.js r160，无需构建或联网。请用启用 WebGL 的现代浏览器打开 index.html。手机建议使用横屏浏览器访问托管页面。

## 驾驶

- 直接进入自由漫游。WASD 或方向键控制，按住 S / ↓ 刹停后倒车。空格配合转向漂移，Shift 消耗氮气；漂移和通过光门均可补充氮气。
- R 回到最近公路，C 切换跟车视角，M 开关合成引擎声，Esc 暂停。手机可多指同时按住方向、油门、漂移或闪电按钮。
- 点击「环岛挑战」或按 T 开始计时赛。踩下油门开始计时，按小地图指示依次穿过 16 道光门。最佳成绩保存在当前浏览器本地，清除网站数据会重置。

## GitHub Pages

在 GitHub 新建公开仓库，解压后将本目录内的文件上传到 main 分支根目录，确保 index.html 位于根目录。打开 Settings → Pages，选择 Deploy from a branch → main → / (root)，保存。部署完成后使用该设置页面显示的网址即可直接游玩。请勿把 ZIP 本身当作网页上传。

## 文件

- world.js：程序化岛屿、路网、场景和几何批处理。
- car.js、landmarks.js：原创跑车与地标模型。
- game.js：驾驶物理、触控、计时赛、镜头、音效和小地图。
- three.min.js：Three.js 0.160.1，MIT 许可全文见 LICENSE（仅适用于 Three.js）。
