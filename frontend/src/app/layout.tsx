
// src/app/layout.tsx
import type { Metadata } from "next";
import { Inter as FontSans } from "next/font/google";
import "./globals.css";

// Mantine
import { MantineProvider, ColorSchemeScript } from "@mantine/core";
import "@mantine/core/styles.css";
import { Notifications } from "@mantine/notifications";
import "@mantine/notifications/styles.css";

// Contexts
import { AuthProvider } from "@/contexts/AuthContext";
import { CartProvider } from "@/contexts/CartContext";

// Layout Components
import Navbar from "@/components/layout/Navbar";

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
        <ColorSchemeScript defaultColorScheme="auto" />
      </head>
      <body className={`${inter.className} bg-gray-50 text-gray-900`}>
        <MantineProvider defaultColorScheme="auto">
          <Notifications position="top-right" zIndex={1000} />
          <AuthProvider>
            <CartProvider>
              <Navbar />
              <main> {/* Changed from div className="flex" to main */}
                {children}
              </main>
            </CartProvider>
          </AuthProvider>
        </MantineProvider>
      </body>
    </html>
  );
}
