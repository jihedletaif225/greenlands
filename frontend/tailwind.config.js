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
      // AMAZON-EXACT SPACING SYSTEM (Enhanced)
      spacing: {
        'amazon-0': '0px',      // --amazon-space-0
        'amazon-xs': '2px',     // --amazon-space-xs: 0.125rem
        'amazon-sm': '4px',     // --amazon-space-sm: 0.25rem  
        'amazon': '8px',        // --amazon-space-md: 0.5rem
        'amazon-lg': '12px',    // --amazon-space-lg: 0.75rem
        'amazon-xl': '16px',    // --amazon-space-xl: 1rem
        'amazon-2xl': '20px',   // --amazon-space-2xl: 1.25rem
        'amazon-3xl': '24px',   // --amazon-space-3xl: 1.5rem
        'amazon-4xl': '32px',   // --amazon-space-4xl: 2rem
        'card-gap': '12px',     // Amazon desktop grid gap
        'card-gap-sm': '8px',   // Amazon mobile grid gap
        'card-padding': '8px',  // Amazon card internal padding
      },
      // AMAZON-EXACT TYPOGRAPHY
      fontSize: {
        'amazon-xs': '11px',    // --amazon-font-size-xs
        'amazon-sm': '12px',    // --amazon-font-size-sm
        'amazon-base': '14px',  // --amazon-font-size-base
        'amazon-lg': '16px',    // --amazon-font-size-lg
        'amazon-xl': '20px',    // --amazon-font-size-xl
        'amazon-2xl': '28px',   // --amazon-font-size-2xl
        'amazon-3xl': '36px',   // --amazon-font-size-3xl
      },
      lineHeight: {
        'amazon-xs': '16px',    // --amazon-line-height-xs
        'amazon-sm': '18px',    // --amazon-line-height-sm
        'amazon-base': '20px',  // --amazon-line-height-base
        'amazon-lg': '24px',    // --amazon-line-height-lg
      },
      width: {
        'card-search-min': '220px', // Amazon search card minimum
        'card-search-max': '260px', // Amazon search card maximum
        'card-carousel-min': '160px', // Amazon carousel minimum
        'card-carousel-max': '180px', // Amazon carousel maximum
        'card-grid-desktop': '240px', // Amazon fixed desktop grid width
      },
      height: {
        'card-image-search': '200px', // Amazon search image height
        'card-image-carousel': '150px', // Amazon carousel image height
        'card-image-grid': '180px', // Amazon grid image height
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
        // Amazon Brand Colors - Centralized via CSS Variables
        amazon: {
          primary: 'var(--amazon-primary)',
          secondary: 'var(--amazon-secondary)',
          text: {
            primary: 'var(--amazon-text-primary)',
            secondary: 'var(--amazon-text-secondary)',
            muted: 'var(--amazon-text-muted)',
          },
          footer: {
            top: 'var(--amazon-footer-top)',
            main: 'var(--amazon-footer-main)',
            bottom: 'var(--amazon-footer-bottom)',
            text: 'var(--amazon-footer-text)',
            link: 'var(--amazon-footer-link)',
            'link-hover': 'var(--amazon-footer-link-hover)',
            divider: 'var(--amazon-footer-divider)',
          },
          link: {
            DEFAULT: 'var(--amazon-link-primary)',
            primary: 'var(--amazon-link-primary)',
            hover: 'var(--amazon-link-hover)',
          },
          orange: 'var(--amazon-orange)',
          'orange-dark': 'var(--amazon-orange-dark)',
          blue: 'var(--amazon-blue)',
          star: 'var(--amazon-star)',
          green: 'var(--amazon-green)',
          red: 'var(--amazon-red)',
          yellow: 'var(--amazon-yellow)',
          background: 'var(--amazon-background)',
          border: 'var(--amazon-border-light)',
          'border-light': 'var(--amazon-border-faint)',
        },
      },
      fontFamily: {
        'amazon': ['"Amazon Ember"', 'Arial', 'sans-serif'],
        'sans': ['"Amazon Ember"', 'Arial', 'sans-serif'],
      },
      boxShadow: {
        'amazon': '0px 2px 5px rgba(15, 17, 17, 0.15)',        // --amazon-shadow
        'amazon-hover': '0px 0px 14px rgba(15, 17, 17, 0.5)',  // --amazon-shadow-hover
        'amazon-subtle': '0px 2px 8px rgba(15, 17, 17, 0.08)', // --amazon-shadow-subtle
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
