"use client";

import { useEffect, useRef, useState } from "react";
import type { GameStatus } from "@prisma/client";
import { updateUserGameStatus } from "@/app/actions/library";
import { useLibraryActionsContext } from "@/lib/workspaceActions";
import { STATUS_ICON, STATUS_LABEL, STATUS_ORDER, statusClassName } from "./StatusPill";

//Hover-revealed status control for the library grid's "Big cards" view - the
//always-visible status icon (same corner StatusBadge used to occupy)
//crossfades into a "..." trigger on hover, opening the same kind of status
//dropdown StatusSelect uses in the table/preview, so a status can be changed
//without leaving the grid or opening the full Game Preview.
//
//Rendered as a sibling of the card's own Link/button (not nested inside it -
//two interactive elements can't nest), positioned absolutely over the same
//top-right corner, so the parent card only needs `className="group relative"`.
export function GridStatusMenu({
    userGameId,
    status,
    title,
    onStatusChange,
}: {
    userGameId: string;
    status: GameStatus;
    title: string;
    onStatusChange: (status: GameStatus) => void;
}) {
    const [busy, setBusy] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement | null>(null);
    //No Provider (every route but the guest workspace) -> real server action, unchanged.
    const ctx = useLibraryActionsContext();
    const persistStatus = ctx?.updateStatus ?? updateUserGameStatus;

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
            <span
                aria-hidden="true"
                title={STATUS_LABEL[status]}
                className={`absolute inset-0 flex items-center justify-center rounded-full text-base leading-none status-pill-solid ${statusClassName(status)} transition-opacity duration-150 ${
                    menuOpen ? "opacity-0" : "opacity-100 group-hover:opacity-0"
                }`}
                style={{ borderWidth: "1.5px", borderStyle: "solid" }}
            >
                {STATUS_ICON[status]}
            </span>

            <button
                type="button"
                disabled={busy}
                onClick={() => setMenuOpen((o) => !o)}
                aria-haspopup="listbox"
                aria-expanded={menuOpen}
                aria-label={`Change status for ${title}`}
                className={`card-menu-trigger absolute inset-0 transition-opacity duration-150 ${
                    menuOpen ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                }`}
            >
                ⋯
            </button>

            {menuOpen && (
                <div className="status-menu status-menu-right" role="listbox">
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
