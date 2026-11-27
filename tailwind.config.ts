import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        nocturno: '#0a0908',
        carbon: '#14110f',
        ambar: '#e9b44c',
        crema: '#f5ead8',
      },
    },
  },
  plugins: [],
};

export default config;
