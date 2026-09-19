DROP INDEX "sessions_group_starts_idx";--> statement-breakpoint
CREATE UNIQUE INDEX "sessions_group_starts_uq" ON "sessions" USING btree ("group_id","starts_at");