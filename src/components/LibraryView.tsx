"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { LibraryTable, type LibraryRow } from "./LibraryTable";
import { LibraryGrid } from "./LibraryGrid";
import { SortBar } from "./SortBar";
import { removeUserGameFromLibrary } from "@/app/actions/library";
import {
    LIBRARY_SORT_COLUMNS,
    LIBRARY_STATUS_FILTERS,
    compareLibraryRows,
    type LibrarySortKey,
    type SortDir,
} from "@/lib/librarySort";

const VIEW_STORAGE_KEY = "library-view";
const STATUS_ICON_STORAGE_KEY = "library-show-status-icon";
//Initial/incremental batch size for the Library's "Load more" behaviour
//(both table and grid) - the full filtered/sorted row list already lives in
//memory (see visibleRows below), so this is purely how many of it are
//rendered at once, not a server-side page.
const BATCH_SIZE = 40;
export type View = "table" | "grid";
export type FocusRequest = { rowId: string; nonce: number };

//Owns the "rows + optimistic edit" logic that used to live inside LibraryView.
//Pulled into a hook so the unified workspace can lift the same rows up to
//MainWorkspace (shared with the sidebar/header/preview) while the standalone
///library page can still just use it locally - one implementation either way.
//`guest` is an explicit param rather than reading the workspace-actions
//Context (like every other leaf component here does) because this hook runs
//directly inside MainWorkspace's own render, above where any Provider it
//renders would be visible to useContext.
export function useLibraryRows(initialRows: LibraryRow[], guest = false) {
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
        if (guest) return; //nothing to persist - the optimistic removal above is the whole story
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

//Owns search/sort. Pulled out for the same reason as useLibraryRows above -
//the unified workspace's sidebar now renders the search box and sort pills
//itself (see GameSidebar), so this state has to live above both GameSidebar
//and LibraryView, in MainWorkspace. The standalone /library page still uses
//this hook too, just locally, and keeps rendering its own controls.
export function useLibrarySearchSort() {
    const [search, setSearch] = useState("");
    const [sortKey, setSortKey] = useState<LibrarySortKey>("game");
    const [sortDir, setSortDir] = useState<SortDir>("asc");

    function toggleSort(key: LibrarySortKey) {
        if (key === sortKey) {
            setSortDir((d) => (d === "asc" ? "desc" : "asc"));
        } else {
            setSortKey(key);
            setSortDir(LIBRARY_SORT_COLUMNS.find((c) => c.key === key)!.defaultDir);
        }
    }

    //Direct setter (as opposed to toggleSort's "click again to flip direction")
    //for the sidebar's single sort <select>, which picks an exact key+direction
    //combination in one choice rather than toggling.
    function setSort(key: LibrarySortKey, dir: SortDir) {
        setSortKey(key);
        setSortDir(dir);
    }

    return { search, setSearch, sortKey, sortDir, toggleSort, setSort };
}

//Fully controlled/presentational, like LibraryTable/LibraryGrid - rows and
//their mutation handlers always come from the caller. search/sort/statusFilter
//are *optionally* controlled: the unified workspace drives search/sort from
//the sidebar (hideSearchAndSort) and never exposes status filtering at all
//(no onStatusFilterChange -> tabs just don't render); the standalone /library
//page passes neither and gets fully self-contained controls, unchanged.
export function LibraryView({
    rows,
    onPatchRow,
    onRemoveRow,
    search,
    onSearchChange,
    sortKey,
    sortDir,
    onToggleSort,
    hideSearchAndSort = false,
    statusFilter = "ALL",
    onStatusFilterChange,
    focusRequest,
    onOpenPreview,
    fillHeight = false,
}: {
    rows: LibraryRow[];
    onPatchRow: (id: string, patch: Partial<LibraryRow>) => void;
    onRemoveRow: (row: LibraryRow) => void;
    search: string;
    onSearchChange: (value: string) => void;
    sortKey: LibrarySortKey;
    sortDir: SortDir;
    onToggleSort: (key: LibrarySortKey) => void;
    //The unified workspace's sidebar already renders the search box + sort
    //pills, driving the same search/sortKey/sortDir passed in above - so this
    //hides LibraryView's own copies of those controls (the Rows/Big cards
    //toggle stays either way). The standalone page leaves this off.
    hideSearchAndSort?: boolean;
    //Omit onStatusFilterChange entirely to disable status filtering (no tabs
    //rendered, statusFilter forced to "ALL") - what the unified workspace
    //does now that filtering lives nowhere in the UI (Status is a sort option
    //instead). The standalone page still passes both for its own tabs.
    statusFilter?: string;
    onStatusFilterChange?: (value: string) => void;
    //Both optional: only the unified workspace wires sidebar-driven focus and
    //an in-page preview; the standalone page has neither.
    focusRequest?: FocusRequest | null;
    onOpenPreview?: (igdbId: number) => void;
    //Only the unified workspace opts in (see MainWorkspace) - lets the table
    //view's own wrapper grow to fill whatever vertical space its flex
    //container actually has (e.g. more room once the profile header
    //collapses) instead of a fixed max-height. The standalone /library page
    //has no such flex-height ancestor to fill, so it leaves this off and
    //keeps the table's existing fixed-height behavior unchanged.
    fillHeight?: boolean;
}) {
    const [view, setView] = useState<View>("table");
    const [showStatusIcon, setShowStatusIcon] = useState(true);
    const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);
    const [highlightedRowId, setHighlightedRowId] = useState<string | null>(null);
    const lastFocusNonce = useRef<number | null>(null);

    //Read the saved view/status-icon preferences after mount only, so the
    //server-rendered markup matches the first client render and React
    //doesn't warn about a hydration mismatch. localStorage is only readable
    //client-side, so this genuinely can't be computed during render - the
    //standard exception to the "no setState in effect" rule.
    useEffect(() => {
        const savedView = window.localStorage.getItem(VIEW_STORAGE_KEY);
        if (savedView === "table" || savedView === "grid") setView(savedView);
        const savedIcon = window.localStorage.getItem(STATUS_ICON_STORAGE_KEY);
        if (savedIcon === "0") setShowStatusIcon(false);
    }, []);

    function selectView(next: View) {
        setView(next);
        setVisibleCount(BATCH_SIZE);
        window.localStorage.setItem(VIEW_STORAGE_KEY, next);
    }

    function toggleShowStatusIcon() {
        setShowStatusIcon((prev) => {
            const next = !prev;
            window.localStorage.setItem(STATUS_ICON_STORAGE_KEY, next ? "1" : "0");
            return next;
        });
    }

    const visibleRows = useMemo(() => {
        let filtered = statusFilter === "ALL" ? rows : rows.filter((r) => r.status === statusFilter);
        const term = search.trim().toLowerCase();
        if (term) filtered = filtered.filter((r) => r.title.toLowerCase().includes(term));
        return [...filtered].sort((a, b) => compareLibraryRows(a, b, sortKey, sortDir));
    }, [rows, statusFilter, search, sortKey, sortDir]);

    //Resets the visible batch back to the first BATCH_SIZE whenever the
    //*result set's composition* changes (search/filter/sort) - a plain edit
    //to an already-visible row (status/rating/review/etc, which changes
    //`rows` but not these) deliberately does not reset it, or every rating
    //change would collapse the list back down while you're scrolled through it.
    //View-switching resets it too, but via selectView() below instead of a
    //`view` dependency here - the sidebar's focus-jump effect further down
    //also calls setView, and if this effect watched `view` it would fire
    //right after and stomp the batch size it just grew to reveal that row.
    useEffect(() => {
        setVisibleCount(BATCH_SIZE);
    }, [statusFilter, search, sortKey, sortDir]);

    const shownRows = visibleRows.slice(0, visibleCount);
    const hasMore = visibleCount < visibleRows.length;

    //Sidebar → Library focus: grow the visible batch to cover the requested
    //row (if it isn't already), highlight it, and scroll it into view once painted.
    useEffect(() => {
        if (!focusRequest || focusRequest.nonce === lastFocusNonce.current) return;
        lastFocusNonce.current = focusRequest.nonce;

        const index = visibleRows.findIndex((r) => r.id === focusRequest.rowId);
        if (index === -1) return; //filtered out by search, or not this user's row

        setView("table");
        setVisibleCount((c) => Math.max(c, index + 1));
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
        <div className={fillHeight && view === "table" ? "lib-view-fill" : undefined}>
            <div className="flex flex-wrap items-center gap-3">
                {!hideSearchAndSort && (
                    <input
                        value={search}
                        onChange={(e) => onSearchChange(e.target.value)}
                        placeholder="Search your library…"
                        className="input max-w-xs py-2 text-sm"
                        aria-label="Search your library"
                    />
                )}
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
                {view === "grid" && (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={toggleShowStatusIcon}>
                        {showStatusIcon ? "Hide status & rating" : "Show status & rating"}
                    </button>
                )}
            </div>

            {/* Status filtering is only offered when the caller wants it (the
                standalone /library page) - the unified workspace has no filter UI
                at all anymore (Status is a sort option, in the sidebar, instead). */}
            {view === "grid" && onStatusFilterChange && (
                <div className="mt-4 flex gap-6 border-b" style={{ borderColor: "var(--border)" }}>
                    {LIBRARY_STATUS_FILTERS.map((f) => (
                        <button
                            key={f.value}
                            type="button"
                            className={`nav-link pb-3 ${statusFilter === f.value ? "nav-link-active" : ""}`}
                            onClick={() => onStatusFilterChange(f.value)}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>
            )}

            {!hideSearchAndSort && view === "grid" && (
                <SortBar sortKey={sortKey} sortDir={sortDir} onToggleSort={onToggleSort} />
            )}

            {view === "table" ? (
                <LibraryTable
                    rows={shownRows}
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onToggleSort={onToggleSort}
                    onPatchRow={onPatchRow}
                    onRemoveRow={onRemoveRow}
                    onOpenPreview={onOpenPreview}
                    highlightedRowId={highlightedRowId}
                    hasAnyRows={rows.length > 0}
                />
            ) : (
                <LibraryGrid
                    rows={shownRows}
                    onPatchRow={onPatchRow}
                    onOpenPreview={onOpenPreview}
                    highlightedRowId={highlightedRowId}
                    showStatusIcon={showStatusIcon}
                    hasAnyRows={rows.length > 0}
                />
            )}

            {hasMore && (
                <div className="mt-8 flex justify-center">
                    <button type="button" className="btn btn-ghost" onClick={() => setVisibleCount((c) => c + BATCH_SIZE)}>
                        Load More ({visibleRows.length - visibleCount} more)
                    </button>
                </div>
            )}
        </div>
    );
}
