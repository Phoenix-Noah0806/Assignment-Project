"use client";

import { useActionState } from "react";

import { loginAction } from "@/app/actions/auth";

const initialState = {
  error: "",
};

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, initialState);

  return (
    <form action={action} className="stack-form">
      <label>
        Email
        <input autoComplete="email" defaultValue="admin@aasamedchem.local" name="email" required type="email" />
      </label>
      <label>
        Password
        <input autoComplete="current-password" defaultValue="Admin@123" name="password" required type="password" />
      </label>
      {state.error ? <p className="flash flash-error">{state.error}</p> : null}
      <button className="button button-primary" disabled={pending} type="submit">
        {pending ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
