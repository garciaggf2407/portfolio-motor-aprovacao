import type { Role } from "./api";

// Contas da demo. As senhas sao publicas de proposito (ver README) e precisam
// bater com backend/src/demo/seed.ts. So aparecem na tela com VITE_DEMO_MODE=true.
export const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === "true";

export const GITHUB_URL = "https://github.com/garciaggf2407/portfolio-motor-aprovacao";

export const DEMO_ACCOUNTS: ReadonlyArray<{ role: Role; label: string; email: string; password: string }> = [
  { role: "SOLICITANTE", label: "Solicitante", email: "solicitante@demo.example", password: "demo1234" },
  { role: "APROVADOR", label: "Aprovador", email: "aprovador@demo.example", password: "demo1234" },
  { role: "ADMIN", label: "Admin", email: "admin@demo.example", password: "demo1234" },
];
