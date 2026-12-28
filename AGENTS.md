# AGENTS.md — Guía para agentes de IA y colaboradores

Este documento sigue el estándar abierto [agents.md](https://agents.md/) y define el contexto, las convenciones y los flujos obligatorios para trabajar en **LumenCapital / Senda** (basado en Conventional Commits v1.0.0, Node.js Best Practices y Express 4).

## 1. Descripción del proyecto y límites

- **Nombre:** LumenCapital (documentación académica) / Senda (interfaz visual).
- **Propósito:** Prototipo web educativo y cualitativo orientado a inversionistas minoristas con perfil moderado en Venezuela, que permite organizar portafolios de acciones y contrastar su comportamiento frente a la tasa oficial del BCV y la inflación (relación de Fisher).
- **Stack técnico:**
  - Runtime: **Node.js >= 18** (`CommonJS`, sin transpilación ni bundlers).
  - Servidor HTTP: **Express 4** (`helmet`, `cookie-parser`, `express-rate-limit`, `bcryptjs`, `jsonwebtoken`, `nodemailer`).
  - Base de datos: **PostgreSQL** (`pg`) con consultas SQL parametrizadas.
  - Frontend: **HTML5, CSS3 (tokens claro/oscuro) y JavaScript vanilla** en `public/`, más Chart.js para visualización. Sin frameworks (React, Vue, etc.) ni bundlers.
- **Límites estrictos del dominio:**
  - **No ejecuta órdenes reales** de compra ni de venta bursátil.
  - **No calcula optimización cuantitativa de Markowitz** (matriz de covarianzas, frontera eficiente ni pesos óptimos); cualquier comparativa o rebalanceo es exclusivamente cualitativo e informativo.
  - **No constituye asesoría financiera personalizada**; las salidas de IA (Gemini) son apoyo interpretativo.
  - **Prohibido alterar lógica de negocio** en tareas de reorganización, limpieza o documentación.

## 2. Estructura objetivo del repositorio

```text
Trabajo-Especial-de-Grado/
├── server.js                    # Punto de entrada Express, auth, CSP y registro de rutas
├── package.json                 # Scripts (start, check, test) y dependencias
├── .env.example                 # Plantilla pública de variables de entorno (sin secretos)
├── AGENTS.md                    # Esta guía para agentes y colaboradores
├── README.md                    # Resumen general del proyecto
├── CONTINUIDAD_FRANCISCO.md     # Notas de entrega, estado y límites conocidos
├── docs/
│   ├── architecture.md          # Arquitectura detallada, rutas y modelo de datos
│   └── deploy.md                # Guía de instalación y despliegue
├── sql/
│   └── 2026-11-04-esquema-completo.sql
├── assets/
│   └── logo.png                 # Logotipo base reutilizado en correos
├── public/                      # Frontend estático (HTML, CSS y JS vanilla)
│   ├── *.html
│   ├── css/{core,views,modals}/
│   └── js/{core,features/{auth,mercado,portafolio,analisis,a1}}/
├── src/
│   ├── config/                  # Configuración compartida (ej. paths.js)
│   ├── clients/                 # Clientes externos (Finnhub, Alpha Vantage, Gemini, SMTP)
│   └── modules/
│       ├── auth/                # Gestión y revocación de sesiones locales
│       ├── market/              # Mercado, líderes, tasas BCV, noticias, sentimiento, macro
│       ├── portfolios/          # CRUD de portafolios, posiciones, lotes, extras
│       ├── analysis/            # Análisis de cartera, Fisher, histórico y resumen IA
│       ├── a1/                  # Flujo asistido por IA (evidencias, filtros, caché, simulación)
│       └── rebalance/           # Seguimiento, salud individual y comparativa cualitativa
├── scripts/
│   ├── check-project.js         # Verificación estática (sintaxis, HTML local, .env.example)
│   └── legacy/                  # Scripts históricos (no usados en runtime)
└── tests/
    └── integrity.test.js        # Pruebas nativas con node:test y node:assert/strict
```

## 3. Comandos clave

| Comando | Descripción |
| --- | --- |
| `npm ci` | Instala exactamente las dependencias fijadas en `package-lock.json`. |
| `npm run check` | Ejecuta `scripts/check-project.js`: `node --check` en JS/CJS, enlaces locales en `public/*.html` y cobertura de variables `process.env.*` en `.env.example`. |
| `npm test` | Ejecuta la suite de pruebas nativas con `node --test tests/*.test.js`. |
| `npm start` | Arranca el servidor Express (`node server.js`). Requiere `.env` con `JWT_SECRET`. |

## 4. Flujo obligatorio antes de commit y push

Antes de crear cualquier commit o ejecutar `git push`, todo agente o colaborador **debe** cumplir estos 4 pasos:

1. **Verificar con cero errores:** ejecutar siempre `npm run check` y `npm test` y exigir código de salida `0` en ambos antes de commitear o subir cambios.
2. **Inspeccionar el árbol de trabajo:** revisar `git status` y `git diff` (o `git diff --staged`) para confirmar que **jamás** se incluyan archivos `.env`, claves API, tokens, `node_modules/`, `datos-locales/`, `stitch_stitch_companion_app/` ni respaldos locales.
3. **Proteger el historial y la rama principal:** nunca usar `git push --force` (ni `--force-with-lease` sobre ramas compartidas) y nunca modificar ni hacer push a `main` sin instrucción explícita del usuario.
4. **Transparencia al publicar:** cada vez que se creen commits o se ejecute `git push`, mostrar siempre al usuario:
   - el **título** y el **cuerpo completo** de cada commit creado (por ejemplo vía `git log --format=fuller`);
   - el **resultado de las pruebas** (`npm run check` y `npm test`);
   - el **resultado del `git push`** (rama destino, commits enviados o error exacto si falla).

## 5. Convención de commits (Conventional Commits v1.0.0 en minúsculas)

Todos los commits deben seguir **Conventional Commits v1.0.0** estrictamente en **español** y **todo en minúsculas** en el encabezado:

```text
<tipo>(<alcance-opcional>): <descripción corta toda en minúsculas>

<cuerpo detallado explicando contexto, cambios ejecutados según el plan de
implementación de la conversación y pruebas realizadas>

<footer opcional: BREAKING CHANGE: ... / Refs: ...>
```

### Tipos válidos

- `feat`: nueva funcionalidad visible o capacidad de API.
- `fix`: corrección de un error o comportamiento defectuoso.
- `docs`: cambios exclusivamente en documentación (`.md`, comentarios).
- `refactor`: reorganización de código o estructura sin cambiar comportamiento.
- `style`: formato, espaciado o CSS puramente estético sin impacto funcional.
- `test`: adición o ajuste de pruebas y scripts de verificación.
- `chore`: tareas de mantenimiento, `.gitignore`, limpieza o configuración.
- `perf`: mejora de rendimiento o consumo de cuotas sin cambiar contrato.
- `build`: cambios en empaquetado, scripts de instalación o dependencias.
- `ci`: cambios en pipelines o flujos de integración continua.

### Reglas obligatorias del título y cuerpo

- **Prohibiciones en el título:**
  - sin mayúscula inicial tras los dos puntos (`:`);
  - sin mayúsculas al inicio de cada palabra (no *Title Case*);
  - sin punto final (`.`);
  - redactado en español y modo imperativo/infinitivo breve;
  - idealmente `<= 72` caracteres.
- **Cuerpo obligatorio** en todo cambio no trivial: detallar qué archivos o módulos se tocaron, cuál fue el motivo según el plan acordado y qué comandos de verificación (`npm run check`, `npm test`, etc.) se aprobaron.
- **Footers opcionales:** usar `BREAKING CHANGE: <detalle>` si se rompe un contrato o `Refs: #<id>` cuando aplique.

### Ejemplos

**Válidos:**
```text
docs(agents): crear guía de agentes y reglas de commits
refactor(backend): reorganizar módulos del servidor en capas dentro de src
test(ci): agregar validación estática, pruebas nativas y plantilla de entorno
chore(repo): limpiar enlaces rotos, esquema duplicado y carpeta local de diseño
fix(auth): rechazar códigos de verificación con longitud distinta a 6 dígitos
```

**Inválidos:**
```text
docs(agents): Crear guía de agentes.          # mayúscula tras ':' y punto final
Refactor(Backend): Reorganizar Módulos        # mayúsculas y Title Case
actualizando archivos varios                  # sin tipo ni alcance
feat: cambios                                 # descripción vaga sin contexto
```

## 6. Buenas prácticas de arquitectura y seguridad

### Arquitectura en 3 capas (Node.js Best Practices + Express 4)
- **Capa de rutas / entry-points (`server.js`, `*-api.js`):** validar entradas, aplicar autenticación (`requireAuth`), llamar a la capa de servicio/dominio y mapear errores HTTP con `wrap(...)`.
- **Capa de dominio / servicios (`src/modules/*`):** lógica pura y reglas de negocio desacopladas de `req` y `res` siempre que sea posible, facilitando pruebas unitarias con `node:test`.
- **Capa de clientes / datos (`src/clients/*`, consultas `pg`):** encapsular llamadas HTTP externas (Finnhub, Alpha Vantage, Gemini, SMTP), límites de cuota y persistencia en PostgreSQL.
- **Rutas físicas centralizadas:** usar `src/config/paths.js` (`ROOT_DIR`, `PUBLIC_DIR`, `ASSETS_DIR`, `DATA_LOCAL_DIR`) en lugar de concatenar `__dirname` disperso por múltiples módulos.

### Seguridad (Express 4 y PostgreSQL)
- **Aislamiento estricto por usuario:** toda consulta o mutación sobre portafolios, posiciones, lotes, análisis o cachés debe filtrar y validar pertenencia por `usuario_id` del token autenticado.
- **SQL parametrizado siempre:** usar placeholders `$1, $2, ...` en `pool.query` / `client.query`; nunca interpolar entrada del usuario en cadenas SQL.
- **Cabeceras y sesiones intactas:** no relajar `helmet`, la política `CSP`, `rateLimit`, ni los atributos de cookies (`httpOnly: true`, `sameSite: 'strict'`, `secure: isProd`).
- **Fail-fast y secretos:** `server.js` debe fallar al arrancar si falta `JWT_SECRET`. Nunca registrar claves, contraseñas ni tokens en logs.
- **Mantener variables sincronizadas:** cualquier nueva variable `process.env.NOMBRE` debe documentarse en `.env.example` con un placeholder seguro y verificarse con `npm run check`.

### Sincronización documental
- En cada cambio relevante de estructura, rutas, scripts o comportamiento, actualizar de forma consistente:
  - `README.md`
  - `docs/architecture.md`
  - `docs/deploy.md`
  - `CONTINUIDAD_FRANCISCO.md`
- Mantener también `AGENTS.md` vigente si cambian comandos, convenciones o arquitectura base.
