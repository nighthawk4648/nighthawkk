/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-geist-sans)', 'Geist', 'Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['var(--font-geist-mono)', 'Geist Mono', 'JetBrains Mono', 'monospace'],
      },
      colors: {
        canvas: '#070B14',
        surface: {
          DEFAULT: '#15201A',
          raised: '#1D2B23',
        },
        line: {
          DEFAULT: '#2A3A30',
          strong: '#3A4F42',
          control: '#667E70',
        },
        fg: {
          DEFAULT: '#EEF3E6',
          secondary: '#9DB0A2',
          muted: '#84998B', // meta/caption text, 4.5:1 on canvas, surface and surface-raised
        },
        action: {
          DEFAULT: '#4FDB86',
          hover: '#6BE199',
          pressed: '#2BD46D',
          tintBg: '#162C1F',
          tintLine: '#2E5C40',
          tintFg: '#95E4B4',
        },
        pro: {
          DEFAULT: '#E8C96A',
          tintBg: '#322B15',
          tintLine: '#5F5125',
          tintFg: '#EDD58C',
        },
        free: '#3D5A80', // Free badges, with white text (about 7:1)
        'free-text': '#86ABDB', // the Free blue, lighter so it reads as text on the dark background
        danger: '#F28B82',
        glass: '#0D1A14', // dropdown and modal glass, used at /55
        member: { DEFAULT: '#FF424D', hover: '#E63A42' }, // "Become a member" buttons and the Patreon mark
        hairline: {
          DEFAULT: 'rgba(255, 255, 255, 0.08)',
          strong: 'rgba(255, 255, 255, 0.16)',
        },
        tint: {
          1: 'rgba(255, 255, 255, 0.03)',
          2: 'rgba(255, 255, 255, 0.06)',
          3: 'rgba(255, 255, 255, 0.10)',
          4: 'rgba(255, 255, 255, 0.16)',
        },
      },
      // 6, 10, 16, 26: each is the sum of the two before, so nesting works (26px panel + 10px padding holds 16px tiles)
      borderRadius: {
        tag: '6px',
        control: '10px',
        tile: '16px',
        panel: '26px',
        full: '9999px',
      },
      boxShadow: {
        raise: '0 6px 16px rgba(0, 0, 0, 0.45)',
        float: '0 20px 48px rgba(0, 0, 0, 0.7)',
        glow: '0 0 30px -5px rgba(79, 219, 134, 0.25)',
      },
      letterSpacing: {
        'tight-title': '-0.04em',
        'tight-h2': '-0.02em',
        'tight-brand': '-0.03em',
      },
    },
    container: {
      center: true,
      padding: '5px',
      screens: {
        sm: '640px',
        md: '768px',
        lg: '1024px',
        xl: '1280px',
        '2xl': '1536px',
      },
    },
  },
  plugins: [],
};
