import { getDb, newId, withTx } from "./db.ts";
import { fail } from "./errors.ts";
import { requireMember } from "./permissions.ts";
import { text } from "./validate.ts";

export interface CategoryView {
  id: string;
  name: string;
  icon: string;
  custom: boolean;
}

export function listCategories(userId: string, boxId: string): CategoryView[] {
  const db = getDb();
  requireMember(db, boxId, userId);
  return db.categories
    .filter((cat) => cat.boxId === null || cat.boxId === boxId)
    .map((cat) => ({ id: cat.id, name: cat.name, icon: cat.icon, custom: cat.boxId !== null }));
}

export function createCategory(userId: string, boxId: string, input: { name: unknown; icon?: unknown }): CategoryView {
  const name = text(input.name, "分类名称", 12, { min: 1 });
  const icon = text(input.icon, "分类图标", 4, { optional: true }) || "✳";
  return withTx((db) => {
    requireMember(db, boxId, userId);
    const exists = db.categories.some((cat) => (cat.boxId === null || cat.boxId === boxId) && cat.name === name);
    if (exists) fail("CONFLICT", "分类已存在。");
    const category = { id: newId(), boxId, name, icon };
    db.categories.push(category);
    return { id: category.id, name: category.name, icon: category.icon, custom: true };
  });
}
