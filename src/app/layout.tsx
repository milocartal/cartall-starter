import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { TRPCReactProvider } from "@/trpc/react";
import { Toaster } from "sonner";
import { SidebarProvider } from "@/components/ui/sidebar";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"]
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"]
});

export const metadata: Metadata = {
  title: {
    default: "Cart'All Starter",
    template: "%s | Cart'All Starter"
  },
  description:
    "Un starter Next.js production-ready avec authentification complète, tRPC, Prisma et plus encore. Commencez votre projet en quelques minutes.",
  keywords: [
    "Next.js",
    "React",
    "TypeScript",
    "Starter",
    "tRPC",
    "Prisma",
    "Better Auth",
    "Tailwind CSS"
  ],
  authors: [{ name: "Milo Cartal", url: "https://github.com/milocartal" }],
  creator: "Milo Cartal",
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: "https://cartall-starter.vercel.app",
    title: "Cart'All Starter",
    description:
      "Un starter Next.js production-ready avec authentification complète, tRPC, Prisma et plus encore.",
    siteName: "Cart'All Starter"
  },
  twitter: {
    card: "summary_large_image",
    title: "Cart'All Starter",
    description:
      "Un starter Next.js production-ready avec authentification complète, tRPC, Prisma et plus encore.",
    creator: "@milocartal"
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1
    }
  }
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <TRPCReactProvider>
          <SidebarProvider className="w-full">{children}</SidebarProvider>
        </TRPCReactProvider>
        <Toaster />
      </body>
    </html>
  );
}
