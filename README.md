# 搞定网页测试版

这是“搞定”的 PWA 网页测试版，入口文件是 `index.html`。

## 发布方式

推荐使用 Cloudflare Pages 发布：

```powershell
npx wrangler pages deploy . --project-name gaoding-todo --branch main
```

当前项目使用 Cloudflare Pages Functions 和 D1，发布目录为根目录。

## 测试版说明

- 当前没有正式账号系统。
- 手机和电脑输入同一个“同步码”后，会同步到同一个云端数据空间。
- 任务仍会先保存在用户自己的浏览器 `localStorage` 中。
- 用户清理浏览器数据、换浏览器、换设备或更换网站域名后，本机数据可能不可见，但输入同步码后可以从云端恢复。
- 已提供“备份数据”和“恢复数据”，建议测试用户定期下载 JSON 备份。
- Excel 导出依赖 CDN 加载 `xlsx` 库，用户离线时可能无法导出 Excel。

## PWA

- `manifest.json` 提供手机桌面图标和独立窗口信息。
- `service-worker.js` 缓存应用外壳，弱网或离线时仍可打开页面。
- 用户可以在手机浏览器中选择“添加到主屏幕”。

## 云同步

- API：`POST /api/sync`
- 数据库：Cloudflare D1 `gaoding_todo`
- 配置：`wrangler.toml`
- 表结构：`migrations/0001_sync_spaces.sql`
- 同步码不会明文入库，服务端保存 SHA-256 哈希。
- 当前同步策略为任务级合并，较新的 `updatedAt` 胜出；删除操作通过 `deletedTasks` 墓碑同步。

## 适合收集的反馈

- 用户是否愿意每天打开这个页面记录任务。
- 备注功能是否真的帮助生成日报或周报。
- 用户是否需要手机端、云同步、提醒或多端同步。
- 用户是否愿意为云同步和跨设备使用付费。
