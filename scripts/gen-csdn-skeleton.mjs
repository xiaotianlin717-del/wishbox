/**
 * 批量生成 CSDN 系列教程第 06-30 篇的 Markdown 骨架文件。
 *
 * 每篇包含标准章节：学习目标、技术背景、原理说明、架构图、对应文件路径、
 * 实际核心代码、代码解释、运行命令、测试方法、实际运行结果、常见问题。
 * 06-30 篇为骨架（正文留待补充），01-05 篇为完整正文，已单独手写。
 *
 *   node scripts/gen-csdn-skeleton.mjs
 */
import fs from "node:fs";
import path from "node:path";

const REPO = "https://github.com/xiaotianlin717-del/wishbox";
const RAW = `${REPO.replace("github.com", "raw.githubusercontent.com")}/master`;
const OUT = path.resolve(process.cwd(), "csdn-tutorials");

/** @type {{n:string,title:string,slug:string,sources:string[],shots:string[],goals:string[]}[]} */
const entries = [
  { n: "06", title: "Supabase Auth 身份认证", slug: "06-Supabase-Auth-身份认证", sources: ["lib/server/auth.ts", "lib/server/session.ts", "app/api/v1/auth/register/route.ts", "components/auth/auth-forms.tsx"], shots: ["02-register.png"], goals: ["邮箱注册/登录与会话 Cookie 的建立", "scrypt 密码哈希与登录校验", "找回密码、邮箱验证令牌与速率限制"] },
  { n: "07", title: "RLS 权限控制", slug: "07-RLS-权限控制", sources: ["supabase/migrations/0001_init.sql", "lib/server/permissions.ts"], shots: [], goals: ["行级安全策略(RLS)的作用与写法", "成员隔离与角色权限的实现", "惊喜模式在数据库层的脱敏策略"] },
  { n: "08", title: "愿望盒业务系统", slug: "08-愿望盒业务系统", sources: ["lib/server/boxes.ts", "app/api/v1/boxes/route.ts", "components/box/create-box-form.tsx"], shots: ["04-create-box.png", "05-box.png"], goals: ["创建/编辑/归档愿望盒", "情侣/友情/家庭三种类型与成员上限", "默认隐私模式与完成确认规则"] },
  { n: "09", title: "多对多成员关系", slug: "09-多对多成员关系", sources: ["lib/server/boxes.ts", "app/(app)/boxes/[id]/members/page.tsx"], shots: ["03-dashboard.png"], goals: ["成员表 N:M 关系与角色模型", "所有者转移与退出约束", "成员贡献统计"] },
  { n: "10", title: "安全邀请令牌", slug: "10-安全邀请令牌", sources: ["lib/server/invitations.ts", "app/api/v1/invitations/route.ts"], shots: [], goals: ["256 位随机令牌仅存摘要", "有效期、使用次数与撤销", "事务内接受与容量校验"] },
  { n: "11", title: "二维码邀请系统", slug: "11-二维码邀请系统", sources: ["components/app/qr-code.tsx", "app/invite/[token]/page.tsx"], shots: [], goals: ["邀请链接与二维码生成", "邀请接受页面与登录回跳", "二维码渲染与复制"] },
  { n: "12", title: "愿望 CRUD", slug: "12-愿望-CRUD", sources: ["lib/server/wishes.ts", "app/api/v1/wishes/route.ts", "components/box/wish-create-form.tsx"], shots: ["05-box.png"], goals: ["愿望增删改与分类/优先级", "收藏与搜索筛选", "惊喜与公开可见性"] },
  { n: "13", title: "惊喜模式隐私设计", slug: "13-惊喜模式隐私设计", sources: ["lib/server/privacy.ts", "docs/security/privacy-design.md"], shots: [], goals: ["抽取前全链路脱敏的范围", "接口层与服务层双重保护", "抽取后揭晓时机"] },
  { n: "14", title: "随机抽取算法", slug: "14-随机抽取算法", sources: ["lib/server/draws.ts", "docs/architecture/transaction-design.md"], shots: ["06-draw.png"], goals: ["服务端等概率抽取实现", "候选集合与单一活跃愿望", "公平性统计测试"] },
  { n: "15", title: "PostgreSQL 事务与行级锁", slug: "15-PostgreSQL-事务与行级锁", sources: ["lib/server/db.ts", "supabase/migrations/0001_init.sql"], shots: [], goals: ["串行化隔离与 SELECT FOR UPDATE", "本地同步事务等价串行化", "单一活跃愿望的约束实现"] },
  { n: "16", title: "幂等设计与并发控制", slug: "16-幂等设计与并发控制", sources: ["lib/server/draws.ts", "lib/server/commerce.ts", "tests/backend.test.mjs"], shots: [], goals: ["Idempotency Key 的设计", "并发抽取幂等与状态一致性", "重复下单/重复提交拦截"] },
  { n: "17", title: "Supabase Realtime 实时同步", slug: "17-Supabase-Realtime-实时同步", sources: ["lib/server/notify.ts"], shots: [], goals: ["私有频道订阅机制", "断线重连与事件去重", "订阅/取消订阅生命周期"] },
  { n: "18", title: "愿望状态机", slug: "18-愿望状态机", sources: ["lib/server/wishes.ts", "docs/architecture/transaction-design.md"], shots: [], goals: ["愿望七种状态与合法迁移", "开始/跳过/完成/撤回的状态流转", "非法迁移的错误处理"] },
  { n: "19", title: "双方完成确认", slug: "19-双方完成确认", sources: ["lib/server/completions.ts", "app/api/v1/completions/[id]/confirm/route.ts", "components/box/confirm-panel.tsx"], shots: ["07-memory.png"], goals: ["确认规则快照(全员/创建者/人数)", "提交者自动确认与撤回", "成员退出自动忽略"] },
  { n: "20", title: "私有文件存储", slug: "20-私有文件存储", sources: ["lib/server/completions.ts", "components/box/completion-form.tsx"], shots: [], goals: ["图片上传白名单与大小限制", "data URL 与生产对象存储", "照片与完成记录绑定"] },
  { n: "21", title: "纪念卡片生成", slug: "21-纪念卡片生成", sources: ["components/memory/memory-card-view.tsx", "lib/server/memories.ts", "app/(app)/memories/[id]/page.tsx"], shots: ["07-memory.png"], goals: ["7 种主题与卡片预览", "完成确认后自动生成", "主题切换与持久化"] },
  { n: "22", title: "Canvas 与 SVG 图片导出", slug: "22-Canvas-与-SVG-图片导出", sources: ["components/memory/memory-card-view.tsx"], shots: ["07-memory.png"], goals: ["客户端 Canvas 绘制 900x1200", "高清 PNG 导出与下载", "图片加载与占位处理"] },
  { n: "23", title: "留言和通知系统", slug: "23-留言和通知系统", sources: ["components/box/comment-thread.tsx", "lib/server/notifications.ts", "lib/server/comments.ts"], shots: [], goals: ["留言 CRUD 与权限", "站内通知与未读角标", "事件驱动的通知写入"] },
  { n: "24", title: "商品和订单系统", slug: "24-商品和订单系统", sources: ["lib/server/commerce.ts", "app/api/v1/orders/[id]/pay/route.ts", "app/(app)/shop/page.tsx"], shots: ["08-shop.png"], goals: ["商品目录与幂等下单", "受控模拟支付与生产关闭", "权益发放与订单记录"] },
  { n: "25", title: "Web 安全测试", slug: "25-Web-安全测试", sources: ["docs/security/security-checklist.md", "tests/backend.test.mjs"], shots: [], goals: ["越权/IDOR 与成员隔离测试", "CSP、安全响应头与限流", "输入校验与令牌安全"] },
  { n: "26", title: "自动化测试", slug: "26-自动化测试", sources: ["tests/backend.test.mjs", "e2e/wishbox.spec.ts", "playwright.config.ts"], shots: [], goals: ["node:test 单元/集成测试 17 项", "Playwright 端到端 5 项", "CI 集成与报告产物"] },
  { n: "27", title: "性能优化", slug: "27-性能优化", sources: ["next.config.ts", "app/globals.css"], shots: [], goals: ["图片懒加载与代码分割", "Core Web Vitals 关注点", "动画与渲染性能"] },
  { n: "28", title: "GitHub Actions", slug: "28-GitHub-Actions", sources: [".github/workflows/ci.yml"], shots: [], goals: ["lint/typecheck/test/build 流水线", "E2E 作业与浏览器安装", "失败上传报告物"] },
  { n: "29", title: "在线部署", slug: "29-在线部署", sources: ["docs/deployment/production.md", "docs/deployment/local-setup.md", ".env.example"], shots: [], goals: ["Vercel + Supabase 部署步骤", "环境变量与数据库迁移", "HTTPS/CSP 与生产默认关闭模拟支付"] },
  { n: "30", title: "完整项目复现与技术总结", slug: "30-完整项目复现与技术总结", sources: ["README.md", "docs/delivery-report-v4.md"], shots: [], goals: ["全链路复现步骤", "遗留风险与诚实差距", "后续扩展方向"] },
];

function goalsBlock(goals) {
  return goals.map((g, i) => `${i + 1}. ${g}；`).join("\n");
}

function sourcesTable(sources) {
  return ["| 文件 | 用途 |", "| :--- | :--- |", ...sources.map((s) => `| \`${s}\` | <!-- 待补充：用途说明 --> |`)].join("\n");
}

function shotsBlock(shots) {
  if (!shots.length) return "<!-- 待补充：运行截图（可从 assets/ 选择或补充） -->";
  return shots
    .map((s) => `![运行截图](${RAW}/csdn-tutorials/assets/${s})`)
    .join("\n\n");
}

function build(entry) {
  const firstSource = entry.sources[0];
  return `# ${entry.n} · ${entry.title}

> 所属系列：WishBox V4.0 CSDN 全栈复现教程（共 30 篇）  
> 配套仓库：${REPO}

---

## 一、学习目标

${goalsBlock(entry.goals)}

---

## 二、技术背景

<!-- 待补充：该技术点在本项目中的背景与选型理由 -->

---

## 三、原理说明

<!-- 待补充：核心原理、关键流程与设计取舍 -->

---

## 四、架构图

\`\`\`
<!-- 待补充：文本架构图或 Mermaid -->
\`\`\`

---

## 五、对应文件路径

${sourcesTable(entry.sources)}

---

## 六、实际核心代码

\`\`\`ts
// 待补充：粘贴 ${firstSource} 中的关键代码片段
\`\`\`

---

## 七、代码解释

<!-- 待补充：逐段解释第六节的核心代码 -->

---

## 八、运行命令

\`\`\`bash
npm install
npm run dev          # http://localhost:3000
npm run lint && npm run typecheck && npm test && npm run build
\`\`\`

---

## 九、测试方法

| 测试项 | 方法 | 预期结果 |
| :--- | :--- | :--- |
| <!-- 待补充 --> | <!-- 操作步骤 --> | <!-- 预期结果 --> |

---

## 十、实际运行结果

${shotsBlock(entry.shots)}

---

## 十一、常见问题

| 问题 | 解答 |
| :--- | :--- |
| <!-- 待补充 --> | <!-- 解答 --> |

---

> 本文配套源码：${entry.sources.map((s) => `\`${s}\``).join("、")}。完整仓库：${REPO}
`;
}

let count = 0;
for (const entry of entries) {
  const file = path.join(OUT, `${entry.slug}.md`);
  fs.writeFileSync(file, build(entry), "utf8");
  count += 1;
}
console.log(`generated ${count} skeleton files in ${OUT}`);
