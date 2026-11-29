import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    default: "Harbor — Branded Client Portals for Freelancers & Agencies",
    template: "%s | Harbor",
  },
  description:
    "A calm harbor for client work. Share live project status, milestones, deliverables, invoices, and updates in one passwordless link.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.className} min-h-screen bg-background text-foreground`}>
        {children}
      </body>
    </html>
  );
}
