"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { updateListDetails, reorderListItems, removeGamesFromList, addGameToListInline } from "@/app/actions/lists";
import { useListActionsContext } from "@/lib/workspaceActions";
import { AddGameToListModal } from "./AddGameToListModal";
import type { LibraryRow } from "./LibraryTable";

export type ListItemData = {
    id: string; // ListItem id
    gameId: string;
    igdbId: number;
    title: string;
    coverUrl: string | null;
};

export function ListDetailEditor({
    listId,
    initialName,
    initialDescription,
    createdAtLabel,
    initialItems,
    onBack,
    onOpenPreview,
    libraryRows,
    onSummaryChange,
}: {
    listId: string;
    initialName: string;
    initialDescription: string;
    createdAtLabel: string;
    initialItems: ListItemData[];
    //All optional: the standalone /lists/[id] page has none of these wired up
    //and falls back to its original behaviour (page nav back, page nav to
    //view a game, page nav to /lists/[id]/add).
    onBack?: () => void;
    onOpenPreview?: (igdbId: number) => void;
    libraryRows?: LibraryRow[];
    onSummaryChange?: (summary: { name: string; itemCount: number; covers: (string | null)[] }) => void;
}) {
    const [editing, setEditing] = useState(false);
    const [name, setName] = useState(initialName);
    const [description, setDescription] = useState(initialDescription);
    const [items, setItems] = useState(initialItems);
    const [saving, setSaving] = useState(false);
    const [showAddModal, setShowAddModal] = useState(false);
    const dragIndexRef = useRef<number | null>(null);
    const [, startTransition] = useTransition();

    const [selectMode, setSelectMode] = useState(false);
    const [selectedGameIds, setSelectedGameIds] = useState<Set<string>>(new Set());
    //No Provider (every route but the guest workspace) -> today's exact
    //behaviour, unchanged.
    const ctx = useListActionsContext();
    const persistUpdateDetails = ctx?.updateDetails ?? updateListDetails;
    const persistReorderItems = ctx?.reorderItems ?? reorderListItems;
    const persistRemoveGames = ctx?.removeGames ?? removeGamesFromList;
    //addGameToListInline only needs row.gameId - widened to take the whole row
    //so the guest implementation can synthesize an item without a DB lookup.
    const persistAddGame = ctx?.addGame ?? ((listId: string, row: LibraryRow) => addGameToListInline(listId, row.gameId));

    //Lets the unified workspace keep its Lists-tab summary card (name/count/
    //covers) in sync with whatever happens in here, without lifting `items`
    //itself out - reorders, add, remove, and rename all flow through this one
    //effect instead of needing a bespoke callback at every call site.
    useEffect(() => {
        onSummaryChange?.({
            name,
            itemCount: items.length,
            covers: items.slice(0, 4).map((i) => i.coverUrl),
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [name, items]);

    function handleDragStart(index: number) {
        dragIndexRef.current = index;
    }

    function handleDragOver(e: React.DragEvent, overIndex: number) {
        e.preventDefault();
        const from = dragIndexRef.current;
        if (from === null || from === overIndex) return;

        setItems((prev) => {
            const next = [...prev];
            const [moved] = next.splice(from, 1);
            next.splice(overIndex, 0, moved);
            return next;
        });
        dragIndexRef.current = overIndex;
    }

    function handleDragEnd() {
        dragIndexRef.current = null;
        const order = items.map((i) => i.id);
        startTransition(async () => {
            try {
                await persistReorderItems(listId, order);
            } catch {
                //Low-stakes - order just reverts on next load if this fails.
            }
        });
    }

    async function handleSave(e: FormEvent) {
        e.preventDefault();
        setSaving(true);
        try {
            await persistUpdateDetails(listId, name, description);
            setEditing(false);
        } catch {
            //Leave the form open so the user can retry.
        } finally {
            setSaving(false);
        }
    }

    function toggleSelected(gameId: string) {
        setSelectedGameIds((prev) => {
            const next = new Set(prev);
            if (next.has(gameId)) next.delete(gameId);
            else next.add(gameId);
            return next;
        });
    }

    function removeGames(gameIds: string[]) {
        const removedIds = new Set(gameIds);
        const removed = items.filter((i) => removedIds.has(i.gameId));
        setItems((prev) => prev.filter((i) => !removedIds.has(i.gameId))); //optimistic
        setSelectedGameIds(new Set());
        startTransition(async () => {
            try {
                await persistRemoveGames(listId, gameIds);
            } catch {
                setItems((prev) => [...prev, ...removed]);
            }
        });
    }

    async function handleAddGame(row: LibraryRow) {
        const item = await persistAddGame(listId, row);
        setItems((prev) => (prev.some((i) => i.gameId === item.gameId) ? prev : [...prev, item]));
    }

    return (
        <div>
            <div className="page-header">
                <div className="flex-1 min-w-0">
                    {editing ? (
                        <form onSubmit={handleSave} className="max-w-xl space-y-3">
                            <div>
                                <label className="field-label">List Name</label>
                                <input
                                    className="input"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    required
                                />
                            </div>
                            <div>
                                <label className="field-label">Description</label>
                                <textarea
                                    className="textarea"
                                    rows={2}
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder="No description"
                                />
                            </div>
                            <div className="flex gap-2">
                                <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                                    {saving ? "Saving…" : "Save"}
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-ghost btn-sm"
                                    onClick={() => {
                                        setName(initialName);
                                        setDescription(initialDescription);
                                        setEditing(false);
                                        setSelectMode(false);
                                        setSelectedGameIds(new Set());
                                    }}
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    ) : (
                        <>
                            <h1 className="page-title">
                                {name} <span style={{ color: "var(--muted)" }}>({items.length})</span>
                            </h1>
                            <p className="page-subtitle">{description || "No description"}</p>
                            <p className="mt-1 text-[11px]" style={{ color: "var(--muted-2)" }}>
                                Created {createdAtLabel}
                            </p>
                        </>
                    )}
                </div>
                <div className="flex shrink-0 items-center gap-3">
                    {onBack ? (
                        <button type="button" className="btn-text" onClick={onBack}>← Your Lists</button>
                    ) : (
                        <Link className="btn-text" href="/lists">← Your Lists</Link>
                    )}
                    {!editing && (
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(true)}>
                            Edit
                        </button>
                    )}
                </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
                {libraryRows ? (
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowAddModal(true)}>
                        Add Game To List
                    </button>
                ) : (
                    <Link className="btn btn-primary btn-sm" href={`/lists/${listId}/add`}>Add Game To List</Link>
                )}

                {editing && !selectMode && (
                    <>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelectMode(true)}>
                            Select
                        </button>
                        <span className="text-xs" style={{ color: "var(--muted)" }}>Drag covers to reorder</span>
                    </>
                )}

                {editing && selectMode && (
                    <>
                        <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={selectedGameIds.size === 0}
                            onClick={() => removeGames([...selectedGameIds])}
                        >
                            Delete Selected ({selectedGameIds.size})
                        </button>
                        <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => {
                                setSelectMode(false);
                                setSelectedGameIds(new Set());
                            }}
                        >
                            Cancel
                        </button>
                    </>
                )}
            </div>

            <div className="mt-6">
                {items.length === 0 ? (
                    <div className="empty-state">This list is empty</div>
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
                        {items.map((item, index) => {
                            const selected = selectedGameIds.has(item.gameId);
                            return (
                                <div
                                    key={item.id}
                                    draggable={editing && !selectMode}
                                    onDragStart={() => handleDragStart(index)}
                                    onDragOver={(e) => handleDragOver(e, index)}
                                    onDragEnd={handleDragEnd}
                                    className="relative"
                                    style={{ cursor: editing && !selectMode ? "grab" : undefined }}
                                >
                                    {editing && !selectMode && (
                                        <button
                                            type="button"
                                            onClick={() => removeGames([item.gameId])}
                                            className="list-delete-btn absolute right-1.5 top-1.5 z-10"
                                            title="Remove from list"
                                            aria-label="Remove from list"
                                        >
                                            ×
                                        </button>
                                    )}

                                    {editing && selectMode && (
                                        <button
                                            type="button"
                                            onClick={() => toggleSelected(item.gameId)}
                                            className="absolute right-1.5 top-1.5 z-10 flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold"
                                            style={{
                                                background: selected ? "var(--foreground)" : "var(--overlay)",
                                                color: selected ? "var(--background)" : "var(--foreground)",
                                                border: "1px solid var(--border-strong)",
                                            }}
                                            aria-pressed={selected}
                                            aria-label={selected ? "Deselect" : "Select"}
                                        >
                                            {selected ? "✓" : ""}
                                        </button>
                                    )}

                                    {editing ? (
                                        <div
                                            className="cover cover-hover"
                                            onClick={selectMode ? () => toggleSelected(item.gameId) : undefined}
                                            style={{
                                                cursor: selectMode ? "pointer" : undefined,
                                                outline: selected ? "3px solid var(--foreground)" : undefined,
                                                outlineOffset: selected ? "2px" : undefined,
                                            }}
                                        >
                                            {item.coverUrl ? (
                                                <img src={item.coverUrl} alt={item.title} />
                                            ) : (
                                                <div className="h-full w-full flex items-center justify-center text-xs" style={{ color: "var(--muted)" }}>
                                                    No Cover
                                                </div>
                                            )}
                                        </div>
                                    ) : onOpenPreview ? (
                                        <button type="button" onClick={() => onOpenPreview(item.igdbId)} className="group relative block w-full text-left">
                                            <div className="cover cover-hover">
                                                {item.coverUrl ? (
                                                    <img src={item.coverUrl} alt={item.title} />
                                                ) : (
                                                    <div className="h-full w-full flex items-center justify-center text-xs" style={{ color: "var(--muted)" }}>
                                                        No Cover
                                                    </div>
                                                )}
                                            </div>
                                        </button>
                                    ) : (
                                        <Link href={`/games/${item.igdbId}`} className="group relative block">
                                            <div className="cover cover-hover">
                                                {item.coverUrl ? (
                                                    <img src={item.coverUrl} alt={item.title} />
                                                ) : (
                                                    <div className="h-full w-full flex items-center justify-center text-xs" style={{ color: "var(--muted)" }}>
                                                        No Cover
                                                    </div>
                                                )}
                                            </div>
                                        </Link>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {showAddModal && libraryRows && (
                <AddGameToListModal
                    libraryRows={libraryRows}
                    existingGameIds={new Set(items.map((i) => i.gameId))}
                    onAdd={handleAddGame}
                    onClose={() => setShowAddModal(false)}
                />
            )}
        </div>
    );
}
