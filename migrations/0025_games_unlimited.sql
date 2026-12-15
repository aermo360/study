-- Gry nie kończą się same (0.87.0). Trwające i czekające gry (poza „Wojną agencji”, gdzie czas to tempo rund)
-- dostają „bez limitu”: duration_min 0 i koniec za 10 lat (UNLIMITED_S w lib/game/clock.ts).
-- Gry, którym czas już minął, ale nikt nie kliknął „Koniec”, wracają do działania. Gier zakończonych przez prowadzącego nie ruszamy.
UPDATE "game_sessions"
SET "duration_min" = 0,
    "ends_at" = CASE WHEN "status" = 'running' THEN now() + interval '3650 days' ELSE "ends_at" END,
    "paused_remaining_s" = CASE WHEN "status" = 'paused' THEN 315360000 ELSE "paused_remaining_s" END
WHERE "game" <> 'agencje' AND "status" IN ('lobby', 'running', 'paused') AND "duration_min" <> 0;
