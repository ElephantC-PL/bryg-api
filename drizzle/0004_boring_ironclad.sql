CREATE TYPE "public"."day_off_type" AS ENUM('day_off', 'vacation', 'sick_leave');--> statement-breakpoint
CREATE TYPE "public"."driver_day_status" AS ENUM('brigade', 'reserve', 'day_off');--> statement-breakpoint
CREATE TYPE "public"."fuel_type" AS ENUM('ON', 'ON Super', 'Electric', 'CNG');--> statement-breakpoint
CREATE TYPE "public"."shift_type" AS ENUM('a/b', 'a', 'b', 'n');--> statement-breakpoint
CREATE TYPE "public"."user_type" AS ENUM('driver');--> statement-breakpoint
CREATE TABLE "brigade_days" (
	"id" serial PRIMARY KEY NOT NULL,
	"day_id" integer NOT NULL,
	"brigade_id" integer NOT NULL,
	"vehicle_id" integer
);
--> statement-breakpoint
CREATE TABLE "driver_day_brigades" (
	"id" serial PRIMARY KEY NOT NULL,
	"driver_day_id" integer NOT NULL,
	"brigade_day_id" integer NOT NULL,
	"shift_type" "shift_type" NOT NULL
);
--> statement-breakpoint
CREATE TABLE "driver_days" (
	"id" serial PRIMARY KEY NOT NULL,
	"day_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"status" "driver_day_status" NOT NULL
);
--> statement-breakpoint
CREATE TABLE "driver_days_off" (
	"id" serial PRIMARY KEY NOT NULL,
	"driver_day_id" integer NOT NULL,
	"type" "day_off_type" NOT NULL
);
--> statement-breakpoint
CREATE TABLE "driver_reserves" (
	"id" serial PRIMARY KEY NOT NULL,
	"driver_day_id" integer NOT NULL,
	"start_time" time NOT NULL,
	"end_time" time NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vehicles" (
	"id" serial PRIMARY KEY NOT NULL,
	"number" integer NOT NULL,
	"model" varchar(100),
	"fuel_type" "fuel_type",
	"separate_heating_tank" boolean
);
--> statement-breakpoint
ALTER TABLE "tasks" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "tasks" CASCADE;--> statement-breakpoint
ALTER TABLE "drivers" RENAME TO "users";--> statement-breakpoint
ALTER TABLE "brigades" ADD COLUMN "shift_type" "shift_type" NOT NULL;--> statement-breakpoint
ALTER TABLE "brigades" ADD COLUMN "start_time" time NOT NULL;--> statement-breakpoint
ALTER TABLE "brigades" ADD COLUMN "end_time" time NOT NULL;--> statement-breakpoint
ALTER TABLE "brigades" ADD COLUMN "change_time" time;--> statement-breakpoint
ALTER TABLE "brigades" ADD COLUMN "change_stop" integer;--> statement-breakpoint
ALTER TABLE "brigades" ADD COLUMN "change_direction" integer;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "user_type" "user_type" NOT NULL;--> statement-breakpoint
ALTER TABLE "brigade_days" ADD CONSTRAINT "brigade_days_day_id_days_id_fk" FOREIGN KEY ("day_id") REFERENCES "public"."days"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "brigade_days" ADD CONSTRAINT "brigade_days_brigade_id_brigades_id_fk" FOREIGN KEY ("brigade_id") REFERENCES "public"."brigades"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "brigade_days" ADD CONSTRAINT "brigade_days_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_day_brigades" ADD CONSTRAINT "driver_day_brigades_driver_day_id_driver_days_id_fk" FOREIGN KEY ("driver_day_id") REFERENCES "public"."driver_days"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_day_brigades" ADD CONSTRAINT "driver_day_brigades_brigade_day_id_brigade_days_id_fk" FOREIGN KEY ("brigade_day_id") REFERENCES "public"."brigade_days"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_days" ADD CONSTRAINT "driver_days_day_id_days_id_fk" FOREIGN KEY ("day_id") REFERENCES "public"."days"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_days" ADD CONSTRAINT "driver_days_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_days_off" ADD CONSTRAINT "driver_days_off_driver_day_id_driver_days_id_fk" FOREIGN KEY ("driver_day_id") REFERENCES "public"."driver_days"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_reserves" ADD CONSTRAINT "driver_reserves_driver_day_id_driver_days_id_fk" FOREIGN KEY ("driver_day_id") REFERENCES "public"."driver_days"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "brigade_days_day_id_brigade_id_idx" ON "brigade_days" USING btree ("day_id","brigade_id");--> statement-breakpoint
CREATE UNIQUE INDEX "driver_day_brigades_driver_day_brigade_idx" ON "driver_day_brigades" USING btree ("driver_day_id","brigade_day_id");--> statement-breakpoint
CREATE UNIQUE INDEX "driver_day_brigades_brigade_shift_idx" ON "driver_day_brigades" USING btree ("brigade_day_id","shift_type");--> statement-breakpoint
CREATE UNIQUE INDEX "driver_days_day_id_user_id_idx" ON "driver_days" USING btree ("day_id","user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "driver_days_off_driver_day_id_idx" ON "driver_days_off" USING btree ("driver_day_id");--> statement-breakpoint
CREATE UNIQUE INDEX "driver_reserves_driver_day_id_idx" ON "driver_reserves" USING btree ("driver_day_id");--> statement-breakpoint
ALTER TABLE "brigades" ADD CONSTRAINT "brigades_change_stop_stop_variants_id_fk" FOREIGN KEY ("change_stop") REFERENCES "public"."stop_variants"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "brigades" ADD CONSTRAINT "brigades_change_direction_stops_id_fk" FOREIGN KEY ("change_direction") REFERENCES "public"."stops"("id") ON DELETE restrict ON UPDATE no action;