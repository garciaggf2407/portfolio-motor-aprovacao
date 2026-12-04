import bcrypt from "bcrypt";
import { PrismaClient, Role } from "@prisma/client";
import { applyTransition } from "../workflow/state-machine";
import { recordTransition } from "../workflow/audit-log";

// Senhas PUBLICAS de proposito: a demo existe para o visitante entrar com um
// clique em cada papel. Nunca reutilize estas credenciais fora da demo.
export const DEMO_ACCOUNTS: ReadonlyArray<{ role: Role; name: string; email: string; password: string }> = [
  { role: "SOLICITANTE", name: "Sofia Solicitante", email: "solicitante@demo.example", password: "demo1234" },
  { role: "APROVADOR", name: "Alberto Aprovador", email: "aprovador@demo.example", password: "demo1234" },
  { role: "ADMIN", name: "Ada Admin", email: "admin@demo.example", password: "demo1234" },
];

const SAMPLE_REQUESTS: ReadonlyArray<{
  title: string;
  description: string;
  decision: "aprovar" | "rejeitar" | null;
}> = [
  {
    title: "Licença de software de design",
    description: "Preciso de uma licença anual para editar material da campanha do próximo trimestre.",
    decision: null,
  },
  {
    title: "Notebook para novo colaborador",
    description: "Equipamento para quem entra na equipe no dia 1º. Configuração padrão de desenvolvimento.",
    decision: null,
  },
  {
    title: "Acesso ao ambiente de homologação",
    description: "Acesso de leitura para acompanhar os testes da versão 2.4.",
    decision: "aprovar",
  },
  {
    title: "Viagem para conferência no exterior",
    description: "Passagem e inscrição para apresentar um trabalho. Orçamento acima do teto da área.",
    decision: "rejeitar",
  },
];

/**
 * Apaga TUDO (usuarios, pedidos e auditoria) e recria o estado inicial da demo.
 * Destrutivo por definicao: so deve rodar contra banco de demo/teste.
 *
 * Os pedidos passam pelo motor de estados e pela mesma gravacao de auditoria da
 * API, entao o seed nao consegue produzir um historico que o motor recusaria.
 */
export async function resetAndSeedDemo(prisma: PrismaClient): Promise<void> {
  // Ordem importa: AuditLog referencia Request e User via FK.
  await prisma.auditLog.deleteMany();
  await prisma.request.deleteMany();
  await prisma.user.deleteMany();

  const users = new Map<Role, { id: string }>();
  for (const account of DEMO_ACCOUNTS) {
    const user = await prisma.user.create({
      data: {
        email: account.email,
        name: account.name,
        role: account.role,
        passwordHash: await bcrypt.hash(account.password, 10),
      },
    });
    users.set(account.role, user);
  }
  const solicitante = users.get("SOLICITANTE")!;
  const aprovador = users.get("APROVADOR")!;

  for (const sample of SAMPLE_REQUESTS) {
    const request = await prisma.request.create({
      data: {
        title: sample.title,
        description: sample.description,
        status: "EM_ANALISE",
        authorId: solicitante.id,
      },
    });
    await recordTransition(prisma, request.id, solicitante.id, { fromStatus: null, toStatus: "EM_ANALISE" });

    if (sample.decision) {
      const transition = applyTransition("EM_ANALISE", sample.decision);
      await prisma.$transaction(async (tx) => {
        await tx.request.update({ where: { id: request.id }, data: { status: transition.toStatus } });
        await recordTransition(tx, request.id, aprovador.id, transition);
      });
    }
  }
}
