import Link from "next/link";
import { requirePageUser } from "@/lib/server/session";
import { getMemoryCard, listMemoryThemesForBox, listShareLinks } from "@/lib/server/memories";
import { MemoryCardView } from "@/components/memory/memory-card-view";

export const metadata = { title: "纪念卡片｜WishBox" };

export default async function MemoryPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePageUser();
  const { id } = await params;
  const card = getMemoryCard(user.id, id);
  const themes = listMemoryThemesForBox(user.id, card.boxId);
  const shares = listShareLinks(user.id, id);

  return (
    <>
      <Link className="back-link" href={`/boxes/${card.boxId}`}>← 返回愿望盒</Link>
      <div className="page-head">
        <div>
          <h1>纪念卡片</h1>
          <p>「{card.title}」已经完成并收藏成回忆，可以换个主题、导出图片或分享给重要的人。</p>
        </div>
        <div className="page-actions">
          <Link className="btn btn-outline btn-sm" href={`/boxes/${card.boxId}/wishes/${card.wishId}`}>查看原愿望</Link>
        </div>
      </div>
      <MemoryCardView
        card={{
          id: card.id,
          boxName: card.boxName,
          theme: card.theme,
          title: card.title,
          description: card.description,
          date: card.date,
          photo: card.photo,
          participants: card.participants,
        }}
        themes={themes}
        initialShares={shares}
      />
    </>
  );
}
