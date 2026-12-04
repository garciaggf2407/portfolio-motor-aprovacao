import { execFileSync } from "node:child_process";
import path from "node:path";

export const API_BASE = "http://localhost:3098";

const TEST_DATABASE_URL =
  "postgresql://portfolio:portfolio_dev_local@localhost:5432/portfolio_motor_aprovacao_test?schema=public";

// Roda um script de backend/scripts contra o banco de teste do E2E.
export function runBackendScript(script: string, args: string[] = []) {
  execFileSync("npx", ["ts-node", "--transpile-only", `scripts/${script}`, ...args], {
    cwd: path.resolve(process.cwd(), "../backend"),
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
    shell: process.platform === "win32",
    stdio: "inherit",
  });
}
