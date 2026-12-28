-- Całkowite wyczyszczenie dotychczasowych zmian kierowców
DELETE FROM public.change_days;
--> statement-breakpoint

CREATE TYPE "public"."change_driver_type" AS ENUM('leaving', 'taking');
--> statement-breakpoint

CREATE TYPE "public"."unrecognized_task_error" AS ENUM('line_not_found', 'brigade_not_found', 'task_not_found', 'invalid_times');
--> statement-breakpoint

CREATE TABLE "unrecognized_tasks" (
    "id" serial PRIMARY KEY NOT NULL,
    "driver_day_id" integer NOT NULL,
    "day_id" integer NOT NULL,
    "task" text NOT NULL,
    "error_type" "unrecognized_task_error" NOT NULL,
    "source" "driver_day_source" NOT NULL,
    "vehicle_id" integer
);
--> statement-breakpoint

ALTER TABLE "change_days" DROP CONSTRAINT "change_days_leaving_driver_id_users_id_fk";
--> statement-breakpoint

ALTER TABLE "change_days" DROP CONSTRAINT "change_days_taking_driver_id_users_id_fk";
--> statement-breakpoint

DROP INDEX "change_days_day_id_change_id_idx";
--> statement-breakpoint

DROP INDEX "task_days_driver_day_id_task_id_idx";
--> statement-breakpoint

ALTER TABLE "change_days" ADD COLUMN "driver_id" integer NOT NULL;
--> statement-breakpoint

ALTER TABLE "change_days" ADD COLUMN "type" "change_driver_type" NOT NULL;
--> statement-breakpoint

ALTER TABLE "change_days" ADD COLUMN "source" "driver_day_source" NOT NULL;
--> statement-breakpoint

ALTER TABLE "change_days" ADD COLUMN "is_modified" boolean DEFAULT false NOT NULL;
--> statement-breakpoint

ALTER TABLE "task_days" ADD COLUMN "day_id" integer NOT NULL;
--> statement-breakpoint

ALTER TABLE "unrecognized_tasks"
ADD CONSTRAINT "unrecognized_tasks_driver_day_id_driver_days_id_fk"
FOREIGN KEY ("driver_day_id") REFERENCES "public"."driver_days"("id")
ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint

ALTER TABLE "unrecognized_tasks"
ADD CONSTRAINT "unrecognized_tasks_day_id_days_id_fk"
FOREIGN KEY ("day_id") REFERENCES "public"."days"("id")
ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint

ALTER TABLE "unrecognized_tasks"
ADD CONSTRAINT "unrecognized_tasks_vehicle_id_vehicles_id_fk"
FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id")
ON DELETE set null ON UPDATE no action;
--> statement-breakpoint

ALTER TABLE "change_days"
ADD CONSTRAINT "change_days_driver_id_users_id_fk"
FOREIGN KEY ("driver_id") REFERENCES "public"."users"("id")
ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint

ALTER TABLE "task_days"
ADD CONSTRAINT "task_days_day_id_days_id_fk"
FOREIGN KEY ("day_id") REFERENCES "public"."days"("id")
ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint

CREATE UNIQUE INDEX "change_days_day_id_change_id_type_idx"
ON "change_days" USING btree ("day_id", "change_id", "type");
--> statement-breakpoint

CREATE UNIQUE INDEX "task_days_day_id_task_id_idx"
ON "task_days" USING btree ("day_id", "task_id");
--> statement-breakpoint

ALTER TABLE "change_days" DROP COLUMN "leaving_driver_id";
--> statement-breakpoint

ALTER TABLE "change_days" DROP COLUMN "taking_driver_id";
--> statement-breakpoint

ALTER TABLE "change_days" DROP COLUMN "leaving_driver_is_modified";
--> statement-breakpoint

ALTER TABLE "change_days" DROP COLUMN "taking_driver_is_modified";