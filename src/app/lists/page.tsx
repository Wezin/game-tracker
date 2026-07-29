//List page(backlog, playing, wishlist, finsihed games)
//URL: http://localhot:3000/Lists


import Link from "next/link";
import { getCurrentUser, requireCurrentUser } from "@/lib/currentUser";
import { prisma } from "@/lib/prisma";
import { igdbResizeImageUrl } from "@/lib/igdb";
import { removeList } from "../actions/lists";

export default async function ListsPage() {
    const user = await getCurrentUser();
    if (!user) {
        return (
            <div className="page">
                <h1 className="page-title">My Lists</h1>
                <p className="page-subtitle">
                    <Link href="/sign-in" className="btn-text">Sign in</Link> to make a list
                </p>
            </div>
        );
    }


    const lists = await prisma.list.findMany({ ///Fetch all lists
            where: { userId: user.id},
            include: {
                _count: { select: {items: true}},
                items: {
                    take: 4,
                    orderBy: { createdAt: "desc"},
                    include: { game: true },
                },
            },
            orderBy: { updatedAt: "desc" },
        }); 

    

    return (
        <div className="page">
            <div className="page-header"> {/*Header, link to create list form*/}
                <h1 className="page-title">Lists</h1>
                <Link className="btn btn-primary btn-sm" href="lists/add">Create List</Link>
            </div>
            { lists.length === 0 ? (<div className="empty-state mt-6">You have no custom lists yet</div>
            ) : (
                <ul className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"> {/* list of all custom lists */}
                    { lists.map((entry) => (
                        <li key={entry.id} className="card card-hover p-5">
                            <div className="grid h-full grid-cols-3 gap-4"> {/* Top row of list card */}
                                <div className="col-span-2 flex h-full flex-col justify-between"> {/* Allows text trunction layout to behave (DOUBLE CHECK) */}
                                    <div className="flex-1 flex flex-col justify-center">
                                        <Link href={`/lists/${entry.id}`} className="block">
                                            <div className="text-2xl font-bold leading-tight tracking-tight">
                                                {entry.name}
                                            </div>
                                            <div className="mt-2 text-sm line-clamp-2" style={{ color: "var(--muted)" }}>
                                                {entry.descirption ?? "No description"}
                                            </div>
                                        </Link>
                                    </div>

                                    <div className="mt-4 flex-1 flex flex-col justify-end"> {/* Bottom left */}
                                        <Link href={`/lists/${entry.id}`} className="block">
                                            <div className="grid w-full grid-cols-2 gap-1.5">
                                                {Array.from({ length: 4}).map((_, i) => {
                                                    const item = entry.items[i];
                                                    const rawCover = item?.game?.coverUrl ?? null;
                                                    const cover = rawCover ? igdbResizeImageUrl(rawCover, "t_cover_big") : null;

                                                    return (
                                                        <div key={i} className="aspect-square overflow-hidden rounded-lg" style={{ background: "var(--surface-2)", border: "1px solid var(--border)" }}>
                                                            {cover ? (
                                                                <img
                                                                    src={cover}
                                                                    alt={item.game.title ?? "Game cover"}
                                                                    className="h-full w-full object-cover"
                                                                />
                                                                ) : (
                                                                    <div className="flex h-full w-full items-center justify-center text-xs" style={{ color: "var(--muted-2)" }}>
                                                                        Empty
                                                                    </div>
                                                                )}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </Link>

                                        <form action={removeList} className="mt-3">
                                            <button
                                                type="submit"
                                                name="listId"
                                                value={entry.id}
                                                className="btn-text text-xs"
                                            >
                                                Delete List
                                            </button>
                                        </form>
                                    </div>

                                </div>


                                <div className="col-span-1 flex h-full flex-col justify-between items-end text-right"> {/* right side */}
                                    <div className="space-y-2"> {/* top-right info */}
                                        <div className="text-lg font-semibold">
                                            {entry._count.items}
                                        </div>
                                        <div className="badge badge-solid">
                                            {entry.isPublic ? "Public" : "Private"}
                                        </div>
                                    </div>

                                    <div className="space-y-1 text-[10px]" style={{ color: "var(--muted-2)" }}>
                                        <div>Created: {new Date(entry.createdAt).toDateString()}</div> {/* Date List was created */}
                                        <div>Updated: {new Date(entry.updatedAt).toDateString()}</div> {/* Date List was last updated */}
                                    </div>
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}