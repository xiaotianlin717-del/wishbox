# 事务、并发、幂等与随机公平

## 1. 本地事务模型（lib/server/db.ts）

```ts
withTx(fn) {
  const draft = structuredClone(current); // 深拷贝，隔离未提交修改
  const result = fn(draft);               // 回调内**禁止 await**（同步执行）
  persistAtomic(draft);                   // 写临时文件 → renameSync 原子替换
  globals.__wishboxDb = draft;            // 切换为新快照
  return result;                          // 抛错则丢弃 draft，相当于回滚
}
```

- **原子性**：先写 `.data/db.json.<pid>.tmp` 再 `renameSync`，进程崩溃也不会留下半截文件。
- **隔离/串行化**：Node 单线程 + 回调内纯同步，任何两个事务在事件循环上不可能交错，等价于串行化隔离。
- **回滚**：回调抛出 `AppError` 时草稿被丢弃、旧快照保持不变。

生产等价：PostgreSQL 事务 + 行锁（见下），语义一致。

## 2. 关键写路径的事务边界

| 场景 | 事务内完成的事 |
| --- | --- |
| 创建愿望盒 | 建盒 + 写入 owner 成员 + 活动记录（原子，杜绝"有盒无 owner"） |
| 接受邀请 | 校验令牌(哈希/未撤销/未过期/次数) + 校验盒状态 + **容量校验** + 写成员 + `uses+1` + 通知 + 活动（幂等：已是成员则直接返回） |
| 随机抽取 | 幂等命中检查 → 单一活跃愿望检查 → 情侣首抽规则 → 等概率选一 → 写 draw + 置 `selected` + 通知 + 活动 |
| 提交完成 | 校验状态 `in_progress` → 计算**确认成员快照** → 写 completion + 提交者确认 + 置 `awaiting_confirmation` → 若无需他人确认则即时结算 |
| 确认完成 | 追加确认 → 结算（全员确认则置 `completed` + 生成纪念卡 + 通知/活动），幂等 |
| 下单/支付 | 幂等下单 → 支付成功后发放权益（`唯一(user,product)` 去重） |

## 3. 幂等

- **抽取**：客户端每次点击生成 `Idempotency-Key`（UUID），服务端以 `(boxId, drawnBy, key)` 去重；重放返回既有结果且**不再改变状态**。生产用 `unique (box_id, drawn_by, idempotency_key)`。
- **下单**：`unique(user_id, idempotency_key)`；同键不同商品返回 `IDEMPOTENCY_CONFLICT`。
- **接受邀请**：已是成员直接返回 `alreadyMember: true`，不消耗使用次数。
- **确认完成**：重复确认幂等返回 `confirmed`。

## 4. 并发与一致性约束

- **单一活跃愿望**：同一愿望盒同时最多一条 `selected/in_progress/awaiting_confirmation`；本地在事务内检查，生产用部分唯一索引 `wishes_one_active_idx`。
- **成员上限**：加入时在事务内校验，避免并发超员；生产在 `accept_invitation` RPC 中对 `wish_boxes` 行 `for update` 串行化。
- **确认期间成员退出**：确认快照中的成员若已离开，结算时自动忽略其要求（`stillMember` 过滤），不会卡死完成流程。
- **所有权转移**：必须先转移再退出（所有者不能在有其他成员时直接离开）。

## 5. 随机公平

- 抽取候选为愿望盒内**全部 `pending` 愿望**，与优先级无关（优先级仅展示）。
- `pickUniform` 使用 `crypto.randomInt` 生成 `[0,1)` 均匀数，`index = floor(r * n)`，每个候选落入等长区间 → **严格等概率**。
- 单元测试用确定性 `random` 源验证：4 个候选、4000 次边界映射，各命中 1000 次。
- 生产 RPC 使用 `order by random() limit 1`（PostgreSQL 均匀采样）。

## 6. 测试证据

`tests/backend.test.mjs` 覆盖：事务原子性（建盒 + owner）、接受邀请幂等与容量、抽取幂等与活跃拦截、等概率分布、完成双方确认与纪念卡生成、撤回恢复、订单幂等与生产支付开关等 13 项集成用例。
