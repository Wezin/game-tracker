"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { GameResultCard, type IgdbResult } from "./GameResultCard";
import { Pagination } from "./Pagination";
import type { LibraryRow } from "./LibraryTable";

//24 (not a tiny 10) so a franchise's deeper-ranked entries - IGDB's search
//relevancy is text-based, not chronological, and can bury a title surprisingly
//far down - are more likely to already be visible without needing Enter.
const LIVE_PREVIEW_LIMIT = 24;
const FULL_RESULTS_LIMIT = 50;

export function GameSearchResults({
    signedIn,
    onGameAdded,
    onOpenPreview,
}: {
    signedIn: boolean;
    //Optional: lets the unified workspace splice a newly-added game straight
    //into its shared Library rows (sidebar/Library tab/header stats) without
    //a refetch. The standalone /games/search page just omits it.
    onGameAdded?: (row: LibraryRow | null) => void;
    //Optional: lets the unified workspace open the in-page Game Preview
    //instead of navigating to the standalone /games/[igdbId] route.
    onOpenPreview?: (igdbId: number) => void;
}) {
    const [query, setQuery] = useState("");

    //Search (query typed) state
    const [games, setGames] = useState<IgdbResult[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [hasSearched, setHasSearched] = useState(false);
    const abortRef = useRef<AbortController | null>(null);

    //Browse (no query yet) state - a paginated grid of the best-known games,
    //shown by default so the search page isn't just a blank box.
    const [browsePage, setBrowsePage] = useState(1);
    const [browseGames, setBrowseGames] = useState<IgdbResult[]>([]);
    const [browseTotalPages, setBrowseTotalPages] = useState(1);
    const [browseLoading, setBrowseLoading] = useState(true);
    const [browseError, setBrowseError] = useState(false);

    const runSearch = useCallback(async (term: string, limit: number) => {
        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;

        setLoading(true);
        setError(null);

        try {
            const url = `/api/igdb/search?q=${encodeURIComponent(term)}&limit=${limit}`;
            const res = await fetch(url, { signal: controller.signal });
            const data = (await res.json().catch(() => null)) as
                | { games?: IgdbResult[]; error?: string }
                | null;

            if (!res.ok || !data) {
                throw new Error(data?.error ?? "Search failed. Please try again.");
            }

            const unique = Array.from(new Map((data.games ?? []).map((g) => [g.id, g])).values());
            setGames(unique);
        } catch (err) {
            if (err instanceof DOMException && err.name === "AbortError") return;
            setError(err instanceof Error ? err.message : "Search failed. Please try again.");
            setGames([]);
        } finally {
            if (abortRef.current === controller) setLoading(false);
        }
    }, []);

    //Live-typing preview: small, fast, debounced.
    useEffect(() => {
        const trimmed = query.trim();
        if (trimmed.length < 2) {
            abortRef.current?.abort();
            setGames([]);
            setError(null);
            setLoading(false);
            setHasSearched(false);
            return;
        }

        const timeoutId = window.setTimeout(() => {
            setHasSearched(true);
            void runSearch(trimmed, LIVE_PREVIEW_LIMIT);
        }, 400);

        return () => window.clearTimeout(timeoutId);
    }, [query, runSearch]);

    useEffect(() => {
        return () => abortRef.current?.abort();
    }, []);

    //Enter commits to the full, un-debounced list for this query - "show me
    //everything named this" rather than just the quick preview.
    function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
        if (e.key !== "Enter") return;
        const trimmed = query.trim();
        if (trimmed.length < 2) return;
        setHasSearched(true);
        void runSearch(trimmed, FULL_RESULTS_LIMIT);
    }

    const loadBrowsePage = useCallback(async (page: number) => {
        setBrowseLoading(true);
        setBrowseError(false);
        try {
            const res = await fetch(`/api/igdb/browse?page=${page}`);
            const data = (await res.json().catch(() => null)) as
                | { games?: IgdbResult[]; totalPages?: number }
                | null;
            if (!res.ok || !data) throw new Error("Browse failed");
            setBrowseGames(data.games ?? []);
            setBrowseTotalPages(data.totalPages ?? 1);
        } catch {
            setBrowseError(true);
            setBrowseGames([]);
        } finally {
            setBrowseLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadBrowsePage(browsePage);
    }, [browsePage, loadBrowsePage]);

    const trimmedQuery = query.trim();
    const showBrowse = trimmedQuery.length < 2;
    const showEmpty = hasSearched && !loading && !error && games.length === 0;

    return (
        <div>
            <div className="max-w-xl">
                <label htmlFor="game-search" className="field-label">Game name</label>
                <input
                    id="game-search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Elden Ring"
                    className="input"
                    autoComplete="off"
                />
                <p className="mt-1.5 text-xs" style={{ color: "var(--muted-2)" }}>
                    Type to preview, press Enter to see every release. Editions, bundles, and DLC are filtered out automatically.
                </p>
            </div>

            <div className="mt-3 min-h-32">
                {showBrowse ? (
                    <>
                        <h2 className="section-title">Highly rated</h2>
                        {browseError && (
                            <div className="empty-state mt-4">
                                <p>Couldn&apos;t load games right now.</p>
                                <button type="button" className="btn btn-ghost btn-sm mt-2" onClick={() => void loadBrowsePage(browsePage)}>
                                    Try again
                                </button>
                            </div>
                        )}
                        {!browseError && (
                            <div className="card-auto-grid mt-4" style={{ opacity: browseLoading ? 0.5 : 1 }}>
                                {browseGames.map((g) => (
                                    <GameResultCard key={g.id} game={g} signedIn={signedIn} onAdded={onGameAdded} onOpenPreview={onOpenPreview} />
                                ))}
                            </div>
                        )}
                        {!browseError && (
                            <Pagination page={browsePage} totalPages={browseTotalPages} onChange={setBrowsePage} />
                        )}
                    </>
                ) : (
                    <>
                        {loading && (
                            <p className="text-sm" style={{ color: "var(--muted)" }}>Searching…</p>
                        )}

                        {!loading && error && (
                            <div className="empty-state">
                                <p>{error}</p>
                                <button type="button" className="btn btn-ghost btn-sm mt-2" onClick={() => void runSearch(trimmedQuery, FULL_RESULTS_LIMIT)}>
                                    Try again
                                </button>
                            </div>
                        )}

                        {!loading && showEmpty && (
                            <div className="empty-state">No games found for &quot;{trimmedQuery}&quot;.</div>
                        )}

                        {!loading && !error && games.length > 0 && (
                            <div className="card-auto-grid">
                                {games.map((g) => (
                                    <GameResultCard key={g.id} game={g} signedIn={signedIn} onAdded={onGameAdded} onOpenPreview={onOpenPreview} />
                                ))}
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
