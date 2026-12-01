--
-- PostgreSQL database dump
--

\restrict iNyAzVXNz39ixC85ChdQcQCoki5VsdvU9L91Pw82vfmRCKySaRDe8zwfXzzT63v

-- Dumped from database version 18.6
-- Dumped by pg_dump version 18.6

-- Started on 2026-12-01 08:30:33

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
-- TOC entry 230 (class 1255 OID 17149)
-- Name: bloquear_modificacion_auditoria(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.bloquear_modificacion_auditoria() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    RAISE EXCEPTION 'La tabla auditoria_entregas es inmutable: no se permite % ni borrar registros.', TG_OP;
END;
$$;


ALTER FUNCTION public.bloquear_modificacion_auditoria() OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 229 (class 1259 OID 17122)
-- Name: auditoria_entregas; Type: TABLE; Schema: public; Owner: postgres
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


ALTER TABLE public.auditoria_entregas OWNER TO postgres;

--
-- TOC entry 228 (class 1259 OID 17121)
-- Name: auditoria_entregas_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.auditoria_entregas_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.auditoria_entregas_id_seq OWNER TO postgres;

--
-- TOC entry 5020 (class 0 OID 0)
-- Dependencies: 228
-- Name: auditoria_entregas_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.auditoria_entregas_id_seq OWNED BY public.auditoria_entregas.id;


--
-- TOC entry 227 (class 1259 OID 17066)
-- Name: boletas; Type: TABLE; Schema: public; Owner: postgres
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
    CONSTRAINT boletas_estado_entrega_check CHECK (((estado_entrega)::text = ANY ((ARRAY['PENDIENTE_FIRMA'::character varying, 'LISTO_ENVIO'::character varying, 'ENVIADO_CORREO'::character varying, 'ERROR_CORREO'::character varying, 'PENDIENTE_VENTANILLA'::character varying, 'ENTREGADO_VENTANILLA'::character varying])::text[])))
);


ALTER TABLE public.boletas OWNER TO postgres;

--
-- TOC entry 226 (class 1259 OID 17065)
-- Name: boletas_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.boletas_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.boletas_id_seq OWNER TO postgres;

--
-- TOC entry 5021 (class 0 OID 0)
-- Dependencies: 226
-- Name: boletas_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.boletas_id_seq OWNED BY public.boletas.id;


--
-- TOC entry 222 (class 1259 OID 16979)
-- Name: grupos_laborales; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.grupos_laborales (
    id integer NOT NULL,
    codigo character varying(25) NOT NULL,
    nombre character varying(80) NOT NULL,
    orden smallint NOT NULL,
    activo boolean DEFAULT true NOT NULL
);


ALTER TABLE public.grupos_laborales OWNER TO postgres;

--
-- TOC entry 221 (class 1259 OID 16978)
-- Name: grupos_laborales_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.grupos_laborales_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.grupos_laborales_id_seq OWNER TO postgres;

--
-- TOC entry 5022 (class 0 OID 0)
-- Dependencies: 221
-- Name: grupos_laborales_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.grupos_laborales_id_seq OWNED BY public.grupos_laborales.id;


--
-- TOC entry 225 (class 1259 OID 17020)
-- Name: planillas; Type: TABLE; Schema: public; Owner: postgres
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


ALTER TABLE public.planillas OWNER TO postgres;

--
-- TOC entry 224 (class 1259 OID 17019)
-- Name: planillas_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.planillas_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.planillas_id_seq OWNER TO postgres;

--
-- TOC entry 5023 (class 0 OID 0)
-- Dependencies: 224
-- Name: planillas_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.planillas_id_seq OWNED BY public.planillas.id;


--
-- TOC entry 223 (class 1259 OID 16993)
-- Name: trabajadores; Type: TABLE; Schema: public; Owner: postgres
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


ALTER TABLE public.trabajadores OWNER TO postgres;

--
-- TOC entry 220 (class 1259 OID 16954)
-- Name: usuarios_sistema; Type: TABLE; Schema: public; Owner: postgres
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
    CONSTRAINT usuarios_sistema_rol_check CHECK (((rol)::text = ANY ((ARRAY['ADMIN'::character varying, 'OPERADOR'::character varying, 'VENTANILLA'::character varying, 'AUDITOR'::character varying])::text[])))
);


ALTER TABLE public.usuarios_sistema OWNER TO postgres;

--
-- TOC entry 219 (class 1259 OID 16953)
-- Name: usuarios_sistema_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.usuarios_sistema_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.usuarios_sistema_id_seq OWNER TO postgres;

--
-- TOC entry 5024 (class 0 OID 0)
-- Dependencies: 219
-- Name: usuarios_sistema_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.usuarios_sistema_id_seq OWNED BY public.usuarios_sistema.id;


--
-- TOC entry 4806 (class 2604 OID 17125)
-- Name: auditoria_entregas id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.auditoria_entregas ALTER COLUMN id SET DEFAULT nextval('public.auditoria_entregas_id_seq'::regclass);


--
-- TOC entry 4797 (class 2604 OID 17069)
-- Name: boletas id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.boletas ALTER COLUMN id SET DEFAULT nextval('public.boletas_id_seq'::regclass);


--
-- TOC entry 4784 (class 2604 OID 16982)
-- Name: grupos_laborales id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.grupos_laborales ALTER COLUMN id SET DEFAULT nextval('public.grupos_laborales_id_seq'::regclass);


--
-- TOC entry 4789 (class 2604 OID 17023)
-- Name: planillas id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.planillas ALTER COLUMN id SET DEFAULT nextval('public.planillas_id_seq'::regclass);


--
-- TOC entry 4780 (class 2604 OID 16957)
-- Name: usuarios_sistema id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.usuarios_sistema ALTER COLUMN id SET DEFAULT nextval('public.usuarios_sistema_id_seq'::regclass);


--
-- TOC entry 5014 (class 0 OID 17122)
-- Dependencies: 229
-- Data for Name: auditoria_entregas; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.auditoria_entregas (id, boleta_id, accion, detalle, usuario_id, ip_origen, registrado_en) FROM stdin;
\.


--
-- TOC entry 5012 (class 0 OID 17066)
-- Dependencies: 227
-- Data for Name: boletas; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.boletas (id, planilla_id, trabajador_codigo, grupo_id, afp_nombre, carnet_afp, codigo_essalud, banco, cuenta_bancaria, dias_trabajados, total_ingresos, total_descuentos, total_aportes, neto_pagar, detalle_json, nombre_archivo_pdf, ruta_pdf_generado, ruta_pdf_firmado, hash_sha256_firmado, drive_file_id, firmado_digitalmente, firmado_en, canal_asignado, estado_entrega, correo_destino, mensaje_error, enviado_en, entregado_presencial_en, entregado_por, creado_en, costo_codigo, partida, horas_extras, horas_tardanza, horas_permisos, hash_sha256_generado) FROM stdin;
\.


--
-- TOC entry 5007 (class 0 OID 16979)
-- Dependencies: 222
-- Data for Name: grupos_laborales; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.grupos_laborales (id, codigo, nombre, orden, activo) FROM stdin;
\.


--
-- TOC entry 5010 (class 0 OID 17020)
-- Dependencies: 225
-- Data for Name: planillas; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.planillas (id, grupo_id, anio, mes, fecha_desde, fecha_hasta, fecha_aprobacion, detalle, fuente_financiamiento, archivo_xls_nombre, ruta_xls_guardado, total_trabajadores, total_ingresos, total_descuentos, total_aportes, total_neto, estado, cargado_por, cargado_en, fecha_pago, codigo_planilla_regimen) FROM stdin;
\.


--
-- TOC entry 5008 (class 0 OID 16993)
-- Dependencies: 223
-- Data for Name: trabajadores; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.trabajadores (codigo, dni, nombres, grupo_id, cargo, area, nivel, regimen, fecha_ingreso, fecha_cese, correo, telefono, autorizo_envio_digital, nro_solicitud_digital, fecha_solicitud_digital, activo, actualizado_en, grupo_ocupacional) FROM stdin;
\.


--
-- TOC entry 5005 (class 0 OID 16954)
-- Dependencies: 220
-- Data for Name: usuarios_sistema; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.usuarios_sistema (id, dni, nombres, correo, password_hash, rol, activo, creado_en) FROM stdin;
\.


--
-- TOC entry 5025 (class 0 OID 0)
-- Dependencies: 228
-- Name: auditoria_entregas_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.auditoria_entregas_id_seq', 1, false);


--
-- TOC entry 5026 (class 0 OID 0)
-- Dependencies: 226
-- Name: boletas_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.boletas_id_seq', 1, false);


--
-- TOC entry 5027 (class 0 OID 0)
-- Dependencies: 221
-- Name: grupos_laborales_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.grupos_laborales_id_seq', 1, false);


--
-- TOC entry 5028 (class 0 OID 0)
-- Dependencies: 224
-- Name: planillas_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.planillas_id_seq', 1, false);


--
-- TOC entry 5029 (class 0 OID 0)
-- Dependencies: 219
-- Name: usuarios_sistema_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.usuarios_sistema_id_seq', 1, false);


--
-- TOC entry 4844 (class 2606 OID 17134)
-- Name: auditoria_entregas auditoria_entregas_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.auditoria_entregas
    ADD CONSTRAINT auditoria_entregas_pkey PRIMARY KEY (id);


--
-- TOC entry 4837 (class 2606 OID 17095)
-- Name: boletas boletas_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.boletas
    ADD CONSTRAINT boletas_pkey PRIMARY KEY (id);


--
-- TOC entry 4839 (class 2606 OID 17097)
-- Name: boletas boletas_planilla_id_trabajador_codigo_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.boletas
    ADD CONSTRAINT boletas_planilla_id_trabajador_codigo_key UNIQUE (planilla_id, trabajador_codigo);


--
-- TOC entry 4821 (class 2606 OID 16992)
-- Name: grupos_laborales grupos_laborales_codigo_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.grupos_laborales
    ADD CONSTRAINT grupos_laborales_codigo_key UNIQUE (codigo);


--
-- TOC entry 4823 (class 2606 OID 16990)
-- Name: grupos_laborales grupos_laborales_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.grupos_laborales
    ADD CONSTRAINT grupos_laborales_pkey PRIMARY KEY (id);


--
-- TOC entry 4833 (class 2606 OID 17053)
-- Name: planillas planillas_grupo_id_anio_mes_detalle_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.planillas
    ADD CONSTRAINT planillas_grupo_id_anio_mes_detalle_key UNIQUE (grupo_id, anio, mes, detalle);


--
-- TOC entry 4835 (class 2606 OID 17051)
-- Name: planillas planillas_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.planillas
    ADD CONSTRAINT planillas_pkey PRIMARY KEY (id);


--
-- TOC entry 4828 (class 2606 OID 17010)
-- Name: trabajadores trabajadores_dni_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.trabajadores
    ADD CONSTRAINT trabajadores_dni_key UNIQUE (dni);


--
-- TOC entry 4830 (class 2606 OID 17008)
-- Name: trabajadores trabajadores_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.trabajadores
    ADD CONSTRAINT trabajadores_pkey PRIMARY KEY (codigo);


--
-- TOC entry 4815 (class 2606 OID 16977)
-- Name: usuarios_sistema usuarios_sistema_correo_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.usuarios_sistema
    ADD CONSTRAINT usuarios_sistema_correo_key UNIQUE (correo);


--
-- TOC entry 4817 (class 2606 OID 16975)
-- Name: usuarios_sistema usuarios_sistema_dni_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.usuarios_sistema
    ADD CONSTRAINT usuarios_sistema_dni_key UNIQUE (dni);


--
-- TOC entry 4819 (class 2606 OID 16973)
-- Name: usuarios_sistema usuarios_sistema_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.usuarios_sistema
    ADD CONSTRAINT usuarios_sistema_pkey PRIMARY KEY (id);


--
-- TOC entry 4845 (class 1259 OID 17145)
-- Name: idx_auditoria_boleta; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_auditoria_boleta ON public.auditoria_entregas USING btree (boleta_id);


--
-- TOC entry 4840 (class 1259 OID 17119)
-- Name: idx_boletas_estado; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_boletas_estado ON public.boletas USING btree (estado_entrega);


--
-- TOC entry 4841 (class 1259 OID 17120)
-- Name: idx_boletas_grupo; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_boletas_grupo ON public.boletas USING btree (grupo_id);


--
-- TOC entry 4842 (class 1259 OID 17118)
-- Name: idx_boletas_trabajador; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_boletas_trabajador ON public.boletas USING btree (trabajador_codigo);


--
-- TOC entry 4831 (class 1259 OID 17064)
-- Name: idx_planillas_periodo; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_planillas_periodo ON public.planillas USING btree (anio, mes);


--
-- TOC entry 4824 (class 1259 OID 17016)
-- Name: idx_trabajadores_dni; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_trabajadores_dni ON public.trabajadores USING btree (dni);


--
-- TOC entry 4825 (class 1259 OID 17017)
-- Name: idx_trabajadores_grupo; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_trabajadores_grupo ON public.trabajadores USING btree (grupo_id);


--
-- TOC entry 4826 (class 1259 OID 17018)
-- Name: idx_trabajadores_nombres; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_trabajadores_nombres ON public.trabajadores USING btree (nombres);


--
-- TOC entry 4855 (class 2620 OID 17151)
-- Name: auditoria_entregas trg_auditoria_no_delete; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_auditoria_no_delete BEFORE DELETE ON public.auditoria_entregas FOR EACH ROW EXECUTE FUNCTION public.bloquear_modificacion_auditoria();


--
-- TOC entry 4856 (class 2620 OID 17150)
-- Name: auditoria_entregas trg_auditoria_no_update; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_auditoria_no_update BEFORE UPDATE ON public.auditoria_entregas FOR EACH ROW EXECUTE FUNCTION public.bloquear_modificacion_auditoria();


--
-- TOC entry 4853 (class 2606 OID 17135)
-- Name: auditoria_entregas auditoria_entregas_boleta_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.auditoria_entregas
    ADD CONSTRAINT auditoria_entregas_boleta_id_fkey FOREIGN KEY (boleta_id) REFERENCES public.boletas(id) ON DELETE CASCADE;


--
-- TOC entry 4854 (class 2606 OID 17140)
-- Name: auditoria_entregas auditoria_entregas_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.auditoria_entregas
    ADD CONSTRAINT auditoria_entregas_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios_sistema(id);


--
-- TOC entry 4849 (class 2606 OID 17113)
-- Name: boletas boletas_entregado_por_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.boletas
    ADD CONSTRAINT boletas_entregado_por_fkey FOREIGN KEY (entregado_por) REFERENCES public.usuarios_sistema(id);


--
-- TOC entry 4850 (class 2606 OID 17108)
-- Name: boletas boletas_grupo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.boletas
    ADD CONSTRAINT boletas_grupo_id_fkey FOREIGN KEY (grupo_id) REFERENCES public.grupos_laborales(id);


--
-- TOC entry 4851 (class 2606 OID 17098)
-- Name: boletas boletas_planilla_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.boletas
    ADD CONSTRAINT boletas_planilla_id_fkey FOREIGN KEY (planilla_id) REFERENCES public.planillas(id) ON DELETE CASCADE;


--
-- TOC entry 4852 (class 2606 OID 17103)
-- Name: boletas boletas_trabajador_codigo_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.boletas
    ADD CONSTRAINT boletas_trabajador_codigo_fkey FOREIGN KEY (trabajador_codigo) REFERENCES public.trabajadores(codigo);


--
-- TOC entry 4847 (class 2606 OID 17059)
-- Name: planillas planillas_cargado_por_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.planillas
    ADD CONSTRAINT planillas_cargado_por_fkey FOREIGN KEY (cargado_por) REFERENCES public.usuarios_sistema(id);


--
-- TOC entry 4848 (class 2606 OID 17054)
-- Name: planillas planillas_grupo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.planillas
    ADD CONSTRAINT planillas_grupo_id_fkey FOREIGN KEY (grupo_id) REFERENCES public.grupos_laborales(id);


--
-- TOC entry 4846 (class 2606 OID 17011)
-- Name: trabajadores trabajadores_grupo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.trabajadores
    ADD CONSTRAINT trabajadores_grupo_id_fkey FOREIGN KEY (grupo_id) REFERENCES public.grupos_laborales(id);


-- Completed on 2026-12-01 08:30:34

--
-- PostgreSQL database dump complete
--

\unrestrict iNyAzVXNz39ixC85ChdQcQCoki5VsdvU9L91Pw82vfmRCKySaRDe8zwfXzzT63v

