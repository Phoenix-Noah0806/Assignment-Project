import type { Metadata } from "next";

import "@/app/globals.css";

export const metadata: Metadata = {
  title: "AasaMedChem Inventory",
  description: "Inventory, quotation, and order management system for the AasaMedChem assignment.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
