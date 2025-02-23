"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import Image from "next/image";

export default function Header() {
  const [isOpen, setIsOpen] = useState(false);

  const handleNavigation = () => {
    setIsOpen(false);
  };

  return (
    <header className="max-w-full w-full  sm:px-6 py-2 lg:py-2 flex justify-between items-center fixed z-50 backdrop-blur-xl  bg-transparent">
      {/* Logo Section */}
      <div className="flex items-center">
        <Link
          href="/"
          className="text-gray-900 hover:text-green-700 relative group text-lg ml-2 sm:ml-4"
        >
          <Image
            src="/logo.svg"
            alt="Coffee beans"
            layout="intrinsic"
            width={40}
            height={40}
            style={{
              filter:
                "brightness(100) saturate(100%) invert(26%) sepia(77%) saturate(182%) hue-rotate(83deg) brightness(91%) contrast(86%)",
            }}
          />
        </Link>
      </div>

      {/* Desktop Navigation */}
      <nav className="hidden md:flex space-x-8">
        <Link
          href="/"
          className="text-gray-900 hover:text-green-700 relative group text-lg"
        >
          Home
          <span className="absolute bottom-0 left-0 w-0 h-[2px] bg-green-700 group-hover:w-full transition-all duration-300"></span>
        </Link>
        <Link
          href="/about"
          className="text-gray-900 hover:text-green-700 relative group text-lg"
        >
          About
          <span className="absolute bottom-0 left-0 w-0 h-[2px] bg-green-700 group-hover:w-full transition-all duration-300"></span>
        </Link>
        <Link
          href="/product"
          className="text-gray-900 hover:text-green-700 relative group text-lg"
        >
          Product
          <span className="absolute bottom-0 left-0 w-0 h-[2px] bg-green-700 group-hover:w-full transition-all duration-300"></span>
        </Link>
        <Link
          href="/contact"
          className="text-gray-900 hover:text-green-700 relative group text-lg"
        >
          Contact
          <span className="absolute bottom-0 left-0 w-0 h-[2px] bg-green-700 group-hover:w-full transition-all duration-300"></span>
        </Link>
        <Link
          href="/arrangemeeting"
          className="bg-amber-500 text-white px-4 py-1 rounded-lg hover:bg-amber-900 transition-colors"
        >
          Schedule Meeting
        </Link>
      </nav>

      {/* Mobile Navigation */}
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            className="md:hidden mr-2 bg-green-400"
          >
            <Menu className="h-6 w-6 text-green-700 " />
            <span className="sr-only">Toggle menu</span>
          </Button>
        </SheetTrigger>
        <SheetContent
          side="right"
          className="bg-gradient-to-b from-green-700 to-green-600 py-8 px-6 shadow-lg"
        >
          <nav className="flex flex-col space-y-6 text-center">
            {[
              { href: "/", label: "Home" },
              { href: "/about", label: "About" },
              { href: "/product", label: "Product" },
              { href: "/contact", label: "Contact" },
            ].map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className="relative text-white text-lg font-medium py-3 transition-all duration-300 hover:text-yellow-400"
                onClick={handleNavigation}
              >
                {label}
                <span className="absolute left-1/2 bottom-0 h-[3px] w-0 bg-yellow-400 transition-all duration-300 ease-in-out transform -translate-x-1/2 group-hover:w-full rounded-full"></span>
              </Link>
            ))}

            <Link
              href="/arrangemeeting"
              className="bg-blue-600 text-white font-semibold px-5 py-3 rounded-lg shadow-md transition-transform hover:bg-blue-700 hover:scale-105"
            >
              Schedule Meeting
            </Link>
          </nav>
        </SheetContent>
      </Sheet>
    </header>
  );
}
