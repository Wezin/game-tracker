import { NextResponse } from "next/server";
import { searchGames } from "@/lib/igdb";
import { annotateInLibrary } from "@/lib/annotateInLibrary";

const MAX_QUERY_LENGTH = 100;

export async function GET(req: Request){
    //Store request URL (URL fromed when searhcing game like elden ring)
    const url = new URL(req.url);
    //Get search term from URL (essneitall part of the game name), trimmed to a sane length
    const q = (url.searchParams.get("q") ?? "").trim().slice(0, MAX_QUERY_LENGTH);
    //Small live-typing preview by default; the search page asks for more
    //(up to 50) once the user presses Enter for the "show everything" list.
    const limit = Number(url.searchParams.get("limit") ?? "10");

    //Require at least 2 meaningful characters, same rule the client enforces
    if(q.length < 2) {
        return NextResponse.json({ error: "Query must be at least 2 characters" }, { status: 400 });
    }

    try {
        //Call searchGame to search for the game
        const games = await searchGames(q, limit);

        //Annotate results with whether the signed-in user already has each game
        //in their library, so the UI can show "Already in library" instead of add buttons.
        const annotated = await annotateInLibrary(games);
        return NextResponse.json({ games: annotated });
    } catch (err) {
        //Don't leak IGDB/internal error details to the client - just fail gracefully.
        console.error("IGDB search failed", err);
        return NextResponse.json({ error: "Search is temporarily unavailable" }, { status: 502 });
    }
}
