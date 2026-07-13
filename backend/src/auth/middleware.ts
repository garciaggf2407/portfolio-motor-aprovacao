import { Request, Response, NextFunction } from "express";
import { verifyToken, JwtPayload } from "./jwt";

export interface AuthenticatedRequest extends Request {
  user?: JwtPayload;
}

/**
 * Exige um JWT valido no header Authorization: Bearer <token>.
 * Rotas publicas (register/login) nao usam este middleware.
 */
export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Token ausente" });
  }

  const token = header.slice("Bearer ".length);

  try {
    req.user = verifyToken(token);
    next();
  } catch {
    return res.status(401).json({ error: "Token invalido" });
  }
}
