import { Metadata } from "next";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Premium Ethiopian Coffee Products | EssetCoffee",
  description: "Explore EssetCoffee's premium Ethiopian coffee varieties: Yirgacheffe, Sidamo, Harrar, Limu, Guji, Jimma, and Bale Mountain. Discover unique flavor profiles and premium quality beans for export.",
  keywords: [
    "Ethiopian coffee products",
    "Yirgacheffe coffee",
    "Sidamo coffee",
    "Harrar coffee",
    "Limu coffee",
    "Guji coffee",
    "Ethiopian coffee varieties",
    "specialty coffee beans",
    "green coffee beans",
    "coffee export products",
    "premium Arabica coffee",
    "Ethiopian coffee grades",
  ],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: `${siteConfig.url}product`,
    siteName: siteConfig.name,
    title: "Premium Ethiopian Coffee Products | EssetCoffee",
    description: "Explore EssetCoffee's premium Ethiopian coffee varieties with unique flavor profiles and premium quality beans.",
    images: [
      {
        url: new URL("https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363412/0B3A9528_hipguz.jpg", siteConfig.url).href,
        width: 1200,
        height: 630,
        alt: "EssetCoffee Products - Premium Ethiopian Coffee",
        type: "image/jpeg",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Premium Ethiopian Coffee Products | EssetCoffee",
    description: "Explore EssetCoffee's premium Ethiopian coffee varieties with unique flavor profiles and premium quality beans.",
    images: [new URL("https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363412/0B3A9528_hipguz.jpg", siteConfig.url).href],
  },
  alternates: {
    canonical: `${siteConfig.url}product`,
  },
};

export default function ProductLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}





