import "server-only";
import { prisma } from "@/lib/prisma";
import { igdbResizeImageUrl } from "@/lib/igdb";
import type { ListCardData } from "@/components/SortableLists";

//Shared by the standalone /lists page and the unified workspace's Lists tab.
export async function getListCards(userId: string): Promise<ListCardData[]> {
    const lists = await prisma.list.findMany({
        where: { userId },
        include: {
            _count: { select: { items: true } },
            items: {
                take: 4,
                orderBy: [{ position: "asc" }, { createdAt: "asc" }],
                include: { game: true },
            },
        },
        orderBy: { position: "asc" },
    });

    return lists.map((entry) => ({
        id: entry.id,
        name: entry.name,
        itemCount: entry._count.items,
        createdAt: entry.createdAt.toISOString(),
        covers: entry.items.map((item) => ({
            gameId: item.gameId,
            coverUrl: item.game.coverUrl ? igdbResizeImageUrl(item.game.coverUrl, "t_cover_big_2x") : null,
        })),
    }));
}
