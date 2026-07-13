import { Router } from "express";
import { prisma } from "../prisma";
import { requireAuth, AuthenticatedRequest } from "../auth/middleware";
import { requireRole } from "../middleware/rbac";
import { applyTransition, InvalidTransitionError } from "../workflow/state-machine";
import { recordTransition } from "../workflow/audit-log";

export const approvalsRouter = Router();

approvalsRouter.use(requireAuth, requireRole("APROVADOR", "ADMIN"));

async function decide(req: AuthenticatedRequest, res: import("express").Response, action: "aprovar" | "rejeitar") {
  const request = await prisma.request.findUnique({ where: { id: req.params.id } });
  if (!request) {
    return res.status(404).json({ error: "Solicitacao nao encontrada" });
  }

  let transition;
  try {
    transition = applyTransition(request.status, action);
  } catch (err) {
    if (err instanceof InvalidTransitionError) {
      return res.status(409).json({ error: err.message });
    }
    throw err;
  }

  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.request.update({
      where: { id: request.id },
      data: { status: transition.toStatus },
    });

    await recordTransition(tx, request.id, req.user!.sub, transition);

    return result;
  });

  return res.status(200).json(updated);
}

approvalsRouter.post("/:id/approve", (req: AuthenticatedRequest, res) => decide(req, res, "aprovar"));
approvalsRouter.post("/:id/reject", (req: AuthenticatedRequest, res) => decide(req, res, "rejeitar"));
