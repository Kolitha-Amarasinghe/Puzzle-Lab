import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Link from "next/link";
import AuthButton from "@/lib/auth-button";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Puzzle Lab",
  description: "Generated logic puzzles. Solve them and beat your best time.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <header className="flex items-center justify-between p-4">
          <Link href="/" className="font-semibold hover:text-amber-500">
            ← Puzzle Lab
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/profile" className="hover:text-amber-500">Profile</Link>
            <AuthButton />
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
<span className="flex items-center gap-2">
  <img src="/icon.svg" alt="" width={28} height={28} />
  Puzzle Lab
</span>
