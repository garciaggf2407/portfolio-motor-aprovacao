import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api, RequestDetail as RequestDetailType, ApiError, getUser } from "../api";

export function RequestDetail() {
  const { id } = useParams<{ id: string }>();
  const [request, setRequest] = useState<RequestDetailType | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [deciding, setDeciding] = useState(false);

  const user = getUser();
  const canDecide = user?.role === "APROVADOR" || user?.role === "ADMIN";

  const load = useCallback(() => {
    if (!id) return;
    setLoading(true);
    api
      .getRequest(id)
      .then(setRequest)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Erro ao carregar solicitação."))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleDecision(decision: "approve" | "reject") {
    if (!id) return;
    setActionError(null);
    setDeciding(true);
    try {
      if (decision === "approve") {
        await api.approve(id);
      } else {
        await api.reject(id);
      }
      load(); // atualiza a tela com o novo status + timeline, sem reload manual
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Erro ao decidir sobre a solicitação.");
    } finally {
      setDeciding(false);
    }
  }

  if (loading) return <p>Carregando...</p>;
  if (error) return <p role="alert" className="error-message">{error}</p>;
  if (!request) return null;

  const canAct = canDecide && request.status === "EM_ANALISE";

  return (
    <div>
      <h1>{request.title}</h1>
      <span className={`status-badge status-${request.status.toLowerCase()}`}>{request.status}</span>
      <p className="request-description">{request.description}</p>

      {canAct && (
        <div className="decision-actions">
          <button onClick={() => handleDecision("approve")} disabled={deciding}>
            Aprovar
          </button>
          <button onClick={() => handleDecision("reject")} disabled={deciding} className="reject-button">
            Rejeitar
          </button>
        </div>
      )}
      {actionError && <p role="alert" className="error-message">{actionError}</p>}

      <h2>Timeline de auditoria</h2>
      <ol className="timeline">
        {request.auditLog.map((entry) => (
          <li key={entry.id}>
            <span>{entry.fromStatus ?? "criado"} → {entry.toStatus}</span>
            <time>{new Date(entry.createdAt).toLocaleString("pt-BR")}</time>
          </li>
        ))}
      </ol>
    </div>
  );
}
