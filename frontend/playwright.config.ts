import { defineConfig } from "@playwright/test";

const BACKEND_PORT = 3098;
const FRONTEND_PORT = 5183;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  // Um worker: o seed da demo zera as tabelas do banco de teste compartilhado.
  workers: 1,
  retries: 0,
  use: {
    baseURL: `http://localhost:${FRONTEND_PORT}`,
  },
  webServer: [
    {
      command: "npm run dev",
      cwd: "../backend",
      url: `http://localhost:${BACKEND_PORT}/health`,
      reuseExistingServer: false,
      timeout: 30_000,
      env: {
        DATABASE_URL:
          "postgresql://portfolio:portfolio_dev_local@localhost:5432/portfolio_motor_aprovacao_test?schema=public",
        JWT_SECRET: "dev-only-secret-e2e",
        PORT: String(BACKEND_PORT),
      },
    },
    {
      command: `npm run dev -- --port ${FRONTEND_PORT}`,
      url: `http://localhost:${FRONTEND_PORT}`,
      reuseExistingServer: false,
      timeout: 30_000,
      env: {
        VITE_API_BASE_URL: `http://localhost:${BACKEND_PORT}`,
        VITE_DEMO_MODE: "true",
      },
    },
  ],
});
