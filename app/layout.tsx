
import localFont from "next/font/local";
import "./globals.css";
import Footer from "../components/Footer";
import Header from "@/components/header";
import { Toaster } from "react-hot-toast";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});

const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata = {
  title: {
    default: "EssetCoffee",
    template: `%s | EssetCoffee`,
  },
  description: "Explore the finest Ethiopian coffee with EssetCoffee. We bring the rich, authentic flavors of Ethiopia's coffee beans straight to your cup.",
  keywords: [
    "EssetCoffee",
    "Ethiopian coffee exporter",
    "Buy Ethiopian coffee",
    "EssetCoffee Ethiopia",
    "Coffee exporting company",
    "Ethopian coffee",
    "Premium coffee beans",
    "coffee beans",
    "Ethiopian coffee",
    "Ethiopian coffee beans",
    "Ethiopian coffee exporter",
    "Ethiopian coffee supplier",
    "Ethiopian coffee company",
  ],
  authors: [
    {
      name: "Yabibal Eshetie",
      url: "https://essetcoffee.com",
    },
  ],
  creator: "Yabibal Eshetie",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "white" },
    { media: "(prefers-color-scheme: dark)", color: "black" },
  ],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://essetcoffee.com",
    title: "EssetCoffee",
    description: "Explore the finest Ethiopian coffee with EssetCoffee. We bring the rich, authentic flavors of Ethiopia's coffee beans straight to your cup.",
    siteName: "EssetCoffee",  
    images: "/esset_coffee.png",
  },
  icons: {
    icon: "/new-logo.png",
    shortcut: "/favicon-16x16.png",
    apple: "/apple-touch-icon.png",
  },
  manifest: "https://essetcoffee.com/site.webmanifest",
}


export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;

}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} d-flex flex-col min-h-screen gap-10 sm:px-1  `}
      >
        <Header/>
        <main className="flex-grow ">
         <Toaster position="top-center" reverseOrder={false} /> 
          {children}
        </main>
        <Footer/>
      </body>
    </html>
  );
}
