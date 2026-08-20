import { requireCurrentUser } from "@/lib/currentUser";
import { prisma } from "@/lib/prisma";
import { getLibraryRows } from "@/lib/libraryData";
import { getListCards } from "@/lib/listsData";
import { igdbResizeImageUrl } from "@/lib/igdb";
import { MainWorkspace } from "@/components/MainWorkspace";

//This is now the unified, single-page authenticated workspace (Instagram-
//profile-inspired: header + Library/Lists/Search tabs + a persistent
//Steam-style game sidebar), replacing the old profile page's standalone
//layout. All the data below is the exact same queries the old profile page,
///library, and /lists pages already used - just gathered in one place and
//handed to MainWorkspace, which owns the client-side view-switching/sync.
export default async function ProfilePage() {
    const user = await requireCurrentUser();

    const [rows, listCards, favs, activityList] = await Promise.all([
        getLibraryRows(user.id),
        getListCards(user.id),
        prisma.favouriteGame.findMany({
            where: { userId: user.id },
            include: { game: true },
            orderBy: { position: "asc" },
        }),
        prisma.activity.findMany({
            where: { userId: user.id },
            orderBy: { createdAt: "desc" },
            take: 8,
            include: {
                game: { select: { igdbId: true, title: true, coverUrl: true } },
            },
        }),
    ]);

    //Fixed 5-slot array (index i = position i+1, null = empty) so the profile
    //header can always render exactly 5 slots, matching /profile/edit's picker.
    const favouritesByPosition = new Map(favs.map((f) => [f.position, f]));
    const favourites = Array.from({ length: 5 }, (_, i) => {
        const f = favouritesByPosition.get(i + 1);
        if (!f) return null;
        return {
            id: f.id,
            igdbId: f.game.igdbId,
            title: f.game.title,
            coverUrl: f.game.coverUrl ? igdbResizeImageUrl(f.game.coverUrl, "t_cover_big_2x") : null,
        };
    });

    return (
        <MainWorkspace
            userName={user.name}
            userImage={user.image ?? null}
            bio={user.bio}
            favourites={favourites}
            initialRows={rows}
            initialLists={listCards}
            activity={activityList}
        />
    );
}
