"use client";

import { useState } from "react";
import { changePassword } from "@/app/actions/profile";
import { MIN_PASSWORD_LENGTH, MAX_PASSWORD_LENGTH } from "@/lib/passwordPolicy";
import { PasswordField } from "@/components/PasswordField";
import { SubmitButton } from "@/components/SubmitButton";
import { Requirement } from "@/components/Requirement";

export function ChangePasswordForm() {
    const [oldPassword, setOldPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmNewPassword, setConfirmNewPassword] = useState("");

    const hasMinLength = newPassword.length >= MIN_PASSWORD_LENGTH;
    const passwordsMatch = newPassword.length > 0 && newPassword === confirmNewPassword;
    const isDifferent = newPassword.length === 0 || oldPassword.length === 0 || newPassword !== oldPassword;

    return (
        <form action={changePassword} className="card mt-6 space-y-5 p-6">
            <PasswordField
                name="oldPassword"
                label="Current Password"
                autoComplete="current-password"
                value={oldPassword}
                onChange={setOldPassword}
            />
            <PasswordField
                name="newPassword"
                label="New Password"
                autoComplete="new-password"
                minLength={MIN_PASSWORD_LENGTH}
                maxLength={MAX_PASSWORD_LENGTH}
                value={newPassword}
                onChange={setNewPassword}
            />
            <PasswordField
                name="confirmNewPassword"
                label="Confirm New Password"
                autoComplete="new-password"
                minLength={MIN_PASSWORD_LENGTH}
                maxLength={MAX_PASSWORD_LENGTH}
                value={confirmNewPassword}
                onChange={setConfirmNewPassword}
            />

            <ul className="-mt-2 space-y-1 text-xs">
                <Requirement met={hasMinLength}>At least {MIN_PASSWORD_LENGTH} characters</Requirement>
                <Requirement met={passwordsMatch}>New passwords match</Requirement>
                <Requirement met={isDifferent}>Different from your current password</Requirement>
            </ul>

            <SubmitButton
                pendingLabel="Updating…"
                disabled={!hasMinLength || !passwordsMatch || !isDifferent}
            >
                Update Password
            </SubmitButton>
        </form>
    );
}
