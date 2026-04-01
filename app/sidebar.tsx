"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export function Sidebar() {
  const pathname = usePathname();
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("theme") as "dark" | "light" | null;
    const initial = stored || "dark";
    setTheme(initial);
    document.documentElement.setAttribute("data-theme", initial);
    setMounted(true);
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("theme", next);
  }

  return (
    <nav className="sidebar">
      <div className="sidebar-brand">
        <div className="tag">Voice AI</div>
        <h1>
          Father &<br />
          Sun Solar
        </h1>
      </div>

      <div className="nav">
        <Link
          href="/"
          className={`nav-item ${pathname === "/" ? "active" : ""}`}
        >
          <span className="nav-dot"></span>
          Call Log
        </Link>
        <Link
          href="/settings"
          className={`nav-item ${pathname === "/settings" ? "active" : ""}`}
        >
          <span className="nav-dot"></span>
          Settings
        </Link>
        <Link
          href="/configuration"
          className={`nav-item ${pathname === "/configuration" ? "active" : ""}`}
        >
          <span className="nav-dot"></span>
          Script Editor
        </Link>
      </div>

      <div className="sidebar-footer">
        <div className="status-row">
          <div className="status-dot"></div>
          Agent online
        </div>
        <button className="theme-toggle" onClick={toggleTheme} suppressHydrationWarning>
          {mounted ? (
            theme === "dark" ? (
              <svg viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="5" />
                <line x1="12" y1="1" x2="12" y2="3" />
                <line x1="12" y1="21" x2="12" y2="23" />
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                <line x1="1" y1="12" x2="3" y2="12" />
                <line x1="21" y1="12" x2="23" y2="12" />
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            )
          ) : null}
          {mounted ? (theme === "dark" ? "Light mode" : "Dark mode") : ""}
        </button>
      </div>
    </nav>
  );
}
