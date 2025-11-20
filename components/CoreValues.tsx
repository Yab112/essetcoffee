"use client";

import {
  Coffee,
  Eye,
  Leaf,
  Lightbulb,
  Award,
  Globe2,
  Heart,
  TrendingUp,
} from "lucide-react";
import { motion } from "framer-motion";

const coreValues = [
  {
    icon: Coffee,
    title: "Premium Quality",
    description:
      "Sourcing the finest Ethiopian coffee beans with rigorous quality control from farm to cup.",
    color: "bg-amber-600",
  },
  {
    icon: Eye,
    title: "Full Transparency",
    description:
      "Complete traceability and open communication throughout our entire supply chain.",
    color: "bg-blue-600",
  },
  {
    icon: Leaf,
    title: "Sustainability",
    description:
      "Committed to eco-friendly practices that protect our environment for future generations.",
    color: "bg-green-600",
  },
  {
    icon: Lightbulb,
    title: "Innovation",
    description:
      "Embracing cutting-edge techniques while honoring traditional coffee cultivation methods.",
    color: "bg-purple-600",
  },
  {
    icon: Heart,
    title: "Social Impact",
    description:
      "Empowering farming communities through fair trade and sustainable development programs.",
    color: "bg-red-600",
  },
  {
    icon: Globe2,
    title: "Global Standards",
    description:
      "Meeting international quality certifications and exceeding global coffee industry benchmarks.",
    color: "bg-indigo-600",
  },
  {
    icon: Award,
    title: "Excellence",
    description:
      "Delivering award-winning coffee experiences through dedication and expertise.",
    color: "bg-yellow-600",
  },
  {
    icon: TrendingUp,
    title: "Growth",
    description:
      "Continuous improvement and expansion to serve the global coffee market better.",
    color: "bg-teal-600",
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: {
      type: "spring",
      stiffness: 100,
    },
  },
};

export default function CoreValues() {
  return (
    <section className="relative bg-gradient-to-br from-slate-50 via-green-50 to-slate-50 py-20 px-4 sm:px-6 lg:px-8 overflow-hidden">
      {/* Decorative Elements */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-green-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
      <div className="absolute top-0 right-0 w-96 h-96 bg-yellow-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
      <div className="absolute -bottom-8 left-20 w-96 h-96 bg-pink-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000"></div>

      <div className="relative max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <div className="inline-block">
            <h2 className="text-sm font-semibold text-green-600 tracking-widest uppercase mb-2">
              What We Stand For
            </h2>
            <h3 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 mb-4">
              Our Core Values
            </h3>
            <div className="h-1 w-24 bg-gradient-to-r from-green-500 to-emerald-500 mx-auto rounded-full"></div>
          </div>
          <p className="mt-6 text-lg text-gray-600 max-w-2xl mx-auto">
            Guided by principles that ensure excellence, sustainability, and
            positive impact in every cup
          </p>
        </motion.div>

        {/* Values Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {coreValues.map((value) => (
            <motion.div
              key={value.title}
              variants={itemVariants}
              whileHover={{ y: -8, scale: 1.02 }}
              className="group relative"
            >
              {/* Card */}
              <div className="relative h-full bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 p-6 border border-gray-200 overflow-hidden">
                {/* Icon */}
                <div className="relative mb-5">
                  <div
                    className={`inline-flex p-4 rounded-xl ${value.color} shadow-lg transform transition-transform duration-300 group-hover:scale-110`}
                  >
                    <value.icon
                      className="w-7 h-7 text-white"
                      strokeWidth={2.5}
                    />
                  </div>
                </div>

                {/* Content */}
                <div className="relative">
                  <h4 className="text-xl font-bold text-gray-900 mb-3">
                    {value.title}
                  </h4>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    {value.description}
                  </p>
                </div>

                {/* Bottom Accent */}
                <div
                  className={`absolute bottom-0 left-0 right-0 h-1 ${value.color} transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left`}
                ></div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Bottom CTA */}
      </div>

      <style jsx>{`
        @keyframes blob {
          0% {
            transform: translate(0px, 0px) scale(1);
          }
          33% {
            transform: translate(30px, -50px) scale(1.1);
          }
          66% {
            transform: translate(-20px, 20px) scale(0.9);
          }
          100% {
            transform: translate(0px, 0px) scale(1);
          }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
      `}</style>
    </section>
  );
}
