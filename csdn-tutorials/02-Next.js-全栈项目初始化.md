# 02 · Next.js 全栈项目初始化

> 所属系列：WishBox V4.0 CSDN 全栈复现教程（共 30 篇）  
> 配套仓库：https://github.com/xiaotianlin717-del/wishbox

---

## 一、学习目标

1. 搭建 Next.js 16 + TypeScript + Tailwind CSS 4 的全栈工程；
2. 理解 App Router、Route Handlers、服务端组件与客户端组件的边界；
3. 配置 ESLint、TypeScript 严格模式、Turbopack 构建；
4. 知道 `.env.example` 与环境变量的管理方式。

---

## 二、技术背景

本项目基于 `create-next-app` 初始化，升级至 Next.js 16（Turbopack）与 React 19。框架负责路由、服务端渲染（SSR）、静态站点生成（SSG）与 API 路由；Tailwind CSS 4 负责样式；TypeScript 负责类型安全。

---

## 三、原理说明

Next.js App Router 使用文件系统路由：`app/page.tsx` 对应 `/`，`app/api/v1/.../route.ts` 对应 REST 接口。服务端组件（默认）可直接读取数据库/文件系统，客户端组件（`"use client"`）负责交互。两者通过 props 与事件边界隔离。

---

## 四、架构图

```
app/
 ├─ page.tsx              # 首页（服务端组件）
 ├─ layout.tsx            # 根布局
 ├─ (app)/                # 受保护应用路由组（控制台、盒子等）
 ├─ (auth)/               # 认证组（登录、注册、找回密码）
 ├─ api/v1/*/route.ts     # REST 接口（Route Handlers）
 └─ globals.css           # 全局 Tailwind 样式
```

---

## 五、对应文件路径

| 文件 | 用途 |
| :--- | :--- |
| `package.json` | 依赖与脚本 |
| `next.config.ts` | Next.js 配置（安全响应头、Turbopack） |
| `tsconfig.json` | TypeScript 配置（严格模式、允许 `.ts` 扩展导入） |
| `eslint.config.mjs` | ESLint 配置 |
| `.env.example` | 环境变量模板 |
| `app/layout.tsx` | 根布局与元数据 |

---

## 六、实际核心代码

### 6.1 package.json（脚本与依赖）

```json
{
  "name": "wishbox",
  "version": "1.0.0",
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint",
    "typecheck": "tsc --noEmit",
    "test": "node --experimental-strip-types --test tests/*.test.mjs",
    "e2e": "playwright test",
    "e2e:install": "playwright install chromium",
    "qa": "npm run lint && npm run typecheck && npm test && npm run e2e",
    "screenshots": "node scripts/capture-screenshots.mjs"
  },
  "dependencies": {
    "next": "16.5.3",
    "react": "19.3.1",
    "react-dom": "19.3.1",
    "qrcode": "^1.5.4"
  },
  "devDependencies": {
    "@playwright/test": "^1.66.1",
    "@tailwindcss/turbopack": "4.3.3",
    "@types/node": "^20",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "eslint": "^10",
    "eslint-config-next": "16.5.3",
    "tailwindcss": "4.3.3",
    "typescript": "^5"
  }
}
```

### 6.2 next.config.ts（安全头）

```ts
import type { NextConfig } from "next";

const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        ],
      },
    ];
  },
};

export default nextConfig;
```

---

## 七、代码解释

- `"type": "module"` 配合 Node 24 的 `--experimental-strip-types`，可直接运行 `.mjs`/`.ts` 测试文件，无需预编译。
- `allowImportingTsExtensions: true` 让 `lib/server/*.ts` 之间用相对 `.ts` 扩展导入，既能被 Node 测试器直接解析，又能被 Next/Turbopack 构建。
- CSP 与安全响应头在 `next.config.ts` 的 `async headers()` 中统一注入，所有路由自动生效。

---

## 八、运行命令

```bash
npm install
npm run dev          # http://localhost:3000
npm run build        # 生产构建
npm run start        # 生产服务器（端口 3000）
npm run lint
npm run typecheck
npm test
```

---

## 九、测试方法

| 测试项 | 方法 | 预期结果 |
| :--- | :--- | :--- |
| 开发服务器启动 | `npm run dev` | 终端显示 `Ready in xxx ms`，访问 `http://localhost:3000` 返回 200 |
| 生产构建 | `npm run build` | 输出 `Route (app)` 列表，无类型错误 |
| 类型检查 | `npm run typecheck` | 无错误输出，退出码 0 |
| 代码检查 | `npm run lint` | ESLint 无错误/警告 |

---

## 十、实际运行结果

生产构建输出示例（截断）：

```
✓ Compiled successfully in 1128ms
✓ Generating static pages using 15 workers (34/34)
Route (app)
├─ ƒ /api/v1/boxes
├─ ƒ /boxes/[id]
└─ ...
```

---

## 十一、常见问题

| 问题 | 解答 |
| :--- | :--- |
| 为什么没有 webpack 配置？ | Next.js 16 默认使用 Turbopack，配置写在 `next.config.ts` 的 `turbopack.rules` 中。 |
| 如何修改端口？ | `npm run start -- -p 3100`，或 E2E 中通过 `E2E_PORT` 环境变量指定。 |
| 环境变量放哪里？ | 复制 `.env.example` 为 `.env.local` 填写；真实密钥不提交到 Git。 |

---

> 本文配套源码：`package.json`、`next.config.ts`、`tsconfig.json`。完整仓库：https://github.com/xiaotianlin717-del/wishbox
