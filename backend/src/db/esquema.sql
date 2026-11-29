CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE usuarios (
  id SERIAL PRIMARY KEY,
  email VARCHAR(120) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE negocios (
  id SERIAL PRIMARY KEY,
  usuario_id INT UNIQUE NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  slug VARCHAR(60) UNIQUE NOT NULL,
  modelo JSONB NOT NULL,
  version INT NOT NULL DEFAULT 1,
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE citas (
  id SERIAL PRIMARY KEY,
  negocio_id INT NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
  servicio_id VARCHAR(60) NOT NULL,
  servicio_nombre VARCHAR(100) NOT NULL,
  empleado_id VARCHAR(60) NOT NULL,
  inicio TIMESTAMPTZ NOT NULL,
  fin TIMESTAMPTZ NOT NULL,
  cliente_nombre VARCHAR(100) NOT NULL,
  cliente_telefono VARCHAR(15) NOT NULL,
  cliente_email VARCHAR(120),
  estado VARCHAR(12) NOT NULL DEFAULT 'pendiente'
    CHECK (estado IN ('pendiente', 'confirmada', 'completada', 'cancelada')),
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (fin > inicio),
  EXCLUDE USING gist (
    negocio_id WITH =,
    empleado_id WITH =,
    tstzrange(inicio, fin) WITH &&
  ) WHERE (estado IN ('pendiente', 'confirmada'))
);

CREATE INDEX idx_citas_negocio_inicio ON citas (negocio_id, inicio);
