import { redirect } from "next/navigation";

//The unified workspace now lives at "/" - this bare route is kept only as a
//redirect for old bookmarks/links, with no workspace implementation of its own.
export default function ProfilePage() {
    redirect("/");
}
