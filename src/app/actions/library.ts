"use server"; // Marks this files exproted functions as Server Actions (Run on server, not browser)

import { prisma } from "@/lib/prisma"; //import Prisma client so we can talk to Postgres
import { GameStatus, ActivityType } from "@prisma/client"; //import statuses from db
import { redirect } from "next/navigation"; // Redirects the uiser to another page after certain action finishes
import { requireCurrentUser, getCurrentUser } from "@/lib/currentUser";
import { getGameByIgdbId, igdbResizeImageUrl } from "@/lib/igdb";

//Add game to library
export async function addGameToLibrary(formData: FormData){

    const strIgdbId = String(formData.get("strIgdbId") ?? "").trim();
    const strGameStatus = String(formData.get("status") ?? "").trim();

    //Error check
    if(!strIgdbId ) throw new Error("Invalid id");
    if(!(strGameStatus in GameStatus)) throw new Error("Invalid game status");


    //get user
    const user = await requireCurrentUser();

    //Turn igdbId to number
    const igdbId = Number(strIgdbId);

    //Assign status
    const status: GameStatus = GameStatus[strGameStatus as keyof typeof GameStatus];

    //Chekc if game is in db
    const game = await prisma.game.findUnique({
        where: { igdbId: igdbId },
    });

    //Store potential game
    let ensuredGame = game;
    let newGameToLibrary = "";

    //If game doesnt exist, make it
    if(!ensuredGame){
        const igdbGame = await getGameByIgdbId(igdbId); //fetch game from igdb
        if(!igdbGame) throw new Error("Igdb game not found"); //if game is not found, error

        //Create game
        ensuredGame = await prisma.game.create({
            data: {
                igdbId,
                title: igdbGame.title,
                coverUrl: igdbGame.coverUrl ?? null,
                description: igdbGame.description ?? null,
                releaseDate: igdbGame.releaseDate ?? null,
                developer: igdbGame.developer ?? null,
            },
        });
    }

    //Check if 
    const existsInUserGame = await prisma.userGame.findUnique({
        where: { userId_gameId: { userId: user.id, gameId: ensuredGame.id}},
    })

    //If game is not in users library, create it
    if(!existsInUserGame){
        await prisma.userGame.create({
            data: {
                userId: user.id,
                gameId: ensuredGame.id,
                status,
            },
        });
        //New to library activity
        newGameToLibrary = "LIBRARY_ADD";
    }else{ //if game is already in users library
        await prisma.userGame.update({
            where: {userId_gameId: {userId: user.id, gameId: ensuredGame.id}},
            data: {status},
        });
        //Activity for game already in users library
        newGameToLibrary = "STATUS_CHANGE";
    }
    


    //Determine type of activity update
    //const activityChangeType = newGameToLibrary as ActivityType;

    //Track activity
    await prisma.activity.create({
        data: {
            userId: user.id,
            gameId: ensuredGame.id,
            type: newGameToLibrary as ActivityType,
            status: status,
        },
    });

     redirect(`/games/${igdbId}`);
}


//Non-redirecting add, used by the header search + games/search quick-add buttons.
//Unlike addGameToLibrary, an existing library entry is left untouched (status is
//not overwritten) - the caller shows "Already in library" instead of re-adding.
export async function quickAddGameToLibrary(igdbId: number, statusInput: string) {
    if (!Number.isFinite(igdbId)) throw new Error("Invalid id");
    if (!(statusInput in GameStatus)) throw new Error("Invalid game status");

    const user = await requireCurrentUser();
    const status: GameStatus = GameStatus[statusInput as keyof typeof GameStatus];

    let ensuredGame = await prisma.game.findUnique({ where: { igdbId } });

    if (!ensuredGame) {
        const igdbGame = await getGameByIgdbId(igdbId);
        if (!igdbGame) throw new Error("Igdb game not found");

        ensuredGame = await prisma.game.create({
            data: {
                igdbId,
                title: igdbGame.title,
                coverUrl: igdbGame.coverUrl ?? null,
                description: igdbGame.description ?? null,
                releaseDate: igdbGame.releaseDate ?? null,
                developer: igdbGame.developer ?? null,
            },
        });
    }

    const existing = await prisma.userGame.findUnique({
        where: { userId_gameId: { userId: user.id, gameId: ensuredGame.id } },
    });

    if (existing) {
        return { ok: true as const, alreadyInLibrary: true as const, row: null };
    }

    const created = await prisma.userGame.create({
        data: { userId: user.id, gameId: ensuredGame.id, status },
    });

    await prisma.activity.create({
        data: { userId: user.id, gameId: ensuredGame.id, type: "LIBRARY_ADD", status },
    });

    //Full LibraryRow shape, so a game quick-added from Search can be spliced
    //straight into the unified workspace's shared rows state (sidebar/Library
    //tab/header stats) instead of needing a refetch to appear.
    return {
        ok: true as const,
        alreadyInLibrary: false as const,
        row: {
            id: created.id,
            gameId: ensuredGame.id,
            igdbId,
            title: ensuredGame.title,
            year: ensuredGame.releaseDate ? new Date(ensuredGame.releaseDate).getUTCFullYear() : null,
            status,
            dateStarted: null,
            dateFinished: null,
            coverUrl: ensuredGame.coverUrl ? igdbResizeImageUrl(ensuredGame.coverUrl, "t_cover_big_2x") : null,
            createdAt: created.createdAt.toISOString(),
        },
    };
}

//Non-redirecting status update for the library table's inline StatusSelect.
//Only touches `status` - dates are updated separately via updateUserGameDates so
//the "set a finished date?" prompt can run as its own follow-up step.
export async function updateUserGameStatus(userGameId: string, statusInput: string) {
    if (!userGameId) throw new Error("Missing userGameId");
    if (!(statusInput in GameStatus)) throw new Error("Invalid game status");

    const user = await requireCurrentUser();
    const status: GameStatus = GameStatus[statusInput as keyof typeof GameStatus];

    const result = await prisma.userGame.updateMany({
        where: { id: userGameId, userId: user.id },
        data: { status },
    });
    if (result.count === 0) throw new Error("Library entry not found");

    await prisma.activity.create({
        data: {
            userId: user.id,
            gameId: (await prisma.userGame.findUniqueOrThrow({ where: { id: userGameId } })).gameId,
            type: "STATUS_CHANGE",
            status,
        },
    });

    const updated = await prisma.userGame.findUniqueOrThrow({ where: { id: userGameId } });
    return {
        status: updated.status,
        dateStarted: updated.dateStarted ? updated.dateStarted.toISOString() : null,
        dateFinished: updated.dateFinished ? updated.dateFinished.toISOString() : null,
    };
}

//Non-redirecting date edit for the library table's inline date cells.
//`value` is a "YYYY-MM-DD" string from a native <input type="date">, or null to clear.
export async function updateUserGameDates(
    userGameId: string,
    field: "dateStarted" | "dateFinished",
    value: string | null
) {
    if (!userGameId) throw new Error("Missing userGameId");
    if (field !== "dateStarted" && field !== "dateFinished") throw new Error("Invalid field");

    const user = await requireCurrentUser();

    //Interpret the plain date as UTC noon so the stored day never shifts across timezones.
    const parsed = value ? new Date(`${value}T12:00:00.000Z`) : null;
    if (value && Number.isNaN(parsed?.getTime())) throw new Error("Invalid date");

    const result = await prisma.userGame.updateMany({
        where: { id: userGameId, userId: user.id },
        data: { [field]: parsed },
    });
    if (result.count === 0) throw new Error("Library entry not found");

    return { [field]: parsed ? parsed.toISOString() : null };
}

//Non-redirecting removal for the library table's inline minus button.
export async function removeUserGameFromLibrary(userGameId: string) {
    if (!userGameId) throw new Error("Missing userGameId");
    const user = await requireCurrentUser();

    const result = await prisma.userGame.deleteMany({
        where: { id: userGameId, userId: user.id },
    });
    if (result.count === 0) throw new Error("Library entry not found");
}

//Shared by the standalone /games/[igdbId] page and the unified workspace's
//in-page Game Preview - same DB-or-IGDB lookup + the signed-in user's library
//entry (if any), just returned instead of rendered. Null means "not found".
export async function getGameDetail(igdbId: number) {
    if (!Number.isFinite(igdbId)) return null;

    const dbGame = await prisma.game.findUnique({ where: { igdbId } });
    const igdbGame = dbGame ? null : await getGameByIgdbId(igdbId);
    const game = dbGame ?? igdbGame;
    if (!game) return null;

    const user = await getCurrentUser();
    const userGame = dbGame && user
        ? await prisma.userGame.findUnique({
            where: { userId_gameId: { userId: user.id, gameId: dbGame.id } },
        })
        : null;

    return {
        igdbId,
        title: game.title,
        coverUrl: game.coverUrl ? igdbResizeImageUrl(game.coverUrl, "t_1080p") : null,
        description: game.description ?? null,
        releaseDateLabel: game.releaseDate ? new Date(game.releaseDate).toDateString() : "Unknown",
        //Guest quick-add (from the Game Preview, where there's no DB game cache
        //to read a year back from) needs this as a plain number - the label
        //above is display-only.
        releaseYear: game.releaseDate ? new Date(game.releaseDate).getUTCFullYear() : null,
        userGame: userGame
            ? {
                id: userGame.id,
                gameId: userGame.gameId,
                status: userGame.status,
                dateStarted: userGame.dateStarted ? userGame.dateStarted.toISOString() : null,
                dateFinished: userGame.dateFinished ? userGame.dateFinished.toISOString() : null,
            }
            : null,
    };
}

//delete game from library function later
export async function deleteGameFromLibrary(formData: FormData){
    const gameid = String(formData.get("toBeDeleted")).trim();
    const igdbId = String(formData.get("igdbGameId")).trim();

    const user = await requireCurrentUser();

    const game = await prisma.userGame.findFirst({
        where: {userId: user.id, gameId: gameid},
    });

    if(!game) throw new Error("Game not found");


    //Delete from everything
    await prisma.userGame.deleteMany({
        where: {userId: user.id, gameId: gameid},
    });

    redirect(`/games/${igdbId}`);
}

