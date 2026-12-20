CREATE TABLE "clarity_plays" (
	"id" serial PRIMARY KEY NOT NULL,
	"session_id" integer NOT NULL,
	"player_id" integer NOT NULL,
	"round_id" text NOT NULL,
	"state" jsonb NOT NULL,
	"finished_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "clarity_session_config" (
	"session_id" integer PRIMARY KEY NOT NULL,
	"rounds" text[] DEFAULT '{}'::text[] NOT NULL,
	"unlocked" integer DEFAULT 1 NOT NULL,
	"revealed" text,
	"rev" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "game_sessions" DROP CONSTRAINT "game_sessions_game";--> statement-breakpoint
ALTER TABLE "clarity_plays" ADD CONSTRAINT "clarity_plays_session_id_game_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."game_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clarity_plays" ADD CONSTRAINT "clarity_plays_player_id_game_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."game_players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clarity_session_config" ADD CONSTRAINT "clarity_session_config_session_id_game_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."game_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "clarity_plays_player_round_idx" ON "clarity_plays" USING btree ("player_id","round_id");--> statement-breakpoint
CREATE INDEX "clarity_plays_session_idx" ON "clarity_plays" USING btree ("session_id");--> statement-breakpoint
ALTER TABLE "game_sessions" ADD CONSTRAINT "game_sessions_game" CHECK ("game_sessions"."game" IN ('html', 'seo', 'ads', 'agencje', 'gtm', 'auto', 'content', 'abtest', 'clarity'));