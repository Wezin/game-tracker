import Link from "next/link"; //Allows usable links
import { prisma } from "@/lib/prisma"; //import prisma client to read DB
import { getCurrentUser, requireCurrentUser } from "@/lib/currentUser";
import { GameStatus } from "@prisma/client";
import { igdbResizeImageUrl } from "@/lib/igdb";
// import { useState } from "react";


export default async function LibraryPage(
    { searchParams }: { searchParams: Promise<{ status?: string }> }
) { //async function for library page
    
    //Get user
    //const user = await requireCurrentUser();
    //Check sign in
    const user = await getCurrentUser();
    if (!user) {
        return (
            <div className="page">
                <h1 className="page-title">My Library</h1>
                <p className="page-subtitle">
                    <Link href="/sign-in" className="btn-text">Sign in</Link> to track your games
                </p>
            </div>
        );
    }

    //Get search param
    const tempParam = await searchParams;

    //Upper case string, default to all
    const rawStatus = (tempParam.status ?? "ALL").toUpperCase(); 

    //checkValid is true of rawStatus is equal to all or if rawstatus is one of the statuses in GameStatus
    const checkValid = rawStatus === "ALL" || Object.values(GameStatus).includes(rawStatus as GameStatus);
    //if rawStatus is not all, 
    const statusFilter = checkValid && rawStatus !== "ALL" ? (rawStatus as GameStatus) : null;

    const library =  await prisma.userGame.findMany({
        where: { userId: user.id, 
            ...(statusFilter ? {status: statusFilter} : {}) //statusFilter only if not null (User chose)
        },
        include: { game: true },
        orderBy: { createdAt: "desc" },
    });

    //monochrome status badges, differentiated by a dot glyph + solid vs outline emphasis
    const STATUS_STYLE = {
        PLAYING: {solid: true, dot: "●", label: "Playing"},
        FINISHED: {solid: true, dot: "✓", label: "Finished"},
        BACKLOG: {solid: false, dot: "○", label: "Backlog"},
        DROPPED: {solid: false, dot: "✕", label: "Dropped"},
    } as const;

    const FILTERS: { value: string; label: string }[] = [
        { value: "ALL", label: "All" },
        { value: "PLAYING", label: "Playing" },
        { value: "FINISHED", label: "Finished" },
        { value: "BACKLOG", label: "Backlog" },
    ];

    return( //return library UI
        <div className="page">
            <div className="page-header"> {/* Header row layout */}
                <h1 className="page-title">My Library</h1> {/* Page title */}
                <Link className="btn btn-primary btn-sm" href="/games/search">Search Games</Link> {/* Link to add game */}
            </div>
            <div className="mt-6 flex gap-6 border-b" style={{ borderColor: "var(--border)" }}> {/* Filtering */}
                {FILTERS.map((f) => (
                    <Link
                        key={f.value}
                        className={`nav-link pb-3 ${rawStatus === f.value ? "nav-link-active" : ""}`}
                        href={`/library?status=${f.value}`}
                    >
                        {f.label}
                    </Link>
                ))}
            </div>
            {/* If not games, display the following */}
            {library.length === 0 ? (
                <div className="empty-state mt-6"> No games yet. Click "Search Games" to find some games</div> // If game list empty, display this prompt
                ) : (
                    <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-7 gap-4">
                        {library.map((entry) => {
                            const style = STATUS_STYLE[entry.status] ?? {solid: false, dot: "•", label: String(entry.status) };
                            const cover = entry.game.coverUrl ? igdbResizeImageUrl(entry.game.coverUrl, "t_cover_big") : null;

                            return (
                                <Link
                                    key={entry.id}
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
                                    <div
                                        className={`badge absolute bottom-2 left-1/2 -translate-x-1/2 ${style.solid ? "badge-solid" : ""}`}
                                    >
                                        <span>{style.dot}</span>
                                        {style.label}
                                    </div>
                                </Link>
                            )
                        })}



                    </div>
                )}
        </div>
    )
}

