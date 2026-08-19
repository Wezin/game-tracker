"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { LibraryTable, type LibraryRow } from "./LibraryTable";
import { LibraryGrid } from "./LibraryGrid";
import { SortBar } from "./SortBar";
import { Pagination } from "./Pagination";
import { removeUserGameFromLibrary } from "@/app/actions/library";
import {
    LIBRARY_SORT_COLUMNS,
    LIBRARY_STATUS_FILTERS,
    compareLibraryRows,
    type LibrarySortKey,
    type SortDir,
} from "@/lib/librarySort";

const STORAGE_KEY = "library-view";
const PAGE_SIZE = 24;
export type View = "table" | "grid";
export type FocusRequest = { rowId: string; nonce: number };

//Owns the "rows + optimistic edit" logic that used to live inside LibraryView.
//Pulled into a hook so the unified workspace can lift the same rows up to
//MainWorkspace (shared with the sidebar/header/preview) while the standalone
///library page can still just use it locally - one implementation either way.
export function useLibraryRows(initialRows: LibraryRow[]) {
    const [rows, setRows] = useState(initialRows);
    const [, startTransition] = useTransition();

    function patchRow(id: string, patch: Partial<LibraryRow>) {
        setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    }

    function addRow(row: LibraryRow) {
        setRows((prev) => (prev.some((r) => r.id === row.id) ? prev : [row, ...prev]));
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

    return { rows, setRows, patchRow, addRow, removeRow };
}

//Fully controlled/presentational, like LibraryTable/LibraryGrid - rows, the
//status filter, and their mutation handlers all come from the caller
//(MainWorkspace shares one copy with the sidebar/header/preview; the
//standalone /library page owns its own via useLibraryRows above).
export function LibraryView({
    rows,
    onPatchRow,
    onRemoveRow,
    statusFilter,
    onStatusFilterChange,
    focusRequest,
    onOpenPreview,
}: {
    rows: LibraryRow[];
    onPatchRow: (id: string, patch: Partial<LibraryRow>) => void;
    onRemoveRow: (row: LibraryRow) => void;
    statusFilter: string;
    onStatusFilterChange: (value: string) => void;
    //Both optional: only the unified workspace wires sidebar-driven focus and
    //an in-page preview; the standalone page has neither.
    focusRequest?: FocusRequest | null;
    onOpenPreview?: (igdbId: number) => void;
}) {
    const [view, setView] = useState<View>("table");
    const [search, setSearch] = useState("");
    const [sortKey, setSortKey] = useState<LibrarySortKey>("game");
    const [sortDir, setSortDir] = useState<SortDir>("asc");
    const [page, setPage] = useState(1);
    const [highlightedRowId, setHighlightedRowId] = useState<string | null>(null);
    const lastFocusNonce = useRef<number | null>(null);

    //Read the saved view preference after mount only, so the server-rendered
    //markup (always "table") matches the first client render and React
    //doesn't warn about a hydration mismatch. localStorage is only readable
    //client-side, so this genuinely can't be computed during render - the
    //standard exception to the "no setState in effect" rule.
    useEffect(() => {
        const saved = window.localStorage.getItem(STORAGE_KEY);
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

    const visibleRows = useMemo(() => {
        let filtered = statusFilter === "ALL" ? rows : rows.filter((r) => r.status === statusFilter);
        const term = search.trim().toLowerCase();
        if (term) filtered = filtered.filter((r) => r.title.toLowerCase().includes(term));
        return [...filtered].sort((a, b) => compareLibraryRows(a, b, sortKey, sortDir));
    }, [rows, statusFilter, search, sortKey, sortDir]);

    const totalPages = Math.max(1, Math.ceil(visibleRows.length / PAGE_SIZE));
    const pageRows = visibleRows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    //Sidebar → Library focus: jump to whatever page contains the requested
    //row, highlight it briefly, and scroll it into view once it's painted.
    useEffect(() => {
        if (!focusRequest || focusRequest.nonce === lastFocusNonce.current) return;
        lastFocusNonce.current = focusRequest.nonce;

        const index = visibleRows.findIndex((r) => r.id === focusRequest.rowId);
        if (index === -1) return; //filtered out by search, or not this user's row

        const targetPage = Math.floor(index / PAGE_SIZE) + 1;
        setView("table");
        setPage(targetPage);
        setHighlightedRowId(focusRequest.rowId);

        const timeout = window.setTimeout(() => {
            document.getElementById(`row-${focusRequest.rowId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
        }, 50); //let the page/view change paint first
        const clear = window.setTimeout(() => setHighlightedRowId(null), 2200);
        return () => {
            window.clearTimeout(timeout);
            window.clearTimeout(clear);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [focusRequest]);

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
                    {LIBRARY_STATUS_FILTERS.map((f) => (
                        <button
                            key={f.value}
                            type="button"
                            className={`nav-link pb-3 ${statusFilter === f.value ? "nav-link-active" : ""}`}
                            onClick={() => {
                                onStatusFilterChange(f.value);
                                setPage(1);
                            }}
                        >
                            {f.label}
                        </button>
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
                    onPatchRow={onPatchRow}
                    onRemoveRow={onRemoveRow}
                    onOpenPreview={onOpenPreview}
                    highlightedRowId={highlightedRowId}
                />
            ) : (
                <LibraryGrid rows={pageRows} onOpenPreview={onOpenPreview} highlightedRowId={highlightedRowId} />
            )}

            <Pagination page={page} totalPages={totalPages} onChange={setPage} />
        </div>
    );
}
