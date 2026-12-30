// Colores definidos en src/index.css, con un valor para cada tema
const v = (nombre) => `rgb(var(--${nombre}) / <alpha-value>)`;
const tonos = (color, ...n) => Object.fromEntries(n.map((x) => [x, v(`${color}-${x}`)]));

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
        // Títulos de la página pública
        titular: ['"Lilita One"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      // Solo los tonos que cambian en modo oscuro; el resto sigue siendo el de Tailwind
      backgroundColor: {
        white: v('f-white'),
        slate: tonos('f-slate', 50, 100, 200),
        blue: tonos('f-blue', 50, 100),
        red: tonos('f-red', 50, 100),
        amber: tonos('f-amber', 50, 100),
        emerald: tonos('f-emerald', 50, 600, 700),
        green: tonos('f-green', 600),
        elevado: v('elevado'),
        realce: v('realce'),
        tinta: { DEFAULT: v('tinta'), fuerte: v('tinta-fuerte') },
      },
      gradientColorStops: {
        blue: tonos('f-blue', 50),
        amber: tonos('f-amber', 50),
      },
      borderColor: {
        slate: tonos('b-slate', 100, 200, 300, 500),
        blue: tonos('b-blue', 100, 200, 600),
        red: tonos('b-red', 200),
        amber: tonos('b-amber', 200),
        emerald: tonos('b-emerald', 600),
        tinta: v('tinta'),
      },
      textColor: {
        slate: tonos('t-slate', 400, 500, 600, 700, 800, 900),
        blue: tonos('t-blue', 600, 700),
        red: tonos('t-red', 600, 700, 800),
        amber: tonos('t-amber', 600, 700, 800),
        emerald: tonos('t-emerald', 700, 800),
        'sobre-tinta': v('sobre-tinta'),
      },
      colors: {
        // Sistema de ventas (html.sistema en src/index.css). Azul: navegar y actuar. Amarillo: lo que
        // está en el pedido. Verde: dinero que entra. La página pública no los usa.
        riel: v('riel'),
        marca: { DEFAULT: v('marca'), fuerte: v('marca-fuerte'), suave: v('marca-suave'), texto: v('marca-texto') },
        sol: { DEFAULT: v('sol'), fuerte: v('sol-fuerte'), suave: v('sol-suave') },
        'sobre-sol': v('sobre-sol'),
        albahaca: { DEFAULT: v('albahaca'), fuerte: v('albahaca-fuerte'), suave: v('albahaca-suave'), texto: v('albahaca-texto') },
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
