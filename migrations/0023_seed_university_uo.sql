-- Uniwersytet Opolski w słowniku uczelni (lib/universities.ts): skórka prezentacji „uo” i grupy/stawki na UO.
INSERT INTO "universities" ("code", "name") VALUES ('uo', 'Uniwersytet Opolski')
ON CONFLICT ("code") DO NOTHING;
