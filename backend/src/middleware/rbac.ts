import { Response, NextFunction } from "express";
import { Role } from "@prisma/client";
import { AuthenticatedRequest } from "../auth/middleware";

/**
 * Autoriza a acao somente para os papeis listados. Deve rodar DEPOIS de
 * requireAuth (precisa de req.user preenchido). Papeis e regras de negocio
 * ficam em docs/adr/001-state-machine.md.
 */
export function requireRole(...allowedRoles: Role[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: "Nao autenticado" });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: "Papel sem permissao para esta acao" });
    }

    next();
  };
}
