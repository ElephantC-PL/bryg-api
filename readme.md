Polecenia:

npx drizzle-kit generate
npx drizzle-kit migrate 

psql -U postgres -h localhost -p 5432 -d bryg_db

## dodawanie dnia wolnego:

INSERT INTO driver_days (day_id, user_id, status)
VALUES (3, 1, 'day_off');

SELECT *
FROM driver_days
WHERE day_id = 3
  AND user_id = 1;

INSERT INTO driver_days_off (driver_day_id, type)
VALUES (3, 'sick_leave');

## dodawanie rezerwy:
INSERT INTO driver_days (day_id, user_id, status)
VALUES (5, 1, 'reserve');

SELECT *
FROM driver_days
WHERE day_id = 3
  AND user_id = 1;

SELECT *
FROM driver_reserves;

INSERT INTO driver_reserves (driver_day_id, start_time, end_time)
VALUES (5, '04:23', '12:35');
 
## selecty

SELECT *
FROM driver_reserves;

## update

UPDATE driver_days
SET status = 'day_off'
WHERE id = 4;

## brudnopis

INSERT INTO lines (name, type) VALUES
('1', 'tram'),
('2', 'tram'),
('3', 'tram'),
('4', 'tram'),
('5', 'tram'),
('6', 'tram'),
('7', 'tram'),
('9', 'tram'),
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
('N90', 'night_bus'),
('N91', 'night_bus'),
('N92', 'night_bus'),
('N93', 'night_bus'),
('N94', 'night_bus'),
('N95', 'night_bus'),
('N96', 'night_bus'),
('ZT5', 'special'),
('GAM', 'special');