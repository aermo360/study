ALTER TABLE "agency_state" ADD COLUMN "max_per_client" integer DEFAULT 2 NOT NULL;--> statement-breakpoint
ALTER TABLE "agency_state" ADD COLUMN "max_active" integer DEFAULT 2 NOT NULL;--> statement-breakpoint
ALTER TABLE "agency_state" ADD CONSTRAINT "agency_state_per_client" CHECK ("agency_state"."max_per_client" BETWEEN 1 AND 8);--> statement-breakpoint
ALTER TABLE "agency_state" ADD CONSTRAINT "agency_state_active" CHECK ("agency_state"."max_active" BETWEEN 1 AND 4);