"use client";
import Link from "next/link";
import Image from "next/image";
import { Facebook, Instagram, Youtube, Linkedin, Github } from "lucide-react";
import { motion } from "framer-motion";

interface SocialLink {
  name: string;
  url: string;
  Icon: React.ElementType;
}

export default function Footer() {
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
                  src="https://res.cloudinary.com/dqho0rsp3/image/upload/v1740642793/esset_new_logo_krxggu.png"
                  alt="Logo"
                  width={150}
                  height={150}
                  className="filter brightness-100 contrast-100"
                />
              </Link>
              <div className="flex items-center gap-4 mt-4">
                {socialLinks.map(({ name, url, Icon }) => (
                  <Link
                    key={name}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:opacity-80"
                    aria-label={name}
                  >
                    <Icon className="w-6 h-6 text-white" />
                  </Link>
                ))}

                <Link
                  href="https://www.tiktok.com/@__eset_coffe__?_t=ZM-8uGgRCuCf49&_r=1"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:opacity-80"
                  aria-label="TikTok"
                >
                  <Image
                    src="/tiktok.svg"
                    alt="TikTok"
                    width={24}
                    height={24}
                    className="w-6 h-6 filter brightness-0 invert"
                  />
                </Link>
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
                </p>
                <p>
                  Call us:{" "}
                  <a href="tel:+251906626262" className="hover:underline">
                    +251 90 662 6262
                  </a>
                </p>
                <p>
                  Email:{" "}
                  <a
                    href="mailto:esetecoffee@gmail.com"
                    className="hover:underline"
                  >
                    contact@aditama.com
                  </a>
                </p>
              </div>
            </div>
          </motion.div>

          {/* Developed By Section */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="text-center mt-12 bg-green-400 text-black py-4 rounded-lg shadow-md"
          >
            <p className="text-lg font-semibold">
              Developed by{" "}
              <Link
                href="https://www.linkedin.com/in/yabibal-eshetie-262097333/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0B7A2D] font-bold underline"
              >
                Yabibal Eshetie
              </Link>
            </p>
            <div className="flex justify-center gap-4 mt-2">
              <Link
                href="https://github.com/Yab112"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:opacity-80"
                aria-label="GitHub"
              >
                <Github className="text-[#0B7A2D]"/> 
              </Link>
              <Link
                href="https://www.linkedin.com/in/yabibal-eshetie-262097333/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:opacity-80"
                aria-label="LinkedIn"
              >
                <Linkedin className="w-6 h-6 text-[#0B7A2D]" />
              </Link>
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
