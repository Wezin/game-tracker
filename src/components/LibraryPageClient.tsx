"use client";

import { useState } from "react";
import { LibraryView, useLibraryRows, useLibrarySearchSort } from "./LibraryView";
import type { LibraryRow } from "./LibraryTable";

//Thin client bridge for the standalone /library route: LibraryView is now
//fully controlled (rows/search/sort/statusFilter all live wherever the caller
//wants them, so the unified workspace can share them with the sidebar/header/
//preview), so this page just owns its own local copies the same way
//MainWorkspace does, via the same hooks, and renders LibraryView's own
//search/sort controls (no hideSearchAndSort) plus its own status filter tabs.
export function LibraryPageClient({ initialRows }: { initialRows: LibraryRow[] }) {
    const { rows, patchRow, removeRow } = useLibraryRows(initialRows);
    const { search, setSearch, sortKey, sortDir, toggleSort } = useLibrarySearchSort();
    const [statusFilter, setStatusFilter] = useState("ALL");

    return (
        <LibraryView
            rows={rows}
            onPatchRow={patchRow}
            onRemoveRow={removeRow}
            search={search}
            onSearchChange={setSearch}
            sortKey={sortKey}
            sortDir={sortDir}
            onToggleSort={toggleSort}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
        />
    );
}
