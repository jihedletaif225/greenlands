/* eslint-disable @typescript-eslint/no-require-imports */
/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      // greenland-EXACT SPACING SYSTEM (Enhanced)
      spacing: {
        'greenland-0': '0px',      // --greenland-space-0
        'greenland-xs': '2px',     // --greenland-space-xs: 0.125rem
        'greenland-sm': '4px',     // --greenland-space-sm: 0.25rem  
        'greenland': '8px',        // --greenland-space-md: 0.5rem
        'greenland-lg': '12px',    // --greenland-space-lg: 0.75rem
        'greenland-xl': '16px',    // --greenland-space-xl: 1rem
        'greenland-2xl': '20px',   // --greenland-space-2xl: 1.25rem
        'greenland-3xl': '24px',   // --greenland-space-3xl: 1.5rem
        'greenland-4xl': '32px',   // --greenland-space-4xl: 2rem
        'card-gap': '12px',     // greenland desktop grid gap
        'card-gap-sm': '8px',   // greenland mobile grid gap
        'card-padding': '8px',  // greenland card internal padding
      },
      // greenland-EXACT TYPOGRAPHY
      fontSize: {
        'greenland-xs': '11px',    // --greenland-font-size-xs
        'greenland-sm': '12px',    // --greenland-font-size-sm
        'greenland-base': '14px',  // --greenland-font-size-base
        'greenland-lg': '16px',    // --greenland-font-size-lg
        'greenland-xl': '20px',    // --greenland-font-size-xl
        'greenland-2xl': '28px',   // --greenland-font-size-2xl
        'greenland-3xl': '36px',   // --greenland-font-size-3xl
      },
      lineHeight: {
        'greenland-xs': '16px',    // --greenland-line-height-xs
        'greenland-sm': '18px',    // --greenland-line-height-sm
        'greenland-base': '20px',  // --greenland-line-height-base
        'greenland-lg': '24px',    // --greenland-line-height-lg
      },
      width: {
        'card-search-min': '220px', // greenland search card minimum
        'card-search-max': '260px', // greenland search card maximum
        'card-carousel-min': '160px', // greenland carousel minimum
        'card-carousel-max': '180px', // greenland carousel maximum
        'card-grid-desktop': '240px', // greenland fixed desktop grid width
      },
      height: {
        'card-image-search': '200px', // greenland search image height
        'card-image-carousel': '150px', // greenland carousel image height
        'card-image-grid': '180px', // greenland grid image height
      },
      aspectRatio: {
        'product': '1 / 1', // Keep for fallback
        'fashion': '3 / 4', // Keep for fashion items
      },
      colors: {
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        chart: {
          '1': 'hsl(var(--chart-1))',
          '2': 'hsl(var(--chart-2))',
          '3': 'hsl(var(--chart-3))',
          '4': 'hsl(var(--chart-4))',
          '5': 'hsl(var(--chart-5))',
        },
        brand: {
          primary: 'var(--brand-primary)',
          'primary-foreground': 'var(--brand-primary-foreground)',
          secondary: 'var(--brand-secondary)',
          accent: 'var(--brand-accent)',
          'accent-hover': 'var(--brand-accent-hover)',
        },
        // greenland Brand Colors - Centralized via CSS Variables
        greenland: {
          primary: 'var(--greenland-primary)',
          secondary: 'var(--greenland-secondary)',
          text: {
            primary: 'var(--greenland-text-primary)',
            secondary: 'var(--greenland-text-secondary)',
            muted: 'var(--greenland-text-muted)',
          },
          footer: {
            top: 'var(--greenland-footer-top)',
            main: 'var(--greenland-footer-main)',
            bottom: 'var(--greenland-footer-bottom)',
            text: 'var(--greenland-footer-text)',
            link: 'var(--greenland-footer-link)',
            'link-hover': 'var(--greenland-footer-link-hover)',
            divider: 'var(--greenland-footer-divider)',
          },
          link: {
            DEFAULT: 'var(--greenland-link-primary)',
            primary: 'var(--greenland-link-primary)',
            hover: 'var(--greenland-link-hover)',
          },
          orange: 'var(--greenland-orange)',
          'orange-dark': 'var(--greenland-orange-dark)',
          blue: 'var(--greenland-blue)',
          star: 'var(--greenland-star)',
          green: 'var(--greenland-green)',
          red: 'var(--greenland-red)',
          yellow: 'var(--greenland-yellow)',
          background: 'var(--greenland-background)',
          border: 'var(--greenland-border-light)',
          'border-light': 'var(--greenland-border-faint)',
        },
      },
      fontFamily: {
        'greenland': ['"greenland Ember"', 'Arial', 'sans-serif'],
        'sans': ['"greenland Ember"', 'Arial', 'sans-serif'],
      },
      boxShadow: {
        'greenland': '0px 2px 5px rgba(15, 17, 17, 0.15)',        // --greenland-shadow
        'greenland-hover': '0px 0px 14px rgba(15, 17, 17, 0.5)',  // --greenland-shadow-hover
        'greenland-subtle': '0px 2px 8px rgba(15, 17, 17, 0.08)', // --greenland-shadow-subtle
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
}
