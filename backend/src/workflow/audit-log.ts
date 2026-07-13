import { PrismaClient, RequestStatus, Prisma } from "@prisma/client";
import { prisma } from "../prisma";

type PrismaOrTx = PrismaClient | Prisma.TransactionClient;

export interface AuditableTransition {
  fromStatus: RequestStatus | null;
  toStatus: RequestStatus;
}

/**
 * Registra uma transicao de estado no AuditLog. Nao existe update/delete
 * exposto para esta entidade em nenhuma rota (ver docs/adr/001-state-machine.md) --
 * este e o UNICO ponto de escrita do audit log.
 *
 * Aceita um client ou transaction (`tx`) para que a escrita do audit log
 * participe da MESMA transacao que atualiza Request.status -- essencial
 * para que "estado atualizado" e "auditoria registrada" nunca divirjam.
 *
 * fromStatus e null apenas na criacao da solicitacao (nao ha estado anterior
 * de verdade); toda transicao gerada por applyTransition() ja vem com
 * fromStatus preenchido.
 */
export async function recordTransition(
  client: PrismaOrTx,
  requestId: string,
  authorId: string,
  transition: AuditableTransition,
) {
  return client.auditLog.create({
    data: {
      requestId,
      authorId,
      fromStatus: transition.fromStatus,
      toStatus: transition.toStatus,
    },
  });
}

export interface TimelineEntry {
  id: string;
  fromStatus: RequestStatus | null;
  toStatus: RequestStatus;
  authorId: string;
  createdAt: Date;
}

/**
 * Reconstroi a timeline completa de uma solicitacao a partir do audit log,
 * em ordem cronologica. Fonte unica de verdade para "o que aconteceu" --
 * nao depende do campo Request.status (que so guarda o estado ATUAL).
 */
export async function getTimeline(requestId: string): Promise<TimelineEntry[]> {
  return prisma.auditLog.findMany({
    where: { requestId },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      fromStatus: true,
      toStatus: true,
      authorId: true,
      createdAt: true,
    },
  });
}
