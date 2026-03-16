import type { Metadata } from "next";
import "./globals.css";
import { Sidebar } from "./sidebar";

export const metadata: Metadata = {
  title: "Voice AI — Father & Sun Solar",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <div className="layout">
          <Sidebar />
          <main className="main">{children}</main>
        </div>
        <div className="toast" id="toast">
          <div className="toast-dot"></div>
          <span id="toast-msg">Settings saved</span>
        </div>
      </body>
    </html>
  );
}
