import { Outlet, useNavigate, Link } from "react-router-dom";
import { clearSession, getUser } from "../api";
import { ThemeToggle } from "./ThemeToggle";

export function Layout() {
  const navigate = useNavigate();
  const user = getUser();

  function handleLogout() {
    clearSession();
    navigate("/login");
  }

  return (
    <div className="app-shell">
      <nav className="app-nav">
        <Link to="/dashboard" className="app-nav-brand">
          Motor de Aprovação
        </Link>
        <div className="app-nav-actions">
          <ThemeToggle />
          {user && (
            <span className="app-nav-user">
              {user.name} <span className="role-badge">{user.role}</span>
            </span>
          )}
          <Link to="/requests/new">Nova solicitação</Link>
          <button onClick={handleLogout}>Sair</button>
        </div>
      </nav>
      <main className="app-content">
        <Outlet />
      </main>
    </div>
  );
}
