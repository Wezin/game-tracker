"use client";

import { useEffect, useRef, useState } from "react";
import type { GameStatus } from "@prisma/client";
import { updateUserGameStatus } from "@/app/actions/library";
import { useLibraryActionsContext } from "@/lib/workspaceActions";
import { STATUS_ICON, STATUS_LABEL, STATUS_ORDER, statusClassName } from "./StatusPill";
import { spaceBelow } from "@/lib/menuPlacement";

//Roughly the menu's own max-height (12rem/192px, see .status-menu) plus its
//gap from the trigger - used to decide whether there's actually room to open
//downward before doing it, so the menu doesn't get clipped by the bottom of
//its scroll container (or the viewport, if there isn't one).
const MENU_SPACE_NEEDED = 210;

//Status control for the library grid's "Big cards" view - the status icon
//itself is the trigger (no separate "..." button); clicking it opens the same
//kind of status dropdown StatusSelect uses in the table/preview, so a status
//can be changed without leaving the grid or opening the full Game Preview.
//
//`alwaysVisible` mirrors the grid's show/hide-status toggle: true keeps the
//icon on screen permanently, false reveals it only on hover (or while its own
//menu is open, so it doesn't vanish mid-interaction - that's handled on this
//component's own root element, not a parent, since the popup below is a
//child of it and needs to stay visible together with it).
//
//Rendered as a sibling of the card's own Link/button (not nested inside it -
//two interactive elements can't nest), positioned absolutely over the same
//top-right corner, so the parent card only needs `className="group relative"`.
export function GridStatusMenu({
    userGameId,
    status,
    title,
    alwaysVisible = false,
    onStatusChange,
}: {
    userGameId: string;
    status: GameStatus;
    title: string;
    alwaysVisible?: boolean;
    onStatusChange: (status: GameStatus) => void;
}) {
    const [busy, setBusy] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    //Opens downward by default (this trigger's usual position), but flips
    //upward when there isn't enough room below - recomputed each time the
    //menu opens, from the trigger's live position.
    const [openUpward, setOpenUpward] = useState(false);
    const containerRef = useRef<HTMLDivElement | null>(null);
    //No Provider (every route but the guest workspace) -> real server action, unchanged.
    const ctx = useLibraryActionsContext();
    const persistStatus = ctx?.updateStatus ?? updateUserGameStatus;

    function toggleMenu() {
        if (!menuOpen && containerRef.current) {
            setOpenUpward(spaceBelow(containerRef.current) < MENU_SPACE_NEEDED);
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

    async function handleSelect(nextStatus: GameStatus) {
        setMenuOpen(false);
        if (nextStatus === status) return;

        onStatusChange(nextStatus); //optimistic
        setBusy(true);
        try {
            await persistStatus(userGameId, nextStatus);
        } catch {
            onStatusChange(status); //revert on failure
        } finally {
            setBusy(false);
        }
    }

    return (
        <div ref={containerRef} className="absolute top-2 right-2 z-20 h-9 w-9">
            <button
                type="button"
                disabled={busy}
                onClick={toggleMenu}
                title={STATUS_LABEL[status]}
                aria-haspopup="listbox"
                aria-expanded={menuOpen}
                aria-label={`Change status for ${title}`}
                className={`absolute inset-0 flex cursor-pointer items-center justify-center rounded-full text-base leading-none status-pill-solid ${statusClassName(status)} transition-opacity duration-150 ${
                    alwaysVisible || menuOpen ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                }`}
                style={{ borderWidth: "1.5px", borderStyle: "solid" }}
            >
                {STATUS_ICON[status]}
            </button>

            {menuOpen && (
                <div className={`status-menu status-menu-right ${openUpward ? "status-menu-up" : ""}`} role="listbox">
                    {STATUS_ORDER.map((s) => (
                        <button
                            key={s}
                            type="button"
                            role="option"
                            aria-selected={s === status}
                            data-selected={s === status}
                            disabled={busy}
                            className={`status-pill status-menu-item ${statusClassName(s)}`}
                            onClick={() => handleSelect(s)}
                        >
                            {STATUS_LABEL[s]}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
