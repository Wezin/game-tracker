-- AlterEnum
ALTER TYPE "ActivityType" ADD VALUE 'RATING_CHANGE';

-- AlterTable
ALTER TABLE "Activity" ADD COLUMN     "rating" "GameRating";
