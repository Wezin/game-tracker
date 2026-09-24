"use client";

import { createContext, useContext } from "react";
import type { LibraryRow } from "@/components/LibraryTable";
import type { ListItemData } from "@/components/ListDetailEditor";
import type { ListCardData } from "@/components/SortableLists";
import type { updateUserGameStatus, updateUserGameDates, updateUserGameReviewAndRating } from "@/app/actions/library";
import type { getListDetail } from "@/app/actions/lists";

//Same-shaped alternatives to the real server actions these leaf components
//call directly. A component reads `useLibraryActionsContext() ?? realAction`
//- with no Provider (every route except the guest workspace) that's exactly
//today's behaviour; MainWorkspace only renders a Provider when guest === true,
//swapping every mutation for an in-memory equivalent (see guestWorkspace.ts)
//without touching the components' own optimistic-update logic at all.
export type LibraryActions = {
    quickAdd: (
        igdbId: number,
        status: string,
        //Only guest quickAdd needs this (no DB game cache to read title/cover/
        //year back from) - the real action ignores a 3rd argument entirely.
        meta?: { title: string; coverUrl: string | null; year: number | null }
    ) => Promise<{ ok: true; alreadyInLibrary: boolean; row: LibraryRow | null }>;
    updateStatus: (userGameId: string, status: string) => ReturnType<typeof updateUserGameStatus>;
    updateDates: (
        userGameId: string,
        field: "dateStarted" | "dateFinished",
        value: string | null
    ) => ReturnType<typeof updateUserGameDates>;
    //Both fields are always written together (see the server action's own
    //comment) - a caller that only means to change one must pass the other's
    //current value through unchanged.
    updateRatingReview: (
        userGameId: string,
        review: string | null,
        rating: string | null
    ) => ReturnType<typeof updateUserGameReviewAndRating>;
    remove: (userGameId: string) => Promise<void>;
};

export type ListActions = {
    getDetail: (listId: string) => ReturnType<typeof getListDetail>;
    //Powers GamePreviewModal's "Add to List" dropdown - every one of the
    //user's own lists, flagged with whether the given game is already in it.
    getListsForGame: (gameId: string) => Promise<{ id: string; name: string; alreadyInList: boolean }[]>;
    createList: (name: string, description: string) => Promise<ListCardData>;
    removeList: (listId: string) => Promise<void>;
    //Takes the full row (not just gameId) - the real wrapper only needs
    //row.gameId, but the guest store has no DB to join against for the rest.
    addGame: (listId: string, row: LibraryRow) => Promise<ListItemData>;
    updateDetails: (listId: string, name: string, description: string) => Promise<void>;
    reorderItems: (listId: string, orderedItemIds: string[]) => Promise<void>;
    removeGames: (listId: string, gameIds: string[]) => Promise<void>;
    reorderLists: (orderedListIds: string[]) => Promise<void>;
    //Guest-only cleanup MainWorkspace calls directly (not through a leaf
    //component, so it's synchronous) whenever a game leaves the guest
    //library - mirrors the real removeUserGameFromLibrary's own ListItem
    //cleanup, since the guest list store has no DB to cascade through.
    removeGameFromAllLists: (gameId: string) => void;
};

const LibraryActionsContext = createContext<LibraryActions | null>(null);
const ListActionsContext = createContext<ListActions | null>(null);

export const LibraryActionsProvider = LibraryActionsContext.Provider;
export const ListActionsProvider = ListActionsContext.Provider;

export function useLibraryActionsContext() {
    return useContext(LibraryActionsContext);
}

export function useListActionsContext() {
    return useContext(ListActionsContext);
}
