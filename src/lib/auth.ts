import { redirect } from "next/navigation";

import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { createSessionCookie, getCurrentUser } from "@/lib/session";

export async function loginWithPassword(email: string, password: string) {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  });

  if (!user || !verifyPassword(password, user.passwordHash)) {
    return null;
  }

  await createSessionCookie({ userId: user.id, role: user.role });

  return user;
}

export async function requireUser(role?: "ADMIN" | "SELLER") {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (role && user.role !== role) {
    redirect(user.role === "ADMIN" ? "/admin" : "/seller");
  }

  return user;
}
