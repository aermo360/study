-- Istniejące gry należą do właściciela aplikacji (id 1): kolumna z domyślnym 1, potem domyślna wartość zdjęta.
ALTER TABLE "game_sessions" ADD COLUMN "owner_id" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "game_sessions" ALTER COLUMN "owner_id" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "can_games" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "game_sessions" ADD CONSTRAINT "game_sessions_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
