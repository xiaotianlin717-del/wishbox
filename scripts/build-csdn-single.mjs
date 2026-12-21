/**
 * 将 CSDN 系列合并为「一篇」文章，输出 csdn-tutorials/合集-一篇发布.md。
 * 取 01-05 完整正文（H1→H2 降级），并附加 06-30 篇目概览表。
 *
 *   node scripts/build-csdn-single.mjs
 */
import fs from "node:fs";
import path from "node:path";

const OUT_DIR = path.resolve(process.cwd(), "csdn-tutorials");
const REPO = "https://github.com/xiaotianlin717-del/wishbox";

const fullParts = [
  "01-产品需求与商业化分析.md",
  "02-Next.js-全栈项目初始化.md",
  "03-TypeScript-工程规范.md",
  "04-原创品牌与-UI-组件系统.md",
  "05-PostgreSQL-数据库设计.md",
];

const overview = [
  ["06", "Supabase Auth 身份认证", "邮箱注册/登录、会话 Cookie、scrypt 哈希、找回密码与限流"],
  ["07", "RLS 权限控制", "行级安全策略、成员隔离、惊喜模式数据库层脱敏"],
  ["08", "愿望盒业务系统", "创建/编辑/归档、三种类型、成员上限、默认隐私与确认规则"],
  ["09", "多对多成员关系", "成员角色、所有者转移与退出约束、贡献统计"],
  ["10", "安全邀请令牌", "随机令牌仅存摘要、有效期/次数/撤销、事务内接受"],
  ["11", "二维码邀请系统", "邀请链接与二维码、接受页面、登录回跳"],
  ["12", "愿望 CRUD", "增删改、分类/优先级、收藏、搜索筛选、可见性"],
  ["13", "惊喜模式隐私设计", "抽取前全链路脱敏、双层保护、揭晓时机"],
  ["14", "随机抽取算法", "服务端等概率抽取、单一活跃愿望、公平性统计"],
  ["15", "PostgreSQL 事务与行级锁", "串行化隔离、SELECT FOR UPDATE、约束实现"],
  ["16", "幂等设计与并发控制", "Idempotency Key、并发抽取幂等、状态一致性"],
  ["17", "Supabase Realtime 实时同步", "私有频道、断线重连、事件去重、订阅生命周期"],
  ["18", "愿望状态机", "七种状态与合法迁移、撤回恢复、非法迁移处理"],
  ["19", "双方完成确认", "确认快照、提交者自动确认、成员退出忽略"],
  ["20", "私有文件存储", "上传白名单与大小限制、data URL 与对象存储"],
  ["21", "纪念卡片生成", "7 种主题、自动生成、主题切换持久化"],
  ["22", "Canvas 与 SVG 图片导出", "客户端 Canvas 绘制、高清 PNG 导出与下载"],
  ["23", "留言和通知系统", "留言 CRUD 与权限、站内通知、未读角标"],
  ["24", "商品和订单系统", "商品目录、幂等下单、模拟支付、权益发放"],
  ["25", "Web 安全测试", "越权/IDOR、CSP 与响应头、限流、输入校验"],
  ["26", "自动化测试", "node:test 17 项、Playwright 5 项、CI 集成"],
  ["27", "性能优化", "图片懒加载、代码分割、Core Web Vitals、动画性能"],
  ["28", "GitHub Actions", "lint/typecheck/test/build/E2E 流水线"],
  ["29", "在线部署", "Vercel+Supabase、环境变量、迁移、HTTPS"],
  ["30", "完整项目复现与技术总结", "全链路复现、遗留风险、后续扩展"],
];

// 只对代码围栏外的标题做降级，避免把 ``` 内的 # 注释误改
function demoteHeadings(md) {
  let inFence = false;
  return md
    .split("\n")
    .map((line) => {
      if (/^\s*```/.test(line)) {
        inFence = !inFence;
        return line;
      }
      if (inFence) return line;
      return line.replace(/^(#{1,4})\s/, (m, hashes) => "#".repeat(hashes.length + 1) + " ");
    })
    .join("\n");
}

const imagesMap = {
  "01-": "01-home.png",
  "02-": "02-register.png",
  "04-": "01-home.png",
  "05-": "04-create-box.png",
};

let body = "";
for (const file of fullParts) {
  const raw = fs.readFileSync(path.join(OUT_DIR, file), "utf8");
  const content = demoteHeadings(raw).trim();
  body += `\n\n${content}\n\n---\n`;
}

const overviewTable = [
  "## 六、其余篇目概览（06–30）",
  "",
  "> 完整系列共 30 篇，以上为前 5 篇的完整正文；其余篇目在仓库 `csdn-tutorials/` 中按篇提供，下表为各篇主题与要点。",
  "",
  "| 篇次 | 主题 | 核心要点 |",
  "| :--- | :--- | :--- |",
  ...overview.map(([n, t, d]) => `| ${n} | ${t} | ${d} |`),
  "",
].join("\n");

const hero = `# WishBox 全栈实战：从 0 到 1 构建「愿望交换盒」（附 30 篇完整路线图）

> 配套开源仓库：${REPO}
> 技术栈：Next.js 16 + React 19 + TypeScript + Tailwind CSS 4 + PostgreSQL/Supabase + Playwright

![首页](${REPO.replace("github.com", "raw.githubusercontent.com")}/master/csdn-tutorials/assets/01-home.png)

本文是 WishBox 全栈项目的完整实战总结，覆盖产品设计、工程初始化、数据库设计、权限与隐私、随机抽取、事务与幂等、纪念卡片与导出、商城订单、安全测试、自动化测试与部署。文末附 30 篇系列教程的完整路线图与各篇要点。

---

## 目录

1. 产品需求与商业化分析
2. Next.js 全栈项目初始化
3. TypeScript 工程规范
4. 原创品牌与 UI 组件系统
5. PostgreSQL 数据库设计
6. 其余篇目概览（06–30）

`;

const out =
  hero +
  body.replace(/^## 01 ·/, "## 一、") +
  "\n" +
  overviewTable;

fs.writeFileSync(path.join(OUT_DIR, "合集-一篇发布.md"), out, "utf8");
console.log("wrote csdn-tutorials/合集-一篇发布.md, length:", out.length);
