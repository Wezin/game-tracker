"use client";

import { useEffect, useState } from "react";
import { getGameDetail } from "@/app/actions/library";
import { addGameToListInline, getUserListsForGame } from "@/app/actions/lists";
import { useLibraryActionsContext, useListActionsContext } from "@/lib/workspaceActions";
import { StatusSelect } from "./StatusSelect";
import { DateCell } from "./DateCell";
import { QuickAddButtons } from "./QuickAddButtons";
import { RatingReviewEditor } from "./RatingReviewEditor";
import { ConfirmDialog } from "./ConfirmDialog";
import type { LibraryRow } from "./LibraryTable";

type ListOption = { id: string; name: string; alreadyInList: boolean };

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
    //Lists section (My Game tab) - null means "not loaded yet" (distinct from
    //[], meaning the user genuinely has no lists), so the section can show a
    //loading state instead of flashing an empty one first.
    const [listOptions, setListOptions] = useState<ListOption[] | null>(null);
    const [selectedListId, setSelectedListId] = useState("");
    const [addingToList, setAddingToList] = useState(false);
    const [addListError, setAddListError] = useState<string | null>(null);
    //Defaults to "mine" only when this game is already in the library -
    //otherwise there's nothing personal to show yet, so Game Info is more
    //useful. Reset per-game in the igdbId effect below, not just on first
    //mount, since the modal can be pointed at a new game without unmounting.
    const [tab, setTab] = useState<"info" | "mine">(() =>
        libraryRows.some((r) => r.igdbId === igdbId) ? "mine" : "info"
    );
    const ctx = useLibraryActionsContext();
    const listCtx = useListActionsContext();
    const persistGetListsForGame = listCtx?.getListsForGame ?? getUserListsForGame;
    const persistAddGameToList = listCtx?.addGame ?? ((listId: string, row: LibraryRow) => addGameToListInline(listId, row.gameId));

    //getGameDetail always returns userGame: null for a guest (no session, so
    //no DB row to find) - libraryRows is the actual source of truth for "is
    //this in my library right now" for both guest and authenticated alike
    //(the latter's local rows are already kept in sync, so preferring them
    //here is harmless), so it takes priority over whatever the fetch returned.
    const localRow = libraryRows.find((r) => r.igdbId === igdbId);
    const effectiveUserGame: UserGameDetail | null = localRow
        ? {
            id: localRow.id,
            gameId: localRow.gameId,
            status: localRow.status,
            dateStarted: localRow.dateStarted,
            dateFinished: localRow.dateFinished,
            review: localRow.review,
            rating: localRow.rating,
        }
        : (detail?.userGame ?? null);

    //Resets to a loading state whenever igdbId changes (the modal is opened
    //for a different game before being unmounted/remounted), then fetches -
    //the standard "fetch on a changing key" exception to the no-setState-in-
    //effect rule; there's no way to compute this during render.
    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setDetail(null);
        setNotFound(false);
        setTab(libraryRows.some((r) => r.igdbId === igdbId) ? "mine" : "info");

        getGameDetail(igdbId).then((result) => {
            if (cancelled) return;
            if (!result) setNotFound(true);
            else setDetail(result);
            setLoading(false);
        });

        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps -- only reset per-game (igdbId change), not on every libraryRows update
    }, [igdbId]);

    //Synthesizes a full LibraryRow from `detail`/`effectiveUserGame` for the
    //rare case localRow is missing (the client's `rows` hasn't caught up with
    //a userGame the server already knows about) - guest's addGame/handleRemove's
    //own optimistic update both need a complete row, not just the userGame fields.
    function fallbackRow(userGame: UserGameDetail): LibraryRow {
        return {
            id: userGame.id,
            gameId: userGame.gameId,
            igdbId,
            title: detail?.title ?? "",
            year: null,
            status: userGame.status,
            dateStarted: userGame.dateStarted,
            dateFinished: userGame.dateFinished,
            review: userGame.review,
            rating: userGame.rating,
            coverUrl: detail?.coverUrl ?? null,
            createdAt: new Date().toISOString(),
        };
    }

    function patchUserGame(patch: Partial<UserGameDetail>) {
        //userGame no longer lives authoritatively in `detail` (see
        //effectiveUserGame above) - onPatchRow updates the shared rows array,
        //which is what effectiveUserGame actually derives from.
        if (effectiveUserGame) onPatchRow(effectiveUserGame.id, patch);
    }

    //Fetches this game's list membership whenever it changes which game it's
    //actually pointing at (added/removed from the library, or a different
    //game entirely) - gameId is a stable primitive, so this only re-fires on
    //a genuine change, not every render.
    useEffect(() => {
        if (!effectiveUserGame) {
            setListOptions(null);
            return;
        }
        let cancelled = false;
        persistGetListsForGame(effectiveUserGame.gameId).then((result) => {
            if (!cancelled) setListOptions(result);
        });
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [effectiveUserGame?.gameId]);

    async function handleAddToList() {
        if (!effectiveUserGame || !selectedListId) return;
        setAddingToList(true);
        setAddListError(null);
        try {
            const row = localRow ?? fallbackRow(effectiveUserGame);
            await persistAddGameToList(selectedListId, row);
            setListOptions((prev) => prev?.map((l) => (l.id === selectedListId ? { ...l, alreadyInList: true } : l)) ?? prev);
            setSelectedListId("");
        } catch {
            setAddListError("Couldn't add to that list. Try again.");
        } finally {
            setAddingToList(false);
        }
    }

    function handleRemove() {
        if (!effectiveUserGame) return;

        const existingRow = localRow ?? fallbackRow(effectiveUserGame);

        onRemoveRow(existingRow);
        //effectiveUserGame falls back to detail.userGame when localRow is gone
        //(see its own comment above) - without also clearing it here, that
        //fallback would immediately resurrect the just-removed game from the
        //stale fetch, since detail itself is never re-fetched after a removal.
        setDetail((prev) => (prev ? { ...prev, userGame: null } : prev));
        //Only guest mode needs an explicit persist call here - for a signed-in
        //user (no guest-actions context) onRemoveRow above already calls the
        //real removeUserGameFromLibrary itself, so calling it again would just
        //hit an already-deleted row.
        if (ctx?.remove) {
            void ctx.remove(effectiveUserGame.id).catch(() => {
                //Best-effort - the library table already has its own confirm+revert
                //flow for this exact mutation; a failure here just means the game
                //reappears on next load, no need to duplicate that machinery here.
            });
        }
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
                                {!effectiveUserGame && (
                                    <div>
                                        <div className="field-label">Add to Library</div>
                                        <QuickAddButtons
                                            igdbId={igdbId}
                                            inLibrary={false}
                                            signedIn
                                            title={detail.title}
                                            coverUrl={detail.coverUrl}
                                            year={detail.releaseYear}
                                            onAdded={(row) => {
                                                if (row) onAddRow(row);
                                            }}
                                        />
                                    </div>
                                )}

                                <div className="view-tabs justify-start">
                                    <button
                                        type="button"
                                        className={`view-tab ${tab === "info" ? "view-tab-active" : ""}`}
                                        onClick={() => setTab("info")}
                                    >
                                        Game Info
                                    </button>
                                    <button
                                        type="button"
                                        className={`view-tab ${tab === "mine" ? "view-tab-active" : ""}`}
                                        onClick={() => setTab("mine")}
                                    >
                                        My Game
                                    </button>
                                </div>

                                {tab === "info" && (
                                    <div className="space-y-4">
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
                                    </div>
                                )}

                                {tab === "mine" && (
                                    effectiveUserGame ? (
                                        <div className="space-y-4">
                                            <div>
                                                <div className="field-label">Status</div>
                                                <div className="flex flex-wrap items-center gap-4">
                                                    <StatusSelect
                                                        userGameId={effectiveUserGame.id}
                                                        status={effectiveUserGame.status}
                                                        dateFinished={effectiveUserGame.dateFinished}
                                                        onStatusChange={(status) => patchUserGame({ status })}
                                                        onDateFinishedChange={(dateFinished) => patchUserGame({ dateFinished })}
                                                    />
                                                    <button type="button" className="btn-text" onClick={() => setConfirmingRemove(true)}>
                                                        Remove From Library
                                                    </button>
                                                </div>
                                            </div>

                                            <div className="grid max-w-xs grid-cols-2 gap-4">
                                                <div>
                                                    <div className="field-label">Date Started</div>
                                                    <DateCell
                                                        userGameId={effectiveUserGame.id}
                                                        field="dateStarted"
                                                        value={effectiveUserGame.dateStarted}
                                                        onChange={(dateStarted) => patchUserGame({ dateStarted })}
                                                    />
                                                </div>
                                                <div>
                                                    <div className="field-label">Date Finished</div>
                                                    <DateCell
                                                        userGameId={effectiveUserGame.id}
                                                        field="dateFinished"
                                                        value={effectiveUserGame.dateFinished}
                                                        onChange={(dateFinished) => patchUserGame({ dateFinished })}
                                                    />
                                                </div>
                                            </div>

                                            <div>
                                                <div className="field-label">Your Rating &amp; Review</div>
                                                <RatingReviewEditor
                                                    userGameId={effectiveUserGame.id}
                                                    rating={effectiveUserGame.rating}
                                                    review={effectiveUserGame.review}
                                                    onChange={(patch) => patchUserGame(patch)}
                                                />
                                            </div>

                                            <div>
                                                <div className="field-label">Lists</div>
                                                {listOptions === null ? (
                                                    <div className="text-sm" style={{ color: "var(--muted)" }}>Loading…</div>
                                                ) : listOptions.length === 0 ? (
                                                    <div className="text-sm" style={{ color: "var(--muted-2)" }}>
                                                        You don&apos;t have any lists yet - create one from the Lists tab.
                                                    </div>
                                                ) : (
                                                    <>
                                                        {listOptions.some((l) => l.alreadyInList) && (
                                                            <div className="mb-2 flex flex-wrap gap-1.5">
                                                                {listOptions.filter((l) => l.alreadyInList).map((l) => (
                                                                    <span key={l.id} className="badge">{l.name}</span>
                                                                ))}
                                                            </div>
                                                        )}
                                                        {listOptions.every((l) => l.alreadyInList) ? (
                                                            <div className="text-sm" style={{ color: "var(--muted-2)" }}>
                                                                This game is already in all of your lists.
                                                            </div>
                                                        ) : (
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                <select
                                                                    value={selectedListId}
                                                                    onChange={(e) => setSelectedListId(e.target.value)}
                                                                    className="select-field w-auto py-1.5 text-sm"
                                                                    aria-label="Choose a list"
                                                                >
                                                                    <option value="">Choose a list…</option>
                                                                    {listOptions.filter((l) => !l.alreadyInList).map((l) => (
                                                                        <option key={l.id} value={l.id}>{l.name}</option>
                                                                    ))}
                                                                </select>
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-ghost btn-sm"
                                                                    disabled={!selectedListId || addingToList}
                                                                    onClick={handleAddToList}
                                                                >
                                                                    {addingToList ? "Adding…" : "Add"}
                                                                </button>
                                                            </div>
                                                        )}
                                                        {addListError && (
                                                            <p className="mt-1.5 text-xs" style={{ color: "var(--status-backlog-fg)" }}>{addListError}</p>
                                                        )}
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="empty-state">
                                            Add this game to your library to track your status, rating, review, and more.
                                        </div>
                                    )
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
