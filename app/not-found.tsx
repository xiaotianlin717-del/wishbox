import Link from "next/link";

export default function NotFound() {
  return (
    <main className="policy-shell not-found-page">
      <p className="eyebrow">A LITTLE DETOUR</p>
      <h1>这张愿望卡还没写好。</h1>
      <p>这个页面暂时不存在，回到首页再打开盒子看看吧。</p>
      <Link className="button button-primary" href="/">回到 WishBox 首页 <span aria-hidden="true">↗</span></Link>
    </main>
  );
}
