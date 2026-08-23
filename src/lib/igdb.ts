import "server-only" //Server only compoenet due to sensitive info

//JSON twtich return Format to easily define the data
type TwitchTokenResponse = {
    access_token: string;
    expires_in: number;
    token_type: "bearer";
};

//Shape of a single game row as IGDB returns it - only the fields we ever request
type IgdbGameRow = {
    id: number;
    name: string;
    summary?: string;
    first_release_date?: number | null;
    cover?: { url?: string } | null;
    total_rating?: number | null;
    game_type?: number;
};

//IGDB's `game_type` enum on the games endpoint. Deliberately narrow - just
//"the original, and its remakes/remasters" per what a library actually
//tracks. Verified live: expanded_game(10)/port(11) turned out to be exactly
//where platform-edition clutter like "Wii Edition"/"Mobile Edition"/"Ultimate
//HD Edition" hides, so those are excluded too, not just DLC/bundles.
//0 main_game, 8 remake, 9 remaster.
const PLAYABLE_RELEASE_TYPES = "(0,8,9)";

//IGDB does NOT reliably tag bonus-content SKUs (Collector's/Deluxe/Ellie's
//Edition, GOTY, Steelbook, etc.) with their own game_type - verified against
//the live API, these come back as plain game_type=0 (main_game), identical to
//the actual base game, and their name is the only real signal. Remakes/
//remasters (game_type 8/9) ARE reliably tagged though, so this name filter
//only applies to the type=0 bucket - anything IGDB already curated as a real
//remake/remaster is trusted as-is even if its name contains "edition".
const BONUS_EDITION_NAME_PATTERN = /\b(edition|goty|game of the year|bundle)\b/i;

function isRealRelease(game: { name: string; game_type?: number }): boolean {
    if (game.game_type === 0) return !BONUS_EDITION_NAME_PATTERN.test(game.name);
    return true; //trust IGDB's own remake/remaster classification
}

//Variables
let cachedToken: string | null = null; //Store cached token(string only) into memeroy, assign null if not token
let cachedTokenExpiresAtMs = 0; //cahcedToken expire time 

//Error check .env.local call and force string
function requireEnv(name: string): string{
    //read .env.local variable
    const value = process.env[name];
    //if something goes wrong, print message
    if(!value) throw new Error(`Missing env var: ${name}`);
    //return .env.local variable
    return value;
}


//Get twitch token
async function getAppAccessToken(): Promise<string> {
    //Variables
    const timeNow = Date.now();
    const buffer = 60_000; //avoid token expiring during request

    //if you have the token and its not close to expiring wtih the additional buffer time, reuse it
    if(cachedToken && cachedTokenExpiresAtMs > timeNow + buffer) return cachedToken;
    
    //get ClientId and clientSecrent from .env file
    const clientId = requireEnv("TWITCH_CLIENT_ID") ?? ""; 
    const clientSecret = requireEnv("TWITCH_CLIENT_SECRET") ?? ""; 

    //Error check
    if(!clientId || !clientSecret) throw new Error("Missing clientId or clientSecret");

    //Token URL
    //Get the token endpoint
    //searchParams.set tells the IRL out credentials(passkeys) and our grant_type(ig method of communication, in this case server to server)
    const tokenURL = new URL("https://id.twitch.tv/oauth2/token"); //endpoint for getting token
    tokenURL.searchParams.set("client_id",clientId); //provide clidentid
    tokenURL.searchParams.set("client_secret",clientSecret); //provide client secret
    tokenURL.searchParams.set("grant_type","client_credentials"); //The client credentials type means server to server 

    //Request token from Twitch
    const tokenRes = await fetch(tokenURL.toString(), { method: "POST" });

    //Token request erro check
    if(!tokenRes.ok) throw new Error(`Twitch Token request failed: ${tokenRes.status}`);

    //Shape token into TwitchTokenReponse type
    const tokenJSON = (await tokenRes.json()) as TwitchTokenResponse;

    //Store values in memory
    cachedToken = tokenJSON.access_token;
    //Convert time into actaul time stamp (*1000 to convert from S to MS).
    cachedTokenExpiresAtMs = timeNow + tokenJSON.expires_in * 1000;

    //return token string
    return cachedToken;
}

//Calling the actual igdb
async function igdbPost(endpoint: string, body: string){

    //Get token and client id
    const token = await getAppAccessToken();
    const clidentid = requireEnv("TWITCH_CLIENT_ID");

    //fetch data from igdb
    const request = await fetch(`https://api.igdb.com/v4/${endpoint}`, {
        method: "POST",
        headers: { //For igdb to read and validate my request
            "Client-ID": clidentid,
            Authorization: `Bearer ${token}`,
            "Content-Type": "text/plain",
        },
        body,
    });

    //if the request is rejected, throw detailed error
    if(!request.ok) {
        const errorText = await request.text().catch(() => "");
        throw new Error(`IGDB request failed: ${request.status} ${errorText}`);
    }
        

    //return json of reuqest
    return request.json();
}

//Search for game data. `limit` defaults to a small live-typing preview; the
//search page asks for a much larger limit once the user presses Enter, so a
//franchise search actually surfaces its whole family of real releases.
export async function searchGames(query: string, limit = 10) {

    //remove quotes "" to prevent breaking query text
    const safeQuery = query.replaceAll(`"`, "");
    const safeLimit = Math.max(1, Math.min(Math.trunc(limit) || 10, 50));
    //Over-fetch, since the name filter below drops some of what game_type lets
    //through - otherwise a franchise full of edition-SKUs could come back thin.
    const fetchLimit = Math.min(safeLimit * 4, 200);

    //igdb game result format. IGDB rejects combining `search` with `sort`
    //(relevancy-only), and that relevancy score buries later entries
    //surprisingly deep - e.g. "Resident Evil 7: Biohazard" ranked ~47th for
    //the query "resident evil". So we re-sort chronologically ourselves
    //after fetching, which is also just more useful for scanning a franchise.
    const body =
        `search "${safeQuery}"; `+
        `fields id,name,first_release_date,cover.url,game_type; ` +
        `where game_type = ${PLAYABLE_RELEASE_TYPES}; ` + //no DLC/expansions/mods/bundles
        `limit ${fetchLimit};`;

    //request games endpoint
    const results = (await igdbPost("games", body)) as IgdbGameRow[];

    //return converted result data
    return results
        .filter(isRealRelease)
        .sort((a, b) => (a.first_release_date ?? Infinity) - (b.first_release_date ?? Infinity))
        .slice(0, safeLimit)
        .map((g) => ({
            id: g.id,
            name: g.name,
            firstReleaseDate: g.first_release_date ?? null,
            coverUrl: g.cover?.url ? igdbResizeImageUrl(g.cover.url, "t_cover_big_2x") : null,
        }));
}

//Get a game from their igdbID
export async function getGameByIgdbId(igdbId: number) {
    //Body, what to get from fetch 
    const body = 
        `fields id,name,summary,first_release_date,cover.url; ` +
        `where id = ${igdbId}; ` + 
        `limit 1;`; 

    //Get game
    const results = (await igdbPost("games", body)) as IgdbGameRow[];
    const game = results[0] //get first (only result)

    if(!game) return null //return null if no game found

    //Return details
    return {
        title: game.name,
        coverUrl: game.cover?.url ? `https:${game.cover.url}` : null, 
        description: game.summary ?? null,
        releaseDate: game.first_release_date ? new Date(game.first_release_date * 1000) : null,
        developer: null, //extra db field do later
    };

}

//Get many games from their igdbID
export async function getManyGameByIgdbId(igdbIds: number[]) {
    const ids = igdbIds.filter((n) => Number.isFinite(n));
    if (ids.length === 0) return [];
    //Body, what to get from fetch 
    const body = 
        `fields id,name,summary,first_release_date,cover.url; ` +
        `where id = (${ids.join(",")}); ` + 
        `limit ${Math.min(ids.length, 50)};`; 

    //Get game
    const results = (await igdbPost("games", body)) as IgdbGameRow[];

    //Return details
    return results.map((game) => ({
        id: game.id,
        title: game.name,
        coverUrl: game.cover?.url ? `https:${game.cover.url}` : null, 
        description: game.summary ?? null,
        releaseDate: game.first_release_date ? new Date(game.first_release_date * 1000) : null,
        developer: null, //extra db field do later
    }));
}

//Image scaler
export function igdbResizeImageUrl(url: string, size: string){
    //IGDB returns protocol-relative URLs ("//images.igdb.com/...") - normalize to https
    const fullUrl = url.startsWith("//") ? `https:${url}` : url;
    return fullUrl.replace(/\/t_[^/]+\//, `/${size}/`);
}


type PopularGame = {
    id: number;
    name: string;
    firstReleaseDate: number | null;
    coverUrl: string | null;
};

//IGDB dropped its old `popularity` field on `games` (confirmed live - it 400s
//now) in favour of a separate `popularity_primitives` endpoint with several
//metrics per game. Verified several live: `popularity_type = 1` ("Visits") is
//dominated by recency-spike noise - obscure/shovelware titles that got a
//brief traffic bump rank above Grand Theft Auto V. `popularity_type = 4`
//("Played" - a cumulative, all-time count) is what actually produces a clean
//"most well-known games" list top to bottom - checked 300+ deep, no noise.
const POPULARITY_TYPE_PLAYED = 4;
const POPULAR_POOL_SIZE = 500;
const POPULAR_POOL_TTL_MS = 60 * 60 * 1000; // 1 hour - popularity ranking doesn't need to be second-fresh

let cachedPopularPool: PopularGame[] | null = null;
let cachedPopularPoolExpiresAtMs = 0;
//Memoizes the in-flight request too (not just the resolved value) - the
//browse route awaits getPopularGames and getPopularGamesCount in parallel,
//and without this a cold cache would fire buildPopularPool() twice at once.
let popularPoolRequest: Promise<PopularGame[]> | null = null;

//popularity_primitives can't expand into game fields via dot-notation
//(verified live - `game_id.name` 400s, it's a plain int, not a relation), so
//this resolves top game_ids in one call, then fetches those games' details in
//a second call and re-applies the popularity order (the `where id = (...)`
//games lookup doesn't preserve input order).
async function buildPopularPool(): Promise<PopularGame[]> {
    //A single template literal, not several `+`-joined ones - every other
    //query string in this file mixes in at least one runtime value (a search
    //term, an id list), but every piece here is a compile-time constant.
    //Verified live: Turbopack's production constant-folding of that specific
    //multi-part `+` chain was silently dropping the "sort value desc; "
    //segment, sending IGDB "...= 4limit 500;" and getting back a 400 Syntax
    //Error - not a data/credentials issue at all. A single literal sidesteps
    //that fold entirely.
    const rankingBody = `fields game_id,value; where popularity_type = ${POPULARITY_TYPE_PLAYED}; sort value desc; limit ${POPULAR_POOL_SIZE};`;
    const ranking = (await igdbPost("popularity_primitives", rankingBody)) as { game_id: number; value: number }[];
    //IGDB legitimately returning zero popularity rows essentially never
    //happens in normal operation - treat it as a failure (throw) rather than
    //a valid "no popular games" result. This matters a lot more than it looks:
    //getPopularPool() below caches whatever this function resolves to for a
    //full hour, so silently resolving to [] here would lock in an empty pool
    //- with no error anywhere - for every visitor hitting that cache until it
    //expires, instead of surfacing the problem and letting the next request retry.
    if (ranking.length === 0) {
        throw new Error("IGDB popularity_primitives returned no rows while building the popular-games pool");
    }

    //A popularity_primitives row can dangle - game_id referencing a game IGDB
    //has since deleted/merged out of its own catalogue - and comes back
    //null/missing when that happens. Verified live: naively joining that into
    //the `where id = (...)` list below produces a stray empty entry between
    //commas ("1020,,1942"), which IGDB's parser rejects outright with a 400
    //"Syntax Error" - taking the *entire* pool down over one bad row, and
    //intermittently (only when the current top-500 snapshot happens to
    //include a dangling reference), which is why this doesn't reproduce
    //reliably in any one environment. Drop those rows before building either
    //the id list or the rank lookup.
    const validRanking = ranking.filter((r) => Number.isFinite(r.game_id));
    if (validRanking.length === 0) {
        throw new Error("IGDB popularity_primitives returned no rows with a usable game_id");
    }

    const rank = new Map(validRanking.map((r, i) => [r.game_id, i]));
    const ids = validRanking.map((r) => r.game_id);

    const gamesBody =
        `fields id,name,first_release_date,cover.url,game_type; ` +
        `where id = (${ids.join(",")}) & cover != null & game_type = ${PLAYABLE_RELEASE_TYPES}; ` +
        `limit ${POPULAR_POOL_SIZE};`;
    const games = (await igdbPost("games", gamesBody)) as IgdbGameRow[];

    const pool = games
        .filter(isRealRelease)
        .sort((a, b) => (rank.get(a.id) ?? Infinity) - (rank.get(b.id) ?? Infinity))
        .map((g) => ({
            id: g.id,
            name: g.name,
            firstReleaseDate: g.first_release_date ?? null,
            coverUrl: g.cover?.url ? igdbResizeImageUrl(g.cover.url, "t_cover_big_2x") : null,
        }));

    //Same reasoning as above: 500 known-popular ids coming back with zero
    //matching games indicates the lookup itself failed/mismatched, not that
    //there are genuinely no popular games - don't cache that as success either.
    if (pool.length === 0) {
        throw new Error(`IGDB games lookup returned no matches for ${ids.length} popularity-ranked ids`);
    }

    return pool;
}

async function getPopularPool(): Promise<PopularGame[]> {
    const now = Date.now();
    if (cachedPopularPool && cachedPopularPoolExpiresAtMs > now) return cachedPopularPool;
    if (popularPoolRequest) return popularPoolRequest;

    popularPoolRequest = buildPopularPool()
        .then((pool) => {
            cachedPopularPool = pool;
            cachedPopularPoolExpiresAtMs = Date.now() + POPULAR_POOL_TTL_MS;
            return pool;
        })
        .finally(() => {
            popularPoolRequest = null;
        });

    return popularPoolRequest;
}

//Paginated "browse the most well-known games" grid shown on /games/search
//before the user types anything, ranked by real popularity (IGDB visits).
export async function getPopularGames(offset: number, limit: number) {
    const pool = await getPopularPool();
    return pool.slice(offset, offset + limit);
}

//The pool is fully materialized (capped at POPULAR_POOL_SIZE) so the total is
//exact and free - no separate count query needed, unlike the old rating-based
//version (popularity_primitives has no equivalent /count filtered by game).
export async function getPopularGamesCount() {
    const pool = await getPopularPool();
    return pool.length;
}

//Get games by name
export async function getGamesByNames(names: string[]){
    //Clean input
    const cleaned = names
        .map((n) => n.replaceAll(`"`, "".trim()))
        .filter(Boolean);

    //if no name
    if(cleaned.length === 0) return [];

    const whereClause = cleaned.map((n) => `"${n}"`).join(",");

    //Specify fields
    const body = 
        `fields id,name,first_release_date,cover.url;` + 
        `where name = (${whereClause}) & cover != null; ` +
        `limit ${Math.min(cleaned.length, 50)};`;
        
    const results = (await igdbPost("games", body)) as IgdbGameRow[];

    return results.map((g) => ({
        id: g.id,
        name: g.name,
        firstReleaseDate: g.first_release_date ?? null,
        coverUrl: g.cover?.url ? `https:${g.cover.url}` : null,
    }));


}