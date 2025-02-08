"use client";
import Link from "next/link";
import { Facebook, Twitter, Instagram, Linkedin, Youtube } from "lucide-react";
import { motion } from "framer-motion";

export default function SiteFooter() {
  return (
    <footer className="relative w-full bg-[rgb(38,152,97)] text-white overflow-hidden ">
      <div className="container mx-auto px-4 py-12 relative z-10">
        <div className="grid gap-12 md:grid-cols-2">
          {/* Left Section */}
          <div className="space-y-8">
            <div>
              <h2 className="text-3xl font-bold">
                Don&apos;t leave just yet,<br />explore these resources!
              </h2>
            </div>

            <div className="grid gap-8 sm:grid-cols-2">
              <div className="space-y-4">
                <h3 className="text-xl font-semibold">EssetCoffee</h3>
                <ul className="space-y-2">
                  {[["Home","/#"],["About","/about"], ["Contact us","/contact"], ["products",'/product']].map(
                    (item) => (
                      <li key={item[0]}>
                        <Link href={item[1]} className="hover:underline">
                          {item[0]}
                        </Link>
                      </li>
                    )
                  )}
                </ul>
              </div>

              <div className="space-y-4">
                <h3 className="text-xl font-semibold">Product</h3>
                <ul className="space-y-2">
                  {[
                    "Features",
                    "Pricing",
                    "Case studies",
                    "Reviews",
                    "Updates",
                  ].map((item) => (
                    <li key={item}>
                      <Link href="#" className="hover:underline">
                        {item}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Right Section */}
          <div className="space-y-8 backdrop-blur-sm h-40 rounded-lg p-4 mb-12 sm:mb-2">
            <div className="space-y-4">
              <h2 className="text-3xl font-bold">Support</h2>
              <p>
                Have questions?{" "}
                <Link href="#" className="underline">
                  Get in touch
                </Link>{" "}
                or check out our{" "}
                <Link href="#" className="underline">
                  Help Center
                </Link>
                .
              </p>
              <p className="space-y-2">
                You can also text our management team at{" "}
                <Link href="tel:+251 946 888 888" className="underline">
                  (61) 756-4686
                </Link>{" "}
                or email us at{" "}
                <Link href="mailto:esetecoffee@gmail.com" className="underline">
                  contact@aditama.com
                </Link>
              </p>
            </div>

            <div className="flex gap-4">
              <Link href="https://facebook.com/esetcoffeeroasting" className="hover:opacity-80">
                <Facebook className="h-6 w-6" />
              </Link>
              <Link href="https://www.instagram.com/esetcoffee" className="hover:opacity-80">
                <Twitter className="h-6 w-6" />
              </Link>
              <Link href="#" className="hover:opacity-80">
                <Instagram className="h-6 w-6" />
              </Link>
              <Link href="#" className="hover:opacity-80">
                <Linkedin className="h-6 w-6" />
              </Link>
              <Link href="#" className="hover:opacity-80">
                <Youtube className="h-6 w-6" />
              </Link>  
            </div>
          </div>
        </div>
      </div>

      {/* Positioned Coffee Plant Image */}
      <motion.img
        src="https://res.cloudinary.com/dqho0rsp3/image/upload/v1734436308/Pngtree_coffee_plant_and_branches_17778787_xuayxw.png"
        alt="coffee tree"
        className="absolute right-0 bottom-0 h-[400px] w-auto md:h-[700px] opacity-70 pointer-events-none"
        initial={{ opacity: 0}}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6 }}
        whileHover={{ scale: 1.05 }}
      />

      {/* Copyright */}
      <div className="container mx-auto px-4 py-4 text-center text-sm relative z-10">
        © 2024 — all right{" "}
        <Link href="#" className="hover:underline">
          reserved
        </Link>
      </div>
    </footer>
  );
}
