import { test, expect, type Page } from "@playwright/test";

/**
 * WishBox 端到端（E2E）冒烟测试。
 *
 * 覆盖真实浏览器闭环：注册 → 建盒 → 放入愿望 → 随机抽取 → 开始完成 →
 * 提交完成 → 自动确认生成纪念卡 → 生成分享链接 → 导出 PNG → 通知，
 * 以及主题商店的模拟支付下单与表单校验。所有用例通过独立的唯一邮箱注册，
 * 互不共享账号数据；底层存储为每次运行新建的临时 JSON 文件。
 */

let counter = 0;
function uniqueEmail(): string {
  counter += 1;
  return `e2e-${Date.now()}-${counter}-${Math.floor(Math.random() * 1_000_000)}@example.com`;
}

async function register(page: Page, nickname = "测试用户", password = "password123"): Promise<{ email: string }> {
  const email = uniqueEmail();
  await page.goto("/register");
  await page.fill("#reg-nickname", nickname);
  await page.fill("#reg-email", email);
  await page.fill("#reg-password", password);
  await page.getByRole("button", { name: "创建账号" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByRole("heading", { name: new RegExp(`你好，${nickname}`) })).toBeVisible();
  return { email };
}

async function createFamilyBox(page: Page, name: string): Promise<string> {
  await page.goto("/boxes/new");
  await page.fill("#box-name", name);
  await page.getByRole("radio", { name: /家庭愿望盒/ }).check();
  await page.getByRole("button", { name: "创建愿望盒" }).click();
  await expect(page).toHaveURL(/\/boxes\/[0-9a-f-]{36}$/);
  const boxId = page.url().split("/boxes/")[1];
  await expect(page.getByRole("heading", { name })).toBeVisible();
  return boxId;
}

async function addWish(page: Page, title: string): Promise<void> {
  await page.fill("#wish-title", title);
  await page.getByRole("button", { name: "放进盒子" }).click();
  // 列表刷新后新愿望应出现在盒子里
  await expect(page.locator(".list-row-title", { hasText: title })).toBeVisible();
}

test("首页可访问，并从注册创建账号进入控制台", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("装进一个");
  await page.getByRole("link", { name: /开始使用 WishBox/ }).first().click();
  await expect(page).toHaveURL(/\/register/);

  await page.fill("#reg-nickname", "首页访客");
  await page.fill("#reg-email", uniqueEmail());
  await page.fill("#reg-password", "password123");
  await page.getByRole("button", { name: "创建账号" }).click();

  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByRole("heading", { name: "你好，首页访客" })).toBeVisible();
});

test("注册 → 建盒 → 加愿 → 抽取 → 完成 → 纪念卡 → 分享 → 通知 全链路", async ({ page, browser }) => {
  await register(page, "闭环用户");

  const wishTitle = `一起去看海-${Date.now()}`;
  const boxName = `周末清单-${Date.now()}`;
  const boxId = await createFamilyBox(page, boxName);

  await addWish(page, wishTitle);

  // 抽取：等概率随机，选中后展示「开始完成」
  await page.goto(`/boxes/${boxId}/draw`);
  await page.getByRole("button", { name: /随机抽取一张/ }).click();
  const startButton = page.getByRole("button", { name: /开始完成/ });
  await expect(startButton).toBeVisible({ timeout: 15_000 });
  await startButton.click();

  // 进入愿望详情后开始完成并提交
  await expect(page).toHaveURL(new RegExp(`/boxes/${boxId}/wishes/[0-9a-f-]{36}$`));
  await page.getByRole("link", { name: /完成并提交/ }).click();
  await expect(page).toHaveURL(/\/complete$/);

  const completionText = "在海边看到了很漂亮的日落，风很大但很开心。";
  await page.fill("#completion-desc", completionText);
  await page.getByRole("button", { name: "提交完成申请" }).click();

  // 单人盒：提交即视为全员确认，自动生成纪念卡
  await expect(page).toHaveURL(/\/completions\/[0-9a-f-]{36}$/);
  await expect(page.getByText("已确认完成")).toBeVisible();

  await page.getByRole("link", { name: /查看纪念卡片/ }).click();
  await expect(page).toHaveURL(/\/memories\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { name: "纪念卡片" })).toBeVisible();
  await expect(page.locator(".mc-title")).toHaveText(wishTitle);

  // 生成分享链接
  await page.getByRole("button", { name: "生成分享链接" }).click();
  const shareInput = page.getByLabel("分享链接");
  await expect(shareInput).toBeVisible();
  const shareUrl = await shareInput.inputValue();
  expect(shareUrl).toMatch(/\/share\/[^/]+$/);

  // 导出高清 PNG（触发浏览器下载）
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "导出高清 PNG" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^wishbox-memory-.*\.png$/);

  // 分享页在未登录的独立上下文中可只读查看
  const publicContext = await browser.newContext();
  const publicPage = await publicContext.newPage();
  await publicPage.goto(shareUrl);
  await expect(publicPage.locator(".mc-title")).toHaveText(wishTitle);
  await expect(publicPage.getByText("一段被 WishBox 收藏的回忆")).toBeVisible();
  await publicContext.close();

  // 完成纪念卡后会产生通知
  await page.goto("/notifications");
  await expect(page.getByRole("heading", { name: "通知中心" })).toBeVisible();
  await expect(page.locator(".list-row-title", { hasText: /纪念卡片/ }).first()).toBeVisible();
});

test("主题商店：模拟支付下单并发放权益", async ({ page }) => {
  await register(page, "购物用户");

  await page.goto("/shop");
  await expect(page.getByRole("heading", { name: "主题商店" })).toBeVisible();

  // 购买第一个未拥有的商品
  await page.getByRole("button", { name: /购买 · / }).first().click();

  // 跳转到订单页，显示已支付并已发放权益
  await expect(page).toHaveURL(/\/orders/);
  await expect(page.getByRole("heading", { name: "我的订单" })).toBeVisible();
  await expect(page.getByText("权益已发放").first()).toBeVisible();

  // 商店中对应商品变为「已拥有」
  await page.goto("/shop");
  await expect(page.getByText("已拥有").first()).toBeVisible();
});

test("表单校验：过短密码注册会被服务端拒绝并提示错误", async ({ page }) => {
  await page.goto("/register");
  await page.fill("#reg-nickname", "校验用户");
  await page.fill("#reg-email", uniqueEmail());
  await page.fill("#reg-password", "123");
  await page.getByRole("button", { name: "创建账号" }).click();

  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page).toHaveURL(/\/register/);
});

test("退出登录后回到首页", async ({ page }) => {
  await register(page, "登出用户");
  await page.getByRole("button", { name: /退出登录/ }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("装进一个");
});
