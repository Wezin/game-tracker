"use client";

import { useMemo, useState } from "react";
import { GameSidebar, type SidebarActivity } from "./GameSidebar";
import { ProfileHeader, type FavouriteGameData } from "./ProfileHeader";
import { GuestProfilePromo } from "./GuestProfilePromo";
import { ViewTabs, type WorkspaceView } from "./ViewTabs";
import { LibraryView, useLibraryRows, useLibrarySearchSort, type FocusRequest } from "./LibraryView";
import { ListsWorkspace } from "./ListsWorkspace";
import { GameSearchResults } from "./GameSearchResults";
import { GamePreviewModal } from "./GamePreviewModal";
import { LibraryActionsProvider, ListActionsProvider } from "@/lib/workspaceActions";
import { useGuestActivityLog, useGuestLibraryActions, useGuestListsActions } from "@/lib/guestWorkspace";
import { deleteActivity } from "@/app/actions/library";
import type { LibraryRow } from "./LibraryTable";
import type { ListCardData } from "./SortableLists";
import type { GameStatus } from "@prisma/client";

//Top-level client orchestrator for the unified "one main page" workspace.
//Owns exactly the state that needs to be shared across the sidebar/header/tabs:
//the library rows (so an edit anywhere - table, preview, quick-add from
//search - is reflected everywhere else instantly), the active status filter,
//sidebar->Library focus requests, and which game's preview is open. Lists and
//Search own their own internal state (ListsWorkspace/GameSearchResults) and
//stay mounted across tab switches (display:none, not unmounted) so that state
//survives switching tabs.
export function MainWorkspace({
    guest = false,
    userName,
    userImage,
    bio,
    favourites,
    initialRows,
    initialLists,
    activity,
}: {
    //Guest Mode: same components, same props - only the source of the data
    //below and the destination of every mutation changes. No Prisma writes,
    //no persistence across a refresh; see src/lib/guestWorkspace.ts.
    guest?: boolean;
    userName: string | null;
    userImage: string | null;
    bio: string | null;
    favourites: (FavouriteGameData | null)[];
    initialRows: LibraryRow[];
    initialLists: ListCardData[];
    activity: SidebarActivity[];
}) {
    const { rows, patchRow, removeRow, addRow } = useLibraryRows(initialRows, guest);
    const { search, setSearch, sortKey, sortDir, toggleSort, setSort } = useLibrarySearchSort();
    //Guest Mode starts on Search - a signed-out visitor has no library yet,
    //so Search is the useful first thing to see instead of an empty Library tab.
    const [activeView, setActiveView] = useState<WorkspaceView>(guest ? "search" : "library");
    const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null);
    const [previewIgdbId, setPreviewIgdbId] = useState<number | null>(null);

    //Made mutable (unlike rows/lists, which already had this via their own
    //hooks) purely so the sidebar's clear button has local state to remove
    //from - the signed-in activity feed was previously just the raw
    //server-fetched prop, never touched again after the initial render.
    const [signedInActivity, setSignedInActivity] = useState(activity);
    const guestActivityLog = useGuestActivityLog();
    const guestLibraryActions = useGuestLibraryActions(rows, guestActivityLog.pushActivity);
    const guestListActions = useGuestListsActions();
    const effectiveActivity = guest ? guestActivityLog.activity : signedInActivity;

    function handleRemoveActivity(id: string) {
        if (guest) {
            guestActivityLog.removeActivity(id);
            return;
        }
        const entry = signedInActivity.find((a) => a.id === id);
        setSignedInActivity((prev) => prev.filter((a) => a.id !== id)); //optimistic
        void deleteActivity(id).catch(() => {
            if (entry) setSignedInActivity((prev) => (prev.some((a) => a.id === id) ? prev : [entry, ...prev]));
        });
    }

    //Local-only mirror of what the server actions already log to the real
    //Activity table (see updateUserGameStatus/updateUserGameReviewAndRating/
    //quickAddGameToLibrary) - without this, a signed-in user's sidebar would
    //only ever show activity as of the last full page load, since
    //signedInActivity is otherwise never written to after mount. Guest mode
    //doesn't need this: its own updateStatus/updateRatingReview/quickAdd
    //already call pushActivity directly (see guestWorkspace.ts).
    //
    //Uses a synthetic id/timestamp rather than the server's real ones (the
    //patch/row shapes passed in here have no slot for that without changing
    //onPatchRow's signature everywhere it's used) - on refresh this entry is
    //replaced by the real persisted one from the next page load. The one
    //known edge case: clearing this exact entry via the sidebar's clear
    //button *before* ever refreshing will fail server-side (the synthetic id
    //doesn't exist yet) and revert back into view - narrow enough not to be
    //worth a larger refactor to avoid.
    function pushSignedInActivity(entry: { type: "STATUS_CHANGE" | "RATING_CHANGE" | "LIBRARY_ADD"; status: GameStatus; rating: LibraryRow["rating"]; igdbId: number; title: string }) {
        setSignedInActivity((prev) =>
            [
                {
                    id: `local-activity-${Date.now()}-${Math.random().toString(36).slice(2)}`,
                    type: entry.type,
                    status: entry.status,
                    rating: entry.rating,
                    createdAt: new Date().toISOString(),
                    game: { igdbId: entry.igdbId, title: entry.title },
                },
                ...prev,
            ].slice(0, 8)
        );
    }

    //Wraps patchRow/addRow (unchanged - still the single source of truth for
    //the shared rows array) purely to also log activity for a signed-in user,
    //following the exact same "only a genuine change" rules the server
    //actions themselves enforce.
    function handlePatchRow(id: string, patch: Partial<LibraryRow>) {
        const current = rows.find((r) => r.id === id);
        patchRow(id, patch);
        if (guest || !current) return;

        if (patch.status !== undefined && patch.status !== current.status) {
            pushSignedInActivity({ type: "STATUS_CHANGE", status: patch.status, rating: current.rating, igdbId: current.igdbId, title: current.title });
        }
        if (patch.rating !== undefined && patch.rating !== null && patch.rating !== current.rating) {
            pushSignedInActivity({ type: "RATING_CHANGE", status: current.status, rating: patch.rating, igdbId: current.igdbId, title: current.title });
        }
    }

    function handleAddRow(row: LibraryRow) {
        const alreadyPresent = rows.some((r) => r.id === row.id);
        addRow(row);
        if (!guest && !alreadyPresent) {
            pushSignedInActivity({ type: "LIBRARY_ADD", status: row.status, rating: null, igdbId: row.igdbId, title: row.title });
        }
    }

    //Wraps removeRow purely to also drop the game from every one of the
    //guest's own lists (the real removeUserGameFromLibrary server action
    //already does this itself - see its comment - so a signed-in user needs
    //nothing extra here).
    function handleRemoveRow(row: LibraryRow) {
        removeRow(row);
        if (guest) guestListActions.removeGameFromAllLists(row.gameId);
    }

    const stats = useMemo(() => {
        let played = 0, backlog = 0, playing = 0;
        for (const row of rows) {
            if (row.status === "COMPLETED" || row.status === "PLATINUMED") played++;
            else if (row.status === "BACKLOG") backlog++;
            else if (row.status === "PLAYING") playing++;
        }
        return { played, backlog, playing };
    }, [rows]);

    function handleFocusGame(row: LibraryRow) {
        setActiveView("library");
        setFocusRequest({ rowId: row.id, nonce: Date.now() });
    }

    function handleOpenPreview(igdbId: number) {
        setPreviewIgdbId(igdbId);
    }

    const content = (
        <div className="workspace-shell">
            <GameSidebar
                rows={rows}
                search={search}
                onSearchChange={setSearch}
                sortKey={sortKey}
                sortDir={sortDir}
                onSetSort={setSort}
                activity={effectiveActivity}
                userName={guest ? "You" : userName}
                onFocusGame={handleFocusGame}
                onOpenPreview={handleOpenPreview}
                onRemoveActivity={handleRemoveActivity}
            />

            <div className="workspace-main">
                {guest ? (
                    <GuestProfilePromo />
                ) : (
                    <ProfileHeader
                        userName={userName}
                        userImage={userImage}
                        bio={bio}
                        favourites={favourites}
                        libraryRows={rows}
                        playedCount={stats.played}
                        backlogCount={stats.backlog}
                        playingCount={stats.playing}
                        onOpenPreview={handleOpenPreview}
                    />
                )}

                <ViewTabs active={activeView} onChange={setActiveView} />

                <div className="workspace-content">
                    <div style={{ display: activeView === "library" ? "block" : "none" }} className="px-4 py-3 h-full">
                        <LibraryView
                            rows={rows}
                            onPatchRow={handlePatchRow}
                            onRemoveRow={handleRemoveRow}
                            search={search}
                            onSearchChange={setSearch}
                            sortKey={sortKey}
                            sortDir={sortDir}
                            onToggleSort={toggleSort}
                            hideSearchAndSort
                            fillHeight
                            focusRequest={focusRequest}
                            onOpenPreview={handleOpenPreview}
                        />
                    </div>

                    <div style={{ display: activeView === "lists" ? "block" : "none" }}>
                        <ListsWorkspace initialLists={initialLists} libraryRows={rows} onOpenPreview={handleOpenPreview} />
                    </div>

                    <div style={{ display: activeView === "search" ? "block" : "none" }} className="px-4 py-3">
                        <GameSearchResults signedIn={!guest} onGameAdded={(row) => row && handleAddRow(row)} onOpenPreview={handleOpenPreview} />
                    </div>
                </div>
            </div>

            {previewIgdbId !== null && (
                <GamePreviewModal
                    igdbId={previewIgdbId}
                    onClose={() => setPreviewIgdbId(null)}
                    libraryRows={rows}
                    onPatchRow={handlePatchRow}
                    onRemoveRow={handleRemoveRow}
                    onAddRow={handleAddRow}
                />
            )}
        </div>
    );

    //Only the guest workspace renders a Provider - every leaf component that
    //persists a mutation falls back to the real server action when it finds
    //none (see workspaceActions.ts), so the authenticated path needs nothing
    //extra here at all.
    if (!guest) return content;

    return (
        <LibraryActionsProvider value={guestLibraryActions}>
            <ListActionsProvider value={guestListActions}>{content}</ListActionsProvider>
        </LibraryActionsProvider>
    );
}
