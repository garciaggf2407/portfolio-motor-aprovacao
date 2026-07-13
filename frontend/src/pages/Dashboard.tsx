import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, RequestItem, RequestStatus, ApiError } from "../api";

const STATUS_OPTIONS: (RequestStatus | "TODOS")[] = [
  "TODOS",
  "EM_ANALISE",
  "APROVADO",
  "REJEITADO",
  "CONCLUIDO",
];

export function Dashboard() {
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<RequestStatus | "TODOS">("TODOS");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .listRequests(statusFilter === "TODOS" ? undefined : statusFilter)
      .then((data) => {
        if (!cancelled) setRequests(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "Erro ao carregar solicitações.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [statusFilter]);

  return (
    <div>
      <h1>Solicitações</h1>

      <label>
        Filtrar por status
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as RequestStatus | "TODOS")}>
          {STATUS_OPTIONS.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </label>

      {error && <p role="alert" className="error-message">{error}</p>}
      {loading && <p>Carregando...</p>}

      {!loading && requests.length === 0 && <p>Nenhuma solicitação encontrada.</p>}

      <ul className="request-list">
        {requests.map((request) => (
          <li key={request.id}>
            <Link to={`/requests/${request.id}`}>
              <strong>{request.title}</strong>
              <span className={`status-badge status-${request.status.toLowerCase()}`}>
                {request.status}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
