import { getCurrentUser } from "@/lib/currentUser";
import { GameSearchResults } from "@/components/GameSearchResults";

export default async function GameSearchPage() {
    const user = await getCurrentUser();
    return (
        <div className="page max-w-6xl">
            <h1 className="page-title">Search Games</h1>
            <div className="mt-6">
                <GameSearchResults signedIn={Boolean(user)} />
            </div>
        </div>
    );
}
