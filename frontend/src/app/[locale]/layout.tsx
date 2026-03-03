
// src/app/[locale]/layout.tsx
import type { Metadata } from "next";
import { Suspense } from "react";

import "./globals.css";
import { getDirection } from '@/i18n-config'


import { Toaster as SonnerToaster } from 'sonner'; // Import Sonner's Toaster

// Contexts
import { UserProvider } from "@/components/providers/user-provider";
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

import { BRAND, ROUTES } from "@/lib/constants";

export const metadata: Metadata = {
  title: BRAND.NAME,
  description: BRAND.DESCRIPTION,
  other: {
    'theme-color': '#0b7b3c', // GreenLands Primary
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

// Handled via ROUTES_CONFIG

import { NextIntlClientProvider, hasLocale } from 'next-intl';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import { setRequestLocale } from 'next-intl/server';
type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: Props) {

  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);
  const messages = await getMessages();
  // const dir = locale === "ar" ? "rtl" : "ltr";

  return (
    <html lang={locale}
      dir={getDirection(locale) === 'rtl' ? 'rtl' : 'ltr'}
      suppressHydrationWarning >
      <head>
        {/* Preload critical resources */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="//res.cloudinary.com" />
        <link rel="dns-prefetch" href="//flagcdn.com" />

        {/* Remove logo preload - it's not critical and causes warnings */}
        {/* <link rel="preload" href="/icons/logo.svg" as="image" type="image/svg+xml" /> */}
      </head>
      <body className="antialiased" suppressHydrationWarning>
        <ColorProvider
          attribute="class"
          // defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <SonnerToaster richColors position="top-right" /> {/* For Sonner toasts */}
          <LanguageProvider>
            <UserProvider>
              <Suspense fallback={null}>
                <AffiliateTracker />
                <RoutePrefetcher routes={ROUTES.CRITICAL_ROUTES as unknown as string[]} />
              </Suspense>
              <NextIntlClientProvider locale={locale} messages={messages}>
                <div className='flex flex-col min-h-screen' suppressHydrationWarning>
                  <Header />
                  <main className='flex-1 flex flex-col p-4'>{children}</main>
                  <Footer />
                </div>
              </NextIntlClientProvider>

            </UserProvider>
          </LanguageProvider>

        </ColorProvider>
      </body>
    </html>
  );
}
