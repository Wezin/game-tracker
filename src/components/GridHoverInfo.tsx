"use client";

import { useEffect, useRef, useState } from "react";
import type { GameRating, GameStatus } from "@prisma/client";
import { updateUserGameReviewAndRating } from "@/app/actions/library";
import { useLibraryActionsContext } from "@/lib/workspaceActions";
import { STATUS_ICON, STATUS_LABEL } from "./StatusPill";
import { RATING_LABEL, RATING_ORDER } from "./RatingPill";
import { spaceAbove } from "@/lib/menuPlacement";

//Roughly the menu's own max-height (12rem/192px, see .status-menu) plus its
//gap from the trigger - used to decide whether there's actually room to open
//upward before doing it, so the menu doesn't get clipped by the top of its
//scroll container (or the viewport, if there isn't one).
const MENU_SPACE_NEEDED = 210;

//Status+rating info strip along a grid card's bottom-left edge (see
//LibraryGrid) - a read-only status icon (status is only editable via the
//top-right GridStatusMenu, no need for a second editor) plus a rating that
//opens a change menu on click, mirroring GridStatusMenu's own
//trigger-opens-menu pattern and always passing the row's current review
//straight through unchanged so a quick rating change here never clobbers a
//review written elsewhere (same rule RatingSelect follows for the table).
//
//`alwaysVisible` mirrors the grid's show/hide-status toggle: true keeps this
//strip on screen permanently, false reveals it only on hover (or while its
//own menu is open) - handled on this component's own root element, not a
//parent, since the popup below is a child of it and needs to stay visible
//together with it even if the mouse leaves the card while picking a rating.
//
//Rendered as a sibling of the card's own Link/button, not nested inside
//.cover - its menu would otherwise get clipped by .cover's own
//overflow:hidden (see the CSS comment on .lib-card-hover-info for how its
//position is kept visually flush with the cover despite that).
export function GridHoverInfo({
    userGameId,
    status,
    rating,
    review,
    title,
    alwaysVisible = false,
    onRatingChange,
}: {
    userGameId: string;
    status: GameStatus;
    rating: GameRating | null;
    review: string | null;
    title: string;
    alwaysVisible?: boolean;
    //Absent -> rating renders as plain text, the same read-only fallback
    //LibraryGrid uses for status when there's no way to persist a change.
    onRatingChange?: (rating: GameRating | null) => void;
}) {
    const [busy, setBusy] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    //Opens upward by default (flush with the trigger's usual bottom-left
    //position), but flips to downward when there isn't enough room above -
    //recomputed each time the menu opens, from the trigger's live position.
    const [openUpward, setOpenUpward] = useState(true);
    const containerRef = useRef<HTMLDivElement | null>(null);
    //No Provider (every route but the guest workspace) -> real server action, unchanged.
    const ctx = useLibraryActionsContext();
    const persist = ctx?.updateRatingReview ?? updateUserGameReviewAndRating;

    function toggleMenu() {
        if (!menuOpen && containerRef.current) {
            setOpenUpward(spaceAbove(containerRef.current) >= MENU_SPACE_NEEDED);
        }
        setMenuOpen((o) => !o);
    }

    useEffect(() => {
        if (!menuOpen) return;
        function handleClick(e: MouseEvent) {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) setMenuOpen(false);
        }
        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, [menuOpen]);

    async function handleSelect(next: GameRating | null) {
        setMenuOpen(false);
        if (!onRatingChange || next === rating) return;

        onRatingChange(next); //optimistic
        setBusy(true);
        try {
            await persist(userGameId, review, next);
        } catch {
            onRatingChange(rating); //revert on failure
        } finally {
            setBusy(false);
        }
    }

    return (
        <div
            ref={containerRef}
            className={`lib-card-hover-info transition-opacity duration-150 ${
                alwaysVisible || menuOpen ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"
            } ${menuOpen ? "z-30" : ""}`}
        >
            <span aria-hidden="true" title={STATUS_LABEL[status]}>{STATUS_ICON[status]}</span>

            {onRatingChange ? (
                <button
                    type="button"
                    disabled={busy}
                    onClick={toggleMenu}
                    aria-haspopup="listbox"
                    aria-expanded={menuOpen}
                    aria-label={`Change rating for ${title}`}
                    className={`cursor-pointer border-0 bg-transparent p-0 font-semibold text-inherit ${rating ? "" : "opacity-70"}`}
                >
                    {rating ? RATING_LABEL[rating] : "Unrated"}
                </button>
            ) : (
                <span className={rating ? undefined : "opacity-70"}>{rating ? RATING_LABEL[rating] : "Unrated"}</span>
            )}

            {menuOpen && (
                <div className={`status-menu ${openUpward ? "status-menu-up" : ""}`} role="listbox">
                    <button
                        type="button"
                        role="option"
                        aria-selected={rating === null}
                        data-selected={rating === null}
                        disabled={busy}
                        className="status-pill status-menu-item"
                        onClick={() => handleSelect(null)}
                    >
                        No rating
                    </button>
                    {RATING_ORDER.map((r) => (
                        <button
                            key={r}
                            type="button"
                            role="option"
                            aria-selected={r === rating}
                            data-selected={r === rating}
                            disabled={busy}
                            className="status-pill status-menu-item"
                            onClick={() => handleSelect(r)}
                        >
                            {RATING_LABEL[r]}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
