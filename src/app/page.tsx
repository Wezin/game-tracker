import { getCurrentUser } from "@/lib/currentUser";
import { prisma } from "@/lib/prisma";
import { getLibraryRows } from "@/lib/libraryData";
import { getListCards } from "@/lib/listsData";
import { igdbResizeImageUrl } from "@/lib/igdb";
import { MainWorkspace } from "@/components/MainWorkspace";

//This is the unified single-page workspace (Instagram-profile-inspired:
//header + Library/Lists/Search tabs + a persistent Steam-style game sidebar)
//- the app's canonical entry point. All the data below is the exact same
//queries the old standalone profile/library/lists pages already used - just
//gathered in one place and handed to MainWorkspace, which owns the
//client-side view-switching/sync.
//
//Signed-out visitors get the same MainWorkspace in Guest Mode (empty
//starting state, every mutation kept in client state only - see
//src/lib/guestWorkspace.ts) rather than being redirected away, so nullable
//getCurrentUser() replaces the hard-redirecting requireCurrentUser() here.
export default async function RootPage() {
    const user = await getCurrentUser();

    //If user is guest
    if (!user) {
        return (
            <MainWorkspace
                guest
                userName={null}
                userImage={null}
                bio={null}
                favourites={[null, null, null, null, null]}
                initialRows={[]}
                initialLists={[]}
                activity={[]}
            />
        );
    }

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

    //createdAt kept as an ISO string, not Activity's own Date type - matches
    //every other timestamp already crossing this same boundary in this app
    //(LibraryRow's dateStarted/dateFinished/createdAt).
    const activity = activityList.map((entry) => ({
        ...entry,
        createdAt: entry.createdAt.toISOString(),
    }));

    return (
        <MainWorkspace
            userName={user.name}
            userImage={user.image ?? null}
            bio={user.bio}
            favourites={favourites}
            initialRows={rows}
            initialLists={listCards}
            activity={activity}
        />
    );
}
