import "./globals.css";
export const metadata = {
  title: "食話食說 Foodie Talks｜木柵篇",
  description:
    "從木柵早餐店走到深夜的燒烤攤。政大《食話食說》編輯團隊走訪 20 間店，帶你讀 4 篇地方飲食特輯。",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-Hant">
      <body>{children}</body>
    </html>
  );
}
