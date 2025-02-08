"use client";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";

export default function Home() {
  const sentence = {
    hidden: { opacity: 1 },
    visible: {
      opacity: 1,
      transition: {
        delay: 0.5,
        staggerChildren: 0.08,
      },
    },
  };

  const letter = {
    hidden: { opacity: 0, y: 50 },
    visible: { opacity: 1, y: 0 },
  };

  return (
    <main>
      <section className="relative bg-muted py-4 sm:py-32 h-screen">
        <div className="absolute inset-0 overflow-hidden">
          <Image
            src="https://res.cloudinary.com/dqho0rsp3/image/upload/v1734354081/coffee_h24lye.jpg?height=1080&width=1920"
            alt="Coffee plantation landscape"
            fill
            className="object-cover"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 to-slate-100/10" />
        </div>
        <div className="relative container mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row items-center justify-between h-full">
          <div className="max-w-4xl">
            <motion.h1
              className="text-2xl font-extrabold tracking-tight text-green sm:text-white sm:mt-12 sm:text-7xl lg:text-9xl border-r-4 border-green-700 pr-4 mt-32"
              style={{
                WebkitTextStroke: "4px green",
                backgroundColor: "white",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
              variants={sentence}
              initial="hidden"
              animate="visible"
            >
              {"Exporting Excellence in Every Bean"
                .split("")
                .map((char, index) => (
                  <motion.span key={index} variants={letter}>
                    {char}
                  </motion.span>
                ))}
            </motion.h1>
            <p className="mt-6 text-xl text-gray-200 backdrop-blur-lg rounded-lg">
              From sun-kissed plantations to your cup, we bring the world`&apos;`s finest
              coffee to global markets, ensuring quality and sustainability in
              every step.
            </p>

            <div className="mt-10 flex flex-col sm:flex-row gap-4">
              <Link href="/product">
                <motion.button
                  className="bg-green-700 hover:bg-green-800 text-white font-bold py-2 px-6 rounded-md"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Explore Our Products
                </motion.button>
              </Link>
            </div>
          </div>

          {/* Packaging Image */}
        </div>
      </section>
    </main>
  );
}
