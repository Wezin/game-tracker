"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { QuickAddButtons } from "./QuickAddButtons";

type IgdbSearchResult = {
    id: number;
    name: string;
    firstReleaseDate: number | null;
    coverUrl: string | null;
    inLibrary: boolean;
};

//Site-wide "search + quick add from anywhere" box, lives in the header. Mirrors
//the debounced/abort-safe fetch pattern from the dedicated /games/search page.
export function GlobalGameSearch({ signedIn }: { signedIn: boolean }) {
    const [query, setQuery] = useState("");
    const [games, setGames] = useState<IgdbSearchResult[]>([]);
    const [loading, setLoading] = useState(false);
    const [open, setOpen] = useState(false);
    const abortRef = useRef<AbortController | null>(null);
    const containerRef = useRef<HTMLDivElement | null>(null);
    const pathname = usePathname();
    const router = useRouter();

    const runSearch = useCallback(async (term: string) => {
        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;

        setLoading(true);
        try {
            const res = await fetch(`/api/igdb/search?q=${encodeURIComponent(term)}`, {
                signal: controller.signal,
            });
            const data = (await res.json().catch(() => null)) as { games?: IgdbSearchResult[] } | null;
            if (!res.ok || !data) {
                setGames([]);
                return;
            }
            const unique = Array.from(new Map((data.games ?? []).map((g) => [g.id, g])).values());
            setGames(unique);
        } catch (err) {
            if (err instanceof DOMException && err.name === "AbortError") return;
            setGames([]);
        } finally {
            if (abortRef.current === controller) setLoading(false);
        }
    }, []);

    useEffect(() => {
        const trimmed = query.trim();
        if (trimmed.length < 2) {
            abortRef.current?.abort();
            setGames([]);
            setLoading(false);
            return;
        }
        const timeoutId = window.setTimeout(() => void runSearch(trimmed), 350);
        return () => window.clearTimeout(timeoutId);
    }, [query, runSearch]);

    useEffect(() => {
        function handleClick(e: MouseEvent) {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, []);

    function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
        if (e.key === "Escape") {
            setOpen(false);
            (e.target as HTMLInputElement).blur();
        }
    }

    const trimmed = query.trim();
    const showDropdown = open && trimmed.length >= 2;

    return (
        <div ref={containerRef} className="relative hidden md:block w-64">
            <input
                value={query}
                onChange={(e) => {
                    setQuery(e.target.value);
                    setOpen(true);
                }}
                onFocus={() => setOpen(true)}
                onKeyDown={handleKeyDown}
                placeholder="Search games…"
                autoComplete="off"
                className="input py-1.5 text-sm"
                aria-label="Search games"
            />

            {showDropdown && (
                <div
                    className="card absolute right-0 top-full z-30 mt-2 w-96 max-h-96 overflow-y-auto p-2 shadow-lg"
                    style={{ background: "var(--surface)" }}
                >
                    {loading && (
                        <p className="px-2 py-3 text-xs" style={{ color: "var(--muted)" }}>Searching…</p>
                    )}
                    {!loading && games.length === 0 && (
                        <p className="px-2 py-3 text-xs" style={{ color: "var(--muted)" }}>
                            No games found for &quot;{trimmed}&quot;.
                        </p>
                    )}
                    {!loading &&
                        games.map((g) => {
                            const year = g.firstReleaseDate
                                ? new Date(
                                      g.firstReleaseDate < 10_000_000_000 ? g.firstReleaseDate * 1000 : g.firstReleaseDate
                                  ).getUTCFullYear()
                                : null;
                            return (
                                <div key={g.id} className="flex items-center gap-2 rounded-xl px-2 py-2 text-sm hover:bg-[var(--surface-2)]">
                                    <div className="min-w-0 flex-1">
                                        <Link
                                            href={`/games/${g.id}`}
                                            className="block truncate font-medium hover:underline"
                                            onClick={() => setOpen(false)}
                                        >
                                            {g.name}
                                        </Link>
                                        <span className="text-xs" style={{ color: "var(--muted)" }}>
                                            {year ?? "Release date unknown"}
                                        </span>
                                    </div>
                                    <QuickAddButtons
                                        igdbId={g.id}
                                        inLibrary={g.inLibrary}
                                        signedIn={signedIn}
                                        onAdded={() => {
                                            //Only the library page's table/grid needs a refresh to show
                                            //the newly added row - other pages don't render library data.
                                            if (pathname === "/library") router.refresh();
                                        }}
                                    />
                                </div>
                            );
                        })}
                </div>
            )}
        </div>
    );
}
