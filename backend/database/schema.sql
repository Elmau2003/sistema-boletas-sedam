--
-- PostgreSQL database dump
--

\restrict Wi3laOA8T04ejPFBY2OEAjqsrFocvRC2cTUBne1KtWyhVL3ymXYhfgiDtMvHElx

-- Dumped from database version 18.6
-- Dumped by pg_dump version 18.6

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA public;


--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON SCHEMA public IS 'standard public schema';


--
-- Name: bloquear_modificacion_auditoria(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.bloquear_modificacion_auditoria() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    RAISE EXCEPTION 'La tabla auditoria_entregas es inmutable: no se permite % ni borrar registros.', TG_OP;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: auditoria_entregas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.auditoria_entregas (
    id bigint NOT NULL,
    boleta_id integer NOT NULL,
    accion character varying(40) NOT NULL,
    detalle text,
    usuario_id integer,
    ip_origen character varying(45),
    registrado_en timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: auditoria_entregas_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.auditoria_entregas_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: auditoria_entregas_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.auditoria_entregas_id_seq OWNED BY public.auditoria_entregas.id;


--
-- Name: boletas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.boletas (
    id integer NOT NULL,
    planilla_id integer NOT NULL,
    trabajador_codigo character varying(20) NOT NULL,
    grupo_id integer NOT NULL,
    afp_nombre character varying(60),
    carnet_afp character varying(40),
    codigo_essalud character varying(40),
    banco character varying(80),
    cuenta_bancaria character varying(40),
    dias_trabajados numeric(5,2) DEFAULT 0,
    total_ingresos numeric(10,2) NOT NULL,
    total_descuentos numeric(10,2) NOT NULL,
    total_aportes numeric(10,2) NOT NULL,
    neto_pagar numeric(10,2) NOT NULL,
    detalle_json jsonb NOT NULL,
    nombre_archivo_pdf character varying(120) NOT NULL,
    ruta_pdf_generado text NOT NULL,
    ruta_pdf_firmado text,
    hash_sha256_firmado character varying(64),
    drive_file_id character varying(120),
    firmado_digitalmente boolean DEFAULT false NOT NULL,
    firmado_en timestamp with time zone,
    canal_asignado character varying(20) DEFAULT 'VENTANILLA'::character varying NOT NULL,
    estado_entrega character varying(25) DEFAULT 'PENDIENTE_FIRMA'::character varying NOT NULL,
    correo_destino character varying(150),
    mensaje_error text,
    enviado_en timestamp with time zone,
    entregado_presencial_en timestamp with time zone,
    entregado_por integer,
    creado_en timestamp with time zone DEFAULT now() NOT NULL,
    costo_codigo character varying(30),
    partida character varying(40),
    horas_extras numeric(6,2) DEFAULT 0,
    horas_tardanza numeric(6,2) DEFAULT 0,
    horas_permisos numeric(6,2) DEFAULT 0,
    hash_sha256_generado character varying(64),
    CONSTRAINT boletas_canal_asignado_check CHECK (((canal_asignado)::text = ANY ((ARRAY['CORREO'::character varying, 'VENTANILLA'::character varying])::text[]))),
    CONSTRAINT boletas_estado_entrega_check CHECK (((estado_entrega)::text = ANY ((ARRAY['PENDIENTE_FIRMA'::character varying, 'LISTO_ENVIO'::character varying, 'ENVIADO_CORREO'::character varying, 'ERROR_CORREO'::character varying, 'PENDIENTE_VENTANILLA'::character varying, 'ENTREGADO_VENTANILLA'::character varying, 'REENVIADO_CORREO'::character varying, 'ENTREGADO_COPIA'::character varying])::text[])))
);


--
-- Name: boletas_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.boletas_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: boletas_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.boletas_id_seq OWNED BY public.boletas.id;


--
-- Name: grupos_laborales; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.grupos_laborales (
    id integer NOT NULL,
    codigo character varying(25) NOT NULL,
    nombre character varying(80) NOT NULL,
    orden smallint NOT NULL,
    activo boolean DEFAULT true NOT NULL
);


--
-- Name: grupos_laborales_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.grupos_laborales_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: grupos_laborales_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.grupos_laborales_id_seq OWNED BY public.grupos_laborales.id;


--
-- Name: planillas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.planillas (
    id integer NOT NULL,
    grupo_id integer NOT NULL,
    anio smallint NOT NULL,
    mes smallint NOT NULL,
    fecha_desde date,
    fecha_hasta date,
    fecha_aprobacion date,
    detalle character varying(200) NOT NULL,
    fuente_financiamiento character varying(120),
    archivo_xls_nombre character varying(200) NOT NULL,
    ruta_xls_guardado text NOT NULL,
    total_trabajadores integer DEFAULT 0 NOT NULL,
    total_ingresos numeric(12,2) DEFAULT 0 NOT NULL,
    total_descuentos numeric(12,2) DEFAULT 0 NOT NULL,
    total_aportes numeric(12,2) DEFAULT 0 NOT NULL,
    total_neto numeric(12,2) DEFAULT 0 NOT NULL,
    estado character varying(25) DEFAULT 'PROCESADO'::character varying NOT NULL,
    cargado_por integer,
    cargado_en timestamp with time zone DEFAULT now() NOT NULL,
    fecha_pago date,
    codigo_planilla_regimen character varying(40),
    CONSTRAINT planillas_anio_check CHECK (((anio >= 2020) AND (anio <= 2100))),
    CONSTRAINT planillas_estado_check CHECK (((estado)::text = ANY ((ARRAY['PROCESADO'::character varying, 'ZIP_EXPORTADO'::character varying, 'FIRMADO_PARCIAL'::character varying, 'FIRMADO_COMPLETO'::character varying, 'DISTRIBUIDO'::character varying, 'ANULADA'::character varying])::text[]))),
    CONSTRAINT planillas_mes_check CHECK (((mes >= 1) AND (mes <= 12)))
);


--
-- Name: planillas_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.planillas_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: planillas_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.planillas_id_seq OWNED BY public.planillas.id;


--
-- Name: trabajadores; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.trabajadores (
    codigo character varying(20) NOT NULL,
    dni character varying(8) NOT NULL,
    nombres character varying(150) NOT NULL,
    grupo_id integer,
    cargo character varying(120),
    area character varying(120),
    nivel character varying(80),
    regimen character varying(80),
    fecha_ingreso date,
    fecha_cese date,
    correo character varying(150),
    telefono character varying(20),
    autorizo_envio_digital boolean DEFAULT false NOT NULL,
    nro_solicitud_digital character varying(50),
    fecha_solicitud_digital date,
    activo boolean DEFAULT true NOT NULL,
    actualizado_en timestamp with time zone DEFAULT now() NOT NULL,
    grupo_ocupacional character varying(100)
);


--
-- Name: usuarios_sistema; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.usuarios_sistema (
    id integer NOT NULL,
    dni character varying(8) NOT NULL,
    nombres character varying(150) NOT NULL,
    correo character varying(150) NOT NULL,
    password_hash text NOT NULL,
    rol character varying(20) DEFAULT 'OPERADOR'::character varying NOT NULL,
    activo boolean DEFAULT true NOT NULL,
    creado_en timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT usuarios_sistema_rol_check CHECK (((rol)::text = ANY ((ARRAY['ADMIN'::character varying, 'SUPERVISOR'::character varying, 'OPERADOR'::character varying, 'VENTANILLA'::character varying, 'AUDITOR'::character varying])::text[])))
);


--
-- Name: usuarios_sistema_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.usuarios_sistema_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: usuarios_sistema_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.usuarios_sistema_id_seq OWNED BY public.usuarios_sistema.id;


--
-- Name: auditoria_entregas id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auditoria_entregas ALTER COLUMN id SET DEFAULT nextval('public.auditoria_entregas_id_seq'::regclass);


--
-- Name: boletas id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.boletas ALTER COLUMN id SET DEFAULT nextval('public.boletas_id_seq'::regclass);


--
-- Name: grupos_laborales id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.grupos_laborales ALTER COLUMN id SET DEFAULT nextval('public.grupos_laborales_id_seq'::regclass);


--
-- Name: planillas id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.planillas ALTER COLUMN id SET DEFAULT nextval('public.planillas_id_seq'::regclass);


--
-- Name: usuarios_sistema id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios_sistema ALTER COLUMN id SET DEFAULT nextval('public.usuarios_sistema_id_seq'::regclass);


--
-- Name: auditoria_entregas auditoria_entregas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auditoria_entregas
    ADD CONSTRAINT auditoria_entregas_pkey PRIMARY KEY (id);


--
-- Name: boletas boletas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.boletas
    ADD CONSTRAINT boletas_pkey PRIMARY KEY (id);


--
-- Name: boletas boletas_planilla_id_trabajador_codigo_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.boletas
    ADD CONSTRAINT boletas_planilla_id_trabajador_codigo_key UNIQUE (planilla_id, trabajador_codigo);


--
-- Name: grupos_laborales grupos_laborales_codigo_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.grupos_laborales
    ADD CONSTRAINT grupos_laborales_codigo_key UNIQUE (codigo);


--
-- Name: grupos_laborales grupos_laborales_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.grupos_laborales
    ADD CONSTRAINT grupos_laborales_pkey PRIMARY KEY (id);


--
-- Name: planillas planillas_grupo_id_anio_mes_detalle_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.planillas
    ADD CONSTRAINT planillas_grupo_id_anio_mes_detalle_key UNIQUE (grupo_id, anio, mes, detalle);


--
-- Name: planillas planillas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.planillas
    ADD CONSTRAINT planillas_pkey PRIMARY KEY (id);


--
-- Name: trabajadores trabajadores_dni_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trabajadores
    ADD CONSTRAINT trabajadores_dni_key UNIQUE (dni);


--
-- Name: trabajadores trabajadores_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trabajadores
    ADD CONSTRAINT trabajadores_pkey PRIMARY KEY (codigo);


--
-- Name: usuarios_sistema usuarios_sistema_correo_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios_sistema
    ADD CONSTRAINT usuarios_sistema_correo_key UNIQUE (correo);


--
-- Name: usuarios_sistema usuarios_sistema_dni_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios_sistema
    ADD CONSTRAINT usuarios_sistema_dni_key UNIQUE (dni);


--
-- Name: usuarios_sistema usuarios_sistema_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios_sistema
    ADD CONSTRAINT usuarios_sistema_pkey PRIMARY KEY (id);


--
-- Name: idx_auditoria_boleta; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auditoria_boleta ON public.auditoria_entregas USING btree (boleta_id);


--
-- Name: idx_boletas_estado; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_boletas_estado ON public.boletas USING btree (estado_entrega);


--
-- Name: idx_boletas_grupo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_boletas_grupo ON public.boletas USING btree (grupo_id);


--
-- Name: idx_boletas_trabajador; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_boletas_trabajador ON public.boletas USING btree (trabajador_codigo);


--
-- Name: idx_planillas_periodo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_planillas_periodo ON public.planillas USING btree (anio, mes);


--
-- Name: idx_trabajadores_dni; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_trabajadores_dni ON public.trabajadores USING btree (dni);


--
-- Name: idx_trabajadores_grupo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_trabajadores_grupo ON public.trabajadores USING btree (grupo_id);


--
-- Name: idx_trabajadores_nombres; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_trabajadores_nombres ON public.trabajadores USING btree (nombres);


--
-- Name: auditoria_entregas trg_auditoria_no_delete; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_auditoria_no_delete BEFORE DELETE ON public.auditoria_entregas FOR EACH ROW EXECUTE FUNCTION public.bloquear_modificacion_auditoria();


--
-- Name: auditoria_entregas trg_auditoria_no_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_auditoria_no_update BEFORE UPDATE ON public.auditoria_entregas FOR EACH ROW EXECUTE FUNCTION public.bloquear_modificacion_auditoria();


--
-- Name: auditoria_entregas auditoria_entregas_boleta_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auditoria_entregas
    ADD CONSTRAINT auditoria_entregas_boleta_id_fkey FOREIGN KEY (boleta_id) REFERENCES public.boletas(id) ON DELETE CASCADE;


--
-- Name: auditoria_entregas auditoria_entregas_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auditoria_entregas
    ADD CONSTRAINT auditoria_entregas_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios_sistema(id);


--
-- Name: boletas boletas_entregado_por_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.boletas
    ADD CONSTRAINT boletas_entregado_por_fkey FOREIGN KEY (entregado_por) REFERENCES public.usuarios_sistema(id);


--
-- Name: boletas boletas_grupo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.boletas
    ADD CONSTRAINT boletas_grupo_id_fkey FOREIGN KEY (grupo_id) REFERENCES public.grupos_laborales(id);


--
-- Name: boletas boletas_planilla_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.boletas
    ADD CONSTRAINT boletas_planilla_id_fkey FOREIGN KEY (planilla_id) REFERENCES public.planillas(id) ON DELETE CASCADE;


--
-- Name: boletas boletas_trabajador_codigo_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.boletas
    ADD CONSTRAINT boletas_trabajador_codigo_fkey FOREIGN KEY (trabajador_codigo) REFERENCES public.trabajadores(codigo);


--
-- Name: planillas planillas_cargado_por_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.planillas
    ADD CONSTRAINT planillas_cargado_por_fkey FOREIGN KEY (cargado_por) REFERENCES public.usuarios_sistema(id);


--
-- Name: planillas planillas_grupo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.planillas
    ADD CONSTRAINT planillas_grupo_id_fkey FOREIGN KEY (grupo_id) REFERENCES public.grupos_laborales(id);


--
-- Name: trabajadores trabajadores_grupo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trabajadores
    ADD CONSTRAINT trabajadores_grupo_id_fkey FOREIGN KEY (grupo_id) REFERENCES public.grupos_laborales(id);


--
-- PostgreSQL database dump complete
--

\unrestrict Wi3laOA8T04ejPFBY2OEAjqsrFocvRC2cTUBne1KtWyhVL3ymXYhfgiDtMvHElx

