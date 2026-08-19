"use client";

import { useState } from "react";
import { ActivityMessage } from "./ActivityMessage";
import { STATUS_ICON, STATUS_FG_VAR } from "./StatusPill";
import { LIBRARY_STATUS_FILTERS } from "@/lib/librarySort";
import type { LibraryRow } from "./LibraryTable";
import type { Activity, Game } from "@prisma/client";

export type SidebarActivity = Pick<Activity, "id" | "type" | "status"> & { game: Pick<Game, "igdbId" | "title"> };

//Steam-library-style persistent sidebar: the same `rows` the Library tab
//renders, just as a compact scrollable list. Single-click focuses the game in
//the Library tab (see MainWorkspace's focusRequest wiring); double-click opens
//the Game Preview directly. Collapses to a thin rail via its own local state.
export function GameSidebar({
    rows,
    statusFilter,
    onStatusFilterChange,
    activity,
    userName,
    onFocusGame,
    onOpenPreview,
}: {
    rows: LibraryRow[];
    statusFilter: string;
    onStatusFilterChange: (value: string) => void;
    activity: SidebarActivity[];
    userName: string | null;
    onFocusGame: (row: LibraryRow) => void;
    onOpenPreview: (igdbId: number) => void;
}) {
    const [collapsed, setCollapsed] = useState(false);
    const [search, setSearch] = useState("");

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
                    ▶
                </button>
            </div>
        );
    }

    const term = search.trim().toLowerCase();
    const visibleRows = rows
        .filter((r) => statusFilter === "ALL" || r.status === statusFilter)
        .filter((r) => !term || r.title.toLowerCase().includes(term))
        .sort((a, b) => a.title.localeCompare(b.title));

    return (
        <aside className="sidebar">
            <div className="sidebar-header">
                <span className="sidebar-title">Library</span>
                <button
                    type="button"
                    className="sidebar-collapse-toggle"
                    onClick={() => setCollapsed(true)}
                    title="Collapse sidebar"
                    aria-label="Collapse sidebar"
                >
                    ◀
                </button>
            </div>

            <div className="sidebar-filters">
                {LIBRARY_STATUS_FILTERS.map((f) => (
                    <button
                        key={f.value}
                        type="button"
                        className={`sidebar-filter-btn ${statusFilter === f.value ? "sidebar-filter-btn-active" : ""}`}
                        onClick={() => onStatusFilterChange(f.value)}
                    >
                        {f.label}
                    </button>
                ))}
            </div>

            <div className="sidebar-search">
                <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter your games…"
                    className="input py-1.5 text-xs"
                    aria-label="Filter sidebar games"
                />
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
                                <ActivityMessage entry={entry} userName={userName} />
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </aside>
    );
}
