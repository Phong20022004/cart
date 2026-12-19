import type { Metadata } from "next";
import "./globals.css";
import "./editor-overrides.css";

export const metadata: Metadata = {
  title: "CART — Thiệp mời trực tuyến",
  description: "Tạo thiệp mời trực tuyến tinh tế cho lễ cưới, sinh nhật và những dịp đặc biệt. Chọn mẫu, cá nhân hóa và xem trước dễ dàng.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}