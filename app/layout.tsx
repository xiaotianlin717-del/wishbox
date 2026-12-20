import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WishBox 愿望交换盒｜把我们的以后，装进一个小盒子",
  description: "把想一起做的事情放进愿望盒，让每一次抽取成为新的期待，让每一次完成都成为值得收藏的回忆。",
  applicationName: "WishBox",
  openGraph: {
    title: "WishBox 愿望交换盒",
    description: "把我们的以后，装进一个小盒子。",
    siteName: "WishBox",
    locale: "zh_CN",
    type: "website",
  },
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
