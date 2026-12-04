// Zera o banco apontado por DATABASE_URL e recria os dados da demo.
// Uso: npm run seed   (DESTRUTIVO: apaga usuarios, pedidos e auditoria)
import { PrismaClient } from "@prisma/client";
import { resetAndSeedDemo } from "../src/demo/seed";

async function main() {
  const prisma = new PrismaClient();
  try {
    await resetAndSeedDemo(prisma);
    console.log("Demo restaurada: 3 contas e 4 pedidos de exemplo.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
