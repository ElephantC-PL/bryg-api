CREATE TABLE "task_additional_lines" (
	"id" serial PRIMARY KEY NOT NULL,
	"task_id" integer NOT NULL,
	"line_id" integer NOT NULL,
	CONSTRAINT "task_additional_lines_task_id_line_id_unique" UNIQUE("task_id","line_id")
);
--> statement-breakpoint
ALTER TABLE "task_additional_lines" ADD CONSTRAINT "task_additional_lines_task_id_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_additional_lines" ADD CONSTRAINT "task_additional_lines_line_id_lines_id_fk" FOREIGN KEY ("line_id") REFERENCES "public"."lines"("id") ON DELETE restrict ON UPDATE no action;