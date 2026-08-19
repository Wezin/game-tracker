"use client";

import { useState } from "react";
import { LibraryView, useLibraryRows } from "./LibraryView";
import type { LibraryRow } from "./LibraryTable";

//Thin client bridge for the standalone /library route: LibraryView is now
//fully controlled (rows/statusFilter live wherever the caller wants them, so
//the unified workspace can share them with the sidebar/header/preview), so
//this page just needs to own its own local copy the same way MainWorkspace
//does, via the same useLibraryRows hook.
export function LibraryPageClient({ initialRows }: { initialRows: LibraryRow[] }) {
    const { rows, patchRow, removeRow } = useLibraryRows(initialRows);
    const [statusFilter, setStatusFilter] = useState("ALL");

    return (
        <LibraryView
            rows={rows}
            onPatchRow={patchRow}
            onRemoveRow={removeRow}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
        />
    );
}
