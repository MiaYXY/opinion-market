import type { Metadata } from "next";
import "./globals.css";

import { SiteHeader } from "@/components/ui/site-header";

export const metadata: Metadata = {
  title: "Opinion Market",
  description: "Binary opinion aggregation platform MVP scaffold.",
};

type RootLayoutProps = {
  children: React.ReactNode;
};

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en">
      <body>
        <div className="min-h-screen">
          <SiteHeader />
          <main>{children}</main>
        </div>
      </body>
    </html>
  );
}
