# Deploy

Este projeto está deployado e publicamente acessível:

- **Frontend:** https://portfolio-motor-aprovacao.vercel.app
- **Backend (API):** https://portfolio-motor-aprovacao-api.onrender.com
- **Health check:** https://portfolio-motor-aprovacao-api.onrender.com/health

## Backend + Banco (Render)

Deploy via **Blueprint** (`render.yaml` na raiz do repo), infraestrutura como código:

1. Conectar o repositório GitHub no Render (`New` → `Blueprint`)
2. Render lê `render.yaml` e provisiona automaticamente:
   - Um banco PostgreSQL gerenciado (plano free)
   - Um web service Node.js (plano free), com `DATABASE_URL` injetada automaticamente a partir do banco criado
3. Build: `npm install && npx prisma generate && npx prisma migrate deploy && npm run build`
4. Start: `npm run start`
5. Health check configurado em `/health`

`JWT_SECRET` é gerado automaticamente pelo Render (`generateValue: true` no `render.yaml`) — nunca
commitado em texto plano.

**Nota sobre o plano free:** o serviço "dorme" após um período de inatividade — a primeira
requisição depois de dormir pode levar ~30s pra responder (cold start). Isso é uma limitação
conhecida do tier gratuito, não um bug do projeto.

## Frontend (Vercel)

Deploy via Vercel CLI, projeto conectado ao diretório `frontend/`:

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
| `DATABASE_URL` | Render (backend) | Injetada automaticamente pelo Render a partir do banco do Blueprint |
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

- **Backend:** qualquer push em `main` que o Render esteja observando redeploya automaticamente
  (auto-deploy ligado por padrão em serviços criados via Blueprint).
- **Frontend:** rodar `npx vercel deploy --prod` novamente dentro de `frontend/`, ou conectar o
  repositório Git no dashboard da Vercel para redeploy automático a cada push.
