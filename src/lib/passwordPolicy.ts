//Shared between the server action (src/app/actions/auth.ts), the client
//forms, and src/lib/auth.ts's own minPasswordLength/maxPasswordLength -
//keep all of those in sync if this changes.
export const MIN_PASSWORD_LENGTH = 12;
export const MAX_PASSWORD_LENGTH = 128;

//A small, deliberately short list of passwords that are common enough to be
//worth blocking outright, without pulling in a breach-database dependency.
const COMMON_PASSWORDS = new Set([
    "password",
    "password123",
    "password1234",
    "123456789012",
    "qwerty123456",
    "letmein12345",
    "iloveyou1234",
]);

export function isCommonPassword(password: string): boolean {
    return COMMON_PASSWORDS.has(password.toLowerCase());
}
