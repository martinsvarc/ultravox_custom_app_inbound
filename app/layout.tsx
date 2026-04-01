import type { Metadata } from "next";
import "./globals.css";
import { Sidebar } from "./sidebar";
import { I18nProvider } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Voice AI — Father & Sun Solar",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('theme');if(t==='light')document.documentElement.setAttribute('data-theme','light')}catch(e){}})()`,
          }}
        />
      </head>
      <body>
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
      </body>
    </html>
  );
}
