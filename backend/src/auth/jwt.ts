import jwt from "jsonwebtoken";

function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET nao definido (ver .env.example)");
  }
  return secret;
}

export interface JwtPayload {
  sub: string; // user id
  role: "SOLICITANTE" | "APROVADOR" | "ADMIN";
}

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, getSecret(), { expiresIn: "8h" });
}

export function verifyToken(token: string): JwtPayload {
  const decoded = jwt.verify(token, getSecret());
  return decoded as unknown as JwtPayload;
}
