--
-- PostgreSQL database dump
--

\restrict lcsbWq3VYDYBRANaEcYe4UWM82YwE9eohtNLuwSBVbMQUhMHuFgJuJ9ZFM2zc11

-- Dumped from database version 18.4
-- Dumped by pg_dump version 18.4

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
-- Name: drizzle; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA drizzle;


--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

-- *not* creating schema, since initdb creates it


--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON SCHEMA public IS '';


--
-- Name: change_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.change_type AS ENUM (
    'a/b',
    'b/c'
);


--
-- Name: day_off_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.day_off_type AS ENUM (
    'day_off',
    'vacation',
    'sick_leave'
);


--
-- Name: day_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.day_type AS ENUM (
    'normal',
    'school_break',
    'weekend',
    'holiday',
    'special'
);


--
-- Name: driver_day_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.driver_day_status AS ENUM (
    'brigade',
    'reserve',
    'day_off'
);


--
-- Name: fuel_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.fuel_type AS ENUM (
    'ON',
    'ON Super',
    'Electric',
    'CNG'
);


--
-- Name: line_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.line_type AS ENUM (
    'tram',
    'city_bus',
    'suburban_bus',
    'express_bus',
    'night_bus',
    'special'
);


--
-- Name: shift_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.shift_type AS ENUM (
    'a',
    'b',
    'c',
    'n'
);


--
-- Name: user_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.user_type AS ENUM (
    'driver'
);


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: __drizzle_migrations; Type: TABLE; Schema: drizzle; Owner: -
--

CREATE TABLE drizzle.__drizzle_migrations (
    id integer NOT NULL,
    hash text NOT NULL,
    created_at bigint
);


--
-- Name: __drizzle_migrations_id_seq; Type: SEQUENCE; Schema: drizzle; Owner: -
--

CREATE SEQUENCE drizzle.__drizzle_migrations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: __drizzle_migrations_id_seq; Type: SEQUENCE OWNED BY; Schema: drizzle; Owner: -
--

ALTER SEQUENCE drizzle.__drizzle_migrations_id_seq OWNED BY drizzle.__drizzle_migrations.id;


--
-- Name: brigade_changes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.brigade_changes (
    id integer NOT NULL,
    brigade_id integer NOT NULL,
    change_type public.change_type NOT NULL,
    change_stop integer NOT NULL,
    change_direction integer
);


--
-- Name: brigade_changes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.brigade_changes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: brigade_changes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.brigade_changes_id_seq OWNED BY public.brigade_changes.id;


--
-- Name: brigades; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.brigades (
    id integer NOT NULL,
    number integer NOT NULL,
    line_id integer NOT NULL,
    day_type public.day_type NOT NULL,
    schedule_pdf_url text
);


--
-- Name: brigades_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.brigades_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: brigades_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.brigades_id_seq OWNED BY public.brigades.id;


--
-- Name: change_days; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.change_days (
    id integer NOT NULL,
    day_id integer NOT NULL,
    change_id integer NOT NULL,
    leaving_driver_id integer,
    taking_driver_id integer,
    leaving_driver_is_modified boolean DEFAULT false NOT NULL,
    taking_driver_is_modified boolean DEFAULT false NOT NULL
);


--
-- Name: change_days_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.change_days_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: change_days_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.change_days_id_seq OWNED BY public.change_days.id;


--
-- Name: days; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.days (
    id integer NOT NULL,
    month_id integer NOT NULL,
    day integer NOT NULL,
    day_of_week integer NOT NULL,
    day_type public.day_type NOT NULL,
    CONSTRAINT days_day_check CHECK (((day >= 1) AND (day <= 31))),
    CONSTRAINT days_day_of_week_check CHECK (((day_of_week >= 1) AND (day_of_week <= 7)))
);


--
-- Name: days_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.days_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: days_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.days_id_seq OWNED BY public.days.id;


--
-- Name: driver_days_off; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.driver_days_off (
    id integer NOT NULL,
    user_id integer NOT NULL,
    day_id integer NOT NULL,
    type public.day_off_type NOT NULL,
    is_modified boolean DEFAULT false NOT NULL
);


--
-- Name: driver_days_off_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.driver_days_off_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: driver_days_off_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.driver_days_off_id_seq OWNED BY public.driver_days_off.id;


--
-- Name: driver_reserves; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.driver_reserves (
    id integer NOT NULL,
    user_id integer NOT NULL,
    day_id integer NOT NULL,
    start_time time without time zone NOT NULL,
    end_time time without time zone NOT NULL,
    shift_type public.shift_type,
    is_modified boolean DEFAULT false NOT NULL
);


--
-- Name: driver_reserves_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.driver_reserves_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: driver_reserves_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.driver_reserves_id_seq OWNED BY public.driver_reserves.id;


--
-- Name: lines; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lines (
    id integer NOT NULL,
    name character varying(100) NOT NULL,
    type public.line_type NOT NULL,
    map_pdf_url text
);


--
-- Name: lines_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.lines_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: lines_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.lines_id_seq OWNED BY public.lines.id;


--
-- Name: months; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.months (
    id integer NOT NULL,
    month_number integer NOT NULL,
    year integer NOT NULL,
    CONSTRAINT months_month_number_check CHECK (((month_number >= 1) AND (month_number <= 12)))
);


--
-- Name: months_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.months_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: months_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.months_id_seq OWNED BY public.months.id;


--
-- Name: stop_variants; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.stop_variants (
    id integer NOT NULL,
    stop_id integer NOT NULL,
    name character varying(200) NOT NULL
);


--
-- Name: stop_variants_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.stop_variants_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: stop_variants_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.stop_variants_id_seq OWNED BY public.stop_variants.id;


--
-- Name: stops; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.stops (
    id integer NOT NULL,
    name character varying(150) NOT NULL
);


--
-- Name: stops_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.stops_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: stops_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.stops_id_seq OWNED BY public.stops.id;


--
-- Name: task_days; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.task_days (
    id integer NOT NULL,
    day_id integer NOT NULL,
    task_id integer NOT NULL,
    driver_id integer,
    vehicle_id integer,
    is_modified boolean DEFAULT false NOT NULL
);


--
-- Name: task_days_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.task_days_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: task_days_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.task_days_id_seq OWNED BY public.task_days.id;


--
-- Name: tasks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tasks (
    id integer NOT NULL,
    brigade_id integer NOT NULL,
    start_time time without time zone NOT NULL,
    end_time time without time zone NOT NULL,
    shift_type public.shift_type NOT NULL
);


--
-- Name: tasks_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.tasks_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: tasks_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.tasks_id_seq OWNED BY public.tasks.id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id integer NOT NULL,
    number integer NOT NULL,
    first_name character varying(100),
    last_name character varying(100),
    user_type public.user_type NOT NULL
);


--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- Name: vehicles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.vehicles (
    id integer NOT NULL,
    number integer NOT NULL,
    model character varying(100),
    fuel_type public.fuel_type,
    separate_heating_tank boolean
);


--
-- Name: vehicles_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.vehicles_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: vehicles_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.vehicles_id_seq OWNED BY public.vehicles.id;


--
-- Name: __drizzle_migrations id; Type: DEFAULT; Schema: drizzle; Owner: -
--

ALTER TABLE ONLY drizzle.__drizzle_migrations ALTER COLUMN id SET DEFAULT nextval('drizzle.__drizzle_migrations_id_seq'::regclass);


--
-- Name: brigade_changes id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.brigade_changes ALTER COLUMN id SET DEFAULT nextval('public.brigade_changes_id_seq'::regclass);


--
-- Name: brigades id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.brigades ALTER COLUMN id SET DEFAULT nextval('public.brigades_id_seq'::regclass);


--
-- Name: change_days id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.change_days ALTER COLUMN id SET DEFAULT nextval('public.change_days_id_seq'::regclass);


--
-- Name: days id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.days ALTER COLUMN id SET DEFAULT nextval('public.days_id_seq'::regclass);


--
-- Name: driver_days_off id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.driver_days_off ALTER COLUMN id SET DEFAULT nextval('public.driver_days_off_id_seq'::regclass);


--
-- Name: driver_reserves id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.driver_reserves ALTER COLUMN id SET DEFAULT nextval('public.driver_reserves_id_seq'::regclass);


--
-- Name: lines id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lines ALTER COLUMN id SET DEFAULT nextval('public.lines_id_seq'::regclass);


--
-- Name: months id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.months ALTER COLUMN id SET DEFAULT nextval('public.months_id_seq'::regclass);


--
-- Name: stop_variants id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.stop_variants ALTER COLUMN id SET DEFAULT nextval('public.stop_variants_id_seq'::regclass);


--
-- Name: stops id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.stops ALTER COLUMN id SET DEFAULT nextval('public.stops_id_seq'::regclass);


--
-- Name: task_days id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.task_days ALTER COLUMN id SET DEFAULT nextval('public.task_days_id_seq'::regclass);


--
-- Name: tasks id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tasks ALTER COLUMN id SET DEFAULT nextval('public.tasks_id_seq'::regclass);


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Name: vehicles id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vehicles ALTER COLUMN id SET DEFAULT nextval('public.vehicles_id_seq'::regclass);


--
-- Data for Name: __drizzle_migrations; Type: TABLE DATA; Schema: drizzle; Owner: -
--

COPY drizzle.__drizzle_migrations (id, hash, created_at) FROM stdin;
1	9f64b063c122011872675eda7854504206eff1477911c72c58ad1a8c21220901	1796921374214
2	c4a6c9671bb82e66e0910a97ba8283c84aabc594f3ca2ccbb9fb764ed2391c28	1796921862355
3	c577df674c8534a5895ea98457c5d8f0ef7f077b43cd08b1dccb78846b743536	1797010903111
\.


--
-- Data for Name: brigade_changes; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.brigade_changes (id, brigade_id, change_type, change_stop, change_direction) FROM stdin;
1	1	a/b	1	\N
2	2	a/b	1	\N
\.


--
-- Data for Name: brigades; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.brigades (id, number, line_id, day_type, schedule_pdf_url) FROM stdin;
1	1	9	normal	https://brygady.mzk-torun.pl/plany_kursow/10/10_DNS/2026-09-01%20-%2010_1_DNS.pdf
2	2	9	normal	https://brygady.mzk-torun.pl/plany_kursow/10/10_DNS/2026-09-01%20-%2010_2_DNS.pdf
\.


--
-- Data for Name: change_days; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.change_days (id, day_id, change_id, leaving_driver_id, taking_driver_id, leaving_driver_is_modified, taking_driver_is_modified) FROM stdin;
1	3	1	1	2	f	f
2	5	2	\N	1	f	f
\.


--
-- Data for Name: days; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.days (id, month_id, day, day_of_week, day_type) FROM stdin;
1	1	1	7	weekend
2	1	2	1	normal
3	1	3	2	normal
4	1	4	3	normal
5	1	5	4	normal
6	1	6	5	normal
7	1	7	6	weekend
8	1	8	7	weekend
9	1	9	1	normal
10	1	10	2	normal
11	1	11	3	normal
12	1	12	4	normal
13	1	13	5	normal
14	1	14	6	weekend
15	1	15	7	weekend
16	1	16	1	normal
17	1	17	2	normal
18	1	18	3	normal
19	1	19	4	normal
20	1	20	5	normal
21	1	21	6	weekend
22	1	22	7	weekend
23	1	23	1	normal
24	1	24	2	normal
25	1	25	3	normal
26	1	26	4	normal
27	1	27	5	normal
28	1	28	6	weekend
29	1	29	7	weekend
30	1	30	1	normal
\.


--
-- Data for Name: driver_days_off; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.driver_days_off (id, user_id, day_id, type, is_modified) FROM stdin;
1	1	1	day_off	f
2	1	4	day_off	t
\.


--
-- Data for Name: driver_reserves; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.driver_reserves (id, user_id, day_id, start_time, end_time, shift_type, is_modified) FROM stdin;
1	1	2	04:31:00	12:46:00	\N	f
\.


--
-- Data for Name: lines; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.lines (id, name, type, map_pdf_url) FROM stdin;
1	1	tram	\N
2	2	tram	\N
3	3	tram	\N
4	4	tram	\N
5	5	tram	\N
6	6	tram	\N
7	7	tram	\N
8	9	tram	\N
10	11	city_bus	\N
11	12	city_bus	\N
12	13	city_bus	\N
13	14	city_bus	\N
14	15	city_bus	\N
15	16	city_bus	\N
16	17	city_bus	\N
17	18	city_bus	\N
18	19	city_bus	\N
19	20	city_bus	\N
20	21	city_bus	\N
21	22	city_bus	\N
22	23	city_bus	\N
23	24	city_bus	\N
24	25	city_bus	\N
25	26	city_bus	\N
26	27	city_bus	\N
27	28	city_bus	\N
28	29	city_bus	\N
29	30	city_bus	\N
30	31	city_bus	\N
31	32	city_bus	\N
32	33	city_bus	\N
33	34	city_bus	\N
34	38	city_bus	\N
35	39	city_bus	\N
36	40	city_bus	\N
37	41	city_bus	\N
38	42	city_bus	\N
39	44	city_bus	\N
40	80	city_bus	\N
41	111	suburban_bus	\N
42	112	suburban_bus	\N
43	113	suburban_bus	\N
44	115	suburban_bus	\N
45	121	suburban_bus	\N
46	122	suburban_bus	\N
47	123A	suburban_bus	\N
48	123B	suburban_bus	\N
49	124	suburban_bus	\N
50	131	suburban_bus	\N
51	132	suburban_bus	\N
52	141	suburban_bus	\N
53	142	suburban_bus	\N
54	151	suburban_bus	\N
55	152	suburban_bus	\N
56	N90	night_bus	\N
57	N91	night_bus	\N
58	N92	night_bus	\N
59	N93	night_bus	\N
60	N94	night_bus	\N
61	N95	night_bus	\N
62	N96	night_bus	\N
63	ZT5	special	\N
64	GAM	special	\N
9	10	city_bus	https://brygady.mzk-torun.pl/plany_kursow/mapki/linia10_listopad2024.pdf
\.


--
-- Data for Name: months; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.months (id, month_number, year) FROM stdin;
1	11	2026
\.


--
-- Data for Name: stop_variants; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.stop_variants (id, stop_id, name) FROM stdin;
1	1	01
2	2	01
\.


--
-- Data for Name: stops; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.stops (id, name) FROM stdin;
1	Szpital Bielany
2	Wielki Rów
3	Łączna
\.


--
-- Data for Name: task_days; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.task_days (id, day_id, task_id, driver_id, vehicle_id, is_modified) FROM stdin;
1	3	1	1	1	f
2	5	4	1	\N	f
\.


--
-- Data for Name: tasks; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.tasks (id, brigade_id, start_time, end_time, shift_type) FROM stdin;
1	1	04:14:00	13:54:00	a
2	1	13:54:00	22:50:00	b
3	2	04:37:00	14:24:00	a
4	2	14:24:00	23:07:00	b
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.users (id, number, first_name, last_name, user_type) FROM stdin;
1	437	Jakub	Adamczyk	driver
2	542	Dawid	Bartosiäski	driver
\.


--
-- Data for Name: vehicles; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.vehicles (id, number, model, fuel_type, separate_heating_tank) FROM stdin;
1	561	\N	ON	\N
\.


--
-- Name: __drizzle_migrations_id_seq; Type: SEQUENCE SET; Schema: drizzle; Owner: -
--

SELECT pg_catalog.setval('drizzle.__drizzle_migrations_id_seq', 3, true);


--
-- Name: brigade_changes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.brigade_changes_id_seq', 2, true);


--
-- Name: brigades_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.brigades_id_seq', 2, true);


--
-- Name: change_days_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.change_days_id_seq', 2, true);


--
-- Name: days_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.days_id_seq', 30, true);


--
-- Name: driver_days_off_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.driver_days_off_id_seq', 2, true);


--
-- Name: driver_reserves_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.driver_reserves_id_seq', 1, true);


--
-- Name: lines_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.lines_id_seq', 64, true);


--
-- Name: months_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.months_id_seq', 1, true);


--
-- Name: stop_variants_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.stop_variants_id_seq', 2, true);


--
-- Name: stops_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.stops_id_seq', 3, true);


--
-- Name: task_days_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.task_days_id_seq', 2, true);


--
-- Name: tasks_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.tasks_id_seq', 4, true);


--
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.users_id_seq', 2, true);


--
-- Name: vehicles_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.vehicles_id_seq', 1, true);


--
-- Name: __drizzle_migrations __drizzle_migrations_pkey; Type: CONSTRAINT; Schema: drizzle; Owner: -
--

ALTER TABLE ONLY drizzle.__drizzle_migrations
    ADD CONSTRAINT __drizzle_migrations_pkey PRIMARY KEY (id);


--
-- Name: brigade_changes brigade_changes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.brigade_changes
    ADD CONSTRAINT brigade_changes_pkey PRIMARY KEY (id);


--
-- Name: brigades brigades_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.brigades
    ADD CONSTRAINT brigades_pkey PRIMARY KEY (id);


--
-- Name: change_days change_days_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.change_days
    ADD CONSTRAINT change_days_pkey PRIMARY KEY (id);


--
-- Name: days days_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.days
    ADD CONSTRAINT days_pkey PRIMARY KEY (id);


--
-- Name: driver_days_off driver_days_off_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.driver_days_off
    ADD CONSTRAINT driver_days_off_pkey PRIMARY KEY (id);


--
-- Name: driver_reserves driver_reserves_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.driver_reserves
    ADD CONSTRAINT driver_reserves_pkey PRIMARY KEY (id);


--
-- Name: lines lines_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lines
    ADD CONSTRAINT lines_pkey PRIMARY KEY (id);


--
-- Name: months months_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.months
    ADD CONSTRAINT months_pkey PRIMARY KEY (id);


--
-- Name: stop_variants stop_variants_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.stop_variants
    ADD CONSTRAINT stop_variants_pkey PRIMARY KEY (id);


--
-- Name: stops stops_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.stops
    ADD CONSTRAINT stops_pkey PRIMARY KEY (id);


--
-- Name: task_days task_days_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.task_days
    ADD CONSTRAINT task_days_pkey PRIMARY KEY (id);


--
-- Name: tasks tasks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_pkey PRIMARY KEY (id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: vehicles vehicles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vehicles
    ADD CONSTRAINT vehicles_pkey PRIMARY KEY (id);


--
-- Name: brigades_line_day_number_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX brigades_line_day_number_idx ON public.brigades USING btree (line_id, day_type, number);


--
-- Name: change_days_day_id_change_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX change_days_day_id_change_id_idx ON public.change_days USING btree (day_id, change_id);


--
-- Name: days_month_id_day_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX days_month_id_day_idx ON public.days USING btree (month_id, day);


--
-- Name: driver_days_off_user_id_day_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX driver_days_off_user_id_day_id_idx ON public.driver_days_off USING btree (user_id, day_id);


--
-- Name: driver_reserves_user_id_day_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX driver_reserves_user_id_day_id_idx ON public.driver_reserves USING btree (user_id, day_id);


--
-- Name: lines_name_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX lines_name_idx ON public.lines USING btree (name);


--
-- Name: months_month_number_year_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX months_month_number_year_idx ON public.months USING btree (month_number, year);


--
-- Name: stop_variants_stop_id_name_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX stop_variants_stop_id_name_idx ON public.stop_variants USING btree (stop_id, name);


--
-- Name: task_days_day_id_task_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX task_days_day_id_task_id_idx ON public.task_days USING btree (day_id, task_id);


--
-- Name: users_number_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX users_number_idx ON public.users USING btree (number);


--
-- Name: vehicles_number_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX vehicles_number_idx ON public.vehicles USING btree (number);


--
-- Name: brigade_changes brigade_changes_brigade_id_brigades_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.brigade_changes
    ADD CONSTRAINT brigade_changes_brigade_id_brigades_id_fk FOREIGN KEY (brigade_id) REFERENCES public.brigades(id) ON DELETE CASCADE;


--
-- Name: brigade_changes brigade_changes_change_direction_stops_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.brigade_changes
    ADD CONSTRAINT brigade_changes_change_direction_stops_id_fk FOREIGN KEY (change_direction) REFERENCES public.stops(id) ON DELETE RESTRICT;


--
-- Name: brigade_changes brigade_changes_change_stop_stop_variants_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.brigade_changes
    ADD CONSTRAINT brigade_changes_change_stop_stop_variants_id_fk FOREIGN KEY (change_stop) REFERENCES public.stop_variants(id) ON DELETE RESTRICT;


--
-- Name: brigades brigades_line_id_lines_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.brigades
    ADD CONSTRAINT brigades_line_id_lines_id_fk FOREIGN KEY (line_id) REFERENCES public.lines(id) ON DELETE CASCADE;


--
-- Name: change_days change_days_change_id_brigade_changes_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.change_days
    ADD CONSTRAINT change_days_change_id_brigade_changes_id_fk FOREIGN KEY (change_id) REFERENCES public.brigade_changes(id) ON DELETE RESTRICT;


--
-- Name: change_days change_days_day_id_days_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.change_days
    ADD CONSTRAINT change_days_day_id_days_id_fk FOREIGN KEY (day_id) REFERENCES public.days(id) ON DELETE CASCADE;


--
-- Name: change_days change_days_leaving_driver_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.change_days
    ADD CONSTRAINT change_days_leaving_driver_id_users_id_fk FOREIGN KEY (leaving_driver_id) REFERENCES public.users(id) ON DELETE RESTRICT;


--
-- Name: change_days change_days_taking_driver_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.change_days
    ADD CONSTRAINT change_days_taking_driver_id_users_id_fk FOREIGN KEY (taking_driver_id) REFERENCES public.users(id) ON DELETE RESTRICT;


--
-- Name: days days_month_id_months_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.days
    ADD CONSTRAINT days_month_id_months_id_fk FOREIGN KEY (month_id) REFERENCES public.months(id) ON DELETE CASCADE;


--
-- Name: driver_days_off driver_days_off_day_id_days_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.driver_days_off
    ADD CONSTRAINT driver_days_off_day_id_days_id_fk FOREIGN KEY (day_id) REFERENCES public.days(id) ON DELETE CASCADE;


--
-- Name: driver_days_off driver_days_off_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.driver_days_off
    ADD CONSTRAINT driver_days_off_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: driver_reserves driver_reserves_day_id_days_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.driver_reserves
    ADD CONSTRAINT driver_reserves_day_id_days_id_fk FOREIGN KEY (day_id) REFERENCES public.days(id) ON DELETE CASCADE;


--
-- Name: driver_reserves driver_reserves_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.driver_reserves
    ADD CONSTRAINT driver_reserves_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: stop_variants stop_variants_stop_id_stops_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.stop_variants
    ADD CONSTRAINT stop_variants_stop_id_stops_id_fk FOREIGN KEY (stop_id) REFERENCES public.stops(id) ON DELETE RESTRICT;


--
-- Name: task_days task_days_day_id_days_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.task_days
    ADD CONSTRAINT task_days_day_id_days_id_fk FOREIGN KEY (day_id) REFERENCES public.days(id) ON DELETE CASCADE;


--
-- Name: task_days task_days_driver_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.task_days
    ADD CONSTRAINT task_days_driver_id_users_id_fk FOREIGN KEY (driver_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: task_days task_days_task_id_tasks_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.task_days
    ADD CONSTRAINT task_days_task_id_tasks_id_fk FOREIGN KEY (task_id) REFERENCES public.tasks(id) ON DELETE RESTRICT;


--
-- Name: task_days task_days_vehicle_id_vehicles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.task_days
    ADD CONSTRAINT task_days_vehicle_id_vehicles_id_fk FOREIGN KEY (vehicle_id) REFERENCES public.vehicles(id) ON DELETE SET NULL;


--
-- Name: tasks tasks_brigade_id_brigades_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_brigade_id_brigades_id_fk FOREIGN KEY (brigade_id) REFERENCES public.brigades(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict lcsbWq3VYDYBRANaEcYe4UWM82YwE9eohtNLuwSBVbMQUhMHuFgJuJ9ZFM2zc11

