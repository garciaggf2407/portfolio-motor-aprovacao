# EPIC VERIFICATION: E-5 - Deploy + Documentação

## Status
**APPROVED**

## Acceptance Criteria
| # | Critério | Status | Evidência |
|---|----------|--------|-----------|
| 1 | API responde publicamente (health check 200) | ✓ | `curl https://portfolio-motor-aprovacao-api.onrender.com/health` → `{"status":"ok"}` |
| 2 | Variáveis sensíveis não commitadas | ✓ | `JWT_SECRET` gerado automaticamente pelo Render (`generateValue: true`), nunca em texto plano no repo |
| 3 | Frontend acessível publicamente | ✓ | `curl -o /dev/null -w "%{http_code}"` → 200 em https://portfolio-motor-aprovacao.vercel.app |
| 4 | Frontend aponta pra API de produção, não localhost | ✓ | Confirmado inspecionando o bundle JS servido: contém `onrender.com` |
| 5 | README com diagrama + decisões técnicas | ✓ | Diagrama Mermaid + 4 decisões justificadas (state machine, auditoria transacional, CORS, banco de teste isolado) |
| 6 | Alguém sem contexto consegue rodar localmente | ✓ | README com setup passo a passo, testado contra o fluxo real usado nesta sessão |

## Deploy Real Executado (não simulado)
- Repo criado e pushado no GitHub: `github.com/garciaggf2407/portfolio-motor-aprovacao` (público)
- CI rodou de verdade no GitHub Actions: **2 execuções**, a primeira falhou (achado real: arquivo
  `middleware.ts` nunca commitado — ver histórico de commits), a segunda 100% verde
- Backend deployado no Render via Blueprint (`render.yaml`): banco + web service provisionados,
  migration aplicada automaticamente no build
- Frontend deployado na Vercel: `https://portfolio-motor-aprovacao.vercel.app`
- Fluxo real testado contra produção: `/health` 200, registro via `curl` retornou JWT válido
  (confirma migration + JWT_SECRET funcionando), preflight CORS confirmado entre os dois domínios

## Achados Reais Durante o Deploy
1. **`auth/middleware.ts` nunca commitado** (desde T-2.1.1) — só apareceu porque o primeiro CI run
   real falhou com "Cannot find module". Testes locais nunca pegaram porque o arquivo existia em
   disco. Corrigido.
2. **`backend/.env.example` com porta desatualizada** (3001 em vez de 3002) — mesma causa raiz
   (mudança feita mas nunca commitada).
3. **`frontend/tsc -b` gerando `.js` soltos dentro de `src/`** sem `noEmit` — corrigido no
   `tsconfig.json`.

## Status Final
**APPROVED — CP-5 passado. Blueprint BP-2026-07-13-002 concluído: 5/5 épicos, 20/20 tasks.**

Nota de rastreabilidade: CP-2 e CP-3 (checkpoints humanos) foram dispensados a pedido explícito
do operador, avisado da implicação (ver `.planning/epics/E2-backend-core/VERIFICATION.md`).
