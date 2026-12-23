import type { Metadata } from "next";
import { getAppProfile } from "@/config/profile";
import "./globals.css";

export function generateMetadata(): Metadata {
  const profile = getAppProfile();
  return {
    title: profile.brand.pageTitle,
    description: profile.brand.description,
    icons: {
      icon: profile.brand.favicon,
      shortcut: profile.brand.favicon,
      apple: profile.brand.logoIcon,
    },
    robots: {
      index: false,
      follow: false,
      nocache: true,
      googleBot: {
        index: false,
        follow: false,
        noimageindex: true,
        "max-snippet": 0,
      },
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const profile = getAppProfile();
  const storageKey = JSON.stringify(profile.brand.themeStorageKey);
  const themeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem(${storageKey});
    var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    if (stored === "dark" || (!stored && prefersDark)) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  } catch (e) {}
})();
`;

  const fontHref =
    profile.id === "gondwana"
      ? "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap"
      : "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap";

  return (
    <html lang="tr" data-brand={profile.id} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link href={fontHref} rel="stylesheet" />
      </head>
      <body className="font-sans bg-canvas text-ink min-h-screen transition-colors">
        {children}
      </body>
    </html>
  );
}
