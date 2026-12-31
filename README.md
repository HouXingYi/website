# paprika · AI 时代探索者

[作品首页](https://houxingyi.pages.dev/)展示《孵了个啥》和 Re:Anchor。点卡片正面直接体验，点「详情」翻面。

- [孵了个啥](https://houxingyi.pages.dev/hatch/) 在浏览器运行。进度保存在当前浏览器，清除站点数据会丢失进度。
- [Re:Anchor](https://houxingyi.pages.dev/#demo) 在页面内模拟区域屏蔽和整页受限，不连接桌面端。背面的「查看源码」打开 [GitHub 仓库](https://github.com/HouXingYi/re-anchor)。

首页的样式和交互分别在 `public/site.css` 和 `public/site.js`。拖动机械小辣椒可以旋转，点击拆开或组装，点击 paprika 旁的红点可以充能。聚焦辣椒后按 P 切换自动运动。启用减少动态效果时默认静止。

## 更新机械小辣椒

源码在 `tools/chili/pep.js`。进入 `tools/chili` 目录，运行 `npm ci` 和 `npm run build`，把生成的 `public/chili.js` 与源码一起提交。发布时直接使用静态文件。Three.js 随脚本打包，浏览器无需请求外部 CDN。无 WebGL 2 时自动切换为 Canvas 2D 软件渲染。静态预览图为 `public/assets/chili.webp`。

## 本地预览

在仓库根目录启动静态服务器，然后访问 http://127.0.0.1:8080/ 和 http://127.0.0.1:8080/hatch/ 。

```sh
python -m http.server 8080 --bind 127.0.0.1 --directory public
```

## 更新游戏

当前网页版来自 [WhatTheHatch 的 fda4ddd 提交](https://github.com/HouXingYi/WhatTheHatch/tree/fda4dddc2d17e03c631c450361258e54eda7a52c)。

1. 在游戏仓库安装锁定版本的依赖并运行 `npm run build:web`。
2. 将 `dist/WhatTheHatch-browser.zip` 解压到空目录，确认入口是包根目录下的 `index.html`。用解压内容完整替换本站的 `public/hatch/`，保留该路径和站点域名以便老玩家访问。
3. 从首页进入游戏，完成首次融合、刷新检查进度，确认手机和桌面端都能返回作品集。更新这里记录的源码版本。

## 发布

Cloudflare Pages 连接本仓库，生产分支为 `main`，框架为 None，构建命令为 `exit 0`，输出目录为 `public`。推送后检查首页、游戏入口和静态资源。
