"use client";

import { useState } from "react";
import type { GameRating } from "@prisma/client";
import { RatingReviewEditor } from "./RatingReviewEditor";

//Library table's Review column - a truncated one-line preview that opens the
//full RatingReviewEditor (the same one GamePreviewModal already uses) in a
//modal, rather than a popover. A popover anchored inside a table cell would
//get clipped by .lib-table-wrap's own overflow:auto (the same class of bug
//the grid's status/rating menus had before they were made scroll-container-
//aware) - a modal sidesteps that entirely, and matches the app's existing
//.modal-overlay/.modal-panel pattern (ConfirmDialog, GamePreviewModal).
export function ReviewCell({
    userGameId,
    title,
    rating,
    review,
    onChange,
}: {
    userGameId: string;
    title: string;
    rating: GameRating | null;
    review: string | null;
    onChange: (patch: { rating: GameRating | null; review: string | null }) => void;
}) {
    const [open, setOpen] = useState(false);

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                className="lib-table-review-btn"
                title={review ? "View or edit your review" : "Add a review"}
            >
                {review || <span style={{ color: "var(--muted-2)" }}>No review</span>}
            </button>

            {open && (
                <div className="modal-overlay" onClick={() => setOpen(false)}>
                    <div className="modal-panel max-w-md" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-between p-4" style={{ borderBottom: "1px solid var(--border)" }}>
                            <h2 className="text-base font-semibold truncate pr-4">{title}</h2>
                            <button type="button" className="btn-text shrink-0" onClick={() => setOpen(false)}>Close</button>
                        </div>
                        <div className="p-4">
                            <RatingReviewEditor
                                userGameId={userGameId}
                                rating={rating}
                                review={review}
                                onChange={(patch) => {
                                    onChange(patch);
                                    setOpen(false);
                                }}
                            />
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
