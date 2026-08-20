"use server"

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { requireCurrentUser } from "@/lib/currentUser";
import { headers } from "next/headers";
import { MIN_PASSWORD_LENGTH } from "@/lib/passwordPolicy";
import { igdbResizeImageUrl } from "@/lib/igdb";

export async function editAccount(formData: FormData){
    const newName = String(formData.get("newName") || "").trim();
    const bio = String(formData.get("bio") || "").trim();

    //Get user
    const user = await requireCurrentUser();

    //Edit USers Fav Games

    //Make list of users chosen favourite games
    const favs: Array<{ position: number; gameId: string }> = [];


    //Loop throuhg each potential 
    for(let pos = 1; pos <= 5; pos++){
        const gameId = String(formData.get(`fav${pos}GameId`) ?? "").trim();

        //if the form data recived something, push id into favs list
        if(gameId) favs.push({position: pos, gameId});
    }

    //Check if the user wants to add the same game twice
    const unqiueCheck = new Set(favs.map((f) => f.gameId)); //Make set list of fav games (set deletes duplicates)
    //if unique list is not the same size of fav games list, that means fav games has duplicates
    if(unqiueCheck.size !== favs.length) redirect("/profile/edit?error=duplicate_fav");

    //Edit USers pinned lists
    //Make list of users chosen pinned lists 
    const pList: Array<{ position: number; listId: string }> = [];


    //Loop throuhg each potential 
    for(let pos = 1; pos <= 3; pos++){
        const listId = String(formData.get(`pin${pos}listId`) ?? "").trim();

        //if the form data recived something, push id into favs list
        if(listId) pList.push({position: pos, listId});
    }

    //Check if the user wants to add the same game twice
    const unqiueCheckList = new Set(pList.map((f) => f.listId)); //Make set list of fav games (set deletes duplicates)
    //if unique list is not the same size of fav games list, that means fav games has duplicates
    if(unqiueCheckList.size !== pList.length) redirect("/profile/edit?error=duplicate_pinned");


    await prisma.$transaction(async (tx) => {

        //Delete all existing favourite games
        await tx.favouriteGame.deleteMany({
            where: {userId: user.id},
        });

        //Add new fav games
        for(const f of favs){
            await tx.favouriteGame.create({
                data: {
                    userId: user.id,
                    gameId: f.gameId,
                    position: f.position 
                },
            });
        }

        //Pinned list
        //Delete all existing favourite games
        await tx.pinnedList.deleteMany({
            where: {userId: user.id},
        });

        //Add new fav games
        for(const p of pList){
            await tx.pinnedList.create({
                data: {
                    userId: user.id,
                    listId: p.listId,
                    position: p.position 
                },
            });
        }

        //Editing bio
        if(bio){
            await tx.user.update({
            where: {id: user.id},
            data: {bio}
        })
        }
        //Editing name
        if(newName){
            await tx.user.update({
                where: {id: user.id},
                data: {name: newName},
            });
        }


    })

    redirect("/profile");
}

//Non-redirecting single-slot favourite edit, for the profile header's inline
//3-dot menu (Change/Remove) - the original editAccount above replaces all 5
//slots at once from a full form and still powers /profile/edit; this is the
//same underlying data, just one slot at a time, for the header's flow.
//Passing a gameId already favourited in another slot *moves* it here (a
//FavouriteGame row is unique per (userId, gameId), so it has to be cleared
//from its old slot first) rather than erroring - matches how a person would
//expect dragging/re-picking a favourite to behave.
export async function setFavouriteGame(position: number, gameId: string | null) {
    if (!Number.isInteger(position) || position < 1 || position > 5) {
        throw new Error("Invalid position");
    }

    const user = await requireCurrentUser();

    if (!gameId) {
        await prisma.favouriteGame.deleteMany({ where: { userId: user.id, position } });
        return null;
    }

    const created = await prisma.$transaction(async (tx) => {
        await tx.favouriteGame.deleteMany({ where: { userId: user.id, gameId } });
        await tx.favouriteGame.deleteMany({ where: { userId: user.id, position } });
        return tx.favouriteGame.create({
            data: { userId: user.id, gameId, position },
            include: { game: true },
        });
    });

    return {
        id: created.id,
        igdbId: created.game.igdbId,
        title: created.game.title,
        coverUrl: created.game.coverUrl ? igdbResizeImageUrl(created.game.coverUrl, "t_cover_big_2x") : null,
    };
}

export async function changePassword(formData: FormData){
    const oldPassword = String(formData.get("oldPassword") || "").trim();
    const newPassword = String(formData.get("newPassword") || "").trim();
    const confirmNewPassword = String(formData.get("confirmNewPassword") || "").trim();

    await requireCurrentUser(); //enforce sign-in; better-auth resolves the user from the session cookie below
    const reqHeaders = await headers();

    if(!oldPassword){ //old password requred for changing password
        redirect("/profile/edit/password?error=missing_current_password");
    }
    if(!newPassword || newPassword.length < MIN_PASSWORD_LENGTH){
        redirect("/profile/edit/password?error=password_too_short");
    }
    if(newPassword !== confirmNewPassword){
        redirect("/profile/edit/password?error=password_mismatch");
    }
    if(newPassword === oldPassword){
        redirect("/profile/edit/password?error=same_password");
    }

    try {
        await auth.api.changePassword({
            headers: reqHeaders,
            body: {
                newPassword: newPassword,
                currentPassword: oldPassword,
            }
        });
    } catch {
        //Wrong current password, etc - don't let this throw to the error boundary.
        redirect("/profile/edit/password?error=change_password_failed");
    }

    redirect("/profile/edit/password?success=1");
}

