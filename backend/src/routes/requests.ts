import { Router } from "express";
import { z } from "zod";
import { RequestStatus } from "@prisma/client";
import { prisma } from "../prisma";
import { requireAuth, AuthenticatedRequest } from "../auth/middleware";
import { getTimeline, recordTransition } from "../workflow/audit-log";

export const requestsRouter = Router();

requestsRouter.use(requireAuth);

const listQuerySchema = z.object({
  status: z.nativeEnum(RequestStatus).optional(),
});

requestsRouter.get("/", async (req: AuthenticatedRequest, res) => {
  const parsed = listQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ error: "Query invalida" });
  }

  const isPrivileged = req.user!.role === "APROVADOR" || req.user!.role === "ADMIN";

  const requests = await prisma.request.findMany({
    where: {
      status: parsed.data.status,
      ...(isPrivileged ? {} : { authorId: req.user!.sub }),
    },
    orderBy: { createdAt: "desc" },
  });

  return res.status(200).json(requests);
});

const createSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
});

requestsRouter.post("/", async (req: AuthenticatedRequest, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Payload invalido", details: parsed.error.flatten() });
  }

  // Nesta v1, toda solicitacao criada entra direto em EM_ANALISE (ver
  // docs/adr/001-state-machine.md, nota sobre o estado ABERTO).
  const created = await prisma.$transaction(async (tx) => {
    const request = await tx.request.create({
      data: {
        title: parsed.data.title,
        description: parsed.data.description,
        status: "EM_ANALISE",
        authorId: req.user!.sub,
      },
    });

    await recordTransition(tx, request.id, req.user!.sub, {
      fromStatus: null,
      toStatus: "EM_ANALISE",
    });

    return request;
  });

  return res.status(201).json(created);
});

requestsRouter.get("/:id", async (req: AuthenticatedRequest, res) => {
  const request = await prisma.request.findUnique({ where: { id: req.params.id } });
  if (!request) {
    return res.status(404).json({ error: "Solicitacao nao encontrada" });
  }

  const isPrivileged = req.user!.role === "APROVADOR" || req.user!.role === "ADMIN";
  if (!isPrivileged && request.authorId !== req.user!.sub) {
    return res.status(403).json({ error: "Sem permissao para ver esta solicitacao" });
  }

  const auditLog = await getTimeline(request.id);
  return res.status(200).json({ ...request, auditLog });
});
