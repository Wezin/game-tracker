"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ActivityType, GameRating, GameStatus } from "@prisma/client";
import type { LibraryRow } from "@/components/LibraryTable";
import type { ListItemData } from "@/components/ListDetailEditor";
import type { SidebarActivity } from "@/components/GameSidebar";
import type { LibraryActions, ListActions } from "./workspaceActions";
import { MAX_REVIEW_LENGTH } from "@/components/RatingPill";

//Guest Mode's entire "database": everything below lives in React state/refs
//for the lifetime of the tab and is never written to Prisma. MainWorkspace
//owns these hooks and provides their return values through the two Contexts
//in workspaceActions.ts only when guest === true.

//Small in-session activity feed for the sidebar - satisfies "reflect
//temporary actions if simple" without a real activity backend. Capped at 8 to
//match the authenticated feed's `take: 8`.
export function useGuestActivityLog() {
    const [activity, setActivity] = useState<SidebarActivity[]>([]);

    const pushActivity = useCallback(
        (entry: { type: ActivityType; status: GameStatus; rating?: GameRating | null; igdbId: number; title: string }) => {
            setActivity((prev) =>
                [
                    {
                        id: `guest-activity-${Date.now()}-${Math.random().toString(36).slice(2)}`,
                        type: entry.type,
                        status: entry.status,
                        rating: entry.rating ?? null,
                        createdAt: new Date().toISOString(),
                        game: { igdbId: entry.igdbId, title: entry.title },
                    },
                    ...prev,
                ].slice(0, 8)
            );
        },
        []
    );

    const removeActivity = useCallback((id: string) => {
        setActivity((prev) => prev.filter((a) => a.id !== id));
    }, []);

    return { activity, pushActivity, removeActivity };
}

//`rows` is read via a ref (kept fresh every render) rather than a hook
//dependency so the returned action functions stay referentially stable -
//no reason to re-render every Provider consumer just because the library grew.
export function useGuestLibraryActions(
    rows: LibraryRow[],
    pushActivity: (entry: { type: ActivityType; status: GameStatus; rating?: GameRating | null; igdbId: number; title: string }) => void
): LibraryActions {
    const rowsRef = useRef(rows);
    //Refs can't be written during render (React flags it) - syncing in an
    //effect instead is still "fresh before the next interaction", since
    //interactions only ever happen after the render they came from has committed.
    useEffect(() => {
        rowsRef.current = rows;
    }, [rows]);

    const quickAdd = useCallback<LibraryActions["quickAdd"]>(
        async (igdbId, status, meta) => {
            if (rowsRef.current.some((r) => r.igdbId === igdbId)) {
                return { ok: true, alreadyInLibrary: true, row: null };
            }
            const row: LibraryRow = {
                id: `guest-row-${igdbId}`,
                gameId: `guest-game-${igdbId}`,
                igdbId,
                title: meta?.title ?? "Unknown game",
                year: meta?.year ?? null,
                status: status as GameStatus,
                dateStarted: null,
                dateFinished: null,
                review: null,
                rating: null,
                coverUrl: meta?.coverUrl ?? null,
                createdAt: new Date().toISOString(),
            };
            pushActivity({ type: "LIBRARY_ADD", status: row.status, igdbId, title: row.title });
            return { ok: true, alreadyInLibrary: false, row };
        },
        [pushActivity]
    );

    const updateStatus = useCallback<LibraryActions["updateStatus"]>(
        async (userGameId, status) => {
            const row = rowsRef.current.find((r) => r.id === userGameId);
            if (row) pushActivity({ type: "STATUS_CHANGE", status: status as GameStatus, igdbId: row.igdbId, title: row.title });
            return { status: status as GameStatus, dateStarted: row?.dateStarted ?? null, dateFinished: row?.dateFinished ?? null };
        },
        [pushActivity]
    );

    const updateDates = useCallback<LibraryActions["updateDates"]>(async (_userGameId, field, value) => {
        return { [field]: value };
    }, []);

    //Mirrors the real action's own trim/null/length-check rules so guest
    //browsing behaves identically - just without a database behind it. Also
    //mirrors its activity-logging rule: only a genuine change to a real
    //rating value gets logged, never a same-value re-save or a clear.
    const updateRatingReview = useCallback<LibraryActions["updateRatingReview"]>(
        async (userGameId, review, ratingInput) => {
            const cleanReview = review?.trim() || null;
            if (cleanReview && cleanReview.length > MAX_REVIEW_LENGTH) throw new Error("Review is too long");
            const rating = ratingInput as GameRating | null;

            const row = rowsRef.current.find((r) => r.id === userGameId);
            if (row && rating !== null && rating !== row.rating) {
                pushActivity({ type: "RATING_CHANGE", status: row.status, rating, igdbId: row.igdbId, title: row.title });
            }

            return { rating, review: cleanReview };
        },
        [pushActivity]
    );

    const remove = useCallback<LibraryActions["remove"]>(async () => {}, []);

    return useMemo(
        () => ({ quickAdd, updateStatus, updateDates, updateRatingReview, remove }),
        [quickAdd, updateStatus, updateDates, updateRatingReview, remove]
    );
}

type GuestList = {
    id: string;
    name: string;
    description: string;
    createdAtLabel: string;
    createdAt: string; // ISO - separate from the display-only createdAtLabel, needed for the "newest/oldest created" list sort
    items: ListItemData[];
};

//Full list detail (not just the summary card ListsWorkspace normally fetches
//on demand) has to live somewhere for a guest, since there's no server to
//re-fetch from when a list is re-opened - a plain ref is enough since nothing
//ever renders this map directly, only the return values of these functions.
export function useGuestListsActions(): ListActions {
    const store = useRef<Map<string, GuestList>>(new Map());

    const createList = useCallback<ListActions["createList"]>(async (name, description) => {
        const trimmedName = name.trim();
        if (!trimmedName) throw new Error("Invalid title");
        const id = `guest-list-${crypto.randomUUID()}`;
        const now = new Date();
        store.current.set(id, {
            id,
            name: trimmedName,
            description: description.trim(),
            createdAtLabel: now.toDateString(),
            createdAt: now.toISOString(),
            items: [],
        });
        return { id, name: trimmedName, itemCount: 0, createdAt: now.toISOString(), covers: [] };
    }, []);

    const getDetail = useCallback<ListActions["getDetail"]>(async (listId) => {
        const list = store.current.get(listId);
        if (!list) return null;
        return { id: list.id, name: list.name, description: list.description, createdAtLabel: list.createdAtLabel, items: list.items };
    }, []);

    const getListsForGame = useCallback<ListActions["getListsForGame"]>(async (gameId) => {
        return Array.from(store.current.values()).map((list) => ({
            id: list.id,
            name: list.name,
            alreadyInList: list.items.some((i) => i.gameId === gameId),
        }));
    }, []);

    const removeList = useCallback<ListActions["removeList"]>(async (listId) => {
        store.current.delete(listId);
    }, []);

    const addGame = useCallback<ListActions["addGame"]>(async (listId, row) => {
        const list = store.current.get(listId);
        if (!list) throw new Error("List not found");
        const existing = list.items.find((i) => i.gameId === row.gameId);
        if (existing) return existing;
        const item: ListItemData = {
            id: `guest-item-${crypto.randomUUID()}`,
            gameId: row.gameId,
            igdbId: row.igdbId,
            title: row.title,
            coverUrl: row.coverUrl,
            createdAt: new Date().toISOString(),
        };
        list.items = [...list.items, item];
        return item;
    }, []);

    const updateDetails = useCallback<ListActions["updateDetails"]>(async (listId, name, description) => {
        const list = store.current.get(listId);
        if (!list) return;
        list.name = name.trim();
        list.description = description.trim();
    }, []);

    const reorderItems = useCallback<ListActions["reorderItems"]>(async (listId, orderedItemIds) => {
        const list = store.current.get(listId);
        if (!list) return;
        const byId = new Map(list.items.map((i) => [i.id, i]));
        list.items = orderedItemIds.map((id) => byId.get(id)).filter((i): i is ListItemData => Boolean(i));
    }, []);

    const removeGames = useCallback<ListActions["removeGames"]>(async (listId, gameIds) => {
        const list = store.current.get(listId);
        if (!list) return;
        const removedIds = new Set(gameIds);
        list.items = list.items.filter((i) => !removedIds.has(i.gameId));
    }, []);

    //Order isn't part of getDetail's shape - it only matters to ListsWorkspace's
    //own already-optimistic `lists` array, so there's nothing to persist here.
    const reorderLists = useCallback<ListActions["reorderLists"]>(async () => {}, []);

    //Mirrors the real removeUserGameFromLibrary's own ListItem cleanup (see
    //its comment in actions/library.ts) - called directly by MainWorkspace
    //when a game leaves the guest library, not through a leaf component.
    const removeGameFromAllLists = useCallback<ListActions["removeGameFromAllLists"]>((gameId) => {
        store.current.forEach((list) => {
            list.items = list.items.filter((i) => i.gameId !== gameId);
        });
    }, []);

    return useMemo(
        () => ({ getDetail, getListsForGame, createList, removeList, addGame, updateDetails, reorderItems, removeGames, reorderLists, removeGameFromAllLists }),
        [getDetail, getListsForGame, createList, removeList, addGame, updateDetails, reorderItems, removeGames, reorderLists, removeGameFromAllLists]
    );
}
