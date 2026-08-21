"use client";

import { useState } from "react";
import type { LibraryRow } from "./LibraryTable";

//Reuses the already-loaded library rows (no extra fetch) to let the user add
//games to a list without leaving the workspace - replaces navigating to
///lists/[id]/add. Presentational except for its own per-button busy state,
//matching QuickAddButtons' pattern.
export function AddGameToListModal({
    libraryRows,
    existingGameIds,
    onAdd,
    onClose,
}: {
    libraryRows: LibraryRow[];
    existingGameIds: Set<string>;
    onAdd: (row: LibraryRow) => Promise<void>;
    onClose: () => void;
}) {
    const [busyGameId, setBusyGameId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    async function handleAdd(row: LibraryRow) {
        setBusyGameId(row.gameId);
        setError(null);
        try {
            await onAdd(row);
        } catch {
            setError("Couldn't add that game. Try again.");
        } finally {
            setBusyGameId(null);
        }
    }

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-panel max-w-2xl" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between p-4" style={{ borderBottom: "1px solid var(--border)" }}>
                    <h2 className="text-lg font-semibold">Add Games To List</h2>
                    <button type="button" className="btn-text" onClick={onClose}>Done</button>
                </div>

                <div className="max-h-[70vh] overflow-y-auto p-4">
                    {error && (
                        <p className="mb-3 text-sm" style={{ color: "var(--status-backlog-fg)" }}>{error}</p>
                    )}
                    {libraryRows.length === 0 ? (
                        <div className="empty-state">No games in your library yet</div>
                    ) : (
                        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
                            {libraryRows.map((row) => {
                                const alreadyInList = existingGameIds.has(row.gameId);
                                return (
                                    <div key={row.id}>
                                        <div className="cover">
                                            {row.coverUrl ? (
                                                <img src={row.coverUrl} alt={row.title} className="h-full w-full object-cover" />
                                            ) : (
                                                <div className="h-full w-full flex items-center justify-center text-xs" style={{ color: "var(--muted)" }}>
                                                    No Cover
                                                </div>
                                            )}
                                        </div>
                                        <div className="mt-1.5 truncate text-xs font-medium">{row.title}</div>
                                        {alreadyInList ? (
                                            <span className="text-xs" style={{ color: "var(--muted-2)" }}>Already in list</span>
                                        ) : (
                                            <button
                                                type="button"
                                                className="btn btn-ghost btn-sm mt-1 w-full"
                                                disabled={busyGameId === row.gameId}
                                                onClick={() => handleAdd(row)}
                                            >
                                                {busyGameId === row.gameId ? "Adding…" : "Add"}
                                            </button>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
