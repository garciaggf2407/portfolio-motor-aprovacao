import { afterAll, afterEach, describe, expect, it } from "vitest";
import { prisma } from "../src/prisma";
import { DEMO_ACCOUNTS } from "../src/demo/seed";
import { resetDemoOnBootIfEnabled } from "../src/demo/boot";

afterEach(async () => {
  await prisma.auditLog.deleteMany();
  await prisma.request.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

async function createVisitorData() {
  const visitor = await prisma.user.create({
    data: { email: "visitante@teste.com", name: "Visitante", role: "SOLICITANTE", passwordHash: "x" },
  });
  await prisma.request.create({
    data: { title: "Pedido de visitante", description: "x", status: "EM_ANALISE", authorId: visitor.id },
  });
}

describe("reset da demo no boot (DEMO_RESET_ON_BOOT)", () => {
  it("com DEMO_RESET_ON_BOOT=true apaga o que o visitante criou e recria a demo", async () => {
    await createVisitorData();

    const ran = await resetDemoOnBootIfEnabled(prisma, { DEMO_RESET_ON_BOOT: "true" });

    expect(ran).toBe(true);
    expect(await prisma.user.findUnique({ where: { email: "visitante@teste.com" } })).toBeNull();
    expect(await prisma.user.count()).toBe(DEMO_ACCOUNTS.length);
  });

  it.each([undefined, "", "false", "1", "TRUE", "yes"])(
    "com DEMO_RESET_ON_BOOT=%j NAO mexe no banco (ambiente real nunca e zerado por engano)",
    async (value) => {
      await createVisitorData();

      const ran = await resetDemoOnBootIfEnabled(prisma, { DEMO_RESET_ON_BOOT: value });

      expect(ran).toBe(false);
      expect(await prisma.user.findUnique({ where: { email: "visitante@teste.com" } })).not.toBeNull();
      expect(await prisma.request.count()).toBe(1);
    },
  );
});
