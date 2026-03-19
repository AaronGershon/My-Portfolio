import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'LoL Stats — R0BIN SPARKLES',
  description: 'League of Legends stats tracker for R0BIN SPARKLES (EUNE)',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
