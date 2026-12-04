import { PrismaClient } from "@prisma/client";
import { resetAndSeedDemo } from "./seed";

/**
 * Restaura a demo ao iniciar a API, mas SO quando DEMO_RESET_ON_BOOT for
 * exatamente "true". Qualquer outro valor (ou ausencia) nao toca no banco:
 * o reset apaga tudo e nunca deve rodar em ambiente real por engano.
 *
 * No plano free do Render a API dorme por inatividade, entao cada acordada
 * devolve a demo ao estado inicial. Retorna true se o reset rodou. Se o reset
 * falhar, o erro sobe: melhor a subida falhar de forma visivel do que a demo
 * ficar com o banco pela metade.
 */
export async function resetDemoOnBootIfEnabled(
  prisma: PrismaClient,
  env: Record<string, string | undefined> = process.env,
): Promise<boolean> {
  if (env.DEMO_RESET_ON_BOOT !== "true") {
    return false;
  }
  await resetAndSeedDemo(prisma);
  return true;
}
