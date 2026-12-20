import { Suspense } from "react";
import { RegisterForm } from "@/components/auth/auth-forms";

export const metadata = { title: "注册｜WishBox" };

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="auth-card" />}>
      <RegisterForm />
    </Suspense>
  );
}
