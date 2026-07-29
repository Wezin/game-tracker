"user client";

import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation"; //show 404 page
import { requireCurrentUser } from "@/lib/currentUser";
import { removeGameFromList } from "@/app/actions/lists";
import { igdbResizeImageUrl } from "@/lib/igdb";


export default async function DisplayList(
    { params }: { params: Promise<{ listId: string }>} 

) {
    const { listId } = await params; //assign parameter(listId) to listId variable 
    const user = await requireCurrentUser(); //get current user



    const list = await prisma.list.findFirst({ //Give me an instance of list give the where paramaters(list and user id)
        where: { id: listId, userId: user.id },
        include: { items: {include: {game: true}} }, //include join rows (ListItem) to access the games
        orderBy: { updatedAt: "desc" },        
    });

    if(!list) notFound();

    //get game ids
    const gameIds = list.items.map((item) => item.gameId);

    const userGames = gameIds.length === 0 
        ?[] :
         await prisma.userGame.findMany({
            where: { userId: user.id, gameId: { in: gameIds } },
            select: {
                gameId: true,
                status: true,
                platform: true,
                hoursPlayed: true,
                progressPct: true,
            },
        });

    const userGameByGameId = new Map(
        userGames.map((ug) => [ug.gameId, ug])
    )
    
    return(
        <div className="page">
            <div className="page-header"> {/* Header */}
                <div>
                    <h1 className="page-title">{list.name}</h1>
                    <p className="page-subtitle">{list.descirption ?? "No description"}</p>
                </div>
                <Link className="btn-text" href={"/lists"}>← Your Lists</Link>
            </div>

            <div className="mt-4"> {/* Add game link */}
                <Link className="btn btn-primary btn-sm" href={`/lists/${listId}/add`}>Add Game To List</Link>
            </div>

            {/* Games in list display */}
           <div className="mt-6">
            {list.items.length === 0 ? (
                    <div className="empty-state">This list is empty</div>
            ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-7 gap-4">
                            {list.items.map((entry) => {
                                const ug = userGameByGameId.get(entry.gameId); //Current
                                const cover = entry.game.coverUrl ? igdbResizeImageUrl(entry.game.coverUrl, "t_cover_big") : null;
                                return (
                                    <div key={entry.id}>
                                        {ug ? (

                                            <div>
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
                                                <form action={removeGameFromList} className="mt-2"> {/* Delete game option*/}
                                                    <input type="hidden" name="listId" value={listId}/>
                                                    <button type="submit" name="gameId" value={ug?.gameId} className="btn-text text-xs">Delete Game</button>
                                                </form>
                                            </div>
                                            ) : ( //if not in users game library
                                                <p className="text-xs" style={{ color: "var(--muted-2)" }}>Not in your library</p>
                                                )
                                        }
                                    </div>
                                )
                            })}
                        </div>
            )}
           </div>
        </div>


    )
}