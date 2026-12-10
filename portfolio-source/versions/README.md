# 三版作品集

根路径和旧的无参数版本目录均直接打开第三版樱花谷。进入导航的「版本」，可从 `/versions/?from=latest` 切换到 2026 年 9 月 27 日的侧栏初版 `/versions/classic/` 或三维雕塑版 `/versions/sculpture/`。第三版首次点击进入全屏，使用站内的 star-river.mp3。

作品页的贺卡封面及制作按钮打开同源编辑窗口。返回时保留原页面的滚动位置与焦点。Vercel 线上前端在 public/studio 下，采用香港轻量版的六款模板，使用 39 项独立媒体资源。雪镇使用另一幅邮局原画，部分字形使用系统回退。站内导出由浏览器按需生成一封离线信件。扫码寄送需要主动打开独立贺卡子站重新制作，站内草稿不会发送到该站。完整离线制作台及双站部署包独立交付。

Wiki 中的学科附件按所在目录和原文件名生成 GitHub 文件页，政治经济学的网络资料额外保留「网络资源」子目录。新生指南指向 scripts/freshman_guide.md。其余仅存于数据库的笔记使用原授权下载服务。新增资料时核对 public/wiki-downloads/catalog.js 中的目录与子路径，避免同名文件错配。仓库文件本身是公开的，站内密码仅控制目录可见性和受限笔记访问。

## 构建与检查

1. 用 npm ci 安装依赖。运行 node scripts/materialize-starlit.mjs 还原基线。
2. scripts/build-portfolio-entrypoints.mjs 从基线和明文组件生成樱花谷首页及作品展页。改动后同步这两页的哈希与展页路径。
3. 更新历史站点时，使用原始导出数据执行 combine.py，然后以该目录为参数运行 python portfolio-source/versions/pack.py。第一版在发布时处理预取请求，第二版在发布时替换当前 Wiki 组件。请保留首次导出的原始文件，避免重复插入脚本。
4. 执行 node scripts/materialize-portfolio.mjs、node scripts/materialize-portfolio.mjs --verify 和 npm run build。public-release-inventory.json 记录发布文件校验信息。
