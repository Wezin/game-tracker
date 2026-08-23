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
import type { LibraryRow } from "./LibraryTable";
import type { ListCardData } from "./SortableLists";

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

    const guestActivityLog = useGuestActivityLog();
    const guestLibraryActions = useGuestLibraryActions(rows, guestActivityLog.pushActivity);
    const guestListActions = useGuestListsActions();
    const effectiveActivity = guest ? guestActivityLog.activity : activity;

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
                    <div style={{ display: activeView === "library" ? "block" : "none" }} className="px-4 py-3">
                        <LibraryView
                            rows={rows}
                            onPatchRow={patchRow}
                            onRemoveRow={removeRow}
                            search={search}
                            onSearchChange={setSearch}
                            sortKey={sortKey}
                            sortDir={sortDir}
                            onToggleSort={toggleSort}
                            hideSearchAndSort
                            focusRequest={focusRequest}
                            onOpenPreview={handleOpenPreview}
                        />
                    </div>

                    <div style={{ display: activeView === "lists" ? "block" : "none" }}>
                        <ListsWorkspace initialLists={initialLists} libraryRows={rows} onOpenPreview={handleOpenPreview} />
                    </div>

                    <div style={{ display: activeView === "search" ? "block" : "none" }} className="px-4 py-3">
                        <GameSearchResults signedIn={!guest} onGameAdded={(row) => row && addRow(row)} onOpenPreview={handleOpenPreview} />
                    </div>
                </div>
            </div>

            {previewIgdbId !== null && (
                <GamePreviewModal
                    igdbId={previewIgdbId}
                    onClose={() => setPreviewIgdbId(null)}
                    libraryRows={rows}
                    onPatchRow={patchRow}
                    onRemoveRow={removeRow}
                    onAddRow={addRow}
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
