import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CALEBREVIEW Lead Gen",
  description: "Lead generation, website auditing, and outreach in one dashboard.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
