"use client";
import Image from "next/image";
import Link from "next/link";
import Header from "@/components/header";
import { motion } from "framer-motion";
import { ArrowRight, Globe, Award, TrendingUp, Coffee } from "lucide-react";

export default function HeroSection() {
  const stats = [
    { icon: Globe, value: "15+", label: "Countries Served" },
    { icon: Award, value: "100%", label: "Premium Quality" },
    { icon: Coffee, value: "5000+", label: "Farmers Supported" },
  ];

  return (
    <main className="w-full m-0 p-0 relative">
      <Header />
      <section className="relative bg-black h-screen flex items-center w-full overflow-hidden m-0 p-0 pt-20">{/* Added pt-20 for header space */}

        {/* Background Image with Parallax Effect */}
        <div className="absolute inset-0 w-full h-full">
          <Image
            src="https://res.cloudinary.com/dqho0rsp3/image/upload/v1734354081/coffee_h24lye.jpg"
            alt="Ethiopian coffee plantation"
            fill
            className="object-cover scale-105"
            priority
            sizes="100vw"
            style={{ objectFit: 'cover' }}
          />
          {/* Modern Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        </div>

        {/* Main Content */}
        <div className="relative container mx-auto px-4 sm:px-6 lg:px-8 z-10 h-full flex items-center">
          <div className="grid lg:grid-cols-2 gap-12 items-center w-full">

            {/* Left Content */}
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="max-w-2xl"
            >
              {/* Badge */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="inline-flex items-center gap-2 bg-green-600/20 backdrop-blur-md border border-green-500/30 rounded-full px-4 py-2 mb-6"
              >
                <TrendingUp className="w-4 h-4 text-green-400" />
                <span className="text-sm font-medium text-green-100">Premium Ethiopian Coffee Exporter</span>
              </motion.div>

              {/* Main Heading */}
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.3 }}
                className="text-5xl sm:text-6xl lg:text-7xl font-bold leading-tight mb-6"
              >
                <span className="text-white">Exporting</span>
                <br />
                <span className="bg-gradient-to-r from-green-400 via-emerald-400 to-green-500 bg-clip-text text-transparent">
                  Excellence
                </span>
                <br />
                <span className="text-white">in Every Bean</span>
              </motion.h1>

              {/* Description */}
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.4 }}
                className="text-lg sm:text-xl text-gray-300 mb-8 leading-relaxed"
              >
                From Ethiopia&apos;s finest plantations to global markets, we deliver premium
                Arabica coffee with unmatched quality and sustainability.
              </motion.p>

              {/* CTA Buttons */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.5 }}
                className="flex flex-col sm:flex-row gap-4"
              >
                <Link href="/product">
                  <button className="group relative px-8 py-4 bg-gradient-to-r from-green-600 to-emerald-600 text-white font-semibold rounded-full overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 hover:scale-105">
                    <span className="relative z-10 flex items-center gap-2">
                      Explore Products
                      <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </span>
                    <div className="absolute inset-0 bg-gradient-to-r from-emerald-600 to-green-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  </button>
                </Link>

                <Link href="/contact">
                  <button className="px-8 py-4 bg-white/10 backdrop-blur-md border-2 border-white/30 text-white font-semibold rounded-full hover:bg-white/20 transition-all duration-300 hover:scale-105">
                    Request Quote
                  </button>
                </Link>
              </motion.div>

              {/* Stats */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.6 }}
                className="grid grid-cols-3 gap-6 mt-12 pt-8 border-t border-white/20"
              >
                {stats.map((stat, index) => (
                  <div key={index} className="text-center">
                    <stat.icon className="w-6 h-6 text-green-400 mx-auto mb-2" />
                    <p className="text-2xl font-bold text-white">{stat.value}</p>
                    <p className="text-xs text-gray-400 mt-1">{stat.label}</p>
                  </div>
                ))}
              </motion.div>
            </motion.div>

            {/* Right Content - Feature Cards */}
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="hidden lg:flex flex-col gap-4"
            >
              {/* Card 1 */}
              <motion.div
                whileHover={{ scale: 1.05, x: -10 }}
                className="bg-white/10 backdrop-blur-lg border border-white/20 rounded-2xl p-6 hover:bg-white/15 transition-all cursor-pointer"
              >
                <div className="flex items-start gap-4">
                  <div className="bg-green-600 p-3 rounded-xl">
                    <Globe className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-white font-bold text-lg mb-2">Global Exports</h3>
                    <p className="text-gray-300 text-sm">
                      Serving premium clients across Middle East, Europe, Asia, and North America
                    </p>
                  </div>
                </div>
              </motion.div>

              {/* Card 2 */}
              <motion.div
                whileHover={{ scale: 1.05, x: -10 }}
                className="bg-white/10 backdrop-blur-lg border border-white/20 rounded-2xl p-6 hover:bg-white/15 transition-all cursor-pointer"
              >
                <div className="flex items-start gap-4">
                  <div className="bg-amber-600 p-3 rounded-xl">
                    <Award className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-white font-bold text-lg mb-2">Certified Quality</h3>
                    <p className="text-gray-300 text-sm">
                      Grade 1-2 specialty coffee with international certifications and traceability
                    </p>
                  </div>
                </div>
              </motion.div>

              {/* Card 3 */}
              <motion.div
                whileHover={{ scale: 1.05, x: -10 }}
                className="bg-white/10 backdrop-blur-lg border border-white/20 rounded-2xl p-6 hover:bg-white/15 transition-all cursor-pointer"
              >
                <div className="flex items-start gap-4">
                  <div className="bg-blue-600 p-3 rounded-xl">
                    <Coffee className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-white font-bold text-lg mb-2">Direct Trade</h3>
                    <p className="text-gray-300 text-sm">
                      Fair partnerships with Ethiopian farmers ensuring sustainable practices
                    </p>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>

        {/* Scroll Indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 1 }}
          className="absolute bottom-8 left-1/2 transform -translate-x-1/2 z-10"
        >
          <motion.div
            animate={{ y: [0, 10, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="flex flex-col items-center gap-2 text-white/60"
          >
            <span className="text-xs uppercase tracking-wider">Scroll to explore</span>
            <div className="w-6 h-10 border-2 border-white/30 rounded-full flex justify-center pt-2">
              <div className="w-1 h-3 bg-white/60 rounded-full"></div>
            </div>
          </motion.div>
        </motion.div>
      </section>
    </main>
  );
}
