"use client";

import type { LibrarySortKey, SortDir } from "@/lib/librarySort";

//Sidebar's compact equivalent of SortBar's row of pill buttons - one dropdown
//with every key+direction combination, since the sidebar doesn't have room
//for six separate buttons the way the grid's toolbar does.
const SORT_OPTIONS: { key: LibrarySortKey; dir: SortDir; label: string }[] = [
    { key: "game", dir: "asc", label: "Game (A–Z)" },
    { key: "game", dir: "desc", label: "Game (Z–A)" },
    { key: "year", dir: "desc", label: "Year (Newest)" },
    { key: "year", dir: "asc", label: "Year (Oldest)" },
    { key: "status", dir: "asc", label: "Status" },
    { key: "rating", dir: "asc", label: "Rating (Best First)" },
    { key: "rating", dir: "desc", label: "Rating (Worst First)" },
    { key: "dateStarted", dir: "desc", label: "Date Started (Newest)" },
    { key: "dateStarted", dir: "asc", label: "Date Started (Oldest)" },
    { key: "dateFinished", dir: "desc", label: "Date Finished (Newest)" },
    { key: "dateFinished", dir: "asc", label: "Date Finished (Oldest)" },
    { key: "recentlyAdded", dir: "desc", label: "Recently Added (Newest)" },
    { key: "recentlyAdded", dir: "asc", label: "Recently Added (Oldest)" },
];

export function SortSelect({
    sortKey,
    sortDir,
    onChange,
}: {
    sortKey: LibrarySortKey;
    sortDir: SortDir;
    onChange: (key: LibrarySortKey, dir: SortDir) => void;
}) {
    const value = `${sortKey}:${sortDir}`;

    return (
        <select
            value={value}
            onChange={(e) => {
                const [key, dir] = e.target.value.split(":") as [LibrarySortKey, SortDir];
                onChange(key, dir);
            }}
            className="select-field py-1.5 text-xs"
            aria-label="Sort your library"
        >
            {SORT_OPTIONS.map((opt) => (
                <option key={`${opt.key}:${opt.dir}`} value={`${opt.key}:${opt.dir}`}>
                    {opt.label}
                </option>
            ))}
        </select>
    );
}
