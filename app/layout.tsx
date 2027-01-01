import type { Metadata, Viewport } from "next";
import { Inter, Poppins } from "next/font/google";
import "./globals.css";
import { InstallPromptProvider } from "@/components/InstallPrompt";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import ToastProvider from "@/components/ToastProvider";
import ButtonLoadingProvider from "@/components/ButtonLoadingProvider";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const poppins = Poppins({ subsets: ["latin"], weight: ["600"], variable: "--font-poppins" });

export const metadata: Metadata = {
  title: {
    default: "Mavuno | by VYQOR Labs",
    template: "%s | Mavuno",
  },
  description: "Field work, farmer payments, and earnings for Kenyan agriculture.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Mavuno",
  },
  other: {
    "apple-mobile-web-app-capable": "yes",
  },
  icons: {
    icon: [
      { url: "/icons/favicon.ico", sizes: "16x16 32x32", type: "image/x-icon" },
      { url: "/icons/favicon.png", sizes: "32x32", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#C2410C",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${poppins.variable}`}>
      <body><InstallPromptProvider><ToastProvider><ButtonLoadingProvider /><ServiceWorkerRegister />{children}</ToastProvider></InstallPromptProvider></body>
    </html>
  );
}
