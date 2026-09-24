import "server-only";
import { prisma } from "@/lib/prisma";
import { igdbResizeImageUrl } from "@/lib/igdb";
import type { LibraryRow } from "@/components/LibraryTable";

//Shared by the standalone /library page and the unified workspace, so there's
//one implementation of "fetch this user's library as LibraryRow[]" instead of
//two copies. Always unfiltered - status filtering happens client-side (see
//LibraryView) so the sidebar/header stats and the Library tab share one value.
export async function getLibraryRows(userId: string): Promise<LibraryRow[]> {
    const library = await prisma.userGame.findMany({
        where: { userId },
        include: { game: true },
        orderBy: { createdAt: "desc" },
    });

    return library.map((entry) => ({
        id: entry.id,
        gameId: entry.gameId,
        igdbId: entry.game.igdbId,
        title: entry.game.title,
        year: entry.game.releaseDate ? new Date(entry.game.releaseDate).getUTCFullYear() : null,
        status: entry.status,
        review: entry.review,
        rating: entry.rating,
        dateStarted: entry.dateStarted ? entry.dateStarted.toISOString() : null,
        dateFinished: entry.dateFinished ? entry.dateFinished.toISOString() : null,
        coverUrl: entry.game.coverUrl ? igdbResizeImageUrl(entry.game.coverUrl, "t_cover_big_2x") : null,
        createdAt: entry.createdAt.toISOString(),
    }));
}
