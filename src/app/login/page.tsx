import { redirect } from "next/navigation";

import { LoginForm } from "@/components/login-form";
import { getCurrentUser } from "@/lib/session";

export default async function LoginPage() {
  const user = await getCurrentUser();

  if (user) {
    redirect(user.role === "ADMIN" ? "/admin" : "/seller");
  }

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <p className="eyebrow">Role-based access</p>
        <h1>Sign in to the assignment workspace</h1>
        <p className="muted">
          Use the seeded admin or seller credentials. Authentication is session-cookie based so it works cleanly on
          Vercel without extra infrastructure.
        </p>
        <LoginForm />
      </section>
    </main>
  );
}
