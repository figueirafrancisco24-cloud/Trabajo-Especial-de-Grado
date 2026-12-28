# LumenCapital · Senda

Aplicación web pensada para ayudar a inversionistas minoristas con **perfil moderado en Venezuela** a organizar, analizar y dar seguimiento a su portafolio de acciones.

El proyecto forma parte del Trabajo Especial de Grado de la Escuela de Ingeniería de Sistemas de la Universidad Santa María (**Francisco Figueira** y **Luis Pérez**, tutoría de **Tommy Curvelo**). En la documentación académica aparece como **LumenCapital** y en la interfaz visual lleva el nombre **Senda**.

## qué problema busca resolver

Cuando una persona empieza a invertir suele encontrarse con datos dispersos, términos técnicos difíciles y un reto particular del contexto venezolano: una ganancia en papel puede perder valor real si no se compara con la devaluación y la inflación.

Senda reúne la información clave en un solo lugar para que el usuario pueda ver con claridad cómo se comporta su portafolio frente a la tasa oficial del BCV y la inflación, sin prometer resultados ni sustituir su propio criterio.

## funciones principales

- **acceso y cuentas:** registro con verificación por correo, recuperación de contraseña y soporte para alternar entre varias cuentas en el mismo dispositivo.
- **creación guiada de portafolios:** flujo en cuatro pasos para definir el motivo, el horizonte de inversión (3-5, 5-7 o 7-10 años) y la tolerancia de pérdida por acción (15 %, 20 % o 25 %).
- **dos formas de armar el portafolio:**
  - **modo B1:** para quien ya tiene activos y desea buscar acciones y registrar sus lotes de compra.
  - **modo A1:** investigación guiada de empresas combinando datos financieros, noticias, indicadores técnicos y apoyo de inteligencia artificial (Gemini).
- **panel en cuatro vistas:**
  - **resumen:** datos de la cuenta, tasa oficial del BCV, empresas líderes del mercado, noticias en vivo, últimas compras y sentimiento del mercado.
  - **técnico:** comportamiento de las acciones frente a la fórmula de Fisher, rendimiento real, seguimiento de rebalanceo y calendario de resultados.
  - **noticias:** cobertura filtrada por las acciones que componen el portafolio activo.
  - **portafolio:** gráficos comparativos, composición detallada, fichas de acciones y gestión de nombres o estado.
- **tema claro y oscuro:** interfaz construida en HTML, CSS y JavaScript puro (sin frameworks) con adaptación a computadora y celular, acabado translúcido tipo vidrio y animaciones suaves de métricas y gráficos.

## alcance académico

Esta aplicación es un **prototipo educativo y de orientación**. Es importante tener presente que:

- no ejecuta órdenes reales de compra ni de venta;
- no constituye asesoría financiera personalizada ni reemplaza a una casa de bolsa autorizada;
- la optimización cuantitativa de Markowitz (matriz de covarianzas y pesos óptimos) queda planteada como trabajo futuro;
- las respuestas generadas por IA se usan como apoyo interpretativo y deben verificarse siempre con fuentes oficiales.

## estructura del repositorio

- `server.js`: punto de entrada Express 4, autenticación, seguridad HTTP y registro de rutas.
- `src/`: código del servidor organizado en capas (`config/paths.js`, `clients/` y `modules/{auth,market,portfolios,analysis,a1,rebalance}`).
- `public/`: frontend estático en HTML, CSS y JavaScript vanilla (sin frameworks ni bundlers).
- `sql/2026-11-04-esquema-completo.sql`: esquema único y vigente de PostgreSQL.
- `scripts/check-project.js`: verificación estática de sintaxis, enlaces locales en HTML y cobertura de `.env.example`.
- `tests/integrity.test.js`: pruebas nativas (`node:test`) de carga de módulos, rutas físicas, utilidades clave y arranque *fail-fast* de `server.js`.
- `.env.example`: plantilla segura con las 14 variables de entorno utilizadas por el servidor.

## inicio rápido

Si solo necesitas levantar la aplicación en tu equipo:

1. instala **Node.js** (18 o superior) y **PostgreSQL** (14 o superior);
2. instala las dependencias con `npm ci`;
3. crea tu base de datos y ejecuta `sql/2026-11-04-esquema-completo.sql`;
4. copia `.env.example` a `.env`, completa tus credenciales y verifica con `npm run check` y `npm test`;
5. arranca con `npm start` y abre `http://localhost:3000` en tu navegador.

## documentación detallada

- [guía de instalación y despliegue en otros equipos](docs/deploy.md)
- [arquitectura y mapa del código](docs/architecture.md)
- [guía para agentes de IA y reglas de commits](AGENTS.md)
- [notas de continuidad del equipo](CONTINUIDAD_FRANCISCO.md)
