import { getCurrentUser } from "@/lib/currentUser";
import { prisma } from "@/lib/prisma";

//Shared by every IGDB-backed route that lists games, so the client can show
//"Already in library" instead of an add button without a second round trip.
export async function annotateInLibrary<T extends { id: number }>(games: T[]): Promise<(T & { inLibrary: boolean })[]> {
    const user = await getCurrentUser();
    if (!user || games.length === 0) {
        return games.map((g) => ({ ...g, inLibrary: false }));
    }

    const owned = await prisma.userGame.findMany({
        where: { userId: user.id, game: { igdbId: { in: games.map((g) => g.id) } } },
        select: { game: { select: { igdbId: true } } },
    });
    const inLibraryIds = new Set(owned.map((o) => o.game.igdbId));

    return games.map((g) => ({ ...g, inLibrary: inLibraryIds.has(g.id) }));
}
