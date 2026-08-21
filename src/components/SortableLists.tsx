"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { reorderLists, removeList } from "@/app/actions/lists";
import { useListActionsContext } from "@/lib/workspaceActions";
import { ConfirmDialog } from "./ConfirmDialog";
import { EmptyListsAdvertisement } from "./EmptyListsAdvertisement";

export type ListCardData = {
    id: string;
    name: string;
    itemCount: number;
    covers: (string | null)[]; // up to 4, left-to-right/top-to-bottom
};

//Fully controlled, like LibraryTable/LibraryGrid - `lists` and its setter come
//from the caller (the unified workspace's ListsWorkspace owns one shared copy;
//the standalone /lists page owns its own local copy) so a list created/edited
//elsewhere on the page is reflected here without a refetch.
//`onDelete`/`onSelectList` are optional: when absent, cards fall back to the
//original standalone behaviour (redirecting delete form, navigating link).
export function SortableLists({
    lists,
    onListsChange,
    onDelete,
    onSelectList,
}: {
    lists: ListCardData[];
    onListsChange: (next: ListCardData[]) => void;
    onDelete?: (listId: string) => void;
    onSelectList?: (id: string) => void;
}) {
    const [editing, setEditing] = useState(false);
    const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);
    const dragIndexRef = useRef<number | null>(null);
    const [, startTransition] = useTransition();
    //No Provider (every route but the guest workspace) -> today's exact
    //behaviour, unchanged.
    const ctx = useListActionsContext();
    const persistReorderLists = ctx?.reorderLists ?? reorderLists;

    function persistOrder(next: ListCardData[]) {
        startTransition(async () => {
            try {
                await persistReorderLists(next.map((l) => l.id));
            } catch {
                //Reordering is low-stakes and rare enough that a silent no-op on
                //failure (order just reverts next page load) is fine here.
            }
        });
    }

    function handleDragStart(index: number) {
        dragIndexRef.current = index;
    }

    function handleDragOver(e: React.DragEvent, overIndex: number) {
        e.preventDefault();
        const from = dragIndexRef.current;
        if (from === null || from === overIndex) return;

        const next = [...lists];
        const [moved] = next.splice(from, 1);
        next.splice(overIndex, 0, moved);
        onListsChange(next);
        dragIndexRef.current = overIndex;
    }

    function handleDragEnd() {
        dragIndexRef.current = null;
        persistOrder(lists);
    }

    if (lists.length === 0) {
        return <EmptyListsAdvertisement />;
    }

    const confirmingList = confirmingDeleteId ? lists.find((l) => l.id === confirmingDeleteId) : null;

    return (
        <div>
            <div className="mt-6">
                <button
                    type="button"
                    className={`btn btn-sm ${editing ? "btn-primary" : "btn-ghost"}`}
                    onClick={() => setEditing((e) => !e)}
                >
                    {editing ? "Done" : "Edit"}
                </button>
                {editing && (
                    <span className="ml-3 text-xs" style={{ color: "var(--muted)" }}>
                        Drag to reorder
                    </span>
                )}
            </div>

            <ul className="mt-4 grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
                {lists.map((list, index) => (
                    <li
                        key={list.id}
                        draggable={editing}
                        onDragStart={() => handleDragStart(index)}
                        onDragOver={(e) => handleDragOver(e, index)}
                        onDragEnd={handleDragEnd}
                        className="relative"
                        style={{ cursor: editing ? "grab" : undefined }}
                    >
                        {editing && (
                            onDelete ? (
                                <button
                                    type="button"
                                    onClick={() => setConfirmingDeleteId(list.id)}
                                    className="list-delete-btn absolute right-1.5 top-1.5 z-10"
                                    title="Delete list"
                                    aria-label="Delete list"
                                >
                                    ×
                                </button>
                            ) : (
                                <form action={removeList} className="absolute right-1.5 top-1.5 z-10">
                                    <input type="hidden" name="listId" value={list.id} />
                                    <button
                                        type="submit"
                                        className="list-delete-btn"
                                        title="Delete list"
                                        aria-label="Delete list"
                                    >
                                        ×
                                    </button>
                                </form>
                            )
                        )}

                        <CardBody list={list} editing={editing} onSelectList={onSelectList} />
                    </li>
                ))}
            </ul>

            {confirmingList && onDelete && (
                <ConfirmDialog
                    title="Delete list?"
                    message={`"${confirmingList.name}" and its ${confirmingList.itemCount} game${confirmingList.itemCount === 1 ? "" : "s"} entries will be deleted. This can't be undone.`}
                    confirmLabel="Delete"
                    onConfirm={() => {
                        onDelete(confirmingList.id);
                        setConfirmingDeleteId(null);
                    }}
                    onCancel={() => setConfirmingDeleteId(null)}
                />
            )}
        </div>
    );
}

function CardBody({
    list,
    editing,
    onSelectList,
}: {
    list: ListCardData;
    editing: boolean;
    onSelectList?: (id: string) => void;
}) {
    const grid = (
        <div className="grid grid-cols-2 gap-1.5">
            {Array.from({ length: 4 }).map((_, i) => {
                const cover = list.covers[i] ?? null;
                return (
                    <div
                        key={i}
                        className="aspect-square overflow-hidden rounded-lg"
                        style={{ background: "var(--surface-2)", border: "1px solid var(--border)" }}
                    >
                        {cover ? (
                            <img src={cover} alt="" className="h-full w-full object-cover" />
                        ) : (
                            <div className="flex h-full w-full items-center justify-center text-[10px]" style={{ color: "var(--muted-2)" }}>
                                Empty
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );

    const title = (
        <div className="mt-2 truncate text-sm font-semibold">
            {list.name} <span style={{ color: "var(--muted)" }}>({list.itemCount})</span>
        </div>
    );

    if (editing) {
        return (
            <div className="card block p-3">
                {grid}
                {title}
            </div>
        );
    }

    if (onSelectList) {
        return (
            <button type="button" onClick={() => onSelectList(list.id)} className="card card-hover block w-full p-3 text-left">
                {grid}
                {title}
            </button>
        );
    }

    return (
        <Link href={`/lists/${list.id}`} className="card card-hover block p-3">
            {grid}
            {title}
        </Link>
    );
}
