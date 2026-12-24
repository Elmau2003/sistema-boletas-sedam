--
-- PostgreSQL database dump
--

\restrict vau0WtD0ZeLVL5MkB0BoLzGavI8vc4gUkIar0lgbyWpSI7SbrgW1TUwbcDhxnqX

-- Dumped from database version 18.6
-- Dumped by pg_dump version 18.6

-- Started on 2026-12-24 12:28:18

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
    CONSTRAINT boletas_estado_entrega_check CHECK (((estado_entrega)::text = ANY ((ARRAY['PENDIENTE_FIRMA'::character varying, 'LISTO_ENVIO'::character varying, 'ENVIADO_CORREO'::character varying, 'ERROR_CORREO'::character varying, 'PENDIENTE_VENTANILLA'::character varying, 'ENTREGADO_VENTANILLA'::character varying, 'REENVIADO_CORREO'::character varying, 'ENTREGADO_COPIA'::character varying])::text[])))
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
    CONSTRAINT usuarios_sistema_rol_check CHECK (((rol)::text = ANY ((ARRAY['ADMIN'::character varying, 'SUPERVISOR'::character varying, 'OPERADOR'::character varying, 'VENTANILLA'::character varying, 'AUDITOR'::character varying])::text[])))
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
1	FUNCIONARIOS	Funcionarios	1	t
2	EMP_ESTABLE	Empleados Estables	2	t
3	EMP_EVENTUAL	Empleados Eventuales	3	t
4	OBR_ESTABLE	Obreros Estables	4	t
5	OBR_EVENTUAL	Obreros Eventuales	5	t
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
A005	19845729	ALMORA LEON MARIO JUAN	4	\N	\N	0008	Obreros Estables	2011-06-13	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
A009	19800273	ANGO LOBATO RICHARD JUAN	4	\N	\N	0011	Obreros Estables	2002-11-25	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
A010	19827315	ANGO ROSARIO CARLOS LUCIO	2	\N	\N	0006	Empleados Estables	2009-05-04	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
A012	19919721	ASTUCURI BERNARDILLO AGUSTIN	4	\N	\N	0011	Obreros Estables	2009-11-06	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
A015	28709707	AYME GARCIA JORGE RAUL	4	\N	\N	0010	Obreros Estables	2012-10-04	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
A021	20040328	AYALA VERASTEGUI ABELARDO	4	\N	\N	0008	Obreros Estables	2012-10-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
A034	45217304	APONTE CRISPIN CRISTHIAN	4	\N	\N	0011	Obreros Estables	2023-07-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
A040	20102475	AVELLANEDA PAITAN WILDER	4	\N	\N	0008	Obreros Estables	2023-07-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
A041	20407889	AMES QUINTANA RONAL JORGE	4	\N	\N	0018	Obreros Estables	2023-07-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
B001	19908731	BALVIN HUAMAN LEONARDO	2	\N	\N	0008	Empleados Estables	2007-01-02	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
B002	20026300	BAQUERIZO VILLANUEVA JULIE CAROLE	2	\N	\N	0008	Empleados Estables	2007-01-02	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
B003	19831803	BARRETO CANTURINI FELIPE AUGUSTO	2	\N	\N	0006	Empleados Estables	1984-11-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
B006	19911306	BENDEZU MENDOZA ALBERTO	4	\N	\N	0011	Obreros Estables	1987-07-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
B009	19837858	BORJA CHIHUAN DONATO LUIS	4	\N	\N	0014	Obreros Estables	2011-01-29	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
B013	43296864	BORJA CHIHUAN JAVIER	4	\N	\N	0014	Obreros Estables	2013-04-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
B014	19858057	BRICEÑO RAMOS WALTER LAVALLE	2	\N	\N	0020	Empleados Estables	2016-05-16	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
B015	20097351	BARRIONUEVO CAHUANA SONIA	2	\N	\N	0006	Empleados Estables	2014-04-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
B021	20026834	BERROCAL HUAMAN ABDON	4	\N	\N	0008	Obreros Estables	2016-02-02	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
B029	46777415	BONIFACIO QUISPE JUNIOR EDUARDO	4	\N	\N	0008	Obreros Estables	2023-07-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
B033	20059596	BALTAZAR CORDOVA RODER TULIO	1	\N	\N	0002	Funcionarios	2024-10-09	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
B034	43908792	BARRIENTOS SANCHEZ MAYBE	3	\N	\N	0020	Empleados Eventuales	2026-01-07	\N	\N	90420221	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
C001	19918527	CABREJOS PEÑA MARIA DEL ROSARIO	2	\N	\N	0008	Empleados Estables	1996-10-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
C002	19930248	CABRERA GARCIA FILEMON	4	\N	\N	0012	Obreros Estables	2011-12-05	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
C004	40105920	CAIRAMPOMA PALOMINO ELIZABETH LUZ	2	\N	\N	0005	Empleados Estables	2011-09-06	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
C006	19819512	CAPCHA ROMERO MOISES	4	\N	\N	0014	Obreros Estables	2006-10-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
C007	23211918	CASTRO SAENZ BLANCA ROSA	2	\N	\N	0008	Empleados Estables	2007-01-02	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
C008	41448348	CASTILLON DE LA CRUZ JACKELINE	2	\N	\N	0008	Empleados Estables	2011-05-09	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
C009	20017340	CANTO RIVERA SANDRA JACQUELINE	2	\N	\N	0008	Empleados Estables	2012-08-20	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
C011	10610791	CANO POMAYAY YSRAEL MOISES	4	\N	\N	0009	Obreros Estables	2011-12-12	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
C012	20020587	CLEMENTE BERNARDILLO JORGE	4	\N	\N	0014	Obreros Estables	2013-01-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
C013	20016577	CASTRO VILLAR JUAN DE DIOS	4	\N	\N	0008	Obreros Estables	2011-10-07	\N	\N	95495694	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
C015	19820299	CCARHUAYPIÑA ATAU MAURO	4	\N	\N	0011	Obreros Estables	1988-01-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
C016	20051021	CASAFRANCA ANAYA MARIA ANGELINA	2	\N	\N	0007	Empleados Estables	1995-01-02	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	004
C019	19839113	CCARHUAYPIÑA ATAU CIRILO	4	\N	\N	0011	Obreros Estables	2006-10-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
C021	20070146	CERRON TOVAR MARICELA	2	\N	\N	0006	Empleados Estables	2000-01-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
C022	19817271	CHAMBERGO ROMAN KIDCOHOL	2	\N	\N	0008	Empleados Estables	2014-10-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
C023	20068814	CHAMORRO LOPEZ HERNAN	4	\N	\N	0008	Obreros Estables	2012-11-12	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
C031	42346859	CONDORI HUAMAN JUAN CARLOS	4	\N	\N	0023	Obreros Estables	2014-01-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
C032	46112468	CORDERO FLORES PAOLA JENNY	2	\N	\N	0012	Empleados Estables	2012-10-04	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
C036	19891446	COQUEL BONIFACIO NOLASCO PEDRO	4	\N	\N	0008	Obreros Estables	2011-11-09	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
C037	19824655	CRISOSTOMO MATOS MARCELINO	4	\N	\N	0012	Obreros Estables	2007-01-02	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
C038	20017022	CRUZADO RAYGAL ELIZABETH NELLY	2	\N	\N	0006	Empleados Estables	2010-10-16	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
C042	40012582	CORDOVA GIRON DEYVI JAVIER	2	\N	\N	0020	Empleados Estables	2005-01-03	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
C049	20725113	CHAVEZ TOLENTINO SHEYLA YASHNI	2	\N	\N	0008	Empleados Estables	2007-01-02	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
C072	19996009	CARBAJAL PEREZ ROLANDO	1	\N	\N	0002	Funcionarios	2024-09-30	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	004
C076	19936824	CALDERON TURIN MAXIMO EULOGIO	4	\N	\N	0008	Obreros Estables	2018-09-05	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
C085	45742582	CASTRO LIZANA CARLOS EDUARDO	4	\N	\N	0008	Obreros Estables	2023-07-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
C089	80633548	CARO DAMIAN ABEL LUIS	4	\N	\N	0011	Obreros Estables	2023-07-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
C090	76943867	CAPCHA FLORES CARLOS	4	\N	\N	0011	Obreros Estables	2023-07-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
C092	42149419	COMUN BARRA FREDY	4	\N	\N	0024	Obreros Estables	2026-08-20	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
C094	70344102	CHANCHA VILCARANO KATTY BETZABE	2	\N	\N	0007	Empleados Estables	2026-10-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
C098	41960820	CASTILLO ARANGO PERCY	4	\N	\N	0011	Obreros Estables	2023-07-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
C116	47149329	CARHUAMACA BORDA GABRIELA STEFANIE	3	\N	\N	0020	Empleados Eventuales	2026-01-13	\N	\N	97581327	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
C117	75512327	CUICAPUZA PEREZ JHENIFER	3	\N	\N	0020	Empleados Eventuales	2026-01-07	\N	\N	93174826	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
C119	43426403	CHAUPIN SIHUAY LIZBETH ANALI	2	\N	\N	0007	Empleados Estables	2026-07-13	\N	\N	99989050	f	\N	\N	t	2026-11-27 08:25:32.313925-05	004
C122	73002451	CARDENAS DEL PINO STEPHANIE SCARLET	3	\N	\N	0023	Empleados Eventuales	2026-03-25	\N	\N	91719462	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
C126	70399176	CHUQUILLANQUI PAUCAR JHONATAN RAUL	3	\N	\N	0020	Empleados Eventuales	2026-01-13	\N	\N	91211819	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
C127	72266771	CERVANTES PARDAVE YOLITA IGNACIA	3	\N	\N	0020	Empleados Eventuales	2026-01-13	\N	\N	91277621	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
A052	42080792	ALARCON GUERRA DAVID EDUARDO	1	\N	\N	0020	Funcionarios	2026-09-03	\N	\N	99864722	f	\N	\N	t	2026-12-17 09:51:52.841346-05	006
C128	46646855	CAMARENA VELIZ LIZBETH	2	\N	\N	0020	Empleados Estables	2026-01-19	\N	\N	99664491	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
C130	70038633	CAMPEAN CALDERON IRIS MILAGROS	3	\N	\N	0020	Empleados Eventuales	2026-03-25	\N	\N	96540103	f	\N	\N	t	2026-11-27 08:25:32.313925-05	004
C131	71801424	CRISOSTOMO MENCIA VLADIMIR MIRO	3	\N	\N	0023	Empleados Eventuales	2026-03-25	\N	\N	93925825	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
D001	40010277	DIAZ FLORES YOEL CELESTINO	4	\N	\N	0011	Obreros Estables	2007-01-02	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
D003	19827475	DIONISIO CALDERON SAMUEL MAX	2	\N	\N	0007	Empleados Estables	2002-11-25	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
D004	19868228	DOLORIER CASTILLO JOHN RICHARD	4	\N	\N	0009	Obreros Estables	2011-04-18	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
D014	71307295	DE LA CRUZ MAQUERHUA DERLY ERICK	2	\N	\N	0008	Empleados Estables	2024-10-24	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
E001	20094822	ESTRADA LINARES JORGE MANUEL	4	\N	\N	0008	Obreros Estables	2012-10-04	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
E002	19995587	ESPINOZA BRICEÑO VICTOR NERI	4	\N	\N	0009	Obreros Estables	2012-10-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
E003	19802477	ESPINAL CARO GLADYS MARGOT	2	\N	\N	0006	Empleados Estables	1990-06-08	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
E004	19810112	ESPINOZA ALHUA GILBERTO FELIPE	4	\N	\N	0014	Obreros Estables	1987-07-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
E005	20073389	ESPIRITU ORIHUELA PABLO ANTONIO	2	\N	\N	0009	Empleados Estables	2011-11-09	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
E007	20043801	ENRIQUEZ FLORES CATI JULIETA	2	\N	\N	0005	Empleados Estables	2016-05-23	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
E013	20084463	ESPINOZA ESPIRITU ROGELIO ANIBAL	2	\N	\N	0008	Empleados Estables	2021-06-04	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	003
E022	42639635	ESTEBAN LEON HOHBERG STANLEY	5	\N	\N	0023	Obreros Eventuales	2026-02-23	\N	\N	95152235	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
F004	20066382	FLORES MATOS MARCO ANTONIO	4	\N	\N	0012	Obreros Estables	2002-11-25	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
F005	20026042	FLORES RAMOS ROXANA AMELIA	2	\N	\N	0007	Empleados Estables	2002-11-25	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	002
F007	20041921	FLORES SOTO MARY LUZ	2	\N	\N	0015	Empleados Estables	2013-07-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
F016	44784233	FELIPE DE LA CRUZ AYDEE REYNA	4	\N	\N	0011	Obreros Estables	2023-07-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
G001	19883711	GABRIEL ROSAS JOSEFINA	2	\N	\N	0007	Empleados Estables	2025-08-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
G002	20118149	GALLARDO ABANTO FIDEL	4	\N	\N	0008	Obreros Estables	2007-01-02	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
G005	20047653	GASPAR CAMARGO EDWIN JESUS	2	\N	\N	0005	Empleados Estables	2010-09-20	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
G006	20061758	GASPAR TOVAR GROVER ROMAN	2	\N	\N	0008	Empleados Estables	2012-06-22	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
G009	19826124	GONZALES CONGACHA RAUL	4	\N	\N	0011	Obreros Estables	2012-04-12	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
G014	19933907	GUTIERREZ CHINCHAY GUILLERMO	4	\N	\N	0012	Obreros Estables	2009-04-13	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
G029	40798695	GARCIA MOSCOSO SALOMON	4	\N	\N	0011	Obreros Estables	2023-07-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
G035	72224079	GONZALES JAUREGUI ESTEFANI MAYUMY	3	\N	\N	0020	Empleados Eventuales	2026-05-11	\N	\N	95407512	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
G036	73065405	GARCIA ARROYO CAROLAY ROSARELLA	3	\N	\N	0020	Empleados Eventuales	2026-06-11	\N	\N	96413253	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
H002	19805214	HILARIO MEZA LUCY ADELA	2	\N	\N	0009	Empleados Estables	1995-07-12	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	004
H004	20112077	HUAMAN BARJA ANTIDIO TITO	4	\N	\N	0011	Obreros Estables	2007-01-02	\N	\N	98880900	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
H005	19988274	HUAMAN LAUREANO LIZARDO	4	\N	\N	0011	Obreros Estables	2015-01-01	\N	\N	96494725	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
H008	19819353	HUAMAN QUISPE JOSE	4	\N	\N	0012	Obreros Estables	2007-01-02	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
H009	10599746	HUANUCO MEJICO FREDDY JOHEL	4	\N	\N	0011	Obreros Estables	2014-07-15	\N	\N	99920227	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
H011	19826010	HUAMANI FERNANDEZ JESUS MANUEL	4	\N	\N	0011	Obreros Estables	2011-04-27	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
H023	19967893	HURTADO BARRETO PEDRO JESUS	4	\N	\N	0008	Obreros Estables	2018-09-05	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
I001	40669080	ICHAVAUTIS NUÑEZ WILDER	1	\N	\N	0002	Funcionarios	2026-08-11	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
I002	20020321	INGA SOLIER BALDOMIRO AGAPITO	2	\N	\N	0010	Empleados Estables	1987-07-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
I003	19824858	INOCENTE CLAROS ROLI ORLANDO	4	\N	\N	0012	Obreros Estables	2012-07-11	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
J003	19819753	JOAQUIN PAUCAR EZEQUIEL CLEMENTINO	4	\N	\N	0014	Obreros Estables	2006-10-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
J005	23261962	JURADO ÑAÑA CESAR	2	\N	\N	0008	Empleados Estables	2013-06-03	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
J011	44200245	JOAQUIN PORRAS FREDY SAMUEL	4	\N	\N	0011	Obreros Estables	2021-03-15	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
J012	04644377	JUAREZ ALFARO CARLOS ALBERTO	1	\N	\N	0001	Funcionarios	2024-10-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	002
J014	47784849	JAVIER SANABRIA SANDRA ZAMANTHA	3	\N	\N	0020	Empleados Eventuales	2026-03-25	\N	\N	94640035	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
L001	20036413	LAIME CORDOVA ELDER WILLIAM	4	\N	\N	0008	Obreros Estables	2011-10-11	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
L005	23678001	LAVANDO SANCHEZ MANUEL MAURO	4	\N	\N	0012	Obreros Estables	2014-04-01	\N	\N	96083146	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
L006	19816644	LAZO ALVARADO NORMA ISABEL	2	\N	\N	0008	Empleados Estables	2014-01-13	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	004
L008	19838045	LAZO CORILLOCLLA EDWIN WILFREDO	4	\N	\N	0012	Obreros Estables	2015-08-03	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
L010	19861492	LEIVA OSPINA MIGUEL ANGEL	2	\N	\N	0008	Empleados Estables	2002-11-25	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
L013	19822949	LINARES RAMOS MARIA CARMEN	2	\N	\N	0010	Empleados Estables	1982-12-10	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
L016	19809534	LLANTOY ROJAS PABLO	2	\N	\N	0008	Empleados Estables	1982-12-10	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
L017	40597973	LLANTAY AYLAS ELMO LITMAN	4	\N	\N	0008	Obreros Estables	2007-01-02	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
L018	19811277	LOPEZ LIZANO OSCAR EUSTAQUIO	2	\N	\N	0005	Empleados Estables	1989-01-17	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
L020	20643498	LOPEZ SALAZAR JOSE SALVADOR	4	\N	\N	0011	Obreros Estables	2012-05-02	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
L021	19861449	LOPEZ SANCHEZ VICTOR RAUL	2	\N	\N	0010	Empleados Estables	1982-12-10	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
L031	43679823	LOPEZ LOZANO JULIA LINET	2	\N	\N	0010	Empleados Estables	2017-06-09	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
L036	44631757	LEON HUAROCC MOISES	4	\N	\N	0011	Obreros Estables	2024-04-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
L040	44116560	LIMAYMANTA VELASQUEZ ROCIO DEL PILAR	1	\N	\N	0002	Funcionarios	2026-08-12	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
L041	40725611	LEY CUEN RODAS JORGE DAVID	1	\N	\N	0003	Funcionarios	2024-05-16	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
L043	42605324	LOPEZ SUASNABAR SHEILA ANDREA	1	\N	\N	0003	Funcionarios	2025-02-11	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
L044	71106685	LAYME CASTILLO CRISTOFER PABLO	3	\N	\N	0023	Empleados Eventuales	2026-02-03	\N	\N	93028344	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
M003	43123814	MAGUIÑA VEGA JHON JAVIER	4	\N	\N	0011	Obreros Estables	2011-02-24	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
M004	19805023	MACHE GASPAR MAURO JULIO	4	\N	\N	0011	Obreros Estables	1986-04-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
M011	45948401	MAYTA LLAMUCO ROCIO PILAR	4	\N	\N	0008	Obreros Estables	2013-10-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
M014	20056243	MEJIA VILLAIZAN JOSE MARCELINO	2	\N	\N	0008	Empleados Estables	2002-12-02	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
M017	20077006	MELGAR OLARTE HEBERT IVAN	2	\N	\N	0007	Empleados Estables	2002-01-07	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
M020	19800534	MONTAÑEZ CRISPIN BASILIO	2	\N	\N	0008	Empleados Estables	1986-04-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
M021	19857080	MORAN QUISPE JUAN ALBERTO	2	\N	\N	0005	Empleados Estables	1983-11-29	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
M022	19822778	MORAN QUISPE PIO	4	\N	\N	0023	Obreros Estables	1986-04-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
M024	19854897	MUCHA BUENO BLANCA AYDEE	2	\N	\N	0008	Empleados Estables	1987-07-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
M025	80350121	MUNDACA CASTRO TONY	4	\N	\N	0008	Obreros Estables	2012-06-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
M026	19879940	MORENO BALVIN LOURDES YOLANDA	4	\N	\N	0009	Obreros Estables	2013-02-15	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
M027	43497890	MALLQUI CANCHUMANYA EVER ANGEL	2	\N	\N	0005	Empleados Estables	2013-02-06	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	002
M028	09946480	MIRANDA ARIZAPANA MISELINO	4	\N	\N	0011	Obreros Estables	2014-07-16	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
M030	20036935	MEDINA CHAVEZ ROSARIO DEL PILAR	2	\N	\N	0006	Empleados Estables	2007-09-12	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
M048	19941792	MOSCOSO FERNANDEZ EDILBERTO	4	\N	\N	0011	Obreros Estables	2023-07-01	\N	\N	94640653	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
M051	45268544	MANAY MARMANILLO ERICK	2	\N	\N	0007	Empleados Estables	2022-01-25	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
M060	45787971	MUÑOZ MALLMA ALEJANDRA ESTHER	3	\N	\N	0020	Empleados Eventuales	2026-02-23	\N	\N	93546119	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
M064	70063523	MIGUEL GAVINO IAN HAROLD	1	\N	\N	0003	Funcionarios	2025-11-03	\N	\N	91471282	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
N004	20018049	NUÑEZ ESTRADA DAVID RENE	2	\N	\N	0008	Empleados Estables	2014-04-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
O001	19896250	OLIVARES IBARRA DENISE MARLENE	2	\N	\N	0005	Empleados Estables	2007-01-02	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
O002	19859818	ORIHUELA SUAREZ MELGAR FREDE	2	\N	\N	0009	Empleados Estables	1995-01-02	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
O007	43951488	ORTIZ QUIJADA JANS WILDER	4	\N	\N	0011	Obreros Estables	2023-07-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
O009	46250674	OCHOA ALIAGA FERRARI MARCO AURELIO	1	\N	\N	0003	Funcionarios	2024-04-10	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
O012	73599991	ORIHUELA TORRES ZENAIDA	3	\N	\N	0020	Empleados Eventuales	2026-01-13	\N	\N	96201272	f	\N	\N	t	2026-11-27 08:25:32.313925-05	004
O014	71543074	ORELLANA SAUÑE CLEVER JOSUE	4	\N	\N	0014	Obreros Estables	2026-09-14	\N	\N	94055322	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
O015	61342589	ORTEGA MEDINA JOSHUA MOISES	3	\N	\N	0020	Empleados Eventuales	2026-01-07	\N	\N	95493018	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
O016	77416962	OSCATEGUI CASTILLON SHARON CONSUELO	3	\N	\N	0020	Empleados Eventuales	2026-01-07	\N	\N	93313716	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
P002	10343883	PALACIOS GARCIA PERCY NOE	4	\N	\N	0008	Obreros Estables	2002-11-25	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
P003	19818958	PALOMINO CUNYAS ALCIDES	4	\N	\N	0011	Obreros Estables	2012-08-01	\N	\N	92223659	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
P004	19873733	PAREDES ORDAYA FREDDY	4	\N	\N	0010	Obreros Estables	2007-01-02	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
P005	43739976	PATILLA MACHA PAUL ZENON	4	\N	\N	0011	Obreros Estables	2014-07-21	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
P010	16292111	PEREZ HILARIO ENRIQUE ALCIDES	4	\N	\N	0008	Obreros Estables	2007-01-02	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
P011	20064459	PEREZ HUANUCO JOLVY GIOVANNI	4	\N	\N	0008	Obreros Estables	1997-11-12	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
P016	23702786	PIMENTEL MONTERO JUVENCIO	4	\N	\N	0011	Obreros Estables	2012-06-21	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
P017	09837804	POMA POMALAZA FABIAN DIONISIO	4	\N	\N	0008	Obreros Estables	2013-01-08	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
P018	20080498	PALOMINO LUJAN LUIS	4	\N	\N	0008	Obreros Estables	2013-02-15	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
P019	45650411	PEÑA CAMPO GISELA LUCITA	4	\N	\N	0008	Obreros Estables	2013-02-25	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
P023	10352412	PONCE ECHEVARRIA KETTY MILAGROS	2	\N	\N	0005	Empleados Estables	2014-06-09	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	002
P037	20046894	PARAGUAY OSPINA FIDEL	4	\N	\N	0011	Obreros Estables	2023-07-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
P040	20072403	PONCE PEREZ DANIEL	4	\N	\N	0011	Obreros Estables	2023-07-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
P041	71380674	PAUCAR HUAMANLAZO MIGUEL ANGEL	2	\N	\N	0008	Empleados Estables	2021-04-05	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
P049	76688674	PARDO ESPINOZA STEFANY MATILDE	3	\N	\N	0020	Empleados Eventuales	2026-01-13	\N	\N	94817966	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
P051	74474197	POMA BENDEZU JOSE LUIS	4	\N	\N	0011	Obreros Estables	2026-08-24	\N	\N	92762371	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
Q001	41729777	QUILCA CORONACION LIZ MERY	2	\N	\N	0008	Empleados Estables	2011-07-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
Q003	20020043	QUINTO DONAYRE RICARDO CELESTINO	4	\N	\N	0010	Obreros Estables	1988-01-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
Q006	19911523	QUISPE ALEGRIA OCTAVIO	4	\N	\N	0014	Obreros Estables	1987-07-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
Q007	20052292	QUISPE LEYVA ABRAHAM JESUS	4	\N	\N	0008	Obreros Estables	2014-01-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
Q008	23217794	QUISPE DE LA CRUZ FELICIANO	4	\N	\N	0012	Obreros Estables	2012-07-11	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
Q009	20101339	QUISPE HUAMAN FIDEL FRANCISCO	4	\N	\N	0018	Obreros Estables	2011-01-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
Q011	20058335	QUISPE NUÑEZ VIDAL	4	\N	\N	0011	Obreros Estables	2014-01-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
Q012	19818052	QUISPE SAPALLANAY GROWER	4	\N	\N	0014	Obreros Estables	2006-10-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
Q015	40977023	QUIÑA QUISPE ELIZABETH	2	\N	\N	0005	Empleados Estables	2011-01-27	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
Q028	72449499	QUINTO PECHO JHOSELY BEATRIZ	3	\N	\N	0020	Empleados Eventuales	2026-08-19	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
R001	10070248	RAFAELE ALAYA ROBINSON MARCELINO	4	\N	\N	0008	Obreros Estables	2002-11-25	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
R006	20026207	RAMOS CUTIMANCO EDMUNDO MARCELO	4	\N	\N	0009	Obreros Estables	2011-01-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
R007	19996698	RAMOS RIVERA ROLANDO AGRIPINO	2	\N	\N	0009	Empleados Estables	1982-12-10	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
R008	20017852	REBAZA POMALAZA WALTER RAUL	4	\N	\N	0011	Obreros Estables	2012-09-17	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
R009	20725100	REYES LOPEZ ANGEL GUSTAVO	2	\N	\N	0005	Empleados Estables	2012-07-17	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	004
R011	19899557	REYNOSO PATILLA CLELIO	4	\N	\N	0008	Obreros Estables	2025-07-16	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
R012	19833078	RIVERA MORAN FELIX	4	\N	\N	0012	Obreros Estables	2011-12-16	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
R015	20041653	RIVERA SOTO CARLOS LUIS	4	\N	\N	0008	Obreros Estables	2011-06-13	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
R019	20050490	ROJAS SEDANO FREDY ALBERTO	4	\N	\N	0008	Obreros Estables	2011-05-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
R020	20066537	ROJAS CHIHUAN OSWALDO EDGAR	4	\N	\N	0009	Obreros Estables	2012-10-04	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
R021	40832075	ROJAS RAMOS ISABEL AIDA	2	\N	\N	0005	Empleados Estables	2012-10-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
R022	09578309	ROJAS SEDANO JAVIER FROILAN	4	\N	\N	0011	Obreros Estables	2009-12-29	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
R023	20013418	ROJAS VEGA EGGART	4	\N	\N	0009	Obreros Estables	2011-08-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
R024	20072475	ROJAS ÑAÑA HILDEBRANDO JULIAN	2	\N	\N	0006	Empleados Estables	2010-02-18	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
R028	20106244	ROMERO REYES EVETTI ANGELICA	2	\N	\N	0008	Empleados Estables	2002-11-25	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
R032	20076176	ROJAS ROJAS VALTER GIANCARLO	2	\N	\N	0006	Empleados Estables	2013-02-15	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
R035	42923564	RODRIGUEZ SIMEON VICTORIA VANESSA	2	\N	\N	0008	Empleados Estables	2013-04-15	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
R040	19879910	ROJAS ALVAREZ ELIAS MAXIMO	2	\N	\N	0010	Empleados Estables	2014-04-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
R059	44138232	RAMOS ESPINOZA VIDYS ULISES	4	\N	\N	0011	Obreros Estables	2023-07-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
R063	20085519	RAMOS CRISOSTOMO MERLY MARISTELA	4	\N	\N	0014	Obreros Estables	2021-05-10	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
R064	46622345	RAMOS JUSTO YRVIN KENYO	4	\N	\N	0011	Obreros Estables	2025-08-18	\N	\N	99164795	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
R065	46300953	RIVERA GILBONIO ROLANDO ALFREDO	4	\N	\N	0011	Obreros Estables	2023-07-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
R077	70305995	REYES ALFARO ADALID FLORA	2	\N	\N	0008	Empleados Estables	2023-01-09	\N	\N	97224474	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
R091	48735005	ROMERO CASTILLO ARNOL DANIEL	3	\N	\N	0020	Empleados Eventuales	2026-01-13	\N	\N	94265688	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
R092	40717751	ROJAS HIDALGO RENATO JOSUE	1	\N	\N	0002	Funcionarios	2025-10-22	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	004
S004	08296418	SALINAS ROJAS DAVID	4	\N	\N	0008	Obreros Estables	2012-04-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
S008	19879347	SANCHEZ ROMANI SONIA BERTHA	2	\N	\N	0008	Empleados Estables	2002-11-25	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	003
S009	19826079	SANTIAGO VENTURA ABEL HILARIO	4	\N	\N	0014	Obreros Estables	2010-10-21	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
S010	20058440	SANTOS CARPIO VICENTE FLORENCIO	4	\N	\N	0011	Obreros Estables	2011-01-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
S011	41180076	SANTOS PEREZ ROLANDO	2	\N	\N	0005	Empleados Estables	2015-05-25	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
S013	20070416	SEDANO RODRIGUEZ PEDRO ESTEBAN	4	\N	\N	0009	Obreros Estables	2011-01-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
S014	42725923	SEDANO GONZALES RAUL JESUS	4	\N	\N	0011	Obreros Estables	2010-08-17	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
S015	19891594	SERPA RUIZ MARIETA LUISA	2	\N	\N	0010	Empleados Estables	1989-01-17	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
S018	20000296	SIUCE CAMPOSANO SONIA MERY	2	\N	\N	0008	Empleados Estables	1996-12-09	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
S019	20048554	SLEE MACHADO LISSET MERCEDES	2	\N	\N	0009	Empleados Estables	2012-10-01	\N	\N	98569925	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
S021	41417514	SULLCA BRAVO EVER HUGO	4	\N	\N	0011	Obreros Estables	2014-01-13	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
S022	20027424	SULLUCHUCO CORONEL HUGO CLEMENTE	4	\N	\N	0009	Obreros Estables	2025-07-15	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
S025	41050180	SIUCE SIMEON JOHANA VICTORIA	2	\N	\N	0008	Empleados Estables	2013-02-15	\N	\N	92907144	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
S032	20072346	SALOME ROJAS EVER FREDY	4	\N	\N	0011	Obreros Estables	2015-02-09	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
S040	40875320	SOLIS SILVAS FREDDY ENRIQUE	4	\N	\N	0011	Obreros Estables	2020-12-28	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
S041	47077764	SOTO PEREZ ALEJANDRO WILSON	4	\N	\N	0011	Obreros Estables	2022-09-12	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
S054	73655665	SALINAS LINDO DEIVIS KEIRO	2	\N	\N	0008	Empleados Estables	2024-11-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
S056	47770781	SULLCA TORRE NERY LUZ	1	\N	\N	0003	Funcionarios	2026-01-02	\N	\N	93816816	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
S057	42389672	SULLCA PAUCAR ANGEL LUIS	5	\N	\N	0024	Obreros Eventuales	2026-02-23	\N	\N	93481201	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
T001	20108681	TAIPE REYNOSO RAQUEL	4	\N	\N	0008	Obreros Estables	2010-09-28	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
T003	40397118	TICLLACURI RIOS JOHNI VICENTE	4	\N	\N	0008	Obreros Estables	2012-11-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
T004	20000586	TEJADA FARFAN CARLOS ALFONSO	2	\N	\N	0005	Empleados Estables	2007-01-02	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
T005	20079314	TENICELA ARMAS GERMAN ROBERTO	4	\N	\N	0009	Obreros Estables	2007-01-02	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
T009	20082498	TOVAR QUISPE GASTON MANUEL	2	\N	\N	0006	Empleados Estables	2002-11-25	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
T010	20063136	TRISTAN HUAMAN PABLO	4	\N	\N	0011	Obreros Estables	2007-01-02	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
T013	19823283	TUNQUE YAURI PEDRO	4	\N	\N	0010	Obreros Estables	1986-04-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
T015	19813839	TOLENTINO VELIZ DELIA JUANA	2	\N	\N	0008	Empleados Estables	2013-11-01	\N	\N	96457338	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
T017	20054785	TUNQUE MORAN HAYDEE DORA	4	\N	\N	0011	Obreros Estables	2014-02-17	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
T026	42429295	TORRES GABRIEL EDINSON	4	\N	\N	0011	Obreros Estables	2023-07-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
T029	45262377	TORRES MENDOZA JUAN JORGE	4	\N	\N	0011	Obreros Estables	2026-09-09	\N	\N	91456622	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
T031	48057720	TORIBIO TONQUIS DIANE SUE	1	\N	\N	0003	Funcionarios	2025-11-19	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
T033	73973080	TUNQUI CRISTOBAL PAOL WILLIAM	5	\N	\N	0018	Obreros Eventuales	2026-10-19	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
V006	23677279	VELIZ RAMON CIPRIANO	4	\N	\N	0011	Obreros Estables	2013-12-02	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
V008	20102048	VILA CASTRO MARIA PILAR	2	\N	\N	0008	Empleados Estables	2002-11-25	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
V012	20012553	VILCHEZ HUAMAN MARCOS ALDO	2	\N	\N	0009	Empleados Estables	2010-04-15	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
V013	20050766	VILLAR ORIHUELA GIOVANNA EDITH	2	\N	\N	0008	Empleados Estables	2007-01-02	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
V014	20723324	VILLANES PEÑA GUSTAVO ADOLFO	2	\N	\N	0002	Empleados Estables	2005-01-02	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
V015	20096224	VIVANCO QUISPE ROLANDO	2	\N	\N	0005	Empleados Estables	2002-11-25	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	005
V016	20049691	VIVAS BELTRAN GERMAN JESUS	4	\N	\N	0009	Obreros Estables	2002-11-25	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
V020	19816124	VENTURA OCHOA HECTOR MARIO	4	\N	\N	0011	Obreros Estables	2013-05-08	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
V022	20094499	VALLEJOS ARANGO MILQUIADES	2	\N	\N	0005	Empleados Estables	2016-06-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
V029	04086008	VIVAR LORENZO JUAN JHON	4	\N	\N	0011	Obreros Estables	2020-01-02	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
V038	71543095	VILA ROMERO MAYUMI LINY	2	\N	\N	0005	Empleados Estables	2026-08-13	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
V044	72894053	VILLAR MATOS KARELYN NICOL	3	\N	\N	0001	Empleados Eventuales	2026-03-25	\N	\N	93125478	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
Y009	44017620	YALOPOMA PAITAN ARTURO	4	\N	\N	0011	Obreros Estables	2023-07-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
Y010	71555717	YALOPOMA PAYTAN ELEAZAR ANDRES	4	\N	\N	0011	Obreros Estables	2023-07-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
Z001	07627651	ZAMBRANO ZANABRIA ERNESTO JAVIER	2	\N	\N	0010	Empleados Estables	2002-11-25	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
Z002	19839362	ZAMBRANO VALDEZ GLADIS CANDELARIA	2	\N	\N	0008	Empleados Estables	2007-01-01	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
Z003	20047234	ZARATE TORIBIO FERNANDO MOISES	4	\N	\N	0011	Obreros Estables	2014-01-13	\N	\N	\N	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
Z006	45043080	ZEVALLOS ROJAS FIORELLA VICKY	3	\N	\N	0020	Empleados Eventuales	2026-02-03	\N	\N	93028344	f	\N	\N	t	2026-11-27 08:25:32.313925-05	006
G013	20740330	GONZALES PEREZ NOEL MAURO	2	\N	\N	0006	Empleados Estables	2014-01-06	\N	ngonzales@sedamhuancayo.com.pe	\N	f	\N	\N	t	2026-12-03 10:37:24.550057-05	006
Q002	20112257	QUINTEROS ESPINOZA ROSARIO JANETT	2	\N	\N	0007	Empleados Estables	2009-07-21	\N	\N	\N	f	\N	2026-12-03	t	2026-12-03 12:53:14.041545-05	005
G007	19826404	GASTELU TUMIALAN MIRTHA ZORAIDA	2	\N	\N	0008	Empleados Estables	1987-12-16	\N	\N	\N	f	\N	\N	t	2026-12-03 14:57:22.931417-05	005
A006	19931117	ALVARADO QUISPE JUAN FREDY	2	\N	\N	0008	Empleados Estables	2010-04-06	\N	\N	\N	f	\N	\N	t	2026-12-16 09:22:02.772329-05	005
\.


--
-- TOC entry 5005 (class 0 OID 16954)
-- Dependencies: 220
-- Data for Name: usuarios_sistema; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.usuarios_sistema (id, dni, nombres, correo, password_hash, rol, activo, creado_en) FROM stdin;
1	12345678	Administrador Sistema	admin@sedamhuancayo.com.pe	$2b$10$RHAMdBogLS4IkZ.abUnmZuLSBpNDaoFEYTyIqoIPt/FAPKErtLLjO	ADMIN	t	2026-12-02 09:10:12.912941-05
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

SELECT pg_catalog.setval('public.grupos_laborales_id_seq', 5, true);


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

SELECT pg_catalog.setval('public.usuarios_sistema_id_seq', 1, true);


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


-- Completed on 2026-12-24 12:28:19

--
-- PostgreSQL database dump complete
--

\unrestrict vau0WtD0ZeLVL5MkB0BoLzGavI8vc4gUkIar0lgbyWpSI7SbrgW1TUwbcDhxnqX

