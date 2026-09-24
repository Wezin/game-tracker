"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { signOutAction } from "@/app/actions/auth";
import { setFavouriteGame } from "@/app/actions/profile";
import { FavouritePickerModal } from "./FavouritePickerModal";
import type { LibraryRow } from "./LibraryTable";

export type FavouriteGameData = {
    id: string;
    igdbId: number;
    title: string;
    coverUrl: string | null;
};

const EXPANDED_STORAGE_KEY = "profile-header-expanded";

//Instagram-profile-style header: avatar/name/bio/Edit Profile/favourites, all
//from the existing Profile data (just relaid out - see /app/profile/page.tsx
//for the reused queries). Fully collapsible - collapsed hides everything down
//to a thin strip, since sign out now lives here too (the navbar dropped it).
//Favourites are editable right here now (hover a slot -> ⋮ menu -> Change/
//Remove) via the non-redirecting setFavouriteGame action - /profile/edit's
//all-5-at-once form still exists and still works, this is just a faster path
//for the common case of swapping one slot.
export function ProfileHeader({
    userName,
    userImage,
    bio,
    favourites: initialFavourites,
    libraryRows,
    playedCount,
    backlogCount,
    playingCount,
    onOpenPreview,
}: {
    userName: string | null;
    userImage: string | null;
    bio: string | null;
    favourites: (FavouriteGameData | null)[]; // always length 5, index i = slot i+1
    libraryRows: LibraryRow[];
    playedCount: number;
    backlogCount: number;
    playingCount: number;
    onOpenPreview: (igdbId: number) => void;
}) {
    const [expanded, setExpanded] = useState(true);
    const [favourites, setFavourites] = useState(initialFavourites);
    const [openMenuSlot, setOpenMenuSlot] = useState<number | null>(null);
    const [pickerSlot, setPickerSlot] = useState<number | null>(null);
    const menuRef = useRef<HTMLDivElement | null>(null);

    //Restore the saved collapsed/expanded choice after mount only, so SSR/
    //first client render both use `expanded: true` and stay in sync (no
    //hydration mismatch warning) - same reasoning as GameSidebar's own
    //saved-width restore.
    useEffect(() => {
        const saved = window.localStorage.getItem(EXPANDED_STORAGE_KEY);
        // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable client-side
        if (saved === "0") setExpanded(false);
    }, []);

    function toggleExpanded(next: boolean) {
        setExpanded(next);
        window.localStorage.setItem(EXPANDED_STORAGE_KEY, next ? "1" : "0");
    }

    useEffect(() => {
        if (openMenuSlot === null) return;
        function handleClick(e: MouseEvent) {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpenMenuSlot(null);
        }
        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, [openMenuSlot]);

    function patchSlot(position: number, value: FavouriteGameData | null) {
        setFavourites((prev) => prev.map((f, i) => (i === position - 1 ? value : f)));
    }

    async function handleRemove(position: number) {
        setOpenMenuSlot(null);
        const prev = favourites[position - 1];
        patchSlot(position, null); //optimistic
        try {
            await setFavouriteGame(position, null);
        } catch {
            patchSlot(position, prev);
        }
    }

    async function handlePick(position: number, row: LibraryRow) {
        setPickerSlot(null);
        const prevSlots = favourites;
        //Optimistic: place it in the target slot, and clear it from any other
        //slot it might already occupy (matches the action's "move" semantics).
        setFavourites((current) =>
            current.map((f, i) => {
                if (i === position - 1) return { id: row.id, igdbId: row.igdbId, title: row.title, coverUrl: row.coverUrl };
                if (f?.igdbId === row.igdbId) return null;
                return f;
            })
        );
        try {
            await setFavouriteGame(position, row.gameId);
        } catch {
            setFavourites(prevSlots);
        }
    }

    const currentSlotByGameId = new Map<string, number>();
    favourites.forEach((f, i) => {
        // We only have igdbId on FavouriteGameData, but libraryRows lets us map back to gameId.
        if (!f) return;
        const row = libraryRows.find((r) => r.igdbId === f.igdbId);
        if (row) currentSlotByGameId.set(row.gameId, i + 1);
    });

    if (!expanded) {
        return (
            <button
                type="button"
                className="profile-collapsed-bar"
                onClick={() => toggleExpanded(true)}
                title="Expand profile"
                aria-label="Expand profile"
                aria-expanded={false}
            >
                <span>{userName}</span>
                <span aria-hidden="true">Expand ▼</span>
            </button>
        );
    }

    return (
        <div className="profile-header">
            <div className="mx-auto w-full max-w-3xl">
                <div className="flex items-start gap-5">
                    <div className="profile-avatar">
                        {userImage ? (
                            <img src={userImage} alt={userName ?? "Profile picture"} />
                        ) : (
                            <span>{(userName ?? "?").charAt(0).toUpperCase()}</span>
                        )}
                    </div>

                    <div className="min-w-0 flex-1 pt-1">
                        <div className="flex flex-wrap items-center gap-3">
                            <h1 className="text-2xl font-semibold">{userName}</h1>
                            <Link className="btn btn-ghost btn-sm" href="/profile/edit">Edit Profile</Link>
                            <form action={signOutAction}>
                                <button type="submit" className="btn btn-ghost btn-sm">Sign out</button>
                            </form>
                        </div>
                        <div className="mt-2 flex gap-5 text-sm" style={{ color: "var(--muted)" }}>
                            <span><strong style={{ color: "var(--foreground)" }}>{playedCount}</strong> Played</span>
                            <span><strong style={{ color: "var(--foreground)" }}>{playingCount}</strong> Playing</span>
                            <span><strong style={{ color: "var(--foreground)" }}>{backlogCount}</strong> Backlog</span>
                        </div>
                        {bio && (
                            <p className="mt-3 text-sm whitespace-pre-wrap break-words" style={{ color: "var(--muted)" }}>
                                {bio}
                            </p>
                        )}
                    </div>

                    <button
                        type="button"
                        className="btn btn-ghost btn-sm shrink-0 self-start"
                        onClick={() => toggleExpanded(false)}
                        title="Collapse profile"
                        aria-label="Collapse profile"
                        aria-expanded={true}
                    >
                        Collapse ▲
                    </button>
                </div>

                <div className="mt-4">
                    <div className="sidebar-title text-center">Favourite Games</div>
                    <div className="mt-2 flex flex-wrap justify-center gap-3">
                        {favourites.map((fav, i) => {
                            const position = i + 1;
                            return (
                                <div key={position} className="profile-fav-slot group">
                                    {fav ? (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() => onOpenPreview(fav.igdbId)}
                                                className="profile-fav-game"
                                                title={fav.title}
                                            >
                                                {fav.coverUrl ? (
                                                    <img src={fav.coverUrl} alt={fav.title} />
                                                ) : (
                                                    <span className="flex h-full w-full items-center justify-center text-[10px]" style={{ color: "var(--muted-2)" }}>
                                                        No cover
                                                    </span>
                                                )}
                                            </button>
                                            <button
                                                type="button"
                                                className="profile-fav-menu-btn"
                                                data-open={openMenuSlot === position}
                                                onClick={() => setOpenMenuSlot((s) => (s === position ? null : position))}
                                                title="Favourite options"
                                                aria-label="Favourite options"
                                            >
                                                ⋮
                                            </button>
                                            {openMenuSlot === position && (
                                                <div ref={menuRef} className="profile-fav-menu">
                                                    <button type="button" onClick={() => { setOpenMenuSlot(null); setPickerSlot(position); }}>
                                                        Change
                                                    </button>
                                                    <button type="button" onClick={() => handleRemove(position)}>
                                                        Remove
                                                    </button>
                                                </div>
                                            )}
                                        </>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => setPickerSlot(position)}
                                            className="profile-fav-game profile-fav-empty"
                                            title="Add a favourite game"
                                        >
                                            +
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {pickerSlot !== null && (
                <FavouritePickerModal
                    libraryRows={libraryRows}
                    currentSlotByGameId={currentSlotByGameId}
                    onPick={(row) => handlePick(pickerSlot, row)}
                    onClose={() => setPickerSlot(null)}
                />
            )}
        </div>
    );
}
