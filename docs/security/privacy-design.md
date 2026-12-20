# 隐私设计：惊喜模式的全链路脱敏

## 威胁

在"惊喜模式"下，用户 A 放入的愿望本意是给对方 B 一个惊喜。若任何读取入口（列表/详情/搜索/统计/时间轴/通知/接口直读）在抽取前暴露标题、描述、分类、封面或作者，惊喜即被破坏。这是本产品的核心隐私承诺。

## 判定规则

一个愿望对某用户"可见（明文）"当且仅当：

```
是该愿望盒成员
  AND ( 可见性为 public
        OR 我是创建者
        OR 愿望状态 != pending )   // 已被抽取/进行中/完成等 -> 已揭晓
```

否则视为"隐藏"。

## 落地位置（服务端唯一真源）

`lib/server/privacy.ts`：

- `isWishRevealedTo(wish, viewerId)` 返回布尔；
- `serializeWish(wish, viewerId)` 在隐藏时返回脱敏对象：
  - `title = "一份还没被抽到的惊喜"`
  - `description = ""`、`category = ""`、`cover = ""`、`createdBy = null`
  - 保留 `id/boxId/status/visibility/createdAt`（用于列出"有 N 个待抽取"而不泄露内容）。

所有读取路径都经过它：

| 入口 | 处理 |
| --- | --- |
| 愿望列表/详情 `wishes.ts` | `toDetail → serializeWish` |
| 搜索 | 在脱敏后进行，隐藏愿望不可被标题命中 |
| 收藏 | 隐藏时禁止收藏（`FORBIDDEN`） |
| 留言 | 隐藏时不可读取/新增（`FORBIDDEN` / 返回空） |
| 时间轴 `timeline.ts` | 隐藏愿望的事件只展示占位标题、`category=null`，按分类筛选时自动排除 |
| 统计 `stats.ts` | 分类分布仅统计已揭晓愿望；隐藏数单独以"惊喜中"计数 |
| 通知 `notify.ts` | 创建惊喜愿望的通知文案不含标题（"偷偷放进了一份神秘惊喜"）；抽到后才写具体标题 |
| 抽取 `draws.ts` | 选中瞬间置 `status=selected`，随后序列化即明文 |

## 测试证据

`tests/backend.test.mjs` 的 "surprise privacy" 用例断言：

- B 读 A 的惊喜愿望：`hidden=true`、标题为占位、描述/分类为空、创建者为 null；
- B 搜索"惊喜"命中 0 条；
- B 收藏 / 留言被拒；
- 抽取后 B 再读：`hidden=false`，标题可见。

## 生产一致性

`supabase/migrations/0001_init.sql` 的 `can_view_wish()` + `wishes` 读取策略在**数据库层**强制同一规则，防止新增查询入口（如未来接入 Realtime/BI）绕过服务层造成泄露。
