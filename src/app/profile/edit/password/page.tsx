import { changePassword } from "@/app/actions/profile";
import { requireCurrentUser } from "@/lib/currentUser";

export default async function editProfilePage(){

    const user = await requireCurrentUser();

    return(
        <div className="page max-w-md">
            <div> {/* Header */}
                <h1 className="page-title">Change Password</h1>

            </div>
            <form action={changePassword} className="card mt-6 space-y-5 p-6">
                {/* Add ability to change avatar, favourite games and others later */}
                <div>
                    <label className="field-label">Current Password</label>
                    <input
                        type="password"
                        name="oldPassword"
                        className="input"
                    />
                </div>
                <div>
                    <label className="field-label">New Password</label>
                    <input
                        type="password"
                        name="newPassword"
                        className="input"
                    />
                </div>
                <button type="submit" className="btn btn-primary">Submit</button>
            </form>


        </div>

    )


}