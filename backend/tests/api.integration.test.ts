import { beforeAll, afterAll, afterEach, describe, it, expect } from "vitest";
import request from "supertest";
import bcrypt from "bcrypt";
import { createApp } from "../src/index";
import { prisma } from "../src/prisma";

const app = createApp();

afterEach(async () => {
  // Ordem importa: AuditLog referencia Request/User via FK.
  await prisma.auditLog.deleteMany();
  await prisma.request.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

// SOLICITANTE entra pela rota publica. APROVADOR e ADMIN so existem via banco
// (como o seed faz em producao), entao o teste os cria direto no Prisma e loga.
async function registerUser(role: "SOLICITANTE" | "APROVADOR" | "ADMIN", email: string) {
  if (role === "SOLICITANTE") {
    const res = await request(app).post("/auth/register").send({
      email,
      password: "senha1234",
      name: `Usuario ${role}`,
    });
    return res.body.token as string;
  }
  await prisma.user.create({
    data: {
      email,
      name: `Usuario ${role}`,
      role,
      passwordHash: await bcrypt.hash("senha1234", 4),
    },
  });
  const res = await request(app).post("/auth/login").send({ email, password: "senha1234" });
  return res.body.token as string;
}

describe("cadastro publico nao concede privilegio", () => {
  it.each(["ADMIN", "APROVADOR"])(
    "cadastrar com role %s no payload cria SOLICITANTE",
    async (role) => {
      const res = await request(app).post("/auth/register").send({
        email: `escalada-${role.toLowerCase()}@teste.com`,
        password: "senha1234",
        name: "Tentativa de escalada",
        role,
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe("SOLICITANTE");

      const saved = await prisma.user.findUnique({
        where: { email: `escalada-${role.toLowerCase()}@teste.com` },
      });
      expect(saved?.role).toBe("SOLICITANTE");

      // O token tambem nao pode carregar o papel pedido: aprovar continua proibido.
      const created = await request(app)
        .post("/requests")
        .set("Authorization", `Bearer ${res.body.token}`)
        .send({ title: "Pedido", description: "Descricao" });
      const approveAttempt = await request(app)
        .post(`/requests/${created.body.id}/approve`)
        .set("Authorization", `Bearer ${res.body.token}`);
      expect(approveAttempt.status).toBe(403);
    },
  );

  it("cadastro sem role tambem funciona e cria SOLICITANTE", async () => {
    const res = await request(app).post("/auth/register").send({
      email: "sem-role@teste.com",
      password: "senha1234",
      name: "Sem papel",
    });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe("SOLICITANTE");
  });
});

describe("fluxo completo: registro -> login -> criar -> aprovar", () => {
  it("cobre o caminho feliz de ponta a ponta", async () => {
    const solicitanteToken = await registerUser("SOLICITANTE", "solicitante@teste.com");

    const loginRes = await request(app)
      .post("/auth/login")
      .send({ email: "solicitante@teste.com", password: "senha1234" });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.token).toBeDefined();

    const aprovadorToken = await registerUser("APROVADOR", "aprovador@teste.com");

    const createRes = await request(app)
      .post("/requests")
      .set("Authorization", `Bearer ${solicitanteToken}`)
      .send({ title: "Compra de licenca", description: "Preciso de acesso ao software X" });
    expect(createRes.status).toBe(201);
    expect(createRes.body.status).toBe("EM_ANALISE");

    const requestId = createRes.body.id;

    const approveRes = await request(app)
      .post(`/requests/${requestId}/approve`)
      .set("Authorization", `Bearer ${aprovadorToken}`);
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.status).toBe("APROVADO");

    const detailRes = await request(app)
      .get(`/requests/${requestId}`)
      .set("Authorization", `Bearer ${aprovadorToken}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.auditLog).toHaveLength(2);
    expect(detailRes.body.auditLog[0].toStatus).toBe("EM_ANALISE");
    expect(detailRes.body.auditLog[1].toStatus).toBe("APROVADO");
  });

  it("rejeita aprovacao por papel sem permissao (RBAC)", async () => {
    const solicitanteToken = await registerUser("SOLICITANTE", "solicitante2@teste.com");

    const createRes = await request(app)
      .post("/requests")
      .set("Authorization", `Bearer ${solicitanteToken}`)
      .send({ title: "Outra solicitacao", description: "Descricao" });

    const rejectAttempt = await request(app)
      .post(`/requests/${createRes.body.id}/approve`)
      .set("Authorization", `Bearer ${solicitanteToken}`);

    expect(rejectAttempt.status).toBe(403);
  });

  it("rejeita requisicoes sem token (401)", async () => {
    const res = await request(app).get("/requests");
    expect(res.status).toBe(401);
  });

  it("rejeita dupla decisao com 409 (transicao invalida)", async () => {
    const solicitanteToken = await registerUser("SOLICITANTE", "solicitante3@teste.com");
    const aprovadorToken = await registerUser("APROVADOR", "aprovador3@teste.com");

    const createRes = await request(app)
      .post("/requests")
      .set("Authorization", `Bearer ${solicitanteToken}`)
      .send({ title: "Solicitacao 3", description: "Descricao" });

    await request(app)
      .post(`/requests/${createRes.body.id}/reject`)
      .set("Authorization", `Bearer ${aprovadorToken}`);

    const secondDecision = await request(app)
      .post(`/requests/${createRes.body.id}/approve`)
      .set("Authorization", `Bearer ${aprovadorToken}`);

    expect(secondDecision.status).toBe(409);
  });
});
