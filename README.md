# 🍕 Pizzería Gabriel — Frontend (React + Vite + Redux Toolkit / RTK Query)

Reemplaza la interfaz HTML + JS vanilla original, manteniendo la misma
identidad visual (colores del logo, layout por rol) pero como una SPA
moderna en React.

## Stack
- **React 18** + **TypeScript** + **Vite**
- **Redux Toolkit** + **RTK Query** para todo el estado remoto (usuarios,
  productos, ventas, gastos, config...)
- **React Router** para la navegación por rol (`admin` / `jefe` / `cajero` / `mozo`)
- **Tailwind CSS** con la paleta de marca original (azul/ámbar/rojo)
- **Recharts** para las estadísticas

## 🎭 Modo mock (datos simulados) vs. backend real

Por defecto el proyecto corre **100% con datos mockeados en el navegador**
(`VITE_USE_MOCKS=true` en `.env`), sin necesitar el backend corriendo. Esto
permite diseñar y probar toda la interfaz de inmediato. Los "mocks" viven en
`src/mocks/` y usan el mismo contrato de endpoints (`/api/...`) que expone el
backend NestJS real, así que todos los componentes y los endpoints de
`src/services/api.ts` **no cambian** al pasar a producción: solo hay que
poner `VITE_USE_MOCKS=false` en `.env` y levantar el backend (ver carpeta
`../backend`).

```bash
cp .env.example .env
npm install
npm run dev
```

Abre `http://localhost:5173`. Usuarios de prueba, **solo para el modo mock** (no existen en el backend real):

| Rol | Usuario | Contraseña |
|-----|---------|------------|
| 👑 Admin | `admin` | `1234` |
| 👔 Jefe | `jefe` | `5678` |
| 🧑‍💼 Cajero | `cajero` | `0000` |
| 🍽️ Mozo | `mozo` | `1111` |

## Estructura

```
src/
├── app/            store de Redux + hooks tipados
├── features/auth/  slice de sesión (token, rol, nombre)
├── services/api.ts RTK Query: TODOS los endpoints del sistema
├── mocks/           datos y "servidor" simulado para desarrollo sin backend
├── components/      Layout (columna azul en PC, barras en celular), Modal, Toast, Confirmar (reemplaza a confirm()),
│   │                ui.tsx (botones, métodos de pago, montos...), Dibujo y PizzaSabores (ilustraciones)
│   └── landing/     secciones de la página pública y sus datos (datos.ts)
└── pages/
    ├── LoginPage.tsx
    ├── cajero/NuevaVentaPage.tsx   (carrito, cliente, pago, delivery; la usa también el mozo)
    ├── mozo/MisPedidosPage.tsx    (pedidos del mozo y su estado)
    ├── VentasPage.tsx              (historial, compartido por rol)
    ├── EstadisticasPage.tsx        (gráficos, jefe/admin)
    ├── GastosPage.tsx              (gastos/compras del día)
    ├── CierreCajaPage.tsx          (cuadre de efectivo y cierre del día; cierra solo el jefe, el cajero no la ve;
    │                               incluye el control de masas y gaseosas: components/ControlStock.tsx)
    └── admin/
        ├── CategoriasProductosPage.tsx
        ├── UsuariosPage.tsx
        └── ConfigPage.tsx          (boleta/factura/sistema/API DNI-RUC)
```

## Diseño del sistema de ventas

Los colores viven en `src/index.css`, bajo `:root.sistema`: esa clase la pone `utils/sistema.ts` en el
login y el panel, así que la página pública no cambia. Azul: navegar y actuar. Amarillo: lo que está en
el pedido o elegido. Verde: dinero que entra y confirmaciones. Rojo: lo que falta o se borra.
Las animaciones responden a una acción y se apagan si el equipo pide menos movimiento.

## Conectar con el backend real

1. Levanta el backend (`../backend`, `npm run start:dev`, puerto 3000).
2. En `.env` del frontend, pon `VITE_USE_MOCKS=false`.
3. `npm run dev` — Vite redirige `/api/*` a `http://localhost:3000` (ver `vite.config.ts`).

## Build de producción

```bash
npm run build
```

Genera `dist/` listo para servir como sitio estático (Nginx, Vercel, Netlify, etc.).

## 🚀 Despliegue en producción

| Parte | Servicio | URL |
|-------|----------|-----|
| Frontend (esta carpeta) | [Vercel](https://vercel.com) | https://pizzeria-gabriel.vercel.app |
| Backend (`../backend`) + MySQL | [Railway](https://railway.app) | https://pizzeria-backend-production-5ce11142.up.railway.app |
| Código del backend | GitHub | https://github.com/GaboEtHx/pizzeria-backend |

En Vercel, el proyecto usa estas variables de entorno (Settings → Environment Variables):

- `VITE_API_URL` = URL pública del backend en Railway (de la tabla de arriba)
- `VITE_USE_MOCKS` = `false`

Las variables `VITE_` quedan visibles para cualquiera que abra la web: nunca pongas ahí una clave.

`vercel.json` limita a qué direcciones se puede conectar la web. Si cambia la URL del backend,
cámbiala también en `connect-src`, o el sistema no podrá conectarse.

Cualquier cambio en el código del backend se sube a `pizzeria-backend` en GitHub y Railway
lo redespliega automáticamente. La base de datos MySQL se administra desde el mismo panel
del proyecto en Railway (pestaña **Database** del servicio MySQL).

## Pedidos del mozo

- El mozo arma el pedido en la misma pantalla de venta y lo guarda (**Pedido tomado**) o lo manda (**Enviado a caja**). No ve ventas, gastos ni cierres.
- El cajero lo recibe en la campana **Pedidos** de la cabecera (`components/PedidosCaja.tsx`), con aviso y sonido. La lista se consulta cada 4 segundos.
- **Aceptar pedido** lo registra como venta, muestra la boleta lista para imprimir y el mozo lo ve como **Pedido en caja**. También se puede editar antes de aceptar o devolver con un motivo.
- En Ventas cada una lleva la marca **Por Mozo** o **Por Caja**.

## Pedidos de WhatsApp

- El personal copia el mensaje que llenó el cliente y lo pega en el bot de Telegram. Llega a la misma campana **Pedidos** con la marca **Por WhatsApp**.
- El administrador autoriza a cada cajero o mozo en **Usuarios**, columna **Pedidos por Telegram**.
- Cada persona autorizada conecta su Telegram con el ícono del avión de papel de la cabecera (`components/ConectarTelegram.tsx`). Ahí también está el mensaje para enviarle al cliente.

## Pago y cambios en una venta

- Toda venta nueva empieza **Pendiente de pago**. En Ventas se marca con **Marcar pagado** (`components/CobrarVenta.tsx`), eligiendo con qué pagó; se puede quitar la marca. Las ventas anteriores a este control figuran como pagadas.
- **Editar pedido** (lápiz en Ventas, hasta 12 horas después y con la caja abierta) abre la venta en la pantalla de Vender y conserva el número. Si ya estaba pagada y se agrega algo, queda pendiente solo la diferencia. A la cocina le sale un ticket de **CAMBIO** con lo que se agregó o se quitó.
- **Pedido simple** es de control interno: solo pide un nombre de referencia, usa la serie `P001` y no va a SUNAT.
- El administrador desvincula los Telegram en **Usuarios**, de uno en uno o todos.

## Pizzas con sabores a elegir

- Pequeñas: 2 sabores. Medianas, grandes y extra grandes: hasta 4. Se cobra el precio del sabor más caro en ese tamaño.
- En **Categorías y productos**, un producto puede tomar sabores y precios de la carta según su tamaño (así se actualiza solo) o de una lista propia (uno por línea; `Bolognesa +2` sube el precio).
- En la carta de venta se ven con borde ámbar y el ícono de círculos cruzados. Al tocarlas se abre `components/ElegirSabores.tsx`; desde el pedido se pueden cambiar.
- Los sabores salen en la boleta y en el ticket de cocina. El bot de Telegram los pregunta con botones.

## Salida de los delivery

- En Ventas, cada delivery reciente tiene **Salió del local**: queda etiquetado con la hora. Si llegó por WhatsApp, el bot le manda a quien lo pasó un botón que abre el chat del cliente con el aviso escrito. En los demás, ese botón está en el detalle de la venta.

## Impresión

- **Imprimir** manda el ticket sin preguntar a la impresora predeterminada de Windows; **Elegir impresora** abre la ventana del navegador.
- El costo del delivery se suma al total y sale en su propia línea en la boleta.
- Al registrar una venta se imprimen dos hojas, cortadas aparte: la boleta y el **ticket de cocina** (número de boleta, mesa o delivery, cliente y platos en grande, sin precios). Si la venta es solo de bebidas, no sale el de cocina. Desde Ventas se reimprimen por separado.
- Un navegador no puede imprimir sin preguntar por su cuenta. Para eso está `impresion-directa/`: en la PC de caja, instala el driver de la ticketera y abre `Configurar impresion directa.bat` (`Quitar.bat` lo desinstala). Si no está instalado, Imprimir también abre la ventana.
- El programa solo escucha en `127.0.0.1:9177` y solo acepta la web de la pizzería. Si cambia la dirección de la web, cámbiala en ese mismo `.bat` (al final está el código del programa) y vuelve a abrirlo.

## Celular y tablet

- Menos de 1280 px: menú lateral y barra inferior. Desde 1280 px: menú en la cabecera.
- `tablet:` (768 px de ancho y 500 de alto) muestra carta y pedido lado a lado; en celular el pedido se abre encima.
- Las listas son tablas desde 768 px y tarjetas en pantallas menores.
- El pedido sin cobrar se conserva en la pestaña (`src/utils/borrador.ts`) y se borra al cobrar o cerrar sesión.
- Se puede instalar con "Agregar a pantalla de inicio". Desde el login o el panel se instala el sistema (`public/sistema.webmanifest`); desde la página pública, la página (`public/manifest.webmanifest`).

## Página pública (landing)

- No tiene botón de ingreso. Al sistema se entra escribiendo la dirección definida en `utils/acceso.ts` (`RUTA_LOGIN`); las demás rutas, sin sesión, llevan a la página pública.
- Las secciones están en `components/landing/` y las arma `pages/LandingPage.tsx`. Los años de la pizzería se calculan solos: cada enero suma uno.
- **Las más pedidas** sale de las ventas (`GET /carta/mas-vendidas`: 5 pizzas, últimos 90 días). Si aún no hay ventas, muestra algunas de la carta y cambia el título.
- **Diámetros**: en `components/landing/datos.ts`, reemplaza cada `diametro: null` por los centímetros. Con los cuatro puestos, el dibujo queda a escala real.
- **Caja 3D**: guarda las imágenes en `public/caja/` y escribe su ruta en `CAJA` del mismo archivo, con las medidas de la caja. Al poner la tapa desaparece el aviso "Diseño provisional".
- **Contacto**: los números de WhatsApp y de llamadas, el mensaje que se abre escrito y las redes están en `datos.ts`.
- Los ingredientes dibujados en cada pizza se eligen por el nombre del sabor en `components/landing/Pizza.tsx` (`POR_SABOR`).
- Con "reducir movimiento" activado en el equipo, no hay parallax ni vuelos.

## Modo oscuro

- El botón de sol o luna está en la cabecera, en el login y en la página pública. Mientras nadie lo toque, sigue el tema del equipo; la elección se recuerda en cada navegador.
- Los colores de ambos temas están en `src/index.css`. Las clases de siempre (`bg-white`, `text-slate-800`...) ya cambian solas; no hace falta escribir `dark:`.
- Para una ventana encima de otra superficie usa `bg-elevado`; para resaltar una fila al pasar el mouse, `hover:bg-realce`; para una opción elegida, `bg-tinta text-sobre-tinta`.
- Si agregas un tono nuevo de color, decláralo en `src/index.css` y en `tailwind.config.js`; si no, se verá igual en los dos temas.
- Al cambiarlo, el tema nuevo se abre en círculo desde el botón (`animar` en `public/tema.js`). Con "reducir movimiento" o en navegadores antiguos, solo se funde.
- `public/tema.js` aplica el tema antes de cargar la app para que no parpadee en blanco.
