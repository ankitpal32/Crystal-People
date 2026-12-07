import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Crystal People",
  description: "Monthly performance check-ins for Crystal Group",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
