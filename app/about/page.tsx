import React from 'react'
import Header from  "@/components/Aboutheadertext";
import OurPeople from "@/components/ourPeople"
import CereerSelection from "@/components/CereeSelection"
import CoreValues from '@/components/core-values';
import { Metadata } from 'next';
import { siteConfig } from '@/config/site';

export const metadata: Metadata = {
  title: "About Us",
  description: "Learn about EssetCoffee - our mission, values, and the passionate team dedicated to bringing you the finest Ethiopian coffee. Discover our story and commitment to quality.",
  openGraph: {
    title: "About Us | EssetCoffee",
    description: "Learn about EssetCoffee - our mission, values, and the passionate team dedicated to bringing you the finest Ethiopian coffee.",
    images: [
      {
        url: new URL("https://res.cloudinary.com/dqho0rsp3/image/upload/v1734354076/esset_owner_good_icqncw.webp", siteConfig.url).href,
        width: 1200,
        height: 630,
        alt: "EssetCoffee Team - About Us",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "About Us | EssetCoffee",
    description: "Learn about EssetCoffee - our mission, values, and the passionate team dedicated to bringing you the finest Ethiopian coffee.",
    images: [new URL("https://res.cloudinary.com/dqho0rsp3/image/upload/v1734354076/esset_owner_good_icqncw.webp", siteConfig.url).href],
  },
};

const page = () => {
  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-20">
     <Header/>
     <CoreValues/>
     <OurPeople/>
     <CereerSelection/>
    </div>
  )
}

export default page
