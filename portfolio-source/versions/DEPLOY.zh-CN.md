# 陈沐作品集 · 三个版本

把 ZIP 中的 `public/` 作为网站根目录，可部署到 `https://chenmuqingtongyan.bond/`。三个版本不需要分别配置域名。贺卡服务独立运行在 `card.chenmuqingtongyan.bond`，本包不会改动它的网页、数据、证书或解析。

| 入口 | 版本 |
| --- | --- |
| `/` | V3 樱花谷。点场景进入全屏，配乐使用随站 MP3。导航中的版本入口可打开目录。 |
| `/versions/` | 三个版本的选择目录 |
| `/versions/sculpture/` | V2 三维雕塑主页，保留原有交互和材质 |
| `/versions/classic/` | V1 九月的朴素个人主页，保留原来的侧栏与排版 |

## Card 项目的两个发布入口

下载的完整 ZIP 包含 `public/projects/songyue-card-studio.html`，自托管的 Card 展项可以下载这份离线制作台。Vercel 生产版的 Card 封面、制作与导出按钮均前往 [贺卡子站](https://card.chenmuqingtongyan.bond/)。该文件不在 Vercel 的增量发布或访问路由中。Vercel 的首页和作品展页由已经公开的基础页面与明文 UI 组件生成。两页的源文件、哈希，以及另外 18 个压缩分块的对应路径可在同目录的 `public-release-inventory.json` 核对。两个发布方式的默认首页、三个版本入口、配乐和 Wiki 下载服务相同。

## 上传到自己的服务器

1. 将 `public/` 中的所有文件连同子目录上传到主域名的独立网站目录。指定默认首页为 `index.html`，保留目录索引和全部资源的原始路径。
2. 若已有 Caddy，可参考包内 `deploy/Caddyfile.main.example` 单独增加主站配置块。保持原贺卡站的配置原样。按所用主机提供的信息设置根域 DNS 并启用 HTTPS。
3. 从站点首页进入三个版本，各打开一次 Wiki 或其他项目，再检查 `/feed.xml`。V1 的博客等采用目录 URL，V2 和 V3 保留各自的 `#/...` 哈希路由。无需把所有路径重写为根目录的同一份 HTML。

## Wiki 与音乐

当前 Wiki 从 Vercel 项目的资料目录 API 读取仓库内容。点击下载即可获取文件，受保护的项目需在页面上解锁。静态包里不含受限笔记或密码，使用下载服务需联网。已有评论、留言等在线功能依赖原服务。V1 主要保留早期作品集外观，具体能浏览的页面以该版菜单为准。

V3 首页配乐来自本次提供的 MP3，直接取自 `/assets/audio/star-river.mp3`，没有网易云或 YouTube 播放器。首页声音设置可调整音量或静音，离开首页会暂停。两套历史页面没有新增播放器。

## 本地预览和核对

在 `public/` 目录中运行 `python3 -m http.server 8000 --bind 127.0.0.1`，再从浏览器打开 `http://127.0.0.1:8000/`。WebGL 和全屏效果取决于浏览器、设备与用户的首次操作。为使用 Wiki 下载，在正式域名部署；本地跨域行为取决于下载服务允许的来源。

需要检查文件是否齐全时，在解压后的 ZIP 根目录使用 `sha256sum -c SHA256SUMS.txt`。
