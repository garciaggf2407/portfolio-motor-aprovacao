import { test, expect } from "@playwright/test";
import { runBackendScript } from "./backend";

// O playwright.config sobe o frontend com VITE_DEMO_MODE=true.
test.describe("modo demo: entrar com um clique em cada papel", () => {
  test.beforeEach(() => {
    runBackendScript("seed.ts");
  });

  test("os tres botoes entram no papel certo", async ({ page }) => {
    for (const [button, badge] of [
      ["Entrar como Solicitante", "SOLICITANTE"],
      ["Entrar como Aprovador", "APROVADOR"],
      ["Entrar como Admin", "ADMIN"],
    ]) {
      await page.goto("/login");
      await page.getByRole("button", { name: button }).click();
      await expect(page).toHaveURL(/\/dashboard/);
      await expect(page.locator(".role-badge")).toHaveText(badge);
      await page.getByRole("button", { name: "Sair" }).click();
      await expect(page).toHaveURL(/\/login/);
    }
  });

  test("a tela de login explica o sistema e linka o GitHub", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByText("cada mudança de estado fica na auditoria")).toBeVisible();
    await expect(page.getByRole("link", { name: "Código no GitHub" })).toHaveAttribute(
      "href",
      "https://github.com/garciaggf2407/portfolio-motor-aprovacao",
    );
  });

  test("aprovacao de ponta a ponta so com os botoes da demo", async ({ page }) => {
    // Solicitante cria um pedido novo.
    await page.goto("/login");
    await page.getByRole("button", { name: "Entrar como Solicitante" }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await page.getByRole("link", { name: "Nova solicitação" }).click();
    await page.getByLabel("Título").fill("Pedido criado na demo");
    await page.getByLabel("Descrição").fill("Fluxo completo pelos botões de demonstração");
    await page.getByRole("button", { name: "Enviar solicitação" }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await page.getByText("Pedido criado na demo").click();
    const requestUrl = page.url();
    await page.getByRole("button", { name: "Sair" }).click();

    // Aprovador decide.
    await page.getByRole("button", { name: "Entrar como Aprovador" }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await page.goto(requestUrl);
    await page.getByRole("button", { name: "Aprovar" }).click();
    await expect(page.locator(".status-badge")).toHaveText("APROVADO");
    await expect(page.locator(".timeline li")).toHaveCount(2);
  });
});
