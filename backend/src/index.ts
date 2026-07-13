import express from "express";
import { authRouter } from "./auth/routes";
import { requestsRouter } from "./routes/requests";
import { approvalsRouter } from "./routes/approvals";

export function createApp() {
  const app = express();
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
