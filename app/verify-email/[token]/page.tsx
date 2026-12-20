import Image from "next/image";
import Link from "next/link";
import { VerifyEmailClient } from "@/components/app/verify-email-client";

export const metadata = { title: "验证邮箱｜WishBox" };

export default async function VerifyEmailPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <div className="share-page">
      <Link className="brand" href="/" aria-label="WishBox 首页">
        <Image src="/brand/wishbox-mark.svg" width={36} height={36} alt="" priority />
        <span>WishBox<span className="brand-dot">.</span></span>
      </Link>
      <VerifyEmailClient token={token} />
    </div>
  );
}
