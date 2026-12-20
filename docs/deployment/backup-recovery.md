# 备份与恢复

## 本地原型（JSON 存储）

数据文件：`.data/db.json`（由 `WISHBOX_DB_PATH` 指定）。

- **备份**：直接复制该文件；建议按时间戳归档：`cp .data/db.json backup/db-$(date +%F-%H%M).json`。
- **恢复**：停服 → 用备份覆盖 `.data/db.json` → 启动。
- **重置**：删除 `.data/db.json` 后重启即回到种子状态。
- 写入为"临时文件 + rename"原子操作，正常运行中备份即可得到一致快照。

`scripts/` 未附带自动定时任务；如需可加系统级 cron 定时复制。

## 生产（PostgreSQL / Supabase）

- Supabase 提供每日自动备份（视套餐）；关键节点可手动导出：
  - `pg_dump "$DATABASE_URL" --no-owner --format=custom -f wishbox-$(date +%F).dump`
  - 恢复：`pg_restore --clean --no-owner -d "$DATABASE_URL" wishbox-YYYY-MM-DD.dump`
- **迁移回滚**：结构变更走 `supabase/migrations`，上线前在影子库演练；破坏性变更采用"加列/双写/回填/切换/删列"分阶段。
- **对象存储**：生产图片应存于 Supabase Storage / S3，随存储桶版本化或生命周期策略备份。
- **密钥**：`SUPABASE_SERVICE_ROLE_KEY`、支付密钥等通过平台密钥管理注入，不入库、不进 Git。

## 恢复演练建议

1. 定期在影子环境执行一次 `pg_restore` 并跑冒烟：注册 → 建盒 → 抽取 → 完成 → 纪念卡。
2. 校验 RLS 生效：用非成员身份查询他人愿望盒应返回空。
3. 记录 RPO/RTO 目标（建议：RPO ≤ 24h 自动备份，RTO ≤ 数小时）。

> 当前交付环境缺少云端授权，未执行真实备份/恢复演练；上述命令与流程待资源就绪后验证。
