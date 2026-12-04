# Deploy

Este projeto está deployado e publicamente acessível:

- **Frontend:** https://portfolio-motor-aprovacao.vercel.app
- **Backend (API):** https://portfolio-motor-aprovacao-api.onrender.com
- **Health check:** https://portfolio-motor-aprovacao-api.onrender.com/health

## Backend (Render) e banco (Neon)

Deploy via **Blueprint** (`render.yaml` na raiz do repo), infraestrutura como código:

1. Conectar o repositório GitHub no Render (`New` → `Blueprint`)
2. Render lê `render.yaml` e provisiona um web service Node.js (plano free). O Render pede a `DATABASE_URL` na criação (`sync: false`): cole a connection string do banco do Neon
3. Build: `npm install && npx prisma generate && npx prisma migrate deploy && npm run build`
4. Start: `npm run start`
5. Health check configurado em `/health`

O banco é um Postgres gratuito do Neon (1 GB, não expira), criado à mão no painel do Neon. O banco
gratuito do Render não serve para uma demo permanente: expira 30 dias depois de criado.

`JWT_SECRET` é gerado automaticamente pelo Render (`generateValue: true` no `render.yaml`) — nunca
commitado em texto plano.

**Nota sobre o plano free:** o serviço "dorme" após um período de inatividade — a primeira
requisição depois de dormir pode levar ~30s pra responder (cold start). Isso é uma limitação
conhecida do tier gratuito, não um bug do projeto.

## Frontend (Vercel)

O projeto da Vercel está ligado ao repositório GitHub, com Root Directory `frontend/`, e publica
sozinho a cada push no `main`. Para criar o projeto ou publicar à mão, pela CLI:

```bash
cd frontend
npx vercel link
npx vercel env add VITE_API_BASE_URL production   # URL do backend no Render
npx vercel deploy --prod
```

Vercel detecta automaticamente o framework Vite (`vite build`, output em `dist/`).

## Variáveis de Ambiente

| Variável | Onde | Valor |
|---|---|---|
| `DATABASE_URL` | Render (backend) | Connection string do banco no Neon, informada no painel do Render (contém a senha, nunca vai para o Git) |
| `JWT_SECRET` | Render (backend) | Gerada automaticamente pelo Render |
| `DEMO_RESET_ON_BOOT` | Render (backend) | `true` só na demo: a cada subida a API apaga tudo e recria as 3 contas e os pedidos de exemplo |
| `VITE_API_BASE_URL` | Vercel (frontend) | URL pública do backend no Render |
| `VITE_DEMO_MODE` | Vercel (frontend) | `true` só na demo: mostra os botões "Entrar como …" na tela de login |

## Verificação Real Pós-Deploy

Executada de fato (não simulada) na primeira vez que o deploy subiu:

```bash
curl https://portfolio-motor-aprovacao-api.onrender.com/health
# {"status":"ok"}

curl -X POST https://portfolio-motor-aprovacao-api.onrender.com/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"...","password":"...","name":"...","role":"SOLICITANTE"}'
# 201, token JWT valido retornado -- confirma migration aplicada e JWT_SECRET configurado
```

Preflight CORS confirmado entre os dois domínios de produção (`vercel.app` → `onrender.com`):
`access-control-allow-origin` presente na resposta OPTIONS.

## Redeploy

- **Backend:** um push em `main` que mude algo em `backend/` redeploya automaticamente. O
  `render.yaml` define `rootDir: backend`, e o Render ignora mudanças fora dessa pasta (auto-deploy
  ligado por padrão em serviços criados via Blueprint).
- **Frontend:** a Vercel publica sozinha a cada push no `main`. Para publicar à mão, rodar
  `npx vercel deploy --prod` dentro de `frontend/`.
