import { useState, useEffect } from "react";
import Login from "./components/Login.jsx";
import Dashboard from "./components/Dashboard.jsx";

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  // Restore session on page load
  useEffect(() => {
    const saved = sessionStorage.getItem("acr_user");
    if (saved) {
      try { setUser(JSON.parse(saved)); } catch {}
    }
    setChecking(false);
  }, []);

  const handleLogin = (u) => setUser(u);

  const handleLogout = () => {
    sessionStorage.removeItem("acr_user");
    setUser(null);
  };

  if (checking) return null;

  return user
    ? <Dashboard user={user} onLogout={handleLogout} />
    : <Login onLogin={handleLogin} />;
}
