"use client";
import Link from "next/link";
import Image from "next/image";
import { Facebook, Instagram, Youtube, Linkedin, Github, Mail, Phone, MapPin } from "lucide-react";
import { useLanguage } from "@/hooks/useLanguage";

interface SocialLink {
  name: string;
  url: string;
  Icon: React.ElementType;
}

export default function Footer() {
  const { t } = useLanguage();
  
  const socialLinks: SocialLink[] = [
    {
      name: "Facebook",
      url: "https://www.facebook.com/esetcoffeeroasting/",
      Icon: Facebook,
    },
    {
      name: "Instagram",
      url: "https://www.instagram.com/esetcoffee?igsh=MWRyNHhvemlwOXR0eQ==",
      Icon: Instagram,
    },
    {
      name: "YouTube",
      url: "https://youtube.com/@esetecoffee?feature=shared",
      Icon: Youtube,
    },
  ];

  return (
    <footer className="relative bg-gradient-to-b from-[#0B7A2D] to-[#095a22] text-white overflow-hidden">
      <div className="container mx-auto px-6 lg:px-8 py-12">
        <div className="max-w-7xl mx-auto">
          {/* Main Footer Content */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">

            {/* Company Info & Logo */}
            <div className="flex flex-col items-center md:items-start lg:col-span-1">
              <Link href="/" className="mb-4">
                <Image
                  src="https://res.cloudinary.com/dqho0rsp3/image/upload/v1763712362/Eset_1_wdp0zl.png"
                  alt="EssetCoffee Logo"
                  width={120}
                  height={120}
                  className="filter brightness-100 contrast-100"
                  priority
                />
              </Link>
              <p className="text-sm text-gray-200 mb-4 text-center md:text-left max-w-xs">
                {t("footer.description")}
              </p>

              {/* Social Media Links */}
              <div className="flex items-center gap-3 mt-2">
                {socialLinks.map(({ name, url, Icon }) => (
                  <Link
                    key={name}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-white/10 hover:bg-white/20 p-2 rounded-full transition-all duration-300 hover:scale-110"
                    aria-label={name}
                  >
                    <Icon className="w-5 h-5 text-white" />
                  </Link>
                ))}
                <Link
                  href="https://www.tiktok.com/@__eset_coffe__?_t=ZM-8uGgRCuCf49&_r=1"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-white/10 hover:bg-white/20 p-2 rounded-full transition-all duration-300 hover:scale-110"
                  aria-label="TikTok"
                >
                  <Image
                    src="/tiktok.svg"
                    alt="TikTok"
                    width={20}
                    height={20}
                    className="w-5 h-5 filter brightness-0 invert"
                  />
                </Link>
              </div>
            </div>

            {/* Quick Links */}
            <div className="text-center md:text-left">
              <h3 className="text-lg font-bold mb-4 text-white border-b-2 border-white/30 pb-2 inline-block">
                {t("footer.quickLinks")}
              </h3>
              <nav className="flex flex-col gap-2.5">
                <Link href="/" className="text-gray-200 hover:text-white hover:translate-x-1 transition-all duration-200">
                  {t("footer.home")}
                </Link>
                <Link href="/about" className="text-gray-200 hover:text-white hover:translate-x-1 transition-all duration-200">
                  {t("footer.aboutUs")}
                </Link>
                <Link href="/product" className="text-gray-200 hover:text-white hover:translate-x-1 transition-all duration-200">
                  {t("footer.ourProducts")}
                </Link>
                <Link href="/contact" className="text-gray-200 hover:text-white hover:translate-x-1 transition-all duration-200">
                  {t("footer.contact")}
                </Link>
                <Link href="/arrangemeeting" className="text-gray-200 hover:text-white hover:translate-x-1 transition-all duration-200">
                  {t("footer.scheduleMeeting")}
                </Link>
              </nav>
            </div>

            {/* Products */}
            <div className="text-center md:text-left">
              <h3 className="text-lg font-bold mb-4 text-white border-b-2 border-white/30 pb-2 inline-block">
                {t("footer.ourCoffee")}
              </h3>
              <nav className="flex flex-col gap-2.5">
                <Link href="/product" className="text-gray-200 hover:text-white hover:translate-x-1 transition-all duration-200">
                  {t("footer.yirgacheffe")}
                </Link>
                <Link href="/product" className="text-gray-200 hover:text-white hover:translate-x-1 transition-all duration-200">
                  {t("footer.sidamo")}
                </Link>
                <Link href="/product" className="text-gray-200 hover:text-white hover:translate-x-1 transition-all duration-200">
                  {t("footer.harrar")}
                </Link>
                <Link href="/product" className="text-gray-200 hover:text-white hover:translate-x-1 transition-all duration-200">
                  {t("footer.limu")}
                </Link>
                <Link href="/product" className="text-gray-200 hover:text-white hover:translate-x-1 transition-all duration-200">
                  {t("footer.viewAllProducts")}
                </Link>
              </nav>
            </div>

            {/* Contact Information */}
            <div className="text-center md:text-left">
              <h3 className="text-lg font-bold mb-4 text-white border-b-2 border-white/30 pb-2 inline-block">
                {t("footer.getInTouch")}
              </h3>
              <div className="flex flex-col gap-3">
                <div className="flex items-start gap-3 text-gray-200">
                  <Phone className="w-5 h-5 mt-0.5 flex-shrink-0" />
                  <div>
                    <a href="tel:+251906626262" className="hover:text-white transition-colors">
                      +251 90 662 6262
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-3 text-gray-200">
                  <Mail className="w-5 h-5 mt-0.5 flex-shrink-0" />
                  <div>
                    <a href="mailto:esetecoffee@gmail.com" className="hover:text-white transition-colors break-all">
                      esetecoffee@gmail.com
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-3 text-gray-200">
                  <MapPin className="w-5 h-5 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm">
                      Ethiopia
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-white/20 mt-10 mb-6"></div>

          {/* Bottom Section - Copyright */}
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-gray-200">
            <p className="text-center md:text-left">
              © {new Date().getFullYear()} EssetCoffee. {t("footer.allRightsReserved")}
            </p>
            <div className="flex gap-6">
              <Link href="/contact" className="hover:text-white transition-colors">
                {t("footer.privacyPolicy")}
              </Link>
              <Link href="/contact" className="hover:text-white transition-colors">
                {t("footer.termsOfService")}
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Decorative Coffee Plants */}
      <div className="hidden md:flex absolute -bottom-12 -right-32 w-full h-24 justify-end items-end mr-12 pointer-events-none">
        <Image
          src="https://res.cloudinary.com/dqho0rsp3/image/upload/v1734436308/Pngtree_coffee_plant_and_branches_17778787_xuayxw.png"
          alt="Decorative coffee plant"
          width={600}
          height={300}
          className="object-contain md:w-1/2 md:h-auto opacity-30"
        />
      </div>

      {/* Developer Credit - Subtle at the very bottom */}
      <div className="bg-black/20 py-2">
        <div className="container mx-auto px-6">
          <p className="text-center text-xs text-gray-300">
            {t("footer.designedBy")}{" "}
            <Link
              href="https://www.linkedin.com/in/yabibal-eshetie-262097333/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-white hover:text-gray-100 font-medium inline-flex items-center gap-1 group"
            >
              Yabibal Eshetie
              <span className="inline-flex gap-1.5 ml-1">
                <Github className="w-3 h-3 opacity-70 group-hover:opacity-100 transition-opacity" />
                <Linkedin className="w-3 h-3 opacity-70 group-hover:opacity-100 transition-opacity" />
              </span>
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
