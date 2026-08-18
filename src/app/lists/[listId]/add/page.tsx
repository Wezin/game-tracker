

import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { addGameToList } from "@/app/actions/lists";
import { requireCurrentUser } from "@/lib/currentUser";
import { igdbResizeImageUrl } from "@/lib/igdb";


export default async function AddGameToListPage(
    { params }: { params: Promise<{listId: string}> }
){
    const { listId } = await params;
    const user = await requireCurrentUser();

    const list = await prisma.list.findFirst({
        where: { id: listId, userId: user.id },
    });

    const library = await prisma.userGame.findMany({
        where: { userId: user.id },
        include: { game: true },
        orderBy: { createdAt: "desc" },
    });

    const itemsInList = await prisma.listItem.findMany({ //store all items already in the list
        where: { listId },
        select: { gameId: true }, //get gameid
    });

    const gameIdsInlist = new Set(
        itemsInList.map((x) => x.gameId)
    )

    return (
        <div className="page">
            <div className="page-header"> {/* Header */}
                <h1 className="page-title">Add Games To &quot;{list?.name}&quot;</h1>
                <Link className="btn-text" href={`/lists/${listId}`}>Done</Link>
            </div>
                {/* If not games, display the following */}
            {library.length === 0 ? (
                <div className="empty-state mt-6"> No games yet. Add games to your library first</div> // If game list empty, display this prompt
                ) : (
                        <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-7 gap-4">
                            { library.map((entry) => {
                                const alreadyInList = gameIdsInlist.has(entry.gameId);
                                const cover = entry.game.coverUrl ? igdbResizeImageUrl(entry.game.coverUrl, "t_cover_big_2x") : null;

                                return (  //loop through eahc library entry
                                <div key={entry.id}> {/* Each entry section */}
                                    <form action={addGameToList}>
                                        <input type="hidden" name="listId" value={listId}/> {/* Tells Server which listId */}

                                            <Link
                                                href={`/games/${entry.game.igdbId}`}
                                                className="group relative block"
                                            >
                                                <div className="cover cover-hover">
                                                    {cover ? (
                                                        <img
                                                            src={cover}
                                                            alt={entry.game.title}
                                                        />
                                                    ) : (
                                                        <div className="h-full w-full flex items-center justify-center text-xs" style={{ color: "var(--muted)" }}>
                                                            No Cover
                                                        </div>
                                                    )}
                                                </div>
                                            </Link>
                                            <div className="mt-2">
                                                {alreadyInList ? ( //If this entry is already in this list, replace the button to add it to list with span message
                                                    <span className="text-xs" style={{ color: "var(--muted-2)" }}>Already in list</span>
                                                ) : (<button
                                                        type="submit"
                                                        name="gameId"
                                                        value={entry.gameId}
                                                        className="btn btn-ghost btn-sm w-full" >
                                                        Add Game
                                                    </button>
                                                )}
                                            </div>
                                    </form>
                                </div>
                            );
                            })}
                        </div>
                )}
        </div>

    )




}
