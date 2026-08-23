"use client";

import Link from "next/link";
import { StatusBadge } from "./StatusPill";
import { GridStatusMenu } from "./GridStatusMenu";
import type { LibraryRow } from "./LibraryTable";

//Purely presentational, like LibraryTable - LibraryView owns sort/filter/page.
//Status is editable in-place via GridStatusMenu (hover the corner icon) when
//onPatchRow is supplied; falls back to the plain read-only StatusBadge
//otherwise, same as before.
export function LibraryGrid({
    rows,
    onPatchRow,
    onOpenPreview,
    highlightedRowId,
    showStatusIcon = true,
    hasAnyRows = true,
}: {
    rows: LibraryRow[];
    //Optional: enables the hover "..." status-change menu on each card. Every
    //caller of LibraryGrid (via LibraryView) has this today, but it stays
    //optional so a purely read-only grid remains possible.
    onPatchRow?: (id: string, patch: Partial<LibraryRow>) => void;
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
                //Plain read-only badge when there's no way to persist a change
                //(onPatchRow absent) - GridStatusMenu needs it to apply the
                //optimistic update the same way the table/preview do.
                const canEditStatus = showStatusIcon && Boolean(onPatchRow);
                const cover = (
                    <div className="cover cover-hover">
                        {row.coverUrl ? (
                            <img src={row.coverUrl} alt={row.title} />
                        ) : (
                            <div className="h-full w-full flex items-center justify-center text-xs" style={{ color: "var(--muted)" }}>
                                No Cover
                            </div>
                        )}
                        {showStatusIcon && !canEditStatus && <StatusBadge status={row.status} />}
                    </div>
                );
                const title = <div className="mt-2 truncate text-sm font-medium">{row.title}</div>;
                const wrapClassName = `group relative${highlighted ? " lib-card-highlighted" : ""}`;
                const innerClassName = "block text-left w-full";

                return (
                    <div id={`row-${row.id}`} key={row.id} className={wrapClassName}>
                        {onOpenPreview ? (
                            <button type="button" onClick={() => onOpenPreview(row.igdbId)} className={innerClassName}>
                                {cover}
                                {title}
                            </button>
                        ) : (
                            <Link href={`/games/${row.igdbId}`} className={innerClassName}>
                                {cover}
                                {title}
                            </Link>
                        )}
                        {canEditStatus && onPatchRow && (
                            <GridStatusMenu
                                userGameId={row.id}
                                status={row.status}
                                title={row.title}
                                onStatusChange={(status) => onPatchRow(row.id, { status })}
                            />
                        )}
                    </div>
                );
            })}
        </div>
    );
}
