-- ============================================================================
-- BASE DE DATOS: SISTEMA DE BOLETAS DE PAGO DIGITALES - E.P.S. SEDAM HUANCAYO
-- Motor: PostgreSQL 15+
-- RUC: 20121796857 | JR. JUNIN Nº 987 - HUANCAYO
-- ============================================================================

-- 1. USUARIOS OPERADORES DEL SISTEMA (Especialistas RR.HH. / Planillas)
CREATE TABLE usuarios_sistema (
    id SERIAL PRIMARY KEY,
    dni VARCHAR(8) UNIQUE NOT NULL,
    nombres VARCHAR(150) NOT NULL,
    correo VARCHAR(150) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    rol VARCHAR(20) NOT NULL DEFAULT 'OPERADOR'
        CHECK (rol IN ('ADMIN', 'OPERADOR', 'VENTANILLA', 'AUDITOR')),
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. CATÁLOGO DE REGÍMENES LABORALES
CREATE TABLE grupos_laborales (
    id SERIAL PRIMARY KEY,
    codigo VARCHAR(25) UNIQUE NOT NULL,
    nombre VARCHAR(80) NOT NULL,
    orden SMALLINT NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

INSERT INTO grupos_laborales (codigo, nombre, orden) VALUES
    ('FUNCIONARIOS', 'Funcionarios',       1),
    ('EMP_ESTABLE',  'Empleados Estables', 2),
    ('EMP_TEMPORAL', 'Empleados Temporales', 3),
    ('OBR_ESTABLE',  'Obreros Estables',   4),
    ('OBR_TEMPORAL', 'Obreros Temporales', 5),
    ('PRACTICANTES', 'Practicantes',       6);

-- 3. PADRÓN MAESTRO DE TRABAJADORES
CREATE TABLE trabajadores (
    codigo VARCHAR(20) PRIMARY KEY,
    dni VARCHAR(8) UNIQUE NOT NULL,
    nombres VARCHAR(150) NOT NULL,
    grupo_id INT REFERENCES grupos_laborales(id),
    cargo VARCHAR(120),
    area VARCHAR(120),
    grupo_ocupacional VARCHAR(100),
    nivel VARCHAR(80),
    regimen VARCHAR(80),
    fecha_ingreso DATE,
    fecha_cese DATE,
    correo VARCHAR(150),
    telefono VARCHAR(20),
    autorizo_envio_digital BOOLEAN NOT NULL DEFAULT FALSE,
    nro_solicitud_digital VARCHAR(50),
    fecha_solicitud_digital DATE,
    ruta_sustento_solicitud TEXT,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_trabajadores_dni ON trabajadores(dni);
CREATE INDEX idx_trabajadores_grupo ON trabajadores(grupo_id);
CREATE INDEX idx_trabajadores_nombres ON trabajadores(nombres);

-- 4. LOTES / PLANILLAS CARGADAS DESDE .XLS
CREATE TABLE planillas (
    id SERIAL PRIMARY KEY,
    grupo_id INT NOT NULL REFERENCES grupos_laborales(id),
    anio SMALLINT NOT NULL CHECK (anio BETWEEN 2020 AND 2100),
    mes SMALLINT NOT NULL CHECK (mes BETWEEN 1 AND 12),
    fecha_desde DATE,
    fecha_hasta DATE,
    fecha_aprobacion DATE,
    fecha_pago DATE,
    detalle VARCHAR(200) NOT NULL,
    fuente_financiamiento VARCHAR(120),
    codigo_planilla_regimen VARCHAR(40),
    archivo_xls_nombre VARCHAR(200) NOT NULL,
    ruta_xls_guardado TEXT NOT NULL,
    total_trabajadores INT NOT NULL DEFAULT 0,
    total_ingresos NUMERIC(12,2) NOT NULL DEFAULT 0,
    total_descuentos NUMERIC(12,2) NOT NULL DEFAULT 0,
    total_aportes NUMERIC(12,2) NOT NULL DEFAULT 0,
    total_neto NUMERIC(12,2) NOT NULL DEFAULT 0,
    estado VARCHAR(25) NOT NULL DEFAULT 'PROCESADO'
        CHECK (estado IN (
            'PROCESADO',
            'ZIP_EXPORTADO',
            'FIRMADO_PARCIAL',
            'FIRMADO_COMPLETO',
            'DISTRIBUIDO',
            'ANULADA'
        )),
    cargado_por INT REFERENCES usuarios_sistema(id),
    cargado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (grupo_id, anio, mes, detalle)
);

CREATE INDEX idx_planillas_periodo ON planillas(anio, mes);

-- 5. BOLETAS INDIVIDUALES
CREATE TABLE boletas (
    id SERIAL PRIMARY KEY,
    planilla_id INT NOT NULL REFERENCES planillas(id) ON DELETE CASCADE,
    trabajador_codigo VARCHAR(20) NOT NULL REFERENCES trabajadores(codigo),
    grupo_id INT NOT NULL REFERENCES grupos_laborales(id),
    afp_nombre VARCHAR(60),
    carnet_afp VARCHAR(40),
    codigo_essalud VARCHAR(40),
    banco VARCHAR(80),
    cuenta_bancaria VARCHAR(40),
    costo_codigo VARCHAR(30),
    partida VARCHAR(40),
    dias_trabajados NUMERIC(5,2) DEFAULT 0,
    horas_extras NUMERIC(6,2) DEFAULT 0,
    horas_tardanza NUMERIC(6,2) DEFAULT 0,
    horas_permisos NUMERIC(6,2) DEFAULT 0,
    total_ingresos NUMERIC(10,2) NOT NULL,
    total_descuentos NUMERIC(10,2) NOT NULL,
    total_aportes NUMERIC(10,2) NOT NULL,
    neto_pagar NUMERIC(10,2) NOT NULL,
    detalle_json JSONB NOT NULL,
    nombre_archivo_pdf VARCHAR(120) NOT NULL,
    ruta_pdf_generado TEXT NOT NULL,
    ruta_pdf_firmado TEXT,
    hash_sha256_generado VARCHAR(64),
    hash_sha256_firmado VARCHAR(64),
    drive_file_id VARCHAR(120),
    firmado_digitalmente BOOLEAN NOT NULL DEFAULT FALSE,
    firmado_en TIMESTAMPTZ,
    canal_asignado VARCHAR(20) NOT NULL DEFAULT 'VENTANILLA'
        CHECK (canal_asignado IN ('CORREO', 'VENTANILLA')),
    estado_entrega VARCHAR(25) NOT NULL DEFAULT 'PENDIENTE_FIRMA'
        CHECK (estado_entrega IN (
            'PENDIENTE_FIRMA',
            'LISTO_ENVIO',
            'ENVIADO_CORREO',
            'ERROR_CORREO',
            'PENDIENTE_VENTANILLA',
            'ENTREGADO_VENTANILLA'
        )),
    correo_destino VARCHAR(150),
    mensaje_error TEXT,
    enviado_en TIMESTAMPTZ,
    entregado_presencial_en TIMESTAMPTZ,
    entregado_por INT REFERENCES usuarios_sistema(id),
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (planilla_id, trabajador_codigo)
);

CREATE INDEX idx_boletas_trabajador ON boletas(trabajador_codigo);
CREATE INDEX idx_boletas_estado ON boletas(estado_entrega);
CREATE INDEX idx_boletas_grupo ON boletas(grupo_id);

-- 6. BITÁCORA INMUTABLE DE AUDITORÍA (Respaldo legal / SUNAFIL)
CREATE TABLE auditoria_entregas (
    id BIGSERIAL PRIMARY KEY,
    boleta_id INT NOT NULL REFERENCES boletas(id) ON DELETE CASCADE,
    accion VARCHAR(40) NOT NULL,
    detalle TEXT,
    usuario_id INT REFERENCES usuarios_sistema(id),
    ip_origen VARCHAR(45),
    registrado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_auditoria_boleta ON auditoria_entregas(boleta_id);

CREATE OR REPLACE FUNCTION bloquear_modificacion_auditoria()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'La tabla auditoria_entregas es inmutable: no se permite % ni borrar registros.', TG_OP;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_auditoria_no_update
BEFORE UPDATE ON auditoria_entregas
FOR EACH ROW EXECUTE FUNCTION bloquear_modificacion_auditoria();

CREATE TRIGGER trg_auditoria_no_delete
BEFORE DELETE ON auditoria_entregas
FOR EACH ROW EXECUTE FUNCTION bloquear_modificacion_auditoria();