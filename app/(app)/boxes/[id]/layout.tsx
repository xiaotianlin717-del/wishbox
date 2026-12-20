import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { requirePageUser } from "@/lib/server/session";
import { getBoxDetail } from "@/lib/server/boxes";
import { AppError } from "@/lib/server/errors";
import { BoxTabs } from "@/components/box/box-tabs";
import { Avatar } from "@/components/ui/avatar";
import { boxEmblemClass, boxTypeEmblem, boxTypeLabel, roleLabel } from "@/lib/format";

export default async function BoxLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ id: string }>;
}) {
  const user = await requirePageUser();
  const { id } = await params;

  let detail;
  try {
    detail = getBoxDetail(user.id, id);
  } catch (error) {
    if (error instanceof AppError && (error.code === "RESOURCE_NOT_FOUND" || error.code === "FORBIDDEN")) {
      notFound();
    }
    throw error;
  }

  const { box, members, role } = detail;

  return (
    <>
      <Link className="back-link" href="/dashboard">← 返回控制台</Link>
      <div className="page-head" style={{ marginBottom: 18 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <span className={`box-emblem ${boxEmblemClass(box.type)}`} aria-hidden="true">{boxTypeEmblem(box.type)}</span>
          <div>
            <h1 style={{ margin: 0 }}>{box.name}</h1>
            <div className="list-row-sub" style={{ marginTop: 5 }}>
              <span className="badge badge-muted">{boxTypeLabel(box.type)}</span>
              <span className="badge badge-rose">你是{roleLabel(role)}</span>
              {box.status === "archived" && <span className="badge badge-amber">已归档</span>}
              {box.defaultVisibility === "surprise" && <span className="badge badge-sky">默认惊喜模式</span>}
            </div>
          </div>
        </div>
        <div className="app-user">
          {members.slice(0, 6).map((member) => (
            <Avatar key={member.id} name={member.nickname} color={member.avatarColor} size="sm" />
          ))}
          <span className="small muted">{members.length} / {box.memberLimit} 成员</span>
        </div>
      </div>
      <BoxTabs boxId={id} />
      {children}
    </>
  );
}
