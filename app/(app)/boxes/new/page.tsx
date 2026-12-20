import Link from "next/link";
import { requirePageUser } from "@/lib/server/session";
import { CreateBoxForm } from "@/components/box/create-box-form";

export const metadata = { title: "创建愿望盒｜WishBox" };

export default async function NewBoxPage() {
  await requirePageUser();
  return (
    <>
      <Link className="back-link" href="/dashboard">← 返回控制台</Link>
      <div className="page-head">
        <div>
          <h1>创建一个新的愿望盒</h1>
          <p>选好类型和主题，创建后就可以邀请重要的人一起加入。</p>
        </div>
      </div>
      <div style={{ maxWidth: 720 }}>
        <CreateBoxForm />
      </div>
    </>
  );
}
