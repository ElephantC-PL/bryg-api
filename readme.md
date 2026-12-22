Polecenia:

npx drizzle-kit generate
npx drizzle-kit migrate 

psql -U postgres -h localhost -p 5432 -d bryg_db

PGHOST=pgsql1.calserver.eu
PGPORT=5432
PGDATABASE=adamczyk_bryg_db
PGUSER=adamczyk_bryg_db
PGPASSWORD='}6k7Ub{$CpFe)RdU'
PORT=3000   

## użytkownicy:

INSERT INTO users (number, first_name, last_name, user_type)
VALUES
  (437, 'Jakub', 'Adamczyk', 'driver'),
  (542, 'Dawid', 'Bartosiński', 'driver');

## pojazd

INSERT INTO vehicles (number, fuel_type)
VALUES (561, 'ON');

## miesiąc

INSERT INTO months (month_number, year)
VALUES (11, 2026);

## dodawanie wszystkich dni

INSERT INTO days (month_id, day, day_of_week, day_type)
SELECT
    1,
    EXTRACT(DAY FROM date_value)::integer,
    EXTRACT(ISODOW FROM date_value)::integer,
    CASE
        WHEN EXTRACT(ISODOW FROM date_value) IN (6, 7)
            THEN 'weekend'::day_type
        ELSE 'normal'::day_type
    END
FROM generate_series(
    DATE '2026-11-01',
    DATE '2026-11-30',
    INTERVAL '1 day'
) AS date_value;

## dodawanie wszystkich linii

INSERT INTO lines (name, type) VALUES
-- Tramwaje
('1', 'tram'),
('2', 'tram'),
('3', 'tram'),
('4', 'tram'),
('5', 'tram'),
('6', 'tram'),
('7', 'tram'),
('9', 'tram'),

-- Autobusy miejskie
('10', 'city_bus'),
('11', 'city_bus'),
('12', 'city_bus'),
('13', 'city_bus'),
('14', 'city_bus'),
('15', 'city_bus'),
('16', 'city_bus'),
('17', 'city_bus'),
('18', 'city_bus'),
('19', 'city_bus'),
('20', 'city_bus'),
('21', 'city_bus'),
('22', 'city_bus'),
('23', 'city_bus'),
('24', 'city_bus'),
('25', 'city_bus'),
('26', 'city_bus'),
('27', 'city_bus'),
('28', 'city_bus'),
('29', 'city_bus'),
('30', 'city_bus'),
('31', 'city_bus'),
('32', 'city_bus'),
('33', 'city_bus'),
('34', 'city_bus'),
('38', 'city_bus'),
('39', 'city_bus'),
('40', 'city_bus'),
('41', 'city_bus'),
('42', 'city_bus'),
('44', 'city_bus'),
('80', 'city_bus'),

-- Autobusy podmiejskie
('111', 'suburban_bus'),
('112', 'suburban_bus'),
('113', 'suburban_bus'),
('115', 'suburban_bus'),
('121', 'suburban_bus'),
('122', 'suburban_bus'),
('123A', 'suburban_bus'),
('123B', 'suburban_bus'),
('124', 'suburban_bus'),
('131', 'suburban_bus'),
('132', 'suburban_bus'),
('141', 'suburban_bus'),
('142', 'suburban_bus'),
('151', 'suburban_bus'),
('152', 'suburban_bus'),

-- Autobusy nocne
('N90', 'night_bus'),
('N91', 'night_bus'),
('N92', 'night_bus'),
('N93', 'night_bus'),
('N94', 'night_bus'),
('N95', 'night_bus'),
('N96', 'night_bus'),

-- Linie specjalne
('ZT5', 'special'),
('GAM', 'special');

UPDATE lines
SET map_pdf_url = 'https://brygady.mzk-torun.pl/plany_kursow/mapki/linia10_listopad2024.pdf'
WHERE id = 9;

## dodawanie przystanku i wersji przystanku

WITH new_stop AS (
    INSERT INTO stops (name)
    VALUES ('Szpital Bielany')
    RETURNING id
)
INSERT INTO stop_variants (stop_id, name)
SELECT id, '01'
FROM new_stop;

INSERT INTO stops (name)
    VALUES ('Szpital Bielany')

## dodawanie dnia wolnego:

INSERT INTO driver_days_off (user_id, day_id, type, is_modified)
VALUES (1, 4, 'day_off', true);

## dodawanie rezerwy:
INSERT INTO driver_reserves (user_id, day_id, start_time, end_time)
VALUES (1, 2, '04:31', '12:46');

## dodawanie brygady:
INSERT INTO brigades (number, line_id, day_type, schedule_pdf_url)
VALUES (
    1,
    9,
    'normal',
    'https://brygady.mzk-torun.pl/plany_kursow/10/10_DNS/2026-09-01%20-%2010_1_DNS.pdf'
)
RETURNING id;

WITH new_brigade AS (
    INSERT INTO brigades (number, line_id, day_type, schedule_pdf_url)
    VALUES (
        1,
        9,
        'normal',
        'https://brygady.mzk-torun.pl/plany_kursow/10/10_DNS/2026-09-01%20-%2010_1_DNS.pdf'
    )
    RETURNING id
),
new_tasks AS (
    INSERT INTO tasks (brigade_id, start_time, end_time, shift_type)
    SELECT id, '04:14', '13:54', 'a'
    FROM new_brigade
    UNION ALL
    SELECT id, '13:54', '22:50', 'b'
    FROM new_brigade
),
new_change AS (
    INSERT INTO brigade_changes (brigade_id, change_type, change_stop, change_direction)
    SELECT id, 'a/b', 1, NULL
    FROM new_brigade
    RETURNING id
)
SELECT
    new_brigade.id AS brigade_id,
    new_change.id AS change_id
FROM new_brigade
CROSS JOIN new_change;

## dodawanie zadani
INSERT INTO tasks (brigade_id, start_time, end_time, shift_type)
VALUES
    (1, '04:14', '13:54', 'a'),
    (1, '13:54', '22:50', 'b');

## dodawanie zmian
INSERT INTO brigade_changes (brigade_id, change_type, change_stop, change_direction)
VALUES (1, 'a/b', 1, NULL);

## dodawanie zadania per dzień:
INSERT INTO task_days (day_id, task_id, driver_id, vehicle_id)
VALUES (3, 1, 1, 1);

## dodawanie zmiany per dzień;
INSERT INTO change_days (day_id, change_id, leaving_driver_id, taking_driver_id)
VALUES (3, 1, 1, 2);
 
## selecty

SELECT *
FROM driver_reserves;

## update

UPDATE driver_days
SET status = 'day_off'
WHERE id = 4;

## brudnopis

kcje	id	brigade_id	start_time	end_time	shift_type	brigade_number	day_type
Edycja	Usuń	
12
[fk]7	03:58:00	12:15:00	a	
1
normal
Edycja	Usuń	
1
[fk]1	04:14:00	13:54:00	a	
1
normal
Edycja	Usuń	
7
[fk]4	04:20:00	14:20:00	a	
1
weekend
Edycja	Usuń	
13
[fk]7	12:15:00	19:59:00	b	
1
normal
Edycja	Usuń	
2
[fk]1	13:54:00	22:50:00	b	
1
normal
Edycja	Usuń	
8
[fk]4	14:20:00	23:09:00	b	
1
weekend
Edycja	Usuń	
3
[fk]2	04:37:00	14:24:00	a	
2
normal
Edycja	Usuń	
9
[fk]5	04:52:00	13:35:00	a	
2
weekend
Edycja	Usuń	
10
[fk]5	13:35:00	22:50:00	b	
2
weekend
Edycja	Usuń	
4
[fk]2	14:24:00	23:07:00	b	
2
normal
Edycja	Usuń	
5
[fk]3	04:55:00	13:25:00	a	
3
normal
Edycja	Usuń	
6
[fk]3	13:25:00	20:26:00	b	
3
normal
Edycja	Usuń	
11
[fk]6	06:16:00	07:46:00	a	
4
normal

 