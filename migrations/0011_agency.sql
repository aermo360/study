CREATE TABLE "agency_contracts" (
	"id" serial PRIMARY KEY NOT NULL,
	"session_id" integer NOT NULL,
	"team_id" integer NOT NULL,
	"client_id" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"fee" integer NOT NULL,
	"earned" integer DEFAULT 0 NOT NULL,
	"pct" integer,
	"profit" integer DEFAULT 0 NOT NULL,
	"rejected" integer DEFAULT 0 NOT NULL,
	"split" jsonb,
	"retry_ready" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "agency_contracts_status" CHECK ("agency_contracts"."status" IN ('active', 'published', 'dropped')),
	CONSTRAINT "agency_contracts_fee" CHECK ("agency_contracts"."fee" BETWEEN 0 AND 100000)
);
--> statement-breakpoint
CREATE TABLE "agency_purchases" (
	"id" serial PRIMARY KEY NOT NULL,
	"session_id" integer NOT NULL,
	"team_id" integer NOT NULL,
	"contract_id" integer,
	"kind" text NOT NULL,
	"cost" integer NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "agency_purchases_kind" CHECK ("agency_purchases"."kind" IN ('strategist', 'retry', 'research'))
);
--> statement-breakpoint
CREATE TABLE "agency_state" (
	"session_id" integer PRIMARY KEY NOT NULL,
	"forced_round" integer,
	"crisis_event" text,
	"rev" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "agency_state_round" CHECK ("agency_state"."forced_round" IS NULL OR "agency_state"."forced_round" BETWEEN 1 AND 4)
);
--> statement-breakpoint
ALTER TABLE "game_sessions" DROP CONSTRAINT "game_sessions_game";--> statement-breakpoint
ALTER TABLE "ad_campaigns" ADD COLUMN "contract_id" integer;--> statement-breakpoint
ALTER TABLE "ad_campaigns" ADD COLUMN "holder_player_id" integer;--> statement-breakpoint
ALTER TABLE "ad_campaigns" ADD COLUMN "holder_seen_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "agency_contracts" ADD CONSTRAINT "agency_contracts_session_id_game_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."game_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agency_contracts" ADD CONSTRAINT "agency_contracts_team_id_game_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."game_teams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agency_purchases" ADD CONSTRAINT "agency_purchases_session_id_game_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."game_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agency_purchases" ADD CONSTRAINT "agency_purchases_team_id_game_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."game_teams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agency_purchases" ADD CONSTRAINT "agency_purchases_contract_id_agency_contracts_id_fk" FOREIGN KEY ("contract_id") REFERENCES "public"."agency_contracts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agency_state" ADD CONSTRAINT "agency_state_session_id_game_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."game_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "agency_contracts_team_client_idx" ON "agency_contracts" USING btree ("team_id","client_id");--> statement-breakpoint
CREATE INDEX "agency_contracts_session_idx" ON "agency_contracts" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "agency_purchases_team_idx" ON "agency_purchases" USING btree ("team_id");--> statement-breakpoint
ALTER TABLE "ad_campaigns" ADD CONSTRAINT "ad_campaigns_contract_id_agency_contracts_id_fk" FOREIGN KEY ("contract_id") REFERENCES "public"."agency_contracts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ad_campaigns" ADD CONSTRAINT "ad_campaigns_holder_player_id_game_players_id_fk" FOREIGN KEY ("holder_player_id") REFERENCES "public"."game_players"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "ad_campaigns_contract_scenario_idx" ON "ad_campaigns" USING btree ("contract_id","scenario_id");--> statement-breakpoint
ALTER TABLE "game_sessions" ADD CONSTRAINT "game_sessions_game" CHECK ("game_sessions"."game" IN ('html', 'seo', 'ads', 'agencje'));