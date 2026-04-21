import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Brokerage Invoicing",
  description: "Track trades and bill clients.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
