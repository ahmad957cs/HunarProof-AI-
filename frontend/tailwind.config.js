/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: { extend: {
    colors: { navy: { DEFAULT: '#0F2040', 50:'#EEF2F8',100:'#DCE5F2',600:'#1B3566',700:'#14294F',800:'#0F2040',900:'#0A1730' }, teal2: { DEFAULT:'#0D9488',50:'#F0FDF9',100:'#CCFBF1',600:'#0D9488',700:'#0F766E' } },
    fontFamily: { sans: ['Inter','ui-sans-system','system-ui','Segoe UI','Roboto','sans-serif'] },
    boxShadow: { soft: '0 1px 3px rgba(15,32,64,.06), 0 8px 24px -12px rgba(15,32,64,.12)' },
  }},
  plugins: [],
}
