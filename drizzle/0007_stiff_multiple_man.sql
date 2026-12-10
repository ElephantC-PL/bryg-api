ALTER TABLE "lines" ALTER COLUMN "type" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "public"."line_type";--> statement-breakpoint
CREATE TYPE "public"."line_type" AS ENUM('tram', 'city_bus', 'suburban_bus', 'express_bus', 'night_bus', 'special');--> statement-breakpoint
ALTER TABLE "lines" ALTER COLUMN "type" SET DATA TYPE "public"."line_type" USING "type"::"public"."line_type";