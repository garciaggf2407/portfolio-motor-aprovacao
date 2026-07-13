import express from "express";
import cors from "cors";
import { authRouter } from "./auth/routes";
import { requestsRouter } from "./routes/requests";
import { approvalsRouter } from "./routes/approvals";

export function createApp() {
  const app = express();
  // Frontend e backend rodam em origens diferentes (portas distintas em dev,
  // dominios distintos em producao) -- sem isso, todo fetch do browser falha
  // silenciosamente no preflight, mesmo com o backend respondendo 200 via curl.
  app.use(cors());
  app.use(express.json());

  app.get("/health", (_req, res) => res.status(200).json({ status: "ok" }));

  app.use("/auth", authRouter);
  app.use("/requests", requestsRouter);
  app.use("/requests", approvalsRouter);

  return app;
}

if (require.main === module) {
  const app = createApp();
  const port = process.env.PORT ?? 3001;
  app.listen(port, () => {
    console.log(`API rodando em http://localhost:${port}`);
  });
}
