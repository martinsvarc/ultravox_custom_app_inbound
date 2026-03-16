"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function Sidebar() {
  const pathname = usePathname();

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
      </div>

      <div className="sidebar-footer">
        <div className="status-row">
          <div className="status-dot"></div>
          Agent online
        </div>
      </div>
    </nav>
  );
}
