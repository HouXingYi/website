# 一个人的造物实验室

[HouXingYi 的作品集](https://houxingyi.pages.dev/) 目前展示两件作品。

- [孵了个啥](https://houxingyi.pages.dev/hatch/) 可直接在浏览器里玩。点击首页孵化器或游戏卡片即可进入。进度保存在当前浏览器，清除站点数据会丢失进度。
- [Re:Anchor](https://houxingyi.pages.dev/#anchor) 提供页面内的屏蔽交互演示。演示不会连接桌面软件或访问其他网页。

点击手稿可以了解作者。首页保存日夜主题偏好。工作台和翻盖鳄封面为 AI 生成的概念插画。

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
