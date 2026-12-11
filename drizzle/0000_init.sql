CREATE TYPE "public"."change_type" AS ENUM('a/b', 'b/c');--> statement-breakpoint
CREATE TYPE "public"."day_off_type" AS ENUM('day_off', 'vacation', 'sick_leave');--> statement-breakpoint
CREATE TYPE "public"."day_type" AS ENUM('normal', 'school_break', 'weekend', 'holiday', 'special');--> statement-breakpoint
CREATE TYPE "public"."driver_day_status" AS ENUM('brigade', 'reserve', 'day_off');--> statement-breakpoint
CREATE TYPE "public"."fuel_type" AS ENUM('ON', 'ON Super', 'Electric', 'CNG');--> statement-breakpoint
CREATE TYPE "public"."line_type" AS ENUM('tram', 'city_bus', 'suburban_bus', 'express_bus', 'night_bus', 'special');--> statement-breakpoint
CREATE TYPE "public"."shift_type" AS ENUM('a', 'b', 'c', 'n');--> statement-breakpoint
CREATE TYPE "public"."user_type" AS ENUM('driver');--> statement-breakpoint
CREATE TABLE "brigade_changes" (
	"id" serial PRIMARY KEY NOT NULL,
	"brigade_id" integer NOT NULL,
	"change_type" "change_type" NOT NULL,
	"change_stop" integer NOT NULL,
	"change_direction" integer
);
--> statement-breakpoint
CREATE TABLE "brigades" (
	"id" serial PRIMARY KEY NOT NULL,
	"number" integer NOT NULL,
	"line_id" integer NOT NULL,
	"day_type" "day_type" NOT NULL,
	"schedule_pdf_url" text
);
--> statement-breakpoint
CREATE TABLE "change_days" (
	"id" serial PRIMARY KEY NOT NULL,
	"day_id" integer NOT NULL,
	"change_id" integer NOT NULL,
	"leaving_driver_id" integer,
	"taking_driver_id" integer
);
--> statement-breakpoint
CREATE TABLE "days" (
	"id" serial PRIMARY KEY NOT NULL,
	"month_id" integer NOT NULL,
	"day" integer NOT NULL,
	"day_of_week" integer NOT NULL,
	"day_type" "day_type" NOT NULL,
	CONSTRAINT "days_day_check" CHECK ("days"."day" BETWEEN 1 AND 31),
	CONSTRAINT "days_day_of_week_check" CHECK ("days"."day_of_week" BETWEEN 1 AND 7)
);
--> statement-breakpoint
CREATE TABLE "driver_days_off" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"day_id" integer NOT NULL,
	"type" "day_off_type" NOT NULL
);
--> statement-breakpoint
CREATE TABLE "driver_reserves" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"day_id" integer NOT NULL,
	"start_time" time NOT NULL,
	"end_time" time NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lines" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(100) NOT NULL,
	"type" "line_type" NOT NULL,
	"map_pdf_url" text
);
--> statement-breakpoint
CREATE TABLE "months" (
	"id" serial PRIMARY KEY NOT NULL,
	"month_number" integer NOT NULL,
	"year" integer NOT NULL,
	CONSTRAINT "months_month_number_check" CHECK ("months"."month_number" BETWEEN 1 AND 12)
);
--> statement-breakpoint
CREATE TABLE "stop_variants" (
	"id" serial PRIMARY KEY NOT NULL,
	"stop_id" integer NOT NULL,
	"name" varchar(200) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stops" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(150) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "task_days" (
	"id" serial PRIMARY KEY NOT NULL,
	"day_id" integer NOT NULL,
	"task_id" integer NOT NULL,
	"driver_id" integer,
	"vehicle_id" integer
);
--> statement-breakpoint
CREATE TABLE "tasks" (
	"id" serial PRIMARY KEY NOT NULL,
	"brigade_id" integer NOT NULL,
	"start_time" time NOT NULL,
	"end_time" time NOT NULL,
	"shift_type" "shift_type" NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"number" integer NOT NULL,
	"first_name" varchar(100),
	"last_name" varchar(100),
	"user_type" "user_type" NOT NULL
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
ALTER TABLE "brigade_changes" ADD CONSTRAINT "brigade_changes_brigade_id_brigades_id_fk" FOREIGN KEY ("brigade_id") REFERENCES "public"."brigades"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "brigade_changes" ADD CONSTRAINT "brigade_changes_change_stop_stop_variants_id_fk" FOREIGN KEY ("change_stop") REFERENCES "public"."stop_variants"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "brigade_changes" ADD CONSTRAINT "brigade_changes_change_direction_stops_id_fk" FOREIGN KEY ("change_direction") REFERENCES "public"."stops"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "brigades" ADD CONSTRAINT "brigades_line_id_lines_id_fk" FOREIGN KEY ("line_id") REFERENCES "public"."lines"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "change_days" ADD CONSTRAINT "change_days_day_id_days_id_fk" FOREIGN KEY ("day_id") REFERENCES "public"."days"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "change_days" ADD CONSTRAINT "change_days_change_id_brigade_changes_id_fk" FOREIGN KEY ("change_id") REFERENCES "public"."brigade_changes"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "change_days" ADD CONSTRAINT "change_days_leaving_driver_id_users_id_fk" FOREIGN KEY ("leaving_driver_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "change_days" ADD CONSTRAINT "change_days_taking_driver_id_users_id_fk" FOREIGN KEY ("taking_driver_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "days" ADD CONSTRAINT "days_month_id_months_id_fk" FOREIGN KEY ("month_id") REFERENCES "public"."months"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_days_off" ADD CONSTRAINT "driver_days_off_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_days_off" ADD CONSTRAINT "driver_days_off_day_id_days_id_fk" FOREIGN KEY ("day_id") REFERENCES "public"."days"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_reserves" ADD CONSTRAINT "driver_reserves_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_reserves" ADD CONSTRAINT "driver_reserves_day_id_days_id_fk" FOREIGN KEY ("day_id") REFERENCES "public"."days"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stop_variants" ADD CONSTRAINT "stop_variants_stop_id_stops_id_fk" FOREIGN KEY ("stop_id") REFERENCES "public"."stops"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_days" ADD CONSTRAINT "task_days_day_id_days_id_fk" FOREIGN KEY ("day_id") REFERENCES "public"."days"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_days" ADD CONSTRAINT "task_days_task_id_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_days" ADD CONSTRAINT "task_days_driver_id_users_id_fk" FOREIGN KEY ("driver_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_days" ADD CONSTRAINT "task_days_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_brigade_id_brigades_id_fk" FOREIGN KEY ("brigade_id") REFERENCES "public"."brigades"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "days_month_id_day_idx" ON "days" USING btree ("month_id","day");--> statement-breakpoint
CREATE UNIQUE INDEX "driver_days_off_user_id_day_id_idx" ON "driver_days_off" USING btree ("user_id","day_id");--> statement-breakpoint
CREATE UNIQUE INDEX "driver_reserves_user_id_day_id_idx" ON "driver_reserves" USING btree ("user_id","day_id");--> statement-breakpoint
CREATE UNIQUE INDEX "months_month_number_year_idx" ON "months" USING btree ("month_number","year");--> statement-breakpoint
CREATE UNIQUE INDEX "stop_variants_stop_id_name_idx" ON "stop_variants" USING btree ("stop_id","name");--> statement-breakpoint
CREATE UNIQUE INDEX "users_number_idx" ON "users" USING btree ("number");