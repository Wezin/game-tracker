"use client";

import { useState } from "react";
import type { GameRating } from "@prisma/client";
import { updateUserGameReviewAndRating } from "@/app/actions/library";
import { useLibraryActionsContext } from "@/lib/workspaceActions";
import { MAX_REVIEW_LENGTH, RATING_LABEL, RATING_ORDER } from "./RatingPill";

//Full rating+review editor for the Game Preview - the table's RatingSelect
//only ever touches the grade, but the server action always writes both
//fields together, so this is one explicit-Save form rather than two
//separately-autosaving fields (autosaving the textarea on every keystroke/blur
//would also have to keep re-sending whatever grade is currently selected,
//which is more moving parts than this needs).
export function RatingReviewEditor({
    userGameId,
    rating,
    review,
    onChange,
}: {
    userGameId: string;
    rating: GameRating | null;
    review: string | null;
    onChange: (patch: { rating: GameRating | null; review: string | null }) => void;
}) {
    const [ratingDraft, setRatingDraft] = useState<GameRating | "">(rating ?? "");
    const [reviewDraft, setReviewDraft] = useState(review ?? "");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    //No Provider (every route but the guest workspace) -> today's exact
    //behaviour, unchanged.
    const ctx = useLibraryActionsContext();
    const persist = ctx?.updateRatingReview ?? updateUserGameReviewAndRating;

    const dirty = ratingDraft !== (rating ?? "") || reviewDraft !== (review ?? "");
    const tooLong = reviewDraft.length > MAX_REVIEW_LENGTH;

    async function handleSave() {
        if (tooLong) return; //Save stays disabled in this case; just a guard.
        setSaving(true);
        setError(null);
        const nextRating = ratingDraft === "" ? null : ratingDraft;
        try {
            const result = await persist(userGameId, reviewDraft, nextRating);
            setRatingDraft(result.rating ?? "");
            setReviewDraft(result.review ?? "");
            onChange(result);
        } catch {
            setError("Couldn't save. Try again.");
        } finally {
            setSaving(false);
        }
    }

    function handleClear() {
        setRatingDraft("");
        setReviewDraft("");
        setError(null);
    }

    return (
        <div className="space-y-2">
            <select
                value={ratingDraft}
                onChange={(e) => setRatingDraft(e.target.value as GameRating | "")}
                disabled={saving}
                className="select-field max-w-[8rem] py-1.5 text-sm"
                aria-label="Your rating"
            >
                <option value="">No rating</option>
                {RATING_ORDER.map((r) => (
                    <option key={r} value={r}>{RATING_LABEL[r]}</option>
                ))}
            </select>

            <textarea
                value={reviewDraft}
                onChange={(e) => setReviewDraft(e.target.value)}
                disabled={saving}
                placeholder="Write a personal note or review…"
                rows={4}
                className="textarea text-sm"
                aria-label="Your review"
            />

            <div className="flex items-center justify-between gap-3">
                <span className="text-xs" style={{ color: tooLong ? "var(--status-backlog-fg)" : "var(--muted-2)" }}>
                    {reviewDraft.length}/{MAX_REVIEW_LENGTH}
                </span>
                <div className="flex items-center gap-3">
                    {(ratingDraft || reviewDraft) && (
                        <button type="button" className="btn-text" onClick={handleClear} disabled={saving}>
                            Clear
                        </button>
                    )}
                    <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={handleSave}
                        disabled={saving || !dirty || tooLong}
                    >
                        {saving ? "Saving…" : "Save"}
                    </button>
                </div>
            </div>

            {tooLong && (
                <p className="text-xs" style={{ color: "var(--status-backlog-fg)" }}>
                    Review must be {MAX_REVIEW_LENGTH} characters or fewer.
                </p>
            )}
            {error && <p className="text-xs" style={{ color: "var(--status-backlog-fg)" }}>{error}</p>}
        </div>
    );
}
