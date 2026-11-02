import type { Metadata, Viewport } from "next";
import { Fraunces, Geist, Geist_Mono, Noto_Sans, Noto_Sans_Ethiopic } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { getSiteName } from "@/lib/content/site-name";
import { TooltipProvider } from "@/components/ui/tooltip";
import { themeToggleScript } from "@/lib/theme-toggle-script";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], axes: ["opsz"] });
const ethiopic = Noto_Sans_Ethiopic({ variable: "--font-ethiopic", subsets: ["ethiopic"] });
// The admin's text face (pairs with Noto Sans Ethiopic for Amharic labels).
const noto = Noto_Sans({ variable: "--font-noto", subsets: ["latin"], preload: false });

// The business name comes from the admin (Page text → Site name), cached.
export async function generateMetadata(): Promise<Metadata> {
  const business = await getSiteName();
  return {
    title: { default: `${business} · Guest Feedback`, template: `%s · ${business}` },
    description: "Tell us about your visit — guest satisfaction questionnaire.",
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf8f3" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1a17" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="am"
      suppressHydrationWarning
      className={`${geist.variable} ${geistMono.variable} ${fraunces.variable} ${ethiopic.variable} ${noto.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeToggleScript }} />
      </head>
      <body className="flex min-h-full flex-col">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <TooltipProvider>{children}</TooltipProvider>
          <Toaster richColors position="top-center" />
        </ThemeProvider>
      </body>
    </html>
  );
}
