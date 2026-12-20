import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { requirePageUser } from "@/lib/server/session";
import { unreadNotificationCount } from "@/lib/server/notifications";
import { AppNav } from "@/components/app/app-nav";
import { LogoutButton } from "@/components/app/logout-button";
import { Avatar } from "@/components/ui/avatar";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requirePageUser();
  const unread = unreadNotificationCount(user.id);

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <Link className="app-brand" href="/dashboard" aria-label="WishBox 控制台">
          <Image src="/brand/wishbox-mark.svg" width={34} height={34} alt="" priority />
          <span className="app-brand-text">WishBox<span className="brand-dot">.</span></span>
        </Link>
        <AppNav unread={unread} />
        <div className="app-sidebar-foot">
          <p>把我们的以后，装进一个小盒子。</p>
        </div>
      </aside>
      <div className="app-main">
        <header className="app-topbar">
          <span className="app-topbar-title">愿望交换盒</span>
          <div className="app-user">
            <Avatar name={user.nickname} color={user.avatarColor} size="sm" />
            <span className="small">{user.nickname}</span>
            <LogoutButton />
          </div>
        </header>
        <main className="app-content">{children}</main>
      </div>
    </div>
  );
}
