import { STATUS_FG_VAR } from "./StatusPill";
import { RATING_LABEL } from "./RatingPill";
import type { Activity, Game, GameStatus } from "@prisma/client";

//Highlights the status word (in its status colour) and bolds the game name,
//instead of one flat sentence - makes the feed scannable at a glance.
//Extracted from the old /profile page so the unified workspace's compact
//sidebar activity list can reuse it too.
export function ActivityMessage({
    entry,
    userName,
}: {
    entry: Pick<Activity, "type" | "status" | "rating"> & { game: Pick<Game, "title"> };
    userName: string | null;
}) {
    //Bold alone doesn't stand out much against the feed's muted body text
    //(both render in the same inherited grey), so the game name also gets the
    //full foreground colour - matching the status word, which already pops
    //via its own status colour.
    const gameName = <strong style={{ color: "var(--foreground)" }}>{entry.game.title}</strong>;

    if (entry.type === "LIBRARY_ADD") {
        return <>{userName} has added {gameName} to their library</>;
    }

    if (entry.type === "RATING_CHANGE") {
        //entry.rating should always be set for this type (see where it's
        //created) - the fallback just avoids ever rendering a blank grade.
        const ratingLabel = entry.rating ? RATING_LABEL[entry.rating] : "a rating";
        return <>{userName} rated {gameName} <strong style={{ color: "var(--foreground)" }}>{ratingLabel}</strong></>;
    }

    const statusWord = (label: string) => (
        <span style={{ color: STATUS_FG_VAR[entry.status], fontWeight: 600 }}>{label}</span>
    );

    switch (entry.status as GameStatus) {
        case "COMPLETED":
            return <>{userName} has {statusWord("finished")} {gameName}</>;
        case "PLATINUMED":
            return <>{userName} has {statusWord("platinumed")} {gameName}</>;
        case "PLAYING":
            return <>{userName} has started {statusWord("playing")} {gameName}</>;
        case "BACKLOG":
            return <>{userName} has placed {gameName} in their {statusWord("backlog")}</>;
    }
}
