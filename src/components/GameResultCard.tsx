import Link from "next/link";
import { QuickAddButtons } from "./QuickAddButtons";
import type { LibraryRow } from "./LibraryTable";

export type IgdbResult = {
    id: number;
    name: string;
    firstReleaseDate: number | null;
    coverUrl: string | null;
    inLibrary: boolean;
};

export function GameResultCard({
    game,
    signedIn,
    onAdded,
    onOpenPreview,
}: {
    game: IgdbResult;
    signedIn: boolean;
    onAdded?: (row: LibraryRow | null) => void;
    //Optional: lets the unified workspace open the in-page Game Preview
    //instead of navigating to the standalone /games/[igdbId] route. The
    //standalone /games/search page just omits it.
    onOpenPreview?: (igdbId: number) => void;
}) {
    const year = game.firstReleaseDate
        ? new Date(game.firstReleaseDate < 10_000_000_000 ? game.firstReleaseDate * 1000 : game.firstReleaseDate).getUTCFullYear()
        : null;

    const cover = (
        <div className="cover">
            {game.coverUrl ? (
                <img src={game.coverUrl} alt={`${game.name} cover art`} />
            ) : (
                <div className="h-full w-full flex items-center justify-center text-xs" style={{ color: "var(--muted-2)" }}>
                    No cover
                </div>
            )}
        </div>
    );

    return (
        <div className="card card-hover p-3">
            {onOpenPreview ? (
                <button type="button" onClick={() => onOpenPreview(game.id)} className="block w-full text-left">
                    {cover}
                </button>
            ) : (
                <Link href={`/games/${game.id}`} className="block">
                    {cover}
                </Link>
            )}
            <div className="mt-3">
                {onOpenPreview ? (
                    <button
                        type="button"
                        onClick={() => onOpenPreview(game.id)}
                        className="block w-full truncate text-left font-semibold hover:underline"
                    >
                        {game.name}
                    </button>
                ) : (
                    <Link href={`/games/${game.id}`} className="block truncate font-semibold hover:underline">
                        {game.name}
                    </Link>
                )}
                <div className="text-sm" style={{ color: "var(--muted)" }}>
                    {year ?? "Release date unknown"}
                </div>
            </div>
            <div className="mt-3">
                <QuickAddButtons
                    igdbId={game.id}
                    inLibrary={game.inLibrary}
                    signedIn={signedIn}
                    title={game.name}
                    coverUrl={game.coverUrl}
                    year={year}
                    onAdded={onAdded}
                />
            </div>
        </div>
    );
}
