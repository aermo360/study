CREATE INDEX "agency_purchases_contract_idx" ON "agency_purchases" USING btree ("contract_id");--> statement-breakpoint
CREATE INDEX "game_events_player_idx" ON "game_events" USING btree ("player_id");--> statement-breakpoint
CREATE INDEX "game_messages_player_idx" ON "game_messages" USING btree ("player_id");--> statement-breakpoint
CREATE INDEX "game_sessions_owner_idx" ON "game_sessions" USING btree ("owner_id");