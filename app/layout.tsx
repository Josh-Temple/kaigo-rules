import ServiceNavigation from "../components/service-navigation";
import type { Metadata } from "next";
import { SITE_ORIGIN } from "../lib/site-metadata";
import { Analytics } from "@vercel/analytics/next";
import Link from "next/link";
import SiteFeedbackLink from "../components/site-feedback-link";
import "./globals.css";
import "./reader.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: {
    default: "介護のきまり事典 | 制度の根拠と実務をつなぐ",
    template: "%s | 介護のきまり事典",
  },
  description: "介護保険法、基準省令、解釈通知、報酬、厚生労働省Q&Aを関係付け、実務上の疑問から公式の根拠へたどれるように整理します。",
  verification: {
    google: "rybNwXzPP_yRhV4fB5N2cxikvr3Dd0KttTecNuRNqP8",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja">
      <body>
        <header className="site-header">
          <Link className="brand" href="/">介護のきまり事典</Link>
          <ServiceNavigation />
        </header>
        <main>{children}</main>
        {process.env.VERCEL === "1" ? <Analytics /> : null}
        <footer className="site-footer">
          <p>
            厚生労働省・e-Gov等の公開資料をもとに整理しています。公式な解釈や個別案件への判断を示すものではありません。
            重要な判断は原典と所管行政庁等で確認してください。
          </p>
          <div className="footer-links">
            <Link href="/about">利用上の注意・免責事項</Link>
            <SiteFeedbackLink />
          </div>
        </footer>
      </body>
    </html>
  );
}

