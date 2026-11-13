CREATE TABLE "ad_campaigns" (
	"id" serial PRIMARY KEY NOT NULL,
	"session_id" integer NOT NULL,
	"player_id" integer NOT NULL,
	"scenario_id" text NOT NULL,
	"platform" text NOT NULL,
	"draft" jsonb NOT NULL,
	"revision" integer DEFAULT 0 NOT NULL,
	"published" jsonb,
	"published_at" timestamp with time zone,
	"publishes" integer DEFAULT 0 NOT NULL,
	"grade" jsonb,
	"day" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ad_campaigns_platform" CHECK ("ad_campaigns"."platform" IN ('meta', 'tiktok', 'google', 'reddit')),
	CONSTRAINT "ad_campaigns_day" CHECK ("ad_campaigns"."day" BETWEEN 0 AND 30)
);
--> statement-breakpoint
CREATE TABLE "ad_decisions" (
	"id" serial PRIMARY KEY NOT NULL,
	"campaign_id" integer NOT NULL,
	"day" integer NOT NULL,
	"payload" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ad_session_config" (
	"session_id" integer PRIMARY KEY NOT NULL,
	"scenarios" text[] DEFAULT '{}'::text[] NOT NULL,
	"pacing" text DEFAULT 'lecturer' NOT NULL,
	"sim_day" integer DEFAULT 0 NOT NULL,
	"rev" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ad_session_config_pacing" CHECK ("ad_session_config"."pacing" IN ('self', 'lecturer')),
	CONSTRAINT "ad_session_config_day" CHECK ("ad_session_config"."sim_day" BETWEEN 0 AND 30)
);
--> statement-breakpoint
ALTER TABLE "game_sessions" DROP CONSTRAINT "game_sessions_game";--> statement-breakpoint
ALTER TABLE "ad_campaigns" ADD CONSTRAINT "ad_campaigns_session_id_game_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."game_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ad_campaigns" ADD CONSTRAINT "ad_campaigns_player_id_game_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."game_players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ad_decisions" ADD CONSTRAINT "ad_decisions_campaign_id_ad_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."ad_campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ad_session_config" ADD CONSTRAINT "ad_session_config_session_id_game_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."game_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "ad_campaigns_player_scenario_idx" ON "ad_campaigns" USING btree ("player_id","scenario_id");--> statement-breakpoint
CREATE INDEX "ad_campaigns_session_idx" ON "ad_campaigns" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "ad_decisions_campaign_idx" ON "ad_decisions" USING btree ("campaign_id","day");--> statement-breakpoint
ALTER TABLE "game_sessions" ADD CONSTRAINT "game_sessions_game" CHECK ("game_sessions"."game" IN ('html', 'seo', 'ads'));