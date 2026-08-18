"use client";

import Link from "next/link";
import type { GameStatus } from "@prisma/client";
import { StatusSelect } from "./StatusSelect";
import { DateCell } from "./DateCell";
import { LIBRARY_SORT_COLUMNS, type LibrarySortKey, type SortDir } from "@/lib/librarySort";

export type LibraryRow = {
    id: string;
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
}: {
    rows: LibraryRow[];
    sortKey: LibrarySortKey;
    sortDir: SortDir;
    onToggleSort: (key: LibrarySortKey) => void;
    onPatchRow: (id: string, patch: Partial<LibraryRow>) => void;
    onRemoveRow: (row: LibraryRow) => void;
}) {
    function handleRemove(row: LibraryRow) {
        if (!window.confirm(`Remove "${row.title}" from your library?`)) return;
        onRemoveRow(row);
    }

    if (rows.length === 0) {
        return (
            <div className="empty-state mt-6">
                No games match. Try a different search or filter.
            </div>
        );
    }

    return (
        <div className="lib-table-wrap mt-6">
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
                        <tr key={row.id}>
                            <td>
                                <Link href={`/games/${row.igdbId}`} className="lib-table-title">
                                    {row.title}
                                </Link>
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
                                    onClick={() => handleRemove(row)}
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
        </div>
    );
}
