import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import WalletProvider from "@/providers/WalletProvider";
import SocketProvider from "@/providers/SocketProvider";
import WalletButton from "@/components/ui/WalletButton";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Lobster Race - Bet SOL on Lobster Racing",
  description: "6 lobsters race. You bet. Winner takes the pool.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-gray-950 text-white min-h-screen`}
      >
        <WalletProvider>
          <SocketProvider>
            <header className="border-b border-gray-800 px-6 py-4">
              <div className="max-w-7xl mx-auto flex items-center justify-between">
                <a href="/" className="flex items-center gap-3">
                  <span className="text-3xl">🦞</span>
                  <div>
                    <h1 className="text-xl font-bold bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent">
                      LOBSTER RACE
                    </h1>
                    <p className="text-xs text-gray-500">Bet & Race</p>
                  </div>
                </a>
                <WalletButton />
              </div>
            </header>
            <main className="p-6">
              {children}
            </main>
          </SocketProvider>
        </WalletProvider>
      </body>
    </html>
  );
}
