"use client";

import Link from "next/link";
import { StatusBadge } from "./StatusPill";
import type { LibraryRow } from "./LibraryTable";

//Purely presentational, like LibraryTable - LibraryView owns sort/filter/page.
//Status is read-only here; editing status/dates lives in the table (or the
//Game Preview, when available).
export function LibraryGrid({
    rows,
    onOpenPreview,
    highlightedRowId,
    showStatusIcon = true,
    hasAnyRows = true,
}: {
    rows: LibraryRow[];
    onOpenPreview?: (igdbId: number) => void;
    highlightedRowId?: string | null;
    showStatusIcon?: boolean;
    //False only when the library is genuinely empty (not just filtered/searched
    //down to nothing) - swaps the generic empty state for an onboarding one.
    hasAnyRows?: boolean;
}) {
    if (rows.length === 0) {
        return hasAnyRows ? (
            <div className="empty-state mt-3">
                No games match. Try a different search or filter.
            </div>
        ) : (
            <div className="empty-state mt-3">
                Your library is empty. Use the Search tab to find and add games.
            </div>
        );
    }

    return (
        <div className="card-auto-grid mt-3">
            {rows.map((row) => {
                const highlighted = highlightedRowId === row.id;
                const cover = (
                    <div className="cover cover-hover">
                        {row.coverUrl ? (
                            <img src={row.coverUrl} alt={row.title} />
                        ) : (
                            <div className="h-full w-full flex items-center justify-center text-xs" style={{ color: "var(--muted)" }}>
                                No Cover
                            </div>
                        )}
                        {showStatusIcon && <StatusBadge status={row.status} />}
                    </div>
                );
                const title = <div className="mt-2 truncate text-sm font-medium">{row.title}</div>;
                const className = `group relative block text-left w-full${highlighted ? " lib-card-highlighted" : ""}`;

                return onOpenPreview ? (
                    <button id={`row-${row.id}`} key={row.id} type="button" onClick={() => onOpenPreview(row.igdbId)} className={className}>
                        {cover}
                        {title}
                    </button>
                ) : (
                    <Link id={`row-${row.id}`} key={row.id} href={`/games/${row.igdbId}`} className={className}>
                        {cover}
                        {title}
                    </Link>
                );
            })}
        </div>
    );
}
