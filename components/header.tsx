"use client";

import { useState, useEffect, MouseEvent } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";
import Image from "next/image";

export default function Header() {
  const [isOpen, setIsOpen] = useState<boolean>(false);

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
      <div className="flex items-center">
        <Link href="/" className="ml-2 sm:ml-4">
          <Image
            src="https://res.cloudinary.com/dqho0rsp3/image/upload/v1740642793/esset_new_logo_krxggu.png"
            alt="Logo"
            width={50}
            height={50}
            className="filter brightness-100 contrast-100"
          />
        </Link>
      </div>

      {/* Desktop Navigation */}
      <nav className="hidden md:flex space-x-8">
        {[
          { href: "/", label: "Home" },
          { href: "/about", label: "About" },
          { href: "/product", label: "Product" },
          { href: "/contact", label: "Contact" },
        ].map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            className="relative text-lg font-medium transition-all duration-300 hover:text-green-400 px-2 py-1"
          >
            {label}
            <span className="absolute bottom-0 left-0 w-0 h-[2px] bg-green-500 group-hover:w-full transition-all duration-300"></span>
          </Link>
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
        <div className="absolute top-16 right-0 w-64 backdrop-blur-xl bg-white/10 p-6 rounded-lg shadow-lg border border-white/20 sidebar">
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
