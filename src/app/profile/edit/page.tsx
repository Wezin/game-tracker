import { editAccount } from "@/app/actions/profile";
import { requireCurrentUser } from "@/lib/currentUser";
import { prisma } from "@/lib/prisma";
import { error } from "console";
import Link from "next/link";

export default async function editProfilePage(
    { searchParams }: { searchParams: Promise<{ error?: string }>  }
){

    const user = await requireCurrentUser();

    //Get user's library
    const library = await prisma.userGame.findMany({
        where: {userId: user.id},
        include: {game: true},
        orderBy: {createdAt: "desc"},
    });
    //Get users lits
    const list = await prisma.list.findMany({
        where:{userId: user.id},
        orderBy: {createdAt: "desc"},
    })

    //Get users favourite games
    const favourites = await prisma.favouriteGame.findMany({
        where: { userId: user.id},
        select: { position: true, gameId: true },
    }); 

    const favPosition = new Map<number, string>(); //Map postion gameId 
    for (const f of favourites) favPosition.set(f.position, f.gameId); //Fill map with DB rows

    //Get users pinned lists
    const pinnedLists = await prisma.pinnedList.findMany({
        where: { userId: user.id},
        select: { position: true, listId: true },
    }); 

    const listPosition = new Map<number, string>(); //Map postion gameId 
    for (const p of pinnedLists) listPosition.set(p.position, p.listId); //Fill map with DB rows

    //Error messages
    const sp = await searchParams;
    const error = sp.error ?? null;
    const errorMessage = 
        error === "duplicate_fav" 
            ? "You can't pick the same game in more then one favourite slot."
            : error === "duplicate_pinned"
            ? "You can't pin the same list more then once"
            : null;

    return(
        <div className="page max-w-3xl">
            <div className="page-header"> {/* Header */}
                <h1 className="page-title">Edit Profile</h1>
                <Link className="btn-text" href={"/profile/edit/password"}>Change Password</Link>
            </div>

            {errorMessage && ( // show only if error exists
                <div className="mt-4 rounded-xl border p-3 text-sm" style={{ borderColor: "var(--border-strong)", color: "var(--foreground)" }}>
                    {errorMessage}
                </div>
            )}

            <form action={editAccount} className="card mt-6 space-y-6 p-6">
                <div> {/* Change name */}
                    <label className="field-label">Name</label>
                    <input
                        type="text"
                        name="newName"
                        defaultValue={String(user.name)}
                        placeholder="John"
                        className="input max-w-xs"
                    />
                </div>
                <div>  {/* Change bio */}
                    <label htmlFor="bio" className="field-label">Bio</label>
                    <textarea
                        name="bio"
                        rows= {5}
                        placeholder="I started playing games at 8 and I play on PC..."
                        className="textarea max-w-md"
                    ></textarea>
                </div>
                <div> {/* Store favourite Games */}
                    <div className="section-title">Favourite Games (Top 5)</div>
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {[1, 2, 3, 4, 5].map((pos) => (
                            <div key={pos} className="surface-muted p-4">
                                <div className="field-label">Slot {pos}</div>

                                <select
                                    name={`fav${pos}GameId`}
                                    defaultValue={favPosition.get(pos) ?? ""}
                                    className="select-field mt-2"
                                >
                                    <option value="">(Empty)</option>
                                    {library.map((entry) => (
                                        <option key={entry.game.id} value={entry.game.id}>{entry.game.title}</option>
                                    ))}
                                </select>
                            </div>
                        ))}
                    </div>
                </div>
                <div> {/* Store pinned lists  */}
                    <div className="section-title">Pinned lists (3)</div>
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {[1, 2, 3].map((pos) => (
                            <div key={pos} className="surface-muted p-4">
                                <div className="field-label">Slot {pos}</div>

                                <select
                                    name={`pin${pos}listId`}
                                    defaultValue={listPosition.get(pos) ?? ""}
                                    className="select-field mt-2"
                                >
                                    <option value="">(Empty)</option>
                                    {list.map((entry) => (
                                        <option key={entry.id} value={entry.id}>{entry.name}</option>
                                    ))}
                                    </select>
                            </div>
                        ))}
                    </div>
                </div>
                <button type="submit" className="btn btn-primary">Submit</button>
            </form>


        </div>

    )


}