import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { LanguageToggle } from "./components/language-toggle";
import { getLang } from "@/lib/lang";
import "./globals.css";

export const metadata: Metadata = {
  title: "CollectWise",
  description: "Waste collection check-in and SMS alerts for Desa Mentari, Block 2",
};

export const viewport: Viewport = {
  themeColor: "#1f6b3a",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { lang, t } = await getLang();
  return (
    <html lang={lang}>
      <body>
        <a className="skip-link" href="#main">
          {t.skipToContent}
        </a>
        <header className="site-header">
          <div className="inner">
            <Link href="/" className="brand">
              <strong>CollectWise</strong>
              <span>{t.place}</span>
            </Link>
            <LanguageToggle current={lang} label={t.language} />
          </div>
        </header>
        <main id="main">{children}</main>
        <footer className="site-footer">
          <div className="inner">{t.footer}</div>
        </footer>
      </body>
    </html>
  );
}
