
// src/app/[locale]/layout.tsx
import type { Metadata } from "next";
import { Suspense } from "react";

import { Inter as FontSans } from "next/font/google";
import "./globals.css";
import { getDirection } from '@/i18n-config'

// Mantine
import { MantineProvider } from "@mantine/core";
import "@mantine/core/styles.css";
import { Notifications } from "@mantine/notifications";
import "@mantine/notifications/styles.css";
import { Toaster as SonnerToaster } from 'sonner'; // Import Sonner's Toaster

// Contexts
import { AuthProvider } from "@/contexts/AuthContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { getMessages } from 'next-intl/server';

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

import {NextIntlClientProvider, hasLocale} from 'next-intl';
import {notFound} from 'next/navigation';
import {routing} from '@/i18n/routing';
import {setRequestLocale} from 'next-intl/server';
type Props = {
  children: React.ReactNode;
  params: {locale: string};
};
 
export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export default async function LocaleLayout({children, params}: Props) {

   const {locale} = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);
  const messages = await getMessages();
  // const dir = locale === "ar" ? "rtl" : "ltr";

  return (
    <html  lang={locale}
      dir={getDirection(locale) === 'rtl' ? 'rtl' : 'ltr'}
      suppressHydrationWarning >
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
          // defaultTheme="system"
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
                <NextIntlClientProvider locale={locale} messages={messages}>
                  <div className='flex flex-col min-h-screen'>
                    <Header />
                    <main className='flex-1 flex flex-col p-4'>{children}</main>
                    <Footer />
                  </div>
                </NextIntlClientProvider>
               
              </AuthProvider>
            </LanguageProvider>
          </MantineProvider>
        </ColorProvider>
      </body>
    </html>
  );
}
