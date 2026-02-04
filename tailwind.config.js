/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'primary': '#FF6B6B',
        'secondary': '#4ECDC4',
        'accent': '#FFE66D',
        'background': '#F7FFF7',
        'text-dark': '#2C3E50',
      },
      fontSize: {
        'book-title': '1.5rem',
        'book-author': '1rem',
      }
    },
  },
  plugins: [],
}
