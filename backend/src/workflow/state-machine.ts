import { RequestStatus } from "@prisma/client";

export class InvalidTransitionError extends Error {
  constructor(from: RequestStatus, to: RequestStatus) {
    super(`Transicao invalida: ${from} -> ${to}`);
    this.name = "InvalidTransitionError";
  }
}

export type WorkflowAction = "enviar_para_analise" | "aprovar" | "rejeitar" | "concluir";

// Fonte da verdade: docs/adr/001-state-machine.md
const ALLOWED_TRANSITIONS: Record<RequestStatus, Partial<Record<WorkflowAction, RequestStatus>>> = {
  ABERTO: { enviar_para_analise: "EM_ANALISE" },
  EM_ANALISE: { aprovar: "APROVADO", rejeitar: "REJEITADO" },
  APROVADO: { concluir: "CONCLUIDO" },
  REJEITADO: {},
  CONCLUIDO: {},
};

export interface TransitionResult {
  fromStatus: RequestStatus;
  toStatus: RequestStatus;
}

/**
 * Funcao pura: dado o estado atual e a acao desejada, retorna o novo estado
 * ou lanca InvalidTransitionError. Nao toca banco de dados -- quem chama
 * decide o que fazer com o TransitionResult (ex: persistir + auditar).
 */
export function applyTransition(currentStatus: RequestStatus, action: WorkflowAction): TransitionResult {
  const nextStatus = ALLOWED_TRANSITIONS[currentStatus]?.[action];

  if (!nextStatus) {
    const attemptedTarget = ACTION_TARGET_HINT[action];
    throw new InvalidTransitionError(currentStatus, attemptedTarget ?? currentStatus);
  }

  return { fromStatus: currentStatus, toStatus: nextStatus };
}

// Usado somente para montar uma mensagem de erro legivel quando a transicao
// nao esta disponivel a partir do estado atual.
const ACTION_TARGET_HINT: Record<WorkflowAction, RequestStatus> = {
  enviar_para_analise: "EM_ANALISE",
  aprovar: "APROVADO",
  rejeitar: "REJEITADO",
  concluir: "CONCLUIDO",
};
