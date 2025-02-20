"use client";
import Link from "next/link";
import Image from "next/image";
import { Facebook, Twitter, Instagram, Linkedin, Youtube } from "lucide-react";
import { motion } from "framer-motion";

export default function Footer() {
  return (
    <footer className="relative bg-[#0B7A2D] text-white px-4 py-8 overflow-hidden">
      <div className="container mx-auto px-6 lg:px-8">
        <div className="max-w-8xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl"
          >
            {/* Logo Section */}
            <div className="flex flex-col items-center md:items-start">
              <Link href="/" className="text-lg">
                <Image
                  src="https://res.cloudinary.com/dqho0rsp3/image/upload/v1740035593/new-logo_itc70z.png"
                  alt="Coffee beans"
                  width={140}
                  height={140}
                  style={{
                    filter:
                      "brightness(100) saturate(100%) invert(26%) sepia(77%) saturate(182%) hue-rotate(83deg) brightness(91%) contrast(86%)",
                  }}
                />
              </Link>
              <div className="flex gap-4 mt-4">
                {[Facebook, Twitter, Instagram, Linkedin, Youtube].map(
                  (Icon, i) => (
                    <Link key={i} href="#" className="hover:opacity-80">
                      <Icon className="w-5 h-5" />
                    </Link>
                  )
                )}
              </div>
            </div>
            {/* Quick Links Section */}
            <div className="text-center md:text-left">
              <h2 className="text-2xl font-semibold mb-4">Quick Links</h2>
              <nav className="flex flex-col gap-2">
                {["Home", "About", "Contact", "Products"].map((link) => (
                  <Link
                    key={link}
                    href={`/${link.toLowerCase()}`}
                    className="hover:underline"
                  >
                    {link}
                  </Link>
                ))}
              </nav>
            </div>
            {/* Support Section */}
            <div className="text-center md:text-left">
              <h2 className="text-2xl font-semibold mb-4">Support</h2>
              <div className="space-y-2">
                <p>
                  Have questions?{" "}
                  <Link href="/contact" className="underline">
                    Get in touch
                  </Link>{" "}
                  or visit our{" "}
                  <Link href="/help" className="underline">
                    Help Center
                  </Link>
                </p>
                <p>
                  Call us:{" "}
                  <a href="tel:(61) 756-4686" className="hover:underline">
                    (61) 756-4686
                  </a>
                </p>
                <p>
                  Email:{" "}
                  <a
                    href="mailto:contact@aditama.com"
                    className="hover:underline"
                  >
                    contact@aditama.com
                  </a>
                </p>
              </div>
              
            </div>
            
          </motion.div>
          {/* Copyright */}
          <div className="text-center mt-8">
            <p>© 2024 — all rights reserved</p>
          </div>
        </div>
      </div>
      <div className="hidden md:flex absolute -bottom-12 -right-32 w-full h-24 justify-end items-end mr-12">
        <Image
          src="https://res.cloudinary.com/dqho0rsp3/image/upload/v1734436308/Pngtree_coffee_plant_and_branches_17778787_xuayxw.png"
          alt="Decorative coffee plant"
          width={600}
          height={300}
          className="object-contain md:w-1/2 md:h-auto"
        />
      </div>
      <div className="hidden md:flex absolute -bottom-12 -right-48 w-full h-24 justify-end items-end mr-12">
        <Image
          src="https://res.cloudinary.com/dqho0rsp3/image/upload/v1734436308/Pngtree_coffee_plant_and_branches_17778787_xuayxw.png"
          alt="Decorative coffee plant"
          width={500}
          height={300}
          className="object-contain md:w-1/3 md:h-auto"
        />
      </div>
    </footer>
  );
}
