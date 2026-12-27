ALTER TABLE "game_sessions" ADD COLUMN "anonymized_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "test_submissions" ADD COLUMN "anonymized_at" timestamp with time zone;