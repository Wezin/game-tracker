import type { GameRating, GameStatus } from "@prisma/client";
import { STATUS_ORDER } from "@/components/StatusPill";
import { RATING_ORDER } from "@/components/RatingPill";

//Shared between the table (clickable column headers) and the grid (a sort
//toolbar) so both views offer the exact same sort options and behave
//identically - "universal" sorting, not two slightly different ad-hoc sorts.
export type LibrarySortKey = "game" | "year" | "status" | "rating" | "dateStarted" | "dateFinished" | "recentlyAdded";
export type SortDir = "asc" | "desc";

export type SortableLibraryRow = {
    title: string;
    year: number | null;
    status: GameStatus;
    rating: GameRating | null;
    dateStarted: string | null;
    dateFinished: string | null;
    createdAt: string;
};

export const LIBRARY_SORT_COLUMNS: { key: LibrarySortKey; label: string; defaultDir: SortDir }[] = [
    { key: "game", label: "Game", defaultDir: "asc" },
    { key: "year", label: "Year", defaultDir: "desc" },
    { key: "status", label: "Status", defaultDir: "asc" },
    { key: "rating", label: "Rating", defaultDir: "asc" },
    { key: "dateStarted", label: "Date Started", defaultDir: "desc" },
    { key: "dateFinished", label: "Date Finished", defaultDir: "desc" },
    { key: "recentlyAdded", label: "Recently Added", defaultDir: "desc" },
];

//Status filter options shared by LibraryView's filter tabs and the unified
//workspace's sidebar, so both stay literally in sync (same list, same values).
//Kept in this plain module (not lib/libraryData.ts) since that one is
//server-only and this needs to be importable from client components.
export const LIBRARY_STATUS_FILTERS: { value: string; label: string }[] = [
    { value: "ALL", label: "All" },
    { value: "PLAYING", label: "Playing" },
    { value: "BACKLOG", label: "Backlogged" },
    { value: "COMPLETED", label: "Completed" },
    { value: "PLATINUMED", label: "Platinumed" },
];

const STATUS_RANK: Record<GameStatus, number> = Object.fromEntries(
    STATUS_ORDER.map((s, i) => [s, i])
) as Record<GameStatus, number>;

//A+ (best) -> F (worst), matching RATING_ORDER's own order.
const RATING_RANK: Record<GameRating, number> = Object.fromEntries(
    RATING_ORDER.map((r, i) => [r, i])
) as Record<GameRating, number>;

function compareNullableTime(a: string | null, b: string | null, dir: SortDir) {
    if (a === null && b === null) return 0;
    if (a === null) return 1; // blanks always sink to the bottom
    if (b === null) return -1;
    const diff = new Date(a).getTime() - new Date(b).getTime();
    return dir === "asc" ? diff : -diff;
}

export function compareLibraryRows<T extends SortableLibraryRow>(a: T, b: T, key: LibrarySortKey, dir: SortDir): number {
    switch (key) {
        case "game":
            return dir === "asc" ? a.title.localeCompare(b.title) : b.title.localeCompare(a.title);
        case "year": {
            if (a.year === null && b.year === null) return 0;
            if (a.year === null) return 1;
            if (b.year === null) return -1;
            return dir === "asc" ? a.year - b.year : b.year - a.year;
        }
        case "status": {
            const diff = STATUS_RANK[a.status] - STATUS_RANK[b.status];
            return dir === "asc" ? diff : -diff;
        }
        case "rating": {
            //Unrated games always sink to the bottom, same convention as the
            //nullable date fields below - regardless of asc/desc.
            if (a.rating === null && b.rating === null) return 0;
            if (a.rating === null) return 1;
            if (b.rating === null) return -1;
            const diff = RATING_RANK[a.rating] - RATING_RANK[b.rating];
            return dir === "asc" ? diff : -diff;
        }
        case "dateStarted":
            return compareNullableTime(a.dateStarted, b.dateStarted, dir);
        case "dateFinished":
            return compareNullableTime(a.dateFinished, b.dateFinished, dir);
        case "recentlyAdded":
            return compareNullableTime(a.createdAt, b.createdAt, dir);
        default:
            return 0;
    }
}
