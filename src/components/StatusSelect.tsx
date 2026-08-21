"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import type { GameStatus } from "@prisma/client";
import { updateUserGameStatus, updateUserGameDates } from "@/app/actions/library";
import { useLibraryActionsContext } from "@/lib/workspaceActions";
import { STATUS_LABEL, STATUS_ORDER, statusClassName } from "./StatusPill";

function todayDateInputValue() {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
}

export function StatusSelect({
    userGameId,
    status,
    dateFinished,
    onStatusChange,
    onDateFinishedChange,
}: {
    userGameId: string;
    status: GameStatus;
    dateFinished: string | null;
    onStatusChange: (status: GameStatus) => void;
    onDateFinishedChange: (value: string | null) => void;
}) {
    const [busy, setBusy] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const [showPrompt, setShowPrompt] = useState(false);
    const [pickingDate, setPickingDate] = useState(false);
    const [, startTransition] = useTransition();
    const containerRef = useRef<HTMLDivElement | null>(null);
    //No Provider (every route but the guest workspace) -> today's exact
    //behaviour, unchanged.
    const ctx = useLibraryActionsContext();
    const persistStatus = ctx?.updateStatus ?? updateUserGameStatus;
    const persistDate = ctx?.updateDates ?? updateUserGameDates;

    useEffect(() => {
        if (!menuOpen && !showPrompt) return;
        function handleClick(e: MouseEvent) {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setMenuOpen(false);
                setShowPrompt(false);
                setPickingDate(false);
            }
        }
        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, [menuOpen, showPrompt]);

    async function handleSelect(nextStatus: GameStatus) {
        setMenuOpen(false);
        if (nextStatus === status) return;

        const shouldOfferDate = (nextStatus === "COMPLETED" || nextStatus === "PLATINUMED") && !dateFinished;

        onStatusChange(nextStatus); //optimistic
        setBusy(true);
        try {
            await persistStatus(userGameId, nextStatus);
            if (shouldOfferDate) setShowPrompt(true);
        } catch {
            onStatusChange(status); //revert on failure
        } finally {
            setBusy(false);
        }
    }

    function setDateFinished(value: string | null) {
        const prev = dateFinished;
        onDateFinishedChange(value); //optimistic
        startTransition(async () => {
            try {
                await persistDate(userGameId, "dateFinished", value);
            } catch {
                onDateFinishedChange(prev);
            }
        });
        setShowPrompt(false);
        setPickingDate(false);
    }

    return (
        <div ref={containerRef} className="relative inline-block">
            <button
                type="button"
                disabled={busy}
                onClick={() => setMenuOpen((o) => !o)}
                className={`status-pill status-trigger ${statusClassName(status)}`}
                aria-haspopup="listbox"
                aria-expanded={menuOpen}
            >
                {STATUS_LABEL[status]}
                <span className="status-trigger-caret">▾</span>
            </button>

            {menuOpen && (
                <div className="status-menu" role="listbox">
                    {STATUS_ORDER.map((s) => (
                        <button
                            key={s}
                            type="button"
                            role="option"
                            aria-selected={s === status}
                            data-selected={s === status}
                            className={`status-pill status-menu-item ${statusClassName(s)}`}
                            onClick={() => handleSelect(s)}
                        >
                            {STATUS_LABEL[s]}
                        </button>
                    ))}
                </div>
            )}

            {showPrompt && (
                <div
                    className="card absolute left-0 top-full z-20 mt-2 w-56 space-y-2 p-3 shadow-lg"
                    style={{ background: "var(--surface)" }}
                >
                    <p className="text-xs font-medium">Set a finish date?</p>
                    {!pickingDate ? (
                        <div className="flex flex-col gap-1.5">
                            <button
                                type="button"
                                className="btn btn-ghost btn-sm justify-start"
                                onClick={() => setDateFinished(todayDateInputValue())}
                            >
                                Use today&apos;s date
                            </button>
                            <button
                                type="button"
                                className="btn btn-ghost btn-sm justify-start"
                                onClick={() => setPickingDate(true)}
                            >
                                Choose a date
                            </button>
                            <button
                                type="button"
                                className="btn-text"
                                onClick={() => setShowPrompt(false)}
                            >
                                Leave blank
                            </button>
                        </div>
                    ) : (
                        <form
                            className="flex items-center gap-2"
                            onSubmit={(e) => {
                                e.preventDefault();
                                const value = (e.currentTarget.elements.namedItem("finishDate") as HTMLInputElement).value;
                                if (value) setDateFinished(value);
                            }}
                        >
                            <input type="date" name="finishDate" className="input py-1.5 text-xs" autoFocus />
                            <button type="submit" className="btn btn-primary btn-sm">Save</button>
                        </form>
                    )}
                </div>
            )}
        </div>
    );
}
