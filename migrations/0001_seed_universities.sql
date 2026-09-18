-- Uczelnie są stałym słownikiem (lib/universities.ts); stawki dodaje użytkownik w panelu.
INSERT INTO "universities" ("code", "name") VALUES
  ('wsb', 'Uniwersytet WSB Merito'),
  ('dsw', 'Dolnośląska Szkoła Wyższa'),
  ('pwr', 'Politechnika Wrocławska')
ON CONFLICT ("code") DO NOTHING;
