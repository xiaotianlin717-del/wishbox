import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="auth-shell">
      <aside className="auth-art">
        <Link className="brand" href="/" aria-label="WishBox 首页">
          <Image src="/brand/wishbox-mark.svg" width={40} height={40} alt="" priority />
          <span>WishBox<span className="brand-dot">.</span></span>
        </Link>
        <p className="eyebrow">WISHBOX · A LITTLE BOX OF US</p>
        <h2>把我们的以后，<br />装进一个<span>小盒子</span>。</h2>
        <p>收集共同愿望，随机抽取一份小小的期待；完成后，把共同经历收藏成一张纪念卡片。</p>
        <Image className="auth-box" src="/brand/wishbox-hero.svg" width={520} height={430} alt="" />
      </aside>
      <main className="auth-panel">{children}</main>
    </div>
  );
}
