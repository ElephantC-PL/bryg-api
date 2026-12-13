ALTER TABLE "change_days" ADD COLUMN "leaving_driver_is_modified" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "change_days" ADD COLUMN "taking_driver_is_modified" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "driver_days_off" ADD COLUMN "is_modified" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "driver_reserves" ADD COLUMN "shift_type" "shift_type";--> statement-breakpoint
ALTER TABLE "driver_reserves" ADD COLUMN "is_modified" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "task_days" ADD COLUMN "is_modified" boolean DEFAULT false NOT NULL;