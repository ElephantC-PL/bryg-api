CREATE UNIQUE INDEX "brigades_line_day_number_idx" ON "brigades" USING btree ("line_id","day_type","number");--> statement-breakpoint
CREATE UNIQUE INDEX "change_days_day_id_change_id_idx" ON "change_days" USING btree ("day_id","change_id");--> statement-breakpoint
CREATE UNIQUE INDEX "lines_name_idx" ON "lines" USING btree ("name");--> statement-breakpoint
CREATE UNIQUE INDEX "task_days_day_id_task_id_idx" ON "task_days" USING btree ("day_id","task_id");--> statement-breakpoint
CREATE UNIQUE INDEX "vehicles_number_idx" ON "vehicles" USING btree ("number");