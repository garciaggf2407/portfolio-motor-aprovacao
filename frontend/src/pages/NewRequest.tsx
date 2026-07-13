import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, ApiError } from "../api";

export function NewRequest() {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!title.trim() || !description.trim()) {
      setError("Título e descrição são obrigatórios.");
      return;
    }

    setSubmitting(true);
    try {
      await api.createRequest({ title, description });
      navigate("/dashboard");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Erro ao criar solicitação.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <h1>Nova solicitação</h1>
      <form onSubmit={handleSubmit} className="request-form">
        <label>
          Título
          <input value={title} onChange={(e) => setTitle(e.target.value)} required />
        </label>
        <label>
          Descrição
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={5}
            required
          />
        </label>
        {error && <p role="alert" className="error-message">{error}</p>}
        <button type="submit" disabled={submitting}>
          {submitting ? "Enviando..." : "Enviar solicitação"}
        </button>
      </form>
    </div>
  );
}
