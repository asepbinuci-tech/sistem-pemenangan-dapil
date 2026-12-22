import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sistem Pemenangan Dapil Kota",
  description: "MVP Sistem Pemenangan Dapil - Manajemen Relawan, Calon Pemilih, dan Proyeksi Suara",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body className="antialiased">{children}</body>
    </html>
  );
}
