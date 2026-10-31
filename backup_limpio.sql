--
-- PostgreSQL database dump
--

\restrict 8R6oRbMVVukJgH7XMzte8CIHy5m8O3HoQnF3G4w6HqFaPMQHUmQHr1FjDTjfyJU

-- Dumped from database version 18.6
-- Dumped by pg_dump version 18.6

-- Started on 2026-10-26 21:23:51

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
-- TOC entry 2 (class 3079 OID 16389)
-- Name: citext; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS citext WITH SCHEMA public;


--
-- TOC entry 5080 (class 0 OID 0)
-- Dependencies: 2
-- Name: EXTENSION citext; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION citext IS 'data type for case-insensitive character strings';


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 223 (class 1259 OID 16518)
-- Name: codigos_verificacion; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.codigos_verificacion (
    id integer NOT NULL,
    usuario_id integer NOT NULL,
    proposito text NOT NULL,
    codigo_hash text NOT NULL,
    intentos integer DEFAULT 0 NOT NULL,
    usado boolean DEFAULT false NOT NULL,
    expira_en timestamp with time zone NOT NULL,
    creado_en timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT codigos_verificacion_proposito_check CHECK ((proposito = ANY (ARRAY['verificar_correo'::text, 'reset_password'::text])))
);


ALTER TABLE public.codigos_verificacion OWNER TO postgres;

--
-- TOC entry 222 (class 1259 OID 16517)
-- Name: codigos_verificacion_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.codigos_verificacion_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.codigos_verificacion_id_seq OWNER TO postgres;

--
-- TOC entry 5081 (class 0 OID 0)
-- Dependencies: 222
-- Name: codigos_verificacion_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.codigos_verificacion_id_seq OWNED BY public.codigos_verificacion.id;


--
-- TOC entry 229 (class 1259 OID 24604)
-- Name: portafolio_activos; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.portafolio_activos (
    id integer NOT NULL,
    portafolio_id integer NOT NULL,
    simbolo character varying(15) NOT NULL,
    nombre text,
    bolsa character varying(30),
    moneda character varying(8),
    agregado_en timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.portafolio_activos OWNER TO postgres;

--
-- TOC entry 228 (class 1259 OID 24603)
-- Name: portafolio_activos_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.portafolio_activos_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.portafolio_activos_id_seq OWNER TO postgres;

--
-- TOC entry 5082 (class 0 OID 0)
-- Dependencies: 228
-- Name: portafolio_activos_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.portafolio_activos_id_seq OWNED BY public.portafolio_activos.id;


--
-- TOC entry 231 (class 1259 OID 32773)
-- Name: portafolio_lotes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.portafolio_lotes (
    id integer NOT NULL,
    portafolio_id integer NOT NULL,
    simbolo character varying(15) NOT NULL,
    lote smallint NOT NULL,
    fecha_compra date NOT NULL,
    monto numeric(18,2) NOT NULL,
    precio_unitario numeric(18,6) NOT NULL,
    cantidad numeric(24,8) NOT NULL,
    moneda character varying(8),
    creado_en timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.portafolio_lotes OWNER TO postgres;

--
-- TOC entry 230 (class 1259 OID 32772)
-- Name: portafolio_lotes_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.portafolio_lotes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.portafolio_lotes_id_seq OWNER TO postgres;

--
-- TOC entry 5083 (class 0 OID 0)
-- Dependencies: 230
-- Name: portafolio_lotes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.portafolio_lotes_id_seq OWNED BY public.portafolio_lotes.id;


--
-- TOC entry 227 (class 1259 OID 24581)
-- Name: portafolios; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.portafolios (
    id integer NOT NULL,
    usuario_id integer NOT NULL,
    motivo text NOT NULL,
    periodo character varying(10) NOT NULL,
    riesgo_por_accion smallint NOT NULL,
    creado_en timestamp with time zone DEFAULT now() NOT NULL,
    actualizado_en timestamp with time zone DEFAULT now() NOT NULL,
    modo character varying(4)
);


ALTER TABLE public.portafolios OWNER TO postgres;

--
-- TOC entry 226 (class 1259 OID 24580)
-- Name: portafolios_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.portafolios_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.portafolios_id_seq OWNER TO postgres;

--
-- TOC entry 5084 (class 0 OID 0)
-- Dependencies: 226
-- Name: portafolios_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.portafolios_id_seq OWNED BY public.portafolios.id;


--
-- TOC entry 225 (class 1259 OID 16545)
-- Name: registros_pendientes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.registros_pendientes (
    id integer NOT NULL,
    correo public.citext NOT NULL,
    usuario public.citext NOT NULL,
    password_hash text NOT NULL,
    codigo_hash text NOT NULL,
    intentos integer DEFAULT 0 NOT NULL,
    expira_en timestamp with time zone NOT NULL,
    creado_en timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.registros_pendientes OWNER TO postgres;

--
-- TOC entry 224 (class 1259 OID 16544)
-- Name: registros_pendientes_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.registros_pendientes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.registros_pendientes_id_seq OWNER TO postgres;

--
-- TOC entry 5085 (class 0 OID 0)
-- Dependencies: 224
-- Name: registros_pendientes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.registros_pendientes_id_seq OWNED BY public.registros_pendientes.id;


--
-- TOC entry 221 (class 1259 OID 16495)
-- Name: usuarios; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.usuarios (
    id integer NOT NULL,
    usuario public.citext NOT NULL,
    correo public.citext NOT NULL,
    password_hash text NOT NULL,
    verificado boolean DEFAULT false NOT NULL,
    intentos_fallidos integer DEFAULT 0 NOT NULL,
    bloqueado_hasta timestamp with time zone,
    creado_en timestamp with time zone DEFAULT now() NOT NULL,
    ultimo_login timestamp with time zone
);


ALTER TABLE public.usuarios OWNER TO postgres;

--
-- TOC entry 220 (class 1259 OID 16494)
-- Name: usuarios_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.usuarios_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.usuarios_id_seq OWNER TO postgres;

--
-- TOC entry 5086 (class 0 OID 0)
-- Dependencies: 220
-- Name: usuarios_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.usuarios_id_seq OWNED BY public.usuarios.id;


--
-- TOC entry 4874 (class 2604 OID 16521)
-- Name: codigos_verificacion id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.codigos_verificacion ALTER COLUMN id SET DEFAULT nextval('public.codigos_verificacion_id_seq'::regclass);


--
-- TOC entry 4884 (class 2604 OID 24607)
-- Name: portafolio_activos id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.portafolio_activos ALTER COLUMN id SET DEFAULT nextval('public.portafolio_activos_id_seq'::regclass);


--
-- TOC entry 4886 (class 2604 OID 32776)
-- Name: portafolio_lotes id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.portafolio_lotes ALTER COLUMN id SET DEFAULT nextval('public.portafolio_lotes_id_seq'::regclass);


--
-- TOC entry 4881 (class 2604 OID 24584)
-- Name: portafolios id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.portafolios ALTER COLUMN id SET DEFAULT nextval('public.portafolios_id_seq'::regclass);


--
-- TOC entry 4878 (class 2604 OID 16548)
-- Name: registros_pendientes id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.registros_pendientes ALTER COLUMN id SET DEFAULT nextval('public.registros_pendientes_id_seq'::regclass);


--
-- TOC entry 4870 (class 2604 OID 16498)
-- Name: usuarios id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.usuarios ALTER COLUMN id SET DEFAULT nextval('public.usuarios_id_seq'::regclass);


--
-- TOC entry 5066 (class 0 OID 16518)
-- Dependencies: 223
-- Data for Name: codigos_verificacion; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.codigos_verificacion (id, usuario_id, proposito, codigo_hash, intentos, usado, expira_en, creado_en) FROM stdin;
7	3	verificar_correo	ddd41d27c1dd32090bfb583b64de9a04ff99a0dd8b5e62d6c4efc5d6b4232930	0	t	2026-10-10 21:11:13.92432-04	2026-10-10 21:01:13.92432-04
8	3	verificar_correo	8046c169eb67241b979761793cc10c43972e7b7f518a9e66988dff5e291f5144	0	t	2026-10-10 21:21:47.830439-04	2026-10-10 21:11:47.830439-04
9	3	verificar_correo	afbaf3b2e1e807f11d6b5a8eb524ce5d28795d286abe931d340aaf7c576531c6	0	t	2026-10-10 21:22:56.519961-04	2026-10-10 21:12:56.519961-04
10	3	verificar_correo	3ebb09beb3d619610faadcf3bc1f483d64f530ccf8f6e1e8a5e945d039c5b2df	0	t	2026-10-10 21:37:12.547407-04	2026-10-10 21:27:12.547407-04
11	3	verificar_correo	2aa94e86a0804cd3629d9a2123bae4fe78014a108f8dbd19ff4809f8c0b3c33a	0	t	2026-10-10 21:39:52.676282-04	2026-10-10 21:29:52.676282-04
13	5	verificar_correo	84e2e0c2971b299cd6ada75ff750f646b9e03751782ddc79aa0c509535d71d91	0	t	2026-10-10 21:52:08.386525-04	2026-10-10 21:42:08.386525-04
\.


--
-- TOC entry 5072 (class 0 OID 24604)
-- Dependencies: 229
-- Data for Name: portafolio_activos; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.portafolio_activos (id, portafolio_id, simbolo, nombre, bolsa, moneda, agregado_en) FROM stdin;
1	4	MSFT	Microsoft Corporation	NASDAQ	USD	2026-10-17 21:24:36.317555-04
2	5	AAPL	Apple Inc.	NASDAQ	USD	2026-10-18 16:09:01.492145-04
3	6	AAPL	Apple Inc.	NASDAQ	USD	2026-10-18 16:16:12.974863-04
4	6	MSFT	Microsoft Corporation	NASDAQ	USD	2026-10-18 16:16:12.974863-04
5	7	AAPL	Apple Inc.	NASDAQ	USD	2026-10-18 17:03:31.336418-04
6	8	AAPL	Apple Inc.	NASDAQ	USD	2026-10-18 17:04:36.043287-04
7	9	MSFT	Microsoft Corporation	NASDAQ	USD	2026-10-18 17:10:07.813183-04
8	10	AAPL	Apple Inc.	NASDAQ	USD	2026-10-19 21:16:52.180909-04
9	11	AAPL	Apple Inc.	NASDAQ	USD	2026-10-19 21:17:32.159411-04
10	12	AAPL	Apple Inc.	NASDAQ	USD	2026-10-19 21:42:12.945133-04
11	12	MSFT	Microsoft Corporation	NASDAQ	USD	2026-10-19 21:42:12.945133-04
12	12	TSLA	Tesla, Inc.	NASDAQ	USD	2026-10-19 21:42:12.945133-04
13	13	AAPL	Apple Inc.	NASDAQ	USD	2026-10-19 22:09:08.429845-04
14	13	TSLA	Tesla, Inc.	NASDAQ	USD	2026-10-19 22:09:08.429845-04
15	13	RACE	Ferrari NV	MIL	EUR	2026-10-19 22:09:08.429845-04
16	14	AAPL	Apple Inc.	NASDAQ	USD	2026-10-20 21:39:53.724067-04
17	15	AMZN	Amazon.com, Inc.	NASDAQ	USD	2026-10-25 21:00:28.932815-04
18	15	AAPL	Apple Inc.	NASDAQ	USD	2026-10-25 21:00:28.932815-04
19	15	TSLA	Tesla, Inc.	NASDAQ	USD	2026-10-25 21:00:28.932815-04
20	15	NDAQ	Nasdaq, Inc.	NASDAQ	USD	2026-10-25 21:00:28.932815-04
21	15	MSFT	Microsoft Corporation	NASDAQ	USD	2026-10-25 21:00:28.932815-04
\.


--
-- TOC entry 5074 (class 0 OID 32773)
-- Dependencies: 231
-- Data for Name: portafolio_lotes; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.portafolio_lotes (id, portafolio_id, simbolo, lote, fecha_compra, monto, precio_unitario, cantidad, moneda, creado_en) FROM stdin;
2	5	AAPL	1	2026-10-18	10.00	343.460000	0.02911547	USD	2026-10-18 16:09:56.977027-04
3	6	AAPL	1	2026-10-18	10.00	343.460000	0.02911547	USD	2026-10-18 16:16:23.805515-04
4	6	MSFT	1	2026-10-18	12.00	529.050000	0.02268217	USD	2026-10-18 16:16:23.805515-04
5	7	AAPL	1	2026-10-18	88.00	343.460000	0.25621615	USD	2026-10-18 17:03:56.853763-04
6	9	MSFT	1	2026-10-18	10.00	529.050000	0.01890181	USD	2026-10-18 17:10:11.514272-04
7	10	AAPL	1	2026-10-19	10.00	343.459991	0.02911547	USD	2026-10-19 21:16:55.578518-04
8	11	AAPL	1	2026-10-19	1.00	343.459991	0.00291155	USD	2026-10-19 21:17:36.836385-04
9	12	AAPL	1	2026-10-19	7.00	342.940002	0.02041173	USD	2026-10-19 21:42:20.92161-04
10	12	MSFT	1	2026-10-19	10.00	533.520020	0.01874344	USD	2026-10-19 21:42:20.92161-04
11	12	TSLA	1	2026-10-19	12.00	368.059998	0.03260338	USD	2026-10-19 21:42:20.92161-04
12	13	AAPL	1	2026-10-19	9.00	342.940002	0.02624366	USD	2026-10-19 22:09:41.228637-04
13	13	TSLA	1	2026-10-19	12.00	368.059998	0.03260338	USD	2026-10-19 22:09:41.228637-04
14	13	RACE	1	2026-10-19	10.00	394.250000	0.02536462	USD	2026-10-19 22:09:41.228637-04
15	14	AAPL	1	2026-10-20	10.00	339.500000	0.02945508	USD	2026-10-20 21:39:56.822905-04
16	15	AMZN	1	2023-10-02	100.00	129.460007	0.77243932	USD	2026-10-25 21:02:28.989359-04
17	15	AAPL	1	2024-10-02	300.00	226.779999	1.32286798	USD	2026-10-25 21:02:28.989359-04
18	15	TSLA	1	2023-12-26	500.00	256.609985	1.94848225	USD	2026-10-25 21:02:28.989359-04
19	15	NDAQ	1	2025-01-13	1000.00	76.180000	13.12680494	USD	2026-10-25 21:02:28.989359-04
20	15	MSFT	1	2023-07-24	100.00	345.109985	0.28976270	USD	2026-10-25 21:02:28.989359-04
\.


--
-- TOC entry 5070 (class 0 OID 24581)
-- Dependencies: 227
-- Data for Name: portafolios; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.portafolios (id, usuario_id, motivo, periodo, riesgo_por_accion, creado_en, actualizado_en, modo) FROM stdin;
1	3	Creo el portafolio para proteger mis ahorros y tener mejor visión monetaria hacia el futuro	5-7	20	2026-10-17 12:08:23.013812-04	2026-10-17 12:08:23.013812-04	\N
2	3	Deseo crear mi portafolio para generar ingresos a futuro	5-7	20	2026-10-17 12:10:07.758028-04	2026-10-17 12:10:07.758028-04	\N
3	3	wasd wasdwasd	5-7	15	2026-10-17 21:23:09.600001-04	2026-10-17 21:23:17.922697-04	B1
4	3	Proteger ahorros de la inflación	5-7	20	2026-10-17 21:24:18.316912-04	2026-10-17 21:24:36.317555-04	B1
5	3	wadwasd	3-5	20	2026-10-18 16:08:50.465862-04	2026-10-18 16:09:56.977027-04	B1
6	3	wasdw asd	5-7	20	2026-10-18 16:15:56.482612-04	2026-10-18 16:16:23.805515-04	B1
7	3	wadswasd	5-7	20	2026-10-18 17:03:25.623435-04	2026-10-18 17:03:56.853763-04	B1
8	3	wasdwasd	3-5	20	2026-10-18 17:04:29.25617-04	2026-10-18 17:04:36.043287-04	B1
9	3	wasdw asd	5-7	20	2026-10-18 17:09:40.320156-04	2026-10-18 17:10:11.514272-04	B1
10	3	wasdwasd	5-7	20	2026-10-19 21:16:46.598319-04	2026-10-19 21:16:55.578518-04	B1
11	3	wasdwasd	5-7	20	2026-10-19 21:17:25.790596-04	2026-10-19 21:17:36.836385-04	B1
12	3	wasd asd	5-7	20	2026-10-19 21:42:01.526284-04	2026-10-19 21:42:20.92161-04	B1
13	3	wasdwasd	5-7	20	2026-10-19 22:08:38.652475-04	2026-10-19 22:09:41.228637-04	B1
14	3	wasdwasd	5-7	20	2026-10-20 21:39:36.945099-04	2026-10-20 21:39:56.822905-04	B1
15	3	Para proteger mis ahorros	5-7	25	2026-10-25 20:59:25.660518-04	2026-10-25 21:02:28.989359-04	B1
\.


--
-- TOC entry 5068 (class 0 OID 16545)
-- Dependencies: 225
-- Data for Name: registros_pendientes; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.registros_pendientes (id, correo, usuario, password_hash, codigo_hash, intentos, expira_en, creado_en) FROM stdin;
\.


--
-- TOC entry 5064 (class 0 OID 16495)
-- Dependencies: 221
-- Data for Name: usuarios; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.usuarios (id, usuario, correo, password_hash, verificado, intentos_fallidos, bloqueado_hasta, creado_en, ultimo_login) FROM stdin;
3	Franciscof19	Franciscof23@outlook.es	$2a$12$i9gAlgw1NYjCql5PaycYbe5/2u/LDufOiWpcmrtJvx0OUAKh.15qK	t	0	\N	2026-10-10 21:01:13.9113-04	2026-10-25 20:53:00.941021-04
5	William22	williamdmontilla645@gmail.com	$2a$12$rR2BRE9SWHs5OWXP2dkegeoA571SVnWplVgt2F.xbdfas5ocFZUBK	t	0	\N	2026-10-10 21:42:08.379703-04	2026-10-10 21:42:26.750256-04
6	LuisPerez	Luiayos2612@gmail.com	$2a$12$SRq3y9oRfTESFT9CkCBw/uMM2ZabkHGmwf8qValAD1O1OxXIAYYTm	t	0	\N	2026-10-14 21:45:24.008295-04	2026-10-14 21:47:05.795556-04
\.


--
-- TOC entry 5087 (class 0 OID 0)
-- Dependencies: 222
-- Name: codigos_verificacion_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.codigos_verificacion_id_seq', 13, true);


--
-- TOC entry 5088 (class 0 OID 0)
-- Dependencies: 228
-- Name: portafolio_activos_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.portafolio_activos_id_seq', 21, true);


--
-- TOC entry 5089 (class 0 OID 0)
-- Dependencies: 230
-- Name: portafolio_lotes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.portafolio_lotes_id_seq', 20, true);


--
-- TOC entry 5090 (class 0 OID 0)
-- Dependencies: 226
-- Name: portafolios_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.portafolios_id_seq', 15, true);


--
-- TOC entry 5091 (class 0 OID 0)
-- Dependencies: 224
-- Name: registros_pendientes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.registros_pendientes_id_seq', 1, true);


--
-- TOC entry 5092 (class 0 OID 0)
-- Dependencies: 220
-- Name: usuarios_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.usuarios_id_seq', 6, true);


--
-- TOC entry 4896 (class 2606 OID 16537)
-- Name: codigos_verificacion codigos_verificacion_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.codigos_verificacion
    ADD CONSTRAINT codigos_verificacion_pkey PRIMARY KEY (id);


--
-- TOC entry 4905 (class 2606 OID 24616)
-- Name: portafolio_activos portafolio_activos_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.portafolio_activos
    ADD CONSTRAINT portafolio_activos_pkey PRIMARY KEY (id);


--
-- TOC entry 4907 (class 2606 OID 24618)
-- Name: portafolio_activos portafolio_activos_portafolio_id_simbolo_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.portafolio_activos
    ADD CONSTRAINT portafolio_activos_portafolio_id_simbolo_key UNIQUE (portafolio_id, simbolo);


--
-- TOC entry 4909 (class 2606 OID 32788)
-- Name: portafolio_lotes portafolio_lotes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.portafolio_lotes
    ADD CONSTRAINT portafolio_lotes_pkey PRIMARY KEY (id);


--
-- TOC entry 4911 (class 2606 OID 32790)
-- Name: portafolio_lotes portafolio_lotes_portafolio_id_simbolo_lote_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.portafolio_lotes
    ADD CONSTRAINT portafolio_lotes_portafolio_id_simbolo_lote_key UNIQUE (portafolio_id, simbolo, lote);


--
-- TOC entry 4903 (class 2606 OID 24597)
-- Name: portafolios portafolios_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.portafolios
    ADD CONSTRAINT portafolios_pkey PRIMARY KEY (id);


--
-- TOC entry 4899 (class 2606 OID 16564)
-- Name: registros_pendientes registros_pendientes_correo_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.registros_pendientes
    ADD CONSTRAINT registros_pendientes_correo_key UNIQUE (correo);


--
-- TOC entry 4901 (class 2606 OID 16562)
-- Name: registros_pendientes registros_pendientes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.registros_pendientes
    ADD CONSTRAINT registros_pendientes_pkey PRIMARY KEY (id);


--
-- TOC entry 4890 (class 2606 OID 16516)
-- Name: usuarios usuarios_correo_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_correo_key UNIQUE (correo);


--
-- TOC entry 4892 (class 2606 OID 16512)
-- Name: usuarios usuarios_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_pkey PRIMARY KEY (id);


--
-- TOC entry 4894 (class 2606 OID 16514)
-- Name: usuarios usuarios_usuario_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_usuario_key UNIQUE (usuario);


--
-- TOC entry 4897 (class 1259 OID 16543)
-- Name: idx_codigos_usuario; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_codigos_usuario ON public.codigos_verificacion USING btree (usuario_id, proposito);


--
-- TOC entry 4912 (class 2606 OID 16538)
-- Name: codigos_verificacion codigos_verificacion_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.codigos_verificacion
    ADD CONSTRAINT codigos_verificacion_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- TOC entry 4914 (class 2606 OID 24619)
-- Name: portafolio_activos portafolio_activos_portafolio_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.portafolio_activos
    ADD CONSTRAINT portafolio_activos_portafolio_id_fkey FOREIGN KEY (portafolio_id) REFERENCES public.portafolios(id) ON DELETE CASCADE;


--
-- TOC entry 4915 (class 2606 OID 32791)
-- Name: portafolio_lotes portafolio_lotes_portafolio_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.portafolio_lotes
    ADD CONSTRAINT portafolio_lotes_portafolio_id_fkey FOREIGN KEY (portafolio_id) REFERENCES public.portafolios(id) ON DELETE CASCADE;


--
-- TOC entry 4913 (class 2606 OID 24598)
-- Name: portafolios portafolios_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.portafolios
    ADD CONSTRAINT portafolios_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


-- Completed on 2026-10-26 21:23:51

--
-- PostgreSQL database dump complete
--

\unrestrict 8R6oRbMVVukJgH7XMzte8CIHy5m8O3HoQnF3G4w6HqFaPMQHUmQHr1FjDTjfyJU

