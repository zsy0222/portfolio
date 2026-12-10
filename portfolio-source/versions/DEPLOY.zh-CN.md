# 双站部署

主域 chenmuqingtongyan.bond 使用独立部署包的 personal/public/ 作为静态根目录。保留入口 index.html、各级子目录，以及微信当次签发的域名验证 TXT。主站验证文件可在主域根路径访问，不与贺卡子站共用。

贺卡子站 card.chenmuqingtongyan.bond 依照包内 card/从这里开始.md 部署独立的 Node 服务。保留已有的生产配置、证书与收件数据。完整项目不应放入公开的主域静态目录。主站内的编辑器可本地预览和保存单张贺卡，需要扫码寄送时请先前往子站制作。

Vercel 使用 GitHub main 的 Next 构建，默认首页为樱花谷。站内的 public/studio/ 为独立在线前端。部署后检查 /、/#/wiki 和 /#/playroom，确认版本菜单仅在用户主动选择时打开。
