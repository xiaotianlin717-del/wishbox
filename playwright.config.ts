import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

/**
 * WishBox 端到端（E2E）测试配置。
 *
 * 测试对运行中的应用发起真实浏览器操作，覆盖「注册 → 建盒 → 加愿 → 抽取 →
 * 完成 → 纪念卡 → 分享 → 商城 → 通知」的主闭环。存储使用独立的临时 JSON
 * 数据文件（WISHBOX_DB_PATH），与本地开发数据互不影响；并显式开启模拟支付。
 */

const PORT = Number(process.env.E2E_PORT ?? 3100);
const BASE_URL = `http://127.0.0.1:${PORT}`;

// 每次运行使用独立的数据库文件，保证从空库开始（文件不存在即视为空库）。
const E2E_DB_PATH = path.resolve(process.cwd(), ".data", `e2e-${Date.now()}.json`);
process.env.E2E_DB_PATH = E2E_DB_PATH;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "off",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: `npm run build && npm run start -- -p ${PORT}`,
    url: BASE_URL,
    timeout: 180_000,
    reuseExistingServer: !process.env.CI,
    env: {
      WISHBOX_DB_PATH: E2E_DB_PATH,
      ALLOW_MOCK_PAYMENT: "true",
    },
  },
  globalTeardown: "./e2e/global-teardown.ts",
});
