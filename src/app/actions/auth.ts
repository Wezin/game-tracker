"use server";

import { auth } from "@/lib/auth"; //For better auth authentification functions
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { mapAuthError } from "@/lib/authErrors";
import { getSafeRedirect } from "@/lib/safeRedirect";
import { MIN_PASSWORD_LENGTH, isCommonPassword } from "@/lib/passwordPolicy";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type SignUpState = {
    error: string | null;
    values: { name: string; email: string };
};

export type SignInState = {
    error: string | null;
    values: { email: string };
};

//Sign up
export async function signUpAction(_prevState: SignUpState, formData: FormData): Promise<SignUpState> {
    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const password = String(formData.get("password") ?? "");
    const confirmPassword = String(formData.get("confirmPassword") ?? "");
    const next = String(formData.get("next") ?? "");
    const values = { name, email };

    if (!name) return { error: "Enter your name.", values };
    if (!email || !EMAIL_RE.test(email)) return { error: "Enter a valid email address.", values };
    if (!password) return { error: "Enter a password.", values };
    if (password.length < MIN_PASSWORD_LENGTH) {
        return { error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`, values };
    }
    if (password !== confirmPassword) return { error: "Passwords don't match.", values };
    if (isCommonPassword(password)) {
        return { error: "That password is too common. Please choose a different one.", values };
    }

    try {
        //No email verification configured, so this signs the user in immediately (Better Auth's autoSignIn default).
        await auth.api.signUpEmail({
            body: { email, password, name },
            headers: await headers(),
        });
    } catch (err) {
        return { error: mapAuthError(err).message, values };
    }

    redirect(getSafeRedirect(next));
}

//Sign in
export async function signInAction(_prevState: SignInState, formData: FormData): Promise<SignInState> {
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const password = String(formData.get("password") ?? "");
    const next = String(formData.get("next") ?? "");
    const values = { email };

    if (!email || !EMAIL_RE.test(email)) return { error: "Enter a valid email address.", values };
    if (!password) return { error: "Enter your password.", values };

    try {
        await auth.api.signInEmail({
            body: { email, password },
            headers: await headers(),
        });
    } catch (err) {
        return { error: mapAuthError(err).message, values };
    }

    redirect(getSafeRedirect(next));
}

//Sign out
export async function signOutAction() {
    await auth.api.signOut({
        headers: await headers(),
    });

    redirect("/sign-in");
}
