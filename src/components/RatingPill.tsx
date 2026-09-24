import type { GameRating } from "@prisma/client";

//Highest to lowest, matching how the grades read - reused by both the
//table's compact RatingSelect and the preview's full RatingReviewEditor so
//the dropdown options are always in the same order.
export const RATING_ORDER: GameRating[] = [
    "A_PLUS", "A", "A_MINUS",
    "B_PLUS", "B", "B_MINUS",
    "C_PLUS", "C", "C_MINUS",
    "D_PLUS", "D", "D_MINUS",
    "F",
];

//Display label per enum value - "A_PLUS" -> "A+", etc. The enum can't use
//"+"/"-" directly (not valid Prisma enum identifiers), so this is the one
//place that translation happens.
export const RATING_LABEL: Record<GameRating, string> = {
    A_PLUS: "A+", A: "A", A_MINUS: "A-",
    B_PLUS: "B+", B: "B", B_MINUS: "B-",
    C_PLUS: "C+", C: "C", C_MINUS: "C-",
    D_PLUS: "D+", D: "D", D_MINUS: "D-",
    F: "F",
};

//Shared between the client-side character counter and the server action's
//own check, so the two never drift apart.
export const MAX_REVIEW_LENGTH = 2000;
