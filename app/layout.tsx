import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { ClientAuthProvider } from "@/context/ClientAuthContext";
import AppShell from "@/components/AppShell";

export const metadata: Metadata = {
  title: "CoreERP | Client Transactions, Merchant Detailing & P&L",
  description:
    "Enterprise self-hosted financial ERP for client transactions, merchant detailing, double-entry bookkeeping, and profit-and-loss management.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-canvas-subtle text-ink antialiased">
        <AuthProvider>
          <ClientAuthProvider>
            <AppShell>{children}</AppShell>
          </ClientAuthProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
