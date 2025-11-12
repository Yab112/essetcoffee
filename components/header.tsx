"use client";

import { useState, useEffect, MouseEvent } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";
import Image from "next/image";

interface NavLink {
  href: string;
  label: string;
  image: string;
  description: string;
}

const navLinks: NavLink[] = [
  {
    href: "/",
    label: "Home",
    image: "/mvcoffee.jpg",
    description: "Discover EssetCoffee - Premium Ethiopian coffee exporter bringing authentic flavors to your cup",
  },
  {
    href: "/about",
    label: "About",
    image: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734354076/esset_owner_good_icqncw.webp",
    description: "Learn about our mission, values, and the passionate team behind EssetCoffee",
  },
  {
    href: "/product",
    label: "Product",
    image: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363412/0B3A9528_hipguz.jpg",
    description: "Explore our premium coffee varieties: Yirgacheffe, Sidamo, Harrar, and more",
  },
  {
    href: "/contact",
    label: "Contact",
    image: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734354076/esset_owner_good_icqncw.webp",
    description: "Get in touch with us for inquiries, partnerships, or to schedule a meeting",
  },
];

export default function Header() {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [hoveredLink, setHoveredLink] = useState<string | null>(null);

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

    document.addEventListener("mousedown", handleClickOutside as unknown as EventListener);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside as unknown as EventListener);
    };
  }, [isOpen]);

  return (
    <header className="max-w-full w-full sm:px-6 py-3 lg:py-4 flex justify-between items-center fixed z-50 backdrop-blur-xl bg-white/10 shadow-lg border-b border-white/20">
      {/* Logo Section */}
      <div className="flex items-center gap-2 sm:gap-3">
        <Link href="/" className="ml-2 sm:ml-4 flex items-center gap-2 sm:gap-3">
          <Image
            src="/new-logo.png"
            alt="EssetCoffee Logo"
            width={50}
            height={50}
            className="filter brightness-100 contrast-100"
          />
          <span className="text-xl sm:text-2xl font-bold text-white">EssetCoffee</span>
        </Link>
      </div>

      {/* Desktop Navigation */}
      <nav className="hidden md:flex space-x-8 relative">
        {navLinks.map(({ href, label, image, description }) => (
          <div
            key={href}
            className="relative group"
            onMouseEnter={() => setHoveredLink(href)}
            onMouseLeave={() => setHoveredLink(null)}
          >
            <Link
              href={href}
              title={description}
              className="relative text-lg font-medium transition-all duration-300 hover:text-green-400 px-2 py-1 block"
            >
              {label}
              <span className="absolute bottom-0 left-0 w-0 h-[2px] bg-green-500 group-hover:w-full transition-all duration-300"></span>
            </Link>
            
            {/* Hover Preview Card */}
            {hoveredLink === href && (
              <div className="absolute top-full left-1/2 transform -translate-x-1/2 mt-2 w-80 bg-white rounded-lg shadow-2xl overflow-hidden z-50 border border-green-200 animate-[fadeIn_0.2s_ease-in-out]">
                <div className="relative h-48 w-full">
                  <Image
                    src={image}
                    alt={label}
                    fill
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-lg text-gray-900 mb-2">{label}</h3>
                  <p className="text-sm text-gray-600">{description}</p>
                </div>
              </div>
            )}
          </div>
        ))}
        <Link
          href="/arrangemeeting"
          className="px-4 py-2 text-white bg-gradient-to-r from-green-500 to-green-700 rounded-xl shadow-md hover:scale-105 transition-transform"
        >
          Schedule Meeting
        </Link>
      </nav>

      {/* Mobile Navigation */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="md:hidden mr-2 p-2 rounded-lg bg-green-500 hover:bg-green-600 transition"
      >
        <Menu className="h-6 w-6 text-white" />
      </button>

      {isOpen && (
        <div className="absolute top-16 right-0 w-64 backdrop-blur-lg bg-white/10 p-6 rounded-lg shadow-lg border border-white/20 sidebar">
          <nav className="flex flex-col space-y-4 text-center">
            {[
              { href: "/", label: "Home" },
              { href: "/about", label: "About" },
              { href: "/product", label: "Product" },
              { href: "/contact", label: "Contact" },
              { href: "/arrangemeeting", label: "Arrange Meeting" },
            ].map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                onClick={handleNavigation}
                className="text-white text-lg font-medium py-2 px-4 rounded-lg bg-gradient-to-r from-green-500 to-green-700 shadow-md hover:scale-105 transition-transform"
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
