/*
  Warnings:

  - The values [FINISHED,DROPPED] on the enum `GameStatus` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
-- Existing FINISHED rows map to COMPLETED (its replacement) and any DROPPED
-- rows map to BACKLOG (DROPPED has no equivalent in the new 4-status set).
BEGIN;
CREATE TYPE "GameStatus_new" AS ENUM ('BACKLOG', 'PLAYING', 'COMPLETED', 'PLATINUMED');
ALTER TABLE "public"."UserGame" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "UserGame" ALTER COLUMN "status" TYPE "GameStatus_new" USING (
  (CASE "status"::text
    WHEN 'FINISHED' THEN 'COMPLETED'
    WHEN 'DROPPED' THEN 'BACKLOG'
    ELSE "status"::text
  END)::"GameStatus_new"
);
ALTER TABLE "Activity" ALTER COLUMN "status" TYPE "GameStatus_new" USING (
  (CASE "status"::text
    WHEN 'FINISHED' THEN 'COMPLETED'
    WHEN 'DROPPED' THEN 'BACKLOG'
    ELSE "status"::text
  END)::"GameStatus_new"
);
ALTER TYPE "GameStatus" RENAME TO "GameStatus_old";
ALTER TYPE "GameStatus_new" RENAME TO "GameStatus";
DROP TYPE "public"."GameStatus_old";
ALTER TABLE "UserGame" ALTER COLUMN "status" SET DEFAULT 'BACKLOG';
COMMIT;

-- AlterTable
ALTER TABLE "UserGame" ADD COLUMN     "dateFinished" TIMESTAMP(3),
ADD COLUMN     "dateStarted" TIMESTAMP(3);
