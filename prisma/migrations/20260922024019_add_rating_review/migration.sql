-- CreateEnum
CREATE TYPE "GameRating" AS ENUM ('A_PLUS', 'A', 'A_MINUS', 'B_PLUS', 'B', 'B_MINUS', 'C_PLUS', 'C', 'C_MINUS', 'D_PLUS', 'D', 'D_MINUS', 'F');

-- AlterTable
ALTER TABLE "UserGame" ADD COLUMN     "rating" "GameRating",
ADD COLUMN     "review" TEXT;
