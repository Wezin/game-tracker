"use client";

import { useActionState, useState } from "react";
import { signInAction, type SignInState } from "@/app/actions/auth";
import { Alert } from "@/components/Alert";
import { SubmitButton } from "@/components/SubmitButton";
import { PasswordField } from "@/components/PasswordField";

const initialState: SignInState = { error: null, values: { email: "" } };

export default function SignInForm({ next }: { next?: string }) {
    const [state, formAction] = useActionState(signInAction, initialState);
    const [password, setPassword] = useState("");

    //Clear the password (but not the email) after a failed attempt. Adjusting
    //state during render (rather than in a useEffect) avoids an extra render
    //pass - React bails out and re-renders immediately with the reset value.
    //See: https://react.dev/learn/you-might-not-need-an-effect
    const [lastHandledState, setLastHandledState] = useState(state);
    if (state !== lastHandledState) {
        setLastHandledState(state);
        if (state.error) setPassword("");
    }

    return (
        <form action={formAction} className="space-y-4">
            <input type="hidden" name="next" value={next ?? ""} />

            {state.error && <Alert kind="error">{state.error}</Alert>}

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
                autoComplete="current-password"
                value={password}
                onChange={setPassword}
            />

            <SubmitButton pendingLabel="Signing in…">Sign in</SubmitButton>
        </form>
    );
}
