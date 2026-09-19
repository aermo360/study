-- Istniejące przedmioty: uczelnia z grup, jeśli wszystkie grupy przedmiotu są na jednej uczelni.
UPDATE "courses" AS c
SET "university_code" = g.code
FROM (
  SELECT "course_id", MIN("university_code") AS code
  FROM "groups"
  GROUP BY "course_id"
  HAVING COUNT(DISTINCT "university_code") = 1
) AS g
WHERE c."id" = g."course_id" AND c."university_code" IS NULL;
