"use client";

import type { LibraryRow } from "./LibraryTable";

//Grid of the user's library games to pick a favourite from, reusing the
//already-loaded rows (no extra fetch) - same pattern as AddGameToListModal.
//Picking a game already favourited elsewhere just moves it (see
//setFavouriteGame's server-side logic), so that's surfaced here rather than
//hidden as a dead end.
export function FavouritePickerModal({
    libraryRows,
    currentSlotByGameId,
    onPick,
    onClose,
}: {
    libraryRows: LibraryRow[];
    currentSlotByGameId: Map<string, number>;
    onPick: (row: LibraryRow) => void;
    onClose: () => void;
}) {
    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-panel max-w-2xl" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between p-4" style={{ borderBottom: "1px solid var(--border)" }}>
                    <h2 className="text-lg font-semibold">Choose a Favourite Game</h2>
                    <button type="button" className="btn-text" onClick={onClose}>Cancel</button>
                </div>

                <div className="max-h-[70vh] overflow-y-auto p-4">
                    {libraryRows.length === 0 ? (
                        <div className="empty-state">No games in your library yet</div>
                    ) : (
                        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
                            {libraryRows.map((row) => {
                                const currentSlot = currentSlotByGameId.get(row.gameId);
                                return (
                                    <button key={row.id} type="button" onClick={() => onPick(row)} className="text-left">
                                        <div className="cover cover-hover">
                                            {row.coverUrl ? (
                                                <img src={row.coverUrl} alt={row.title} />
                                            ) : (
                                                <div className="h-full w-full flex items-center justify-center text-xs" style={{ color: "var(--muted)" }}>
                                                    No Cover
                                                </div>
                                            )}
                                        </div>
                                        <div className="mt-1.5 truncate text-xs font-medium">{row.title}</div>
                                        {currentSlot && (
                                            <span className="text-[11px]" style={{ color: "var(--muted-2)" }}>
                                                Currently slot {currentSlot}
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
