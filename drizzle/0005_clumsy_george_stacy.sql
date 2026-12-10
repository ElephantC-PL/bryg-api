CREATE TABLE "brigade_changes" (
	"id" serial PRIMARY KEY NOT NULL,
	"brigade_id" integer NOT NULL,
	"change_number" integer NOT NULL,
	"change_time" time NOT NULL,
	"change_stop" integer NOT NULL,
	"change_direction" integer,
	CONSTRAINT "brigade_changes_change_number_check" CHECK ("brigade_changes"."change_number" BETWEEN 1 AND 2)
);
--> statement-breakpoint
ALTER TABLE "brigades" DROP CONSTRAINT "brigades_change_stop_stop_variants_id_fk";
--> statement-breakpoint
ALTER TABLE "brigades" DROP CONSTRAINT "brigades_change_direction_stops_id_fk";
--> statement-breakpoint
ALTER TABLE "brigades" ALTER COLUMN "shift_type" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "driver_day_brigades" ALTER COLUMN "shift_type" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "public"."shift_type";--> statement-breakpoint
CREATE TYPE "public"."shift_type" AS ENUM('a', 'b', 'c', 'n', 'a/b', 'a/b/c');--> statement-breakpoint
ALTER TABLE "brigades" ALTER COLUMN "shift_type" SET DATA TYPE "public"."shift_type" USING "shift_type"::"public"."shift_type";--> statement-breakpoint
ALTER TABLE "driver_day_brigades" ALTER COLUMN "shift_type" SET DATA TYPE "public"."shift_type" USING "shift_type"::"public"."shift_type";--> statement-breakpoint
ALTER TABLE "brigade_changes" ADD CONSTRAINT "brigade_changes_brigade_id_brigades_id_fk" FOREIGN KEY ("brigade_id") REFERENCES "public"."brigades"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "brigade_changes" ADD CONSTRAINT "brigade_changes_change_stop_stop_variants_id_fk" FOREIGN KEY ("change_stop") REFERENCES "public"."stop_variants"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "brigade_changes" ADD CONSTRAINT "brigade_changes_change_direction_stops_id_fk" FOREIGN KEY ("change_direction") REFERENCES "public"."stops"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "brigade_changes_brigade_id_change_number_idx" ON "brigade_changes" USING btree ("brigade_id","change_number");--> statement-breakpoint
CREATE UNIQUE INDEX "users_number_idx" ON "users" USING btree ("number");--> statement-breakpoint
ALTER TABLE "brigades" DROP COLUMN "change_time";--> statement-breakpoint
ALTER TABLE "brigades" DROP COLUMN "change_stop";--> statement-breakpoint
ALTER TABLE "brigades" DROP COLUMN "change_direction";