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
ALTER TABLE "tasks"
ALTER COLUMN "start_stop" SET DATA TYPE integer
USING "start_stop"::integer;
--> statement-breakpoint

ALTER TABLE "tasks"
ALTER COLUMN "start_direction" SET DATA TYPE integer
USING "start_direction"::integer;
--> statement-breakpoint

ALTER TABLE "tasks"
ALTER COLUMN "end_stop" SET DATA TYPE integer
USING "end_stop"::integer;
--> statement-breakpoint

ALTER TABLE "tasks"
ALTER COLUMN "end_direction" SET DATA TYPE integer
USING "end_direction"::integer;
--> statement-breakpoint
ALTER TABLE "stop_variants" ADD CONSTRAINT "stop_variants_stop_id_stops_id_fk" FOREIGN KEY ("stop_id") REFERENCES "public"."stops"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "stop_variants_stop_id_name_idx" ON "stop_variants" USING btree ("stop_id","name");--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_start_stop_stop_variants_id_fk" FOREIGN KEY ("start_stop") REFERENCES "public"."stop_variants"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_start_direction_stops_id_fk" FOREIGN KEY ("start_direction") REFERENCES "public"."stops"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_end_stop_stop_variants_id_fk" FOREIGN KEY ("end_stop") REFERENCES "public"."stop_variants"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_end_direction_stops_id_fk" FOREIGN KEY ("end_direction") REFERENCES "public"."stops"("id") ON DELETE restrict ON UPDATE no action;