# 03 · TypeScript 工程规范

> 所属系列：WishBox V4.0 CSDN 全栈复现教程（共 30 篇）  
> 配套仓库：https://github.com/xiaotianlin717-del/wishbox

---

## 一、学习目标

1. 掌握严格模式（`strict: true`）下的类型建模；
2. 学会用领域类型（User、WishBox、Wish 等）约束全链路；
3. 理解统一错误处理（`AppError`）与输入校验（`validate.ts`）；
4. 掌握前后端共享类型与服务端/客户端边界划分。

---

## 二、技术背景

WishBox 是 TypeScript 全栈项目，领域层 `lib/server/db.ts` 定义了 23 个实体类型。接口层与页面层均复用这些类型，避免「接口与前端各自定义一份」导致的不一致。

---

## 三、原理说明

- **单一事实来源**：所有实体类型集中在 `lib/server/db.ts`，接口返回 `toView()` 投影视图，页面直接消费视图类型。
- **错误即类型**：用 `AppError`（含 `code`/`message`/`status`）统一抛出业务错误，接口层捕获后转成 `{ error: { code, message } }`。
- **输入即校验**：`validate.ts` 提供 `text()`、`oneOf()`、`int()` 等函数，在进入事务前完成校验，失败抛 `VALIDATION_ERROR`。

---

## 四、架构图

```
lib/server/
 ├─ db.ts          # 实体类型 + 存储 + 事务（单一事实来源）
 ├─ errors.ts      # AppError 与统一错误码
 ├─ validate.ts    # 文本/枚举/整数/邮箱校验
 ├─ permissions.ts # 成员角色与权限
 └─ <业务>.ts      # auth/boxes/wishes/...
app/api/v1/*/route.ts  # 捕获 AppError → JSON 错误体
```

---

## 五、对应文件路径

| 文件 | 用途 |
| :--- | :--- |
| `lib/server/db.ts` | 实体类型定义与存储 |
| `lib/server/errors.ts` | 统一错误 |
| `lib/server/validate.ts` | 输入校验 |
| `lib/server/permissions.ts` | 权限校验 |
| `tsconfig.json` | 严格模式配置 |

---

## 六、实际核心代码

### 6.1 严格模式（tsconfig.json 关键项）

```json
{
  "compilerOptions": {
    "strict": true,
    "noEmit": true,
    "allowImportingTsExtensions": true,
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "paths": { "@/*": ["./*"] }
  }
}
```

### 6.2 统一错误（lib/server/errors.ts）

```ts
export type ErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "RESOURCE_NOT_FOUND"
  | "CONFLICT"
  | "INVALID_STATE_TRANSITION"
  | "RATE_LIMITED";

export class AppError extends Error {
  constructor(
    public readonly code: ErrorCode,
    message: string,
    public readonly status: number = 400,
  ) {
    super(message);
  }
}

export function fail(code: ErrorCode, message: string, status?: number): never {
  throw new AppError(code, message, status);
}
```

### 6.3 输入校验（lib/server/validate.ts 片段）

```ts
export function text(value: unknown, field: string, max: number, opts?: { min?: number }): string {
  if (typeof value !== "string") fail("VALIDATION_ERROR", `${field}格式不正确。`);
  const trimmed = value.trim();
  const min = opts?.min ?? 1;
  if (trimmed.length < min) fail("VALIDATION_ERROR", `${field}不能为空。`);
  if (trimmed.length > max) fail("VALIDATION_ERROR", `${field}过长（最多 ${max} 字）。`);
  return trimmed;
}

export function oneOf<T extends string>(value: unknown, field: string, allowed: readonly T[]): T {
  if (typeof value !== "string" || !allowed.includes(value as T)) {
    fail("VALIDATION_ERROR", `${field}取值不合法。`);
  }
  return value as T;
}
```

### 6.4 接口层统一错误响应（任意 route.ts）

```ts
export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    const body = await request.json();
    const data = createBox(user.id, body);
    return Response.json({ data });
  } catch (error) {
    return errorResponse(error); // 内部把 AppError 转成 { error: { code, message } }
  }
}
```

---

## 七、代码解释

- `AppError.status` 让业务错误携带 HTTP 状态码，`errorResponse()` 统一序列化，前端可只处理一种错误结构。
- `text()` 同时校验类型、空值与最大长度；`oneOf()` 限定枚举，避免非法状态写入。
- 所有实体类型只定义一次，视图（View）类型由 `toView()` 由实体投影而来，保证读取一致性。

---

## 八、运行命令

```bash
npm run typecheck    # tsc --noEmit
npm run lint
npm test             # 含 validate/错误码相关用例
```

---

## 九、测试方法

| 测试项 | 方法 | 预期结果 |
| :--- | :--- | :--- |
| 类型检查 | `npm run typecheck` | 0 错误 |
| 非法输入 | 向接口发送空标题愿望 | 返回 `VALIDATION_ERROR` |
| 非法枚举 | 创建类型为 `xxx` 的愿望盒 | 返回 `VALIDATION_ERROR` |

---

## 十、实际运行结果

`npm run typecheck` 输出：

```
> tsc --noEmit
（无输出，退出码 0）
```

接口错误响应示例：

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "愿望标题不能为空。" } }
```

---

## 十一、常见问题

| 问题 | 解答 |
| :--- | :--- |
| 为什么用 `.ts` 扩展导入？ | 让 Node 24 测试器与 Turbopack 都能直接解析，无需单独编译领域层。 |
| 视图类型和实体类型的区别？ | 实体是持久化结构；视图是接口/页面需要的投影（可能含昵称、成员状态等拼接字段）。 |
| 错误码是否可扩展？ | 可，在 `ErrorCode` 联合类型中新增并在 `fail()` 调用处使用。 |

---

> 本文配套源码：`lib/server/db.ts`、`errors.ts`、`validate.ts`、`permissions.ts`。完整仓库：https://github.com/xiaotianlin717-del/wishbox
