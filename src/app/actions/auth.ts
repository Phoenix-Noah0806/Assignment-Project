"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { loginWithPassword } from "@/lib/auth";
import { clearSessionCookie } from "@/lib/session";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

type LoginState = {
  error?: string;
};

export async function loginAction(_previousState: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: "Enter a valid email and password." };
  }

  const user = await loginWithPassword(parsed.data.email, parsed.data.password);

  if (!user) {
    return { error: "The credentials did not match any seeded user." };
  }

  redirect(user.role === "ADMIN" ? "/admin" : "/seller");
}

export async function logoutAction() {
  await clearSessionCookie();
  redirect("/login");
}
