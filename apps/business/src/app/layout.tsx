import type { Metadata } from "next";
import "./globals.css";
import { Provider } from "@/lib/providers/provider";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "MikroChop",
  description: "The all-in-one operations platform for Africa's food businesses.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={cn("font-sans")}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@100..900&family=Bricolage+Grotesque:wght@200..800&family=Fraunces:wght@100..900&family=DM+Sans:wght@100..1000&family=Syne:wght@400..800&family=Outfit:wght@100..900&family=Geist:wght@100..900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body suppressHydrationWarning style={{
        "--font-body": "'Inter', sans-serif",
        "--font-display": "'Bricolage Grotesque', sans-serif",
        "--font-serif": "'Fraunces', serif",
        "--font-dm-sans": "'DM Sans', sans-serif",
        "--font-syne": "'Syne', sans-serif",
        "--font-outfit": "'Outfit', sans-serif",
        "--font-geist": "'Geist', sans-serif",
      } as React.CSSProperties}>
        <Provider>{children}</Provider>
      </body>
    </html>
  );
}
