"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function BoxTabs({ boxId }: { boxId: string }) {
  const pathname = usePathname();
  const base = `/boxes/${boxId}`;
  const tabs = [
    { href: base, label: "愿望" },
    { href: `${base}/draw`, label: "抽取" },
    { href: `${base}/timeline`, label: "时间轴" },
    { href: `${base}/stats`, label: "统计" },
    { href: `${base}/members`, label: "成员" },
    { href: `${base}/invitations`, label: "邀请" },
    { href: `${base}/settings`, label: "设置" },
  ];
  function isActive(href: string) {
    if (href === base) {
      return pathname === base || pathname.startsWith(`${base}/wishes`);
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }
  return (
    <div className="tabs" role="tablist">
      {tabs.map((tab) => (
        <Link key={tab.href} href={tab.href} className={isActive(tab.href) ? "active" : undefined} role="tab" aria-current={isActive(tab.href) ? "page" : undefined}>
          {tab.label}
        </Link>
      ))}
    </div>
  );
}
