# Motor de Aprovação Multi-Etapa

> Motor de workflow/aprovação (solicitação → em análise → aprovado/rejeitado → concluído),
> com autenticação, RBAC, trilha de auditoria imutável, API REST e frontend React.

**Demo ao vivo:** https://portfolio-motor-aprovacao.vercel.app
**API:** https://portfolio-motor-aprovacao-api.onrender.com/health

> O backend está no plano free do Render — a primeira requisição após um período sem uso pode
> levar ~30s (cold start).

## Arquitetura

```mermaid
graph LR
    subgraph Frontend [Vercel]
        A[React + Vite]
    end
    subgraph Backend [Render]
        B[Express API]
    end
    subgraph Banco [Neon]
        C[(PostgreSQL)]
    end

    A -->|REST + JWT| B
    B --> C
```

- **Backend:** Node.js + TypeScript + Express, Prisma como ORM, PostgreSQL.
- **Frontend:** React + TypeScript, Vite, React Router.
- **CI:** GitHub Actions — typecheck, testes unitários, testes de integração (banco isolado) e
  E2E (Playwright) em todo push/PR.

## Decisões Técnicas

### 1. Máquina de estados explícita, sem biblioteca externa
O núcleo do projeto é um motor de transição de estados escrito à mão (`backend/src/workflow/state-machine.ts`),
em vez de usar uma biblioteca como XState ou de tratar o status como um campo livre. Justificativa
completa em [`docs/adr/001-state-machine.md`](docs/adr/001-state-machine.md): uma biblioteca seria
overkill para 5 estados/4 transições, e um campo livre sem validação centralizada permitiria bugs
de negócio (ex: aprovar uma solicitação que nunca foi analisada) espalhados pelo código.

### 2. Auditoria append-only na mesma transação da mudança de estado
Toda transição de estado grava um registro de auditoria (`AuditLog`) dentro da **mesma transação
Prisma** que atualiza `Request.status` (`prisma.$transaction`). A alternativa mais simples —
gravar auditoria depois, em uma chamada separada — permitiria um cenário real de inconsistência:
o status mudar mas o log falhar (ou vice-versa). Não existe rota de update/delete para `AuditLog`
em nenhum lugar da API: é a única forma de garantir que o histórico é confiável.

### 3. CORS explícito, não assumido
Durante o desenvolvimento, o login funcionava via `curl` mas falhava silenciosamente pela
interface real — o backend não tinha CORS habilitado, e frontend/backend rodam em origens
diferentes (e em produção, em domínios diferentes: `vercel.app` e `onrender.com`). Esse bug só
apareceu ao rodar um teste E2E real em navegador (Playwright); testes via `curl`/`supertest` não
o detectam porque não aplicam a política de mesma-origem do browser. Ver `backend/src/index.ts`.

### 4. Banco de teste isolado, não mockado
Os testes de integração (`backend/tests/api.integration.test.ts`) rodam contra um banco
PostgreSQL real e isolado (`portfolio_motor_aprovacao_test`), não contra mocks do Prisma. A
motivação: regras de negócio como `@@unique` no email ou o comportamento real de uma migration
não são verificáveis com um client mockado — só rodando contra um banco de verdade.

## Como foi construído

Fiz este projeto com assistência de IA, usando o Claude Code, que escreveu boa parte do código e
dos testes; os commits mais recentes trazem a linha `Co-Authored-By`. As decisões de desenho foram
minhas:

- A máquina de estados é escrita à mão, sem biblioteca: para 5 estados e 4 transições uma
  biblioteca seria exagero, e um campo de status livre deixaria as regras de negócio espalhadas
  pelo código.
- A auditoria é gravada na mesma transação da mudança de estado, para o status e o histórico
  nunca divergirem.
- Os testes de integração rodam contra um PostgreSQL real, sem mock do Prisma, porque unicidade
  de e-mail e migrations só se verificam num banco de verdade.

Depois de publicado, o cadastro aceitava qualquer papel enviado pelo cliente, inclusive ADMIN.
Corrigi com um teste escrito antes do código.

## Setup Local

### Pré-requisitos
- Node.js 20+
- PostgreSQL 16 (nativo ou via `docker compose up -d`)

### Banco de dados

Opção A — Docker:
```bash
docker compose up -d
```

Opção B — Postgres nativo já instalado:
```sql
CREATE ROLE portfolio WITH LOGIN PASSWORD 'portfolio_dev_local' CREATEDB;
CREATE DATABASE portfolio_motor_aprovacao OWNER portfolio;
```

### Backend
```bash
cd backend
cp .env.example .env
npm install
npm run prisma:migrate
npm run dev        # http://localhost:3002
```

### Frontend
```bash
cd frontend
npm install
npm run dev         # http://localhost:5173
```

### Testes
```bash
cd backend && npx vitest run              # unit + integracao
cd frontend && npx playwright test        # E2E (sobe backend+frontend via webServer)
```

## Demo pública

Os botões "Entrar como Solicitante", "Entrar como Aprovador" e "Entrar como Admin" da tela de
login só aparecem quando o frontend é construído com `VITE_DEMO_MODE=true`. As três contas têm
senha pública, de propósito: a demo existe para ser experimentada, então não coloque dados reais
nela.

Quando a API sobe com `DEMO_RESET_ON_BOOT=true`, ela apaga todos os dados e recria as contas e os
pedidos de exemplo. Isso vale só para o ambiente da demo. Em qualquer outro ambiente a variável
fica desligada por padrão (só o valor exato `true` liga) e a API nunca apaga nada. Não ligue em
ambiente com dados reais. Para restaurar à mão: `cd backend && npm run seed`, que também apaga
tudo.

## Estrutura

```
backend/    API Node.js + TypeScript + Prisma (PostgreSQL)
  src/auth/        registro, login, JWT
  src/middleware/   RBAC
  src/workflow/     motor de estados + auditoria
  src/routes/       endpoints REST
  tests/            unit + integracao
frontend/   React + TypeScript (Vite)
  src/pages/        Login, Dashboard, NewRequest, RequestDetail
  e2e/              Playwright
docs/       ADRs, contrato OpenAPI, guia de deploy
.github/    Pipeline de CI
render.yaml Blueprint de deploy do backend (o banco fica no Neon)
```

## Domínio

Ver [`docs/adr/001-state-machine.md`](docs/adr/001-state-machine.md) para o desenho completo de
estados, transições e papéis. Resumo: 3 papéis (solicitante, aprovador, admin), 5 estados, 4
transições permitidas, auditoria imutável de cada mudança.
