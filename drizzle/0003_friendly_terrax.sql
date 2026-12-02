ALTER TABLE "brigades" ALTER COLUMN "day_type" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "days" ALTER COLUMN "day_type" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "public"."day_type";--> statement-breakpoint
CREATE TYPE "public"."day_type" AS ENUM('normal', 'school_break', 'weekend', 'holiday', 'special');--> statement-breakpoint
ALTER TABLE "brigades" ALTER COLUMN "day_type" SET DATA TYPE "public"."day_type" USING "day_type"::"public"."day_type";--> statement-breakpoint
ALTER TABLE "days" ALTER COLUMN "day_type" SET DATA TYPE "public"."day_type" USING "day_type"::"public"."day_type";