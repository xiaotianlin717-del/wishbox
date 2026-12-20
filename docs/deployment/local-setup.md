# Local setup

## Requirements

- Node.js 24.x (the unit-test command uses Node's built-in TypeScript type stripping)
- npm 11.x

## Install and run

```powershell
npm ci
npm run dev
```

Open `http://localhost:3000`. No `.env` values or external services are required.

## Verify

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npm start
```

`npm start` serves the production build at port 3000 by default. Stop the foreground process with Ctrl+C.

## End-to-end tests (Playwright)

```powershell
npm run e2e:install   # one-time: download Chromium
npm run e2e            # builds, starts on port 3100, runs the browser closed loop
```

The suite uses a throwaway JSON data file per run (`WISHBOX_DB_PATH=..\.data\e2e-<ts>.json`) and enables controlled mock payment (`ALLOW_MOCK_PAYMENT=true`), so it never touches your normal `.data\db.json`. Override the port with `E2E_PORT`. `npm run qa` chains lint + typecheck + unit tests + e2e.

## Demo state

The guest demo stores synthetic data in the current browser's local storage. Use the demo's **重新开始** action or clear site data to reset it. This data does not sync to another browser or device.

## 全栈数据（账号与愿望盒）

注册账号后的数据（账号、愿望盒、愿望、邀请、完成、纪念卡、订单等）保存在运行服务的本地文件 `.data/db.json`（可用环境变量 `WISHBOX_DB_PATH` 指定）。删除该文件并重启即可重置全部业务数据。详见 [备份恢复](backup-recovery.md) 与 [系统架构](../architecture/system-design.md)。

首选体验路径：注册 → 创建愿望盒（可设惊喜模式）→ 放入愿望 → 抽取 → 开始/完成 → 确认 → 查看纪念卡片 → 分享。

生产部署与切换到 PostgreSQL/Supabase 见 [production.md](production.md)。
