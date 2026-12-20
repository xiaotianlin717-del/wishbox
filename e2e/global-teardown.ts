import fs from "node:fs";
import path from "node:path";

/**
 * 运行结束后清理本次 E2E 使用的临时数据文件（.data/e2e-*.json）。
 * 临时文件已被 .gitignore 忽略，这里仅做卫生清理。
 */
export default async function globalTeardown(): Promise<void> {
  const explicit = process.env.E2E_DB_PATH;
  if (explicit && fs.existsSync(explicit)) {
    fs.rmSync(explicit, { force: true });
  }
  const dir = path.resolve(process.cwd(), ".data");
  if (!fs.existsSync(dir)) return;
  for (const name of fs.readdirSync(dir)) {
    if (/^e2e-\d+\.json(\.\d+\.tmp)?$/.test(name)) {
      fs.rmSync(path.join(dir, name), { force: true });
    }
  }
}
