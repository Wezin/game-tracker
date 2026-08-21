import Link from "next/link";

//Replaces ProfileHeader in the same layout slot for a signed-out visitor -
//same outer .profile-header wrapper/width so the rest of the workspace
//(tabs, sidebar) doesn't shift, but the content is a login/signup call to
//action instead of avatar/bio/favourites (there's no profile to show).
export function GuestProfilePromo() {
    return (
        <div className="profile-header">
            <div className="mx-auto w-full max-w-3xl">
                <div className="guest-promo">
                    <h1 className="guest-promo-title">
                        Track your games. Build your backlog. Remember what you&apos;ve played.
                    </h1>
                    <p className="guest-promo-subtitle">
                        You&apos;re browsing as a guest - feel free to explore. Create a free account to save your
                        library, track what you&apos;re playing, build custom lists, and keep your progress across
                        devices.
                    </p>
                    <div className="guest-promo-actions">
                        <Link href="/sign-up" className="btn btn-primary btn-sm">Sign Up</Link>
                        <Link href="/sign-in" className="btn btn-ghost btn-sm">Log In</Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
