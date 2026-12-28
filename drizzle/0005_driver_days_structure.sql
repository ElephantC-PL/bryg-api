
-- 1. Usunięcie starych danych.
-- Pozostałe tabele i ich dane zostają zachowane.

DELETE FROM "task_days";
DELETE FROM "driver_days_off";
DELETE FROM "driver_reserves";

--> statement-breakpoint

-- 2. Usunięcie starego typu ENUM.
-- Potwierdziliśmy, że nie jest używany przez żadną kolumnę.

DROP TYPE "public"."driver_day_status";

--> statement-breakpoint

-- 3. Utworzenie nowych typów ENUM.

CREATE TYPE "public"."driver_day_status"
AS ENUM ('regular', 'reserve', 'day_off');

--> statement-breakpoint

CREATE TYPE "public"."driver_day_source"
AS ENUM ('monthly_schedule', 'daily_plan');

--> statement-breakpoint

-- 4. Utworzenie tabeli kierowców na poszczególne dni.

CREATE TABLE "driver_days" (
    "id" serial PRIMARY KEY NOT NULL,
    "day_id" integer NOT NULL,
    "user_id" integer NOT NULL,
    "status" "public"."driver_day_status" NOT NULL,
    "source" "public"."driver_day_source" NOT NULL,
    "is_modified" boolean DEFAULT false NOT NULL
);

--> statement-breakpoint

-- 5. Usunięcie starych kluczy obcych.

ALTER TABLE "driver_days_off"
DROP CONSTRAINT "driver_days_off_user_id_users_id_fk";

--> statement-breakpoint

ALTER TABLE "driver_days_off"
DROP CONSTRAINT "driver_days_off_day_id_days_id_fk";

--> statement-breakpoint

ALTER TABLE "driver_reserves"
DROP CONSTRAINT "driver_reserves_user_id_users_id_fk";

--> statement-breakpoint

ALTER TABLE "driver_reserves"
DROP CONSTRAINT "driver_reserves_day_id_days_id_fk";

--> statement-breakpoint

ALTER TABLE "task_days"
DROP CONSTRAINT "task_days_day_id_days_id_fk";

--> statement-breakpoint

ALTER TABLE "task_days"
DROP CONSTRAINT "task_days_driver_id_users_id_fk";

--> statement-breakpoint

-- 6. Usunięcie starych indeksów.

DROP INDEX "driver_days_off_user_id_day_id_idx";

--> statement-breakpoint

DROP INDEX "driver_reserves_user_id_day_id_idx";

--> statement-breakpoint

DROP INDEX "task_days_day_id_task_id_idx";

--> statement-breakpoint

-- 7. Dodanie nowych kolumn.

ALTER TABLE "driver_days_off"
ADD COLUMN "driver_day_id" integer NOT NULL;

--> statement-breakpoint

ALTER TABLE "driver_reserves"
ADD COLUMN "driver_day_id" integer NOT NULL;

--> statement-breakpoint

ALTER TABLE "task_days"
ADD COLUMN "driver_day_id" integer NOT NULL;

--> statement-breakpoint

-- 8. Klucze obce nowej tabeli driver_days.

ALTER TABLE "driver_days"
ADD CONSTRAINT "driver_days_day_id_days_id_fk"
FOREIGN KEY ("day_id")
REFERENCES "public"."days"("id")
ON DELETE cascade ON UPDATE no action;

--> statement-breakpoint

ALTER TABLE "driver_days"
ADD CONSTRAINT "driver_days_user_id_users_id_fk"
FOREIGN KEY ("user_id")
REFERENCES "public"."users"("id")
ON DELETE cascade ON UPDATE no action;

--> statement-breakpoint

CREATE UNIQUE INDEX "driver_days_day_id_user_id_idx"
ON "driver_days" USING btree ("day_id", "user_id");

--> statement-breakpoint

-- 9. Klucze obce tabel powiązanych.

ALTER TABLE "driver_days_off"
ADD CONSTRAINT "driver_days_off_driver_day_id_driver_days_id_fk"
FOREIGN KEY ("driver_day_id")
REFERENCES "public"."driver_days"("id")
ON DELETE cascade ON UPDATE no action;

--> statement-breakpoint

ALTER TABLE "driver_reserves"
ADD CONSTRAINT "driver_reserves_driver_day_id_driver_days_id_fk"
FOREIGN KEY ("driver_day_id")
REFERENCES "public"."driver_days"("id")
ON DELETE cascade ON UPDATE no action;

--> statement-breakpoint

ALTER TABLE "task_days"
ADD CONSTRAINT "task_days_driver_day_id_driver_days_id_fk"
FOREIGN KEY ("driver_day_id")
REFERENCES "public"."driver_days"("id")
ON DELETE cascade ON UPDATE no action;

--> statement-breakpoint

-- 10. Nowe indeksy.

CREATE UNIQUE INDEX "driver_days_off_driver_day_id_idx"
ON "driver_days_off" USING btree ("driver_day_id");

--> statement-breakpoint

CREATE UNIQUE INDEX "driver_reserves_driver_day_id_idx"
ON "driver_reserves" USING btree ("driver_day_id");

--> statement-breakpoint

CREATE UNIQUE INDEX "task_days_driver_day_id_task_id_idx"
ON "task_days" USING btree ("driver_day_id", "task_id");

--> statement-breakpoint

-- 11. Usunięcie starych kolumn.

ALTER TABLE "driver_days_off"
DROP COLUMN "user_id",
DROP COLUMN "day_id",
DROP COLUMN "is_modified";

--> statement-breakpoint

ALTER TABLE "driver_reserves"
DROP COLUMN "user_id",
DROP COLUMN "day_id",
DROP COLUMN "is_modified";

--> statement-breakpoint

ALTER TABLE "task_days"
DROP COLUMN "day_id",
DROP COLUMN "driver_id",
DROP COLUMN "is_modified";
