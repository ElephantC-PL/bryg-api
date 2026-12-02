CREATE TYPE "public"."day_type" AS ENUM('tydzien', 'swieto', 'ferie');--> statement-breakpoint
CREATE TABLE "brigades" (
	"id" serial PRIMARY KEY NOT NULL,
	"line_id" integer NOT NULL,
	"schedule_pdf_url" text,
	"number" integer NOT NULL,
	"day_type" "day_type" NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lines" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(100) NOT NULL,
	"map_pdf_url" text
);
--> statement-breakpoint
CREATE TABLE "tasks" (
	"id" serial PRIMARY KEY NOT NULL,
	"brigade_id" integer NOT NULL,
	"start_time" time NOT NULL,
	"end_time" time NOT NULL,
	"start_stop" varchar(150) NOT NULL,
	"start_direction" varchar(150) NOT NULL,
	"end_stop" varchar(150) NOT NULL,
	"end_direction" varchar(150) NOT NULL
);
--> statement-breakpoint
ALTER TABLE "brigades" ADD CONSTRAINT "brigades_line_id_lines_id_fk" FOREIGN KEY ("line_id") REFERENCES "public"."lines"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_brigade_id_brigades_id_fk" FOREIGN KEY ("brigade_id") REFERENCES "public"."brigades"("id") ON DELETE cascade ON UPDATE no action;