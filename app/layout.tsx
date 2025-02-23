import "./globals.css";
import Footer from "../components/Footer";
import Header from "@/components/header";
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
export const metadata:Metadata = {
  title: {
    default: siteConfig.name,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  metadataBase: new URL(siteConfig.url), 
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

  twitter :{
    card: 'summary_large_image',
    site:'esetcoffee.com',
    creator:'@YabibalE',
    description: "Explore the finest Ethiopian coffee with EssetCoffee. We bring the rich, authentic flavors of Ethiopia's coffee beans straight to your cup",
    images: [new URL('/mvcoffee.jpg', siteConfig.url).href]

  },

  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteConfig.url,
    title: siteConfig.name,
    description: siteConfig.description,
    siteName: siteConfig.name,
    images: [
      {
        url: new URL('/mvcoffee.jpg', siteConfig.url).href,
        width: 1200,
        height: 630,
        alt: "Esset Coffee Exporter Preview",
      },
    ],
  },
  icons: {
    icon: "/new-logo.png",
    shortcut: "/favicon-16x16.png",
    apple: "/apple-touch-icon.png",
  },
  manifest: "https://essetcoffee.com/site.webmanifest",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <Script
        src="https://datafa.st/js/script.js"
        data-website-id="6722a5915dec9a6cf3c88dd1"
        strategy="afterInteractive"
      />
      <body className="d-flex flex-col min-h-screen gap-10 sm:px-1">
        <Header />
        <main className="flex-grow">
          <Toaster position="top-center" reverseOrder={false} />
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
