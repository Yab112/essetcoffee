import { Metadata } from "next";
import { siteConfig } from "@/config/site";
import ContactPageClient from "./ContactPageClient";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Get in touch with EssetCoffee for inquiries, partnerships, or to schedule a meeting. We're here to help you discover the finest Ethiopian coffee.",
  openGraph: {
    title: "Contact Us | EssetCoffee",
    description: "Get in touch with EssetCoffee for inquiries, partnerships, or to schedule a meeting. We're here to help you discover the finest Ethiopian coffee.",
    images: [
      {
        url: new URL("https://res.cloudinary.com/dqho0rsp3/image/upload/v1734354076/esset_owner_good_icqncw.webp", siteConfig.url).href,
        width: 1200,
        height: 630,
        alt: "Contact EssetCoffee - Get in Touch",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Contact Us | EssetCoffee",
    description: "Get in touch with EssetCoffee for inquiries, partnerships, or to schedule a meeting.",
    images: [new URL("https://res.cloudinary.com/dqho0rsp3/image/upload/v1734354076/esset_owner_good_icqncw.webp", siteConfig.url).href],
  },
};

export default function ContactPage() {
  return <ContactPageClient />;
}
