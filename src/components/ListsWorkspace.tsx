"use client";

import { useMemo, useState } from "react";
import { SortableLists, type ListCardData } from "./SortableLists";
import { ListDetailEditor } from "./ListDetailEditor";
import { CreateListModal } from "./CreateListModal";
import { getListDetail, createListInline, removeListInline } from "@/app/actions/lists";
import { useListActionsContext } from "@/lib/workspaceActions";
import type { LibraryRow } from "./LibraryTable";

type ListDetail = NonNullable<Awaited<ReturnType<typeof getListDetail>>>;

//Lists tab body: the grid (SortableLists, now controlled) or the selected
//list's detail (ListDetailEditor, fetched via getListDetail) inline - nothing
//here navigates away from the unified workspace.
export function ListsWorkspace({
    initialLists,
    libraryRows,
    onOpenPreview,
}: {
    initialLists: ListCardData[];
    libraryRows: LibraryRow[];
    onOpenPreview: (igdbId: number) => void;
}) {
    const [lists, setLists] = useState(initialLists);
    const [selectedListId, setSelectedListId] = useState<string | null>(null);
    const [listDetail, setListDetail] = useState<ListDetail | null>(null);
    const [loadingDetail, setLoadingDetail] = useState(false);
    const [showCreateModal, setShowCreateModal] = useState(false);
    //No Provider (every route but the guest workspace) -> today's exact
    //behaviour, unchanged.
    const ctx = useListActionsContext();
    const persistGetDetail = ctx?.getDetail ?? getListDetail;
    const persistCreateList = ctx?.createList ?? createListInline;
    const persistRemoveList = ctx?.removeList ?? removeListInline;

    //Drives SortableLists' cover filtering (see its own `libraryGameIds`
    //comment) so a game removed from the library disappears from every list's
    //preview collage immediately, not just the one currently open.
    const libraryGameIds = useMemo(() => new Set(libraryRows.map((r) => r.gameId)), [libraryRows]);

    async function openList(id: string) {
        setSelectedListId(id);
        setLoadingDetail(true);
        setListDetail(null);
        try {
            const detail = await persistGetDetail(id);
            setListDetail(detail);
        } finally {
            setLoadingDetail(false);
        }
    }

    function handleBack() {
        setSelectedListId(null);
        setListDetail(null);
    }

    async function handleCreate(name: string, description: string) {
        const newList = await persistCreateList(name, description);
        setLists((prev) => [...prev, newList]);
        setShowCreateModal(false);
        await openList(newList.id);
    }

    function handleDelete(listId: string) {
        //Confirmation already happened in SortableLists (ConfirmDialog) before
        //onDelete is even called - no need to ask twice.
        setLists((prev) => prev.filter((l) => l.id !== listId));
        void persistRemoveList(listId).catch(() => {
            //Low-stakes - matches SortableLists' own reorder-failure tolerance;
            //worst case it reappears next load.
        });
    }

    function handleSummaryChange(summary: { name: string; itemCount: number; covers: { gameId: string; coverUrl: string | null }[] }) {
        if (!selectedListId) return;
        setLists((prev) => prev.map((l) => (l.id === selectedListId ? { ...l, ...summary } : l)));
    }

    if (selectedListId) {
        return (
            <div className="px-4 py-3">
                {loadingDetail && <p className="text-sm" style={{ color: "var(--muted)" }}>Loading…</p>}
                {!loadingDetail && !listDetail && (
                    <div>
                        <button type="button" className="btn-text" onClick={handleBack}>← Your Lists</button>
                        <div className="empty-state mt-4">This list couldn&apos;t be found.</div>
                    </div>
                )}
                {!loadingDetail && listDetail && (
                    <ListDetailEditor
                        listId={listDetail.id}
                        initialName={listDetail.name}
                        initialDescription={listDetail.description}
                        createdAtLabel={listDetail.createdAtLabel}
                        initialItems={listDetail.items}
                        onBack={handleBack}
                        onOpenPreview={onOpenPreview}
                        libraryRows={libraryRows}
                        onSummaryChange={handleSummaryChange}
                    />
                )}
            </div>
        );
    }

    return (
        <div className="px-4 py-3">
            <div className="flex items-center justify-between">
                <p className="text-sm" style={{ color: "var(--muted)" }}>
                    {lists.length} list{lists.length === 1 ? "" : "s"}
                </p>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowCreateModal(true)}>
                    Create List
                </button>
            </div>

            <SortableLists
                lists={lists}
                onListsChange={setLists}
                onDelete={handleDelete}
                onSelectList={openList}
                libraryGameIds={libraryGameIds}
            />

            {showCreateModal && (
                <CreateListModal onCreate={handleCreate} onClose={() => setShowCreateModal(false)} />
            )}
        </div>
    );
}
