import { config } from "dotenv";
import path from "node:path";

// Carrega .env.test ANTES de qualquer modulo da app importar src/prisma.ts
// (PrismaClient le DATABASE_URL no momento da construcao) -- garante que os
// testes de integracao rodam contra o banco de teste isolado, nunca o de dev.
config({ path: path.resolve(__dirname, "../.env.test"), override: true });
