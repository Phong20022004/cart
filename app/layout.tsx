import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Invitation — Digital Invitations",
  description: "Create beautiful digital invitations for weddings, birthdays and special occasions.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}