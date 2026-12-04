import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    setupFiles: ["./tests/setup-integration.ts"],
    // Os testes de integracao compartilham um unico banco e limpam as tabelas
    // entre casos: arquivos em paralelo se atropelariam.
    fileParallelism: false,
  },
});
