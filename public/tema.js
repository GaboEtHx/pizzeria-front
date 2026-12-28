/*
 * Tema claro/oscuro. Se carga antes que la app para que la página no parpadee
 * en blanco. Va en un archivo aparte porque la CSP de vercel.json no permite
 * scripts escritos dentro del HTML.
 *
 * Sin elección guardada, sigue el tema del celular o la computadora.
 */
(function () {
  var CLAVE = 'pz_tema';
  var html = document.documentElement;
  var sistema = window.matchMedia('(prefers-color-scheme: dark)');
  var oyentes = [];
  var elegido = null;
  var actual = null; // la transición en curso
  var fundido = 0;

  function leer() {
    try {
      elegido = localStorage.getItem(CLAVE);
    } catch (e) {
      /* sin almacenamiento: la elección dura hasta recargar */
    }
  }
  function esOscuro() {
    return html.classList.contains('dark');
  }
  function aplicar() {
    var oscuro = elegido ? elegido === 'oscuro' : sistema.matches;
    if (oscuro !== esOscuro()) {
      // Cambia todo de golpe: sin esto cada elemento se desvanece a su ritmo
      html.classList.add('sin-transicion');
      html.classList.toggle('dark', oscuro);
      setTimeout(function () {
        html.classList.remove('sin-transicion');
      }, 60);
    }
    // Color de la barra del navegador: el mismo de la cabecera
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = oscuro ? '#172033' : '#ffffff';
    oyentes.forEach(function (f) {
      f();
    });
  }

  /**
   * Cambia el tema con un círculo que crece desde (x, y) hasta cubrir la pantalla.
   * Si el equipo pide menos movimiento, solo funde. Los navegadores sin
   * startViewTransition funden los colores.
   */
  function animar(x, y) {
    var quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition) {
      aplicar();
      if (quieto) return;
      html.classList.remove('sin-transicion');
      html.classList.add('tema-fundido');
      clearTimeout(fundido);
      fundido = setTimeout(function () {
        html.classList.remove('tema-fundido');
      }, 500);
      return;
    }
    html.classList.toggle('tema-circulo', !quieto);
    var t = document.startViewTransition(aplicar);
    actual = t;
    if (!quieto) {
      t.ready
        .then(function () {
          var r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
          html.animate(
            { clipPath: ['circle(0 at ' + x + 'px ' + y + 'px)', 'circle(' + r + 'px at ' + x + 'px ' + y + 'px)'] },
            { duration: 700, easing: 'cubic-bezier(.45, 0, .2, 1)', fill: 'both', pseudoElement: '::view-transition-new(root)' },
          );
        })
        .catch(function () {
          /* se tocó otra vez antes de empezar: manda la última */
        });
    }
    var limpiar = function () {
      if (actual === t) html.classList.remove('tema-circulo');
    };
    t.finished.then(limpiar, limpiar);
  }

  window.pzTema = {
    esOscuro: esOscuro,
    alternar: function (x, y) {
      elegido = esOscuro() ? 'claro' : 'oscuro';
      try {
        localStorage.setItem(CLAVE, elegido);
      } catch (e) {
        /* ver leer() */
      }
      animar(x === undefined ? window.innerWidth : x, y || 0);
    },
    suscribir: function (f) {
      oyentes.push(f);
      return function () {
        oyentes = oyentes.filter(function (x) {
          return x !== f;
        });
      };
    },
  };

  leer();
  aplicar();
  sistema.addEventListener('change', aplicar);
  // Otra pestaña cambió el tema
  window.addEventListener('storage', function (e) {
    if (e.key !== CLAVE) return;
    leer();
    aplicar();
  });
})();
