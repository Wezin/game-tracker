"use client";

import Link from "next/link";
import { StatusBadge } from "./StatusPill";
import type { LibraryRow } from "./LibraryTable";

//Purely presentational, like LibraryTable - LibraryView owns sort/filter/page.
//Status is read-only here; editing status/dates lives in the table (or the
//game detail page).
export function LibraryGrid({ rows }: { rows: LibraryRow[] }) {
    if (rows.length === 0) {
        return (
            <div className="empty-state mt-6">
                No games match. Try a different search or filter.
            </div>
        );
    }

    return (
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-8">
            {rows.map((row) => (
                <Link key={row.id} href={`/games/${row.igdbId}`} className="group relative block">
                    <div className="cover cover-hover">
                        {row.coverUrl ? (
                            <img src={row.coverUrl} alt={row.title} />
                        ) : (
                            <div className="h-full w-full flex items-center justify-center text-xs" style={{ color: "var(--muted)" }}>
                                No Cover
                            </div>
                        )}
                        <StatusBadge status={row.status} />
                    </div>
                    <div className="mt-2 truncate text-sm font-medium">{row.title}</div>
                </Link>
            ))}
        </div>
    );
}
