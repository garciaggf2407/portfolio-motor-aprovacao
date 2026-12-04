import { afterAll, afterEach, describe, expect, it } from "vitest";
import request from "supertest";
import bcrypt from "bcrypt";
import { createApp } from "../src/index";
import { prisma } from "../src/prisma";
import { DEMO_ACCOUNTS, resetAndSeedDemo } from "../src/demo/seed";

const app = createApp();

afterEach(async () => {
  await prisma.auditLog.deleteMany();
  await prisma.request.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("seed da demo", () => {
  it("cria uma conta por papel e todas conseguem logar com a senha publica", async () => {
    await resetAndSeedDemo(prisma);

    expect(DEMO_ACCOUNTS.map((a) => a.role).sort()).toEqual(["ADMIN", "APROVADOR", "SOLICITANTE"]);

    for (const account of DEMO_ACCOUNTS) {
      const res = await request(app)
        .post("/auth/login")
        .send({ email: account.email, password: account.password });
      expect(res.status).toBe(200);
      expect(res.body.user.role).toBe(account.role);
    }
  });

  it("deixa pedidos em estados diferentes, com auditoria coerente com o status", async () => {
    await resetAndSeedDemo(prisma);

    const requests = await prisma.request.findMany({ include: { auditLogs: { orderBy: { createdAt: "asc" } } } });
    const statuses = new Set(requests.map((r) => r.status));
    expect(statuses).toEqual(new Set(["EM_ANALISE", "APROVADO", "REJEITADO"]));
    expect(requests.filter((r) => r.status === "EM_ANALISE").length).toBeGreaterThanOrEqual(2);

    for (const r of requests) {
      // Toda solicitacao nasce com null -> EM_ANALISE e o ultimo registro bate com o status atual.
      expect(r.auditLogs[0].fromStatus).toBeNull();
      expect(r.auditLogs[0].toStatus).toBe("EM_ANALISE");
      expect(r.auditLogs[r.auditLogs.length - 1].toStatus).toBe(r.status);
    }
  });

  it("e um reset: rodar de novo apaga o que visitantes criaram e volta ao estado inicial", async () => {
    await resetAndSeedDemo(prisma);
    const before = {
      users: await prisma.user.count(),
      requests: await prisma.request.count(),
      audit: await prisma.auditLog.count(),
    };

    // Visitante cria conta e pedido na demo publica.
    const visitor = await request(app)
      .post("/auth/register")
      .send({ email: "visitante@teste.com", password: "senha1234", name: "Visitante" });
    await request(app)
      .post("/requests")
      .set("Authorization", `Bearer ${visitor.body.token}`)
      .send({ title: "Pedido de visitante", description: "x" });

    await resetAndSeedDemo(prisma);

    expect(await prisma.user.findUnique({ where: { email: "visitante@teste.com" } })).toBeNull();
    expect({
      users: await prisma.user.count(),
      requests: await prisma.request.count(),
      audit: await prisma.auditLog.count(),
    }).toEqual(before);
  });

  it("guarda hash, nunca a senha em texto", async () => {
    await resetAndSeedDemo(prisma);
    const account = DEMO_ACCOUNTS[0];
    const user = await prisma.user.findUniqueOrThrow({ where: { email: account.email } });
    expect(user.passwordHash).not.toContain(account.password);
    expect(await bcrypt.compare(account.password, user.passwordHash)).toBe(true);
  });
});
