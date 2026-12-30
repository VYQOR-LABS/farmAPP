import type { Metadata, Viewport } from "next";
import { Inter, Poppins } from "next/font/google";
import "./globals.css";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import ToastProvider from "@/components/ToastProvider";
import ButtonLoadingProvider from "@/components/ButtonLoadingProvider";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const poppins = Poppins({ subsets: ["latin"], weight: ["600"], variable: "--font-poppins" });

export const metadata: Metadata = {
  title: "PayAssure Farm",
  description: "Plowing jobs and payments for Kenyan farmers",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#F97316",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${poppins.variable}`}>
      <body><ToastProvider><ButtonLoadingProvider /><ServiceWorkerRegister />{children}</ToastProvider></body>
    </html>
  );
}
