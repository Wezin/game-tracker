"use client";

import { useState } from "react";
import Link from "next/link";
import type { GameStatus } from "@prisma/client";
import { StatusSelect } from "./StatusSelect";
import { DateCell } from "./DateCell";
import { ConfirmDialog } from "./ConfirmDialog";
import { LIBRARY_SORT_COLUMNS, type LibrarySortKey, type SortDir } from "@/lib/librarySort";

export type LibraryRow = {
    id: string;
    gameId: string; // Prisma Game.id - distinct from igdbId, needed to correlate with ListItem.gameId
    igdbId: number;
    title: string;
    year: number | null;
    status: GameStatus;
    dateStarted: string | null;
    dateFinished: string | null;
    coverUrl: string | null;
    createdAt: string;
};

//Purely presentational - LibraryView owns the sorted/filtered/paginated rows
//and the sort state, so switching between this and LibraryGrid never loses
//an in-progress edit or resets the sort.
export function LibraryTable({
    rows,
    sortKey,
    sortDir,
    onToggleSort,
    onPatchRow,
    onRemoveRow,
    onOpenPreview,
    highlightedRowId,
    hasAnyRows = true,
}: {
    rows: LibraryRow[];
    sortKey: LibrarySortKey;
    sortDir: SortDir;
    onToggleSort: (key: LibrarySortKey) => void;
    onPatchRow: (id: string, patch: Partial<LibraryRow>) => void;
    onRemoveRow: (row: LibraryRow) => void;
    //Both optional: the standalone /library page has no in-page preview or
    //sidebar-driven focus to wire up, and falls back to normal navigation.
    onOpenPreview?: (igdbId: number) => void;
    highlightedRowId?: string | null;
    hasAnyRows?: boolean;
}) {
    const [confirmRow, setConfirmRow] = useState<LibraryRow | null>(null);

    if (rows.length === 0) {
        return (
            <div className="empty-state mt-3">
                {hasAnyRows ? "No games match. Try a different search or filter." : "Your library is empty. Use the Search tab to find and add games."}
            </div>
        );
    }

    return (
        <div className="lib-table-wrap mt-3">
            <table className="lib-table">
                <thead>
                    <tr>
                        {LIBRARY_SORT_COLUMNS.map((col) => (
                            <th key={col.key}>
                                <button
                                    type="button"
                                    className="lib-table-sort-btn"
                                    data-active={sortKey === col.key}
                                    onClick={() => onToggleSort(col.key)}
                                >
                                    {col.label}
                                    <span className="lib-table-sort-arrow">
                                        {sortKey === col.key ? (sortDir === "asc" ? "▲" : "▼") : "▲▼"}
                                    </span>
                                </button>
                            </th>
                        ))}
                        <th className="w-10" aria-hidden="true" />
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => (
                        <tr id={`row-${row.id}`} key={row.id} className={highlightedRowId === row.id ? "lib-row-highlighted" : undefined}>
                            <td>
                                {onOpenPreview ? (
                                    <button type="button" onClick={() => onOpenPreview(row.igdbId)} className="lib-table-title text-left">
                                        {row.title}
                                    </button>
                                ) : (
                                    <Link href={`/games/${row.igdbId}`} className="lib-table-title">
                                        {row.title}
                                    </Link>
                                )}
                            </td>
                            <td style={{ color: "var(--muted)" }}>{row.year ?? "—"}</td>
                            <td>
                                <StatusSelect
                                    userGameId={row.id}
                                    status={row.status}
                                    dateFinished={row.dateFinished}
                                    onStatusChange={(status) => onPatchRow(row.id, { status })}
                                    onDateFinishedChange={(dateFinished) => onPatchRow(row.id, { dateFinished })}
                                />
                            </td>
                            <td>
                                <DateCell
                                    userGameId={row.id}
                                    field="dateStarted"
                                    value={row.dateStarted}
                                    onChange={(dateStarted) => onPatchRow(row.id, { dateStarted })}
                                />
                            </td>
                            <td>
                                <DateCell
                                    userGameId={row.id}
                                    field="dateFinished"
                                    value={row.dateFinished}
                                    onChange={(dateFinished) => onPatchRow(row.id, { dateFinished })}
                                />
                            </td>
                            <td>
                                <button
                                    type="button"
                                    onClick={() => setConfirmRow(row)}
                                    className="lib-table-remove-btn flex h-6 w-6 items-center justify-center rounded-full text-sm font-bold"
                                    title="Remove from library"
                                    aria-label={`Remove ${row.title} from library`}
                                >
                                    −
                                </button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>

            {confirmRow && (
                <ConfirmDialog
                    title="Remove from library?"
                    message={`"${confirmRow.title}" will be removed from your library.`}
                    onConfirm={() => {
                        onRemoveRow(confirmRow);
                        setConfirmRow(null);
                    }}
                    onCancel={() => setConfirmRow(null)}
                />
            )}
        </div>
    );
}
