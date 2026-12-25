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

  window.pzTema = {
    esOscuro: esOscuro,
    alternar: function () {
      elegido = esOscuro() ? 'claro' : 'oscuro';
      try {
        localStorage.setItem(CLAVE, elegido);
      } catch (e) {
        /* ver leer() */
      }
      aplicar();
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
