"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { reorderLists, removeList } from "@/app/actions/lists";
import { useListActionsContext } from "@/lib/workspaceActions";
import { ConfirmDialog } from "./ConfirmDialog";
import { EmptyListsAdvertisement } from "./EmptyListsAdvertisement";

export type ListCardData = {
    id: string;
    name: string;
    itemCount: number;
    createdAt: string;
    covers: { gameId: string; coverUrl: string | null }[]; // up to 4, left-to-right/top-to-bottom
};

//"manual" is the array's own order (whatever `lists` is currently in - kept
//in sync with the DB's position column via reorderLists) - every other key
//is a plain derived sort, never written back to `lists`/persisted anywhere.
export type ListSortKey = "manual" | "name" | "created" | "count";
type SortDir = "asc" | "desc";

const LIST_SORT_STORAGE_KEY = "lists-sort";

const LIST_SORT_OPTIONS: { key: ListSortKey; dir: SortDir; label: string }[] = [
    { key: "manual", dir: "asc", label: "Custom Order" },
    { key: "name", dir: "asc", label: "Name (A–Z)" },
    { key: "name", dir: "desc", label: "Name (Z–A)" },
    { key: "created", dir: "desc", label: "Newest Created" },
    { key: "created", dir: "asc", label: "Oldest Created" },
    { key: "count", dir: "desc", label: "Most Games" },
    { key: "count", dir: "asc", label: "Fewest Games" },
];

//Returning 0 for "manual" is deliberate, not a missing case - Array.sort is
//stable, so sorting with an always-0 comparator is a no-op that leaves
//`lists`' own order (the manual/drag order) exactly as it was.
function compareListCards(a: ListCardData, b: ListCardData, key: ListSortKey, dir: SortDir): number {
    switch (key) {
        case "name":
            return dir === "asc" ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name);
        case "created": {
            const diff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
            return dir === "asc" ? diff : -diff;
        }
        case "count": {
            const diff = a.itemCount - b.itemCount;
            return dir === "asc" ? diff : -diff;
        }
        default:
            return 0;
    }
}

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
    libraryGameIds,
}: {
    lists: ListCardData[];
    onListsChange: (next: ListCardData[]) => void;
    onDelete?: (listId: string) => void;
    onSelectList?: (id: string) => void;
    //Only the unified workspace passes this (see ListsWorkspace) - lets a
    //card's cover collage drop a game the instant it's removed from the
    //library, even for a list that isn't currently open, without touching
    //`lists` state itself (covers are filtered at render time only, so the
    //full set comes right back if the game is re-added). The standalone
    ///lists page has no shared library state to filter against and leaves
    //every card's covers exactly as the server sent them.
    libraryGameIds?: Set<string>;
}) {
    const [editing, setEditing] = useState(false);
    const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);
    const [sortKey, setSortKey] = useState<ListSortKey>("manual");
    const [sortDir, setSortDir] = useState<SortDir>("asc");
    const dragIndexRef = useRef<number | null>(null);
    const [, startTransition] = useTransition();
    //No Provider (every route but the guest workspace) -> today's exact
    //behaviour, unchanged.
    const ctx = useListActionsContext();
    const persistReorderLists = ctx?.reorderLists ?? reorderLists;

    //Same hydration-safe "read after mount" pattern as LibraryView's saved
    //view/status-icon prefs - localStorage isn't readable during SSR, so this
    //can't be computed during the first render without a hydration mismatch.
    useEffect(() => {
        const saved = window.localStorage.getItem(LIST_SORT_STORAGE_KEY);
        if (!saved) return;
        const [key, dir] = saved.split(":") as [ListSortKey, SortDir];
        if (LIST_SORT_OPTIONS.some((o) => o.key === key && o.dir === dir)) {
            // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable client-side
            setSortKey(key);
            setSortDir(dir);
        }
    }, []);

    function selectSort(key: ListSortKey, dir: SortDir) {
        setSortKey(key);
        setSortDir(dir);
        window.localStorage.setItem(LIST_SORT_STORAGE_KEY, `${key}:${dir}`);
    }

    //Manual mode shows (and drags) `lists` itself, unmodified - every other
    //mode is a read-only derived view, so dragging is disabled for it below.
    const displayedLists = sortKey === "manual" ? lists : [...lists].sort((a, b) => compareListCards(a, b, sortKey, sortDir));
    const canDrag = editing && sortKey === "manual";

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
            <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                    type="button"
                    className={`btn btn-sm ${editing ? "btn-primary" : "btn-ghost"}`}
                    onClick={() => setEditing((e) => !e)}
                >
                    {editing ? "Done" : "Edit"}
                </button>

                <select
                    value={`${sortKey}:${sortDir}`}
                    onChange={(e) => {
                        const [key, dir] = e.target.value.split(":") as [ListSortKey, SortDir];
                        selectSort(key, dir);
                    }}
                    className="select-field w-auto py-1.5 text-xs"
                    aria-label="Sort your lists"
                >
                    {LIST_SORT_OPTIONS.map((opt) => (
                        <option key={`${opt.key}:${opt.dir}`} value={`${opt.key}:${opt.dir}`}>
                            {opt.label}
                        </option>
                    ))}
                </select>

                {editing && (
                    <span className="text-xs" style={{ color: "var(--muted)" }}>
                        {canDrag ? "Drag to reorder" : "Switch to Custom Order to drag and reorder"}
                    </span>
                )}
            </div>

            <ul className="mt-4 list-card-grid">
                {displayedLists.map((list, index) => (
                    <li
                        key={list.id}
                        draggable={canDrag}
                        onDragStart={canDrag ? () => handleDragStart(index) : undefined}
                        onDragOver={canDrag ? (e) => handleDragOver(e, index) : undefined}
                        onDragEnd={canDrag ? handleDragEnd : undefined}
                        className="relative"
                        style={{ cursor: canDrag ? "grab" : undefined }}
                    >
                        {editing && (
                            onDelete ? (
                                <button
                                    type="button"
                                    onClick={() => setConfirmingDeleteId(list.id)}
                                    className="list-delete-btn absolute right-1 top-1 z-10"
                                    title="Delete list"
                                    aria-label="Delete list"
                                >
                                    ×
                                </button>
                            ) : (
                                <form action={removeList} className="absolute right-1 top-1 z-10">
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

                        <CardBody list={list} editing={editing} onSelectList={onSelectList} libraryGameIds={libraryGameIds} />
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
    libraryGameIds,
}: {
    list: ListCardData;
    editing: boolean;
    onSelectList?: (id: string) => void;
    libraryGameIds?: Set<string>;
}) {
    //Render-only filter - drops a cover the instant its game leaves the
    //library (see the `libraryGameIds` prop comment above), without ever
    //writing back into `list.covers` itself.
    const visibleCovers = libraryGameIds ? list.covers.filter((c) => libraryGameIds.has(c.gameId)) : list.covers;

    const grid = (
        <div className="grid grid-cols-2 gap-1">
            {Array.from({ length: 4 }).map((_, i) => {
                const cover = visibleCovers[i] ?? null;
                return (
                    <div
                        key={i}
                        className="aspect-square overflow-hidden rounded-lg"
                        style={{ background: "var(--surface-2)", border: "1px solid var(--border)" }}
                    >
                        {cover?.coverUrl ? (
                            <img src={cover.coverUrl} alt="" className="h-full w-full object-cover" />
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
        <div className="mt-1.5 truncate text-sm font-semibold">
            {list.name} <span style={{ color: "var(--muted)" }}>({list.itemCount})</span>
        </div>
    );

    if (editing) {
        return (
            <div className="card block p-2">
                {grid}
                {title}
            </div>
        );
    }

    if (onSelectList) {
        return (
            <button type="button" onClick={() => onSelectList(list.id)} className="card card-hover block w-full p-2 text-left">
                {grid}
                {title}
            </button>
        );
    }

    return (
        <Link href={`/lists/${list.id}`} className="card card-hover block p-2">
            {grid}
            {title}
        </Link>
    );
}
