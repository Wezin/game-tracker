import { getCurrentUser, requireCurrentUser } from "@/lib/currentUser";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { GameStatus, ActivityType } from "@prisma/client";
import { igdbResizeImageUrl } from "@/lib/igdb";
import { title } from "process";
import { includes } from "better-auth";
import { act, Activity } from "react";

export default async function ProfilePage() {


  const user = await getCurrentUser();
    if (!user) {
        return (
            <div className="page">
                <h1 className="page-title">My Profile</h1>
                <p className="page-subtitle">
                    <Link href="/sign-in" className="btn-text">Sign in</Link> to customize your profile
                </p>
            </div>
        );
    }


  const userGames = await prisma.userGame.findMany({
    where: { userId: user.id},
  });

  //Favs
  const favs = await prisma.favouriteGame.findMany({
    where: { userId: user.id },
    include: {game: true},
    orderBy: {position: "asc"},
  });

  //make list of number of favs
  const numberOfFavs = favs.map((_,index) => index + 1);

  //Fav display cal
  const favsSorted = [...favs].sort((a, b) => a.position - b.position);
  const filledFavs = favsSorted.filter((f) => Boolean(f.gameId)); //keep only filled slots
  const displaySlots = [
    ...filledFavs.slice(0, 5),
    ...Array.from({ length: Math.max(0, 5 - filledFavs.length) }, () => null),
  ].slice(0,5);




  //List pinned
  const pList = await prisma.pinnedList.findMany({
    where: { userId: user.id },
    include:
      {list:
        {include: {
          _count: {select: {items: true}},
          items: {
            take: 4, //4 games
            include: {game: true},
            orderBy: {createdAt: "desc"},
          },
        },
      },
    },
    orderBy: {position: "asc"},
  });

  //Count variables
  let gamePlayingCount = 0;
  let backlogGamesCount = 0;
  let playedGamesCount = 0;
  userGames.map((f) => String(f.status) === "FINISHED" ? playedGamesCount++ : null );
  userGames.map((f) => String(f.status) === "BACKLOG" ? backlogGamesCount++ : null );
  userGames.map((f) => String(f.status) === "PLAYING" ? gamePlayingCount++ : null );

  //Activity details
  const activtyList = await prisma.activity.findMany({
    where: { userId: user.id },
    orderBy: {createdAt: "desc"},
    take: 3, //3 of the most recent actions
    include: {
      game: {
        select: {igdbId: true, title: true, coverUrl: true},
      },

    }
  });

  //Number of activities

  const ACTIVITY_TYPE = {
    FINISHED: `${user.name} has finished {{gameName}}`,
    PLAYING: `${user.name} has started playing {{gameName}}`,
    BACKLOG: `${user.name} has placed {{gameName}} in their backlog`,
    DROPPED: `gotta remove this ngl`,
  } as const;




  return (
    <div className="page max-w-6xl">
        <div className="flex flex-wrap items-center gap-4"> {/* Top | Personal Info */}
          {/* Profile Picture */}
          <h1 className="page-title">{user.name}</h1>
          <Link className="btn-text" href={"/profile/edit"}>Edit Profile</Link>
          {/* Link for edit profile*/}
          {/* Number Of Friends */}
        </div>
        <div> {/* Personalized info */}
          <div> {/* Description */}
            <p className="mt-2 text-sm whitespace-pre-wrap break-words" style={{ color: "var(--muted)" }}>
              {user.bio}
            </p>
          </div>
          <div className="mt-6 grid grid-cols-3 gap-3 sm:max-w-xl"> {/* Stats */}
            <div className="card p-4 text-center">
              <div className="text-2xl font-bold tracking-tight">{playedGamesCount}</div>
              <div className="mt-1 text-xs" style={{ color: "var(--muted)" }}>Played</div>
            </div>
            <div className="card p-4 text-center">
              <div className="text-2xl font-bold tracking-tight">{backlogGamesCount}</div>
              <div className="mt-1 text-xs" style={{ color: "var(--muted)" }}>Backlog</div>
            </div>
            <div className="card p-4 text-center">
              <div className="text-2xl font-bold tracking-tight">{gamePlayingCount}</div>
              <div className="mt-1 text-xs" style={{ color: "var(--muted)" }}>Playing</div>
            </div>
          </div>

          {/*Options bar*/}
          <div className="mt-6 flex w-full gap-8 border-b" style={{ borderColor: "var(--border)" }}>
          <Link className="nav-link nav-link-active pb-3" href={"/profile"}>Profile</Link>
          {/* <Link className="text-xl font-bold"href={"/lists"}>Lists</Link>
          <p className="text-xl font-bold">Backlog</p>
          <p className="text-xl font-bold">Finished</p>
          <p className="text-xl font-bold">Playing</p>  */}
          {/* <p className="text-xl font-bold">Reviews</p>  */}
          </div>



          <div className="py-6"> {/* Profile display container */}
            <div className="flex flex-col gap-10 lg:flex-row">
              <div className="flex-1 min-w-0"> {/* Left side */}

                <div> {/* Display Fav Games */}
                  <div className="section-title">Favourite Games</div>
                  <div className="mt-3 flex flex-wrap gap-4">
                    {numberOfFavs.length === 0 ? (
                      <Link
                        className="empty-state w-full"
                        href={"/profile/edit"}
                      >
                        Display some of your favourite games
                      </Link>

                    ) : (
                      <div className="mt-1 flex flex-wrap gap-4">
                        {displaySlots.map((fav, i) => {

                          const coverBig = fav?.game.coverUrl ? igdbResizeImageUrl(fav.game.coverUrl, "t_cover_big") : null;

                          return (
                              <div key={fav?.id ?? `empty-${i}`}> {/* stable key for react */}
                                {fav ? (
                                  <Link href={`/games/${fav?.game.igdbId}`} className="group relative block">
                                  <div className="cover cover-hover w-24 sm:w-28 md:w-32 flex text-xs"
                                    style={{ color: "var(--muted)" }}
                                  >
                                    {coverBig ? (
                                      <img
                                        src={coverBig}
                                        alt={fav?.game.title ?? "Favourite Game"}
                                      />
                                    ) : (
                                      <span className="m-auto">No Cover</span>
                                    )}
                                  </div>
                                </Link>
                                ) : ( //Empty slot
                                  <p></p>
                                )}
                              </div>
                          );
                        })}
                      </div>
                    )
                    }
                  </div>
                </div>
                {/* Display  Pinned Lists*/}
                <div className="mt-10">
                  <div className="section-title">Pinned Lists</div>
                  <div className="mt-3">
                    <div className="">
                      {pList.length === 0 ? (
                        <Link
                          className="empty-state w-full"
                          href={"/profile/edit"}
                        >
                          Display some of your custom lists
                        </Link>

                      ) : (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                          {pList.map((p) => {
                          //const pLists = pList.find((f) => f.position === pos);
                            return (
                                <Link
                                  key={p.id}
                                  href={`/lists/${p.listId}`}
                                  className="card card-hover block w-full max-w-xs p-4"
                                >
                                  <div className="grid h-full grid-cols-3 gap-4"> {/* Top row of list card */}
                                        <div className="col-span-2 flex h-full flex-col"> {/* Allows text trunction layout to behave (DOUBLE CHECK) */}
                                            <div className="flex-1">
                                                  <div className="text-2xl font-bold leading-tight tracking-tight">
                                                      {p.list.name}
                                                  </div>
                                                  <div className="mt-2 text-sm line-clamp-2" style={{ color: "var(--muted)" }}>
                                                      {p?.list.descirption ?? "No description"}
                                                  </div>
                                            </div>

                                            <div className="mt-3"> {/* Bottom left */}
                                                  <div className="grid w-full grid-cols-2 gap-1.5">
                                                      {Array.from({ length: 4}).map((_, i) => {
                                                          const item = p?.list.items[i];
                                                          const rawCover = item?.game?.coverUrl ?? null;
                                                          const cover = rawCover ? igdbResizeImageUrl(rawCover, "t_cover_big") : null;

                                                          return (
                                                              <div key={i} className="aspect-square overflow-hidden rounded-lg" style={{ background: "var(--surface-2)", border: "1px solid var(--border)" }}>
                                                                  {cover ? (
                                                                      <img
                                                                          src={cover}
                                                                          alt={item?.game.title ?? "Game cover"}
                                                                          className="h-full w-full object-cover"
                                                                      />
                                                                      ) : (
                                                                          <div className="flex h-full w-full items-center justify-center text-xs" style={{ color: "var(--muted-2)" }}>
                                                                              Empty
                                                                          </div>
                                                                      )}
                                                              </div>
                                                          );
                                                      })}
                                                  </div>
                                            </div>

                                        </div>
                                        <div className="col-span-1 flex h-full flex-col justify-between items-end text-right"> {/* right side */}
                                            <div className="space-y-2"> {/* top-right info */}
                                                <div className="text-lg font-semibold">
                                                    {p?.list._count.items}
                                                </div>
                                                <div className="badge badge-solid">
                                                    {p?.list.isPublic ? "Public" : "Private"}
                                                </div>
                                            </div>
                                              {/*Dates*/}
                                              {/* <div className="mt-auto space-y-1 text-xs text-gray-500">
                                                <div>Created: {new Date(p.list.createdAt).toDateString()}</div>
                                                  <div>Last Updated: {new Date(p.list.updatedAt).toDateString()}</div>
                                              </div>  */}
                                        </div>
                                    </div>
                                </Link>
                            );
                          })}
                        </div>
                      )}

                    </div>
                  </div>
                </div>
              </div>
               {/* Right column */}
              <aside className="w-full lg:w-64 lg:shrink-0">
                <div className="section-title">Recent Activity</div>
                <div className="mt-3 space-y-3">
                  {activtyList.length === 0 ? (
                    <p className="text-sm" style={{ color: "var(--muted-2)" }}>No recent activity</p>
                  ) : activtyList.map((entry) => {

                    //Store to eventual replace gameName
                    const template = ACTIVITY_TYPE[entry.status]

                    //const activ = activtyList.find((a) => a);
                    const activityMessage = entry.type === "LIBRARY_ADD"
                      ? `${user.name} has added ${entry.game.title} to thier Library`
                      : template.replace("{{gameName}}", entry.game.title);

                    return (
                      <Link
                        key={entry.id}
                        className="card block p-3 text-sm transition-colors duration-200"
                        href={`/games/${entry.game.igdbId}`}
                        style={{ color: "var(--muted)" }}
                      >
                          {activityMessage}
                      </Link>
                    )
                  })
                  }

                </div>
              </aside>
            </div>
            {/*Pinned reviews*/}
          </div>
        </div>
    </div>
  );
}
