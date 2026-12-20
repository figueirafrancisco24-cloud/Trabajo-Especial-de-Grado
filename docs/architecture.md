# arquitectura del sistema

Este documento describe la arquitectura actual de **LumenCapital / Senda** a partir del código real del repositorio. Su objetivo es facilitar el mantenimiento y la orientación de desarrolladores y agentes de IA sin necesidad de leer todo el proyecto.

## visión general

El sistema sigue una arquitectura web clásica de tres capas, con un frontend liviano **sin frameworks** (HTML5, CSS3 puro y JavaScript vanilla + Chart.js) servido por una API REST en **Node.js + Express**, respaldada por **PostgreSQL** e integraciones externas.

```mermaid
flowchart TD
    User["Navegador del inversionista"] --> UI["Frontend vanilla (public/)<br/>HTML5 · CSS3 tokens · JS · Chart.js"]
    UI -->|HTTPS / HTTP + cookie httpOnly| Server["server.js (Express + Helmet + CSP)"]
    Server --> Auth["Seguridad y sesiones<br/>bcrypt · JWT · sesiones-locales.cjs"]
    Server --> Port["Portafolios y posiciones<br/>portafolios-*.js"]
    Server --> Anal["Análisis e histórico<br/>analisis-*.js · historico-api.js"]
    Server --> A1["Flujo asistido por IA (modo A1)<br/>a1-*.js"]
    Server --> Reb["Seguimiento y rebalanceo cualitativo<br/>rebalanceo-*.js"]
    Server --> Mkt["Mercado, tasas y noticias<br/>market.js · tasas.js · news.js · sentimiento-api.js"]

    Auth --> DB[(PostgreSQL)]
    Port --> DB
    Anal --> DB
    A1 --> DB
    Reb --> DB

    Mkt --> ExtMkt["Finnhub · BCV · RSS · Yahoo Finance · Nasdaq"]
    A1 --> ExtAI["Alpha Vantage · Finnhub · Google Gemini"]
    Reb --> ExtAI
    Auth --> SMTP["SMTP opcional (nodemailer)"]
```

## principios de diseño actuales

- **frontend sin frameworks:** cumple el requisito académico usando solo HTML, CSS con variables de tema claro/oscuro y JavaScript vanilla, manteniendo Chart.js para gráficos.
- **aislamiento por usuario:** cada consulta de portafolios, posiciones, análisis y cachés comprueba que el recurso pertenezca al usuario autenticado.
- **sin ejecución real ni optimización cuantitativa:** el sistema es una herramienta de orientación cualitativa y educativa; no envía órdenes bursátiles ni calcula aún frontera eficiente de Markowitz.
- **backend conservado intacto:** en esta iteración no se modificó la base de datos ni la lógica de rutas de Express.

## estructura del repositorio

```text
Trabajo-Especial-de-Grado/
├── server.js                    # punto de entrada Express, auth y middlewares de seguridad
├── sesiones-locales.cjs         # gestión y revocación de sesiones en memoria local
├── package.json                 # dependencias y script de arranque (npm start)
├── .env.example                 # plantilla segura de variables de entorno
├── README.md                    # descripción general para todo público
├── CONTINUIDAD_FRANCISCO.md     # notas de entrega y límites conocidos
├── docs/
│   ├── deploy.md                # guía paso a paso de instalación y despliegue
│   └── architecture.md          # este documento
├── sql/
│   └── 2026-11-04-esquema-completo.sql
├── assets/
│   └── logo.png                 # logotipo base usado también por correos
├── scripts/
│   └── legacy/                  # scripts históricos de parches e importación (no usados en runtime)
├── diseno-limpio/               # maquetas HTML livianas de referencia (Stitch)
├── stitch_stitch_companion_app/ # exportación original de pantallas de Stitch
├── public/                      # aplicación web servida estáticamente por Express
│   ├── index.html               # panel principal (resumen, técnico, noticias, portafolio, configuración)
│   ├── login.html               # acceso, registro, verificación y recuperación
│   ├── terminos.html / privacidad.html / baja.html / licencias.html
│   ├── logo.png / data.json / THIRD_PARTY_LICENSES.txt
│   ├── css/
│   │   ├── core/                # senda-tokens.css, styles.css, senda-shell.css, utilidades globales
│   │   ├── views/               # estilos de pantallas y pestañas (auth, hero, técnico, noticias, portafolio)
│   │   └── modals/              # estilos de modales, paneles de análisis y modo A1
│   └── js/
│       ├── core/                # senda-ui.js, app.js, session.js, navegación, accesibilidad y legal
│       └── features/
│           ├── auth/            # auth.js
│           ├── mercado/         # hero.js, tasasbcv.js, newsfeed.js, sentimiento.js, resumen-layout.js, noticias-cartera.js
│           ├── portafolio/      # crear-portafolio.js, agregar-activos-flujo.js, portafolio-tab.js, ver-portafolio.js, etc.
│           ├── analisis/        # tecnico.js, tecnico-datos.js, rangos.js, analisis-cartera-panel.js, rebalanceo-*.js
│           └── a1/              # a1-panel.js, a1-seleccion-compartida.js, a1-integracion.js, evidencias y análisis
└── (módulos backend en raíz)    # APIs, servicios y clientes externos de Node.js
```

## módulos del backend (raíz del repositorio)

| dominio | archivos | responsabilidad principal |
| --- | --- | --- |
| núcleo y seguridad | `server.js`, `sesiones-locales.cjs`, `mailer.js` | middlewares (Helmet/CSP, rate limit, cookies), registro, verificación por código, inicio/cierre y cambio entre cuentas, limpieza de registros vencidos. |
| portafolios | `portafolios-api.js`, `portafolios-extra-api.js`, `portafolios-posiciones-api.js` | CRUD de portafolios, incorporación de activos, lotes de compra, reinversiones, ventas, inactivación/activación y cambio de nombre. |
| análisis e histórico | `analisis-api.js`, `analisis-cartera-api.js`, `analisis-cartera.js`, `analisis-cartera-ia.js`, `historico-api.js`, `datos-economicos.js` | series diarias en USD/Bs, contraste con tasa oficial BCV e inflación (INPC / relación de Fisher), rangos históricos, calendario de resultados y resumen de cartera con IA. |
| mercado y noticias | `market.js`, `tasas.js`, `news.js`, `noticias-api.js`, `sentimiento-api.js` | empresas líderes, tasa BCV, noticias RSS generales, noticias filtradas por cartera e índice de sentimiento del mercado. |
| modo A1 (IA) | `a1-api.js`, `a1-analisis-api.js`, `a1-analisis-cache.js`, `a1-auditoria-service.js`, `a1-contexto-entrada.js`, `a1-decision-entrada.js`, `a1-evidencias.js`, `a1-evidencias-api.js`, `a1-fundamentales.js`, `a1-gemini-service.js`, `a1-historico-cache.js`, `a1-indicadores-service.js`, `a1-preparacion-ia.js`, `a1-simulacion.js`, `a1-simulacion-db.js` | búsqueda y ficha de empresas, recolección de evidencias técnicas (EMA 20/50/200, RSI 14), fundamentales y noticias, evaluación con Gemini en cuatro filtros, validación de respuesta y caché diaria en PostgreSQL. |
| rebalanceo cualitativo | `rebalanceo-seguimiento.js`, `rebalanceo-salud-api.js`, `rebalanceo-salud-service.js`, `rebalanceo-comparativa-api.js`, `rebalanceo-comparativa-service.js` | vigilancia al perder la mitad de la tolerancia (15/20/25 %), marca crítica al alcanzarla, estudio de salud individual y comparación cualitativa de alternativas. |
| clientes externos | `finnhub-client.js`, `alphavantage-client.js`, `gemini-client.js` | encapsulan peticiones HTTP, normalización de datos y manejo de claves de entorno. |

## rutas principales de la API REST

### autenticación y cuenta (`server.js`)
- `POST /api/auth/register`, `POST /api/auth/verify-email`, `POST /api/auth/resend-code`
- `POST /api/auth/login`, `POST /api/auth/forgot`, `POST /api/auth/reset`, `POST /api/auth/logout`
- `GET /api/auth/me`, `GET /api/auth/profile`, `GET /api/auth/accounts`, `POST /api/auth/switch`
- `GET /api/auth/estado`, `POST /api/auth/actividad`

### mercado, tasas y noticias
- `GET /api/tasas` (tasa oficial BCV)
- `GET /api/news` (feed general)
- `GET /api/mercado/lideres` (empresas líderes)
- `GET /api/mercado/sentimiento` (sentimiento del mercado)
- `GET /api/portafolios/:id/noticias` (noticias por activo de cartera)

### portafolios y posiciones
- `GET /api/portafolios`, `GET /api/portafolios-lista`, `GET /api/portafolios/:id`
- `POST /api/portafolios`, `PUT /api/portafolios/:id`, `PUT /api/portafolios/:id/modo`, `PUT /api/portafolios/:id/nombre`
- `PUT /api/portafolios/:id/activos`, `PUT /api/portafolios/:id/lotes`, `POST /api/portafolios/:id/incorporaciones`
- `PUT /api/portafolios/:id/inactivar`, `PUT /api/portafolios/:id/activar`, `DELETE /api/portafolios/:id`
- `GET /api/portafolios/:id/ultimas-compras`, `GET /api/activos/buscar`, `GET /api/activos/precio`
- `POST /api/portafolios/:id/reinversiones`, `POST /api/portafolios/:id/ventas`

### análisis financiero, histórico y Fisher
- `GET /api/mis-portafolios`
- `GET /api/portafolios/:id/analisis`, `GET /api/portafolios/:id/earnings`
- `GET /api/portafolios/:id/analisis-cartera`
- `GET /api/historico/:simbolo`, `GET /api/portafolios/:id/rango`

### modo A1 y rebalanceo cualitativo (bajo `/api/a1`)
- búsqueda y ficha: `GET /buscar`, `GET /empresa/:ticker`, `GET /portafolios/:id/contexto`, `GET /simulacion/:ticker` (simulación suspendida por cuota)
- evidencias y evaluación IA: ruta de evidencias en `a1-evidencias-api.js` y análisis en `a1-analisis-api.js`
- salud y comparativa: `POST /portafolios/:id/salud-vigencia`, `POST /portafolios/:id/salud/:ticker`, `POST /portafolios/:id/comparativa/:ticker`, `GET /portafolios/:id/comparativa/:ticker`

## arquitectura del frontend (`public/`)

- **sistema de diseño:** basado en tokens CSS (`public/css/core/senda-tokens.css`) con paridad entre tema oscuro y tema claro, y estructura principal (`public/css/core/senda-shell.css`) inspirada en las pantallas de Stitch sin dependencias de Tailwind CDN.
- **controlador compartido (`public/js/core/senda-ui.js`):** maneja persistencia de tema (`localStorage` clave `senda_theme`), apertura y cierre del panel de configuración (`#panelConfig`) y sincronización del panel lateral en `login.html`, evitando scripts inline en el HTML.
- **organización por capas y funciones:** las hojas CSS se dividen en `core/`, `views/` y `modals/`, y el JavaScript en `core/` y `features/` (`auth`, `mercado`, `portafolio`, `analisis`, `a1`).
- **comunicación entre módulos vanilla:** los módulos se coordinan mediante eventos personalizados del navegador (por ejemplo `teg:lista` y `teg:portafolio`) y selectores de pestaña compartidos (`#panel-resumen`, `#panel-tecnico`, `#panel-noticias`, `#panel-portafolio`).
- **adaptabilidad y accesibilidad:** rail vertical de iconos en escritorio, barra inferior fija en móvil, iconos SVG vectoriales, navegación por teclado y soporte de `prefers-reduced-motion` (`senda-a11y.js` y `senda-legal.js`).

## modelo de datos en PostgreSQL

El esquema consolidado vive en `sql/2026-11-04-esquema-completo.sql`:

| tabla | función |
| --- | --- |
| `usuarios` | cuentas verificadas, hash `bcrypt`, contador de intentos fallidos y bloqueo temporal. |
| `registros_pendientes` | altas temporales pendientes de confirmación por correo y aceptación de términos. |
| `codigos_verificacion` | códigos de un solo uso (verificación y recuperación) almacenados como hash. |
| `terminos_aceptados` | creada/asegurada por `server.js` al arrancar para registrar versión y fecha de aceptación. |
| `portafolios` | configuración del portafolio: motivo, horizonte, tolerancia (`15/20/25`), modo (`A1/B1`) y nombre. |
| `portafolio_activos` | acciones asociadas a cada portafolio. |
| `portafolio_lotes` | lotes de compra con fecha, monto, precio unitario y cantidad calculados en servidor. |
| `a1_analisis_diarios` | caché diaria en JSONB de análisis asistidos por IA por portafolio, activo y contexto. |
| `rebalanceo_salud_cache` | caché de estudios individuales de salud de posiciones en vigilancia. |
| `rebalanceo_comparativa_cache` | estado y resultado de comparaciones cualitativas entre alternativas. |

Todas las tablas dependientes de `usuarios` o `portafolios` usan eliminación en cascada (`ON DELETE CASCADE`).

## seguridad y estrategia de caché

- **autenticación:** JWT firmado con `JWT_SECRET` almacenado en cookies `httpOnly` con `sameSite: 'strict'` (y `secure: true` cuando `NODE_ENV=production`).
- **protección contra abuso:** `express-rate-limit` sobre `/api/auth`, bloqueo temporal de 15 minutos tras 5 intentos fallidos, y verificación por código de 6 dígitos con expiración de 10 minutos y límite de intentos.
- **cabeceras HTTP:** `helmet` con política CSP restringida a recursos propios, Google Fonts y jsDelivr (Chart.js).
- **cachés:** se combinan cachés en memoria y tablas JSONB en PostgreSQL (`a1_analisis_diarios`, `rebalanceo_salud_cache`, `rebalanceo_comparativa_cache`) para reducir latencia y cuidar las cuotas gratuitas de Finnhub, Alpha Vantage y Gemini.

## limitaciones conocidas

- las alertas y comparativas se evalúan bajo demanda cuando el usuario solicita el análisis; no existe un monitor en segundo plano permanente;
- los trabajos en curso de comparativa pueden interrumpirse si se reinicia Node.js;
- la simulación histórica del modo A1 permanece suspendida por consumo de cuota de API;
- faltan pruebas automatizadas de extremo a extremo contra proveedores reales y la medición formal de latencia y precisión.
