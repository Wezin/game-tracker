"use client";

import { useState } from "react";
import Link from "next/link";

export type FavouriteGameData = {
    id: string;
    igdbId: number;
    title: string;
    coverUrl: string | null;
};

//Instagram-profile-style header: avatar/name/bio/Edit Profile/favourites, all
//from the existing Profile data (just relaid out - see /app/profile/page.tsx
//for the reused queries). Collapsible so the workspace below can take most of
//the screen once you've seen it once.
export function ProfileHeader({
    userName,
    userImage,
    bio,
    favourites,
    playedCount,
    backlogCount,
    playingCount,
    onOpenPreview,
}: {
    userName: string | null;
    userImage: string | null;
    bio: string | null;
    favourites: FavouriteGameData[];
    playedCount: number;
    backlogCount: number;
    playingCount: number;
    onOpenPreview: (igdbId: number) => void;
}) {
    const [expanded, setExpanded] = useState(true);

    return (
        <div className="profile-header">
            <div className="flex items-center gap-4">
                <div className="profile-avatar">
                    {userImage ? (
                        <img src={userImage} alt={userName ?? "Profile picture"} />
                    ) : (
                        <span>{(userName ?? "?").charAt(0).toUpperCase()}</span>
                    )}
                </div>

                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-3">
                        <h1 className="text-xl font-semibold">{userName}</h1>
                        <Link className="btn btn-ghost btn-sm" href="/profile/edit">Edit Profile</Link>
                    </div>
                    <div className="mt-1 flex gap-4 text-xs" style={{ color: "var(--muted)" }}>
                        <span><strong className="text-sm" style={{ color: "var(--foreground)" }}>{playedCount}</strong> Played</span>
                        <span><strong className="text-sm" style={{ color: "var(--foreground)" }}>{playingCount}</strong> Playing</span>
                        <span><strong className="text-sm" style={{ color: "var(--foreground)" }}>{backlogCount}</strong> Backlog</span>
                    </div>
                </div>

                <button
                    type="button"
                    className="profile-collapse-toggle"
                    onClick={() => setExpanded((e) => !e)}
                    title={expanded ? "Collapse profile" : "Expand profile"}
                    aria-label={expanded ? "Collapse profile" : "Expand profile"}
                    aria-expanded={expanded}
                >
                    {expanded ? "▲" : "▼"}
                </button>
            </div>

            {expanded && (
                <>
                    {bio && (
                        <p className="mt-3 text-sm whitespace-pre-wrap break-words" style={{ color: "var(--muted)" }}>
                            {bio}
                        </p>
                    )}

                    <div className="mt-4">
                        <div className="sidebar-title">Favourite Games</div>
                        {favourites.length === 0 ? (
                            <Link href="/profile/edit" className="empty-state mt-2 block">
                                Add some favourite games
                            </Link>
                        ) : (
                            <div className="mt-2 flex flex-wrap gap-3">
                                {favourites.map((fav) => (
                                    <button
                                        key={fav.id}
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
                                ))}
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}
