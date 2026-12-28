# arquitectura del sistema

Este documento describe la arquitectura actual de **LumenCapital / Senda** a partir del código real del repositorio. Su objetivo es facilitar el mantenimiento y la orientación de desarrolladores y agentes de IA sin necesidad de leer todo el proyecto.

## visión general

El sistema sigue una arquitectura web clásica de tres capas, con un frontend liviano **sin frameworks** (HTML5, CSS3 puro y JavaScript vanilla + Chart.js) servido por una API REST en **Node.js + Express 4** organizada bajo `src/`, respaldada por **PostgreSQL** e integraciones externas.

```mermaid
flowchart TD
    User["Navegador del inversionista"] --> UI["Frontend vanilla (public/)<br/>HTML5 · CSS3 tokens · JS · Chart.js"]
    UI -->|HTTPS / HTTP + cookie httpOnly| Server["server.js (Express 4 + Helmet + CSP)"]
    Server --> Cfg["src/config/paths.js<br/>rutas físicas centralizadas"]
    Server --> Auth["src/modules/auth/<br/>sesiones-locales.cjs · bcrypt · JWT"]
    Server --> Port["src/modules/portfolios/<br/>portafolios-*.js"]
    Server --> Anal["src/modules/analysis/<br/>analisis-*.js · historico-api.js"]
    Server --> A1["src/modules/a1/<br/>a1-*.js"]
    Server --> Reb["src/modules/rebalance/<br/>rebalanceo-*.js"]
    Server --> Mkt["src/modules/market/<br/>market · tasas · news · noticias · sentimiento · datos-economicos"]

    Auth --> DB[(PostgreSQL)]
    Port --> DB
    Anal --> DB
    A1 --> DB
    Reb --> DB

    Mkt --> ExtMkt["Finnhub · BCV · RSS · Yahoo Finance · Nasdaq"]
    A1 --> Clients["src/clients/<br/>finnhub · alphavantage · gemini · mailer"]
    Reb --> Clients
    Auth --> Clients
    Clients --> ExtAI["Alpha Vantage · Finnhub · Google Gemini · SMTP opcional"]
```

## principios de diseño actuales

- **backend modular en `src/`:** el punto de entrada `server.js` permanece en la raíz, mientras que configuración (`src/config`), integraciones externas (`src/clients`) y dominios (`src/modules/*`) viven organizados por responsabilidad sin alterar la lógica de negocio ni las rutas HTTP existentes.
- **rutas físicas centralizadas:** `src/config/paths.js` expone `ROOT_DIR`, `PUBLIC_DIR`, `ASSETS_DIR` y `DATA_LOCAL_DIR`, evitando concatenaciones dispersas de `__dirname`.
- **frontend sin frameworks:** cumple el requisito académico usando solo HTML, CSS con variables de tema claro/oscuro y JavaScript vanilla, manteniendo Chart.js para gráficos.
- **aislamiento por usuario:** cada consulta de portafolios, posiciones, análisis y cachés comprueba que el recurso pertenezca al usuario autenticado mediante SQL parametrizado.
- **sin ejecución real ni optimización cuantitativa:** el sistema es una herramienta de orientación cualitativa y educativa; no envía órdenes bursátiles ni calcula aún frontera eficiente de Markowitz.

## estructura del repositorio

```text
Trabajo-Especial-de-Grado/
├── server.js                    # punto de entrada Express 4, auth y middlewares de seguridad
├── package.json                 # dependencias y scripts (start, check, test)
├── .env.example                 # plantilla segura con las 14 variables de entorno
├── AGENTS.md                    # guía de agentes, arquitectura y reglas de commits
├── README.md                    # descripción general para todo público
├── CONTINUIDAD_FRANCISCO.md     # notas de entrega y límites conocidos
├── docs/
│   ├── deploy.md                # guía paso a paso de instalación y despliegue
│   └── architecture.md          # este documento
├── sql/
│   └── 2026-11-04-esquema-completo.sql
├── assets/
│   └── logo.png                 # logotipo base usado también por correos
├── src/
│   ├── config/
│   │   └── paths.js             # ROOT_DIR, PUBLIC_DIR, ASSETS_DIR, DATA_LOCAL_DIR
│   ├── clients/
│   │   ├── finnhub-client.js
│   │   ├── alphavantage-client.js
│   │   ├── gemini-client.js
│   │   └── mailer.js
│   └── modules/
│       ├── auth/                # sesiones-locales.cjs
│       ├── market/              # market.js, tasas.js, news.js, noticias-api.js, sentimiento-api.js, datos-economicos.js
│       ├── portfolios/          # portafolios-api.js, portafolios-extra-api.js, portafolios-posiciones-api.js
│       ├── analysis/            # analisis-api.js, analisis-cartera-api.js, analisis-cartera.js, analisis-cartera-ia.js, historico-api.js
│       ├── a1/                  # a1-api.js, a1-analisis-*.js, a1-auditoria-service.js, a1-contexto-entrada.js, a1-decision-entrada.js, a1-evidencias*.js, a1-fundamentales.js, a1-gemini-service.js, a1-historico-cache.js, a1-indicadores-service.js, a1-preparacion-ia.js, a1-simulacion*.js
│       └── rebalance/           # rebalanceo-seguimiento.js, rebalanceo-salud-*.js, rebalanceo-comparativa-*.js
├── scripts/
│   ├── check-project.js         # verificación estática (sintaxis, HTML local y .env.example)
│   └── legacy/                  # scripts históricos de parches e importación (no usados en runtime)
├── tests/
│   └── integrity.test.js        # pruebas nativas node:test sobre módulos, rutas, lógica pura y fail-fast
├── diseno-limpio/               # maquetas HTML livianas de referencia (Stitch)
└── public/                      # aplicación web servida estáticamente por Express
    ├── index.html               # panel principal (resumen, técnico, noticias, portafolio, configuración)
    ├── login.html               # acceso, registro, verificación y recuperación
    ├── terminos.html / privacidad.html / baja.html / licencias.html
    ├── logo.png / data.json / THIRD_PARTY_LICENSES.txt
    ├── css/
    │   ├── core/                # senda-tokens.css, styles.css, senda-shell.css, senda-motion.css, utilidades
    │   ├── views/               # estilos de pantallas y pestañas (auth, auth-motion, hero, resumen-stitch, técnico, noticias, portafolio)
    │   └── modals/              # estilos de modales, paneles de análisis y modo A1
    └── js/
        ├── core/                # senda-ui.js, senda-motion.js, senda-odometer.js, senda-chart-motion.js, senda-money-odometer.js, app.js, session.js, navegación, accesibilidad y legal
        └── features/
            ├── auth/            # auth.js
            ├── mercado/         # hero.js, tasasbcv.js, newsfeed.js, sentimiento.js, resumen-layout.js, noticias-cartera.js
            ├── portafolio/      # crear-portafolio.js, agregar-activos-flujo.js, portafolio-tab.js, ver-portafolio.js, etc.
            ├── analisis/        # tecnico.js, tecnico-datos.js, rangos.js, analisis-cartera-panel.js, rebalanceo-*.js
            └── a1/              # a1-panel.js, a1-seleccion-compartida.js (+ módulos auxiliares no cargados directamente en index.html)
```

> Nota: la carpeta local `stitch_stitch_companion_app/` (exportación original de diseño) permanece ignorada en `.gitignore` y no forma parte del repositorio versionado. Asimismo, el archivo duplicado `schema.sql` de la raíz fue retirado en favor del esquema único `sql/2026-11-04-esquema-completo.sql`.

## módulos del backend (`src/` y `server.js`)

| dominio | ubicación / archivos | responsabilidad principal |
| --- | --- | --- |
| núcleo y configuración | `server.js`, `src/config/paths.js` | middlewares (Helmet/CSP, rate limit, cookies), registro de rutas, rutas físicas centralizadas (`PUBLIC_DIR`, `ASSETS_DIR`, `DATA_LOCAL_DIR`), limpieza periódica de registros vencidos. |
| autenticación y correo | `src/modules/auth/sesiones-locales.cjs`, `src/clients/mailer.js` | gestión y revocación de sesiones locales en memoria, envío SMTP opcional o impresión local de códigos de 6 dígitos (adjuntando `assets/logo.png`). |
| portafolios | `src/modules/portfolios/{portafolios-api,portafolios-extra-api,portafolios-posiciones-api}.js` | CRUD de portafolios, incorporación de activos, lotes de compra, reinversiones, ventas, inactivación/activación y cambio de nombre. |
| análisis e histórico | `src/modules/analysis/{analisis-api,analisis-cartera-api,analisis-cartera,analisis-cartera-ia,historico-api}.js` | series diarias en USD/Bs, contraste con tasa oficial BCV e inflación (INPC / relación de Fisher), rangos históricos, calendario de resultados y resumen de cartera con IA. |
| mercado y noticias | `src/modules/market/{market,tasas,news,noticias-api,sentimiento-api,datos-economicos}.js` | empresas líderes, tasa BCV, noticias RSS generales, noticias filtradas por cartera, índice de sentimiento y series locales INPC/BCV. |
| modo A1 (IA) | `src/modules/a1/a1-{api,analisis-api,analisis-cache,auditoria-service,contexto-entrada,decision-entrada,evidencias,evidencias-api,fundamentales,gemini-service,historico-cache,indicadores-service,preparacion-ia,simulacion,simulacion-db}.js` | búsqueda y ficha de empresas, recolección de evidencias técnicas (EMA 20/50/200, RSI 14), fundamentales y noticias, evaluación con Gemini en cuatro filtros, validación de respuesta y caché diaria en PostgreSQL. |
| rebalanceo cualitativo | `src/modules/rebalance/rebalanceo-{seguimiento,salud-api,salud-service,comparativa-api,comparativa-service}.js` | vigilancia al perder la mitad de la tolerancia (15/20/25 %), marca crítica al alcanzarla, estudio de salud individual y comparación cualitativa de alternativas. |
| clientes externos | `src/clients/{finnhub-client,alphavantage-client,gemini-client,mailer}.js` | encapsulan peticiones HTTP/SMTP, normalización de datos y manejo de claves de entorno. |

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
- evidencias y evaluación IA: ruta de evidencias en `src/modules/a1/a1-evidencias-api.js` y análisis en `src/modules/a1/a1-analisis-api.js`
- salud y comparativa: `POST /portafolios/:id/salud-vigencia`, `POST /portafolios/:id/salud/:ticker`, `POST /portafolios/:id/comparativa/:ticker`, `GET /portafolios/:id/comparativa/:ticker`

## arquitectura del frontend (`public/`)

- **sistema de diseño:** basado en tokens CSS (`public/css/core/senda-tokens.css`), estructura principal (`public/css/core/senda-shell.css`), acabados translúcidos y estilos de vistas (`resumen-stitch.css`, `auth-motion.css`) con paridad entre tema oscuro y tema claro.
- **interacción y animaciones:** capa modular sin frameworks (`senda-ui.js`, `senda-motion.js`, `senda-odometer.js`, `senda-chart-motion.js`, `senda-money-odometer.js`) encargada del cambio de tema (`localStorage` clave `senda_theme`), configuración (`#panelConfig`), contadores rodantes, trazado de gráficos y cortina de acceso en `login.html`.
- **limpieza de enlaces estáticos:** se retiraron de `public/index.html` las referencias rotas 404 a `css/core/senda-theme-bridge.css` y `js/features/mercado/resumen-stitch-chart.js`; el script `npm run check` valida que los 91 enlaces locales en los 6 HTML existan.
- **comunicación entre módulos vanilla:** eventos personalizados del navegador (por ejemplo `teg:lista` y `teg:portafolio`) y selectores de pestaña compartidos (`#panel-resumen`, `#panel-tecnico`, `#panel-noticias`, `#panel-portafolio`).
- **adaptabilidad y accesibilidad:** rail vertical de iconos en escritorio, barra inferior fija en móvil, iconos SVG vectoriales, navegación por teclado y soporte de `prefers-reduced-motion` (`senda-a11y.js` y `senda-legal.js`).

## verificación automatizada (`npm run check` y `npm test`)

- **`npm run check` (`scripts/check-project.js`):**
  - ejecuta `node --check` sobre `server.js`, todo `src/` (`*.js` / `*.cjs`), todo `public/js/` (`*.js`), `scripts/check-project.js` y `tests/*.test.js`;
  - verifica todas las referencias locales `src="..."` y `href="..."` en `public/*.html`;
  - comprueba que `.env.example` documente el 100 % de las variables `process.env.*` usadas en `server.js` y `src/`.
- **`npm test` (`tests/integrity.test.js`):**
  - usa el runner nativo `node:test` y `node:assert/strict` (sin nuevas dependencias);
  - carga todos los módulos de `src/` y valida exportaciones clave y rutas físicas de `src/config/paths.js`;
  - ejecuta pruebas unitarias sobre `sesiones-locales.cjs`, `rebalanceo-seguimiento.js`, `a1-contexto-entrada.js` y `datos-economicos.js`;
  - incluye un smoke test *fail-fast* verificando que `server.js` salga con código `1` y `Falta JWT_SECRET en .env` cuando no existe `JWT_SECRET`.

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
- **cachés:** se combinan cachés en memoria, archivos locales en `datos-locales/` (resueltos mediante `DATA_LOCAL_DIR`) y tablas JSONB en PostgreSQL (`a1_analisis_diarios`, `rebalanceo_salud_cache`, `rebalanceo_comparativa_cache`) para reducir latencia y cuidar las cuotas gratuitas de Finnhub, Alpha Vantage y Gemini.

## limitaciones conocidas y hoja de ruta (mejoras futuras)

### limitaciones actuales
- las alertas y comparativas se evalúan bajo demanda cuando el usuario solicita el análisis; no existe un monitor en segundo plano permanente;
- los trabajos en curso de comparativa pueden interrumpirse si se reinicia Node.js;
- la simulación histórica del modo A1 permanece suspendida por consumo de cuota de API;
- faltan pruebas automatizadas de extremo a extremo contra proveedores reales y la medición formal de latencia y precisión.

### mejoras técnicas planificadas (sin ejecutar en esta iteración)
1. **CSP estricta:** eliminar `'unsafe-inline'` de `scriptSrc` / `styleSrc` en `server.js` migrando cualquier estilo o script residual en línea a archivos estáticos y nonces cuando aplique.
2. **middleware global de errores en Express 4:** centralizar el manejo de errores HTTP y síncronos/asíncronos con respuestas consistentes y registro estructurado sin filtrar trazas ni secretos.
3. **cierre ordenado (*graceful shutdown*):** capturar `SIGTERM`/`SIGINT` en `server.js` para detener la aceptación de conexiones, limpiar intervalos y ejecutar `pool.end()`.
4. **CSS dinámico y consolidación visual:** depurar reglas duplicadas entre hojas heredadas (`styles.css`, `lumen-compacto.css`, `senda-extra.css`) y consolidar tokens dinámicos de tema.
5. **módulos A1 no cargados:** auditar e integrar o archivar los scripts presentes en `public/js/features/a1/` que no están referenciados directamente por `public/index.html` (`a1-analisis-integrado.js`, `a1-evidencias-vista.js`, `a1-integracion.js` y `a1-simulacion-vista.js`).
