// Cria um usuario direto no banco, com qualquer papel.
// Uso: ts-node scripts/create-user.ts <email> <senha> <nome> <SOLICITANTE|APROVADOR|ADMIN>
// A rota publica /auth/register so cria SOLICITANTE; este e o caminho para
// APROVADOR e ADMIN (usado pelo E2E e, em seguida, pelo seed da demo).
import bcrypt from "bcrypt";
import { PrismaClient, Role } from "@prisma/client";

async function main() {
  const [email, password, name, role] = process.argv.slice(2);
  if (!email || !password || !name || !(role in Role)) {
    console.error("uso: create-user <email> <senha> <nome> <SOLICITANTE|APROVADOR|ADMIN>");
    process.exit(1);
  }
  const prisma = new PrismaClient();
  try {
    await prisma.user.create({
      data: {
        email,
        name,
        role: role as Role,
        passwordHash: await bcrypt.hash(password, 10),
      },
    });
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
