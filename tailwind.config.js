/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#fff7f3',
        paper: '#f6eadd',
        brownInk: '#7c6a60',
        taupe: '#918077',
        warmGray: '#827771',
        mutedCream: '#ded9d7',
      },
      fontFamily: {
        eb: ['"EB Garamond"', 'Baskerville', '"Times New Roman"', 'serif'],
        cormorant: ['"Cormorant Garamond"', 'Baskerville', '"Times New Roman"', 'serif'],
        nautigal: ['"The Nautigal"', 'cursive'],
        madi: ['"Ms Madi"', 'cursive'],
        lora: ['"Lora"', 'Baskerville', '"Times New Roman"', 'serif'],
        baskerville: ['Baskerville', '"Times New Roman"', 'serif'],
      },
    },
  },
  plugins: [],
};
