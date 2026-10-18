-- Registros pendientes: el usuario solo se crea al verificar el codigo
CREATE TABLE IF NOT EXISTS registros_pendientes (
  id            SERIAL PRIMARY KEY,
  correo        CITEXT UNIQUE NOT NULL,
  usuario       CITEXT NOT NULL,
  password_hash TEXT NOT NULL,
  codigo_hash   TEXT NOT NULL,
  intentos      INT NOT NULL DEFAULT 0,
  expira_en     TIMESTAMPTZ NOT NULL,
  creado_en     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Elimina los usuarios que quedaron creados sin verificar el correo
DELETE FROM usuarios WHERE verificado = FALSE;
