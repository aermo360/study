CREATE TYPE "public"."game_answer_status" AS ENUM('open', 'solved', 'failed');--> statement-breakpoint
CREATE TYPE "public"."game_card_kind" AS ENUM('important', 'comic', 'y1999', 'reverse', 'cookies', 'shield');--> statement-breakpoint
CREATE TYPE "public"."game_status" AS ENUM('lobby', 'running', 'paused', 'finished');--> statement-breakpoint
CREATE TABLE "game_answers" (
	"id" serial PRIMARY KEY NOT NULL,
	"player_id" integer NOT NULL,
	"task_id" text NOT NULL,
	"status" "game_answer_status" DEFAULT 'open' NOT NULL,
	"is_rematch" boolean DEFAULT false NOT NULL,
	"due_after" integer,
	"attempts" integer DEFAULT 0 NOT NULL,
	"hints_used" integer DEFAULT 0 NOT NULL,
	"solution_shown" boolean DEFAULT false NOT NULL,
	"points" integer DEFAULT 0 NOT NULL,
	"score" integer,
	"last_code" text,
	"skipped_at" timestamp with time zone,
	"finished_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "game_answers_hints" CHECK ("game_answers"."hints_used" BETWEEN 0 AND 2)
);
--> statement-breakpoint
CREATE TABLE "game_cards" (
	"id" serial PRIMARY KEY NOT NULL,
	"team_id" integer NOT NULL,
	"kind" "game_card_kind" NOT NULL,
	"earned_by" integer,
	"earned_at" timestamp with time zone DEFAULT now() NOT NULL,
	"played_by" integer,
	"played_at" timestamp with time zone,
	"target_team_id" integer,
	"effect_until" timestamp with time zone,
	"blocked" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "game_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"session_id" integer NOT NULL,
	"kind" text NOT NULL,
	"team_id" integer,
	"player_id" integer,
	"message" text NOT NULL,
	"team_only" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "game_players" (
	"id" serial PRIMARY KEY NOT NULL,
	"session_id" integer NOT NULL,
	"team_id" integer NOT NULL,
	"nickname" text NOT NULL,
	"emoji" text NOT NULL,
	"token_hash" text NOT NULL,
	"pin_hash" text NOT NULL,
	"boost_pending" boolean DEFAULT false NOT NULL,
	"kicked" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "game_sessions" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"title" text NOT NULL,
	"group_id" integer,
	"status" "game_status" DEFAULT 'lobby' NOT NULL,
	"duration_min" integer DEFAULT 90 NOT NULL,
	"max_team_size" integer DEFAULT 4 NOT NULL,
	"cards_enabled" boolean DEFAULT true NOT NULL,
	"started_at" timestamp with time zone,
	"ends_at" timestamp with time zone,
	"paused_remaining_s" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "game_sessions_duration" CHECK ("game_sessions"."duration_min" BETWEEN 5 AND 240),
	CONSTRAINT "game_sessions_team_size" CHECK ("game_sessions"."max_team_size" BETWEEN 1 AND 12)
);
--> statement-breakpoint
CREATE TABLE "game_teams" (
	"id" serial PRIMARY KEY NOT NULL,
	"session_id" integer NOT NULL,
	"name" text NOT NULL,
	"emoji" text NOT NULL,
	"position" integer NOT NULL,
	"shielded" boolean DEFAULT false NOT NULL,
	"last_hit_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "game_answers" ADD CONSTRAINT "game_answers_player_id_game_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."game_players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_cards" ADD CONSTRAINT "game_cards_team_id_game_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."game_teams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_cards" ADD CONSTRAINT "game_cards_earned_by_game_players_id_fk" FOREIGN KEY ("earned_by") REFERENCES "public"."game_players"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_cards" ADD CONSTRAINT "game_cards_played_by_game_players_id_fk" FOREIGN KEY ("played_by") REFERENCES "public"."game_players"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_cards" ADD CONSTRAINT "game_cards_target_team_id_game_teams_id_fk" FOREIGN KEY ("target_team_id") REFERENCES "public"."game_teams"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_events" ADD CONSTRAINT "game_events_session_id_game_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."game_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_events" ADD CONSTRAINT "game_events_team_id_game_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."game_teams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_events" ADD CONSTRAINT "game_events_player_id_game_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."game_players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_players" ADD CONSTRAINT "game_players_session_id_game_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."game_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_players" ADD CONSTRAINT "game_players_team_id_game_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."game_teams"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_sessions" ADD CONSTRAINT "game_sessions_group_id_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."groups"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_teams" ADD CONSTRAINT "game_teams_session_id_game_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."game_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "game_answers_player_task_idx" ON "game_answers" USING btree ("player_id","task_id");--> statement-breakpoint
CREATE INDEX "game_cards_team_idx" ON "game_cards" USING btree ("team_id");--> statement-breakpoint
CREATE INDEX "game_events_session_idx" ON "game_events" USING btree ("session_id","id");--> statement-breakpoint
CREATE UNIQUE INDEX "game_players_nick_idx" ON "game_players" USING btree ("session_id",lower("nickname"));--> statement-breakpoint
CREATE INDEX "game_players_team_idx" ON "game_players" USING btree ("team_id");--> statement-breakpoint
CREATE UNIQUE INDEX "game_sessions_code_idx" ON "game_sessions" USING btree ("code");--> statement-breakpoint
CREATE INDEX "game_teams_session_idx" ON "game_teams" USING btree ("session_id","position");