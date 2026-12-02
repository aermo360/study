CREATE TABLE "auto_session_config" (
	"session_id" integer PRIMARY KEY NOT NULL,
	"scenarios" text[] DEFAULT '{}'::text[] NOT NULL,
	"rev" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "auto_workspaces" (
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
ALTER TABLE "auto_session_config" ADD CONSTRAINT "auto_session_config_session_id_game_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."game_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auto_workspaces" ADD CONSTRAINT "auto_workspaces_session_id_game_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."game_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auto_workspaces" ADD CONSTRAINT "auto_workspaces_player_id_game_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."game_players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "auto_workspaces_player_scenario_idx" ON "auto_workspaces" USING btree ("player_id","scenario_id");--> statement-breakpoint
CREATE INDEX "auto_workspaces_session_idx" ON "auto_workspaces" USING btree ("session_id");--> statement-breakpoint
ALTER TABLE "game_sessions" ADD CONSTRAINT "game_sessions_game" CHECK ("game_sessions"."game" IN ('html', 'seo', 'ads', 'agencje', 'gtm', 'auto'));