# CONTEXT: E-1 - Fundação

## Objetivo
Setup do repositório, schema de dados, máquina de estados de aprovação e contrato de API.

## Gray Areas Identificadas

### 1. Docker indisponível neste ambiente
**Questão:** blueprint assume `docker-compose up` para Postgres local.
**Decisão:** `docker-compose.yml` escrito e mantido para portabilidade/documentação (funciona em
qualquer máquina com Docker), mas neste ambiente específico (sem admin/UAC) uso o PostgreSQL 16
nativo já instalado, com um role dedicado (`portfolio`/`portfolio_dev_local`) e banco
`portfolio_motor_aprovacao` — mesmas credenciais do docker-compose, então `.env`/`.env.example`
funcionam igual em ambos os casos.
**Racional:** mesma limitação já enfrentada e documentada em `projects/plantoes-medicos-saas`
(ver STATE.md daquele projeto). Reutilizar Postgres nativo evita bloqueio sem custo real de
portabilidade (credenciais idênticas às do compose).
**Alternativas consideradas:** pedir ao operador para instalar Docker Desktop — descartado por
exigir admin/UAC fora do controle desta sessão.

## Suposições
- Operador tem PostgreSQL 16 nativo rodando localmente (confirmado: serviço `postgresql-x64-16`
  ativo) — se o operador rodar isso numa máquina diferente, `docker compose up -d` é o caminho
  documentado no README.

## Anti-patterns a Evitar
- Não assumir que `npm install` funcionou sem rodar de verdade (ver PAT-001, pattern_library.yaml)
- Não decidir schema antes do ADR de state machine estar escrito

### 2. Shadow database do Prisma exige CREATEDB
**Questão:** `prisma migrate dev` falhou com P3014 (permissão negada) — a role `portfolio` não
tinha CREATEDB, necessário para o shadow database que o Prisma usa para detectar drift.
**Decisão:** `ALTER ROLE portfolio CREATEDB` concedido no Postgres local de desenvolvimento.
**Racional:** é uma role de dev local (não a role de produção, que usaria `prisma migrate
deploy`, sem necessidade de shadow db) — diferente do caso do plantoes-medicos-saas, aqui não
há requisito de role de runtime restrita por design nesta v1 de portfolio.

## Riscos Identificados
| Risco | Probabilidade | Impacto | Mitigação |
|-------|---------------|---------|-----------|
| Vulnerabilidades de dev-dependency (tar/vite/vitest transitivas) | ALTA | BAIXA | São devDependencies (build/test tooling), não superfície de produção. Aceitas por ora, revisar antes do deploy (E-5) se `npm audit fix --force` não quebrar bcrypt/vitest. |

## Abordagem Escolhida
Node.js + TypeScript + Express (backend), Prisma + PostgreSQL nativo local, React + Vite
(frontend). Sequência: setup → ADR state machine → schema.prisma → contrato OpenAPI.
