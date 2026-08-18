"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { LibraryTable, type LibraryRow } from "./LibraryTable";
import { LibraryGrid } from "./LibraryGrid";
import { SortBar } from "./SortBar";
import { Pagination } from "./Pagination";
import { removeUserGameFromLibrary } from "@/app/actions/library";
import { LIBRARY_SORT_COLUMNS, compareLibraryRows, type LibrarySortKey, type SortDir } from "@/lib/librarySort";

const STORAGE_KEY = "library-view";
const PAGE_SIZE = 24;
type View = "table" | "grid";

export function LibraryView({
    initialRows,
    filters,
    activeFilter,
}: {
    initialRows: LibraryRow[];
    filters: { value: string; label: string }[];
    activeFilter: string;
}) {
    const [view, setView] = useState<View>("table");
    const [rows, setRows] = useState(initialRows);
    const [search, setSearch] = useState("");
    const [sortKey, setSortKey] = useState<LibrarySortKey>("game");
    const [sortDir, setSortDir] = useState<SortDir>("asc");
    const [page, setPage] = useState(1);
    const [, startTransition] = useTransition();

    //Read the saved view preference after mount only, so the server-rendered
    //markup (always "table") matches the first client render and React
    //doesn't warn about a hydration mismatch.
    useEffect(() => {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (saved === "table" || saved === "grid") setView(saved);
    }, []);

    function selectView(next: View) {
        setView(next);
        window.localStorage.setItem(STORAGE_KEY, next);
    }

    function toggleSort(key: LibrarySortKey) {
        setPage(1);
        if (key === sortKey) {
            setSortDir((d) => (d === "asc" ? "desc" : "asc"));
        } else {
            setSortKey(key);
            setSortDir(LIBRARY_SORT_COLUMNS.find((c) => c.key === key)!.defaultDir);
        }
    }

    function patchRow(id: string, patch: Partial<LibraryRow>) {
        setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    }

    function removeRow(row: LibraryRow) {
        setRows((prev) => prev.filter((r) => r.id !== row.id)); //optimistic
        startTransition(async () => {
            try {
                await removeUserGameFromLibrary(row.id);
            } catch {
                setRows((prev) => (prev.some((r) => r.id === row.id) ? prev : [...prev, row]));
            }
        });
    }

    const visibleRows = useMemo(() => {
        const term = search.trim().toLowerCase();
        const filtered = term ? rows.filter((r) => r.title.toLowerCase().includes(term)) : rows;
        return [...filtered].sort((a, b) => compareLibraryRows(a, b, sortKey, sortDir));
    }, [rows, search, sortKey, sortDir]);

    const totalPages = Math.max(1, Math.ceil(visibleRows.length / PAGE_SIZE));
    const pageRows = visibleRows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    return (
        <div>
            <div className="mt-6 flex flex-wrap items-center gap-3">
                <input
                    value={search}
                    onChange={(e) => {
                        setSearch(e.target.value);
                        setPage(1);
                    }}
                    placeholder="Search your library…"
                    className="input max-w-xs py-2 text-sm"
                    aria-label="Search your library"
                />
                <div className="inline-flex gap-2">
                    <button
                        type="button"
                        className={`btn btn-sm ${view === "table" ? "btn-primary" : "btn-ghost"}`}
                        onClick={() => selectView("table")}
                    >
                        Rows
                    </button>
                    <button
                        type="button"
                        className={`btn btn-sm ${view === "grid" ? "btn-primary" : "btn-ghost"}`}
                        onClick={() => selectView("grid")}
                    >
                        Big cards
                    </button>
                </div>
            </div>

            {/* Status filtering only makes sense in the grid - the table can already
                sort/group by the Status column, so the tabs would just be redundant there. */}
            {view === "grid" && (
                <div className="mt-4 flex gap-6 border-b" style={{ borderColor: "var(--border)" }}>
                    {filters.map((f) => (
                        <Link
                            key={f.value}
                            className={`nav-link pb-3 ${activeFilter === f.value ? "nav-link-active" : ""}`}
                            href={`/library?status=${f.value}`}
                        >
                            {f.label}
                        </Link>
                    ))}
                </div>
            )}

            {view === "grid" && <SortBar sortKey={sortKey} sortDir={sortDir} onToggleSort={toggleSort} />}

            {view === "table" ? (
                <LibraryTable
                    rows={pageRows}
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onToggleSort={toggleSort}
                    onPatchRow={patchRow}
                    onRemoveRow={removeRow}
                />
            ) : (
                <LibraryGrid rows={pageRows} />
            )}

            <Pagination page={page} totalPages={totalPages} onChange={setPage} />
        </div>
    );
}
