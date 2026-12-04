import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, saveSession, ApiError } from "../api";
import { ThemeToggle } from "../components/ThemeToggle";
import { DEMO_ACCOUNTS, DEMO_MODE, GITHUB_URL } from "../demoAccounts";

export function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await signIn(email, password);
  }

  async function signIn(emailValue: string, passwordValue: string) {
    setError(null);
    setLoading(true);
    try {
      const { token, user } = await api.login({ email: emailValue, password: passwordValue });
      saveSession(token, user);
      navigate("/dashboard");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Erro ao entrar. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <form onSubmit={handleSubmit} className="auth-form">
        <div className="theme-row">
          <ThemeToggle />
        </div>
        <h1>Motor de Aprovação</h1>
        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>
        <label>
          Senha
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        {error && <p role="alert" className="error-message">{error}</p>}
        <button type="submit" disabled={loading}>
          {loading ? "Entrando..." : "Entrar"}
        </button>
        <p>
          Não tem conta? <Link to="/register">Criar conta</Link>
        </p>
        {DEMO_MODE && (
          <section className="demo-box" aria-label="Contas de demonstração">
            <p>
              Fluxo de aprovação com controle de acesso por papel. O solicitante cria pedidos, o
              aprovador aprova ou rejeita, e cada mudança de estado fica na auditoria.{" "}
              <a href={GITHUB_URL} target="_blank" rel="noreferrer">
                Código no GitHub
              </a>
            </p>
            <div className="demo-buttons">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.role}
                  type="button"
                  className="demo-button"
                  disabled={loading}
                  onClick={() => signIn(account.email, account.password)}
                >
                  Entrar como {account.label}
                </button>
              ))}
            </div>
            <p>Contas de demonstração, com senha pública. Não use dados reais.</p>
          </section>
        )}
      </form>
    </div>
  );
}
