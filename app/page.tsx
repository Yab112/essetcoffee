import HeroSection from "@/components/HeroSection";
import CoreValues from "@/components/CoreValues";
import HappyClinet from "@/components/OurAwards";
import Partners from "@/components/CoffeeTypes";
import Ourfarms from "@/components/ourfarms";
import Quickintro from "@/components/quickintro";
import SustainabilitySection from "@/components/sustainability-section";
import SocialActivitySection from "@/components/social-activity-section";
import { Metadata } from "next";
import { siteConfig } from "@/config/site";
import Script from "next/script";

export const metadata: Metadata = {
  title: "Premium Ethiopian Coffee Exporter | EssetCoffee",
  description: "Exporting excellence in every bean. EssetCoffee brings premium Ethiopian Arabica coffee from Ethiopia's finest plantations to global markets. Discover Yirgacheffe, Sidamo, Harrar, and more.",
  keywords: [
    "Ethiopian coffee exporter",
    "premium Ethiopian coffee",
    "Yirgacheffe coffee",
    "Sidamo coffee",
    "Harrar coffee",
    "Ethiopian Arabica coffee",
    "coffee export company",
    "specialty coffee",
    "Ethiopian coffee beans",
    "coffee trading",
    "Ethiopian coffee supplier",
    "green coffee beans",
    "coffee export Ethiopia",
  ],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteConfig.url,
    siteName: siteConfig.name,
    title: "Premium Ethiopian Coffee Exporter | EssetCoffee",
    description: "Exporting excellence in every bean. EssetCoffee brings premium Ethiopian Arabica coffee from Ethiopia's finest plantations to global markets.",
    images: [
      {
        url: new URL("/herosection.png", siteConfig.url).href,
        width: 1200,
        height: 630,
        alt: "EssetCoffee - Premium Ethiopian Coffee Exporter",
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Premium Ethiopian Coffee Exporter | EssetCoffee",
    description: "Exporting excellence in every bean. Discover premium Ethiopian coffee varieties.",
    images: [new URL("/herosection.png", siteConfig.url).href],
  },
  alternates: {
    canonical: siteConfig.url,
  },
};

export default function Home() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.name,
    description: siteConfig.description,
    url: siteConfig.url,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${siteConfig.url}product?search={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };

  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteConfig.name,
    url: siteConfig.url,
    logo: new URL("/mainlogo.png", siteConfig.url).href,
    description: siteConfig.description,
    address: {
      "@type": "PostalAddress",
      addressCountry: "ET",
      addressLocality: "Ethiopia",
    },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "Customer Service",
      email: "esetecoffee@gmail.com",
      telephone: "+251906626262",
    },
    sameAs: [
      "https://www.facebook.com/esetcoffeeroasting/",
      "https://www.instagram.com/esetcoffee",
      "https://youtube.com/@esetecoffee",
    ],
  };

  return (
    <>
      <Script
        id="website-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Script
        id="organization-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
      />
      <div className="flex flex-col gap-8 sm:gap-6 w-full">
        <HeroSection />
        <Quickintro />
        <CoreValues />
        <HappyClinet />
        <Partners />
        <Ourfarms />
        <SustainabilitySection />
        <SocialActivitySection />
      </div>
    </>
  );
}
