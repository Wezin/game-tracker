import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation"; //show 404 page
import { requireCurrentUser } from "@/lib/currentUser";
import { igdbResizeImageUrl } from "@/lib/igdb";
import { ListDetailEditor, type ListItemData } from "@/components/ListDetailEditor";


export default async function DisplayList(
    { params }: { params: Promise<{ listId: string }>}

) {
    const { listId } = await params; //assign parameter(listId) to listId variable
    const user = await requireCurrentUser(); //get current user



    const list = await prisma.list.findFirst({ //Give me an instance of list give the where paramaters(list and user id)
        where: { id: listId, userId: user.id },
        include: { items: { include: { game: true }, orderBy: [{ position: "asc" }, { createdAt: "asc" }] } }, //include join rows (ListItem) to access the games
    });

    if(!list) notFound();

    //get game ids
    const gameIds = list.items.map((item) => item.gameId);

    const userGames = gameIds.length === 0
        ?[] :
         await prisma.userGame.findMany({
            where: { userId: user.id, gameId: { in: gameIds } },
            select: { gameId: true },
        });

    const gameIdsInLibrary = new Set(userGames.map((ug) => ug.gameId));

    //A game removed from the library keeps its ListItem row (so it silently
    //reappears in its old spot if re-added later), but it no longer belongs
    //on screen - no "not in your library" ghost slot taking up a spot.
    const items: ListItemData[] = list.items
        .filter((entry) => gameIdsInLibrary.has(entry.gameId))
        .map((entry) => ({
            id: entry.id,
            gameId: entry.gameId,
            igdbId: entry.game.igdbId,
            title: entry.game.title,
            coverUrl: entry.game.coverUrl ? igdbResizeImageUrl(entry.game.coverUrl, "t_cover_big_2x") : null,
        }));

    return(
        <div className="page">
            <ListDetailEditor
                listId={listId}
                initialName={list.name}
                initialDescription={list.descirption ?? ""}
                createdAtLabel={new Date(list.createdAt).toDateString()}
                initialItems={items}
            />
        </div>
    )
}
