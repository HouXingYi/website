# 一个人的造物实验室

HouXingYi 的个人作品站。点工作台上的电脑、孵化器或手稿查看作品，也可以从下方卡片进入。作品详情支持链接分享、浏览器返回和 Esc 关闭。

## 本地预览

直接打开 `public/index.html`，或在仓库根目录运行以下命令。

```sh
python -m http.server 8080 --bind 127.0.0.1 --directory public
```

在浏览器中访问 http://127.0.0.1:8080/ 。无需安装前端依赖。

## 发布到 Cloudflare Pages

连接本仓库，生产分支选 `main`，框架选 None，构建命令填 `exit 0`，输出目录填 `public`，根目录保持默认。详见 [Pages 静态站点指南](https://developers.cloudflare.com/pages/framework-guides/deploy-anything/)。

## 内容与交互

- 静态 HTML、CSS 和原生 JavaScript。只将日夜主题偏好保存在访问者浏览器。
- 工作室和翻盖鳄为 AI 生成的概念插画。游戏页面为作品介绍，未包含游戏包。
- Re:Anchor 的屏蔽按钮仅切换页面内的示意内容，不会连接桌面软件或访问其他网页。
- 要修改作品内容，编辑 `public/index.html`，并同步更新 `public/site.js` 的项目索引。
