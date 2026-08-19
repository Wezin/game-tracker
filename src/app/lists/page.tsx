//List page(backlog, playing, wishlist, finsihed games)
//URL: http://localhot:3000/Lists


import Link from "next/link";
import { requireCurrentUser } from "@/lib/currentUser";
import { getListCards } from "@/lib/listsData";
import { ListsPageClient } from "@/components/ListsPageClient";

export default async function ListsPage() {
    //Account-specific page - send signed-out visitors to sign-in.
    const user = await requireCurrentUser();

    const listCards = await getListCards(user.id);

    return (
        <div className="page">
            <div className="page-header"> {/*Header, link to create list form*/}
                <h1 className="page-title">Lists</h1>
                <Link className="btn btn-primary btn-sm" href="lists/add">Create List</Link>
            </div>

            <ListsPageClient initialLists={listCards} />
        </div>
    );
}
