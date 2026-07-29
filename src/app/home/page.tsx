//Make home page later
import Link from "next/link";
import { getCurrentUser, requireCurrentUser } from "@/lib/currentUser";
import { getManyGameByIgdbId, igdbResizeImageUrl } from "@/lib/igdb";
import { getCryptoKey } from "better-auth/crypto";


export default async function HomePage() {
    

    const picks = [ 
        119133, //Elden Ring
        25076, //Red Dead 2
        7346, //Zelda
        1942, //Witcher
        365702, //Hollow Knigiht
        121, //MC
        305152, //E33
        1020, //GTA V
        136, //DMC 3
        1009,  //The Last Of Us
        1077, //mgs1
        1877, //Cyberpunk
    ];

    const gamesRaw = await getManyGameByIgdbId(picks);

    const byId = new Map(gamesRaw.map((g) => [g.id, g]));

    const games = picks
        .map((id) => byId.get(id))
        .filter((g): g is NonNullable<typeof g> => Boolean(g));
    //console.log(games);

    return (
        <div className="page">
            <div className="text-center"> {/* Headers */}
                <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">Welcome To Your Own Personal Game's Library</h1>
                <p className="mt-3 text-sm" style={{ color: "var(--muted)" }}>A place to give life to your games library</p>
            </div>

            <div className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-3"> {/* info blocks */}
                <Link className="card card-hover flex flex-col gap-2 p-6" href={"/library"}> {/* Library  Pitch */}
                    <h2 className="font-semibold">Games Library</h2>
                    <p className="text-sm" style={{ color: "var(--muted)" }}>
                        Build your own gaming library with a selection of over 900+ games.
                    </p>
                </Link>
                <Link className="card card-hover flex flex-col gap-2 p-6" href={"/lists"}> {/* Lists  Pitch */}
                    <h2 className="font-semibold">Custom Lists</h2>
                    <p className="text-sm" style={{ color: "var(--muted)" }}>
                        Create custom lists to organize, track and catagorize your games however you see fit.
                    </p>
                </Link>
                <Link className="card card-hover flex flex-col gap-2 p-6" href={"/profile"}> {/* Profile Pitch */}
                    <h2 className="font-semibold">Personalized Profiles</h2>
                    <p className="text-sm" style={{ color: "var(--muted)" }}>
                        Express yourself by customizing your profile, displaying your favourite games and sharing your bio.
                    </p>
                </Link>
            </div>

            <div className="mt-16"> {/* Trending Games */}
                <div className="flex items-end justify-between">
                    <h2 className="section-title">Popular Games</h2>
                    <Link className="btn-text" href="/games/search">Search games</Link>
                </div>

                {games.length === 0 ? (
                    <div className="empty-state mt-6">No featured games found</div>
                ) : (
                    <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4">
                        {games.map((g) => {
                            const coverBig = g.coverUrl ? igdbResizeImageUrl(g.coverUrl, "t_cover_big") : null;


                        return (
                            <Link key={g.id} href={`/games/${g.id}`} className="group block">
                                <div className="cover cover-hover">
                                {coverBig ? (

                                    <img
                                        src={coverBig}
                                        alt={g.title}
                                    />
                                ) : (
                                    <div className="h-full w-full flex items-center justify-center text-xs" style={{ color: "var(--muted)" }}>
                                        No cover
                                    </div>
                                )}
                                </div>
                            </Link>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}