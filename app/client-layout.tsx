"use client";

import { useState, useEffect } from "react";
import { Sidebar } from "./sidebar";
import { I18nProvider } from "@/lib/i18n";

export function ClientLayout({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Render a minimal shell on the server / before hydration.
  // Once mounted on the client, render the full UI with i18n + sidebar.
  // This prevents hydration mismatches from localStorage-based state
  // and browser extensions (GHL, etc.) injecting DOM nodes.
  if (!mounted) {
    return (
      <div className="layout">
        <nav className="sidebar">
          <div className="sidebar-brand">
            <div className="tag">Voice AI</div>
            <h1>
              Father &<br />
              Sun Solar
            </h1>
          </div>
        </nav>
        <main className="main">{children}</main>
      </div>
    );
  }

  return (
    <I18nProvider>
      <div className="layout">
        <Sidebar />
        <main className="main">{children}</main>
      </div>
      <div className="toast" id="toast">
        <div className="toast-dot"></div>
        <span id="toast-msg">Settings saved</span>
      </div>
    </I18nProvider>
  );
}
