
// src/app/layout.tsx
import type { Metadata } from "next";
import { Suspense } from "react";
import { Inter as FontSans } from "next/font/google";
import "./globals.css";

// Mantine
import { MantineProvider } from "@mantine/core";
import "@mantine/core/styles.css";
import { Notifications } from "@mantine/notifications";
import "@mantine/notifications/styles.css";
import { Toaster as SonnerToaster } from 'sonner'; // Import Sonner's Toaster

// Contexts
import { AuthProvider } from "@/contexts/AuthContext";
import { LanguageProvider } from "@/contexts/LanguageContext";

// Layout Components
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/footer";
import { ColorProvider } from "@/components/shared/color-provider";
// import AppInitializer from "@/components/AppInitializer";
import AffiliateTracker from "@/components/AffiliateTracker";


// Performance Components
import RoutePrefetcher from "@/components/shared/route-prefetcher";

// Font with performance optimizations
const inter = FontSans({ 
  subsets: ["latin"],
  display: 'swap',
  preload: true,
  fallback: ['system-ui', 'arial']
});

export const metadata: Metadata = {
  title: "Ecom Affiliate Platform",
  description: "Your platform description",
  // Preload critical resources
  other: {
    'theme-color': '#22c55e',
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

// Critical routes to prefetch
const criticalRoutes = [
  '/account/customer/orders',
  '/cart',
  '/search',
  '/products',
  '/sign-in',
  '/sign-up'
]

export default function RootLayout({
  children,
}: Readonly<{ 
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Preload critical resources */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="//res.cloudinary.com" />
        <link rel="dns-prefetch" href="//flagcdn.com" />

        {/* Preload critical images */}
        <link rel="preload" href="/icons/logo.svg" as="image" type="image/svg+xml" />
      </head>
      <body className={`${inter.className} bg-gray-50 text-gray-900`}>
        <ColorProvider
          attribute="class"
          // defaultTheme="systeem"
          enableSystem
          disableTransitionOnChange
        >
          <MantineProvider defaultColorScheme="light">
            <Notifications position="top-right" zIndex={1000} />
            <SonnerToaster richColors position="top-right" /> {/* For Sonner toasts */}
            <LanguageProvider>
              <AuthProvider>
                <Suspense fallback={null}>
                  <AffiliateTracker />
                  <RoutePrefetcher routes={criticalRoutes} />
                </Suspense>
                {/* <AppInitializer> */}
                  <div className='flex flex-col min-h-screen'>
                    <Header />
                    <main className='flex-1 flex flex-col p-4'>{children}</main>
                    <Footer />
                  </div>
                {/* </AppInitializer> */}
              </AuthProvider>
            </LanguageProvider>
          </MantineProvider>
        </ColorProvider>
      </body>
    </html>
  );
}
