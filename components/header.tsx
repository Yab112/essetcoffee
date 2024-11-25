'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Menu } from 'lucide-react'
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet"
import CustomeButton from './CustomeButton'
import path from 'path'
import Image from 'next/image'

export default function Header() {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <header className="w-full px-6 py-2 lg:py-2 flex justify-between items-center fixed z-50 backdrop-blur-2xl shadow-md">
      <div className="flex items-center">
      <Image
          src="/logo.svg"
          alt="Coffee beans"
          layout="intrinsic"
          width={70}
          height={60}
          style={{ filter: "brightness(0) saturate(100%) invert(26%) sepia(77%) saturate(182%) hue-rotate(83deg) brightness(91%) contrast(86%)" }}
      />
      </div>
      <nav className="hidden md:flex space-x-6">
        <Link href="/" className="text-gray-900 hover:text-gray-900 relative group">
          Home
          <span className="absolute bottom-0 left-0 w-0 h-[2px] bg-green-700 group-hover:w-full transition-all duration-300"></span>
        </Link>
        <Link href="/about" className="text-gray-900 hover:text-gray-900 relative group">
          About
          <span className="absolute bottom-0 left-0 w-0 h-[2px] bg-green-700 group-hover:w-full transition-all duration-300"></span>
        </Link>
        <Link href="/product" className="text-gray-900 hover:text-gray-900 relative group">
          Product
          <span className="absolute bottom-0 left-0 w-0 h-[2px] bg-green-700 group-hover:w-full transition-all duration-300"></span>
        </Link>
        <Link href="/contact" className="text-gray-900 hover:text-gray-900 relative group">
          Contact
          <span className="absolute bottom-0 left-0 w-0 h-[2px] bg-green-700 group-hover:w-full transition-all duration-300"></span>
        </Link>
      </nav>
      <div className="hidden md:block">
        <Link href="/arrangemeeting">
          <CustomeButton content='Schedule Meeting' />
        </Link>
      </div>
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetTrigger asChild>
          <Button variant="outline" size="icon" className="md:hidden">
            <Menu className="h-6 w-6" />
            <span className="sr-only">Toggle menu</span>
          </Button>
        </SheetTrigger>
        <SheetContent side="right">
          <nav className="flex flex-col space-y-4">
            <Link href="/" className="text-gray-600 hover:text-gray-900">Home</Link>
            <Link href="/about" className="text-gray-600 hover:text-gray-900">About</Link>
            <Link href="/product" className="text-gray-600 hover:text-gray-900">Product</Link>
            <Link href="/contact" className="text-gray-600 hover:text-gray-900">Contact</Link>
            <CustomeButton content='Schedule Meeting'/>
          </nav>
        </SheetContent>
      </Sheet>
    </header>
  )
}
