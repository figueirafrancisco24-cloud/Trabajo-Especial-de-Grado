# Continuidad de LumenCapital / Senda

Rama de integración y pruebas recientes: `diego/pruebas` (compatible con el historial previo de `luis/integracion-a1`).

## Instalación y actualización en el equipo de Francisco

1. Guardar o confirmar cualquier trabajo local antes de actualizar la rama. **No usar `git reset --hard` ni `git push --force`.** Respaldar tu archivo `.env` de forma privada FUERA del repositorio antes de hacer `git pull` y después mantenerlo localmente con tus propios valores.
2. Actualizar la rama desde `origin` (`git fetch origin` y `git pull origin diego/pruebas` cuando se decida probar esta versión). En caso de conflicto, resolverlo sin forzar.
3. Ejecutar `npm ci` desde la raíz (dependencias propias de cada equipo).
4. Crear/seleccionar tu base PostgreSQL y ejecutar **únicamente** `sql/2026-11-04-esquema-completo.sql` (el antiguo archivo duplicado `schema.sql` de la raíz fue eliminado).
5. Copiar `.env.example` a `.env` y completar tus credenciales en privado (ahora incluye las 14 variables reales usadas por `server.js` y `src/`).
6. Ejecutar las verificaciones locales antes de arrancar:
   - `npm run check` (`scripts/check-project.js`: sintaxis JS/CJS, referencias locales HTML y cobertura de `.env.example`);
   - `npm test` (`tests/integrity.test.js`: pruebas nativas con `node:test`).
7. Elegir un puerto libre (`3000` o `3001`) y ejecutar `npm start`.
8. Abrir la dirección indicada por Node y recargar el navegador.

El SQL incluye estructura, **NO** usuarios, compras, contraseñas, respuestas de Gemini ni datos de otros equipos.
En una base nueva debes registrar tu propia cuenta. Requiere disponibilidad de la extensión `citext` y permisos para crear tablas.
No es necesario Python para ejecutar la aplicación: el runtime sigue siendo Node.js/JavaScript (`>= 18`, Express 4).

## Cambios estructurales recientes (sin alterar lógica de negocio)

- **Reorganización del backend en `src/`:** los 39 módulos que antes estaban planos en la raíz ahora se organizan en:
  - `src/config/paths.js` (`ROOT_DIR`, `PUBLIC_DIR`, `ASSETS_DIR`, `DATA_LOCAL_DIR`);
  - `src/clients/` (`finnhub-client.js`, `alphavantage-client.js`, `gemini-client.js`, `mailer.js`);
  - `src/modules/auth/` (`sesiones-locales.cjs`);
  - `src/modules/market/` (`market.js`, `tasas.js`, `news.js`, `noticias-api.js`, `sentimiento-api.js`, `datos-economicos.js`);
  - `src/modules/portfolios/` (`portafolios-api.js`, `portafolios-extra-api.js`, `portafolios-posiciones-api.js`);
  - `src/modules/analysis/` (`analisis-api.js`, `analisis-cartera-api.js`, `analisis-cartera.js`, `analisis-cartera-ia.js`, `historico-api.js`);
  - `src/modules/a1/` (`a1-api.js` y servicios/cachés A1);
  - `src/modules/rebalance/` (`rebalanceo-seguimiento.js`, `rebalanceo-salud-*.js`, `rebalanceo-comparativa-*.js`).
- **Punto de entrada intacto:** `server.js` continúa en la raíz con las mismas rutas REST, middlewares y cookies.
- **Automatización nativa sin nuevas dependencias:** se incorporaron `.env.example`, `scripts/check-project.js` (`npm run check`), `tests/integrity.test.js` (`npm test`) y `AGENTS.md`.
- **Limpieza segura:** se retiraron las dos referencias rotas 404 de `public/index.html` (`senda-theme-bridge.css` y `resumen-stitch-chart.js`), se eliminó el duplicado `schema.sql` y se ignoró `stitch_stitch_companion_app/` en `.gitignore`.
- **Compatibilidad para el colaborador:** si tienes scripts personales que hacían `require('./analisis-api')` desde la raíz, actualízalos a la nueva ruta `require('./src/modules/analysis/analisis-api')`. Los scripts históricos en `scripts/legacy/` se conservan solo como referencia.

## Estado funcional esperado de esta entrega

- Persistencia de pestaña principal, acabado translúcido y animaciones de métricas/gráficos en `public/`.
- Flujo A1 automático con propósito incluido; buscador visible.
- Selección A1/B1 compartida y paso 4; guardar no ejecuta operaciones reales.
- Caché de análisis A1 en `a1_analisis_diarios`.
- Simulación A1 suspendida por interruptores en `src/modules/a1/a1-api.js` y `public/js/features/a1/a1-panel.js`; su código permanece.
- Alpha Vantage continúa con EMA20/50/200 y RSI14. NO se implementó una migración de esos indicadores a Finnhub.
- Seguimiento por tolerancia `15/20/25` del portafolio: vigilancia a mitad del límite, crítico al límite (`automatizarOperacion === false`).
- Estudio de salud individual y caché por contexto.
- Comparación CUALITATIVA: solo desde un estudio vigente que propone `evaluar_reduccion`.
- Si faltan evidencias de una posición, la comparación se informa incompleta, sin destino elegido.
- No hay cálculo validado de covarianzas, optimización cuantitativa ni demostración de menor riesgo total.
- Ningún módulo ejecuta órdenes bursátiles.

## Límites, pendientes y mejoras futuras

- Las capas nuevas no han sido comprobadas de extremo a extremo con proveedores reales en todos los escenarios.
- No confundir pruebas de sintaxis/contrato/integridad con validación financiera del resultado.
- Monitorización bajo solicitudes de la aplicación, no un servicio continuo con el navegador cerrado.
- Los trabajos de comparación en curso pueden interrumpirse si se reinicia Node.js.
- Las cachés de contexto no tienen una limpieza automática completa.
- Cuotas de Alpha Vantage, Finnhub y Gemini siguen vigentes; no hay garantía de datos completos.
- Costes reconstruidos mediante cotizaciones históricas no son ejecuciones de compra verificadas.
- Recuperación completa de todos los campos de un borrador ante cierres o trabajo offline sigue pendiente de revisión.
- **Hoja de ruta técnica futura:**
  - endurecer CSP eliminando `'unsafe-inline'` en `server.js` sin romper gráficos ni vistas;
  - agregar middleware global de errores en Express 4;
  - implementar cierre ordenado (*graceful shutdown*) para servidor HTTP y pool de PostgreSQL;
  - consolidar hojas CSS dinámicas/heredadas y auditar los scripts de `public/js/features/a1/` que no se cargan directamente en `public/index.html`.
- Credenciales previamente expuestas: rotarlas; eliminarlas del último commit no elimina su historial.

## Fuera del repositorio versionado

No se añaden `.env` real, `node_modules/`, `datos-locales/`, `stitch_stitch_companion_app/` ni respaldos locales del equipo.
No se reescribe el historial remoto y no se fuerza el push. Seguir siempre las reglas de [AGENTS.md](AGENTS.md) para commits (Conventional Commits v1.0.0 en minúsculas) y transparencia al publicar.
