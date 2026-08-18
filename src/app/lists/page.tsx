//List page(backlog, playing, wishlist, finsihed games)
//URL: http://localhot:3000/Lists


import Link from "next/link";
import { requireCurrentUser } from "@/lib/currentUser";
import { prisma } from "@/lib/prisma";
import { igdbResizeImageUrl } from "@/lib/igdb";
import { SortableLists, type ListCardData } from "@/components/SortableLists";

export default async function ListsPage() {
    //Account-specific page - send signed-out visitors to sign-in.
    const user = await requireCurrentUser();


    const lists = await prisma.list.findMany({ ///Fetch all lists
            where: { userId: user.id},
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

    const listCards: ListCardData[] = lists.map((entry) => ({
        id: entry.id,
        name: entry.name,
        itemCount: entry._count.items,
        covers: entry.items.map((item) =>
            item.game.coverUrl ? igdbResizeImageUrl(item.game.coverUrl, "t_cover_big_2x") : null
        ),
    }));

    return (
        <div className="page">
            <div className="page-header"> {/*Header, link to create list form*/}
                <h1 className="page-title">Lists</h1>
                <Link className="btn btn-primary btn-sm" href="lists/add">Create List</Link>
            </div>

            <SortableLists initialLists={listCards} />
        </div>
    );
}
