import tailwindcssAnimate from "tailwindcss-animate";

/** @type {import('tailwindcss').Config} */
export default {
    darkMode: 'class',
    content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
    theme: {
        
        // Every colour is a CSS variable (index.css) so dark mode can swap them.
        // The legacy names (black, white, grey...) are kept because many
        // components use them; they now follow the theme too.
        colors: {
            'white': 'hsl(var(--card) / <alpha-value>)',
            'black': 'hsl(var(--foreground) / <alpha-value>)',
            'grey': 'hsl(var(--secondary) / <alpha-value>)',
            'dark-grey': 'hsl(var(--muted-foreground) / <alpha-value>)',
            'red': 'hsl(var(--destructive) / <alpha-value>)',
            'transparent': 'transparent',
            'current': 'currentColor',
            'twitter': '#1DA1F2',
            'purple': 'hsl(var(--primary) / <alpha-value>)',
            'gray': 'hsl(var(--border) / <alpha-value>)',

            border: 'hsl(var(--border) / <alpha-value>)',
            input: 'hsl(var(--input) / <alpha-value>)',
            ring: 'hsl(var(--ring) / <alpha-value>)',
            background: 'hsl(var(--background) / <alpha-value>)',
            foreground: 'hsl(var(--foreground) / <alpha-value>)',
            primary: {
                DEFAULT: 'hsl(var(--primary) / <alpha-value>)',
                foreground: 'hsl(var(--primary-foreground) / <alpha-value>)',
            },
            secondary: {
                DEFAULT: 'hsl(var(--secondary) / <alpha-value>)',
                foreground: 'hsl(var(--secondary-foreground) / <alpha-value>)',
            },
            destructive: {
                DEFAULT: 'hsl(var(--destructive) / <alpha-value>)',
                foreground: 'hsl(var(--destructive-foreground) / <alpha-value>)',
            },
            muted: {
                DEFAULT: 'hsl(var(--muted) / <alpha-value>)',
                foreground: 'hsl(var(--muted-foreground) / <alpha-value>)',
            },
            accent: {
                DEFAULT: 'hsl(var(--accent) / <alpha-value>)',
                foreground: 'hsl(var(--accent-foreground) / <alpha-value>)',
            },
            popover: {
                DEFAULT: 'hsl(var(--popover) / <alpha-value>)',
                foreground: 'hsl(var(--popover-foreground) / <alpha-value>)',
            },
            card: {
                DEFAULT: 'hsl(var(--card) / <alpha-value>)',
                foreground: 'hsl(var(--card-foreground) / <alpha-value>)',
            },
        },

        fontSize: {
            'sm': '12px',
            'base': '14px',
            'xl': '16px',
            '2xl': '20px',
            '3xl': '28px',
            '4xl': '38px',
            '5xl': '50px',
        },

        extend: {
            fontFamily: {
              // Editorial set: Newsreader for headlines, Source Serif 4 for
              // reading, Inter for the interface. (Class names kept from v1.)
              inter: ["'Inter'", "system-ui", "sans-serif"],
              gelasio: ["'Source Serif 4'", "Georgia", "serif"],
              display: ["'Newsreader'", "Georgia", "serif"],
              mono: ["'JetBrains Mono'", "ui-monospace", "SFMono-Regular", "Consolas", "monospace"]
            },
            borderRadius: {
              lg: 'var(--radius)',
              md: 'calc(var(--radius) - 2px)',
              sm: 'calc(var(--radius) - 4px)',
            },
            boxShadow: {
              soft: '0 1px 2px 0 rgb(0 0 0 / 0.03), 0 2px 8px -2px rgb(0 0 0 / 0.06)',
              lift: '0 8px 24px -8px rgb(0 0 0 / 0.14)',
            },
            keyframes: {
              'accordion-down': {
                from: { height: '0' },
                to: { height: 'var(--radix-accordion-content-height)' },
              },
              'accordion-up': {
                from: { height: 'var(--radix-accordion-content-height)' },
                to: { height: '0' },
              },
              'fade-in': {
                from: { opacity: 0, transform: 'translateY(4px)' },
                to: { opacity: 1, transform: 'translateY(0)' },
              },
            },
            animation: {
              'accordion-down': 'accordion-down 0.2s ease-out',
              'accordion-up': 'accordion-up 0.2s ease-out',
              'fade-in': 'fade-in 0.15s ease-out',
            },
        },

    },
    plugins: [tailwindcssAnimate],
};