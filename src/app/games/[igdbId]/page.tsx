import { notFound } from "next/navigation"; //show 404 page
import BackButton from "../BackButton";
import { addGameToLibrary, deleteGameFromLibrary, getGameDetail } from "@/app/actions/library";
import { GameStatus } from "@prisma/client";


export default async function GamePage(
    { params }: { params: Promise<{igdbId: string}>}
) {

    //Unwrap params
    const {igdbId: igdbIdStr} = await params;
    //Convert string into number
    const igdbId = Number(igdbIdStr);

    const game = await getGameDetail(igdbId);
    if (!game) notFound();

    const releaseDateString = game.releaseDateLabel;
    const coverBig = game.coverUrl;
    const userGame = game.userGame;
    const statusInLibrary = userGame?.status ?? null;

    //Game status highligher — monochrome: selected status is solid, others are ghost
    function statusButtonColours(target: GameStatus, active: GameStatus | null){
        return `btn ${active === target ? "btn-primary" : "btn-ghost"}`;
    }



    return (
        <div className="page space-y-6"> {/*  */}
            <div className="flex items-center justify-between"> {/* Header Display */}
                <h1 className="page-title">{game.title}</h1> {/* Game Title */}
                <BackButton/>

            </div>
            <div className="card flex flex-col gap-6 p-6 sm:flex-row">
                <div className="flex-1 space-y-4"> {/* Game info section */}
                    <div className="flex flex-col gap-6 sm:flex-row">
                        {game.coverUrl ? (
                            <div className="cover w-full max-w-[16rem] shrink-0">
                                <img
                                    src={coverBig ?? ""}
                                    alt={`${game.title} cover`}
                                />
                            </div>
                        ) : ( //if not image
                            <div className="cover flex w-full max-w-[16rem] shrink-0 items-center justify-center text-sm" style={{ color: "var(--muted)" }}>
                                No cover art
                            </div>
                        )}

                        <div className="flex-1 space-y-4">
                            <div>{/* Game Description section */}
                                <div className="field-label">Description</div> {/* Game Description section */}
                                <div className="text-sm leading-relaxed" style={{ color: "var(--muted)" }}>{game.description ?? "No description yet"}</div>
                            </div>

                            <div> {/* Release date */}
                                <div className="field-label">Release Date</div>
                                <div className="text-sm">{releaseDateString}</div>
                            </div>

                            {/* Delete Game */}
                            {userGame ? ( //if game is in users library
                                    <form action={deleteGameFromLibrary}>
                                        <input type="hidden" name="igdbGameId" value={igdbId} />
                                        <button
                                            type="submit"
                                            name="toBeDeleted"
                                            value={userGame.gameId}
                                            className="btn-text"
                                        >
                                            Remove From Library
                                        </button>
                                    </form>

                                ) : null}
                        </div>
                    </div>
                </div>
                <div className="shrink-0 sm:w-48"> {/* Buttons */}
                    <div className="field-label">Status</div>
                    <form action={addGameToLibrary} className="flex flex-col gap-2">
                        <input type="hidden" name="strIgdbId" value={igdbId} />
                        <button
                            type="submit"
                            name="status"
                            value={"BACKLOG"}
                            className={statusButtonColours(GameStatus.BACKLOG, statusInLibrary)}
                            >Backlogged
                        </button>

                        <button
                            type="submit"
                            name="status"
                            value={"PLAYING"}
                            className={statusButtonColours(GameStatus.PLAYING, statusInLibrary)}
                            >Playing
                        </button>

                        <button
                            type="submit"
                            name="status"
                            value={"COMPLETED"}
                            className={statusButtonColours(GameStatus.COMPLETED, statusInLibrary)}
                            >Completed
                        </button>

                        <button
                            type="submit"
                            name="status"
                            value={"PLATINUMED"}
                            className={statusButtonColours(GameStatus.PLATINUMED, statusInLibrary)}
                            >Platinumed
                        </button>

                    </form>
                </div>
            </div>
        </div>
    );
}
