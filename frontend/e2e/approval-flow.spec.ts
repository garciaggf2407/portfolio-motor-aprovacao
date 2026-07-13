import { test, expect, APIRequestContext } from "@playwright/test";

const API_BASE = "http://localhost:3098";
const PASSWORD = "senha1234";

async function registerUser(request: APIRequestContext, role: string, email: string) {
  const res = await request.post(`${API_BASE}/auth/register`, {
    data: { email, password: PASSWORD, name: `E2E ${role}`, role },
  });
  expect(res.ok()).toBeTruthy();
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
