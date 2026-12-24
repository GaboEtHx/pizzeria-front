/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      screens: {
        // Dos columnas al vender. Exige alto mínimo para que un celular acostado use la vista de celular.
        tablet: { raw: '(min-width: 768px) and (min-height: 500px)' },
        // Celular acostado: las barras superiores no se quedan fijas
        bajo: { raw: '(max-height: 499px)' },
        // Menú completo en la cabecera. Va después de tablet para poder sobrescribirlo.
        pc: { raw: '(min-width: 1280px)' },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        // Misma paleta oficial del sistema original (inspirada en el logo)
        brand: {
          blue: '#1d4ed8',
          'blue-hover': '#1e40af',
          'blue-light': '#eff6ff',
          red: '#dc2626',
          'red-hover': '#b91c1c',
          yellow: '#d97706',
          'yellow-hover': '#b45309',
        },
      },
    },
  },
  plugins: [],
};
