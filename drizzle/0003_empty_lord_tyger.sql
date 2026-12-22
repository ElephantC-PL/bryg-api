CREATE TABLE "brigade_additional_lines" (
	"id" serial PRIMARY KEY NOT NULL,
	"brigade_id" integer NOT NULL,
	"line_id" integer NOT NULL,
	CONSTRAINT "brigade_additional_lines_brigade_id_line_id_unique" UNIQUE("brigade_id","line_id")
);
--> statement-breakpoint
ALTER TABLE "brigade_additional_lines" ADD CONSTRAINT "brigade_additional_lines_brigade_id_brigades_id_fk" FOREIGN KEY ("brigade_id") REFERENCES "public"."brigades"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "brigade_additional_lines" ADD CONSTRAINT "brigade_additional_lines_line_id_lines_id_fk" FOREIGN KEY ("line_id") REFERENCES "public"."lines"("id") ON DELETE restrict ON UPDATE no action;    