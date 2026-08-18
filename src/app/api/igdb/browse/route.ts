import { NextResponse } from "next/server";
import { getPopularGames, getPopularGamesCount } from "@/lib/igdb";
import { annotateInLibrary } from "@/lib/annotateInLibrary";

const PAGE_SIZE = 24;
const MAX_PAGE = 50; //IGDB's own offset/limit ceiling makes deep paging pointless past this

export async function GET(req: Request) {
    const url = new URL(req.url);
    const requestedPage = Number(url.searchParams.get("page") ?? "1");
    const page = Number.isFinite(requestedPage) ? Math.max(1, Math.min(Math.trunc(requestedPage), MAX_PAGE)) : 1;

    try {
        const [games, totalCount] = await Promise.all([
            getPopularGames((page - 1) * PAGE_SIZE, PAGE_SIZE),
            getPopularGamesCount(),
        ]);

        const annotated = await annotateInLibrary(games);
        const totalPages = Math.max(1, Math.min(Math.ceil(totalCount / PAGE_SIZE), MAX_PAGE));

        return NextResponse.json({ games: annotated, page, totalPages });
    } catch (err) {
        console.error("IGDB browse failed", err);
        return NextResponse.json({ error: "Browse is temporarily unavailable" }, { status: 502 });
    }
}
