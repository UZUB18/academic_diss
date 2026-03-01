import type { Metadata } from "next";
import { Anton, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const anton = Anton({
  variable: "--font-anton",
  subsets: ["latin"],
  weight: "400",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "The Romanian Academic Symptom",
  description: "A psychoanalytic critique of Romanian university ecosystems.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${anton.variable} ${jetbrainsMono.variable} font-mono antialiased bg-bg text-fg overflow-x-hidden`}
      >
        <div className="noise-overlay" />
        {children}
      </body>
    </html>
  );
}
