# guía de instalación y despliegue

Esta guía explica cómo instalar, configurar, verificar y poner en marcha **LumenCapital / Senda** en cualquier computadora con Windows, macOS o Linux.

## requisitos previos

- **Node.js** 18 o superior (incluye `npm`).
- **PostgreSQL** 14 o superior instalado localmente, con acceso a la extensión `citext`.
- **Git** para clonar y actualizar el repositorio.
- un navegador moderno (Chrome, Edge, Firefox o Safari).

Para aprovechar los datos en vivo y el análisis con inteligencia artificial también necesitarás claves gratuitas de:

- [Finnhub](https://finnhub.io/) (perfiles, cotizaciones y noticias);
- [Alpha Vantage](https://www.alphavantage.co/) (histórico e indicadores técnicos);
- [Google AI Studio / Gemini](https://aistudio.google.com/) (análisis asistido por IA).

> sin estas claves el servidor puede arrancar y mostrar la pantalla de acceso, pero las funciones que consultan cada proveedor devolverán aviso de dato no disponible.

## 1. clonar o actualizar el repositorio

```bash
git clone https://github.com/figueirafrancisco24-cloud/Trabajo-Especial-de-Grado.git
cd Trabajo-Especial-de-Grado
```

Si vas a probar los cambios más recientes de la interfaz, reestructuración en `src/` y pruebas:

```bash
git checkout diego/pruebas
git pull origin diego/pruebas
```

> si ya tenías una copia local previa a la reorganización de `src/`, respalda tu archivo `.env` fuera del repositorio antes de hacer `git pull` y confirma que no tengas cambios sin guardar en los archivos backend antiguos de la raíz.

## 2. instalar dependencias

```bash
npm ci
```

Si modificaste paquetes o no cuentas con entorno idéntico, puedes usar `npm install`.

## 3. preparar la base de datos en PostgreSQL

El archivo `sql/2026-11-04-esquema-completo.sql` crea **únicamente la estructura** (tablas e índices). No incluye usuarios, contraseñas ni datos de otros equipos. El antiguo archivo duplicado `schema.sql` de la raíz fue eliminado.

### opción con terminal (`psql`)

```bash
psql -U postgres -c "CREATE DATABASE lumencapital;"
psql -U postgres -d lumencapital -f sql/2026-11-04-esquema-completo.sql
```

### opción gráfica (pgAdmin)

1. abre pgAdmin y conéctate a tu servidor local de PostgreSQL;
2. crea una base de datos nueva llamada `lumencapital`;
3. abre el *Query Tool* sobre esa base de datos;
4. carga y ejecuta el contenido completo de `sql/2026-11-04-esquema-completo.sql`.

> al iniciar por primera vez, el servidor también asegura la tabla `terminos_aceptados` y las columnas de aceptación de términos en `registros_pendientes`.

## 4. configurar variables de entorno

Copia la plantilla `.env.example` (que documenta las 14 variables reales utilizadas en `server.js` y `src/`) y crea tu archivo privado `.env` (nunca se sube a Git):

```bash
# Windows PowerShell
Copy-Item .env.example .env

# macOS / Linux
cp .env.example .env
```

Edita `.env` con tus propios valores:

| variable | obligatoria | descripción |
| --- | --- | --- |
| `PORT` | no | puerto HTTP del servidor (por defecto `3000`). |
| `NODE_ENV` | no | `development` en local; `production` en un despliegue con HTTPS (`secure: true` en cookies). |
| `APP_URL` | no | URL pública o local usada en correos (por defecto `http://localhost:3000`). |
| `DATABASE_URL` | sí | cadena de conexión PostgreSQL, por ejemplo `postgresql://postgres:clave@localhost:5432/lumencapital`. |
| `JWT_SECRET` | sí | cadena larga aleatoria para firmar sesiones y códigos. Sin ella el servidor se detiene al arrancar. |
| `FINNHUB_API_KEY` | recomendada | clave de Finnhub para perfiles, cotizaciones, métricas y noticias. |
| `ALPHAVANTAGE_API_KEY` | recomendada | clave de Alpha Vantage para históricos e indicadores técnicos (EMA y RSI). |
| `GEMINI_API_KEY` | recomendada | clave de Google Gemini para análisis A1 y comparativas cualitativas. |
| `GEMINI_MODEL` | no | nombre del modelo de Gemini (por defecto `gemini-2.5-flash`). |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | opcional | credenciales SMTP para enviar correos reales. |

> **sobre el correo en local:** si dejas las variables `SMTP_*` vacías, el sistema funciona igual para pruebas locales e imprime el código de 6 dígitos directamente en la consola donde ejecutaste `npm start`.

Para generar un `JWT_SECRET` seguro desde Node.js:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## 5. verificar integridad y pruebas locales

Antes de levantar la aplicación (y obligatoriamente antes de cada commit/push según [AGENTS.md](../AGENTS.md)):

```bash
npm run check
npm test
```

- `npm run check` ejecuta `scripts/check-project.js` para validar sintaxis con `node --check` (`server.js`, `src/`, `public/js/`, `scripts/check-project.js`, `tests/`), enlaces locales en `public/*.html` y cobertura del 100 % de variables `process.env.*` en `.env.example`.
- `npm test` ejecuta `tests/integrity.test.js` con el runner nativo `node:test` (carga de módulos en `src/`, rutas de `src/config/paths.js`, pruebas unitarias puras y arranque *fail-fast* de `server.js` sin `JWT_SECRET`).

## 6. iniciar la aplicación

```bash
npm start
```

Cuando todo está correcto verás en la terminal:

```text
Senda en http://localhost:3000
```

Abre `http://localhost:3000` en el navegador. Como no tienes sesión iniciada, te redirigirá automáticamente a `/login`, donde podrás registrar tu propia cuenta.

## 7. verificación rápida después de instalar

1. entra en `http://localhost:3000/login` y confirma que el cambio entre modo oscuro y claro funciona;
2. crea una cuenta de prueba y verifica el código (en tu correo o en la consola del servidor);
3. comprueba que carguen las cuatro pestañas (**Resumen**, **Técnico**, **Noticias**, **Portafolio**) y el botón de **Configuración** en la barra superior;
4. crea un portafolio sencillo y valida que aparezca guardado después de recargar la página.

## solución de problemas frecuentes

### `Falta JWT_SECRET en .env`
El archivo `.env` no existe, está en otra carpeta o la variable `JWT_SECRET` está vacía. Revisa el paso 4.

### error de conexión con PostgreSQL (`ECONNREFUSED` o clave inválida)
Confirma que el servicio de PostgreSQL esté encendido y que el usuario, la contraseña, el puerto (`5432`) y el nombre de base de datos en `DATABASE_URL` coincidan con tu instalación local.

### error al crear extensión `citext`
Asegúrate de ejecutar `sql/2026-11-04-esquema-completo.sql` con un usuario que tenga permisos suficientes sobre la base de datos de la aplicación (en local suele ser `postgres`).

### el puerto `3000` ya está en uso
Cambia `PORT=3001` y `APP_URL=http://localhost:3001` en `.env`, vuelve a ejecutar `npm start` y abre `http://localhost:3001`.

### no llegan los códigos por correo
Si configuraste SMTP y falla la entrega, revisa el puerto (`465` con SSL o `587` sin SSL directo) y las credenciales de aplicación del proveedor. Para probar sin SMTP, deja vacías las variables `SMTP_*` y lee el código en la terminal.

### datos incompletos o lentos de mercado / IA
Los planes gratuitos de Finnhub, Alpha Vantage y Gemini tienen límites de solicitudes por minuto y por día. Espera unos minutos antes de reintentar o revisa que las claves no tengan espacios extra en `.env`.

### despliegue en otro equipo o servidor con HTTPS
- define `NODE_ENV=production` solo cuando la aplicación se sirva sobre HTTPS, ya que las cookies de sesión activan `secure: true` en modo producción;
- nunca copies el archivo `.env` al repositorio ni compartas claves privadas por canales públicos;
- si usas otro dominio o proxy inverso, ajusta `APP_URL` para que los enlaces de privacidad y baja en los correos apunten a la dirección correcta.
