# EPIC VERIFICATION: E-4 - Testes + CI/CD

## Status
**APPROVED**

## Acceptance Criteria
| # | Critério | Status | Evidência |
|---|----------|--------|-----------|
| 1 | Pipeline GitHub Actions verde | ~ | YAML validado sintaticamente; comandos equivalentes rodados localmente com sucesso. Não executado em CI real (sem remote GitHub configurado). |
| 2 | Fluxos críticos cobertos | ✓ | 9 unit + 4 integração + 1 E2E (login→criar→aprovar via UI real) |

## Testes Executados de Verdade
- `npx vitest run` (backend): **13/13 passando** (9 unit state-machine, 4 integração API contra banco de teste isolado `portfolio_motor_aprovacao_test`)
- `npx playwright test` (frontend E2E): **3/3 execuções seguidas verdes**

## Bug Real Encontrado e Corrigido (não simulado)
O teste E2E encontrou um bug real: login funcionava via `curl` mas falhava silenciosamente pela
UI de verdade. Causa: backend não tinha CORS habilitado — frontend (porta 5183) e backend (porta
3098) são origens diferentes, e o browser bloqueia o fetch no preflight mesmo com o backend
respondendo 200 (curl não reproduz isso porque não aplica política de mesma-origem). Corrigido
com `app.use(cors())`. **Isso teria sido um bug real em produção** (frontend e backend deployados
em domínios diferentes) se não tivesse sido pego aqui.

## Pendente / Conhecido
- CI real (GitHub Actions) não foi exercitado de fato — precisa de um repositório remoto no
  GitHub, que não foi criado nesta sessão (nenhuma ação de rede/conta externa foi tomada sem
  confirmação do operador).

## Status Final
**APPROVED.** Prosseguir para E-5 (Deploy + Documentação) — que depende de contas em serviços
externos (Render/Fly.io, Neon/Supabase, Vercel/Netlify, GitHub) que só o operador pode criar/
autorizar.
