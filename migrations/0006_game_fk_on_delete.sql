ALTER TABLE "game_cards" DROP CONSTRAINT "game_cards_earned_by_game_players_id_fk";
--> statement-breakpoint
ALTER TABLE "game_cards" DROP CONSTRAINT "game_cards_played_by_game_players_id_fk";
--> statement-breakpoint
ALTER TABLE "game_cards" DROP CONSTRAINT "game_cards_target_team_id_game_teams_id_fk";
--> statement-breakpoint
ALTER TABLE "game_players" DROP CONSTRAINT "game_players_team_id_game_teams_id_fk";
--> statement-breakpoint
ALTER TABLE "game_cards" ADD CONSTRAINT "game_cards_earned_by_game_players_id_fk" FOREIGN KEY ("earned_by") REFERENCES "public"."game_players"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_cards" ADD CONSTRAINT "game_cards_played_by_game_players_id_fk" FOREIGN KEY ("played_by") REFERENCES "public"."game_players"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_cards" ADD CONSTRAINT "game_cards_target_team_id_game_teams_id_fk" FOREIGN KEY ("target_team_id") REFERENCES "public"."game_teams"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_players" ADD CONSTRAINT "game_players_team_id_game_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."game_teams"("id") ON DELETE cascade ON UPDATE no action;