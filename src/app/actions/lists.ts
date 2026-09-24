"use server";

import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { requireCurrentUser } from "@/lib/currentUser";
import { igdbResizeImageUrl } from "@/lib/igdb";
import type { ListItemData } from "@/components/ListDetailEditor";
import type { ListCardData } from "@/components/SortableLists";

//Create custom list
export async function createList(formData: FormData){
    const name = String(formData.get("name") ?? "").trim()
    const description = String(formData.get("description") || "").trim()

    if(!name){
        throw new Error("Invalid  title")
    }

    const user = await requireCurrentUser();

    //New lists go to the end of the user's drag-order
    const existingCount = await prisma.list.count({ where: { userId: user.id } });

    const newList = await prisma.list.create({
        data: {
            userId: user.id,
            name: name,
            descirption: description || null,
            isPublic: false, //visibility isn't exposed yet - single-user app for now
            position: existingCount,
        },
    });
    redirect(`/lists/${newList.id}/add`);
}

//Non-redirecting sibling of createList, for the unified workspace's inline
//"Create List" modal - same creation logic, returns the new card instead of
//redirecting to the (now-inline) add-games flow.
export async function createListInline(name: string, description: string): Promise<ListCardData> {
    const trimmedName = name.trim();
    if (!trimmedName) throw new Error("Invalid title");

    const user = await requireCurrentUser();
    const existingCount = await prisma.list.count({ where: { userId: user.id } });

    const newList = await prisma.list.create({
        data: {
            userId: user.id,
            name: trimmedName,
            descirption: description.trim() || null,
            isPublic: false,
            position: existingCount,
        },
    });

    return { id: newList.id, name: newList.name, itemCount: 0, createdAt: newList.createdAt.toISOString(), covers: [] };
}

//Non-redirecting rename/re-describe, used by the list detail page's edit mode.
export async function updateListDetails(listId: string, name: string, description: string) {
    const trimmedName = name.trim();
    if (!trimmedName) throw new Error("Invalid title");

    const user = await requireCurrentUser();

    const result = await prisma.list.updateMany({
        where: { id: listId, userId: user.id },
        data: { name: trimmedName, descirption: description.trim() || null },
    });
    if (result.count === 0) throw new Error("List not found");
}

//Shared by the standalone /lists/[listId] page and the unified workspace's
//inline Lists tab - same query/shape, just returned instead of rendered.
//Null means "not found or not yours".
export async function getListDetail(listId: string) {
    const user = await requireCurrentUser();

    const list = await prisma.list.findFirst({
        where: { id: listId, userId: user.id },
        include: { items: { include: { game: true }, orderBy: [{ position: "asc" }, { createdAt: "asc" }] } },
    });
    if (!list) return null;

    const gameIds = list.items.map((item) => item.gameId);
    const userGames = gameIds.length === 0
        ? []
        : await prisma.userGame.findMany({
            where: { userId: user.id, gameId: { in: gameIds } },
            select: { gameId: true },
        });
    const gameIdsInLibrary = new Set(userGames.map((ug) => ug.gameId));

    //Same rule as the standalone page: a game removed from the library drops
    //out of view here too, instead of leaving a "not in your library" ghost slot.
    const items: ListItemData[] = list.items
        .filter((entry) => gameIdsInLibrary.has(entry.gameId))
        .map((entry) => ({
            id: entry.id,
            gameId: entry.gameId,
            igdbId: entry.game.igdbId,
            title: entry.game.title,
            coverUrl: entry.game.coverUrl ? igdbResizeImageUrl(entry.game.coverUrl, "t_cover_big_2x") : null,
            createdAt: entry.createdAt.toISOString(),
        }));

    return {
        id: list.id,
        name: list.name,
        description: list.descirption ?? "",
        createdAtLabel: new Date(list.createdAt).toDateString(),
        items,
    };
}

//Persists a full drag-reordering of the user's own lists (recomputes every
//position rather than shifting a single item - simplest correct approach at
//this scale). orderedListIds must be exactly the user's list ids.
export async function reorderLists(orderedListIds: string[]) {
    const user = await requireCurrentUser();

    const owned = await prisma.list.findMany({
        where: { userId: user.id },
        select: { id: true },
    });
    const ownedIds = new Set(owned.map((l) => l.id));
    if (orderedListIds.length !== ownedIds.size || orderedListIds.some((id) => !ownedIds.has(id))) {
        throw new Error("Invalid list order");
    }

    await prisma.$transaction(
        orderedListIds.map((id, index) =>
            prisma.list.update({ where: { id }, data: { position: index } })
        )
    );
}

//Persists a full drag-reordering of the games inside one list (by ListItem id).
export async function reorderListItems(listId: string, orderedItemIds: string[]) {
    const user = await requireCurrentUser();

    const list = await prisma.list.findFirst({ where: { id: listId, userId: user.id } });
    if (!list) throw new Error("List not found");

    const items = await prisma.listItem.findMany({ where: { listId }, select: { id: true } });
    const itemIds = new Set(items.map((i) => i.id));
    if (orderedItemIds.length !== itemIds.size || orderedItemIds.some((id) => !itemIds.has(id))) {
        throw new Error("Invalid item order");
    }

    await prisma.$transaction(
        orderedItemIds.map((id, index) =>
            prisma.listItem.update({ where: { id }, data: { position: index } })
        )
    );
}

//Add Game to list
export async function addGameToList(formData: FormData){
    const listId = String(formData.get("listId") ?? "").trim();
    const gameId = String(formData.get("gameId") ?? "").trim();

    if(!listId || !gameId){
        throw new Error("Invalid listId or gameId");
    }

    const user = await requireCurrentUser(); //get current user

    const list = await prisma.list.findFirst({ //Assign list based on userid and listid
        where: { id: listId, userId: user.id }
    });

    if(!list){ //if not list throw error
        throw new Error("List not found");
    }

    //TODO: DO POSITION SUTFF AFTER AUTH AND DATABASE API
    // //Get list items from list
    // const currentListItems = await prisma.list.findUnique({
    //     where: {id: listId, userId: user.id},
    //     include: {items: true},
    // })

    // //Get length position + 1
    // const count = Number(currentListItems?.items.length) + 1;
    
    
    await prisma.listItem.create({ //insert game into list
        data: {
            listId,
            gameId,
        },
    });  

    redirect(`/lists/${listId}/add`); //After form is filled i dont need it to redirect anywhere for now
}

//Non-redirecting sibling of addGameToList, for the unified workspace's inline
//"Add Game to List" modal. Returns the created item (joined with its game) so
//the caller can patch both the open list's items and its summary card without
//a refetch. Guards against the unique constraint instead of letting it throw.
export async function addGameToListInline(listId: string, gameId: string): Promise<ListItemData> {
    if (!listId || !gameId) throw new Error("Invalid listId or gameId");

    const user = await requireCurrentUser();

    const list = await prisma.list.findFirst({ where: { id: listId, userId: user.id } });
    if (!list) throw new Error("List not found");

    //Every existing caller already only ever passes a gameId sourced from the
    //user's own library rows, but this is a "use server" export reachable
    //directly (not just through those callers' UI), so ownership is verified
    //here too rather than trusted from the caller - a game can only be added
    //to one of your lists if it's genuinely in your own library.
    const ownsGame = await prisma.userGame.findFirst({ where: { userId: user.id, gameId } });
    if (!ownsGame) throw new Error("Game not found in your library");

    const existing = await prisma.listItem.findUnique({
        where: { listId_gameId: { listId, gameId } },
        include: { game: true },
    });

    const item = existing ?? await prisma.listItem.create({
        data: { listId, gameId },
        include: { game: true },
    });

    return {
        id: item.id,
        gameId: item.gameId,
        igdbId: item.game.igdbId,
        title: item.game.title,
        coverUrl: item.game.coverUrl ? igdbResizeImageUrl(item.game.coverUrl, "t_cover_big_2x") : null,
        createdAt: item.createdAt.toISOString(),
    };
}

//Every one of the user's own lists, each flagged with whether the given game
//is already in it - powers GamePreviewModal's "Add to List" dropdown (name +
//membership in one query, ordered to match the Lists tab's own manual order).
export async function getUserListsForGame(gameId: string): Promise<{ id: string; name: string; alreadyInList: boolean }[]> {
    if (!gameId) throw new Error("Invalid gameId");
    const user = await requireCurrentUser();

    const lists = await prisma.list.findMany({
        where: { userId: user.id },
        orderBy: { position: "asc" },
        include: { items: { where: { gameId }, select: { id: true } } },
    });

    return lists.map((list) => ({
        id: list.id,
        name: list.name,
        alreadyInList: list.items.length > 0,
    }));
}

//Non-redirecting removal (single or multi-select) for the list detail page's
//edit mode - the old version redirected per click, which "force saved" and
//interrupted any in-progress reordering. One or many gameIds at once.
export async function removeGamesFromList(listId: string, gameIds: string[]) {
    if (!listId || gameIds.length === 0) throw new Error("Invalid listId or gameIds");

    const user = await requireCurrentUser();

    const list = await prisma.list.findFirst({
        where: { id: listId, userId: user.id },
    });
    if (!list) throw new Error("List not found");

    await prisma.listItem.deleteMany({
        where: { listId, gameId: { in: gameIds } },
    });
}

//Delete list
export async function removeList(formData: FormData){
    const listId = String(formData.get("listId") ?? "").trim();

    if(!listId){
        throw new Error("Invalid listId");
    }

    const user = await requireCurrentUser();

    //Get list
    const listToBeDeleted = await prisma.list.findFirst({
        where: {id: listId, userId: user.id},
    })

    //If the list wasn't found (wrong id, or belongs to another user), stop here.
    //NOTE: without this guard, listToBeDeleted?.id below would be `undefined`,
    //and Prisma treats an `undefined` where-clause value as "no filter" —
    //that would previously wipe every list/list-item in the database.
    if(!listToBeDeleted){
        throw new Error("List not found");
    }

    //Run multiple db operations
    await prisma.$transaction([
        //Deletes items is so to be deleted list
        prisma.listItem.deleteMany({
            where: { listId: listToBeDeleted.id },
        }),

        //Delete list itself
        prisma.list.deleteMany({
            where: {id: listToBeDeleted.id, userId: user.id},
        })
    ])

    redirect("/lists");

}

//Non-redirecting sibling of removeList, for the unified workspace (deleting a
//list there shouldn't navigate away from the single-page app).
export async function removeListInline(listId: string) {
    if (!listId) throw new Error("Invalid listId");

    const user = await requireCurrentUser();

    const listToBeDeleted = await prisma.list.findFirst({
        where: { id: listId, userId: user.id },
    });
    if (!listToBeDeleted) throw new Error("List not found");

    await prisma.$transaction([
        prisma.listItem.deleteMany({ where: { listId: listToBeDeleted.id } }),
        prisma.list.deleteMany({ where: { id: listToBeDeleted.id, userId: user.id } }),
    ]);
}