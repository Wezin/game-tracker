import Link from "next/link"; //Allows usable links
import { requireCurrentUser } from "@/lib/currentUser";
import { getLibraryRows } from "@/lib/libraryData";
import { LibraryPageClient } from "@/components/LibraryPageClient";

export default async function LibraryPage() {
    //Account-specific page: send signed-out visitors to sign-in rather than
    //rendering a half-empty page (middleware already does this for direct
    //visits - this is the authoritative fallback for a stale/expired session).
    const user = await requireCurrentUser();

    const rows = await getLibraryRows(user.id);

    return( //return library UI
        <div className="page-wide">
            <div className="page-header"> {/* Header row layout */}
                <h1 className="page-title">My Library</h1> {/* Page title */}
                <Link className="btn btn-primary btn-sm" href="/games/search">Search Games</Link> {/* Link to add game */}
            </div>

            <LibraryPageClient initialRows={rows} />
        </div>
    )
}
