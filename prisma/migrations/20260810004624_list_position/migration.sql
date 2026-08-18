-- AlterTable
ALTER TABLE "List" ADD COLUMN "position" INTEGER NOT NULL DEFAULT 0;

-- Backfill: preserve each user's current display order (updatedAt desc, the
-- existing sort on /lists) as the starting drag position, so nothing visually
-- jumps around the first time this ships.
WITH ranked AS (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY "userId" ORDER BY "updatedAt" DESC) - 1 AS rn
  FROM "List"
)
UPDATE "List" AS l
SET "position" = ranked.rn
FROM ranked
WHERE l.id = ranked.id;
