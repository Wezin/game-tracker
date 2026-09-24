"use client";

import { useEffect, useState } from "react";
import { ActivityMessage } from "./ActivityMessage";
import { SortSelect } from "./SortSelect";
import { STATUS_ICON, STATUS_FG_VAR } from "./StatusPill";
import { compareLibraryRows, type LibrarySortKey, type SortDir } from "@/lib/librarySort";
import type { LibraryRow } from "./LibraryTable";
import type { Activity, Game } from "@prisma/client";

//createdAt kept as an ISO string (not Activity's own Date type) - matches
//every other timestamp already crossing the server/client boundary in this
//app (LibraryRow's dateStarted/dateFinished/createdAt), so there's one
//consistent representation to reason about instead of two.
export type SidebarActivity = Pick<Activity, "id" | "type" | "status" | "rating"> & {
    createdAt: string;
    game: Pick<Game, "igdbId" | "title">;
};

const WIDTH_STORAGE_KEY = "library-sidebar-width";
const DEFAULT_WIDTH = 256;
const MIN_WIDTH = 200;

//"9/21/26" - short enough to sit quietly next to an activity line without
//competing with it; Intl's numeric date format already produces exactly this
//for en-US (no leading zeros, 2-digit year).
function formatActivityDate(iso: string) {
    return new Intl.DateTimeFormat("en-US", { month: "numeric", day: "numeric", year: "2-digit" }).format(new Date(iso));
}

//Steam-library-style persistent sidebar: the same `rows` the Library tab
//renders, just as a compact scrollable list, sorted/searched by the exact
//same shared search/sortKey/sortDir MainWorkspace also hands to LibraryView -
//one set of controls for both, not two. Single-click focuses the game in the
//Library tab (see MainWorkspace's focusRequest wiring); double-click opens
//the Game Preview directly. Collapses to a thin rail, and its width can be
//dragged wider/narrower (capped at half the window width) - both entirely
//local state, since the main content's card grid reflows on its own via CSS
//(see .card-auto-grid) without needing to know the sidebar's exact width.
export function GameSidebar({
    rows,
    search,
    onSearchChange,
    sortKey,
    sortDir,
    onSetSort,
    activity,
    userName,
    onFocusGame,
    onOpenPreview,
    onRemoveActivity,
}: {
    rows: LibraryRow[];
    search: string;
    onSearchChange: (value: string) => void;
    sortKey: LibrarySortKey;
    sortDir: SortDir;
    onSetSort: (key: LibrarySortKey, dir: SortDir) => void;
    activity: SidebarActivity[];
    userName: string | null;
    onFocusGame: (row: LibraryRow) => void;
    onOpenPreview: (igdbId: number) => void;
    onRemoveActivity: (id: string) => void;
}) {
    const [collapsed, setCollapsed] = useState(false);
    const [width, setWidth] = useState(DEFAULT_WIDTH);
    const [resizing, setResizing] = useState(false);

    //Restore the saved width after mount only, so SSR/first client render both
    //use DEFAULT_WIDTH and stay in sync (no hydration mismatch warning).
    useEffect(() => {
        const saved = Number(window.localStorage.getItem(WIDTH_STORAGE_KEY));
        // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable client-side
        if (Number.isFinite(saved) && saved > 0) setWidth(saved);
    }, []);

    function handleResizeStart(e: React.MouseEvent) {
        e.preventDefault();
        setResizing(true);
        const startX = e.clientX;
        const startWidth = width;
        const maxWidth = window.innerWidth / 2; // "only half way through the screen"
        let latest = startWidth;

        function onMove(moveEvent: MouseEvent) {
            latest = Math.min(maxWidth, Math.max(MIN_WIDTH, startWidth + (moveEvent.clientX - startX)));
            setWidth(latest);
        }
        function onUp() {
            setResizing(false);
            window.removeEventListener("mousemove", onMove);
            window.removeEventListener("mouseup", onUp);
            window.localStorage.setItem(WIDTH_STORAGE_KEY, String(latest));
        }
        window.addEventListener("mousemove", onMove);
        window.addEventListener("mouseup", onUp);
    }

    if (collapsed) {
        return (
            <div className="sidebar sidebar-collapsed">
                <button
                    type="button"
                    className="sidebar-collapse-toggle"
                    onClick={() => setCollapsed(false)}
                    title="Expand library sidebar"
                    aria-label="Expand library sidebar"
                >
                    »
                </button>
            </div>
        );
    }

    const term = search.trim().toLowerCase();
    const visibleRows = rows
        .filter((r) => !term || r.title.toLowerCase().includes(term))
        .sort((a, b) => compareLibraryRows(a, b, sortKey, sortDir));

    return (
        <aside className="sidebar" style={{ width }}>
            <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize library sidebar"
                className="sidebar-resize-handle"
                data-active={resizing}
                onMouseDown={handleResizeStart}
            />

            <div className="sidebar-header">
                <span className="sidebar-title">Library</span>
                <button
                    type="button"
                    className="sidebar-collapse-toggle"
                    onClick={() => setCollapsed(true)}
                    title="Collapse sidebar"
                    aria-label="Collapse sidebar"
                >
                    «
                </button>
            </div>

            <div className="sidebar-search">
                <input
                    value={search}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Search your library…"
                    className="input py-1.5 text-xs"
                    aria-label="Search your library"
                />
            </div>

            <div className="sidebar-sort">
                <span className="sidebar-title">Sort by</span>
                <SortSelect sortKey={sortKey} sortDir={sortDir} onChange={onSetSort} />
            </div>

            <div className="sidebar-game-list">
                {visibleRows.length === 0 ? (
                    <p className="px-3 py-4 text-xs" style={{ color: "var(--muted-2)" }}>No games match.</p>
                ) : (
                    visibleRows.map((row) => (
                        <button
                            key={row.id}
                            type="button"
                            className="sidebar-game-row"
                            onClick={() => onFocusGame(row)}
                            onDoubleClick={() => onOpenPreview(row.igdbId)}
                            title={`${row.title} - click to find in Library, double-click to preview`}
                        >
                            <span className="sidebar-game-cover">
                                {row.coverUrl ? <img src={row.coverUrl} alt="" /> : null}
                            </span>
                            <span className="sidebar-game-title">{row.title}</span>
                            <span className="sidebar-game-status" style={{ color: STATUS_FG_VAR[row.status] }}>
                                {STATUS_ICON[row.status]}
                            </span>
                        </button>
                    ))
                )}
            </div>

            <div className="sidebar-activity">
                <div className="sidebar-title">Recent Activity</div>
                {activity.length === 0 ? (
                    <p className="mt-2 text-xs" style={{ color: "var(--muted-2)" }}>No recent activity</p>
                ) : (
                    <div className="mt-2 space-y-2">
                        {activity.map((entry) => (
                            <div key={entry.id} className="sidebar-activity-item">
                                <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0 flex-1">
                                        <ActivityMessage entry={entry} userName={userName} />
                                        <div className="mt-1 text-[10px]" style={{ color: "var(--muted-2)" }}>
                                            {formatActivityDate(entry.createdAt)}
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => onRemoveActivity(entry.id)}
                                        className="sidebar-activity-clear-btn"
                                        title="Clear this activity"
                                        aria-label="Clear this activity"
                                    >
                                        ×
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </aside>
    );
}
