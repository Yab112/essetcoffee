"use client";

import { useState, useEffect, MouseEvent } from "react";
import Link from "next/link";
import { Menu, Globe } from "lucide-react";
import Image from "next/image";

interface NavLink {
  href: string;
  label: string;
  labelAm: string;
  image: string;
  description: string;
  descriptionAm: string;
}

const navLinks: NavLink[] = [
  {
    href: "/",
    label: "Home",
    labelAm: "መነሻ",
    image: "/mvcoffee.jpg",
    description:
      "Discover EssetCoffee - Premium Ethiopian coffee exporter bringing authentic flavors to your cup",
    descriptionAm: "እሴት ቡናን ያግኙ - የኢትዮጵያ ከፍተኛ ጥራት ያለው ቡና ላኪ",
  },
  {
    href: "/about",
    label: "About",
    labelAm: "ስለእኛ",
    image:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734354076/esset_owner_good_icqncw.webp",
    description:
      "Learn about our mission, values, and the passionate team behind EssetCoffee",
    descriptionAm: "ስለ ተልእኮችን፣ እሴቶችን እና የእሴት ቡና ጀማሪዎችን ይወቁ",
  },
  {
    href: "/product",
    label: "Product",
    labelAm: "ምርቶች",
    image:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363412/0B3A9528_hipguz.jpg",
    description:
      "Explore our premium coffee varieties: Yirgacheffe, Sidamo, Harrar, and more",
    descriptionAm: "የእኛን ከፍተኛ ጥራት ያላቸውን የቡና ዓይነቶች ያስሱ: ይርጋቸፍ፣ ሲዳሞ፣ ሐረር እና ሌሎች",
  },
  {
    href: "/contact",
    label: "Contact",
    labelAm: "ያግኙን",
    image:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734354076/esset_owner_good_icqncw.webp",
    description:
      "Get in touch with us for inquiries, partnerships, or to schedule a meeting",
    descriptionAm: "ለጥያቄዎች፣ ለአጋሮች ወይም ለመስተንግዶ ለመወያየት ያግኙን",
  },
];

export default function Header() {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [hoveredLink, setHoveredLink] = useState<string | null>(null);
  const [language, setLanguage] = useState<"en" | "am">("en");
  const [isVisible, setIsVisible] = useState<boolean>(true);
  const [lastScrollY, setLastScrollY] = useState<number>(0);

  const handleNavigation = (): void => {
    setIsOpen(false);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent): void => {
      const target = event.target as HTMLElement;
      if (isOpen && !target.closest(".sidebar")) {
        setIsOpen(false);
      }
    };

    document.addEventListener(
      "mousedown",
      handleClickOutside as unknown as EventListener
    );
    return () => {
      document.removeEventListener(
        "mousedown",
        handleClickOutside as unknown as EventListener
      );
    };
  }, [isOpen]);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      // Show navbar when scrolling up, hide when scrolling down
      if (currentScrollY < lastScrollY || currentScrollY < 10) {
        setIsVisible(true);
      } else if (currentScrollY > lastScrollY && currentScrollY > 100) {
        setIsVisible(false);
      }

      setLastScrollY(currentScrollY);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [lastScrollY]);

  const getLabel = (link: NavLink) =>
    language === "en" ? link.label : link.labelAm;
  const getDescription = (link: NavLink) =>
    language === "en" ? link.description : link.descriptionAm;

  return (
    <header
      className={`absolute top-0 left-0 right-0 max-w-full w-full sm:px-6 py-3 lg:py-4 flex justify-between items-center z-50 bg-gray-900 border-b border-gray-700 transition-transform duration-300 ${
        isVisible ? "translate-y-0" : "-translate-y-full"
      }`}
    >
      {/* Logo Section */}
      <div className="flex items-center gap-2 sm:gap-3">
        <Link
          href="/"
          className="ml-2 sm:ml-4 flex items-center gap-2 sm:gap-3"
        >
          <Image
            src="/esset_new_logo.png"
            alt="EssetCoffee Logo"
            width={50}
            height={50}
            className="filter brightness-100 contrast-100"
            priority
          />
          <span className="text-xl sm:text-2xl font-bold text-white drop-shadow-lg">
            EssetCoffee
          </span>
        </Link>
      </div>

      {/* Desktop Navigation */}
      <nav className="hidden md:flex space-x-8 relative">
        {navLinks.map((link) => (
          <div
            key={link.href}
            className="relative group"
            onMouseEnter={() => setHoveredLink(link.href)}
            onMouseLeave={() => setHoveredLink(null)}
          >
            <Link
              href={link.href}
              title={getDescription(link)}
              className="relative text-lg font-medium transition-all duration-300 px-2 py-1 block text-white drop-shadow-md hover:text-green-300"
            >
              {getLabel(link)}
              <span className="absolute bottom-0 left-0 w-0 h-[2px] bg-green-500 group-hover:w-full transition-all duration-300"></span>
            </Link>

            {/* Hover Preview Card */}
            {hoveredLink === link.href && (
              <div className="absolute top-full left-1/2 transform -translate-x-1/2 mt-2 w-80 bg-white rounded-lg shadow-2xl overflow-hidden z-50 border border-green-200 animate-[fadeIn_0.2s_ease-in-out]">
                <div className="relative h-48 w-full">
                  <Image
                    src={link.image}
                    alt={getLabel(link)}
                    fill
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-lg text-gray-900 mb-2">
                    {getLabel(link)}
                  </h3>
                  <p className="text-sm text-gray-600">
                    {getDescription(link)}
                  </p>
                </div>
              </div>
            )}
          </div>
        ))}
        <Link
          href="/arrangemeeting"
          className="px-4 py-2 text-white bg-gradient-to-r from-green-500 to-green-700 rounded-xl shadow-md hover:scale-105 transition-transform"
        >
          {language === "en" ? "Schedule Meeting" : "መስተንግዶ ይዘዙ"}
        </Link>

        {/* Language Switcher */}
        <div className="relative group">
          <button
            onClick={() => setLanguage(language === "en" ? "am" : "en")}
            className="flex items-center gap-2 px-3 py-2 rounded-lg transition-all duration-300 bg-white/20 text-white hover:bg-white/30"
            title={
              language === "en" ? "Switch to Amharic" : "Switch to English"
            }
          >
            <Globe className="w-5 h-5" />
            <span className="font-medium">
              {language === "en" ? "EN" : "አማ"}
            </span>
          </button>
        </div>
      </nav>

      {/* Mobile Navigation */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="md:hidden mr-2 p-2 rounded-lg bg-green-500 hover:bg-green-600 transition"
      >
        <Menu className="h-6 w-6 text-white" />
      </button>

      {isOpen && (
        <div className="absolute top-16 right-0 w-64 bg-gray-900 p-6 rounded-lg border border-gray-700 sidebar">
          <nav className="flex flex-col space-y-4 text-center">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={handleNavigation}
                className="text-white text-lg font-medium py-2 px-4 rounded-lg bg-gradient-to-r from-green-500 to-green-700 shadow-md hover:scale-105 transition-transform"
              >
                {getLabel(link)}
              </Link>
            ))}
            <Link
              href="/arrangemeeting"
              onClick={handleNavigation}
              className="text-white text-lg font-medium py-2 px-4 rounded-lg bg-gradient-to-r from-green-500 to-green-700 shadow-md hover:scale-105 transition-transform"
            >
              {language === "en" ? "Schedule Meeting" : "መስተንግዶ ይዘዙ"}
            </Link>
            <button
              onClick={() => {
                setLanguage(language === "en" ? "am" : "en");
              }}
              className="text-white text-lg font-medium py-2 px-4 rounded-lg bg-gradient-to-r from-blue-500 to-blue-700 shadow-md hover:scale-105 transition-transform flex items-center gap-2"
            >
              <Globe className="w-5 h-5" />
              {language === "en" ? "EN" : "አማ"}
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
