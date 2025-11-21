import React from 'react'
import Header from  "@/components/Aboutheadertext";
import OurPeople from "@/components/ourPeople"
import CereerSelection from "@/components/CereeSelection"
import CoreValues from '@/components/core-values';
import { Metadata } from 'next';
import { siteConfig } from '@/config/site';
import Script from 'next/script';

export const metadata: Metadata = {
  title: "About Us",
  description: "Learn about EssetCoffee - our mission, values, and the passionate team dedicated to bringing you the finest Ethiopian coffee. Discover our story and commitment to quality.",
  keywords: [
    "EssetCoffee about",
    "Ethiopian coffee company",
    "coffee exporter team",
    "Ethiopian coffee mission",
    "coffee export values",
    "Ethiopian coffee story",
  ],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: `${siteConfig.url}about`,
    siteName: siteConfig.name,
    title: "About Us | EssetCoffee",
    description: "Learn about EssetCoffee - our mission, values, and the passionate team dedicated to bringing you the finest Ethiopian coffee.",
    images: [
      {
        url: new URL("https://res.cloudinary.com/dqho0rsp3/image/upload/v1734354076/esset_owner_good_icqncw.webp", siteConfig.url).href,
        width: 1200,
        height: 630,
        alt: "EssetCoffee Team - About Us",
        type: "image/webp",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "About Us | EssetCoffee",
    description: "Learn about EssetCoffee - our mission, values, and the passionate team dedicated to bringing you the finest Ethiopian coffee.",
    images: [new URL("https://res.cloudinary.com/dqho0rsp3/image/upload/v1734354076/esset_owner_good_icqncw.webp", siteConfig.url).href],
  },
  alternates: {
    canonical: `${siteConfig.url}about`,
  },
};

const page = () => {
  const aboutPageJsonLd = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: "About EssetCoffee",
    description: "Learn about EssetCoffee - our mission, values, and the passionate team dedicated to bringing you the finest Ethiopian coffee.",
    url: `${siteConfig.url}about`,
    mainEntity: {
      "@type": "Organization",
      name: siteConfig.name,
      description: siteConfig.description,
    },
  };

  return (
    <>
      <Script
        id="about-page-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(aboutPageJsonLd) }}
      />
      <div className="w-full max-w-6xl mx-auto px-4 py-20">
        <Header/>
        <CoreValues/>
        <OurPeople/>
        <CereerSelection/>
      </div>
    </>
  )
}

export default page
