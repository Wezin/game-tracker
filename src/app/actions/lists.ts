"use server"; 

import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { requireCurrentUser } from "@/lib/currentUser";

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