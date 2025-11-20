import { Metadata } from "next";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Products",
  description: "Explore EssetCoffee's premium Ethiopian coffee varieties: Yirgacheffe, Sidamo, Harrar, Limu, Guji, Jimma, and Bale Mountain. Discover unique flavor profiles and premium quality beans.",
  openGraph: {
    title: "Products | EssetCoffee",
    description: "Explore EssetCoffee's premium Ethiopian coffee varieties with unique flavor profiles and premium quality beans.",
    images: [
      {
        url: new URL("https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363412/0B3A9528_hipguz.jpg", siteConfig.url).href,
        width: 1200,
        height: 630,
        alt: "EssetCoffee Products - Premium Ethiopian Coffee",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Products | EssetCoffee",
    description: "Explore EssetCoffee's premium Ethiopian coffee varieties with unique flavor profiles and premium quality beans.",
    images: [new URL("https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363412/0B3A9528_hipguz.jpg", siteConfig.url).href],
  },
};

export default function ProductLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}





