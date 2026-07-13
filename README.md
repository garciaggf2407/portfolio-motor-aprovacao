# Motor de Aprovação Multi-Etapa

> Projeto de portfólio: motor de workflow/aprovação (solicitação → em análise → aprovado/rejeitado → concluído),
> com autenticação, RBAC, trilha de auditoria imutável, API REST e frontend React.

Status: em desenvolvimento (ver `.planning/STATE.md` para progresso detalhado).

## Setup local

### Pré-requisitos
- Node.js 20+
- PostgreSQL 16 (local nativo ou via `docker compose up -d`)

### Banco de dados

Opção A — Docker (se disponível):
```bash
docker compose up -d
```

Opção B — Postgres nativo já instalado:
```sql
CREATE ROLE portfolio WITH LOGIN PASSWORD 'portfolio_dev_local';
CREATE DATABASE portfolio_motor_aprovacao OWNER portfolio;
```

### Backend
```bash
cd backend
cp .env.example .env
npm install
npm run prisma:migrate
npm run dev
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Estrutura

```
backend/    API Node.js + TypeScript + Prisma (PostgreSQL)
frontend/   React + TypeScript (Vite)
docs/       ADRs, contrato OpenAPI, guia de deploy
.github/    Pipeline de CI
```

Documentação de arquitetura e decisões técnicas completa: seção final deste README será expandida em `T-5.2.1` (ver `.planning/`).
