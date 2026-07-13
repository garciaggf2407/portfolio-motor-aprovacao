# ADR-001: Máquina de Estados do Motor de Aprovação

## Status
Aceito

## Contexto

O núcleo deste projeto é um motor de workflow que controla o ciclo de vida de uma
`Solicitação` (Request) desde a criação até a conclusão, passando por uma decisão de
aprovação ou rejeição. Precisamos de um modelo que:

1. Torne impossível pular etapas do processo (ex: aprovar algo que nunca foi analisado)
2. Deixe explícito quem (qual papel) pode disparar cada transição
3. Gere um rastro de auditoria completo e imutável

## Decisão

### Estados

| Estado | Descrição |
|---|---|
| `ABERTO` | Solicitação criada, aguardando entrar em análise |
| `EM_ANALISE` | Solicitação sendo avaliada por um aprovador |
| `APROVADO` | Aprovador decidiu aprovar |
| `REJEITADO` | Aprovador decidiu rejeitar |
| `CONCLUIDO` | Solicitação aprovada e finalizada (etapa administrativa pós-aprovação) |

### Transições Permitidas

| De | Para | Ação | Papel que dispara |
|---|---|---|---|
| `ABERTO` | `EM_ANALISE` | `enviar_para_analise` | solicitante (automático ao criar, ver nota) |
| `EM_ANALISE` | `APROVADO` | `aprovar` | aprovador |
| `EM_ANALISE` | `REJEITADO` | `rejeitar` | aprovador |
| `APROVADO` | `CONCLUIDO` | `concluir` | admin |

Nota: nesta v1, a criação de uma solicitação já a coloca diretamente em `EM_ANALISE`
(não existe uma etapa de rascunho editável em `ABERTO`) — o estado `ABERTO` é modelado
para permitir evolução futura (ex: salvar rascunho antes de enviar), mas a transição
`ABERTO -> EM_ANALISE` é disparada automaticamente pelo motor no momento da criação.

Qualquer transição não listada acima (ex: `APROVADO -> REJEITADO`, `CONCLUIDO -> qualquer`)
é rejeitada pelo motor com um erro tipado (`InvalidTransitionError`).

### Papéis e Permissões

| Papel | Pode fazer |
|---|---|
| `SOLICITANTE` | Criar solicitação, visualizar as próprias solicitações |
| `APROVADOR` | Visualizar todas as solicitações em `EM_ANALISE`, aprovar ou rejeitar |
| `ADMIN` | Tudo que o aprovador faz + concluir solicitações aprovadas + visualizar todo o histórico |

A checagem de papel-por-transição é responsabilidade do middleware RBAC (`T-2.1.2`), não
do motor de estados em si — o motor (`T-2.2.1`) só valida se a transição é logicamente
permitida dado o estado atual, independente de quem a chamou.

### Auditoria

Toda transição bem-sucedida gera um registro `AuditLog` append-only contendo: solicitação,
estado de origem, estado de destino, autor (usuário que dispari a transição) e timestamp.
Não existe rota de update/delete para `AuditLog` — a única forma de popular a tabela é
através do motor de estados completando uma transição válida.

## Justificativa (vs. alternativas consideradas)

**Alternativa considerada: status como campo livre (string/enum sem motor dedicado).**
Rejeitada porque não impede transições inválidas em código de forma centralizada — cada
lugar que atualiza `status` precisaria reimplementar a validação de transição, criando
risco real de um endpoint futuro pular uma etapa (ex: aprovar direto de `ABERTO` sem
passar por `EM_ANALISE`). Um motor de estados explícito centraliza essa regra em um único
lugar testável isoladamente.

**Alternativa considerada: biblioteca de state machine (ex: XState).**
Rejeitada para este projeto por ser overkill de dependência para 5 estados e 4 transições
lineares — a implementação própria (`T-2.2.1`) é mais simples de explicar e defender em
entrevista do que a API de uma biblioteca externa, e o objetivo do projeto é justamente
demonstrar entendimento do motor "por baixo".

**Alternativa considerada: auditoria via triggers de banco (nível de banco de dados).**
Rejeitada porque moveria a lógica de negócio para fora do código da aplicação (mais difícil
de testar unitariamente e de explicar como decisão de arquitetura da aplicação) — a
auditoria fica na camada de aplicação (`T-2.2.2`), disparada pelo mesmo código que executa
a transição.

## Consequências

- Toda nova transição futura (ex: reabrir uma solicitação rejeitada) exige atualizar a
  tabela de transições permitidas neste ADR e no motor — mudança centralizada, não
  espalhada pelo código.
- O estado `ABERTO` existe no modelo mas não é alcançável via UI nesta v1 — aceito como
  ponto de extensão futuro, documentado aqui para não ser confundido com dead code.
