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
CREATE TABLE "drivers" (
	"id" serial PRIMARY KEY NOT NULL,
	"number" integer NOT NULL,
	"first_name" varchar(100),
	"last_name" varchar(100)
);
--> statement-breakpoint
CREATE TABLE "months" (
	"id" serial PRIMARY KEY NOT NULL,
	"month_number" integer NOT NULL,
	"year" integer NOT NULL,
	CONSTRAINT "months_month_number_check" CHECK ("months"."month_number" BETWEEN 1 AND 12)
);
--> statement-breakpoint
ALTER TABLE "brigades" ALTER COLUMN "day_type" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "days" ALTER COLUMN "day_type" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "public"."day_type";--> statement-breakpoint
CREATE TYPE "public"."day_type" AS ENUM('normalny', 'ferie', 'weekend', 'święta', 'specjalny');--> statement-breakpoint
ALTER TABLE "brigades" ALTER COLUMN "day_type" SET DATA TYPE "public"."day_type" USING "day_type"::"public"."day_type";--> statement-breakpoint
ALTER TABLE "days" ALTER COLUMN "day_type" SET DATA TYPE "public"."day_type" USING "day_type"::"public"."day_type";--> statement-breakpoint
ALTER TABLE "days" ADD CONSTRAINT "days_month_id_months_id_fk" FOREIGN KEY ("month_id") REFERENCES "public"."months"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "days_month_id_day_idx" ON "days" USING btree ("month_id","day");--> statement-breakpoint
CREATE UNIQUE INDEX "months_month_number_year_idx" ON "months" USING btree ("month_number","year");