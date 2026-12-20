import { Suspense } from "react";
import { LoginForm } from "@/components/auth/auth-forms";

export const metadata = { title: "登录｜WishBox" };

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="auth-card" />}>
      <LoginForm />
    </Suspense>
  );
}
