CREATE TABLE "content_session_config" (
	"session_id" integer PRIMARY KEY NOT NULL,
	"scenarios" text[] DEFAULT '{}'::text[] NOT NULL,
	"rev" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "content_workspaces" (
	"id" serial PRIMARY KEY NOT NULL,
	"session_id" integer NOT NULL,
	"player_id" integer NOT NULL,
	"scenario_id" text NOT NULL,
	"draft" jsonb NOT NULL,
	"revision" integer DEFAULT 0 NOT NULL,
	"versions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"publishes" integer DEFAULT 0 NOT NULL,
	"grade" jsonb,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "game_sessions" DROP CONSTRAINT "game_sessions_game";--> statement-breakpoint
ALTER TABLE "content_session_config" ADD CONSTRAINT "content_session_config_session_id_game_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."game_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_workspaces" ADD CONSTRAINT "content_workspaces_session_id_game_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."game_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_workspaces" ADD CONSTRAINT "content_workspaces_player_id_game_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."game_players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "content_workspaces_player_scenario_idx" ON "content_workspaces" USING btree ("player_id","scenario_id");--> statement-breakpoint
CREATE INDEX "content_workspaces_session_idx" ON "content_workspaces" USING btree ("session_id");--> statement-breakpoint
ALTER TABLE "game_sessions" ADD CONSTRAINT "game_sessions_game" CHECK ("game_sessions"."game" IN ('html', 'seo', 'ads', 'agencje', 'gtm', 'auto', 'content'));