# 陈沐作品集 · 星河声景版

首页直接显示原有的 3D 樱花谷。首次点场景可进入全屏并启动首页配乐，打开导航或文章深链接不会触发全屏。

这里保留艺术版前端的可编辑代码。线上 Next.js 构建从 `releases/starlit/` 还原共用资源，再从 `releases/portfolio/` 还原本次三版本的页面与新增资源。Wiki 目录连接当前项目的下载接口，评论与留言继续使用原有服务。修改本目录后，需要重新生成并更新发布包，网站才会采用修改。

| 文件 | 管理的部分 |
| --- | --- |
| `sound/entry.html` | 樱花谷首页的首次点击、全屏与静音开关、同源 MP3 的播放与音量 |
| `sound/sfx_engine.js`、`sound/hall_audio.py` | 脚步、提灯、翻书的声音和触发条件 |
| `gallery/actor.js`、`gallery/gallery.js`、`gallery/play.js` | 程序建模、人物步态、展厅结构和游览操作 |
| `gallery/portal.html`、`gallery/portal.css`、`gallery/portal.js` | 等宽双页、原片、页码、放大与底片索引 |
| `gallery/blog_reading.css`、`gallery/suite_type.css` 和 `gallery/*_art.*` | 文章版心、全站字体和 Wiki、RSS、About 动效 |

## 用仓库文件重建独立回廊

在仓库根目录执行以下命令。Node 用来展开发布物，作者工具需要 Python 3.10 或以上。归档中的十张海报、十张票根和 237 张实拍会按原顺序和 SHA-256 还原。原音轨、分享封面和制作回廊所用 Three.js 0.160.1 也会从同一发布物还原，无须重复下载。

```sh
node scripts/materialize-starlit.mjs
node scripts/materialize-portfolio.mjs
cd portfolio-source/starlit
python restore_inputs.py
python gallery/build.py
```

输出的 `gallery/暮钟回廊.html` 可以离线打开。单独的回廊由 gallery 模组生成。全站的入场音乐与回廊音效在下一步由 sound 模组接入。

## 用旧模板重建整站

全站整合工具还需要一个历史输入。请从已经交付的 **陈沐作品集-星河声景源码.zip** 或 **陈沐作品集-双页相册源码.zip** 取出 `revision/Chenmu-Portfolio.html`，放在本目录的 `revision/` 下。这个文件是作者当时使用的整站基础模板。它不需要随仓库公开提交，也不参与 Vercel 从已打包版本上线的构建。

运行下列命令时，工作目录仍为 `portfolio-source/starlit`。选择一个新的空输出目录：

```sh
python gallery/integrate.py
python sound/starlit_build.py gallery/Chenmu-Portfolio-Explore.html -o sound/Chenmu-Portfolio-Starlit.html
python sound/build_domain.py build public-next
python sound/build_domain.py pack public-next
```

最终的域名部署 ZIP 在 `sound/` 中。用以下命令核对 ZIP 和输出目录，更新仓库的发布清单与分块，并用生产脚本验证这次发布：

```sh
python pack_release.py sound/Chenmu-chenmuqingtongyan.bond-星河声景部署包.zip --check-directory public-next
cd ../..
node scripts/materialize-starlit.mjs
```

`pack_release.py` 会保留 `/wiki`、`/status` 和 `/wiki/ask` 的搜索引擎排除规则。将 `portfolio-source/starlit/` 下的编辑和 `releases/starlit/` 的新版本一起提交，并从仓库根目录运行项目的正常构建。下次向生产分支推送时，Vercel 会获取新版本。

可选的浏览器验收使用 Playwright 与 Chromium；运行 `python sound/check_sound.py --help` 和 `python gallery/check_spread.py --help` 查看参数。

主站首页循环播放随包提供的《所念皆星河，星河中是你！》。网页直接读取同源 `assets/audio/star-river.mp3`，无需嵌入第三方播放器。浏览器限制自动播放时，首次点击樱花谷画面即可开始。
