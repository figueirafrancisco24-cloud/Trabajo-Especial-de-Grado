-- =====================================================================
--  LumenCapital · Estructura completa de la base de datos (PostgreSQL 13+)
--  Es seguro ejecutarlo varias veces: usa IF NOT EXISTS.
--  Uso:  psql -U postgres -d lumencapital -f schema.sql
-- =====================================================================

-- Permite usuarios y correos sin distinguir mayúsculas/minúsculas
CREATE EXTENSION IF NOT EXISTS citext;

-- ---------------------------------------------------------------------
-- 1) CUENTAS DE USUARIO
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
  id                SERIAL PRIMARY KEY,
  usuario           CITEXT      NOT NULL UNIQUE,
  correo            CITEXT      NOT NULL UNIQUE,
  password_hash     TEXT        NOT NULL,
  verificado        BOOLEAN     NOT NULL DEFAULT FALSE,
  intentos_fallidos INTEGER     NOT NULL DEFAULT 0,
  bloqueado_hasta   TIMESTAMPTZ,
  ultimo_login      TIMESTAMPTZ,
  creado_en         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Registro con verificación previa: el usuario solo se crea al ingresar el código correcto
CREATE TABLE IF NOT EXISTS registros_pendientes (
  id            SERIAL PRIMARY KEY,
  correo        CITEXT      UNIQUE NOT NULL,
  usuario       CITEXT      NOT NULL,
  password_hash TEXT        NOT NULL,
  codigo_hash   TEXT        NOT NULL,
  intentos      INTEGER     NOT NULL DEFAULT 0,
  expira_en     TIMESTAMPTZ NOT NULL,
  creado_en     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Códigos para recuperar la contraseña
CREATE TABLE IF NOT EXISTS codigos_verificacion (
  id          SERIAL PRIMARY KEY,
  usuario_id  INTEGER     NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  proposito   TEXT        NOT NULL,
  codigo_hash TEXT        NOT NULL,
  intentos    INTEGER     NOT NULL DEFAULT 0,
  usado       BOOLEAN     NOT NULL DEFAULT FALSE,
  expira_en   TIMESTAMPTZ NOT NULL,
  creado_en   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_codigos_usuario
  ON codigos_verificacion (usuario_id, proposito, creado_en DESC);

-- ---------------------------------------------------------------------
-- 2) PORTAFOLIOS
-- ---------------------------------------------------------------------
-- Paso 1 del formulario (motivo, periodo, riesgo) y modo elegido (A1 = IA, B1 = ya tengo activos)
CREATE TABLE IF NOT EXISTS portafolios (
  id                SERIAL PRIMARY KEY,
  usuario_id        INTEGER     NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  motivo            TEXT        NOT NULL,
  periodo           VARCHAR(10) NOT NULL,          -- '3-5', '5-7' o '7-10' años
  riesgo_por_accion SMALLINT    NOT NULL,          -- 15, 20 o 25 (% de pérdida tolerada por acción)
  modo              VARCHAR(4),                    -- 'A1' o 'B1'
  creado_en         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actualizado_en    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_portafolios_usuario ON portafolios (usuario_id, creado_en DESC);

-- Acciones que forman cada portafolio
CREATE TABLE IF NOT EXISTS portafolio_activos (
  id            SERIAL PRIMARY KEY,
  portafolio_id INTEGER     NOT NULL REFERENCES portafolios(id) ON DELETE CASCADE,
  simbolo       VARCHAR(15) NOT NULL,
  nombre        TEXT,
  bolsa         VARCHAR(30),
  moneda        VARCHAR(8),
  agregado_en   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (portafolio_id, simbolo)
);

-- Lotes de compra de cada acción (fecha, dinero invertido, precio y acciones compradas)
CREATE TABLE IF NOT EXISTS portafolio_lotes (
  id              SERIAL PRIMARY KEY,
  portafolio_id   INTEGER       NOT NULL REFERENCES portafolios(id) ON DELETE CASCADE,
  simbolo         VARCHAR(15)   NOT NULL,
  lote            SMALLINT      NOT NULL,
  fecha_compra    DATE          NOT NULL,
  monto           NUMERIC(18,2) NOT NULL,          -- dinero invertido
  precio_unitario NUMERIC(18,6) NOT NULL,          -- precio de la acción en la fecha de compra
  cantidad        NUMERIC(24,8) NOT NULL,          -- monto ÷ precio_unitario
  moneda          VARCHAR(8),
  creado_en       TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  UNIQUE (portafolio_id, simbolo, lote)
);
