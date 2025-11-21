import { Metadata } from "next";
import { siteConfig } from "@/config/site";
import CalendlyWidget from "../../components/CalendlyWidget";

export const metadata: Metadata = {
  title: "Schedule a Meeting",
  description: "Schedule a meeting with EssetCoffee to discuss your coffee needs, partnerships, or inquiries. Book a convenient time to connect with our team.",
  keywords: [
    "schedule coffee meeting",
    "coffee business consultation",
    "Ethiopian coffee partnership",
    "coffee export consultation",
    "book coffee meeting",
  ],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: `${siteConfig.url}arrangemeeting`,
    siteName: siteConfig.name,
    title: "Schedule a Meeting | EssetCoffee",
    description: "Schedule a meeting with EssetCoffee to discuss your coffee needs, partnerships, or inquiries.",
    images: [
      {
        url: new URL("/herosection.png", siteConfig.url).href,
        width: 1200,
        height: 630,
        alt: "Schedule a Meeting with EssetCoffee",
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Schedule a Meeting | EssetCoffee",
    description: "Schedule a meeting with EssetCoffee to discuss your coffee needs, partnerships, or inquiries.",
    images: [new URL("/herosection.png", siteConfig.url).href],
  },
  alternates: {
    canonical: `${siteConfig.url}arrangemeeting`,
  },
};

const SchedulePage = () => {
  return (
      <div className="min-h-screen h-full my-auto">
        <CalendlyWidget />
      </div>
  );
};

export default SchedulePage;