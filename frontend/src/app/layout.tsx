
// src/app/layout.tsx
import type { Metadata } from "next";
import { Suspense } from "react";
import { Inter as FontSans } from "next/font/google";
import "./globals.css";

// Mantine
import { MantineProvider, ColorSchemeScript } from "@mantine/core";
import "@mantine/core/styles.css";
import { Notifications } from "@mantine/notifications";
import "@mantine/notifications/styles.css";
import { Toaster as SonnerToaster } from 'sonner'; // Import Sonner's Toaster

// Contexts
import { AuthProvider } from "@/contexts/AuthContext";
import { CartProvider } from "@/contexts/CartContext";

// Layout Components
import Navbar from "@/components/layout/Navbar";
import AppInitializer from "@/components/AppInitializer";
import AffiliateTracker from "@/components/AffiliateTracker";

// Font
const inter = FontSans({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Ecom Affiliate Platform",
  description: "Your platform description",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <ColorSchemeScript defaultColorScheme="light" />
      </head>
      <body className={`${inter.className} bg-gray-50 text-gray-900`}>
        <MantineProvider defaultColorScheme="light">
          <Notifications position="top-right" zIndex={1000} />
          <SonnerToaster richColors position="top-right" /> {/* For Sonner toasts */}
          <AuthProvider>
            <CartProvider>
              <Suspense fallback={null}>
                <AffiliateTracker />
              </Suspense>
              <AppInitializer>
                <Navbar />
                <main>{children}</main>
              </AppInitializer>
            </CartProvider>
          </AuthProvider>
        </MantineProvider>
      </body>
    </html>
  );
}
