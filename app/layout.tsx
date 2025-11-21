import "./globals.css";
import Footer from "../components/Footer";
import ConditionalHeader from "@/components/ConditionalHeader";
import LanguageProviderWrapper from "@/components/LanguageProviderWrapper";
import { Toaster } from "react-hot-toast";
import { siteConfig } from "@/config/site";
import Script from "next/script";
import { Metadata } from "next";

// Viewport settings (now separate)
export const viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "white" },
    { media: "(prefers-color-scheme: dark)", color: "black" },
  ],
};

// Metadata settings (without themeColor)
export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),

  title: {
    default: siteConfig.name,
    template: `%s | ${siteConfig.name}`,
  },

  description: siteConfig.description,

  keywords: [
    "EssetCoffee",
    "Ethiopian coffee exporter",
    "Buy Ethiopian coffee",
    "EssetCoffee Ethiopia",
    "Coffee exporting company",
    "Ethiopian coffee",
    "Premium coffee beans",
    "coffee beans",
    "Ethiopian coffee beans",
    "Ethiopian coffee exporter",
    "Ethiopian coffee supplier",
    "Ethiopian coffee company",
  ],

  authors: [{ name: "Yabibal Eshetie", url: siteConfig.url }],
  creator: "Yabibal Eshetie",
  publisher: "EssetCoffee",

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },

  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteConfig.url,
    siteName: siteConfig.name,
    title: siteConfig.name,
    description: siteConfig.description,
    images: [
      {
        url: new URL("/mvcoffee.jpg", siteConfig.url).href,
        width: 1200,
        height: 630,
        alt: "EssetCoffee - Premium Ethiopian Coffee Exporter",
        type: "image/jpeg",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    site: "@YabibalE",
    creator: "@YabibalE",
    title: siteConfig.name,
    description: siteConfig.description,
    images: [new URL("/mvcoffee.jpg", siteConfig.url).href],
  },

  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },

  manifest: new URL("/site.webmanifest", siteConfig.url).href,

  alternates: {
    canonical: siteConfig.url,
  },

  category: "Coffee Export",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteConfig.name,
    description: siteConfig.description,
    url: siteConfig.url,
    logo: new URL("/mainlogo.png", siteConfig.url).href,
    sameAs: [
      siteConfig.links.github,
      // Add your social media links here when available
    ],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "Customer Service",
      // Add contact information if available
    },
    areaServed: {
      "@type": "Country",
      name: "Global",
    },
    knowsAbout: [
      "Ethiopian Coffee",
      "Coffee Export",
      "Premium Coffee Beans",
      "Coffee Trading",
    ],
  };

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="d-flex flex-col min-h-screen w-full overflow-x-hidden">
        <LanguageProviderWrapper>
          <Script
            src="https://datafa.st/js/script.js"
            data-website-id="6722a5915dec9a6cf3c88dd1"
            strategy="afterInteractive"
          />
          <ConditionalHeader />
          <main className="flex-grow w-full">
            <Toaster position="top-center" reverseOrder={false} />
            {children}
          </main>
          <Footer />
        </LanguageProviderWrapper>
      </body>
    </html>
  );
}
