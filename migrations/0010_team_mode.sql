ALTER TABLE "game_sessions" ADD COLUMN "team_mode" text DEFAULT 'fixed' NOT NULL;--> statement-breakpoint
ALTER TABLE "game_sessions" ADD COLUMN "max_teams" integer DEFAULT 8 NOT NULL;--> statement-breakpoint
ALTER TABLE "game_teams" ADD COLUMN "self_made" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "game_sessions" ADD CONSTRAINT "game_sessions_team_mode" CHECK ("game_sessions"."team_mode" IN ('fixed', 'open'));--> statement-breakpoint
ALTER TABLE "game_sessions" ADD CONSTRAINT "game_sessions_max_teams" CHECK ("game_sessions"."max_teams" BETWEEN 1 AND 12);