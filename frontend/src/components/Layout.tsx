import { useState, type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { useTheme } from "../hooks/useTheme";

export default function Layout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { theme, toggle } = useTheme();
  const link = ({ isActive }: { isActive: boolean }) => (isActive ? "nav-link active" : "nav-link");

  return (
    <div className="shell">
      <header className="header">
        <button
          className="btn icon menu-btn"
          aria-label="Toggle navigation"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          ☰
        </button>
        <NavLink to="/" className="brand">
          ✚ CareBoard
        </NavLink>
        <nav className="top-nav" aria-label="Primary">
          <NavLink to="/" end className={link}>
            Dashboard
          </NavLink>
          <NavLink to="/patients" className={link}>
            Patients
          </NavLink>
        </nav>
        <button className="btn" onClick={toggle} aria-label="Toggle dark mode">
          {theme === "dark" ? "☀ Light" : "☾ Dark"}
        </button>
      </header>
      <aside className={open ? "sidebar open" : "sidebar"} onClick={() => setOpen(false)}>
        <NavLink to="/" end className={link}>
          🏠 Overview
        </NavLink>
        <NavLink to="/patients" end className={link}>
          👥 All patients
        </NavLink>
        <NavLink to="/patients/new" className={link}>
          ➕ New patient
        </NavLink>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
