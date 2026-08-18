"use client";

import { useActionState, useState } from "react";
import { signUpAction, type SignUpState } from "@/app/actions/auth";
import { MIN_PASSWORD_LENGTH, MAX_PASSWORD_LENGTH } from "@/lib/passwordPolicy";
import { Alert } from "@/components/Alert";
import { SubmitButton } from "@/components/SubmitButton";
import { PasswordField } from "@/components/PasswordField";
import { Requirement } from "@/components/Requirement";

const initialState: SignUpState = { error: null, values: { name: "", email: "" } };

export default function SignUpForm({ next }: { next?: string }) {
    const [state, formAction] = useActionState(signUpAction, initialState);
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const hasMinLength = password.length >= MIN_PASSWORD_LENGTH;
    const passwordsMatch = password.length > 0 && password === confirmPassword;

    return (
        <form action={formAction} className="space-y-4">
            <input type="hidden" name="next" value={next ?? ""} />

            {state.error && <Alert kind="error">{state.error}</Alert>}

            <div>
                <label htmlFor="name" className="field-label">Name</label>
                <input
                    id="name"
                    type="text"
                    name="name"
                    autoComplete="name"
                    placeholder="Jane Doe"
                    defaultValue={state.values.name}
                    className="input"
                    required
                />
            </div>

            <div>
                <label htmlFor="email" className="field-label">Email</label>
                <input
                    id="email"
                    type="email"
                    name="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    defaultValue={state.values.email}
                    className="input"
                    required
                />
            </div>

            <PasswordField
                name="password"
                label="Password"
                autoComplete="new-password"
                minLength={MIN_PASSWORD_LENGTH}
                maxLength={MAX_PASSWORD_LENGTH}
                value={password}
                onChange={setPassword}
            />
            <PasswordField
                name="confirmPassword"
                label="Confirm password"
                autoComplete="new-password"
                minLength={MIN_PASSWORD_LENGTH}
                maxLength={MAX_PASSWORD_LENGTH}
                value={confirmPassword}
                onChange={setConfirmPassword}
            />

            <ul className="-mt-2 space-y-1 text-xs">
                <Requirement met={hasMinLength}>At least {MIN_PASSWORD_LENGTH} characters</Requirement>
                <Requirement met={passwordsMatch}>Passwords match</Requirement>
            </ul>

            <SubmitButton pendingLabel="Creating account…" disabled={!hasMinLength || !passwordsMatch}>
                Sign up
            </SubmitButton>
        </form>
    );
}
