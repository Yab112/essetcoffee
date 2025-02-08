"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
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
      </nav>

      {/* Mobile Navigation */}
      <Sheet open={isOpen} onOpenChange={setIsOpen} >
        <SheetTrigger asChild>
          <Button variant="outline" size="icon" className="md:hidden mr-2 bg-green-400">
        <Menu className="h-6 w-6 text-green-700 " />
        <span className="sr-only">Toggle menu</span>
          </Button>
        </SheetTrigger>
        <SheetContent side="right" className="bg-gradient-to-t from-green-400 to-green-500 py-6">
          <nav className="flex flex-col space-y-4 text-center">
        <Link
          href="/"
          className="text-gray-700 hover:text-green-700 text-lg border-b-2 border-green-700"
          onClick={handleNavigation}
        >
          Home
          <span className="block h-[2px] bg-green-700 scale-x-0 group-hover:scale-x-100 transition-transform duration-300"></span>
        </Link>
        <Link
          href="/about"
          className="text-gray-700 hover:text-green-700 text-lg"
          onClick={handleNavigation}
        >
          About
          <span className="block h-[2px] bg-green-700 scale-x-0 group-hover:scale-x-100 transition-transform duration-300"></span>
        </Link>
        <Link
          href="/product"
          className="text-gray-700 hover:text-green-700 text-lg"
          onClick={handleNavigation}
        >
          Product
          <span className="block h-[2px] bg-green-700 scale-x-0 group-hover:scale-x-100 transition-transform duration-300"></span>
        </Link>
        <Link
          href="/contact"
          className="text-gray-700 hover:text-green-700 text-lg"
          onClick={handleNavigation}
        >
          Contact
          <span className="block h-[2px] bg-green-700 scale-x-0 group-hover:scale-x-100 transition-transform duration-300"></span>
        </Link>
          </nav>
        </SheetContent>
      </Sheet>
    </header>
  );
}
