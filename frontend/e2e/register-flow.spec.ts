import { test, expect } from "@playwright/test";

test.describe("cadastro via UI real", () => {
  test("login -> criar conta -> volta pro login -> criar conta -> dashboard", async ({ page }) => {
    const suffix = Date.now();
    const email = `e2e-cadastro-${suffix}@teste.com`;

    await page.goto("/login");
    await page.getByRole("link", { name: "Criar conta" }).click();
    await expect(page).toHaveURL(/\/register/);

    await page.getByRole("link", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/login/);

    await page.getByRole("link", { name: "Criar conta" }).click();
    await expect(page).toHaveURL(/\/register/);

    await page.getByLabel("Nome").fill("E2E Cadastro");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Senha").fill("senha1234");
    // Cadastro publico nao oferece escolha de papel (so cria SOLICITANTE).
    await expect(page.getByLabel("Papel")).toHaveCount(0);
    await page.getByRole("button", { name: "Criar conta" }).click();

    await expect(page).toHaveURL(/\/dashboard/);
  });
});
