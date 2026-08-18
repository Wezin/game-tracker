import Link from "next/link"; //Allows usable links
import { prisma } from "@/lib/prisma"; //import prisma client to read DB
import { requireCurrentUser } from "@/lib/currentUser";
import { GameStatus } from "@prisma/client";
import { igdbResizeImageUrl } from "@/lib/igdb";
import { LibraryView } from "@/components/LibraryView";
import type { LibraryRow } from "@/components/LibraryTable";


export default async function LibraryPage(
    { searchParams }: { searchParams: Promise<{ status?: string }> }
) { //async function for library page

    //Account-specific page: send signed-out visitors to sign-in rather than
    //rendering a half-empty page (middleware already does this for direct
    //visits - this is the authoritative fallback for a stale/expired session).
    const user = await requireCurrentUser();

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

    const rows: LibraryRow[] = library.map((entry) => ({
        id: entry.id,
        igdbId: entry.game.igdbId,
        title: entry.game.title,
        year: entry.game.releaseDate ? new Date(entry.game.releaseDate).getUTCFullYear() : null,
        status: entry.status,
        dateStarted: entry.dateStarted ? entry.dateStarted.toISOString() : null,
        dateFinished: entry.dateFinished ? entry.dateFinished.toISOString() : null,
        coverUrl: entry.game.coverUrl ? igdbResizeImageUrl(entry.game.coverUrl, "t_cover_big_2x") : null,
        createdAt: entry.createdAt.toISOString(),
    }));

    const FILTERS: { value: string; label: string }[] = [
        { value: "ALL", label: "All" },
        { value: "PLAYING", label: "Playing" },
        { value: "BACKLOG", label: "Backlogged" },
        { value: "COMPLETED", label: "Completed" },
        { value: "PLATINUMED", label: "Platinumed" },
    ];

    return( //return library UI
        <div className="page">
            <div className="page-header"> {/* Header row layout */}
                <h1 className="page-title">My Library</h1> {/* Page title */}
                <Link className="btn btn-primary btn-sm" href="/games/search">Search Games</Link> {/* Link to add game */}
            </div>

            <LibraryView initialRows={rows} filters={FILTERS} activeFilter={rawStatus} />
        </div>
    )
}
