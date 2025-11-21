"use client";

import { useState, useEffect, MouseEvent } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";
import Image from "next/image";
import { useLanguage } from "@/hooks/useLanguage";
import LanguageSwitcher from "@/components/LanguageSwitcher";

interface NavLink {
  href: string;
  labelKey: string;
  image: string;
  descriptionKey: string;
}

const navLinks: NavLink[] = [
  {
    href: "/",
    labelKey: "header.home",
    image: "/mvcoffee.jpg",
    descriptionKey: "header.homeDesc",
  },
  {
    href: "/about",
    labelKey: "header.about",
    image:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734354076/esset_owner_good_icqncw.webp",
    descriptionKey: "header.aboutDesc",
  },
  {
    href: "/product",
    labelKey: "header.product",
    image:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363412/0B3A9528_hipguz.jpg",
    descriptionKey: "header.productDesc",
  },
  {
    href: "/contact",
    labelKey: "header.contact",
    image:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734354076/esset_owner_good_icqncw.webp",
    descriptionKey: "header.contactDesc",
  },
];

export default function Header() {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [hoveredLink, setHoveredLink] = useState<string | null>(null);
  const { t } = useLanguage();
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
            src="https://res.cloudinary.com/dqho0rsp3/image/upload/v1763712362/Eset_1_wdp0zl.png"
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
              title={t(link.descriptionKey)}
              className="relative text-lg font-medium transition-all duration-300 px-2 py-1 block text-white drop-shadow-md hover:text-green-300"
            >
              {t(link.labelKey)}
              <span className="absolute bottom-0 left-0 w-0 h-[2px] bg-green-500 group-hover:w-full transition-all duration-300"></span>
            </Link>

            {/* Hover Preview Card */}
            {hoveredLink === link.href && (
              <div className="absolute top-full left-1/2 transform -translate-x-1/2 mt-2 w-80 bg-white rounded-lg shadow-2xl overflow-hidden z-50 border border-green-200 animate-[fadeIn_0.2s_ease-in-out]">
                <div className="relative h-48 w-full">
                  <Image
                    src={link.image}
                    alt={t(link.labelKey)}
                    fill
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-lg text-gray-900 mb-2">
                    {t(link.labelKey)}
                  </h3>
                  <p className="text-sm text-gray-600">
                    {t(link.descriptionKey)}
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
          {t("header.scheduleMeeting")}
        </Link>

        {/* Language Switcher */}
        <LanguageSwitcher />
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
                {t(link.labelKey)}
              </Link>
            ))}
            <Link
              href="/arrangemeeting"
              onClick={handleNavigation}
              className="text-white text-lg font-medium py-2 px-4 rounded-lg bg-gradient-to-r from-green-500 to-green-700 shadow-md hover:scale-105 transition-transform"
            >
              {t("header.scheduleMeeting")}
            </Link>
            <div className="flex justify-center">
              <LanguageSwitcher />
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
