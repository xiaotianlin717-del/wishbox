/**
 * 生成 README 使用的产品运行截图。
 *
 * 依赖本地开发服务器运行在 http://localhost:3000（先 `npm run dev`）。
 * 使用已安装的 Chromium 驱动真实浏览器，走一遍「注册 → 建盒 → 加愿 → 抽取 →
 * 完成 → 纪念卡」流程，并把关键页面截图保存到 docs/screenshots/。
 *
 *   node scripts/capture-screenshots.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const BASE = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const OUT_DIR = path.resolve(process.cwd(), "docs", "screenshots");

const stamp = Date.now();
const email = `shot-${stamp}@example.com`;
const password = "password123";
const nickname = "林小满";
const boxName = "我们的周末清单";
const wishes = ["一起去看一次日出", "学着做一顿双人晚餐", "把喜欢的歌分享给对方"];

function log(...args) {
  console.log("•", ...args);
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1280, height: 820 },
    deviceScaleFactor: 2,
    locale: "zh-CN",
  });
  const page = await context.newPage();
  page.setDefaultTimeout(30_000);

  const shot = async (name, opts = {}) => {
    const file = path.join(OUT_DIR, name);
    await page.screenshot({ path: file, ...opts });
    log("saved", name);
  };

  // 1. 首页
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await shot("01-home.png");

  // 2. 注册页（先截图，再注册）
  await page.goto(BASE + "/register", { waitUntil: "networkidle" });
  await page.fill("#reg-nickname", nickname);
  await page.fill("#reg-email", email);
  await page.fill("#reg-password", password);
  await shot("02-register.png");

  // 注册并进入控制台
  await page.getByRole("button", { name: "创建账号" }).click();
  await page.waitForURL(/\/dashboard/, { timeout: 30_000 });
  await page.waitForLoadState("networkidle");
  await shot("03-dashboard.png");

  // 3. 创建愿望盒表单（家庭盒，单人可完整演示抽取闭环）
  await page.goto(BASE + "/boxes/new", { waitUntil: "networkidle" });
  await page.fill("#box-name", boxName);
  await page.fill("#box-desc", "把想一起做的小事，都轻轻放进这个盒子里。");
  await page.getByRole("radio", { name: /家庭愿望盒/ }).check();
  await shot("04-create-box.png", { fullPage: true });

  await page.getByRole("button", { name: "创建愿望盒" }).click();
  await page.waitForURL(/\/boxes\/[0-9a-f-]{36}$/, { timeout: 30_000 });
  const boxId = page.url().split("/boxes/")[1];
  await page.waitForLoadState("networkidle");

  // 4. 向盒子添加愿望
  for (const title of wishes) {
    await page.fill("#wish-title", title);
    await page.getByRole("button", { name: "放进盒子" }).click();
    await page.waitForTimeout(600);
  }
  await page.waitForLoadState("networkidle");
  await shot("05-box.png");

  // 5. 抽取并揭晓（等翻牌动画）
  await page.goto(`${BASE}/boxes/${boxId}/draw`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /随机抽取一张/ }).click();
  await page.waitForSelector(".draw-app-card.flipped", { timeout: 30_000 });
  await page.waitForTimeout(900);
  await shot("06-draw.png");

  // 6. 开始完成 → 提交完成
  const startBtn = page.getByRole("button", { name: /开始完成/ });
  if (await startBtn.count()) {
    await startBtn.first().click();
    await page.waitForURL(new RegExp(`/boxes/${boxId}/wishes/`), { timeout: 30_000 });
    await page.getByRole("link", { name: /完成并提交/ }).click();
    await page.waitForURL(/\/complete$/, { timeout: 30_000 });
    await page.fill("#completion-desc", "在海边等到了很漂亮的日出，海风很大，但那一刻特别开心。");
    await page.getByRole("button", { name: "提交完成申请" }).click();
    await page.waitForURL(/\/completions\/[0-9a-f-]{36}$/, { timeout: 30_000 });

    // 单人盒自动确认 → 纪念卡片
    const memoryLink = page.getByRole("link", { name: /查看纪念卡片/ });
    if (await memoryLink.count()) {
      await memoryLink.click();
      await page.waitForURL(/\/memories\/[0-9a-f-]{36}$/, { timeout: 30_000 });
      await page.waitForLoadState("networkidle");
      await shot("07-memory.png");
    }
  }

  // 7. 主题商店
  await page.goto(BASE + "/shop", { waitUntil: "networkidle" });
  await shot("08-shop.png", { fullPage: true });

  await browser.close();
  log("done →", OUT_DIR);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
