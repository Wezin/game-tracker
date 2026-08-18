import { requireCurrentUser } from "@/lib/currentUser";
import { Alert } from "@/components/Alert";
import { ChangePasswordForm } from "./ChangePasswordForm";

const ERROR_MESSAGES: Record<string, string> = {
    missing_current_password: "Enter your current password.",
    password_too_short: "New password must be at least 12 characters.",
    password_mismatch: "New passwords don't match.",
    same_password: "New password must be different from your current password.",
    change_password_failed: "Your current password is incorrect.",
};

export default async function EditPasswordPage(
    { searchParams }: { searchParams: Promise<{ error?: string; success?: string }> }
){
    await requireCurrentUser();
    const { error, success } = await searchParams;
    const errorMessage = error ? (ERROR_MESSAGES[error] ?? "Something went wrong. Please try again.") : null;

    return(
        <div className="page max-w-md">
            <div> {/* Header */}
                <h1 className="page-title">Change Password</h1>

            </div>

            {success && (
                <div className="mt-4">
                    <Alert kind="success">Your password has been updated.</Alert>
                </div>
            )}

            {errorMessage && (
                <div className="mt-4">
                    <Alert kind="error">{errorMessage}</Alert>
                </div>
            )}

            <ChangePasswordForm />
        </div>

    )


}
