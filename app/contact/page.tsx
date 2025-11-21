import { Metadata } from "next";
import { siteConfig } from "@/config/site";
import ContactPageClient from "./ContactPageClient";
import Script from "next/script";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Get in touch with EssetCoffee for inquiries, partnerships, or to schedule a meeting. We're here to help you discover the finest Ethiopian coffee. Email: esetecoffee@gmail.com | Phone: +251906626262",
  keywords: [
    "contact EssetCoffee",
    "Ethiopian coffee inquiry",
    "coffee export contact",
    "coffee partnership",
    "Ethiopian coffee supplier contact",
    "coffee business inquiry",
  ],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: `${siteConfig.url}contact`,
    siteName: siteConfig.name,
    title: "Contact Us | EssetCoffee",
    description: "Get in touch with EssetCoffee for inquiries, partnerships, or to schedule a meeting. We're here to help you discover the finest Ethiopian coffee.",
    images: [
      {
        url: new URL("https://res.cloudinary.com/dqho0rsp3/image/upload/v1734354076/esset_owner_good_icqncw.webp", siteConfig.url).href,
        width: 1200,
        height: 630,
        alt: "Contact EssetCoffee - Get in Touch",
        type: "image/webp",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Contact Us | EssetCoffee",
    description: "Get in touch with EssetCoffee for inquiries, partnerships, or to schedule a meeting.",
    images: [new URL("https://res.cloudinary.com/dqho0rsp3/image/upload/v1734354076/esset_owner_good_icqncw.webp", siteConfig.url).href],
  },
  alternates: {
    canonical: `${siteConfig.url}contact`,
  },
};

export default function ContactPage() {
  const contactPageJsonLd = {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    name: "Contact EssetCoffee",
    description: "Get in touch with EssetCoffee for inquiries, partnerships, or to schedule a meeting.",
    url: `${siteConfig.url}contact`,
    mainEntity: {
      "@type": "Organization",
      name: siteConfig.name,
      email: siteConfig.contact.email,
      telephone: siteConfig.contact.phone,
      address: {
        "@type": "PostalAddress",
        addressCountry: "ET",
        addressLocality: siteConfig.contact.address,
      },
    },
  };

  return (
    <>
      <Script
        id="contact-page-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(contactPageJsonLd) }}
      />
      <ContactPageClient />
    </>
  );
}
