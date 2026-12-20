"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/dashboard", icon: "⌂", label: "控制台" },
  { href: "/boxes/new", icon: "＋", label: "新建盒子" },
  { href: "/shop", icon: "✦", label: "主题商店" },
  { href: "/orders", icon: "▤", label: "我的订单" },
  { href: "/notifications", icon: "✉", label: "通知" },
  { href: "/settings", icon: "⚙", label: "设置" },
];

export function AppNav({ unread }: { unread: number }) {
  const pathname = usePathname();
  return (
    <nav className="app-nav" aria-label="应用导航">
      {items.map((item) => {
        const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
        return (
          <Link key={item.href} href={item.href} className={active ? "active" : undefined}>
            <span className="nav-icon" aria-hidden="true">{item.icon}</span>
            <span className="nav-label">{item.label}</span>
            {item.href === "/notifications" && unread > 0 && <span className="notice-dot">{unread > 99 ? "99+" : unread}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
