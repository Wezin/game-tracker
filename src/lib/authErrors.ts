import { APIError } from "better-auth";

//Better Auth throws an APIError whose body.code is a stable, all-caps identifier
//(e.g. "PASSWORD_TOO_SHORT"). We map those to short, non-technical copy instead
//of ever showing the raw provider error to a user.
const FRIENDLY_MESSAGES: Record<string, string> = {
    INVALID_EMAIL_OR_PASSWORD: "That email or password isn't right. Double-check and try again.",
    PASSWORD_TOO_SHORT: "Password must be at least 12 characters.",
    PASSWORD_TOO_LONG: "That password is too long.",
    USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "An account with that email already exists.",
    USER_ALREADY_EXISTS: "An account with that email already exists.",
    INVALID_EMAIL: "Enter a valid email address.",
    INVALID_PASSWORD: "Enter a password.",
};

const DEFAULT_MESSAGE = "Something went wrong. Please try again.";

export function mapAuthError(error: unknown): { code: string; message: string } {
    if (error instanceof APIError) {
        const code = error.body?.code ?? "UNKNOWN";
        return { code, message: FRIENDLY_MESSAGES[code] ?? DEFAULT_MESSAGE };
    }
    return { code: "UNKNOWN", message: DEFAULT_MESSAGE };
}
