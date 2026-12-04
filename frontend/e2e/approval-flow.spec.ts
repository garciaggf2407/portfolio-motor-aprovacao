import { test, expect, APIRequestContext } from "@playwright/test";
import { execFileSync } from "node:child_process";
import path from "node:path";

const API_BASE = "http://localhost:3098";
const PASSWORD = "senha1234";

const TEST_DATABASE_URL =
  "postgresql://portfolio:portfolio_dev_local@localhost:5432/portfolio_motor_aprovacao_test?schema=public";

async function registerUser(request: APIRequestContext, role: string, email: string) {
  if (role === "SOLICITANTE") {
    const res = await request.post(`${API_BASE}/auth/register`, {
      data: { email, password: PASSWORD, name: `E2E ${role}` },
    });
    expect(res.ok()).toBeTruthy();
    return;
  }
  // A rota publica so cria SOLICITANTE: aprovador nasce direto no banco.
  execFileSync(
    "npx",
    ["ts-node", "--transpile-only", "scripts/create-user.ts", email, PASSWORD, `E2E ${role}`, role],
    {
      cwd: path.resolve(process.cwd(), "../backend"),
      env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
      shell: process.platform === "win32",
      stdio: "inherit",
    },
  );
}

test.describe("fluxo de aprovacao via UI real", () => {
  test("login -> criar solicitacao -> aprovar", async ({ page, request }) => {
    const suffix = Date.now();
    const solicitanteEmail = `e2e-solicitante-${suffix}@teste.com`;
    const aprovadorEmail = `e2e-aprovador-${suffix}@teste.com`;

    await registerUser(request, "SOLICITANTE", solicitanteEmail);
    await registerUser(request, "APROVADOR", aprovadorEmail);

    // Login como solicitante
    await page.goto("/login");
    await page.getByLabel("Email").fill(solicitanteEmail);
    await page.getByLabel("Senha").fill(PASSWORD);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    // Criar solicitacao
    await page.getByRole("link", { name: "Nova solicitação" }).click();
    await expect(page).toHaveURL(/\/requests\/new/);
    await page.getByLabel("Título").fill("Compra de licenca E2E");
    await page.getByLabel("Descrição").fill("Solicitacao criada pelo teste E2E");
    await page.getByRole("button", { name: "Enviar solicitação" }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    await expect(page.getByText("Compra de licenca E2E")).toBeVisible();
    await page.getByText("Compra de licenca E2E").click();
    const requestUrl = page.url();

    // Logout e login como aprovador
    await page.getByRole("button", { name: "Sair" }).click();
    await expect(page).toHaveURL(/\/login/);

    await page.getByLabel("Email").fill(aprovadorEmail);
    await page.getByLabel("Senha").fill(PASSWORD);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    // Ir direto para a solicitacao e aprovar
    await page.goto(requestUrl);
    await expect(page.getByRole("heading", { name: "Compra de licenca E2E" })).toBeVisible();
    await page.getByRole("button", { name: "Aprovar" }).click();

    await expect(page.locator(".status-badge")).toHaveText("APROVADO");

    // Timeline deve refletir as 2 transicoes, sem reload manual da pagina
    await expect(page.locator(".timeline li")).toHaveCount(2);
  });
});
