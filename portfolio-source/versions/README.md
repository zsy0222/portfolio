# 陈沐作品集版本目录

本站开放三个主要设计版本。根网址默认打开 V3，「版本」入口可在主页之间切换。

| 版本 | 入口 | 来源 |
| --- | --- | --- |
| V1 初版主页 | `/versions/classic/` | 2026 年 9 月 27 日的 Git 提交 `11888271b1cfb2ef9effe6fde2b495bc971852b4`，静态导出，保留初版头像、侧栏和文章。 |
| V2 雕塑主页 | `/versions/sculpture/` | 作者原有的雕塑版 `portfolio.html`。源文件 SHA-256 为 `ce4c190f41be9b50394340fe1323cd589c0ae3cc2df1ec41489ccec59cb82f41`。保留三维模型及三套材质，Wiki 使用当前资料目录。 |
| V3 樱花谷 | `/` | 最新的本地配乐部署包。默认进入真实 3D 樱花谷。保留 Card 展项，Vercel 上的制作和导出入口均转到贺卡子站。 |

`public-release-inventory.json` 记录各版来源和首页 SHA-256，并给出每一个压缩分块对应的实际发布路径。Vercel 官网完整静态目录有 788 个文件。增量发布中有 204 个文件，其中首页和作品展页通过明文 UI 代码从已公开的 Starlit 页面重建，其余文件由 18 个压缩分块和原有公共资源还原。每个分块的原始和压缩字节数、两种 SHA-256 都可以从这份清单中复核。部署的动态 Wiki 通道单独读取仓库资料并执行授权。V1 在 Vercel 上使用明文脚本 `classic-static-navigation.js`，以普通静态请求读取同域归档的路由数据。完整 ZIP 的历史页面不需要此适配。V1 的历史受保护笔记及其原始文件没有编进这次静态导出。

V3 使用随本次请求提供的 MP3，SHA-256 为 `2f28fa6637779b4ab7f0d7d6edd6db81b9ea39106921dda2e8a1aff2b956949b`。可下载的完整 ZIP 单独保留了离线制作台，共含 789 个站点文件。Vercel 没有提供这份离线文件，Card 展项的三个入口均打开 [贺卡制作台](https://card.chenmuqingtongyan.bond/)。ZIP 里的制作台与原通用离线 HTML 逐字节匹配，SHA-256 为 `7b8fe7f55e69daa173661480d944aad1e1a5658b3ec8e517dd7c2e2615abb409`。其中 `card-design` 的 JSON 值为 `null`，没有嵌入个人来信或特定收件人的卡片。本次静态站点不含贺卡数据库、服务器环境配置、私钥或登录令牌。其余二进制分段来自原有冬日作品和夏洛特展项。

## 维护发布

1. 准备 V3 完整静态目录和两个历史版的实际导出目录。原始构建输入保持独立。V1 的 `basePath` 为 `/versions/classic`。
2. 从仓库根目录执行 `python portfolio-source/versions/combine.py LATEST_DIR CLASSIC_DIR SCULPTURE_DIR NEW_PUBLIC_DIR`。输出目录应为空。该命令合并历史路径，添加版本导航和公共 Wiki 前端资源。
3. 保留 `NEW_PUBLIC_DIR` 作为完整 ZIP 的网页内容。执行 `node scripts/materialize-starlit.mjs` 还原已公开的基础版本。
4. 执行 `python portfolio-source/versions/pack.py NEW_PUBLIC_DIR` 更新 Vercel 增量目录。脚本跳过离线制作台、ZIP 首页和 ZIP 作品展页，不读取这三个文件。线上两页由 `scripts/build-portfolio-entrypoints.mjs` 从已公开的 Starlit 首页、展页及明文组件生成。两页各自的源文件、组件和输出 SHA-256 均列在发布清单中。
5. 用 `node scripts/materialize-portfolio.mjs` 重建变化的文件，再用 `node scripts/materialize-portfolio.mjs --verify` 校验。可以单独使用 `node scripts/build-portfolio-entrypoints.mjs OUTPUT_DIRECTORY` 复核两页的源码和结果。静态主站可直接上传 `NEW_PUBLIC_DIR`，操作参见[上线说明](DEPLOY.zh-CN.md)。
