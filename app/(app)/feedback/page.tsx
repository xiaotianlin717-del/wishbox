import { requirePageUser } from "@/lib/server/session";
import { FeedbackForm } from "@/components/app/feedback-form";

export const metadata = { title: "意见反馈｜WishBox" };

export default async function FeedbackPage() {
  await requirePageUser();
  return (
    <>
      <div className="page-head">
        <div>
          <h1>意见反馈</h1>
          <p>你的反馈会帮助我们把这个小盒子做得更好。</p>
        </div>
      </div>
      <div style={{ maxWidth: 680 }}>
        <FeedbackForm />
      </div>
    </>
  );
}
