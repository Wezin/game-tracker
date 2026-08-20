"use client";

import { useEffect, useState } from "react";
import { getGameDetail, removeUserGameFromLibrary } from "@/app/actions/library";
import { StatusSelect } from "./StatusSelect";
import { DateCell } from "./DateCell";
import { QuickAddButtons } from "./QuickAddButtons";
import { ConfirmDialog } from "./ConfirmDialog";
import type { LibraryRow } from "./LibraryTable";

type GameDetail = NonNullable<Awaited<ReturnType<typeof getGameDetail>>>;
type UserGameDetail = NonNullable<GameDetail["userGame"]>;

//The in-page replacement for navigating to /games/[igdbId] from inside the
//unified workspace - same data (via the shared getGameDetail action) and the
//same controls the library table row already uses (StatusSelect/DateCell) or,
//for a game not yet in the library, the same QuickAddButtons search uses.
export function GamePreviewModal({
    igdbId,
    onClose,
    libraryRows,
    onPatchRow,
    onRemoveRow,
    onAddRow,
}: {
    igdbId: number;
    onClose: () => void;
    libraryRows: LibraryRow[];
    onPatchRow: (id: string, patch: Partial<LibraryRow>) => void;
    onRemoveRow: (row: LibraryRow) => void;
    onAddRow: (row: LibraryRow) => void;
}) {
    const [detail, setDetail] = useState<GameDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [notFound, setNotFound] = useState(false);
    const [confirmingRemove, setConfirmingRemove] = useState(false);

    //Resets to a loading state whenever igdbId changes (the modal is opened
    //for a different game before being unmounted/remounted), then fetches -
    //the standard "fetch on a changing key" exception to the no-setState-in-
    //effect rule; there's no way to compute this during render.
    useEffect(() => {
        let cancelled = false;
        /* eslint-disable react-hooks/set-state-in-effect */
        setLoading(true);
        setDetail(null);
        setNotFound(false);
        /* eslint-enable react-hooks/set-state-in-effect */

        getGameDetail(igdbId).then((result) => {
            if (cancelled) return;
            if (!result) setNotFound(true);
            else setDetail(result);
            setLoading(false);
        });

        return () => {
            cancelled = true;
        };
    }, [igdbId]);

    function patchUserGame(patch: Partial<UserGameDetail>) {
        setDetail((d) => (d?.userGame ? { ...d, userGame: { ...d.userGame, ...patch } } : d));
        if (detail?.userGame) onPatchRow(detail.userGame.id, patch);
    }

    function handleRemove() {
        if (!detail?.userGame) return;

        const existingRow = libraryRows.find((r) => r.igdbId === igdbId) ?? {
            id: detail.userGame.id,
            gameId: detail.userGame.gameId,
            igdbId,
            title: detail.title,
            year: null,
            status: detail.userGame.status,
            dateStarted: detail.userGame.dateStarted,
            dateFinished: detail.userGame.dateFinished,
            coverUrl: detail.coverUrl,
            createdAt: new Date().toISOString(),
        };

        onRemoveRow(existingRow);
        setDetail((d) => (d ? { ...d, userGame: null } : d));
        void removeUserGameFromLibrary(detail.userGame.id).catch(() => {
            //Best-effort - the library table already has its own confirm+revert
            //flow for this exact mutation; a failure here just means the game
            //reappears on next load, no need to duplicate that machinery here.
        });
    }

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-panel max-w-3xl" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between p-4" style={{ borderBottom: "1px solid var(--border)" }}>
                    <h2 className="text-lg font-semibold truncate pr-4">
                        {loading ? "Loading…" : detail?.title ?? "Game not found"}
                    </h2>
                    <button type="button" className="btn-text shrink-0" onClick={onClose}>Close</button>
                </div>

                <div className="overflow-y-auto p-6">
                    {loading && <p className="text-sm" style={{ color: "var(--muted)" }}>Loading…</p>}
                    {!loading && notFound && <div className="empty-state">This game couldn&apos;t be found.</div>}

                    {!loading && detail && (
                        <div className="flex flex-col gap-6 sm:flex-row">
                            <div className="w-full max-w-[14rem] shrink-0">
                                {detail.coverUrl ? (
                                    <div className="cover">
                                        <img src={detail.coverUrl} alt={`${detail.title} cover`} />
                                    </div>
                                ) : (
                                    <div className="cover flex items-center justify-center text-sm" style={{ color: "var(--muted)" }}>
                                        No cover art
                                    </div>
                                )}
                            </div>

                            <div className="flex-1 space-y-4">
                                <div>
                                    <div className="field-label">Description</div>
                                    <div className="text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
                                        {detail.description ?? "No description yet"}
                                    </div>
                                </div>

                                <div>
                                    <div className="field-label">Release Date</div>
                                    <div className="text-sm">{detail.releaseDateLabel}</div>
                                </div>

                                <div>
                                    <div className="field-label">Status</div>
                                    {detail.userGame ? (
                                        <div className="flex flex-wrap items-center gap-4">
                                            <StatusSelect
                                                userGameId={detail.userGame.id}
                                                status={detail.userGame.status}
                                                dateFinished={detail.userGame.dateFinished}
                                                onStatusChange={(status) => patchUserGame({ status })}
                                                onDateFinishedChange={(dateFinished) => patchUserGame({ dateFinished })}
                                            />
                                            <button type="button" className="btn-text" onClick={() => setConfirmingRemove(true)}>
                                                Remove From Library
                                            </button>
                                        </div>
                                    ) : (
                                        <QuickAddButtons
                                            igdbId={igdbId}
                                            inLibrary={false}
                                            signedIn
                                            onAdded={(row) => {
                                                if (!row) return;
                                                onAddRow(row);
                                                setDetail((d) =>
                                                    d
                                                        ? {
                                                            ...d,
                                                            userGame: {
                                                                id: row.id,
                                                                gameId: row.gameId,
                                                                status: row.status,
                                                                dateStarted: row.dateStarted,
                                                                dateFinished: row.dateFinished,
                                                            },
                                                        }
                                                        : d
                                                );
                                            }}
                                        />
                                    )}
                                </div>

                                {detail.userGame && (
                                    <div className="grid max-w-xs grid-cols-2 gap-4">
                                        <div>
                                            <div className="field-label">Date Started</div>
                                            <DateCell
                                                userGameId={detail.userGame.id}
                                                field="dateStarted"
                                                value={detail.userGame.dateStarted}
                                                onChange={(dateStarted) => patchUserGame({ dateStarted })}
                                            />
                                        </div>
                                        <div>
                                            <div className="field-label">Date Finished</div>
                                            <DateCell
                                                userGameId={detail.userGame.id}
                                                field="dateFinished"
                                                value={detail.userGame.dateFinished}
                                                onChange={(dateFinished) => patchUserGame({ dateFinished })}
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {confirmingRemove && detail && (
                <ConfirmDialog
                    title="Remove from library?"
                    message={`"${detail.title}" will be removed from your library.`}
                    onConfirm={() => {
                        setConfirmingRemove(false);
                        handleRemove();
                    }}
                    onCancel={() => setConfirmingRemove(false)}
                />
            )}
        </div>
    );
}
