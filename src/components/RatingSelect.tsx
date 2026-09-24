"use client";

import { useState, useTransition } from "react";
import type { GameRating } from "@prisma/client";
import { updateUserGameReviewAndRating } from "@/app/actions/library";
import { useLibraryActionsContext } from "@/lib/workspaceActions";
import { RATING_LABEL, RATING_ORDER } from "./RatingPill";

//Compact, table-friendly rating control - just the grade, no review text (the
//full editor with a review textarea lives in GamePreviewModal, see
//RatingReviewEditor). Shares the same server action as that editor, but
//always passes the row's current review straight through unchanged, so a
//quick rating change from the table never clobbers a review written elsewhere.
export function RatingSelect({
    userGameId,
    rating,
    review,
    onRatingChange,
}: {
    userGameId: string;
    rating: GameRating | null;
    review: string | null;
    onRatingChange: (rating: GameRating | null) => void;
}) {
    const [saving, setSaving] = useState(false);
    const [, startTransition] = useTransition();
    //No Provider (every route but the guest workspace) -> today's exact
    //behaviour, unchanged.
    const ctx = useLibraryActionsContext();
    const persist = ctx?.updateRatingReview ?? updateUserGameReviewAndRating;

    function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
        const value = e.target.value;
        const next = (value === "" ? null : value) as GameRating | null;
        const prev = rating;

        onRatingChange(next); //optimistic
        setSaving(true);
        startTransition(async () => {
            try {
                await persist(userGameId, review, next);
            } catch {
                onRatingChange(prev); //revert on failure
            } finally {
                setSaving(false);
            }
        });
    }

    return (
        <select
            value={rating ?? ""}
            onChange={handleChange}
            disabled={saving}
            className="select-field py-1.5 text-xs"
            aria-label="Your rating"
        >
            <option value="">—</option>
            {RATING_ORDER.map((r) => (
                <option key={r} value={r}>{RATING_LABEL[r]}</option>
            ))}
        </select>
    );
}
