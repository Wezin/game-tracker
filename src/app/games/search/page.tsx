import { getCurrentUser } from "@/lib/currentUser";
import { GameSearchResults } from "@/components/GameSearchResults";

export default async function GameSearchPage() {
    const user = await getCurrentUser();
    return <GameSearchResults signedIn={Boolean(user)} />;
}
