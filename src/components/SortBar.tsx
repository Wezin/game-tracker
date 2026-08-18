"use client";

import { LIBRARY_SORT_COLUMNS, type LibrarySortKey, type SortDir } from "@/lib/librarySort";

//The grid's equivalent of the table's clickable column headers - same sort
//options, same toggle behaviour, just rendered as a toolbar since a card grid
//has no header row to click.
export function SortBar({
    sortKey,
    sortDir,
    onToggleSort,
}: {
    sortKey: LibrarySortKey;
    sortDir: SortDir;
    onToggleSort: (key: LibrarySortKey) => void;
}) {
    return (
        <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--muted)" }}>
                Sort by
            </span>
            {LIBRARY_SORT_COLUMNS.map((col) => (
                <button
                    key={col.key}
                    type="button"
                    className={`btn btn-sm ${sortKey === col.key ? "btn-primary" : "btn-ghost"}`}
                    onClick={() => onToggleSort(col.key)}
                >
                    {col.label}
                    {sortKey === col.key && <span className="text-[10px]">{sortDir === "asc" ? "▲" : "▼"}</span>}
                </button>
            ))}
        </div>
    );
}
