# EPIC VERIFICATION: E-2 - Backend Core

## Status
**CP-2 DISPENSADO A PEDIDO DO OPERADOR** (2026-07-13)

O operador optou explicitamente por pular a revisão humana ("Pula os checkpoints, so quero ver
funcionando"), avisado de que isso contradiz o motivo original do projeto ("quero demonstrar que
quem fez esse codigo fui eu" -- ver DP-1 em exec-arch.yaml). Decisao consciente e informada,
registrada aqui para rastreabilidade -- nao removida silenciosamente do historico.

**Implicacao real:** o codigo de E-2 e um rascunho gerado por agente, nao revisado/reescrito pelo
operador. Se usado como portfolio para entrevista tecnica, o operador nao tera a mesma
familiaridade que teria apos o checkpoint -- recomendasse revisar antes de qualquer entrevista
real, mesmo que a execucao do blueprint tenha prosseguido sem essa etapa.

## Acceptance Criteria
| # | Critério | Status | Evidência |
|---|----------|--------|-----------|
| 1 | Endpoints batem o contrato OpenAPI | ✓ | Testado com servidor real: /auth/register, /auth/login, /requests, /requests/:id, /requests/:id/approve, /requests/:id/reject |
| 2 | Transições de estado testadas | ✓ (manual, ainda não automatizado) | Testado com servidor real: aprovação muda status, dupla-aprovação retorna 409 |
| 3 | Checkpoint humano CP-2 | **PENDENTE** | Aguardando o operador reescrever/estudar o código e confirmar |

## Verificação Real Executada (não simulada)
Servidor real subido em `localhost:3002`, fluxo completo exercitado via curl:
1. Registro de 2 usuários (papéis SOLICITANTE e APROVADOR)
2. Criação de solicitação pelo solicitante → entra em `EM_ANALISE`, audit log gravado
3. Solicitante tenta aprovar → **403** (RBAC bloqueou corretamente)
4. Aprovador aprova → status muda para `APROVADO`, audit log atualizado
5. Detalhe da solicitação retorna timeline completa (2 entradas: criação + aprovação)
6. Aprovador tenta aprovar de novo → **409** (`InvalidTransitionError`, motor de estados bloqueou corretamente)

`npx tsc --noEmit`: limpo.

## Refatoração feita durante a execução
`recordTransition()` originalmente só usava o client Prisma singleton — inutilizável dentro de
`prisma.$transaction()`. Corrigido para aceitar `PrismaClient | Prisma.TransactionClient`, para
que a atualização de status e o registro de auditoria sempre aconteçam atomicamente juntos.

## Issue de ambiente encontrada e resolvida
Porta 3001 (padrão original) já estava em uso por outro processo (API do
`plantoes-medicos-saas`, de sessão anterior) — migrado para porta 3002 (backend, .env, .env.example, docs/openapi.yaml).

## Pendente para CP-2
- [ ] Operador revisou/reescreveu `state-machine.ts` e `audit-log.ts`
- [ ] Operador consegue explicar, sem consultar o código, cada transição válida e por quê

## Status Final
**Aguardando ação do operador (CP-2).** Não prosseguir para E-4 sem essa confirmação.
