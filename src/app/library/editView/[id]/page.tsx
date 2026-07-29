import Link from "next/link"; //Allows usable links
import { prisma } from "@/lib/prisma"; //import prisma client to read DB
import { updateUserGame } from "@/app/actions/library";
import { getCurrentUser } from "@/lib/currentUser";

export default async function LibraryPage(
    { params }: { params: Promise<{id: string}> }
) { //async function for library page
    //get userGame id
    const {id} = await params;
    const user = await getCurrentUser();

    const library = user 
        ? await prisma.userGame.findMany({ //Users game list 
            where: { userId: user.id }, //Search specified user
            include: { game: true }, //Fetch game row for each entry
            orderBy: { createdAt: "desc" }, //order by most recently updated descending(desc) order
            })
        : [];

    return( //return library UI
        <div className="page"> {/* */}
            <div className="page-header"> {/* Header row layout */}
                <h1 className="page-title">My Library</h1> {/* Page title */}
                <Link className="btn btn-primary btn-sm" href="/library/add"> Add Game</Link> {/* Link to add game */}
            </div>
            {/* If not games, display the following */}
            {library.length === 0 ? (
                <div className="empty-state mt-6"> No games yet. Click "Add Game" to add your first game</div> // If game list empty, display this prompt
                ) : (
                    <ul className="mt-6 space-y-3"> {/* List container */}
                        { library.map((entry) => {const gameInEditMode = entry.id === id; return( //loop through eahc library entry
                            <li key={entry.id} className="card p-4"> {/* Each entry section */}
                                {gameInEditMode ? ( //If this game is to be edited
                                    <form action={updateUserGame} className="">
                                        <input type="hidden" name="userGameId" value={entry.id}/> {/* Tells Server which UserGame to Update*/}
                                        <div className="flex items-center justify-between"> {/* row layout left side */}
                                            <Link href={`/games/${entry.game.id}`} className="font-semibold hover:underline">{entry.game.title}</Link> {/* Game title/link */}

                                            <div className="mt-2 flex gap-2"> {/* row of editable parameters */}
                                                <select //Status section
                                                    name="status"
                                                    defaultValue={entry.status}
                                                    className="select-field w-auto py-1"
                                                >
                                                    <option value="BACKLOG">Backlog</option>
                                                    <option value="PLAYING">Playing</option>
                                                    <option value="FINISHED">Finished</option>
                                                    <option value="DROPPED">Dropped</option>
                                                </select>

                                                <div className="font-semibold">{entry.platform}</div>
                                            </div>
                                        </div>
                                        <div className="mt-2 flex items-center gap-2"> {/* row layout right side */}
                                            <input  // Hours Played section
                                                type="number"
                                                name="hoursPlayed"
                                                defaultValue={entry.hoursPlayed}
                                                min={0}
                                                className="input w-20 py-1"
                                            />
                                            <span className="text-sm" style={{ color: "var(--muted)" }}>h</span> {/*hour label*/}
                                            <input //Progress percent section
                                                type="number"
                                                name="progressPct"
                                                defaultValue={entry.progressPct}
                                                min={0}
                                                max={100}
                                                className="input w-20 py-1"
                                            />
                                            <span className="text-sm" style={{ color: "var(--muted)" }}>%</span> {/*percent label*/}
                                            <button type="submit" className="btn btn-primary btn-sm">Save</button> {/* Submit Button*/}
                                        </div>
                                    </form>
                                    ):( //if this game is not to be edited
                                    <div>
                                        <input type="hidden" name="userGameId" value={entry.id}/> {/* Tells Server which UserGame to Update*/}
                                        <div className="flex items-center justify-between"> {/* row layout left side */}
                                            <Link href={`/games/${entry.game.id}`} className="font-semibold hover:underline">{entry.game.title}</Link> {/* Game title/link */}

                                            <div className="mt-2 flex gap-2"> {/* row of editable parameters */}
                                                <div className="px-2 py-1 text-sm">{entry.status}</div>
                                                <div className="font-semibold">{entry.platform}</div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3"> {/* row layout right side */}
                                            <div className="px-2 py-1 text-sm">{entry.hoursPlayed}h</div>
                                            <div className="px-2 py-1 text-sm">{entry.progressPct}%</div>
                                            <div className="text-sm" style={{ color: "var(--muted)" }}>...in editing progress</div>
                                        </div>
                                    </div>
                                )};
                            </li>
                         )})}
                    </ul>
                )}
        </div>
    )
}

