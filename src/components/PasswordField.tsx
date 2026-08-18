"use client";

import { useId, useState } from "react";

export function PasswordField({
    name,
    label,
    autoComplete,
    minLength,
    maxLength,
    value,
    onChange,
}: {
    name: string;
    label: string;
    autoComplete: string;
    minLength?: number;
    maxLength?: number;
    value: string;
    onChange: (value: string) => void;
}) {
    const [visible, setVisible] = useState(false);
    const id = useId();

    return (
        <div>
            <label htmlFor={id} className="field-label">
                {label}
            </label>
            <div className="relative">
                <input
                    id={id}
                    type={visible ? "text" : "password"}
                    name={name}
                    autoComplete={autoComplete}
                    minLength={minLength}
                    maxLength={maxLength}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    required
                    className="input pr-14"
                />
                <button
                    type="button"
                    onClick={() => setVisible((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium cursor-pointer"
                    style={{ color: "var(--muted)" }}
                    aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
                >
                    {visible ? "Hide" : "Show"}
                </button>
            </div>
        </div>
    );
}
